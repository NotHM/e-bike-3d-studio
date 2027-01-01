import * as THREE from 'three';
import {
  attachHeadlightBeam,
  buildExtendedTwoSeater,
  buildDrivetrainAssembly,
  createCableHarness,
  createChamferedEnclosure,
  createCoilShock,
  createCurvedTube,
  createFatWheel,
  createFenderArc,
  createHardwareFasteners,
  createHydraulicCaliper,
  createLoftedHull,
  createTrussPlateWithCutouts,
  createTubeBetween,
  registerCompartmentSubgroup,
  registerLabelAnchor,
  registerSteerableSubgroup,
  registerSubgroupExplode,
  wrapPartSteerPivot,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';

/**
 * Generates a rounded-rectangle cross-section loop in the YZ plane centered at (cy, cz).
 */
function roundedSectionYZ(
  cy: number,
  cz: number,
  halfY: number,
  halfZ: number,
  cornerR: number,
  segPerCorner = 2
): Array<[number, number]> {
  const r = Math.min(cornerR, halfY * 0.9, halfZ * 0.9);
  const corners: Array<[number, number, number]> = [
    [halfY - r, halfZ - r, 0],
    [-halfY + r, halfZ - r, Math.PI * 0.5],
    [-halfY + r, -halfZ + r, Math.PI],
    [halfY - r, -halfZ + r, Math.PI * 1.5],
  ];
  const pts: Array<[number, number]> = [];
  for (const [oy, oz, startA] of corners) {
    for (let i = 0; i <= segPerCorner; i++) {
      const a = startA + (i / segPerCorner) * (Math.PI * 0.5);
      pts.push([cy + oy + Math.cos(a) * r, cz + oz + Math.sin(a) * r]);
    }
  }
  return pts;
}

/**
 * Generates an oblong slot hole polygon for `createTrussPlateWithCutouts`.
 */
function makeSlot(cx: number, cy: number, halfLen: number, halfW: number): Array<[number, number]> {
  const r = halfW;
  const dx = Math.max(0.001, halfLen - r);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= 3; i++) {
    const a = -Math.PI * 0.5 + (i / 3) * Math.PI;
    pts.push([cx + dx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  for (let i = 0; i <= 3; i++) {
    const a = Math.PI * 0.5 + (i / 3) * Math.PI;
    pts.push([cx - dx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

export function buildS7Moped(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const frontAxle: Vec3Tuple = [0.6, 0.33, 0];
  const rearAxle: Vec3Tuple = [-0.58, 0.32, 0];
  const headPivot: Vec3Tuple = [0.41, 0.77, 0];
  const headAxis: Vec3Tuple = [-0.08, 0.22, 0];
  const railSlope = Math.atan2(0.19, 0.81);

  // 1. Sloped Scrambler-Grade Double-Cradle Cafe Frame
  const frameG = new THREE.Group();
  frameG.add(createTubeBetween([0.33, 0.99, 0], [0.41, 0.77, 0], 0.027, m.frameBlack, 16));
  [-0.094, 0.094].forEach((z) => {
    frameG.add(createTubeBetween([0.35, 0.91, z * 0.38], [-0.46, 0.72, z], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([0.28, 0.9, z * 0.56], [-0.18, 0.79, z * 0.96], 0.005, m.candyRed, 8));
    frameG.add(createTubeBetween([-0.46, 0.72, z], [-0.54, 0.702, z], 0.015, m.frameBlack));
    frameG.add(createTubeBetween([-0.46, 0.72, z], [-0.24, 0.33, z], 0.015, m.frameBlack));
    frameG.add(createTubeBetween([0.39, 0.8, z * 0.42], [0.06, 0.33, z], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([0.06, 0.33, z], [-0.24, 0.33, z], 0.016, m.frameBlack));

    // Scrambler-style laser-cut shock upper clevis tab & cafe number-plate badge
    const shockTab = createTrussPlateWithCutouts(
      [
        [-0.026, -0.022],
        [0.026, -0.022],
        [0.016, 0.02],
        [-0.016, 0.02],
      ],
      [
        [
          [-0.007, -0.007],
          [0.007, -0.007],
          [0.005, 0.007],
          [-0.005, 0.007],
        ],
      ],
      0.014,
      m.anodizedGunmetal
    );
    shockTab.position.set(-0.505, 0.702, z * 1.04);
    frameG.add(shockTab);

    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.062, 0.008), m.neutralPlateDark);
    badge.position.set(-0.42, 0.675, z * 1.08);
    badge.rotation.z = railSlope;
    frameG.add(badge);
  });
  frameG.add(createTubeBetween([-0.54, 0.702, -0.094], [-0.54, 0.702, 0.094], 0.015, m.frameBlack));
  frameG.add(createTubeBetween([0.06, 0.33, -0.094], [0.06, 0.33, 0.094], 0.014, m.frameBlack));
  frameG.add(createTubeBetween([0.2, 0.875, -0.06], [0.2, 0.875, 0.06], 0.013, m.frameBlack));

  // Laser-cut steering neck gusset matching Scrambler craftsmanship
  const neckGusset = createTrussPlateWithCutouts(
    [
      [-0.048, -0.038],
      [0.044, -0.032],
      [0.038, 0.038],
      [-0.042, 0.03],
    ],
    [
      [
        [-0.02, -0.014],
        [0.016, -0.012],
        [0.012, 0.012],
        [-0.016, 0.01],
      ],
    ],
    0.048,
    m.anodizedGunmetal
  );
  neckGusset.position.set(0.34, 0.84, 0);
  frameG.add(neckGusset);

  // Armored under-belly louvered controller skid tucked cleanly below the center cargo basket
  const ctrlSkid = createChamferedEnclosure(0.19, 0.056, 0.148, 0.012, m.anodizedGunmetal, {
    louvers: 3,
    boltMat: m.cncBillet,
    seamMat: m.matteBlack,
    bevel: 0.005,
  });
  ctrlSkid.position.set(0.0, 0.305, 0);
  frameG.add(ctrlSkid);

  // Armored orange HV phase loom routed along right cradle & chainstay to rear hub motor
  frameG.add(
    createCableHarness(
      [
        [-0.09, 0.31, 0.078],
        [-0.24, 0.335, 0.106],
        [-0.41, 0.332, 0.118],
        [rearAxle[0] + 0.08, rearAxle[1] + 0.02, 0.108],
      ],
      0.0044,
      m.orangeAccent,
      [
        [-0.24, 0.335, 0.106],
        [-0.41, 0.332, 0.118],
      ],
      m.cncBillet
    )
  );

  const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.136, 18), m.frameBlack);
  bb.rotation.x = Math.PI / 2;
  bb.position.set(-0.14, 0.33, 0);
  frameG.add(bb);

  registerLabelAnchor(ctx, {
    id: 'm03_frame_toprails',
    partId: 'm03_frame',
    label: 'Sloped Twin Top Rails',
    detail: 'Rearward-sloping cafe-moped tubular rails with red stripe accent.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.05, 0.85, 0.08],
    leaderDir: [0.2, 0.7, 0.7],
  });
  registerLabelAnchor(ctx, {
    id: 'm03_frame_downtubes',
    partId: 'm03_frame',
    label: 'Twin Cradle Downtubes',
    detail: 'Forward steel cradle framing the slotted center cargo basket.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.22, 0.56, 0.08],
    leaderDir: [0.6, -0.2, 0.7],
  });
  registerLabelAnchor(ctx, {
    id: 'm03_frame_bb',
    partId: 'm03_frame',
    label: 'Bottom Bracket Shell',
    detail: 'Lower frame cross-brace and pedal BB housing.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [-0.14, 0.33, 0],
    leaderDir: [0, -0.9, 0.4],
  });

  ctx.registerPart(
    'm03_frame',
    'Sloped Moped Tubular Frame',
    'Chassis',
    'Sleek cafe-moped tubular steel frame with signature rearward-sloping twin top rails and red racing stripe accent.',
    frameG,
    [0, 0.08, 0],
    {
      m03_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m03_basket: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m03_phone_pod: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m03_seat: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m03_fork: { maxSocketOverlap: 0.04, alignmentTolerance: 0.06, slideAxis: [0.35, -0.94, 0] },
      m03_swingarm: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m03_drivetrain: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m03_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 2. Rear Moped Swingarm & Routed Rear Brake Hose
  const swingG = new THREE.Group();
  const piv = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.21, 14), m.frameBlack);
  piv.rotation.x = Math.PI / 2;
  piv.position.set(-0.24, 0.33, 0);
  swingG.add(piv);

  [-0.114, 0.114].forEach((z) => {
    swingG.add(createTubeBetween([-0.24, 0.33, z * 0.88], [rearAxle[0], rearAxle[1], z], 0.015, m.frameBlack));
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.052, 0.014), m.anodizedGunmetal);
    drop.position.set(rearAxle[0], rearAxle[1], z);
    swingG.add(drop);
  });
  const rearDiscTrackR = 0.11 * 0.9;
  const rCalAngle = 0.49; // ~28 deg forward-upward, clearing left rear coil shock cleanly
  const rCalX = rearAxle[0] + Math.cos(rCalAngle) * rearDiscTrackR;
  const rCalY = rearAxle[1] + Math.sin(rCalAngle) * rearDiscTrackR;
  const rCal = createHydraulicCaliper(m.anodizedGunmetal, m.cncBillet);
  rCal.position.set(rCalX, rCalY, -0.074);
  rCal.rotation.z = rCalAngle - Math.PI / 2;
  swingG.add(rCal);
  swingG.add(
    createTubeBetween([rCalX, 0.323, -0.11], [rCalX, rCalY - 0.002, -0.084], 0.0075, m.cncBillet, 8)
  );

  swingG.add(
    createCableHarness(
      [
        [-0.22, 0.34, -0.104],
        [-0.36, 0.338, -0.118],
        [-0.43, 0.368, -0.104],
        [rCalX + 0.025, rCalY + 0.001, -0.074],
      ],
      0.0036,
      m.matteBlack,
      [[-0.36, 0.338, -0.118]],
      m.cncBillet
    )
  );

  ctx.registerPart(
    'm03_swingarm',
    'Rear Moped Swingarm',
    'Chassis',
    'Compact dual-tube rear swingarm with gunmetal dropouts, routed rear brake hose, and disc caliper.',
    swingG,
    [-0.28, -0.1, 0],
    {
      m03_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m03_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
      m03_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 3. Scrambler-Sculpted Teardrop Cafe Tank Cowl & Flush Hinged CNC Smartphone Pod
  const podG = new THREE.Group();
  const podSub = new THREE.Group();
  podSub.position.set(0.142, 0.892, 0);
  podSub.rotation.z = railSlope;
  podG.add(podSub);

  // Sleek low-profile Scrambler-style teardrop cafe tank shell with CNC knee strips
  const cafeTankShape = new THREE.Shape();
  cafeTankShape.moveTo(-0.155, -0.024);
  cafeTankShape.lineTo(0.135, -0.024);
  cafeTankShape.quadraticCurveTo(0.162, 0.036, 0.088, 0.082);
  cafeTankShape.quadraticCurveTo(-0.015, 0.098, -0.125, 0.056);
  cafeTankShape.quadraticCurveTo(-0.168, 0.022, -0.155, -0.024);
  const cafeTankGeo = new THREE.ExtrudeGeometry(cafeTankShape, {
    depth: 0.152,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 4,
    curveSegments: 20,
  });
  cafeTankGeo.translate(0, 0, -0.076);
  const cafeTankMesh = new THREE.Mesh(cafeTankGeo, m.tankBlack);
  cafeTankMesh.castShadow = true;
  cafeTankMesh.receiveShadow = true;
  podSub.add(cafeTankMesh);

  // Billet side trim stripes & knurled cafe knee pads (echoing Model 01 Scrambler)
  [-1, 1].forEach((side) => {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.009, 0.005), m.cncBillet);
    trim.position.set(-0.01, 0.035, side * 0.096);
    podSub.add(trim);
    const redStripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.006, 0.005), m.candyRed);
    redStripe.position.set(-0.01, 0.022, side * 0.096);
    podSub.add(redStripe);
    const knee = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.028, 0.006), m.knurledGrip);
    knee.position.set(-0.04, 0.002, side * 0.095);
    podSub.add(knee);
  });

  // Billet saddle clamp collars wrapping directly onto both tapered sloped top rails
  [-0.052, 0.052].forEach((z) => {
    const clamp = createChamferedEnclosure(0.21, 0.018, 0.024, 0.005, m.cncBillet, {
      bevel: 0.002,
    });
    clamp.position.set(-0.005, -0.036, z);
    podSub.add(clamp);
  });

  // Flush billet filler/access bezel + articulated CNC smartphone mount tucked neatly atop cafe tank
  const mountBase = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.012, 16), m.cncBillet);
  mountBase.position.set(0.02, 0.096, 0);
  podSub.add(mountBase);

  const ballArm = createTubeBetween([0.02, 0.1, 0], [0.012, 0.118, 0], 0.008, m.cncBillet, 10);
  podSub.add(ballArm);

  const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), m.anodizedGunmetal);
  knuckle.position.set(0.012, 0.118, 0);
  podSub.add(knuckle);

  const phoneSub = new THREE.Group();
  phoneSub.position.set(0.012, 0.125, 0);
  phoneSub.rotation.z = 0.06;
  podSub.add(phoneSub);

  registerCompartmentSubgroup(ctx, {
    id: 'm03_pod_lid',
    partId: 'm03_phone_pod',
    label: 'Cafe Tank & Phone Pod',
    group: podSub,
    pivotLocal: [0.11, 0.04, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 58,
    motionType: 'hinge',
  });

  const phoneBody = createChamferedEnclosure(0.132, 0.014, 0.08, 0.01, m.frameBlack, {
    bevel: 0.002,
  });
  phoneSub.add(phoneBody);

  const phoneFaceMat = m.phoneScreen.clone();
  phoneFaceMat.polygonOffset = true;
  phoneFaceMat.polygonOffsetFactor = -2;
  phoneFaceMat.polygonOffsetUnits = -2;
  const phoneFace = new THREE.Mesh(new THREE.PlaneGeometry(0.118, 0.066), phoneFaceMat);
  phoneFace.rotation.x = -Math.PI / 2;
  phoneFace.rotation.z = Math.PI / 2;
  phoneFace.position.set(0, 0.0085, 0);
  phoneSub.add(phoneFace);

  // Corner billet retention claws gripping the smartphone bezel
  [-0.056, 0.056].forEach((cx) => {
    [-0.038, 0.038].forEach((cz) => {
      const claw = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.009), m.cncBillet);
      claw.position.set(cx, 0.003, cz);
      phoneSub.add(claw);
    });
  });

  // Contoured glare-reducing smoked polycarbonate sun visor arched over top edge of phone
  const visorShape = new THREE.Shape();
  visorShape.moveTo(-0.044, 0);
  visorShape.lineTo(0.044, 0);
  visorShape.quadraticCurveTo(0.042, 0.034, 0.026, 0.038);
  visorShape.lineTo(-0.026, 0.038);
  visorShape.quadraticCurveTo(-0.042, 0.034, -0.044, 0);
  const visorGeo = new THREE.ExtrudeGeometry(visorShape, {
    depth: 0.006,
    bevelEnabled: false,
  });
  visorGeo.translate(0, 0, -0.003);
  visorGeo.rotateY(Math.PI / 2);
  const visor = new THREE.Mesh(visorGeo, m.smokedPolycarbonate);
  visor.position.set(0.068, 0.0, 0);
  visor.rotation.z = -0.34;
  phoneSub.add(visor);

  registerLabelAnchor(ctx, {
    id: 'm03_pod_mount',
    partId: 'm03_phone_pod',
    label: 'Hinged Pod & CNC Phone Mount',
    detail: 'Sloped top-rail storage pod with ball-joint smartphone cradle & sun visor.',
    category: 'Cockpit',
    targetObject: podSub,
    localOffset: [0, 0.08, 0],
    leaderDir: [0.2, 1, 0.2],
  });

  ctx.registerPart(
    'm03_phone_pod',
    'Smart Storage Pod & CNC Phone Mount',
    'Cockpit',
    'Flush-mounted chamfered gunmetal top-rail storage pod with billet rail clamps, articulated CNC ball-joint smartphone cradle, corner claws, and smoked glare visor.',
    podG,
    [0.16, 0.4, 0]
  );

  // 4. Flush Under-Seat Wedge Battery (chamfered enclosure + louvers + billet rail clamps)
  const batG = new THREE.Group();
  const batSub = new THREE.Group();
  batSub.position.set(-0.23, 0.706, 0);
  batSub.rotation.z = railSlope;
  batG.add(batSub);

  const batBody = createChamferedEnclosure(0.246, 0.098, 0.1, 0.02, m.matteBlack, {
    louvers: 4,
    seamMat: m.anodizedGunmetal,
    boltMat: m.cncBillet,
    bevel: 0.009,
  });
  batSub.add(batBody);

  // Flush billet rail mounting clamps hugging both sloped frame tubes directly (zero gap)
  const railMounts: Array<{ x: number; railY: number; railZ: number; topY: number }> = [
    { x: -0.31, railY: 0.755, railZ: 0.083, topY: 0.735 },
    { x: -0.17, railY: 0.788, railZ: 0.073, topY: 0.752 },
  ];
  railMounts.forEach(({ x, railY, railZ, topY }) => {
    const bracketTop = Math.min(railY - 0.001, 0.782);
    const armH = Math.max(0.02, bracketTop - (topY - 0.016));
    [-1, 1].forEach((side) => {
      const collarZ = side * Math.min(railZ - 0.01, 0.073);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.02, 0.016), m.cncBillet);
      collar.position.set(x, bracketTop - 0.008, collarZ);
      collar.rotation.z = railSlope;
      batG.add(collar);

      const bridgeZ = side * ((0.048 + Math.abs(collarZ)) * 0.5);
      const bridgeW = Math.max(0.014, Math.abs(collarZ) - 0.042);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, armH, bridgeW), m.cncBillet);
      bridge.position.set(x, topY - 0.004, bridgeZ);
      batG.add(bridge);
    });
  });

  const s7Key = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 10), m.chrome);
  s7Key.rotation.x = Math.PI / 2;
  s7Key.position.set(-0.165, 0.728, 0.052);
  batG.add(s7Key);
  const s7Port = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 10), m.cncBillet);
  s7Port.rotation.x = Math.PI / 2;
  s7Port.position.set(-0.165, 0.728, -0.052);
  batG.add(s7Port);

  // Power harness routing cleanly down seat post toward controller & rear hub
  batG.add(
    createCableHarness(
      [
        [-0.31, 0.65, 0.02],
        [-0.36, 0.54, 0.035],
        [-0.28, 0.36, 0.045],
      ],
      0.005,
      m.matteBlack,
      [[-0.36, 0.54, 0.035]],
      m.cncBillet
    )
  );

  registerLabelAnchor(ctx, {
    id: 'm03_bat_wedge',
    partId: 'm03_battery',
    label: 'Under-Seat Wedge Battery',
    detail: 'Slide-out sloped lithium enclosure with cooling louvers & billet clamps.',
    category: 'Powertrain',
    targetObject: batG,
    localOffset: [-0.23, 0.706, 0.055],
    leaderDir: [-0.2, 0.3, 0.9],
  });

  ctx.registerPart(
    'm03_battery',
    'Under-Seat Wedge Battery Pack',
    'Powertrain',
    'Slope-aligned chamfered lithium-ion battery enclosure tucked flush beneath the top rails with cooling louvers, billet clamps, and power harness.',
    batG,
    [-0.08, 0.04, 0.4]
  );
  registerCompartmentSubgroup(ctx, {
    id: 'm03_battery_slide',
    partId: 'm03_battery',
    label: 'Battery Pack',
    group: batG,
    pivotLocal: [0, 0, 0],
    slideVec: [0, 0, 0.22],
    motionType: 'slide',
  });

  // 5. Realistic Welded Open-Wire & Laser-Cut Slotted Center Cargo Basket
  const basketG = new THREE.Group();
  const bSub = new THREE.Group();
  bSub.position.set(-0.04, 0.485, 0);
  basketG.add(bSub);

  const basketOuter: Array<[number, number]> = [
    [-0.105, -0.135],
    [0.105, -0.135],
    [0.185, 0.082],
    [-0.148, 0.105],
  ];
  const basketHoles: Array<Array<[number, number]>> = [
    makeSlot(0.012, 0.048, 0.095, 0.012),
    makeSlot(0.008, 0.0, 0.088, 0.012),
    makeSlot(0.004, -0.048, 0.078, 0.012),
    makeSlot(0.0, -0.092, 0.068, 0.011),
  ];

  // Welded tubular frame center basket with laser-cut slotted steel side panels
  const basketBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [-0.076, 0.076].forEach((z) => {
    const side = z > 0 ? 1 : -1;
    // True laser-cut slotted steel side panel (real see-through slots!)
    const sidePanel = createTrussPlateWithCutouts(basketOuter, basketHoles, 0.007, m.anodizedGunmetal);
    sidePanel.position.z = z;
    bSub.add(sidePanel);

    // Welded tubular perimeter frame enclosing the slotted basket sides
    bSub.add(createTubeBetween([-0.105, -0.135, z], [-0.148, 0.105, z], 0.009, m.frameBlack, 8));
    bSub.add(createTubeBetween([0.105, -0.135, z], [0.185, 0.082, z], 0.009, m.frameBlack, 8));
    bSub.add(createTubeBetween([-0.148, 0.105, z], [0.185, 0.082, z], 0.009, m.frameBlack, 8));
    bSub.add(createTubeBetween([-0.105, -0.135, z], [0.105, -0.135, z], 0.009, m.frameBlack, 8));

    // Short frame-anchored mounting ears connecting basket directly to front downtube & seat tube/bottom rails
    bSub.add(createTubeBetween([0.185, 0.082, z], [0.24, 0.068, side * 0.072], 0.008, m.cncBillet, 8));
    bSub.add(createTubeBetween([-0.105, -0.11, z], [-0.23, -0.11, side * 0.094], 0.008, m.frameBlack, 8));
    bSub.add(createTubeBetween([-0.105, -0.135, z], [-0.12, -0.155, side * 0.094], 0.009, m.frameBlack, 8));
    bSub.add(createTubeBetween([0.105, -0.135, z], [0.1, -0.155, side * 0.094], 0.009, m.frameBlack, 8));

    basketBolts.push(
      { pos: [-0.14, 0.092, z + side * 0.006], dir: [0, 0, side] },
      { pos: [0.168, 0.072, z + side * 0.006], dir: [0, 0, side] },
      { pos: [-0.095, -0.125, z + side * 0.006], dir: [0, 0, side] },
      { pos: [0.095, -0.125, z + side * 0.006], dir: [0, 0, side] }
    );
  });
  // Cross tie tubes & slotted floor pan resting right on bottom frame rails
  bSub.add(createTubeBetween([-0.148, 0.105, -0.076], [-0.148, 0.105, 0.076], 0.008, m.frameBlack));
  bSub.add(createTubeBetween([0.185, 0.082, -0.076], [0.185, 0.082, 0.076], 0.008, m.frameBlack));
  bSub.add(createHardwareFasteners(basketBolts, 0.0038, 0.0035, m.cncBillet));

  const floorPlate = createTrussPlateWithCutouts(
    [
      [-0.108, -0.082],
      [0.108, -0.082],
      [0.108, 0.082],
      [-0.108, 0.082],
    ],
    [makeSlot(0, -0.036, 0.068, 0.011), makeSlot(0, 0.0, 0.068, 0.011), makeSlot(0, 0.036, 0.068, 0.011)],
    0.009,
    m.frameBlack
  );
  floorPlate.rotation.x = Math.PI / 2;
  floorPlate.position.set(0, -0.142, 0);
  bSub.add(floorPlate);

  registerLabelAnchor(ctx, {
    id: 'm03_basket_cage',
    partId: 'm03_basket',
    label: 'Slotted Center Cargo Basket',
    detail: 'Laser-cut slotted steel basket with perforated floor pan.',
    category: 'Accessories',
    targetObject: basketG,
    localOffset: [-0.04, 0.485, -0.08],
    leaderDir: [0.1, -0.2, -1],
  });

  ctx.registerPart(
    'm03_basket',
    'Center Slotted Cargo Basket',
    'Accessories',
    'Welded tubular frame center basket with laser-cut slotted steel side walls, perforated floor pan, and billet frame-rail mounts.',
    basketG,
    [0.0, 0.0, -0.44]
  );

  // 6. Contoured Lofted Cafe Bench Seat
  if (ctx.twoSeaterMode) {
    buildExtendedTwoSeater(ctx, {
      id: 'm03_seat',
      ox: -0.34,
      oy: 0.775,
      riderLen: 0.27,
      passLen: 0.44,
      stepY: 0.05,
      backHeight: 0.28,
      backLean: -0.17,
      frontLift: 0.06,
      pipingMat: m.candyRed,
      cowlMat: m.matteBlack,
      supportMounts: [
        [
          [-0.54, 0.702, -0.094],
          [-0.76, 0.815, -0.092],
        ],
        [
          [-0.54, 0.702, 0.094],
          [-0.76, 0.815, 0.092],
        ],
        [
          [-0.46, 0.72, -0.094],
          [-0.68, 0.815, -0.092],
        ],
        [
          [-0.46, 0.72, 0.094],
          [-0.68, 0.815, 0.092],
        ],
      ],
      pegPos: [-0.5, 0.34, 0.132],
      mechanicalFits: {
        m03_frame: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      },
    });
  } else {
    const seatG = new THREE.Group();
    const stSub = new THREE.Group();
    stSub.position.set(-0.26, 0.788, 0);
    stSub.rotation.z = railSlope;
    seatG.add(stSub);

    const stMesh = createLoftedHull(
      [
        { x: -0.27, points: roundedSectionYZ(0.036, 0, 0.034, 0.088, 0.02, 2) },
        { x: -0.14, points: roundedSectionYZ(0.044, 0, 0.042, 0.102, 0.022, 2) },
        { x: 0.06, points: roundedSectionYZ(0.042, 0, 0.04, 0.1, 0.022, 2) },
        { x: 0.23, points: roundedSectionYZ(0.032, 0, 0.03, 0.088, 0.018, 2) },
      ],
      true,
      m.stitchLeather
    );
    stSub.add(stMesh);

    const railPan = createChamferedEnclosure(0.48, 0.012, 0.172, 0.018, m.anodizedGunmetal, { bevel: 0.002 });
    railPan.position.set(-0.01, 0.004, 0);
    stSub.add(railPan);

    registerLabelAnchor(ctx, {
      id: 'm03_seat_bench',
      partId: 'm03_seat',
      label: 'Contoured Cafe Bench Saddle',
      detail: 'Stitched lofted moped saddle aligned flush along the sloped top rails.',
      category: 'Bodywork',
      targetObject: seatG,
      localOffset: [-0.26, 0.84, 0],
      leaderDir: [-0.2, 1, 0],
    });
    ctx.registerPart(
      'm03_seat',
      'Contoured Cafe Bench Seat',
      'Bodywork',
      'Sculpted lofted stitched cafe-moped bench saddle seated flush on a molded pan along the sloping twin top rails (zero protruding ribs).',
      seatG,
      [-0.18, 0.38, 0]
    );
  }

  // 7. Dual-Crown Front Suspension Fork with Routed Hydraulic Hose & Billet Hardware
  const forkG = new THREE.Group();
  const forkAngle = Math.atan2(frontAxle[0] - 0.35, 1.0 - frontAxle[1]);
  forkG.add(createTubeBetween([0.33, 1.0, 0], [0.41, 0.77, 0], 0.015, m.steel, 12));
  const forkBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [-0.104, 0.104].forEach((z) => {
    const side = z > 0 ? 1 : -1;
    // Scrambler-grade brushed silver CNC upper stanchions + black sliders
    forkG.add(createTubeBetween([0.35, 1.0, z], [0.48, 0.65, z], 0.018, m.cncBillet, 16));
    forkG.add(createTubeBetween([0.47, 0.68, z], [frontAxle[0], frontAxle[1], z], 0.022, m.matteBlack, 14));
    const wiper = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.023, 0.022, 14), m.matteBlack);
    wiper.position.set(0.475, 0.67, z);
    wiper.rotation.z = forkAngle;
    forkG.add(wiper);
    const forkEnd = createChamferedEnclosure(0.038, 0.048, 0.016, 0.008, m.cncBillet, {
      bevel: 0.003,
    });
    forkEnd.position.set(frontAxle[0], frontAxle[1], z);
    forkG.add(forkEnd);

    const rRef = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.055, 0.008), m.redReflector);
    rRef.position.set(0.55, 0.48, z > 0 ? z + 0.022 : z - 0.022);
    rRef.rotation.z = forkAngle;
    forkG.add(rRef);

    forkBolts.push(
      { pos: [0.36, 0.97, z + side * 0.02], dir: [0, 0, side] },
      { pos: [0.43, 0.78, z + side * 0.02], dir: [0, 0, side] }
    );
  });
  [0.97, 0.78].forEach((y, idx) => {
    const x = idx === 0 ? 0.36 : 0.43;
    const clamp = createChamferedEnclosure(0.074, 0.022, 0.248, 0.01, m.matteBlack, {
      bevel: 0.003,
    });
    clamp.position.set(x, y, 0);
    clamp.rotation.z = forkAngle;
    forkG.add(clamp);
  });
  forkG.add(createHardwareFasteners(forkBolts, 0.004, 0.0038, m.steel));

  const frontDiscTrackR = 0.11 * 0.9;
  const fCalAngle = 2.304; // ~132 deg behind left lower slider on outer rotor track
  const fCalX = frontAxle[0] + Math.cos(fCalAngle) * frontDiscTrackR;
  const fCalY = frontAxle[1] + Math.sin(fCalAngle) * frontDiscTrackR;
  const fCal = createHydraulicCaliper(m.anodizedGunmetal, m.cncBillet);
  fCal.position.set(fCalX, fCalY, -0.074);
  fCal.rotation.z = fCalAngle - Math.PI / 2;
  forkG.add(fCal);
  forkG.add(
    createTubeBetween([0.57, fCalY, -0.102], [fCalX + 0.006, fCalY, -0.084], 0.0075, m.cncBillet, 8)
  );

  forkG.add(
    createCableHarness(
      [
        [0.33, 0.98, -0.118],
        [0.43, 0.78, -0.126],
        [0.51, 0.55, -0.128],
        [fCalX - 0.007, fCalY + 0.027, -0.074],
      ],
      0.0036,
      m.matteBlack,
      [
        [0.43, 0.78, -0.126],
        [0.51, 0.55, -0.128],
      ],
      m.cncBillet
    )
  );

  const forkSteer = wrapPartSteerPivot(ctx, forkG, [0, 0, 0], headPivot, headAxis);
  registerLabelAnchor(ctx, {
    id: 'm03_fork_legs',
    partId: 'm03_fork',
    label: 'Dual-Crown Fork & Billet Collars',
    detail: 'Blacked-out telescopic fork with billet wipers and front caliper.',
    category: 'Suspension',
    targetObject: forkSteer,
    localOffset: [0.49, 0.65, 0.104],
    leaderDir: [0.7, 0.4, 0.6],
  });
  ctx.registerPart(
    'm03_fork',
    'Dual-Crown Front Fork',
    'Suspension',
    'Blacked-out dual-crown telescopic suspension fork with billet dust collars, machined axle lugs, routed hydraulic hose, and reflectors.',
    forkG,
    [0.38, 0.14, 0],
    {
      m03_front_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m03_bars: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m03_lights: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m03_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 8. Scrambler-Grade Piggyback Dual Rear Shocks (candy-red reservoirs matching cafe racing stripe)
  const shockG = new THREE.Group();
  [-0.11, 0.11].forEach((z) => {
    shockG.add(createCoilShock([-0.505, 0.692, z], [-0.55, 0.38, z], m.candyRed, m, true));
    const zSign = z > 0 ? 1 : -1;
    shockG.add(createTubeBetween([-0.505, 0.708, zSign * 0.094], [-0.505, 0.692, z], 0.01, m.frameBlack));
    shockG.add(createTubeBetween([-0.55, 0.38, z], [-0.55, 0.325, zSign * 0.114], 0.01, m.frameBlack));
  });
  registerLabelAnchor(ctx, {
    id: 'm03_shocks_coil',
    partId: 'm03_shocks',
    label: 'Billet-Collar Rear Shocks',
    detail: 'Matched dual coil-over dampers with CNC billet sleeves.',
    category: 'Suspension',
    targetObject: shockG,
    localOffset: [-0.52, 0.53, 0.11],
    leaderDir: [-0.3, 0.4, 0.9],
  });
  ctx.registerPart(
    'm03_shocks',
    'Billet-Collar Rear Coil Shocks',
    'Suspension',
    'Matched pair of rear hydraulic coil-over suspension units with CNC billet upper sleeves.',
    shockG,
    [-0.3, 0.18, 0.22]
  );

  // 9. Front Split-Spoke Fat Wheel
  const fwG = new THREE.Group();
  fwG.position.set(frontAxle[0], frontAxle[1], 0);
  const fwSpin = createFatWheel(
    {
      outerR: 0.33,
      tubeR: 0.068,
      rimColorMat: m.rimBlack,
      spokeStyle: 'split5_silver',
      treadStyle: 'knobby',
      hasMotor: false,
      discSide: -1,
      partId: 'm03_front_wheel',
      labelCategory: 'Wheels',
      ctx,
    },
    m
  );
  fwG.add(fwSpin);
  ctx.setFrontWheelSpin(fwSpin);
  wrapPartSteerPivot(ctx, fwG, frontAxle, headPivot, headAxis);
  ctx.registerPart(
    'm03_front_wheel',
    'Front Split-Spoke Fat Wheel',
    'Wheels',
    '20×4.0" knobby fat wheel with machined silver rim pinstripe and 5-spoke split cast alloy construction.',
    fwG,
    [0.54, 0.0, 0]
  );

  // 10. Rear Hub Motor Fat Wheel
  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createFatWheel(
    {
      outerR: 0.32,
      tubeR: 0.068,
      rimColorMat: m.rimBlack,
      spokeStyle: 'split5_silver',
      treadStyle: 'knobby',
      hasMotor: true,
      discSide: -1,
      structuralBatteryHub: true,
      partId: 'm03_rear_wheel',
      labelCategory: 'Powertrain',
      ctx,
    },
    m
  );
  rwG.add(rwSpin);
  ctx.setRearWheelSpin(rwSpin);
  ctx.registerPart(
    'm03_rear_wheel',
    'Rear Hub Motor Fat Wheel',
    'Powertrain',
    'Brushless rear hub motor wheel with machined silver rim accent, 7-speed cassette, and disc rotor.',
    rwG,
    [-0.54, 0.0, 0],
    {
      m03_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // 11. Low-Swept Scrambler/Cafe Tracker Bars, Red Lock-On Collars & Flush Cockpit Dash
  const barG = new THREE.Group();
  const stem = createChamferedEnclosure(0.056, 0.038, 0.106, 0.01, m.cncBillet, {
    bevel: 0.004,
  });
  stem.position.set(0.34, 1.0, 0);
  barG.add(stem);

  [-1, 1].forEach((side) => {
    barG.add(
      createCurvedTube(
        [
          [0.34, 1.015, side * 0.042],
          [0.295, 1.115, side * 0.145],
          [0.225, 1.145, side * 0.345],
        ],
        0.013,
        m.frameBlack,
        22,
        10
      )
    );
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.13, 14), m.knurledGrip);
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0.225, 1.145, side * 0.295);
    barG.add(grip);

    // Anodized candy-red lock-on collars & machined bar-end plugs (matching 9-handlebar suite)
    [-0.06, 0.06].forEach((dz) => {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.009, 14), m.candyRed);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0.225, 1.145, side * 0.295 + dz);
      barG.add(collar);
    });
    const endPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 12), m.cncBillet);
    endPlug.rotation.x = Math.PI / 2;
    endPlug.position.set(0.225, 1.145, side * 0.362);
    barG.add(endPlug);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.01, 0.092), m.cncBillet);
    lever.position.set(0.265, 1.132, side * 0.21);
    lever.rotation.y = side * 0.24;
    barG.add(lever);

    barG.add(
      createCableHarness(
        [
          [0.265, 1.125, side * 0.195],
          [0.315, 1.055, side * 0.125],
          [0.335, 0.985, side * 0.102],
        ],
        0.0036,
        m.matteBlack
      )
    );
  });
  barG.add(createTubeBetween([0.34, 1.015, -0.045], [0.34, 1.015, 0.045], 0.013, m.frameBlack));
  // Scrambler/cafe horizontal crossbar tying the swept risers cleanly together
  barG.add(createTubeBetween([0.295, 1.115, -0.145], [0.295, 1.115, 0.145], 0.0095, m.cncBillet, 10));

  // Sleek low-slung digital cockpit display mounted tightly ahead of the crossbar
  const lcdBox = createChamferedEnclosure(0.042, 0.068, 0.096, 0.01, m.matteBlack, {
    bevel: 0.004,
  });
  lcdBox.position.set(0.355, 1.095, 0);
  lcdBox.rotation.z = -0.45;
  barG.add(lcdBox);

  barG.add(createTubeBetween([0.34, 1.015, 0], [0.35, 1.072, 0], 0.008, m.cncBillet));

  const lcdFace = new THREE.Mesh(new THREE.PlaneGeometry(0.056, 0.08), m.lcdScreen);
  lcdFace.position.set(0.334, 1.104, 0);
  lcdFace.rotation.y = -Math.PI / 2;
  lcdFace.rotation.x = 0.45;
  barG.add(lcdFace);

  const barSteer = wrapPartSteerPivot(ctx, barG, [0, 0, 0], headPivot, headAxis);
  registerLabelAnchor(ctx, {
    id: 'm03_bars_cockpit',
    partId: 'm03_bars',
    label: 'Cafe Tracker Bars & Digital Dash',
    detail: 'Low-swept crossbar cafe handlebars with red lock-on collars and low TFT dash.',
    category: 'Cockpit',
    targetObject: barSteer,
    localOffset: [0.34, 1.14, 0],
    leaderDir: [0.2, 1, 0],
  });
  ctx.registerPart(
    'm03_bars',
    'Cafe Tracker Bars & Cockpit',
    'Cockpit',
    'Scrambler-inspired low-swept cafe tracker handlebars with billet crossbar, CNC stem, red lock-on grips, hydraulic levers, and low-profile TFT dash.',
    barG,
    [0.16, 0.44, 0]
  );

  // 12. Y-DRL Halo LED Headlight & Tail Light (split front/rear!)
  const lightG = new THREE.Group();
  const hlExpG = new THREE.Group();
  const hlSteerG = new THREE.Group();
  hlExpG.add(hlSteerG);
  lightG.add(hlExpG);
  registerSteerableSubgroup(ctx, hlSteerG, headPivot, headAxis);
  registerSubgroupExplode(ctx, hlExpG, [0.46, 0.24, 0], 'macro');

  const hlHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.095, 22), m.frameBlack);
  hlHousing.rotation.z = Math.PI / 2;
  hlHousing.position.set(0.51, 0.9, 0);
  hlSteerG.add(hlHousing);

  [-1, 1].forEach((side) => {
    hlSteerG.add(createTubeBetween([0.409, 0.9, side * 0.104], [0.5, 0.9, side * 0.068], 0.0085, m.cncBillet, 8));
  });

  const hlLensMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xffffff,
    emissiveIntensity: 0.18,
    roughness: 0.1,
  });
  const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.012, 22), hlLensMat);
  hlLens.rotation.z = Math.PI / 2;
  hlLens.position.set(0.56, 0.9, 0);
  hlSteerG.add(hlLens);
  ctx.addHeadlightLens(hlLens);

  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.0045, 8, 22), m.ledDiffuser);
  haloRing.rotation.y = Math.PI / 2;
  haloRing.position.set(0.567, 0.9, 0);
  hlSteerG.add(haloRing);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const yBar = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.072, 0.01), m.matteBlack);
    yBar.position.set(0.569, 0.9 + Math.sin(a) * 0.032, Math.cos(a) * 0.032);
    yBar.rotation.x = -a + Math.PI / 2;
    hlSteerG.add(yBar);
  }

  const tlExpG = new THREE.Group();
  lightG.add(tlExpG);
  registerSubgroupExplode(ctx, tlExpG, [-0.44, 0.22, 0], 'macro');
  // Billet under-tail bracket anchored flush to rear seat subframe cross-brace (0mm frame gap, clear of rear fender & 2P seat)
  const tlClamp = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.084), m.cncBillet);
  tlClamp.position.set(-0.56, 0.703, 0);
  tlExpG.add(tlClamp);
  [-0.034, 0.034].forEach((z) => {
    tlExpG.add(createTubeBetween([-0.562, 0.703, z], [-0.652, 0.715, z], 0.0055, m.cncBillet, 8));
  });
  const tlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.026, 0.102), m.anodizedGunmetal);
  tlHousing.position.set(-0.654, 0.715, 0);
  tlExpG.add(tlHousing);
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.094), tlMat);
  tl.position.set(-0.664, 0.715, 0);
  tlExpG.add(tl);
  ctx.addTaillightLens(tl);

  attachHeadlightBeam(ctx, hlSteerG, 0.57, 0.9, 0);

  registerLabelAnchor(ctx, {
    id: 'm03_lights_part',
    partId: 'm03_lights',
    tier: 'part',
    label: 'Y-DRL LED Headlight & Tail Light',
    category: 'Lighting',
    targetObject: hlSteerG,
    localOffset: [0.56, 0.9, 0],
    leaderDir: [0.9, 0.4, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm03_lights_hl',
    partId: 'm03_lights',
    label: 'Y-DRL Halo LED Headlight',
    detail: 'Round LED headlamp with 3-spoke Y-pattern DRL bezel.',
    category: 'Lighting',
    targetObject: hlSteerG,
    localOffset: [0.56, 0.9, 0],
    leaderDir: [0.9, 0.4, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm03_lights_tl',
    partId: 'm03_lights',
    label: 'Rear LED Tail Light',
    detail: 'Billet under-tail bracket integrated red brake/tail lamp.',
    category: 'Lighting',
    targetObject: tlExpG,
    localOffset: [-0.66, 0.715, 0],
    leaderDir: [-0.9, 0.4, 0],
  });

  ctx.registerPart(
    'm03_lights',
    'Y-DRL LED Headlight & Tail Light',
    'Lighting',
    'Modern round LED headlamp with frosted halo diffuser and signature 3-spoke Y-pattern daytime running light bezel on billet brackets.',
    lightG,
    [0, 0, 0]
  );

  // 13. Drivetrain
  const dtG = buildDrivetrainAssembly(ctx, [-0.14, 0.33, 0], [rearAxle[0], rearAxle[1], 0], 0.11, 'm03_drivetrain');
  ctx.registerPart(
    'm03_drivetrain',
    'Crankset & 7-Speed Drivetrain',
    'Drivetrain',
    'Alloy crankset with BB spindle, closed roller chain, protective chainring guard, rear derailleur, and platform pedals.',
    dtG,
    [0, -0.14, 0.34]
  );

  // 14. Watertight Extruded Fenders & Grounded Kickstand (split front/rear/kickstand!)
  const accG = new THREE.Group();
  const ffExpG = new THREE.Group();
  const frontFenderSteer = new THREE.Group();
  ffExpG.add(frontFenderSteer);
  accG.add(ffExpG);
  registerSteerableSubgroup(ctx, frontFenderSteer, headPivot, headAxis);
  registerSubgroupExplode(ctx, ffExpG, [0.46, 0.26, 0], 'macro');
  frontFenderSteer.add(
    createFenderArc(frontAxle[0], frontAxle[1], 0.354, 0.136, Math.PI * 0.42, Math.PI * 0.88, m.matteBlack)
  );
  [-1, 1].forEach((side) => {
    // Clean horizontal billet fork-slider mounting tab at fender mid-crown (0mm gap, zero fork pass-through)
    const crownTab = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.01, 0.016), m.cncBillet);
    crownTab.position.set(0.477, 0.661, side * 0.074);
    frontFenderSteer.add(crownTab);

    // Lower 4-point outboard-bowed stay from front axle lug clear of fork slider, tire & front brake caliper
    frontFenderSteer.add(
      createCurvedTube(
        [
          [0.577, 0.314, side * 0.11],
          [0.455, 0.365, side * 0.108],
          [0.28, 0.487, side * 0.102],
          [0.29, 0.501, side * 0.068],
        ],
        0.0048,
        m.frameBlack,
        10,
        6
      )
    );
  });

  const rfExpG = new THREE.Group();
  accG.add(rfExpG);
  registerSubgroupExplode(ctx, rfExpG, [-0.46, 0.26, 0], 'macro');
  rfExpG.add(
    createFenderArc(rearAxle[0], rearAxle[1], 0.346, 0.136, Math.PI * 0.28, Math.PI * 0.94, m.matteBlack)
  );
  [-1, 1].forEach((side) => {
    // Smooth 4-point outboard-bowed rear stay bowing past tire/rim (±0.112) and turning inward outside r=0.352
    rfExpG.add(
      createCurvedTube(
        [
          [-0.615, 0.328, side * 0.114],
          [-0.745, 0.41, side * 0.112],
          [-0.87, 0.537, side * 0.104],
          [-0.847, 0.541, side * 0.068],
        ],
        0.0052,
        m.frameBlack,
        10,
        6
      )
    );
  });

  const standExpG = new THREE.Group();
  accG.add(standExpG);
  registerSubgroupExplode(ctx, standExpG, [-0.08, -0.06, -0.24], 'macro');
  standExpG.add(createTubeBetween([-0.215, 0.306, -0.094], [-0.42, 0.012, -0.22], 0.011, m.frameBlack));
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.01, 0.036), m.matteBlack);
  foot.position.set(-0.42, 0.005, -0.22);
  standExpG.add(foot);

  registerLabelAnchor(ctx, {
    id: 'm03_fenders_part',
    partId: 'm03_fenders',
    tier: 'part',
    label: 'Fenders & Side Kickstand',
    category: 'Accessories',
    targetObject: frontFenderSteer,
    localOffset: [frontAxle[0] - 0.1, frontAxle[1] + 0.35, 0],
    leaderDir: [0.6, 0.8, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm03_fenders_front',
    partId: 'm03_fenders',
    label: 'Front Fat-Tire Mudguard',
    detail: 'Contoured watertight front steel fender.',
    category: 'Accessories',
    targetObject: frontFenderSteer,
    localOffset: [frontAxle[0] - 0.1, frontAxle[1] + 0.35, 0],
    leaderDir: [0.6, 0.8, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm03_fenders_rear',
    partId: 'm03_fenders',
    label: 'Rear Fat-Tire Mudguard',
    detail: 'Wrap-around rear fender braced to swingarm dropouts.',
    category: 'Accessories',
    targetObject: rfExpG,
    localOffset: [rearAxle[0] - 0.18, rearAxle[1] + 0.3, 0],
    leaderDir: [-0.8, 0.6, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm03_fenders_stand',
    partId: 'm03_fenders',
    label: 'Left Parking Kickstand',
    detail: 'Grounded left-side stand with broad foot pad.',
    category: 'Accessories',
    targetObject: standExpG,
    localOffset: [-0.36, 0.12, -0.18],
    leaderDir: [-0.2, -0.8, -0.6],
  });

  ctx.registerPart(
    'm03_fenders',
    'Fenders & Side Kickstand',
    'Accessories',
    'Contoured matte-black watertight fat-tire front and rear mudguards with grounded left-side parking kickstand.',
    accG,
    [0, 0, 0]
  );
}
