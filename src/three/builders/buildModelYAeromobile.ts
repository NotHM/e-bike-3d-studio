import * as THREE from 'three';
import {
  attachHeadlightBeam,
  createCableHarness,
  createChamferedEnclosure,
  createCurvedTube,
  createFenderArc,
  createHardwareFasteners,
  createLoftedHull,
  createTubeBetween,
  registerCompartmentSubgroup,
  registerLabelAnchor,
  registerSubgroupExplode,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';
import {
  buildRecumbentCore,
  RECUMBENT_SHARED_DATUMS,
} from '../modules/recumbentCoreModule';

/**
 * 36-segment compound superellipse cross-section in YZ spanning exact belly `yBot`
 * to upper deck `yTop` with half-width `halfZ`.
 */
function aeroFuselageSectionYZ(
  yBot: number,
  yTop: number,
  halfZ: number,
  segs = 36
): Array<[number, number]> {
  const cy = (yBot + yTop) * 0.5;
  const ry = Math.max(0.012, (yTop - yBot) * 0.5);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const yPow = ca < 0 ? 0.68 : 0.88;
    const zPow = ca < 0 ? 0.74 : 0.84;
    const y = cy + Math.sign(ca) * Math.pow(Math.abs(ca), yPow) * ry;
    const z = Math.sign(sa) * Math.pow(Math.abs(sa), zPow) * halfZ;
    pts.push([y, z]);
  }
  return pts;
}

/**
 * 36-vertex open-top U-tub cross-section in YZ for seamless cockpit waist continuity
 * with constant wall thickness and zero self-intersection even over the rear wheel arch.
 */
function aeroCockpitTubSectionYZ(
  yBot: number,
  ySill: number,
  halfZ: number,
  wall = 0.016,
  arcSteps = 18
): Array<[number, number]> {
  const ry = Math.max(0.032, ySill - yBot);
  const pts: Array<[number, number]> = [];
  // Flat-bottom automotive aero undertray (sin^0.34) cleanly encloses keel battery & chainline
  for (let i = 0; i <= arcSteps; i++) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * halfZ;
    const y = ySill - Math.pow(Math.sin(theta), 0.34) * ry;
    pts.push([y, z]);
  }
  const innerZ = Math.max(0.04, halfZ - wall);
  const effWallY = Math.min(wall * 0.72, ry * 0.42);
  const innerRy = Math.max(0.016, ry - effWallY);
  for (let i = arcSteps; i >= 0; i--) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * innerZ;
    const y = ySill - Math.pow(Math.sin(theta), 0.34) * innerRy;
    pts.push([y, z]);
  }
  return pts;
}

/**
 * Smooth 36-vertex smoked polycarbonate fighter canopy arch seated flush on cockpit sills.
 */
function aeroCanopyArchSectionYZ(
  ySill: number,
  yCrown: number,
  halfZ: number,
  wall = 0.011,
  arcSteps = 18
): Array<[number, number]> {
  const rise = Math.max(0.016, yCrown - ySill);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= arcSteps; i++) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * halfZ;
    const y = ySill + Math.pow(Math.sin(theta), 0.84) * rise;
    pts.push([y, z]);
  }
  const innerZ = Math.max(0.02, halfZ - wall);
  const innerRise = Math.max(0.008, rise - wall);
  for (let i = arcSteps; i >= 0; i--) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * innerZ;
    const y = ySill + Math.pow(Math.sin(theta), 0.84) * innerRise;
    pts.push([y, z]);
  }
  return pts;
}

/**
 * Crisp recessed OLED cockpit instrument display texture (speed, Wh, range, SOC).
 * Browser builds a sharp 512x256 CanvasTexture; headless Node/Bun safely falls back
 * to a compact DataTexture so `geometryAudit.ts` runs cleanly without a DOM.
 */
function createModelYOledDisplayTexture(): THREE.Texture {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const c = canvas.getContext('2d');
    if (c) {
      // Deep calm OLED slate backdrop
      c.fillStyle = '#090d14';
      c.fillRect(0, 0, 512, 256);

      // Subtle brushed top divider & minimal automotive frame
      c.strokeStyle = '#1e293b';
      c.lineWidth = 3;
      c.strokeRect(10, 10, 492, 236);

      // Mode & header telemetry row (100% white-label)
      c.fillStyle = '#a3e635';
      c.font = 'bold 20px ui-monospace, SFMono-Regular, Menlo, monospace';
      c.fillText('AERO MODE 3', 28, 44);
      c.fillStyle = '#94a3b8';
      c.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
      c.fillText('HVAC 70°F · REGEN', 292, 44);

      c.strokeStyle = '#1e293b';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(24, 58);
      c.lineTo(488, 58);
      c.stroke();

      // Primary speed readout
      c.fillStyle = '#f8fafc';
      c.font = 'bold 92px system-ui, -apple-system, sans-serif';
      c.fillText('32', 28, 156);
      c.fillStyle = '#94a3b8';
      c.font = 'bold 24px ui-monospace, SFMono-Regular, Menlo, monospace';
      c.fillText('MPH', 142, 154);

      // Right-hand EV battery, Wh & range readouts
      c.fillStyle = '#e2e8f0';
      c.font = 'bold 26px ui-monospace, SFMono-Regular, Menlo, monospace';
      c.fillText('95% SOC', 274, 106);
      c.fillStyle = '#a3e635';
      c.font = '600 22px ui-monospace, SFMono-Regular, Menlo, monospace';
      c.fillText('960 Wh · 68 MI', 274, 142);

      // Crisp segmented SOC bar
      c.fillStyle = '#1e293b';
      c.fillRect(28, 186, 456, 22);
      c.fillStyle = '#a3e635';
      c.fillRect(32, 190, 424, 14);

      // Bottom efficiency telemetry strip
      c.fillStyle = '#64748b';
      c.font = '600 16px ui-monospace, SFMono-Regular, Menlo, monospace';
      c.fillText('14.1 Wh/MI   ·   CdA 0.142 m²   ·   CANOPY LOCKED', 28, 232);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      return tex;
    }
  }

  // Headless Node/Bun deterministic fallback
  const data = new Uint8Array(64 * 32 * 4);
  for (let i = 0; i < 64 * 32; i++) {
    const idx = i * 4;
    data[idx] = 18;
    data[idx + 1] = 28;
    data[idx + 2] = 42;
    data[idx + 3] = 255;
  }
  const fallback = new THREE.DataTexture(data, 64, 32, THREE.RGBAFormat, THREE.UnsignedByteType);
  fallback.colorSpace = THREE.SRGBColorSpace;
  fallback.needsUpdate = true;
  return fallback;
}

/**
 * Model Y (`model_y_14`) — Bolt-On Electric Aeromobile (1P Solo & 2P Inline Tandem).
 *
 * Built verbatim on the shared Classic Recumbent (`rtrike_08`) chassis core
 * (`recumbentCoreModule.ts`) — reusing the exact hydroformed spine, mid-frame CNC
 * coupler (+620 mm 2P stretch), transverse Ackermann crossbeam, steerable 20" wire
 * front wheels, telescoping crank boom (`my14_crank_boom`), multi-idler ISO 606
 * drivetrain, and breathable mesh bucket seat(s) — upgraded with:
 *   - 26" Structural Battery Hub Motor rear wheel + 10-speed pedal-assist cassette
 *   - Bolt-on 36-seg pearl-white & satin-carbon teardrop fairing (`my14_aero_shell`)
 *     anchored directly to the 6 `RECUMBENT_FAIRING_HARDPOINTS` + hinged Kammback trunk
 *   - Hinged smoked polycarbonate fighter canopy (`my14_canopy_front`, crown y = 1.03 m,
 *     plus 2P central carbon targa arch + independent rear canopy `my14_canopy_rear`, y = 1.06 m)
 *   - Low-CG 48V 20Ah (960Wh) under-spine keel slide-out battery pack (`my14_battery`)
 *   - Flush twin nose LED projector bar + U-DRL, stalkless aero mirrors & Kammback LED tail bar
 */
export function buildModelYAeromobile(ctx: BuildContext): void {
  const { mat: m } = ctx;

  // =========================================================================
  // 1-6. SHARED 1P/2P RECUMBENT CHASSIS CORE (VERBATIM PLATFORM REUSE!)
  // =========================================================================
  const core = buildRecumbentCore(ctx, {
    prefix: 'my14',
    chassisMat: m.anodizedGunmetal,
    couplerAccentMat: m.limeAnodized,
    electricRearHub: true,
    structuralBatteryHub: true,
    narrowCockpitZ: 0.215,
    stickBaseX: -0.05,
    stickGripX: -0.045,
    stickGripY: 0.5,
    aeroRecline: true,
    includeFairingPylons: true,
    aeroWheelPants: true,
    includeFrameDecals: false,
    framePartName: ctx.twoSeaterMode
      ? 'Shared 2P Tandem Recumbent Platform Chassis'
      : 'Shared Recumbent Platform Chassis',
    framePartDesc: ctx.twoSeaterMode
      ? 'Reused Recumbent hydroformed gunmetal cross-frame with lime-accented 620 mm twin-collar tandem stretch spine, Ackermann crossbeam, and 8 bolted fairing hardpoints.'
      : 'Reused Recumbent hydroformed gunmetal cross-frame with lime-accented CNC mid-coupler, transverse Ackermann crossbeam, and 6 bolted fairing hardpoints.',
    extraFrameFits: {
      my14_aero_shell: { maxSocketOverlap: 0.04, alignmentTolerance: 0.08, slideAxis: [0, 1, 0] },
      my14_battery: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, -1, 0] },
    },
  });

  const { isTwoSeater, stretch, rearAxle, hardpoints } = core;
  const sx = -stretch;
  const cockpitRearX = -0.68 + sx;
  const tailTipX = -1.08 + sx;

  // Calm silk-pearl automotive exterior finish (no blown-out shiny white blob glare)
  const shellWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef1f5,
    metalness: 0.08,
    roughness: 0.3,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
  });
  const shellCarbonMat = m.carbonTwill;
  // Clear low-glare optical polycarbonate canopy so luxury cabin details shine clearly
  const canopyTintMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    metalness: 0.08,
    roughness: 0.14,
    transparent: true,
    opacity: 0.34,
    clearcoat: 0.35,
    clearcoatRoughness: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const epdmGasketMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    roughness: 0.88,
    metalness: 0.02,
  });
  const interiorCharcoalMat = new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: 0.84,
    metalness: 0.04,
  });
  const interiorTrimMat = new THREE.MeshStandardMaterial({
    color: 0x333b48,
    roughness: 0.68,
    metalness: 0.18,
  });
  const footwellRubberMat = new THREE.MeshStandardMaterial({
    color: 0x181c22,
    roughness: 0.9,
    metalness: 0.02,
  });

  // =========================================================================
  // 7. BOLT-ON 36-SEG COMPOUND-LOFTED AEROMOBILE TEARDROP FAIRING (`my14_aero_shell`)
  // =========================================================================
  const shellG = new THREE.Group();

  // A) Compound-lofted pearl-white teardrop nose cone (x = +0.86 -> +0.34)
  // Encloses 48T crank & pedal sweep while pinching at x = 0.36..0.44 to showcase 20" wheels & crossbeam!
  const noseStations: Array<[number, number, number, number]> = [
    [0.86, 0.306, 0.358, 0.046],
    [0.8, 0.235, 0.445, 0.128],
    [0.72, 0.185, 0.53, 0.188],
    [0.62, 0.155, 0.602, 0.23],
    [0.52, 0.148, 0.628, 0.232],
    [0.42, 0.145, 0.635, 0.212],
    [0.34, 0.145, 0.64, 0.228],
  ];
  shellG.add(
    createLoftedHull(
      noseStations.map(([x, yBot, yTop, halfZ]) => ({
        x,
        points: aeroFuselageSectionYZ(yBot, yTop, halfZ, 28),
      })),
      true,
      shellWhiteMat
    )
  );

  // Sculpted satin-carbon front wheel-well cutout shrouds framing the exposed Recumbent crossbeam
  ([-1, 1] as const).forEach((side) => {
    const wellBoot = createChamferedEnclosure(0.18, 0.16, 0.02, 0.014, shellCarbonMat, { bevel: 0.004 });
    wellBoot.position.set(0.35, 0.275, side * 0.216);
    shellG.add(wellBoot);
  });

  // Motorsport-Inspired Front Carbon Nose Splitter, Subtle Under-Chin Lip & Endplate Winglets
  const chinSplitter = createChamferedEnclosure(0.165, 0.011, 0.275, 0.016, shellCarbonMat, { bevel: 0.003 });
  chinSplitter.position.set(0.768, 0.206, 0);
  chinSplitter.userData.budgetTier = 'hero';
  shellG.add(chinSplitter);

  // Subtle under-chin lower air dam lip tucked below splitter plane
  const underChinLip = createChamferedEnclosure(0.11, 0.009, 0.22, 0.01, epdmGasketMat, { bevel: 0.002 });
  underChinLip.position.set(0.745, 0.194, 0);
  underChinLip.userData.budgetTier = 'hero';
  shellG.add(underChinLip);

  ([-1, 1] as const).forEach((side) => {
    // Swept carbon splitter side endplates
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.032, 0.006), shellCarbonMat);
    endplate.position.set(0.742, 0.219, side * 0.14);
    endplate.rotation.y = side * 0.12;
    endplate.userData.budgetTier = 'hero';
    shellG.add(endplate);

    // Billet splitter support tie-rods anchoring into lower nose cone
    shellG.add(
      createTubeBetween(
        [0.822, 0.211, side * 0.088],
        [0.812, 0.256, side * 0.072],
        0.0026,
        m.cncBillet,
        6,
        false
      )
    );
  });

  // Recessed Triangular NACA Nose Intake Duct feeding fresh air to cockpit HVAC & keel ESC
  const nacaG = new THREE.Group();
  nacaG.position.set(0.655, 0.575, 0);
  nacaG.rotation.z = -0.56;
  const nacaBezelShape = new THREE.Shape();
  nacaBezelShape.moveTo(0.072, 0);
  nacaBezelShape.lineTo(-0.072, -0.056);
  nacaBezelShape.lineTo(-0.072, 0.056);
  nacaBezelShape.closePath();
  const nacaBezelGeo = new THREE.ExtrudeGeometry(nacaBezelShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0025,
    bevelSegments: 1,
  });
  nacaBezelGeo.rotateX(Math.PI / 2);
  const nacaBezel = new THREE.Mesh(nacaBezelGeo, shellCarbonMat);
  nacaBezel.position.y = 0.004;
  nacaBezel.userData.budgetTier = 'hero';
  nacaG.add(nacaBezel);

  // Recessed dark intake throat floor + internal divider vane (2.5 mm below bezel lip -> 0 Z-fighting)
  const nacaThroat = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.005, 0.068), epdmGasketMat);
  nacaThroat.position.set(-0.014, 0.0065, 0);
  nacaThroat.userData.budgetTier = 'standard';
  nacaG.add(nacaThroat);

  const nacaVane = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.008, 0.004), m.anodizedGunmetal);
  nacaVane.position.set(-0.022, 0.008, 0);
  nacaVane.userData.budgetTier = 'standard';
  nacaG.add(nacaVane);
  shellG.add(nacaG);

  // B) Seamless 36-pt open-top U-channel cockpit waist tub (belly y = 0.145, waist halfZ = 0.295)
  // Arches cleanly upward from x = -0.42 + sx -> -0.68 + sx to clear the 26" rear wheel by >= 28 mm!
  const tubStations: Array<[number, number, number, number]> = [
    [0.35, 0.145, 0.638, 0.228],
    [0.24, 0.145, 0.616, 0.254],
    [0.12, 0.145, 0.596, 0.282],
    [0.0, 0.145, 0.586, 0.295],
    [-0.22, 0.145, 0.592, 0.295],
    ...(isTwoSeater
      ? ([
          [-0.46, 0.145, 0.602, 0.295],
          [-0.72, 0.145, 0.614, 0.293],
          [-0.9, 0.145, 0.618, 0.288],
        ] as Array<[number, number, number, number]>)
      : []),
    [-0.42 + sx, 0.148, 0.622, 0.282],
    [-0.48 + sx, 0.49, 0.648, 0.272],
    [-0.56 + sx, 0.605, 0.68, 0.258],
    [-0.64 + sx, 0.668, 0.71, 0.244],
    [cockpitRearX, 0.688, 0.725, 0.236],
  ];
  shellG.add(
    createLoftedHull(
      tubStations.map(([x, yBot, ySill, halfZ]) => ({
        x,
        points: aeroCockpitTubSectionYZ(yBot, ySill, halfZ, 0.016, 14),
      })),
      true,
      shellWhiteMat
    )
  );

  // C) Compound-lofted 28-seg Kammback aero tail arching cleanly over the 26" rear hub-motor wheel
  const tailStations: Array<[number, number, number, number]> = [
    [cockpitRearX + 0.02, 0.688, 0.908, 0.236],
    [cockpitRearX - 0.08, 0.692, 0.896, 0.214],
    [cockpitRearX - 0.2, 0.694, 0.872, 0.182],
    [cockpitRearX - 0.31, 0.696, 0.844, 0.148],
    [tailTipX, 0.698, 0.818, 0.118],
  ];
  shellG.add(
    createLoftedHull(
      tailStations.map(([x, yBot, yTop, halfZ]) => ({
        x,
        points: aeroFuselageSectionYZ(yBot, yTop, halfZ, 28),
      })),
      true,
      shellWhiteMat
    )
  );

  // Carbon rear wheel-well splash arch sealing the 26" rear wheel cleanly beneath the Kammback tail
  shellG.add(
    createFenderArc(
      rearAxle[0],
      rearAxle[1],
      0.352,
      0.104,
      Math.PI * 0.1,
      Math.PI * 0.9,
      shellCarbonMat,
      0.008
    )
  );

  // Motorsport-Inspired 3-Fin Rear Underbody Venturi Diffuser cleanly clearing the 26" tire (y = 0.660)
  const diffuserRamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.008, 0.196), shellCarbonMat);
  diffuserRamp.position.set(tailTipX + 0.115, 0.696, 0);
  diffuserRamp.rotation.z = -0.095;
  diffuserRamp.userData.budgetTier = 'hero';
  shellG.add(diffuserRamp);

  ([-0.072, 0, 0.072] as const).forEach((dz) => {
    const finShape = new THREE.Shape();
    finShape.moveTo(-0.105, -0.014);
    finShape.lineTo(0.095, -0.004);
    finShape.lineTo(0.095, 0.016);
    finShape.lineTo(-0.105, 0.018);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.005,
      bevelEnabled: false,
    });
    finGeo.translate(0, 0, -0.0025);
    const fin = new THREE.Mesh(finGeo, shellCarbonMat);
    fin.position.set(tailTipX + 0.11, 0.684, dz);
    fin.userData.budgetTier = 'hero';
    shellG.add(fin);
  });

  // Subtle Rear Boat-Tail Carbon Gurney Spoiler Lip seated cleanly along Kammback upper crest
  const gurneyLip = createChamferedEnclosure(0.036, 0.009, 0.218, 0.006, shellCarbonMat, { bevel: 0.002 });
  gurneyLip.position.set(tailTipX + 0.012, 0.824, 0);
  gurneyLip.rotation.z = -0.22;
  gurneyLip.userData.budgetTier = 'hero';
  shellG.add(gurneyLip);

  const gurneyAccent = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.004, 0.196), m.limeAnodized);
  gurneyAccent.position.set(tailTipX - 0.005, 0.828, 0);
  gurneyAccent.userData.budgetTier = 'standard';
  shellG.add(gurneyAccent);

  // Flush Matte EPDM Canopy Perimeter Weatherseal Gasket tracing the cockpit sill coaming (3 mm clear of canopy rail)
  ([-1, 1] as const).forEach((side) => {
    const epdmRail = createCurvedTube(
      [
        [0.336, 0.632, side * 0.231],
        [0.12, 0.59, side * 0.285],
        [-0.12, 0.582, side * 0.298],
        ...(isTwoSeater
          ? ([[-0.72, 0.608, side * 0.296]] as Vec3Tuple[])
          : []),
        [-0.44 + sx, 0.625, side * 0.28],
        [cockpitRearX + 0.004, 0.719, side * 0.239],
      ],
      0.0044,
      epdmGasketMat,
      16,
      5
    );
    epdmRail.userData.budgetTier = 'standard';
    shellG.add(epdmRail);
  });

  // =========================================================================
  // 7B. ERGONOMIC LUXURY INTERIOR CABIN (DASH, OLED, HVAC, CONSOLE, ARMRESTS, MAT)
  // =========================================================================
  const interiorG = new THREE.Group();
  interiorG.name = 'my14_luxury_interior';
  shellG.add(interiorG);

  // 1) Sculpted matte charcoal automotive dashboard cowl tucked neatly inside front nose bulkhead
  const dashCowl = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.052, 0.37), interiorCharcoalMat);
  dashCowl.position.set(0.282, 0.562, 0);
  dashCowl.rotation.z = 0.22;
  dashCowl.userData.budgetTier = 'hero';
  interiorG.add(dashCowl);

  // 2) Dual Louvered Automotive HVAC Dash Vents (left & right of center OLED cluster)
  ([-0.124, 0.124] as const).forEach((vz) => {
    const ventBezel = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.032, 0.068), interiorTrimMat);
    ventBezel.position.set(0.232, 0.558, vz);
    ventBezel.rotation.z = 0.24;
    ventBezel.userData.budgetTier = 'standard';
    interiorG.add(ventBezel);

    // 3 horizontal matte HVAC louver blades + center airflow adjuster tab
    ([-0.008, 0, 0.008] as const).forEach((ly) => {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0025, 0.056), epdmGasketMat);
      slat.position.set(0.221, 0.558 + ly, vz);
      slat.rotation.z = 0.24;
      slat.userData.budgetTier = 'standard';
      interiorG.add(slat);
    });
    const sliderTab = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.007, 0.008), m.limeAnodized);
    sliderTab.position.set(0.219, 0.558, vz);
    sliderTab.userData.budgetTier = 'standard';
    interiorG.add(sliderTab);
  });

  // 3) Crisp Recessed OLED Instrument Display (CanvasTexture speed / Wh / range / SOC)
  const oledBezel = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.066, 0.136), m.anodizedGunmetal);
  oledBezel.position.set(0.238, 0.575, 0);
  oledBezel.rotation.z = 0.34;
  oledBezel.userData.budgetTier = 'hero';
  interiorG.add(oledBezel);

  const oledTex = createModelYOledDisplayTexture();
  const oledScreenMat = new THREE.MeshStandardMaterial({
    map: oledTex,
    emissive: 0xffffff,
    emissiveMap: oledTex,
    emissiveIntensity: 0.72,
    roughness: 0.22,
    metalness: 0.05,
  });
  const oledScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.122, 0.054), oledScreenMat);
  // Orient screen normal toward -X/+Y (pilot sightline), 10.5 mm proud of bezel center (0 Z-fighting!)
  oledScreen.position.set(0.228, 0.578, 0);
  oledScreen.rotation.y = -Math.PI / 2;
  oledScreen.rotation.order = 'YXZ';
  oledScreen.rotation.x = -0.34;
  oledScreen.userData.budgetTier = 'hero';
  oledScreen.userData.isDecal = true;
  interiorG.add(oledScreen);

  // 4) Center Armrest Console (cup/bottle holder recess + slanted wireless phone charging pad)
  const buildCenterConsole = (cx: number, cy: number) => {
    const consoleBase = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.042, 0.094), interiorCharcoalMat);
    consoleBase.position.set(cx, cy, -0.01);
    consoleBase.userData.budgetTier = 'hero';
    interiorG.add(consoleBase);

    // Recessed insulated bottle/cup holder bezel + dark elastomer gripper ring
    const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0042, 5, 12), interiorTrimMat);
    cupRim.rotation.x = Math.PI / 2;
    cupRim.position.set(cx + 0.044, cy + 0.023, -0.01);
    cupRim.userData.budgetTier = 'standard';
    interiorG.add(cupRim);

    const cupWell = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.026, 0.006, 10), epdmGasketMat);
    cupWell.position.set(cx + 0.044, cy + 0.0205, -0.01);
    cupWell.userData.budgetTier = 'standard';
    interiorG.add(cupWell);

    // Slanted wireless phone charging pad with subtle lime induction ring
    const phonePad = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.006, 0.056), footwellRubberMat);
    phonePad.position.set(cx - 0.036, cy + 0.024, -0.01);
    phonePad.rotation.z = 0.08;
    phonePad.userData.budgetTier = 'standard';
    interiorG.add(phonePad);

    const chargeRing = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.0018, 4, 10), m.limeAnodized);
    chargeRing.rotation.x = Math.PI / 2;
    chargeRing.position.set(cx - 0.036, cy + 0.028, -0.01);
    chargeRing.userData.budgetTier = 'standard';
    interiorG.add(chargeRing);
  };
  buildCenterConsole(0.165, 0.336);
  if (isTwoSeater) {
    // 2P Stoker rear console + integrated rear-facing louvered HVAC riser anchored flush onto console deck
    buildCenterConsole(-0.46, 0.348);
    const rearVentRiser = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.036, 0.088),
      interiorCharcoalMat
    );
    rearVentRiser.position.set(-0.535, 0.382, -0.01);
    rearVentRiser.userData.budgetTier = 'standard';
    interiorG.add(rearVentRiser);

    ([-0.031, 0.011] as const).forEach((vz) => {
      const rearVent = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.022, 0.034), interiorTrimMat);
      rearVent.position.set(-0.549, 0.384, vz);
      rearVent.userData.budgetTier = 'standard';
      interiorG.add(rearVent);

      const rearSlat = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.003, 0.028), epdmGasketMat);
      rearSlat.position.set(-0.554, 0.384, vz);
      rearSlat.userData.budgetTier = 'standard';
      interiorG.add(rearSlat);
    });
  }

  // 5) Side Padded Leather-Stitch Armrests hugging inner waist sills (clear of ±0.215 USS sticks!)
  const addSideArmrestPair = (ax: number, ay: number, len: number) => {
    ([-1, 1] as const).forEach((side) => {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(len, 0.032, 0.036), interiorCharcoalMat);
      pad.position.set(ax, ay, side * 0.258);
      pad.userData.budgetTier = 'hero';
      interiorG.add(pad);

      // Subtle anodized trim inlay stripe along armrest edge
      const inlay = new THREE.Mesh(new THREE.BoxGeometry(len * 0.72, 0.004, 0.005), interiorTrimMat);
      inlay.position.set(ax, ay + 0.012, side * 0.241);
      inlay.userData.budgetTier = 'standard';
      interiorG.add(inlay);
    });
  };
  addSideArmrestPair(-0.18, 0.468, 0.3);
  if (isTwoSeater) {
    addSideArmrestPair(-0.79, 0.496, 0.28);
  }

  // 6) Ribbed Automotive Footwell Mat(s) seated cleanly 6 mm above inner tub floor (y = 0.161 -> 0.168)
  const addRibbedFootwellMat = (fx: number, len: number, width: number) => {
    const matBase = new THREE.Mesh(new THREE.BoxGeometry(len, 0.007, width), footwellRubberMat);
    matBase.position.set(fx, 0.169, -0.008);
    matBase.userData.budgetTier = 'standard';
    interiorG.add(matBase);

    for (let r = -2; r <= 2; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.004, width * 0.86), interiorTrimMat);
      rib.position.set(fx + r * (len * 0.17), 0.1745, -0.008);
      rib.userData.budgetTier = 'standard';
      interiorG.add(rib);
    }
  };
  addRibbedFootwellMat(0.305, 0.25, 0.28);
  if (isTwoSeater) {
    addRibbedFootwellMat(-0.34, 0.22, 0.29);
  }

  // Direct Bolt-On Structural Web Gussets mating `my14_aero_shell` flush onto all 6 RECUMBENT_FAIRING_HARDPOINTS!
  const shellHardpointBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  for (const hp of hardpoints) {
    const wallTargetZ =
      hp.zone === 'front_crossbeam'
        ? hp.side * 0.222
        : hp.zone === 'mid_coupler'
          ? hp.side * 0.285
          : hp.side * 0.258;
    shellG.add(
      createTubeBetween(
        hp.pos,
        [hp.pos[0], hp.pos[1], wallTargetZ],
        0.011,
        shellCarbonMat,
        8,
        false
      )
    );
    const bossPlate = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.032, 0.012), shellCarbonMat);
    bossPlate.position.set(hp.pos[0], hp.pos[1], hp.pos[2] + hp.side * 0.006);
    shellG.add(bossPlate);
    shellHardpointBolts.push({
      pos: [hp.pos[0], hp.pos[1], wallTargetZ + hp.side * 0.006],
      dir: hp.normal,
    });
  }
  if (isTwoSeater) {
    ([-1, 1] as const).forEach((side) => {
      const rx = RECUMBENT_SHARED_DATUMS.couplerX + sx;
      shellG.add(createTubeBetween([rx, 0.205, side * 0.245], [rx, 0.205, side * 0.282], 0.011, shellCarbonMat, 8, false));
      shellHardpointBolts.push({ pos: [rx, 0.205, side * 0.288], dir: [0, 0, side] });
    });
  }
  shellG.add(createHardwareFasteners(shellHardpointBolts, 0.0044, 0.0038, m.cncBillet));

  // Lower satin-carbon rocker blades + subtle acid-lime aerodynamic beltline pinstripe tying to Recumbent lineage
  ([-1, 1] as const).forEach((side) => {
    shellG.add(
      createCurvedTube(
        [
          [0.34, 0.195, side * 0.215],
          [0.0, 0.185, side * 0.268],
          [-0.22 + sx * 0.5, 0.185, side * 0.272],
          [-0.41 + sx, 0.2, side * 0.258],
        ],
        0.013,
        shellCarbonMat,
        18,
        8
      )
    );
    shellG.add(
      createCurvedTube(
        [
          [0.74, 0.38, side * 0.175],
          [0.42, 0.44, side * 0.215],
          [0.0, 0.46, side * 0.296],
          [-0.24 + sx * 0.5, 0.48, side * 0.296],
          [cockpitRearX, 0.715, side * 0.236],
          [tailTipX + 0.04, 0.77, side * 0.128],
        ],
        0.0055,
        m.limeAnodized,
        28,
        7
      )
    );
  });

  // Articulated Hinged Rear Kammback Aero Trunk Hatch (`my14_trunk_hatch`, opens 58°)
  const trunkPivot = new THREE.Group();
  trunkPivot.position.set(cockpitRearX - 0.05, 0.896, 0);
  shellG.add(trunkPivot);

  const trunkLid = createChamferedEnclosure(0.28, 0.014, 0.2, 0.014, shellCarbonMat, { bevel: 0.004 });
  trunkLid.position.set(-0.15, -0.025, 0);
  trunkLid.rotation.z = 0.22;
  trunkPivot.add(trunkLid);

  const trunkLatch = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.007, 0.058), m.limeAnodized);
  trunkLatch.position.set(-0.275, -0.048, 0);
  trunkLatch.rotation.z = 0.22;
  trunkPivot.add(trunkLatch);

  registerCompartmentSubgroup(ctx, {
    id: 'my14_trunk_hatch',
    partId: 'my14_aero_shell',
    label: 'Kammback Aero Trunk Hatch',
    group: trunkPivot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 58,
    motionType: 'hinge',
  });

  registerLabelAnchor(ctx, {
    id: 'my14_shell_fairing',
    partId: 'my14_aero_shell',
    label: isTwoSeater ? '2P Bolt-On Teardrop Fairing' : 'Bolt-On Teardrop Aero Fairing',
    detail: '36-seg compound-lofted pearl-white & carbon shell bolted directly to the 6 Recumbent hardpoints.',
    category: 'Bodywork',
    targetObject: shellG,
    localOffset: [0.02, 0.42, 0.295],
    leaderDir: [0.2, 0.5, 0.8],
  });
  registerLabelAnchor(ctx, {
    id: 'my14_shell_trunk',
    partId: 'my14_aero_shell',
    label: 'Kammback Trunk & Diffuser',
    detail: 'Hinged carbon rear trunk hatch above 4 vertical aero diffuser strakes.',
    category: 'Bodywork',
    targetObject: trunkPivot,
    localOffset: [-0.15, -0.02, 0],
    leaderDir: [-0.6, 0.8, 0.2],
  });

  ctx.registerPart(
    'my14_aero_shell',
    isTwoSeater ? '2P Bolt-On Electric Aeromobile Fairing' : 'Bolt-On Electric Aeromobile Fairing',
    'Bodywork',
    'Compound-lofted pearl-white and satin-carbon aerodynamic teardrop fairing bolted directly to the 6 shared Recumbent frame hardpoints with front wheel-well cutouts, NACA duct, diffuser strakes, and hinged Kammback trunk.',
    shellG,
    [0, 0.36, 0],
    {
      my14_canopy: { maxSocketOverlap: 0.03, alignmentTolerance: 0.08, slideAxis: [0, 1, 0] },
      my14_lights: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06 },
    }
  );

  // =========================================================================
  // 8. HINGED SMOKED POLYCARBONATE FIGHTER CANOPY (+ 2P TARGA ARCH & REAR CANOPY)
  // =========================================================================
  const canopyG = new THREE.Group();

  // Forward-hinged pilot fighter canopy (`my14_canopy_front`, hinge [0.34, 0.64, 0], crown y = 1.03 m, maxAngleDeg = 62)
  const frontCanopyPivot = new THREE.Group();
  frontCanopyPivot.position.set(0.34, 0.64, 0);
  canopyG.add(frontCanopyPivot);

  const frontSpan = 1.016; // x_world: +0.338 -> -0.676 (2 mm clear of tub end caps -> 0 Gate 11 Z-fighting)
  const frontDomeStations: Array<[number, number, number, number]> = [
    [-0.002, -0.002, 0.034, 0.223],
    [-0.12, -0.022, 0.215, 0.255],
    [-0.24, -0.042, 0.318, 0.279],
    [-0.42, -0.052, 0.375, 0.292],
    [-0.64, -0.046, 0.39, 0.292], // World crown y = 0.64 + 0.39 = 1.030 m (>= 79 mm pilot headroom!)
    [-0.86, isTwoSeater ? -0.032 : -0.02, 0.39, isTwoSeater ? 0.29 : 0.281],
    [-0.96, isTwoSeater ? -0.026 : 0.044, 0.382, isTwoSeater ? 0.289 : 0.255],
    [-frontSpan, isTwoSeater ? -0.024 : 0.086, isTwoSeater ? 0.382 : 0.282, isTwoSeater ? 0.291 : 0.235],
  ];
  frontCanopyPivot.add(
    createLoftedHull(
      frontDomeStations.map(([x, ySill, yCrown, halfZ]) => ({
        x,
        points: aeroCanopyArchSectionYZ(ySill, yCrown, halfZ, 0.011, 14),
      })),
      true,
      canopyTintMat
    )
  );

  // Carbon canopy perimeter sill rails, forward CNC hinge knuckles & dual pneumatic gas struts
  ([-1, 1] as const).forEach((side) => {
    frontCanopyPivot.add(
      createCurvedTube(
        [
          [0.0, -0.002, side * 0.224],
          [-0.28, -0.048, side * 0.284],
          [-0.64, -0.048, side * 0.293],
          [-frontSpan, isTwoSeater ? -0.026 : 0.084, side * (isTwoSeater ? 0.292 : 0.236)],
        ],
        0.01,
        shellCarbonMat,
        18,
        8
      )
    );

    // CNC billet hinge knuckle bolted to forward cowl deck
    const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.028, 10), m.cncBillet);
    knuckle.rotation.x = Math.PI / 2;
    knuckle.position.set(0.34, 0.64, side * 0.115);
    canopyG.add(knuckle);

    // Dual pneumatic gas-strut canopy lift hinge: billet clevis ball-studs + nitrogen cylinder + chrome rod
    const fwdClevis = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.014), m.cncBillet);
    fwdClevis.position.set(-0.04, -0.008, side * 0.228);
    fwdClevis.userData.budgetTier = 'standard';
    frontCanopyPivot.add(fwdClevis);

    const aftClevis = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.014), m.cncBillet);
    aftClevis.position.set(-0.32, -0.046, side * 0.282);
    aftClevis.userData.budgetTier = 'standard';
    frontCanopyPivot.add(aftClevis);

    frontCanopyPivot.add(
      createTubeBetween(
        [-0.04, -0.008, side * 0.228],
        [-0.19, -0.036, side * 0.264],
        0.0068,
        m.matteBlack,
        8,
        false
      )
    );
    const strutSealCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.0076, 0.0076, 0.009, 10), m.cncBillet);
    strutSealCollar.rotation.z = Math.PI / 2;
    strutSealCollar.position.set(-0.19, -0.036, side * 0.264);
    strutSealCollar.userData.budgetTier = 'standard';
    frontCanopyPivot.add(strutSealCollar);

    frontCanopyPivot.add(
      createTubeBetween(
        [-0.19, -0.036, side * 0.264],
        [-0.32, -0.046, side * 0.282],
        0.004,
        m.chrome,
        8,
        false
      )
    );
  });

  // Rear structural carbon arch on front canopy + lime anodized latch pull tab
  const fArchSill = isTwoSeater ? -0.026 : 0.084;
  const fArchTop = isTwoSeater ? 0.382 : 0.282;
  const fArchZ = isTwoSeater ? 0.292 : 0.236;
  frontCanopyPivot.add(
    createCurvedTube(
      [
        [-frontSpan, fArchSill, -fArchZ],
        [-frontSpan, fArchSill + (fArchTop - fArchSill) * 0.72, -fArchZ * 0.68],
        [-frontSpan, fArchTop, 0],
        [-frontSpan, fArchSill + (fArchTop - fArchSill) * 0.72, fArchZ * 0.68],
        [-frontSpan, fArchSill, fArchZ],
      ],
      0.01,
      shellCarbonMat,
      16,
      7
    )
  );
  const frontLatch = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.008, 0.048), m.limeAnodized);
  frontLatch.position.set(-frontSpan, fArchTop + 0.003, 0);
  frontCanopyPivot.add(frontLatch);

  registerCompartmentSubgroup(ctx, {
    id: 'my14_canopy_front',
    partId: 'my14_canopy',
    label: isTwoSeater ? 'Pilot Front Fighter Canopy' : 'Fighter Canopy',
    group: frontCanopyPivot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 62,
    motionType: 'hinge',
  });

  // In 2P Inline Tandem: Central Carbon Roll-Hoop Targa Arch + Independent Rear Passenger Canopy (`my14_canopy_rear`)
  if (isTwoSeater) {
    // Structural satin-carbon targa roll-hoop arch seated cleanly on cockpit sills at x = -0.68..-0.76
    const targaStations: Array<[number, number, number, number]> = [
      [-0.68, 0.612, 1.038, 0.294],
      [-0.72, 0.614, 1.046, 0.295],
      [-0.76, 0.615, 1.042, 0.293],
    ];
    canopyG.add(
      createLoftedHull(
        targaStations.map(([x, ySill, yCrown, halfZ]) => ({
          x,
          points: aeroCanopyArchSectionYZ(ySill, yCrown, halfZ, 0.022, 16),
        })),
        true,
        shellCarbonMat
      )
    );
    // Twin subtle interior roll-hoop tie-down pillars hugging inner cockpit walls (clears stoker legs!)
    ([-1, 1] as const).forEach((side) => {
      canopyG.add(
        createTubeBetween(
          [-0.72, 0.614, side * 0.28],
          [-0.72, 0.32, side * 0.268],
          0.011,
          m.anodizedGunmetal,
          8,
          false
        )
      );
    });

    // Independent Rear Passenger Flip-Up Canopy (`my14_canopy_rear`, crown y = 1.06 m, maxAngleDeg = 58)
    const rearCanopyPivot = new THREE.Group();
    rearCanopyPivot.position.set(cockpitRearX, 0.725, 0);
    canopyG.add(rearCanopyPivot);

    const rearSpan = -0.762 - cockpitRearX; // +0.538 m forward from rear hinge (2 mm clear of targa arch & tail!)
    const rearDomeStations: Array<[number, number, number, number]> = [
      [rearSpan, -0.108, 0.315, 0.289],
      [rearSpan * 0.74, -0.103, 0.335, 0.287], // World crown y = 0.725 + 0.335 = 1.060 m (+95 mm stoker headroom!)
      [rearSpan * 0.42, -0.088, 0.335, 0.277],
      [rearSpan * 0.16, -0.03, 0.318, 0.251],
      [0.002, 0.002, 0.19, 0.235],
    ];
    rearCanopyPivot.add(
      createLoftedHull(
        rearDomeStations.map(([x, ySill, yCrown, halfZ]) => ({
          x,
          points: aeroCanopyArchSectionYZ(ySill, yCrown, halfZ, 0.011, 14),
        })),
        true,
        canopyTintMat
      )
    );

    ([-1, 1] as const).forEach((side) => {
      rearCanopyPivot.add(
        createCurvedTube(
          [
            [rearSpan, -0.11, side * 0.29],
            [rearSpan * 0.5, -0.095, side * 0.282],
            [0.0, 0.0, side * 0.236],
          ],
          0.01,
          shellCarbonMat,
          14,
          7
        )
      );
      const rKnuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.028, 10), m.cncBillet);
      rKnuckle.rotation.x = Math.PI / 2;
      rKnuckle.position.set(cockpitRearX, 0.725, side * 0.115);
      canopyG.add(rKnuckle);

      // Rear canopy pneumatic gas strut with billet clevis ball-studs
      const rFwdClevis = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.013, 0.013), m.cncBillet);
      rFwdClevis.position.set(0.04, -0.008, side * 0.236);
      rFwdClevis.userData.budgetTier = 'standard';
      rearCanopyPivot.add(rFwdClevis);

      const rAftClevis = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.013, 0.013), m.cncBillet);
      rAftClevis.position.set(0.24, -0.088, side * 0.274);
      rAftClevis.userData.budgetTier = 'standard';
      rearCanopyPivot.add(rAftClevis);

      rearCanopyPivot.add(
        createTubeBetween(
          [0.04, -0.008, side * 0.236],
          [0.14, -0.048, side * 0.255],
          0.0064,
          m.matteBlack,
          7,
          false
        )
      );
      rearCanopyPivot.add(
        createTubeBetween(
          [0.14, -0.048, side * 0.255],
          [0.24, -0.088, side * 0.274],
          0.0038,
          m.chrome,
          7,
          false
        )
      );
    });

    const rearLatch = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.008, 0.048), m.limeAnodized);
    rearLatch.position.set(rearSpan, 0.318, 0);
    rearCanopyPivot.add(rearLatch);

    registerCompartmentSubgroup(ctx, {
      id: 'my14_canopy_rear',
      partId: 'my14_canopy',
      label: 'Stoker Rear Fighter Canopy',
      group: rearCanopyPivot,
      pivotLocal: [0, 0, 0],
      axisLocal: [0, 0, 1],
      maxAngleDeg: 58,
      motionType: 'hinge',
    });
  }

  registerLabelAnchor(ctx, {
    id: 'my14_canopy_bubble',
    partId: 'my14_canopy',
    label: isTwoSeater ? '2P Twin Canopies & Carbon Targa Arch' : 'Flip-Up Smoked Fighter Canopy',
    detail: isTwoSeater
      ? 'Independent pilot (62°, 1.03 m crown) & stoker (58°, 1.06 m crown) canopies with carbon roll-hoop targa arch.'
      : 'Forward-hinged smoked polycarbonate canopy (62° lift, 1.03 m crown, >= 79 mm helmet headroom) with dual gas struts.',
    category: 'Bodywork',
    targetObject: frontCanopyPivot,
    localOffset: [-0.52, 0.36, 0],
    leaderDir: [0.1, 1, 0.3],
  });

  ctx.registerPart(
    'my14_canopy',
    isTwoSeater ? '2P Twin Fighter Canopies & Targa Roll-Hoop' : 'Hinged Smoked Polycarbonate Fighter Canopy',
    'Bodywork',
    isTwoSeater
      ? 'Dual independent smoked polycarbonate fighter canopies separated by a central carbon roll-hoop targa arch with CNC hinges and gas struts.'
      : 'Forward-hinged smoked polycarbonate aerodynamic fighter canopy with carbon framing, billet hinges, and dual gas struts.',
    canopyG,
    [0.12, 0.56, 0]
  );

  // =========================================================================
  // 9. LOW-CG 48V 20Ah (960Wh) UNDER-SPINE KEEL LITHIUM BATTERY PACK (`my14_battery`)
  // =========================================================================
  const batG = new THREE.Group();

  // Fixed CNC spine clamp hangers gripping the reused Recumbent spine (y = 0.240..0.285, clear of +Z chainline!)
  const clampXs = [-0.28, -0.07, 0.14];
  clampXs.forEach((cx) => {
    const spineY = cx > 0 ? 0.282 : 0.28;
    const saddleClamp = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.048, 0.066), m.cncBillet);
    saddleClamp.position.set(cx, (spineY + 0.24) * 0.5, 0);
    batG.add(saddleClamp);
    // Lateral keel rail cross-bridge extending strictly to -Z side (z = -0.118..+0.018, 50 mm clear of +Z chain!)
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.012, 0.14), m.anodizedGunmetal);
    crossBar.position.set(cx, 0.242, -0.05);
    batG.add(crossBar);
  });

  // Longitudinal keel battery guide rails (fixed to spine cradle)
  [-0.112, 0.012].forEach((rz) => {
    const guideRail = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.01, 0.014), m.silverAluminum);
    guideRail.position.set(-0.07, 0.24, rz);
    batG.add(guideRail);
  });

  // Slide-out 48V 20Ah (960Wh) Lithium Keel Pack (`my14_battery_slide`, y = 0.170..0.238, z = -0.118..+0.018)
  const batSlideG = new THREE.Group();
  batG.add(batSlideG);

  const keelPack = createChamferedEnclosure(0.58, 0.068, 0.136, 0.012, m.matteBlack, {
    bevel: 0.005,
    louvers: 4,
    seamMat: m.anodizedGunmetal,
  });
  keelPack.position.set(-0.07, 0.204, -0.05);
  batSlideG.add(keelPack);

  // Subtle lime-anodized BMS status stripe, pull handle & keylock on outer -Z service face
  const batBadge = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.016, 0.006), m.limeAnodized);
  batBadge.position.set(-0.07, 0.206, -0.119);
  batSlideG.add(batBadge);

  const pullHandle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.012, 0.012), m.cncBillet);
  pullHandle.position.set(-0.26, 0.204, -0.122);
  batSlideG.add(pullHandle);

  const lockCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.01, 10), m.chrome);
  lockCyl.rotation.x = Math.PI / 2;
  lockCyl.position.set(0.16, 0.214, -0.119);
  batSlideG.add(lockCyl);

  // High-voltage power feed loom routed cleanly from battery rear along left (-Z) spine & stay to rear hub motor
  const hvPts: Vec3Tuple[] = [
    [-0.35, 0.228, -0.036],
    [-0.38, 0.285, -0.036],
    ...(isTwoSeater ? ([[-0.78, 0.285, -0.036]] as Vec3Tuple[]) : []),
    [-0.42 + sx, 0.34, -0.075],
    [rearAxle[0] + 0.04, rearAxle[1] + 0.01, -0.088],
  ];
  batG.add(createCableHarness(hvPts, 0.0042, m.orangeAccent, [[-0.42 + sx, 0.34, -0.075]], m.cncBillet));

  registerCompartmentSubgroup(ctx, {
    id: 'my14_battery_slide',
    partId: 'my14_battery',
    label: 'Under-Spine 960Wh Keel Battery',
    group: batSlideG,
    pivotLocal: [-0.07, 0.204, -0.05],
    slideVec: [0, 0, -0.26],
    motionType: 'slide',
  });

  registerLabelAnchor(ctx, {
    id: 'my14_bat_keel',
    partId: 'my14_battery',
    label: '48V 20Ah (960Wh) Keel Battery',
    detail: 'Slide-out under-spine lithium drawer clamped below the Recumbent spine, clear of +Z chainline.',
    category: 'Powertrain',
    targetObject: batSlideG,
    localOffset: [-0.07, 0.204, -0.12],
    leaderDir: [-0.2, -0.5, -0.8],
  });

  ctx.registerPart(
    'my14_battery',
    '48V 20Ah (960Wh) Under-Spine Keel Battery',
    'Powertrain',
    'Low-CG 48V 20Ah (960Wh) slide-out lithium keel battery pack clamped directly beneath the reused Recumbent main spine and clear of the +Z chainline.',
    batG,
    [0, -0.22, -0.28],
    undefined,
    {
      priceUsd: 620,
      subcomponents: [
        {
          id: 'keel_pack',
          name: '48V 20Ah (960Wh) 21700 Lithium Keel Module',
          role: 'Ultra-low center of gravity under-spine pack powering the 26-inch structural rear hub motor.',
          priceUsd: 540,
        },
        {
          id: 'keel_cradle',
          name: 'CNC Spine Saddle Clamps & Slide-Out Tray',
          role: 'Clamps cleanly below the reused Recumbent spine with left-side non-chain slide removal.',
          priceUsd: 80,
        },
      ],
    }
  );

  // =========================================================================
  // 10. FLUSH NOSE LED PROJECTOR + U-DRL, STALKLESS AERO MIRRORS & KAMMBACK TAIL BAR
  // =========================================================================
  const lightG = new THREE.Group();

  // A) Flush Twin Nose LED Projector Bar + Signature U-DRL
  const hlExpG = new THREE.Group();
  lightG.add(hlExpG);
  registerSubgroupExplode(ctx, hlExpG, [0.36, 0.08, 0], 'macro');

  const noseBezel = createChamferedEnclosure(0.036, 0.034, 0.118, 0.009, m.matteBlack, { bevel: 0.003 });
  noseBezel.position.set(0.838, 0.334, 0);
  hlExpG.add(noseBezel);

  const hlLensMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xffffff,
    emissiveIntensity: 0.82,
    roughness: 0.14,
  });
  const drlMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0xe2e8f0,
    emissiveIntensity: 1.12,
    roughness: 0.18,
  });
  ([-0.032, 0.032] as const).forEach((pz) => {
    const projHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.018, 12), m.cncBillet);
    projHousing.rotation.z = Math.PI / 2;
    projHousing.position.set(0.85, 0.336, pz);
    hlExpG.add(projHousing);

    const projLens = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 12), hlLensMat);
    projLens.rotation.z = Math.PI / 2;
    projLens.position.set(0.858, 0.336, pz);
    hlExpG.add(projLens);
    ctx.addHeadlightLens(projLens);
  });

  // Continuous U-DRL blade curving smoothly around the twin nose projectors (restrained emissive <= 1.35)
  const uDrlCurve = createCurvedTube(
    [
      [0.844, 0.348, -0.056],
      [0.852, 0.324, -0.044],
      [0.858, 0.32, 0],
      [0.852, 0.324, 0.044],
      [0.844, 0.348, 0.056],
    ],
    0.0034,
    drlMat,
    18,
    6
  );
  uDrlCurve.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) ctx.addHeadlightLens(obj as THREE.Mesh);
  });
  hlExpG.add(uDrlCurve);

  // Beam origin cleanly 18 mm forward of the 0.86 nose tip & lens!
  attachHeadlightBeam(ctx, hlExpG, 0.878, 0.334, 0);

  // B) Stalkless Fairing Aero Mirrors seated flush into upper cockpit shoulders (0 mm air gap!)
  ([-1, 1] as const).forEach((side) => {
    const mirG = new THREE.Group();
    lightG.add(mirG);
    registerSubgroupExplode(ctx, mirG, [0.06, 0.08, side * 0.24], 'macro');

    const pod = createChamferedEnclosure(0.092, 0.036, 0.062, 0.014, shellCarbonMat, { bevel: 0.006 });
    pod.position.set(0.325, 0.625, side * 0.242);
    pod.rotation.y = side * -0.22;
    mirG.add(pod);

    // Flush-molded fairing shoulder foot anchoring pod directly into pearl-white cowl
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.024, 0.034), shellCarbonMat);
    foot.position.set(0.325, 0.612, side * 0.222);
    mirG.add(foot);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.024, 0.048), m.chrome);
    glass.position.set(0.278, 0.625, side * 0.246);
    glass.rotation.y = side * -0.22;
    mirG.add(glass);

    // Integrated micro amber side-marker strip on outer pod edge
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.006, 0.005), m.amberReflector);
    marker.position.set(0.332, 0.625, side * 0.274);
    marker.rotation.y = side * -0.22;
    mirG.add(marker);
  });

  // C) Full-Width Kammback Rear LED Brake/Tail Bar
  const tlExpG = new THREE.Group();
  lightG.add(tlExpG);
  registerSubgroupExplode(ctx, tlExpG, [-0.36, 0.1, 0], 'macro');

  const tlBezel = createChamferedEnclosure(0.024, 0.032, 0.224, 0.008, m.matteBlack, { bevel: 0.003 });
  tlBezel.position.set(tailTipX + 0.002, 0.772, 0);
  tlExpG.add(tlBezel);

  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.42,
    roughness: 0.14,
  });
  const tlBar = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.016, 0.206), tlMat);
  tlBar.position.set(tailTipX - 0.01, 0.772, 0);
  tlExpG.add(tlBar);
  ctx.addTaillightLens(tlBar);

  registerLabelAnchor(ctx, {
    id: 'my14_lights_nose',
    partId: 'my14_lights',
    label: 'Twin Nose LED Projector & U-DRL',
    detail: 'Flush dual projector optics with continuous U-shaped daytime running light.',
    category: 'Lighting',
    targetObject: hlExpG,
    localOffset: [0.85, 0.34, 0],
    leaderDir: [0.9, 0.4, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'my14_lights_tail',
    partId: 'my14_lights',
    label: 'Full-Width Kammback LED Tail Bar',
    detail: 'Integrated aerodynamic rear brake/tail LED strip across the Kammback tail.',
    category: 'Lighting',
    targetObject: tlExpG,
    localOffset: [tailTipX - 0.01, 0.772, 0],
    leaderDir: [-0.9, 0.4, 0],
  });

  ctx.registerPart(
    'my14_lights',
    'Flush Nose LED Bar, Aero Mirrors & Kammback Tail',
    'Lighting',
    'Flush twin nose LED projector headlights with U-DRL, stalkless carbon fairing mirrors, and full-width Kammback rear LED brake bar.',
    lightG,
    [0, 0, 0]
  );
}
