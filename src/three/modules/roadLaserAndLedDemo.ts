import * as THREE from 'three';
import {
  attachHeadlightBeam,
  createTubeBetween,
  registerLabelAnchor,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';
import {
  computeLaserLaneWithWasm,
  stepLightingControllerWithWasm,
  type LightingControllerOutput,
} from '../../wasm/wasmBridge';

type TurnMode = 'off' | 'left' | 'right' | 'hazard';

function readTurnSignalMode(obj: THREE.Object3D | null): TurnMode {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    const raw = cur.userData?.turnSignalMode;
    if (raw === 'left' || raw === 'right' || raw === 'hazard' || raw === 'off') {
      return raw;
    }
    cur = cur.parent;
  }
  return 'off';
}

export interface RoadLaserAndLedDemoOptions {
  /** Primary steering-free handlebar group (prior to wrapPartSteerPivot) for bar-end turn pods */
  barsGroup: THREE.Group;
  /** Left & right aero extension tip positions inside barsGroup */
  barGripLeft: Vec3Tuple;
  barGripRight: Vec3Tuple;
  /** Front wheel spin group for recessed 700c amber optical sidewall ring */
  frontWheelSpin: THREE.Group;
  /** Rear wheel spin group for recessed 700c amber optical sidewall ring */
  rearWheelSpin: THREE.Group;
  /** Wheel outer radius in meters (default 0.345 for 700c) */
  wheelOuterR?: number;
  /** Rear axle X center for laser stripe alignment (default -0.505) */
  rearAxleX?: number;
  /** Rear Kammback outer mounting surface X (default -0.318) */
  tailSurfaceX?: number;
  /** Laser diode optical mount height above ground y=0 in meters (default 0.792) */
  mountHeightM?: number;
  /** Shared matte-black bezel material */
  bezelMat: THREE.Material;
  /** Shared anodized dark hub/clamp material */
  darkAlloyMat: THREE.Material;
  /** Shared satin silver hardware material */
  silverMat: THREE.Material;
  /** Shared LED lens base material */
  ledDiffuserMat: THREE.Material;
  /** Shared red tail lens base material */
  redReflectorMat: THREE.Material;
}

/**
 * Generates a pure procedural DataTexture (DOM/canvas-free, works identically in WebGL & headless Bun/Node)
 * for a razor-crisp red laser pavement stripe with soft lateral Gaussian halo and longitudinal tail fade.
 */
function createLaserStripeTexture(): THREE.DataTexture {
  const w = 64;
  const h = 128;
  const data = new Uint8Array(w * h * 4);

  for (let y = 0; y < h; y++) {
    // v = 0 near rear tire edge, v = 1 far tail (-3.20 m)
    const v = y / (h - 1);
    const frontRamp = Math.min(1, v / 0.06);
    const rearFade = Math.pow(Math.max(0, 1 - Math.max(0, v - 0.14) / 0.86), 1.35);
    const longAlpha = frontRamp * rearFade;

    for (let x = 0; x < w; x++) {
      // u centered at 0 across width
      const u = (x / (w - 1)) * 2 - 1;
      const core = Math.exp(-(u * u) / 0.028);
      const halo = 0.36 * Math.exp(-(u * u) / 0.38);
      const intensity = Math.min(1, core + halo);

      const idx = (y * w + x) * 4;
      // Warm white-crimson core -> saturated 650 nm red outer halo
      data[idx] = Math.round(Math.min(255, 255 * intensity + 45 * core));
      data[idx + 1] = Math.round(28 * core + 8 * halo);
      data[idx + 2] = Math.round(42 * core + 14 * halo);
      data[idx + 3] = Math.round(255 * Math.min(1, intensity * longAlpha * 0.96));
    }
  }

  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a subtle 3-zone amber LED lens mask texture with clean optical segmentation.
 */
function createLaserDetentLabelColor(idx: number): number {
  return idx === 2 ? 0xf97316 : 0x94a3b8;
}

/**
 * Builds the standardized white-label `SPK-LED-C1` flush-mount IP67 LED cartridge bezel:
 * matte anodized housing + 1.5 mm EPDM perimeter O-ring + recessed diffuser lens.
 */
function createFlushC1Cartridge(
  opts: {
    length: number;
    height: number;
    depth: number;
    axis: 'x' | 'z';
    bezelMat: THREE.Material;
    epdmMat: THREE.Material;
    lensMat: THREE.Material;
    name: string;
  }
): { group: THREE.Group; lens: THREE.Mesh } {
  const g = new THREE.Group();
  g.name = opts.name;

  const isX = opts.axis === 'x';
  const bx = isX ? opts.depth : opts.length;
  const bz = isX ? opts.length : opts.depth;

  const housing = new THREE.Mesh(new THREE.BoxGeometry(bx, opts.height, bz), opts.bezelMat);
  housing.castShadow = true;
  housing.userData.budgetTier = 'standard';
  g.add(housing);

  // Matte EPDM perimeter O-ring gasket framing the flush cutout
  const ringPts = new THREE.BoxGeometry(
    isX ? opts.depth * 0.42 : opts.length + 0.0024,
    opts.height + 0.0024,
    isX ? opts.length + 0.0024 : opts.depth * 0.42
  );
  const oring = new THREE.Mesh(ringPts, opts.epdmMat);
  oring.position.set(isX ? opts.depth * 0.1 : 0, 0, isX ? 0 : opts.depth * 0.1);
  oring.userData.budgetTier = 'standard';
  oring.userData.isNonSolidHelper = true;
  g.add(oring);

  const lens = new THREE.Mesh(
    new THREE.BoxGeometry(
      isX ? opts.depth * 0.36 : opts.length - 0.006,
      opts.height - 0.005,
      isX ? opts.length - 0.006 : opts.depth * 0.36
    ),
    opts.lensMat
  );
  lens.position.set(isX ? opts.depth * 0.38 : 0, 0, isX ? 0 : opts.depth * 0.38);
  lens.userData.budgetTier = 'standard';
  g.add(lens);

  return { group: g, lens };
}

/**
 * Sparky v8 Wave 1C Demo (Road Bike `road_aero_13` ONLY):
 * 1. Standardized Rear 3-ft (`±0.9144 m`) Red Laser Safety-Lane Pod (`r13_laser_lane`)
 *    with exact `θ_pod = atan((0.9144 - 0.025) / h)` brass diode barrels, `-15°` opaque
 *    eye-safe downward cutoff visor, `M5` cam lock bolt, crisp ground stripes, and
 *    ultra-faint additive downward fan sheets.
 * 2. Standardized `SPK-LED-C1` Flush LED Cartridges (`r13_lights`):
 *    - Nose `C1-FWD` white DRL blade in fork-crown shroud
 *    - Rear `C1-REAR` red brake-flare pod above the laser pod
 *    - 3-zone sequential amber turn signals (`C1-TURN`) on rear monostays AND steered
 *      aero extension bar ends (animated smoothly when `Lights` is active!)
 *    - Recessed 700c amber side-visibility wheel rim optical rings (18 mm inboard of bead hook)
 */
export function buildRoadLaserAndLedDemo(
  ctx: BuildContext,
  opts: RoadLaserAndLedDemoOptions
): void {
  const {
    barsGroup,
    barGripLeft,
    barGripRight,
    frontWheelSpin,
    rearWheelSpin,
    wheelOuterR = 0.345,
    rearAxleX = -0.505,
    tailSurfaceX = -0.318,
    mountHeightM = 0.792,
    bezelMat,
    darkAlloyMat,
    silverMat,
    ledDiffuserMat,
    redReflectorMat,
  } = opts;

  const epdmMat = new THREE.MeshStandardMaterial({
    color: 0x16181c,
    metalness: 0.04,
    roughness: 0.9,
  });
  const brassBarrelMat = new THREE.MeshStandardMaterial({
    color: 0xc29243,
    metalness: 0.86,
    roughness: 0.28,
  });

  // Live Rust/WASM optical geometry solver (3.0 ft = ±0.9144 m, θ_pod ≈ 48.31° at h = 0.792 m)
  const optics = computeLaserLaneWithWasm(mountHeightM, false, 0);
  const lateralOffsetM = optics.lateralOffsetM;
  const diodeHalfPitchM = optics.diodeHalfPitchM;
  const cutoffElevationDeg = optics.cutoffElevationDeg;
  const tiltDeg = optics.tiltAngleDeg;
  const tiltRad = (tiltDeg * Math.PI) / 180;

  const podCenterX = tailSurfaceX - 0.022;
  const diodeX = podCenterX - 0.015;
  const stripeStartX = rearAxleX + 0.355; // beside rear tire front arc (-0.15 m)
  const stripeEndX = -3.2;
  const stripeLen = stripeStartX - stripeEndX;
  const stripeCenterX = (stripeStartX + stripeEndX) * 0.5;
  const stripeY = 0.004;

  // =========================================================================
  // 1. STANDARDIZED FLUSH `SPK-LED-C1` LIGHTING (`r13_lights`)
  // =========================================================================
  const lightsG = new THREE.Group();

  // C1-FWD white DRL blade flush inside fork-crown / nose shroud
  const fwdLensMat = ledDiffuserMat.clone() as THREE.MeshStandardMaterial;
  const fwdC1 = createFlushC1Cartridge({
    length: 0.042,
    height: 0.016,
    depth: 0.014,
    axis: 'x',
    bezelMat,
    epdmMat,
    lensMat: fwdLensMat,
    name: 'r13_c1_fwd_drl',
  });
  fwdC1.group.position.set(0.369, 0.728, 0);
  lightsG.add(fwdC1.group);
  ctx.addHeadlightLens(fwdC1.lens);
  attachHeadlightBeam(ctx, lightsG, 0.392, 0.728, 0);

  // C1-REAR red brake-flare pod flush on stationary upper Kammback lip (above hinged bay door!)
  const rearLensMat = redReflectorMat.clone() as THREE.MeshStandardMaterial;
  const rearC1 = createFlushC1Cartridge({
    length: 0.046,
    height: 0.016,
    depth: 0.012,
    axis: 'x',
    bezelMat,
    epdmMat,
    lensMat: rearLensMat,
    name: 'r13_c1_rear_brake',
  });
  rearC1.group.position.set(tailSurfaceX + 0.001, mountHeightM + 0.022, 0);
  rearC1.group.rotation.y = Math.PI; // lens faces -X rearward
  lightsG.add(rearC1.group);
  ctx.addTaillightLens(rearC1.lens);

  // 3-zone sequential amber LED material pools (inner -> mid -> outer zone)
  const makeAmberZoneMat = (idx: number) =>
    new THREE.MeshStandardMaterial({
      color: 0x3b2810,
      emissive: 0xf59e0b,
      emissiveIntensity: ctx.lightsOn ? (idx === 0 ? 1.25 : 0.18) : 0.0,
      metalness: 0.12,
      roughness: 0.32,
    });
  const turnMatsL = [makeAmberZoneMat(0), makeAmberZoneMat(1), makeAmberZoneMat(2)];
  const turnMatsR = [makeAmberZoneMat(0), makeAmberZoneMat(1), makeAmberZoneMat(2)];

  // Rear seatstay/monostay flank C1-TURN pods (left -Z & right +Z, 3 distinct segments each)
  ([-1, 1] as const).forEach((side) => {
    const stayPodG = new THREE.Group();
    stayPodG.name = `r13_c1_turn_stay_${side < 0 ? 'l' : 'r'}`;
    // Exact center along dropped monostay blade [-0.19, 0.275, ±0.024] -> [-0.505, 0.345, ±0.069] at t=0.62
    const px = -0.385;
    const py = 0.319;
    const pz = side * 0.0565;
    stayPodG.position.set(px, py, pz);
    stayPodG.rotation.z = Math.atan2(0.345 - 0.275, -0.505 - -0.19);
    if (side < 0) stayPodG.rotation.y = Math.PI;

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.012, 0.008), bezelMat);
    bezel.userData.budgetTier = 'standard';
    stayPodG.add(bezel);

    const segGeo = new THREE.BoxGeometry(0.014, 0.007, 0.003);
    const mats = side < 0 ? turnMatsL : turnMatsR;
    for (let z = 0; z < 3; z++) {
      // Inner (0) forward -> outer (2) rearward for clear passing-lane motion cue
      const seg = new THREE.Mesh(segGeo, mats[z]);
      seg.position.set(side < 0 ? (z - 1) * 0.016 : (1 - z) * 0.016, 0, 0.0042);
      seg.userData.budgetTier = 'standard';
      stayPodG.add(seg);
    }
    lightsG.add(stayPodG);
  });

  // Steered aero extension bar-end C1-TURN pods mounted inside barsGroup (zero steering drift!)
  ([-1, 1] as const).forEach((side) => {
    const grip = side < 0 ? barGripLeft : barGripRight;
    const mats = side < 0 ? turnMatsL : turnMatsR;
    const barEndG = new THREE.Group();
    barEndG.name = `r13_c1_turn_barend_${side < 0 ? 'l' : 'r'}`;
    barEndG.position.set(grip[0] + 0.018, grip[1] + 0.013, grip[2]);
    barEndG.rotation.z = -0.92;

    const housing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0102, 0.0108, 0.018, 10),
      bezelMat
    );
    housing.userData.budgetTier = 'standard';
    barEndG.add(housing);

    for (let z = 0; z < 3; z++) {
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0106 - z * 0.0005, 0.0106 - z * 0.0005, 0.0032, 10),
        mats[z]
      );
      ring.position.y = -0.0045 + z * 0.0048;
      ring.userData.budgetTier = 'standard';
      barEndG.add(ring);
    }
    barsGroup.add(barEndG);
  });

  // Recessed 700c amber side-visibility wheel rim optical rings (18 mm inboard of bead hook)
  const rimOuterR = wheelOuterR - 0.02 * 1.18; // 0.3214 m
  const opticalR = rimOuterR - 0.018; // 0.3034 m (18 mm inboard of tire bead hook!)
  const wheelRingMat = new THREE.MeshStandardMaterial({
    color: 0x2b2418,
    emissive: 0xf59e0b,
    emissiveIntensity: ctx.lightsOn ? 1.05 : 0.0,
    metalness: 0.14,
    roughness: 0.36,
  });
  const addWheelOpticalRings = (spinG: THREE.Group, zHalf: number, tag: string) => {
    const ringGeo = new THREE.TorusGeometry(opticalR, 0.0022, 6, 48);
    [-zHalf, zHalf].forEach((zOff) => {
      const ring = new THREE.Mesh(ringGeo, wheelRingMat);
      ring.name = `r13_rim_led_${tag}_${zOff > 0 ? 'r' : 'l'}`;
      ring.position.z = zOff;
      ring.userData.budgetTier = 'standard';
      ring.userData.isNonSolidHelper = true;
      ring.userData.skipZebra = true;
      spinG.add(ring);
    });
  };
  // Clear 80 mm front aero rim face (~0.0128m) and solid carbon rear disc shoulder (~0.0138m)
  addWheelOpticalRings(frontWheelSpin, 0.0132, 'front');
  addWheelOpticalRings(rearWheelSpin, 0.014, 'rear');

  registerLabelAnchor(ctx, {
    id: 'r13_lbl_c1_fwd',
    partId: 'r13_lights',
    label: 'SPK-LED-C1 Flush DRL',
    detail: 'Snap-in IP67 nose blade with EPDM O-ring & forward projection beam',
    category: 'Lighting',
    targetObject: fwdC1.group,
    localOffset: [0.008, 0, 0],
    leaderDir: [0.85, 0.45, 0.2],
  });
  registerLabelAnchor(ctx, {
    id: 'r13_lbl_c1_turn',
    partId: 'r13_lights',
    label: 'C1-TURN 3-Zone Sequential',
    detail: '1.5 Hz amber sequential turn pods on rear stays & aero bar ends',
    category: 'Lighting',
    targetObject: lightsG,
    localOffset: [-0.385, 0.325, 0.06],
    leaderDir: [-0.5, -0.5, 0.7],
  });

  ctx.registerPart(
    'r13_lights',
    'SPK-LED-C1 Flush Lights & Sequential Signals',
    'Lighting',
    'Standardized IP67 flush-mount C1 white DRL nose blade, rear brake-flare strip, 3-zone amber sequential turn signals on stays & aero bar ends, and recessed 700c amber rim visibility rings.',
    lightsG,
    [0.08, 0.14, 0],
    {
      r13_frame: { maxSocketOverlap: 0.03, alignmentTolerance: 0.08 },
    }
  );

  // =========================================================================
  // 2. REAR 3-FT (±0.9144 m) LASER SAFETY-LANE POD (`r13_laser_lane`)
  // =========================================================================
  const laserG = new THREE.Group();
  laserG.name = 'r13_laser_lane_assembly';

  // Twin-arm 50 mm European-standard rear mount bracket connecting flush onto Kammback face
  [-0.014, 0.014].forEach((bz) => {
    laserG.add(
      createTubeBetween(
        [tailSurfaceX + 0.002, mountHeightM, bz],
        [podCenterX + 0.011, mountHeightM, bz],
        0.0042,
        darkAlloyMat,
        8,
        true
      )
    );
  });

  // Compact molded IPX4 pod housing (72 × 30 × 28 mm)
  const podBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.03, 0.072),
    bezelMat
  );
  podBody.position.set(podCenterX, mountHeightM, 0);
  podBody.castShadow = true;
  podBody.userData.budgetTier = 'hero';
  laserG.add(podBody);

  // Opaque -15° downward eye-safe cutoff visor shroud overhanging rear diode face
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.0045, 0.074),
    epdmMat
  );
  visor.position.set(podCenterX - 0.017, mountHeightM + 0.0135, 0);
  visor.rotation.z = -(cutoffElevationDeg * Math.PI) / 180; // tilts rear lip downward 15°
  visor.userData.budgetTier = 'standard';
  laserG.add(visor);

  // 4-tick laser-etched height cam detent strip (45 / 60 / 75 / 90 cm) + M5 4 mm-hex lock bolt
  for (let i = 0; i < 4; i++) {
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(0.004, 0.0025, 0.006),
      new THREE.MeshStandardMaterial({
        color: createLaserDetentLabelColor(i),
        metalness: 0.3,
        roughness: 0.4,
      })
    );
    tick.position.set(podCenterX + 0.004, mountHeightM + 0.0158, -0.015 + i * 0.01);
    tick.userData.budgetTier = 'standard';
    tick.userData.isNonSolidHelper = true;
    laserG.add(tick);
  }
  const m5Bolt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0046, 0.0046, 0.005, 6),
    silverMat
  );
  m5Bolt.position.set(podCenterX - 0.006, mountHeightM + 0.0175, 0);
  m5Bolt.userData.budgetTier = 'background';
  m5Bolt.userData.isNonSolidHelper = true;
  laserG.add(m5Bolt);

  // Twin brass Ø8.0 mm diode barrels aimed downward/outward at exact θ_pod = 48.32°
  const diodeLensMats: THREE.MeshStandardMaterial[] = [];
  const laserProjections: THREE.Object3D[] = [];
  const stripeTex = createLaserStripeTexture();

  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xff1e2d,
    map: stripeTex,
    emissive: 0xff1a2a,
    emissiveMap: stripeTex,
    emissiveIntensity: 1.32,
    metalness: 0.0,
    roughness: 0.35,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: THREE.DoubleSide,
  });

  const fanMat = new THREE.MeshBasicMaterial({
    color: 0xff1a2a,
    transparent: true,
    opacity: 0.032,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  ([-1, 1] as const).forEach((side) => {
    const dz = side * diodeHalfPitchM;
    const barrelG = new THREE.Group();
    barrelG.position.set(diodeX, mountHeightM - 0.002, dz);
    // Point local -Y downward & outward by exact ±tiltRad around X
    barrelG.rotation.x = -side * tiltRad;

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0042, 0.0042, 0.014, 10),
      brassBarrelMat
    );
    barrel.position.y = -0.002;
    barrel.userData.budgetTier = 'standard';
    barrelG.add(barrel);

    const lensMat = new THREE.MeshStandardMaterial({
      color: 0x3b080c,
      emissive: 0xff1e2d,
      emissiveIntensity: ctx.lightsOn ? 1.32 : 0.0,
      roughness: 0.2,
      metalness: 0.1,
    });
    diodeLensMats.push(lensMat);
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0031, 0.0031, 0.003, 10),
      lensMat
    );
    lens.position.y = -0.0095;
    lens.userData.budgetTier = 'standard';
    barrelG.add(lens);
    laserG.add(barrelG);

    // Exact 3-ft (±0.9144 m) floor-grounded red laser stripe spanning x = -0.15 -> -3.20 m
    const stripeGeo = new THREE.PlaneGeometry(0.072, stripeLen);
    // Rotate flat onto XZ plane so texture V=0 starts bright near rear tire (-0.15) and fades to -3.20
    stripeGeo.rotateX(Math.PI / 2);
    stripeGeo.rotateY(-Math.PI / 2);
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.name = `r13_laser_stripe_3ft_${side < 0 ? 'l' : 'r'}`;
    stripe.position.set(stripeCenterX, stripeY, side * lateralOffsetM);
    stripe.visible = ctx.lightsOn;
    stripe.userData.isNonSolidHelper = true;
    stripe.userData.isDecal = true;
    stripe.userData.skipZebra = true;
    laserG.add(stripe);
    laserProjections.push(stripe);

    // Subtle downward additive laser fan triangle linking diode lens -> exact ground stripe
    const fanGeo = new THREE.BufferGeometry();
    fanGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(
        new Float32Array([
          diodeX,
          mountHeightM - 0.009,
          dz,
          stripeStartX,
          stripeY + 0.001,
          side * lateralOffsetM,
          stripeEndX,
          stripeY + 0.001,
          side * lateralOffsetM,
        ]),
        3
      )
    );
    fanGeo.computeVertexNormals();
    const fanMesh = new THREE.Mesh(fanGeo, fanMat);
    fanMesh.name = `r13_laser_fan_${side < 0 ? 'l' : 'r'}`;
    fanMesh.visible = ctx.lightsOn;
    fanMesh.userData.isNonSolidHelper = true;
    fanMesh.userData.isVolumetricLight = true;
    fanMesh.userData.skipZebra = true;
    laserG.add(fanMesh);
    laserProjections.push(fanMesh);
  });

  const applyControllerOutputs = (
    out: LightingControllerOutput,
    lightsOn: boolean,
    turnMode: TurnMode
  ) => {
    const laserActive = out.laserLanePwm > 0.01;
    for (const p of laserProjections) p.visible = laserActive;
    stripeMat.opacity = 0.94 * out.laserLanePwm;
    stripeMat.emissiveIntensity = Math.min(1.32, 1.32 * out.laserLanePwm);
    fanMat.opacity = 0.032 * out.laserLanePwm;
    for (const dm of diodeLensMats) {
      dm.emissiveIntensity = Math.min(1.32, 1.32 * out.laserLanePwm);
    }

    if ('emissiveIntensity' in fwdLensMat) {
      fwdLensMat.emissiveIntensity = Math.min(1.32, 1.32 * out.headlightDrlPwm);
    }
    if ('emissiveIntensity' in rearLensMat) {
      rearLensMat.emissiveIntensity = Math.min(1.32, 1.32 * out.tailBrakePwm);
    }

    wheelRingMat.emissiveIntensity = Math.min(1.05, 1.05 * out.headlightDrlPwm);
    wheelRingMat.color.setHex(out.headlightDrlPwm > 0.05 ? 0x92400e : 0x2b2418);

    const idleMarker = lightsOn && turnMode === 'off' ? 0.18 : 0.0;
    for (let i = 0; i < 3; i++) {
      const pwmL = Math.max(idleMarker, out.turnLeftZones[i] ?? 0);
      const pwmR = Math.max(idleMarker, out.turnRightZones[i] ?? 0);
      turnMatsL[i].emissiveIntensity = Math.min(1.32, 1.32 * pwmL);
      turnMatsR[i].emissiveIntensity = Math.min(1.32, 1.32 * pwmR);
      turnMatsL[i].color.setHex(pwmL > 0.35 ? 0xf59e0b : lightsOn ? 0x3b2810 : 0x2d2112);
      turnMatsR[i].color.setHex(pwmR > 0.35 ? 0xf59e0b : lightsOn ? 0x3b2810 : 0x2d2112);
    }
  };

  // Drive live outputs directly from compiled Rust/WASM lighting controller + bikeRoot turnSignalMode
  let lastElapsedSec = 0;
  ctx.addAnimatedCallback?.((_dt, elapsedSec) => {
    lastElapsedSec = elapsedSec;
    const lightsOn = ctx.getLightsOn ? ctx.getLightsOn() : ctx.lightsOn;
    const turnMode = readTurnSignalMode(laserG);
    const out = stepLightingControllerWithWasm({
      lightsEnabled: lightsOn,
      turnMode,
      decelG: 0,
      pitchDeg: 0,
      elapsedSec,
      laserPulseMode: false,
      boardTempC: 35,
      batteryV: 4.0,
    });
    applyControllerOutputs(out, lightsOn, turnMode);
  });

  // Respond instantaneously when user toggles Lights or Turn Signal while paused
  ctx.addViewStateCallback?.((st) => {
    const turnMode = readTurnSignalMode(laserG);
    const out = stepLightingControllerWithWasm({
      lightsEnabled: st.lightsOn,
      turnMode,
      decelG: 0,
      pitchDeg: 0,
      elapsedSec: lastElapsedSec,
      laserPulseMode: false,
      boardTempC: 35,
      batteryV: 4.0,
    });
    applyControllerOutputs(out, st.lightsOn, turnMode);
  });

  registerLabelAnchor(ctx, {
    id: 'r13_lbl_laser_pod',
    partId: 'r13_laser_lane',
    label: '3-ft Rear Laser Safety-Lane Pod',
    detail: `Symmetric ${tiltDeg.toFixed(2)}° [${optics.detentLabel}] 650 nm line diodes (${cutoffElevationDeg.toFixed(0)}° cutoff, ±${lateralOffsetM.toFixed(3)} m lane)`,
    category: 'Lighting',
    targetObject: podBody,
    localOffset: [0, 0.014, 0.025],
    leaderDir: [-0.85, 0.45, 0.35],
  });

  ctx.registerPart(
    'r13_laser_lane',
    '3-ft Rear Laser Safety-Lane Pod',
    'Lighting',
    `Standardized IPX4 tail pod with linked height-cam detent (${tiltDeg.toFixed(1)}° at 792 mm), −15° eye-safe downward cutoff visor, single M5 4 mm-hex lock bolt, and twin 650 nm floor safety lanes spaced exactly 3.0 ft (±0.914 m).`,
    laserG,
    [-0.28, 0.14, 0],
    {
      r13_frame: { maxSocketOverlap: 0.03, alignmentTolerance: 0.08 },
    }
  );
}
