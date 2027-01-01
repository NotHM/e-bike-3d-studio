import * as THREE from 'three';
import {
  RECUMBENT_PLATFORM_DATUMS,
  RECUMBENT_TANDEM_AUX_HARDPOINTS,
  getRecumbentBoltOnHardpoints,
  getRecumbentPlatformConfig,
  type RecumbentPlatformModelId,
} from '../logic/recumbentPlatformSpecs';

export interface RecumbentShellOverlayOptions {
  modelId: RecumbentPlatformModelId;
  twoSeaterMode: boolean;
  splitOpenRatio: number;
  xrayOn?: boolean;
  accentHex?: string;
  frameHex?: string;
}

function tagNonSolid(root: THREE.Object3D): void {
  root.traverse((obj) => {
    obj.userData.isNonSolidHelper = true;
  });
}

function parseHexColor(hex: string | undefined, fallback: number): number {
  if (!hex) return fallback;
  const cleaned = hex.trim().replace(/^#/, '');
  const parsed = Number.parseInt(cleaned, 16);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function makeTubeBetween(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  r1: number,
  r2: number,
  mat: THREE.Material,
  segs = 14
): THREE.Mesh {
  const va = new THREE.Vector3(a[0], a[1], a[2]);
  const vb = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = new THREE.Vector3().subVectors(vb, va);
  const len = Math.max(0.004, dir.length());
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, len, segs), mat);
  mesh.position.addVectors(va, vb).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

/**
 * Build an 18-deg CNC 6061-T6 alloy scarf sleeve wrapped with a 0.15 mm E-glass
 * galvanic isolation veil ring separating alloy hardware from CFRP shells.
 */
function buildGalvanicScarfCollar(
  pos: readonly [number, number, number],
  axisDir: readonly [number, number, number],
  innerR: number,
  lengthM: number,
  alloyMat: THREE.Material,
  eGlassMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  const dir = new THREE.Vector3(axisDir[0], axisDir[1], axisDir[2]).normalize();
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

  // CNC 6061-T6 alloy scarf barrel (18-deg tapered bonding collars at both ends)
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR + 0.004, innerR + 0.004, lengthM, 18),
    alloyMat
  );
  const taperTop = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR + 0.002, innerR + 0.0065, lengthM * 0.24, 18),
    alloyMat
  );
  taperTop.position.y = lengthM * 0.38;
  const taperBot = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR + 0.0065, innerR + 0.002, lengthM * 0.24, 18),
    alloyMat
  );
  taperBot.position.y = -lengthM * 0.38;

  // 0.15 mm E-glass galvanic isolation veil bands (visually proud +1.4 mm for inspection clarity)
  const veilMain = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR + 0.0072, innerR + 0.0072, lengthM * 0.62, 18, 1, true),
    eGlassMat
  );
  const veilRingTop = new THREE.Mesh(
    new THREE.TorusGeometry(innerR + 0.0066, 0.0022, 8, 20),
    eGlassMat
  );
  veilRingTop.rotation.x = Math.PI / 2;
  veilRingTop.position.y = lengthM * 0.32;
  const veilRingBot = veilRingTop.clone();
  veilRingBot.position.y = -lengthM * 0.32;

  g.add(core, taperTop, taperBot, veilMain, veilRingTop, veilRingBot);
  return g;
}

/** Sample Model Y sandwich fairing station (mirrors locked datums in recumbentPlatformSpecs.ts). */
function sampleFairingShellStation(
  x: number,
  stretch: number
): { halfZ: number; yBelly: number; yDeck: number } {
  const noseX = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.noseTipX;
  const tailX = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.tailBaseX - stretch;
  const bellyBase = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.bellyY;
  const waistHalfZ = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.waistHalfZ;

  let halfZ = waistHalfZ;
  if (x > 0.32) {
    const t = Math.max(0, Math.min(1, (noseX - x) / (noseX - 0.32)));
    halfZ = waistHalfZ * Math.pow(t, 0.56);
  } else if (x < -0.48 - stretch) {
    const t = Math.max(0, Math.min(1, (x - tailX) / (-0.48 - stretch - tailX)));
    halfZ = 0.132 + (waistHalfZ - 0.132) * Math.pow(t, 0.72);
  }

  let yBelly = bellyBase;
  if (x > 0.55) {
    const t = Math.max(0, Math.min(1, (x - 0.55) / (noseX - 0.55)));
    yBelly = bellyBase + 0.132 * t * t;
  } else if (x < tailX + 0.24) {
    const t = Math.max(0, Math.min(1, (tailX + 0.24 - x) / 0.24));
    yBelly = bellyBase + 0.102 * t * t;
  }

  let yDeck = 0.648;
  if (x > 0.34) {
    const t = Math.max(0, Math.min(1, (noseX - x) / (noseX - 0.34)));
    yDeck = 0.285 + (0.64 - 0.285) * Math.pow(t, 0.62);
  } else if (x < -0.48 - stretch) {
    const t = Math.max(0, Math.min(1, (x - tailX) / (-0.48 - stretch - tailX)));
    yDeck = 0.602 + (0.702 - 0.602) * Math.sin(t * Math.PI * 0.65);
  } else if (stretch > 0.01 && x < -0.48) {
    const t2 = Math.max(0, Math.min(1, (-0.48 - x) / stretch));
    yDeck = 0.652 + 0.032 * t2;
  }

  return { halfZ: Math.max(0.014, halfZ), yBelly, yDeck };
}

/**
 * Build one lofted half (-Z or +Z) of a pre-made 1.5 mm CFRP / PMI foam sandwich
 * aeromobile shell piece spanning [xMin, xMax].
 */
function buildFairingSandwichHalfGeo(
  xMin: number,
  xMax: number,
  sideSign: -1 | 1,
  stretch: number,
  xSteps = 12,
  arcSteps = 10
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const ringVerts = arcSteps + 1;

  for (let ix = 0; ix <= xSteps; ix++) {
    const x = xMin + ((xMax - xMin) * ix) / xSteps;
    const st = sampleFairingShellStation(x, stretch);
    const yMid = (st.yBelly + st.yDeck) * 0.5;
    const yHalf = Math.max(0.035, (st.yDeck - st.yBelly) * 0.5);

    for (let ia = 0; ia <= arcSteps; ia++) {
      const a = -Math.PI * 0.5 + (ia / arcSteps) * Math.PI;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      let z = sideSign * (0.002 + st.halfZ * Math.pow(Math.max(0, ca), 0.68));
      let y = yMid + sa * yHalf;

      // Sculpted inward wheel-well arch relief around frontX = 0.36, frontY = 0.26
      const dxW = x - RECUMBENT_PLATFORM_DATUMS.frontAxle.frontX;
      const dyW = y - RECUMBENT_PLATFORM_DATUMS.frontAxle.frontY;
      const distW = Math.hypot(dxW, dyW);
      if (distW < 0.295 && y < 0.54) {
        const tuck = Math.max(0, 1 - distW / 0.295);
        z *= 1 - 0.38 * tuck;
        y += 0.018 * tuck;
      }

      positions.push(x, y, z);
    }
  }

  for (let ix = 0; ix < xSteps; ix++) {
    for (let ia = 0; ia < arcSteps; ia++) {
      const a = ix * ringVerts + ia;
      const b = a + 1;
      const c = (ix + 1) * ringVerts + ia;
      const d = c + 1;
      if (sideSign > 0) {
        indices.push(a, c, b, b, c, d);
      } else {
        indices.push(a, b, c, b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Interactive 3D Pre-Made Framebuilder Carbon/Composite Shell Overlay for 1P & 2P
 * Classic Recumbent (`rtrike_08`) and Model Y Electric Aeromobile (`model_y_14`).
 *
 * - `rtrike_08`: Shared 3-zone graduated carbon spine clamshell (5.8 mm joints / 2.8 mm tube),
 *   bowed crossbeam shell + kingpin shrouds, optional 620 mm 2P tandem stretch sleeve,
 *   18° CNC alloy scarf sleeves + 0.15 mm E-glass galvanic isolation rings, molded internal
 *   hydraulic/shift conduit tunnels, pre-made S-curved bucket seat shell(s), and 6 bolt-on
 *   fairing hardpoint bobbins.
 * - `model_y_14`: Retains every shared chassis shell AND bolts on the 3-piece 1.5 mm sandwich
 *   aeromobile shell (Nose + Center + 2P Stretch & Targa Arch + Kammback Tail), EPDM canopy,
 *   trunk & 960Wh keel battery weather seal lips, plus anodized 6061-T6 ESC keel chill-plate louvers.
 */
export function buildRecumbentModelYShellOverlay(opts: RecumbentShellOverlayOptions): THREE.Group {
  const { modelId, twoSeaterMode } = opts;
  const split = Math.max(0, Math.min(1, opts.splitOpenRatio));
  const xrayOn = Boolean(opts.xrayOn);

  const frameColor = parseHexColor(opts.frameHex, 0x1e2430);
  const accentColor = parseHexColor(
    opts.accentHex,
    modelId === 'model_y_14' ? 0x38bdf8 : 0x84cc16
  );

  const cfg = getRecumbentPlatformConfig(twoSeaterMode);
  const stretch = cfg.stretchM;
  const rearX = cfg.rearAxle[0];
  const frontX = RECUMBENT_PLATFORM_DATUMS.frontAxle.frontX;
  const frontY = RECUMBENT_PLATFORM_DATUMS.frontAxle.frontY;
  const kingpinHalf = RECUMBENT_PLATFORM_DATUMS.frontAxle.kingpinHalf;
  const couplerX = RECUMBENT_PLATFORM_DATUMS.coupler.forwardX;
  const hx = couplerX - stretch;

  const root = new THREE.Group();
  root.name = `recumbent_modely_shell_overlay_${modelId}_${twoSeaterMode ? '2p' : '1p'}`;

  // Shared materials
  const carbonShellMat = new THREE.MeshPhysicalMaterial({
    color: xrayOn ? 0x38bdf8 : frameColor,
    metalness: xrayOn ? 0.24 : 0.3,
    roughness: xrayOn ? 0.2 : 0.34,
    clearcoat: 0.72,
    transparent: true,
    opacity: xrayOn ? 0.32 : 0.9,
    side: THREE.DoubleSide,
    depthWrite: !xrayOn,
  });
  const fairingSkinMat = new THREE.MeshPhysicalMaterial({
    color: xrayOn ? 0x38bdf8 : 0xe2e8f0,
    metalness: xrayOn ? 0.22 : 0.16,
    roughness: xrayOn ? 0.2 : 0.24,
    clearcoat: 0.88,
    transparent: true,
    opacity: xrayOn ? 0.26 : 0.84,
    side: THREE.DoubleSide,
    depthWrite: !xrayOn,
  });
  const tandemSleeveMat = new THREE.MeshPhysicalMaterial({
    color: xrayOn ? 0xf59e0b : 0x262f3f,
    emissive: xrayOn ? 0x78350f : 0x000000,
    emissiveIntensity: xrayOn ? 0.22 : 0,
    metalness: 0.32,
    roughness: 0.32,
    clearcoat: 0.74,
    transparent: true,
    opacity: xrayOn ? 0.44 : 0.92,
    side: THREE.DoubleSide,
    depthWrite: !xrayOn,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    metalness: 0.38,
    roughness: 0.32,
  });
  const alloyScarfMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    metalness: 0.88,
    roughness: 0.22,
  });
  const eGlassVeilMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0x854d0e,
    emissiveIntensity: 0.24,
    metalness: 0.12,
    roughness: 0.42,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const joggleEpoxyMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x065f46,
    emissiveIntensity: 0.35,
    metalness: 0.15,
    roughness: 0.38,
  });
  const brakeConduitMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.35,
    roughness: 0.32,
    metalness: 0.2,
  });
  const hvShiftConduitMat = new THREE.MeshStandardMaterial({
    color: modelId === 'model_y_14' ? 0xf97316 : 0x94a3b8,
    emissive: modelId === 'model_y_14' ? 0x9a3412 : 0x1e293b,
    emissiveIntensity: 0.3,
    roughness: 0.36,
    metalness: 0.25,
  });
  const epdmSealMat = new THREE.MeshStandardMaterial({
    color: 0x059669,
    emissive: 0x022c22,
    emissiveIntensity: 0.35,
    roughness: 0.78,
    metalness: 0.05,
  });
  const foamCoreRibMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.62,
    metalness: 0.2,
    side: THREE.DoubleSide,
  });
  const chillPlateMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.92,
    roughness: 0.18,
  });

  const ownedMaterials: THREE.Material[] = [
    carbonShellMat,
    fairingSkinMat,
    tandemSleeveMat,
    accentMat,
    alloyScarfMat,
    eGlassVeilMat,
    joggleEpoxyMat,
    brakeConduitMat,
    hvShiftConduitMat,
    epdmSealMat,
    foamCoreRibMat,
    chillPlateMat,
  ];
  root.userData.disposeMaterials = () => {
    for (const m of ownedMaterials) m.dispose();
  };

  // =========================================================================
  // 1. SHARED 3-ZONE CARBON SPINE MONOCOQUE SHELL + 2P 620 MM STRETCH SLEEVE
  // =========================================================================
  const spineShellG = new THREE.Group();
  spineShellG.name = 'recumbent_spine_carbon_shell';
  root.add(spineShellG);

  const spineSep = split * 0.16;

  // Front 1P Spine contour (x = +0.49 .. -0.22)
  const frontShellPts: Array<[number, number]> = [
    [0.49, 0.378],
    [0.34, 0.336],
    [-0.14, 0.308],
    [couplerX, 0.324],
    [couplerX, 0.246],
    [-0.14, 0.234],
    [0.34, 0.264],
    [0.48, 0.312],
  ];
  // Rear 1P/2P Stay Triangle contour
  const rearShellPts: Array<[number, number]> = [
    [hx, 0.324],
    [hx - 0.20, 0.585],
    [rearX - 0.025, 0.36],
    [rearX - 0.025, 0.302],
    [hx - 0.12, 0.305],
    [hx, 0.246],
  ];

  const makeClamshellHalves = (
    pts: Array<[number, number]>,
    mat: THREE.Material,
    depth = 0.036,
    holePts?: Array<[number, number]>
  ) => {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
    shape.closePath();
    if (holePts && holePts.length >= 3) {
      const hole = new THREE.Path();
      hole.moveTo(holePts[0][0], holePts[0][1]);
      for (let i = 1; i < holePts.length; i++) hole.lineTo(holePts[i][0], holePts[i][1]);
      hole.closePath();
      shape.holes.push(hole);
    }

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 3,
    });

    for (const sideSign of [-1, 1] as const) {
      const hG = new THREE.Group();
      hG.position.z = sideSign * spineSep;
      const mesh = new THREE.Mesh(geo, mat);
      if (sideSign < 0) {
        mesh.scale.z = -1;
        mesh.position.z = -0.002;
      } else {
        mesh.position.z = 0.002;
      }
      hG.add(mesh);

      // Stepped 0.25 mm structural epoxy joggle bondline bead on Left (-Z) mating seam
      if (sideSign < 0) {
        const lipCurve = new THREE.CatmullRomCurve3(
          pts.map(([x, y]) => new THREE.Vector3(x, y, -0.001)),
          true
        );
        hG.add(new THREE.Mesh(new THREE.TubeGeometry(lipCurve, 36, 0.0032, 6, true), joggleEpoxyMat));
      }
      spineShellG.add(hG);
    }
  };

  makeClamshellHalves(frontShellPts, carbonShellMat, 0.036);
  makeClamshellHalves(rearShellPts, carbonShellMat, 0.032, [
    [hx - 0.19, 0.375],
    [hx - 0.225, 0.505],
    [rearX + 0.11, 0.365],
  ]);

  // Accent shoulder rib along main spine
  for (const sideSign of [-1, 1] as const) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.011, 0.006), accentMat);
    stripe.position.set(0.11, 0.31, sideSign * (0.045 + spineSep));
    stripe.rotation.z = 0.08;
    spineShellG.add(stripe);
  }

  // Optional 2P 620 mm Tandem Stretch Carbon Sleeve (-0.22 .. -0.84) + Twin Billet Collar Clamps
  if (twoSeaterMode) {
    const stretchPts: Array<[number, number]> = [
      [couplerX, 0.326],
      [couplerX - 0.62, 0.326],
      [couplerX - 0.62, 0.244],
      [couplerX, 0.244],
    ];
    makeClamshellHalves(stretchPts, tandemSleeveMat, 0.038);

    // Internal transverse stiffening bulkheads inside the 620 mm stretch sleeve
    for (const bx of [-0.36, -0.53, -0.7]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.068, 0.058), foamCoreRibMat);
      rib.position.set(bx, 0.285, 0);
      spineShellG.add(rib);
    }
    for (const sideSign of [-1, 1] as const) {
      const sAccent = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.012, 0.006), accentMat);
      sAccent.position.set(couplerX - 0.31, 0.305, sideSign * (0.048 + spineSep));
      spineShellG.add(sAccent);
    }
  }

  // =========================================================================
  // 2. BOWED FRONT CROSSBEAM CARBON SHELL + KINGPIN UPRIGHT SHROUDS
  // =========================================================================
  const xbeamShellG = new THREE.Group();
  xbeamShellG.name = 'recumbent_crossbeam_carbon_shell';
  root.add(xbeamShellG);

  const xbSplitY = split * 0.075;
  const xbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(frontX, 0.265, -kingpinHalf),
    new THREE.Vector3(frontX - 0.042, 0.268, -0.26),
    new THREE.Vector3(0.305, 0.295, 0),
    new THREE.Vector3(frontX - 0.042, 0.268, 0.26),
    new THREE.Vector3(frontX, 0.265, kingpinHalf),
  ]);
  const xbTubeTop = new THREE.Mesh(new THREE.TubeGeometry(xbCurve, 28, 0.029, 12, false), carbonShellMat);
  xbTubeTop.position.y = xbSplitY;
  xbeamShellG.add(xbTubeTop);

  // Twin Aero Kingpin Upright Shrouds (angled 12° KPI / 8° Caster)
  const kpiRad = THREE.MathUtils.degToRad(RECUMBENT_PLATFORM_DATUMS.frontAxle.kpiDeg);
  const casterRad = THREE.MathUtils.degToRad(RECUMBENT_PLATFORM_DATUMS.frontAxle.casterDeg);
  for (const sideSign of [-1, 1] as const) {
    const shroud = new THREE.Group();
    shroud.position.set(frontX, frontY, sideSign * (kingpinHalf + split * 0.06));
    shroud.rotation.set(-sideSign * kpiRad, 0, casterRad);
    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.135, 16), carbonShellMat);
    blade.scale.set(1.38, 1, 0.72);
    shroud.add(blade);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.105, 0.006), accentMat);
    trim.position.set(0.029, 0, 0);
    shroud.add(trim);
    xbeamShellG.add(shroud);
  }

  // =========================================================================
  // 3. 18° CNC ALLOY SCARF SLEEVES + 0.15 MM E-GLASS GALVANIC ISOLATION RINGS
  // =========================================================================
  const hardwareG = new THREE.Group();
  hardwareG.name = 'recumbent_galvanic_scarf_hardware';
  root.add(hardwareG);

  // Boom nose telescoping scarf collar
  hardwareG.add(
    buildGalvanicScarfCollar([0.48, 0.345, 0], [0.94, 0.34, 0], 0.028, 0.072, alloyScarfMat, eGlassVeilMat)
  );
  // Mid-frame CNC coupler collar (+ Aft 2P billet coupler collar when tandem active)
  const couplerXs = twoSeaterMode ? [couplerX, couplerX - 0.62] : [couplerX];
  for (const cx of couplerXs) {
    hardwareG.add(
      buildGalvanicScarfCollar([cx, 0.285, 0], [1, 0, 0], 0.036, 0.066, alloyScarfMat, eGlassVeilMat)
    );
  }
  // Left & Right front kingpin bearing scarf barrels
  for (const sideSign of [-1, 1] as const) {
    const kDir = new THREE.Vector3(0, 1, 0).applyEuler(
      new THREE.Euler(-sideSign * kpiRad, 0, casterRad)
    );
    hardwareG.add(
      buildGalvanicScarfCollar(
        [frontX, frontY, sideSign * kingpinHalf],
        [kDir.x, kDir.y, kDir.z],
        0.015,
        0.088,
        alloyScarfMat,
        eGlassVeilMat
      )
    );
    // Rear dropout alloy plates + E-glass galvanic shim collar
    const dropZ = sideSign * RECUMBENT_PLATFORM_DATUMS.rearEnd.dropoutHalfZ;
    const dropPlate = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.048, 0.012), alloyScarfMat);
    dropPlate.position.set(rearX, 0.33, dropZ);
    const dropVeil = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.054, 0.004), eGlassVeilMat);
    dropVeil.position.set(rearX, 0.33, dropZ - sideSign * 0.007);
    hardwareG.add(dropPlate, dropVeil);
  }

  // 6 Co-Bonded Bolt-On Fairing Hardpoint M8 Bobbins + E-Glass Isolator Washers + Frame Struts
  const hardpoints = getRecumbentBoltOnHardpoints(twoSeaterMode);
  for (const { position, frameAnchor } of hardpoints) {
    const hpBobbin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.022, 12), alloyScarfMat);
    hpBobbin.position.set(position[0], position[1], position[2]);
    const hpVeil = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.0026, 8, 16), eGlassVeilMat);
    hpVeil.rotation.x = Math.PI / 2;
    hpVeil.position.set(position[0], position[1] + 0.004, position[2]);
    hardwareG.add(
      hpBobbin,
      hpVeil,
      makeTubeBetween(frameAnchor, position, 0.007, 0.007, alloyScarfMat, 8)
    );
  }
  if (twoSeaterMode) {
    for (const aux of RECUMBENT_TANDEM_AUX_HARDPOINTS) {
      const auxBobbin = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.02, 12), alloyScarfMat);
      auxBobbin.position.set(aux.pos[0], aux.pos[1], aux.pos[2]);
      hardwareG.add(auxBobbin);
    }
  }

  // =========================================================================
  // 4. INTERNAL MOLDED HYDRAULIC BRAKE & SHIFT / 48V CONDUIT TUNNELS
  // =========================================================================
  const conduitG = new THREE.Group();
  conduitG.name = 'recumbent_internal_conduit_tunnels';
  root.add(conduitG);

  // Front Left & Right internal crossbeam hydraulic brake tunnels
  for (const sideSign of [-1, 1] as const) {
    const fBrakeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, 0.285, sideSign * 0.016),
      new THREE.Vector3(0.28, 0.292, sideSign * 0.016),
      new THREE.Vector3(0.312, 0.288, sideSign * 0.14),
      new THREE.Vector3(frontX - 0.038, 0.268, sideSign * 0.29),
      new THREE.Vector3(frontX - 0.048, frontY + 0.048, sideSign * (kingpinHalf + 0.022)),
    ]);
    conduitG.add(
      new THREE.Mesh(new THREE.TubeGeometry(fBrakeCurve, 26, 0.006, 8, false), brakeConduitMat)
    );
  }

  // Continuous Rear Left (-Z) Hydraulic Brake Conduit Tunnel along Spine
  const rBrakeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, 0.282, -0.018),
    new THREE.Vector3(couplerX, 0.285, -0.018),
    ...(twoSeaterMode ? [new THREE.Vector3(couplerX - 0.62, 0.285, -0.018)] : []),
    new THREE.Vector3(hx - 0.13, 0.34, -0.052),
    new THREE.Vector3(rearX + 0.05, 0.395, -0.082),
  ]);
  conduitG.add(
    new THREE.Mesh(new THREE.TubeGeometry(rBrakeCurve, 28, 0.0062, 8, false), brakeConduitMat)
  );

  // Continuous Right (+Z) Shift / 48V Motor Phase Harness Tunnel along Spine
  const hvShiftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.22, 0.275, 0.018),
    new THREE.Vector3(couplerX, 0.285, 0.018),
    ...(twoSeaterMode ? [new THREE.Vector3(couplerX - 0.62, 0.285, 0.018)] : []),
    new THREE.Vector3(hx - 0.13, 0.335, 0.056),
    new THREE.Vector3(rearX + 0.02, 0.335, 0.092),
  ]);
  conduitG.add(
    new THREE.Mesh(new THREE.TubeGeometry(hvShiftCurve, 28, 0.0078, 8, false), hvShiftConduitMat)
  );

  // =========================================================================
  // 5. PRE-MADE S-CURVED CARBON BUCKET SEAT SHELL(S) (1P PILOT + 2P STOKER)
  // =========================================================================
  const seatShellShape = new THREE.Shape();
  seatShellShape.moveTo(0.14, 0.008);
  seatShellShape.quadraticCurveTo(0.015, -0.008, -0.06, 0.02);
  seatShellShape.quadraticCurveTo(-0.15, 0.11, -0.22, 0.22);
  seatShellShape.quadraticCurveTo(-0.29, 0.33, -0.328, 0.425);
  seatShellShape.lineTo(-0.34, 0.418);
  seatShellShape.quadraticCurveTo(-0.30, 0.322, -0.232, 0.212);
  seatShellShape.quadraticCurveTo(-0.16, 0.10, -0.068, 0.008);
  seatShellShape.quadraticCurveTo(0.02, -0.02, 0.142, -0.004);
  seatShellShape.closePath();

  const seatShellGeo = new THREE.ExtrudeGeometry(seatShellShape, {
    depth: 0.265,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 14,
  });
  seatShellGeo.translate(0, 0, -0.1325);

  const seatStations: Array<[number, number, number]> = twoSeaterMode
    ? [
        [-0.17, 0.365, 0],
        [-0.78, 0.395, 0],
      ]
    : [[-0.17, 0.365, 0]];
  for (const [sx, sy, sz] of seatStations) {
    const sMesh = new THREE.Mesh(seatShellGeo, carbonShellMat);
    sMesh.position.set(sx, sy + split * 0.055, sz);
    root.add(sMesh);
  }

  // =========================================================================
  // 6. MODEL Y BOLT-ON 3-PIECE SANDWICH AEROMOBILE SHELL + EPDM SEALS + ESC CHILL-PLATE
  // =========================================================================
  if (modelId === 'model_y_14') {
    const aeroShellG = new THREE.Group();
    aeroShellG.name = 'modely_bolt_on_3piece_aero_shell';
    root.add(aeroShellG);

    const latSep = split * 0.24;
    const axSep = split * 0.068;
    const noseTipX = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.noseTipX;
    const noseSplitX = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.noseToCenterSplitX;
    const centerSplit1P = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.centerToTailSplitBaseX;
    const tailSplitX = centerSplit1P - stretch;
    const tailEndX = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.tailBaseX - stretch;

    const pieces: Array<{
      name: string;
      xMin: number;
      xMax: number;
      axShift: number;
      mat: THREE.Material;
    }> = [
      { name: 'piece1_nose_cone_shell', xMin: noseSplitX, xMax: noseTipX, axShift: axSep, mat: fairingSkinMat },
      { name: 'piece2_cockpit_tub_shell', xMin: centerSplit1P, xMax: noseSplitX, axShift: 0, mat: fairingSkinMat },
      ...(twoSeaterMode
        ? [
            {
              name: 'piece2b_tandem_620_shell_insert',
              xMin: tailSplitX,
              xMax: centerSplit1P,
              axShift: -axSep * 0.55,
              mat: tandemSleeveMat,
            },
          ]
        : []),
      {
        name: 'piece3_kammback_tail_shell',
        xMin: tailEndX,
        xMax: tailSplitX,
        axShift: -axSep * (twoSeaterMode ? 1.35 : 1.0),
        mat: fairingSkinMat,
      },
    ];

    for (const p of pieces) {
      const pG = new THREE.Group();
      pG.name = p.name;
      pG.position.x = p.axShift;

      for (const sideSign of [-1, 1] as const) {
        const halfG = new THREE.Group();
        halfG.position.z = sideSign * latSep;
        const geo = buildFairingSandwichHalfGeo(p.xMin, p.xMax, sideSign, stretch, 11, 10);
        halfG.add(new THREE.Mesh(geo, p.mat));

        // Internal sandwich PMI foam-core transverse stiffening ribs (visible in X-Ray / split!)
        const midX = (p.xMin + p.xMax) * 0.5;
        const st = sampleFairingShellStation(midX, stretch);
        const ribCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(midX, st.yBelly + 0.02, sideSign * 0.04),
          new THREE.Vector3(midX, (st.yBelly + st.yDeck) * 0.5, sideSign * (st.halfZ - 0.015)),
          new THREE.Vector3(midX, st.yDeck - 0.02, sideSign * 0.08),
        ]);
        halfG.add(new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 12, 0.006, 6, false), foamCoreRibMat));

        // Accent waterline aerodynamic character crease along shell flank
        const creasePts: THREE.Vector3[] = [];
        for (let k = 0; k <= 6; k++) {
          const cx = p.xMin + ((p.xMax - p.xMin) * k) / 6;
          const cst = sampleFairingShellStation(cx, stretch);
          creasePts.push(
            new THREE.Vector3(cx, (cst.yBelly + cst.yDeck) * 0.52, sideSign * (cst.halfZ + 0.004))
          );
        }
        halfG.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(creasePts), 14, 0.0038, 6, false),
            accentMat
          )
        );

        pG.add(halfG);
      }

      // 2P Central Carbon Targa Roll-Hoop Arch at x = -0.46 m
      if (p.name === 'piece2b_tandem_620_shell_insert') {
        const hoopCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.46, 0.65, -0.255),
          new THREE.Vector3(-0.46, 0.94, -0.21),
          new THREE.Vector3(-0.46, 1.055, 0),
          new THREE.Vector3(-0.46, 0.94, 0.21),
          new THREE.Vector3(-0.46, 0.65, 0.255),
        ]);
        pG.add(new THREE.Mesh(new THREE.TubeGeometry(hoopCurve, 22, 0.018, 10, false), carbonShellMat));
      }

      aeroShellG.add(pG);
    }

    // Zero-gap bolted structural tie-brackets linking shell flanks to all 6 chassis hardpoints
    for (const { position } of hardpoints) {
      const s = position[2] >= 0 ? 1 : -1;
      const st = sampleFairingShellStation(position[0], stretch);
      aeroShellG.add(
        makeTubeBetween(
          position,
          [position[0], position[1], s * (st.halfZ - 0.008 + latSep)],
          0.008,
          0.007,
          alloyScarfMat,
          8
        )
      );
    }

    // EPDM Weather Seal Lips (Canopy Coamings + Kammback Trunk Hatch + Keel 960Wh Battery Drawer)
    const epdmG = new THREE.Group();
    epdmG.name = 'modely_epdm_weather_seals';
    const addEpdmLoop = (pts: Array<[number, number, number]>, r = 0.0055) => {
      const curve = new THREE.CatmullRomCurve3(
        pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
        true
      );
      epdmG.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 36, r, 8, true), epdmSealMat));
    };

    // 1P Pilot Canopy Coaming EPDM Seal Lip
    addEpdmLoop([
      [0.34, 0.642, 0],
      [0.14, 0.652, -0.22],
      [-0.22, 0.648, -0.252],
      [-0.47, 0.665, -0.235],
      [-0.47, 0.665, 0.235],
      [-0.22, 0.648, 0.252],
      [0.14, 0.652, 0.22],
    ]);

    // 2P Stoker Canopy Coaming EPDM Seal Lip
    if (twoSeaterMode) {
      addEpdmLoop([
        [-0.47, 0.668, 0],
        [-0.58, 0.676, -0.238],
        [-0.86, 0.684, -0.242],
        [-1.10, 0.696, -0.215],
        [-1.10, 0.696, 0.215],
        [-0.86, 0.684, 0.242],
        [-0.58, 0.676, 0.238],
      ]);
    }

    // Rear Kammback Trunk Hatch EPDM Seal Lip
    addEpdmLoop(
      [
        [tailSplitX - 0.04, 0.68, -0.165],
        [tailEndX + 0.04, 0.61, -0.115],
        [tailEndX + 0.04, 0.34, -0.115],
        [tailEndX + 0.04, 0.34, 0.115],
        [tailEndX + 0.04, 0.61, 0.115],
        [tailSplitX - 0.04, 0.68, 0.165],
      ],
      0.005
    );

    // Keel 960Wh Battery Slide-Drawer IP66 EPDM Gland Seal Lip (y = 0.165)
    const kb = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.keelBattery;
    addEpdmLoop(
      [
        [kb.xMax, kb.yMin, -kb.halfZ],
        [kb.xMin, kb.yMin, -kb.halfZ],
        [kb.xMin, kb.yMin, kb.halfZ],
        [kb.xMax, kb.yMin, kb.halfZ],
      ],
      0.0062
    );
    aeroShellG.add(epdmG);

    // Co-Bonded 6061-T6 ESC Keel Chill-Plate, NACA Nose Intakes & Aft Exhaust Louvers
    const thermalG = new THREE.Group();
    thermalG.name = 'modely_esc_keel_chill_plate_louvers';
    const plateBase = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.008, 0.076), chillPlateMat);
    plateBase.position.set(0.04, 0.147, 0);
    thermalG.add(plateBase);

    // E-glass galvanic perimeter gasket separating anodized chill-plate from carbon belly
    const chillVeil = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.004, 0.086), eGlassVeilMat);
    chillVeil.position.set(0.04, 0.151, 0);
    thermalG.add(chillVeil);

    // 5 longitudinal machined heatsink cooling fins under chill-plate
    for (let f = -2; f <= 2; f++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.138, 0.006, 0.003), chillPlateMat);
      fin.position.set(0.04, 0.141, f * 0.015);
      thermalG.add(fin);
    }

    // 6 angled aft belly exhaust louver slats clearing ESC heat aft of chill-plate
    for (let i = 0; i < 6; i++) {
      const louver = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.004, 0.082), accentMat);
      louver.position.set(-0.055 - i * 0.022, 0.146, 0);
      louver.rotation.z = -0.35;
      thermalG.add(louver);
    }

    // Twin forward NACA nose cooling duct bezels
    for (const sideSign of [-1, 1] as const) {
      const naca = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.014, 0.036), chillPlateMat);
      naca.position.set(0.66 + axSep, 0.215, sideSign * (0.115 + latSep * 0.5));
      naca.rotation.y = sideSign * 0.22;
      thermalG.add(naca);
    }
    aeroShellG.add(thermalG);
  }

  tagNonSolid(root);
  return root;
}
