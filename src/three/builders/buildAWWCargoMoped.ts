import * as THREE from 'three';
import {
  attachHeadlightBeam,
  buildExtendedTwoSeater,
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
 * Generates a rounded-rectangle closed cross-section in the YZ plane centered at (cy, cz).
 */
function roundedLoopYZ(
  cy: number,
  cz: number,
  halfY: number,
  halfZ: number,
  cornerR: number,
  segPerCorner = 3
): Array<[number, number]> {
  const r = Math.min(cornerR, halfY * 0.92, halfZ * 0.92);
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
 * Sweeps a superellipse cross-section along an XY-plane spine curve for a seamless
 * organic monocoque arch without hard vertical-to-horizontal corner seams.
 */
function createOrganicArchSweep(
  spine: Array<{ p: [number, number]; halfThick: number; halfWidth: number; roundness?: number }>,
  mat: THREE.Material,
  ringSegs = 20
): THREE.Mesh {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const stride = ringSegs + 1;

  const sampleCount = 26;
  const posCurve = new THREE.CatmullRomCurve3(spine.map((s) => new THREE.Vector3(s.p[0], s.p[1], 0)));
  const thickCurve = new THREE.SplineCurve(spine.map((s, i) => new THREE.Vector2(i / (spine.length - 1), s.halfThick)));
  const widthCurve = new THREE.SplineCurve(spine.map((s, i) => new THREE.Vector2(i / (spine.length - 1), s.halfWidth)));

  const upZ = new THREE.Vector3(0, 0, 1);
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const norm = new THREE.Vector3();

  for (let si = 0; si <= sampleCount; si++) {
    const t = si / sampleCount;
    posCurve.getPointAt(t, pt);
    posCurve.getTangentAt(t, tan).normalize();
    norm.crossVectors(tan, upZ).normalize();

    const ht = Math.max(0.01, thickCurve.getPointAt(t).y);
    const hw = Math.max(0.02, widthCurve.getPointAt(t).y);
    const exp = 0.55; // smooth organic squircle (softer than a brick, crisper than an ellipse)

    for (let ri = 0; ri <= ringSegs; ri++) {
      const a = (ri / ringSegs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const localN = Math.sign(ca) * Math.pow(Math.abs(ca), exp) * ht;
      const localZ = Math.sign(sa) * Math.pow(Math.abs(sa), exp) * hw;
      positions.push(pt.x + norm.x * localN, pt.y + norm.y * localN, localZ);
      uvs.push(t, ri / ringSegs);
    }
  }

  for (let si = 0; si < sampleCount; si++) {
    const r0 = si * stride;
    const r1 = (si + 1) * stride;
    for (let ri = 0; ri < ringSegs; ri++) {
      const a = r0 + ri;
      const b = r1 + ri;
      const c = r1 + ri + 1;
      const d = r0 + ri + 1;
      indices.push(a, d, b, b, d, c);
    }
  }

  // Cap both ends cleanly
  const startCenter = positions.length / 3;
  const pStart = posCurve.getPointAt(0);
  positions.push(pStart.x, pStart.y, 0);
  uvs.push(0.5, 0.5);
  for (let ri = 0; ri < ringSegs; ri++) {
    indices.push(startCenter, ri, ri + 1);
  }

  const endCenter = positions.length / 3;
  const lastRow = sampleCount * stride;
  const pEnd = posCurve.getPointAt(1);
  positions.push(pEnd.x, pEnd.y, 0);
  uvs.push(0.5, 0.5);
  for (let ri = 0; ri < ringSegs; ri++) {
    indices.push(endCenter, lastRow + ri + 1, lastRow + ri);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Generates an oblong slot hole polygon for `createTrussPlateWithCutouts`.
 */
function makeSlotHole(cx: number, cy: number, halfLen: number, halfW: number): Array<[number, number]> {
  const r = halfW;
  const dx = Math.max(0.001, halfLen - r);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= 4; i++) {
    const a = -Math.PI * 0.5 + (i / 4) * Math.PI;
    pts.push([cx + dx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  for (let i = 0; i <= 4; i++) {
    const a = Math.PI * 0.5 + (i / 4) * Math.PI;
    pts.push([cx - dx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

export function buildAWWCargoMoped(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const frontAxle: Vec3Tuple = [0.66, 0.28, 0];
  const rearAxle: Vec3Tuple = [-0.62, 0.28, 0];
  const headTop: Vec3Tuple = [0.42, 0.96, 0];
  const headPivot: Vec3Tuple = [0.49, 0.72, 0];
  const headAxis: Vec3Tuple = [-0.07, 0.24, 0];

  // 1. Charcoal Monocoque Lower Chassis, Cargo Floor & Center Stand
  const frameG = new THREE.Group();
  frameG.add(createTubeBetween(headTop, headPivot, 0.028, m.frameBlack, 16));

  // Contoured beveled charcoal front steering cowl (clears front mudguard & ±25° steering lock)
  const cowlShape = new THREE.Shape();
  cowlShape.moveTo(0.295, 0.308);
  cowlShape.lineTo(0.326, 0.308);
  cowlShape.lineTo(0.326, 0.56);
  cowlShape.quadraticCurveTo(0.338, 0.618, 0.395, 0.655);
  cowlShape.lineTo(0.495, 0.718);
  cowlShape.quadraticCurveTo(0.528, 0.805, 0.462, 0.932);
  cowlShape.lineTo(0.378, 0.932);
  cowlShape.lineTo(0.312, 0.835);
  cowlShape.closePath();
  const cowlGeo = new THREE.ExtrudeGeometry(cowlShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 4,
    curveSegments: 18,
  });
  cowlGeo.translate(0, 0, -0.08);
  const frontCowl = new THREE.Mesh(cowlGeo, m.matteBlack);
  frontCowl.castShadow = true;
  frontCowl.receiveShadow = true;
  frameG.add(frontCowl);

  // Lower step-through structural pan using chamfered enclosure (front trimmed to x = 0.320)
  const lowerPan = createChamferedEnclosure(0.59, 0.062, 0.258, 0.018, m.matteBlack, {
    bevel: 0.01,
    seamMat: m.anodizedGunmetal,
  });
  lowerPan.position.set(0.025, 0.268, 0);
  frameG.add(lowerPan);

  // Textured light-gray cargo floorboard inside open bay with perimeter bezel
  const cargoFloor = createChamferedEnclosure(0.46, 0.018, 0.236, 0.012, m.cargoFloorMat, {
    bevel: 0.004,
  });
  cargoFloor.position.set(0.04, 0.305, 0);
  frameG.add(cargoFloor);

  // Charcoal rear structural skirt with true concave rear wheel-well arch (>= 30mm clear of wheel & fender)
  const rearSkirtShape = new THREE.Shape();
  rearSkirtShape.moveTo(-0.18, 0.258);
  rearSkirtShape.lineTo(-0.292, 0.258);
  rearSkirtShape.lineTo(-0.298, 0.44);
  rearSkirtShape.lineTo(-0.37, 0.58);
  rearSkirtShape.lineTo(-0.54, 0.665);
  rearSkirtShape.lineTo(-0.29, 0.725);
  rearSkirtShape.lineTo(-0.18, 0.48);
  rearSkirtShape.closePath();
  const rearSkirtGeo = new THREE.ExtrudeGeometry(rearSkirtShape, {
    depth: 0.212,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 14,
  });
  rearSkirtGeo.translate(0, 0, -0.106);
  const rearSkirt = new THREE.Mesh(rearSkirtGeo, m.matteBlack);
  rearSkirt.castShadow = true;
  rearSkirt.receiveShadow = true;
  frameG.add(rearSkirt);

  // Anodized Scrambler-style tubular exo-cage rails, lower bash skid & billet footpegs
  const frameBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  const lowerBash = createChamferedEnclosure(0.46, 0.014, 0.22, 0.008, m.cncBillet, { bevel: 0.003 });
  lowerBash.position.set(0.04, 0.232, 0);
  frameG.add(lowerBash);

  [-1, 1].forEach((side) => {
    // Exposed tubular Scrambler exo-frame bumper rail hugging lower cargo deck & rising up front cowl
    frameG.add(
      createTubeBetween([-0.23, 0.292, side * 0.134], [0.295, 0.292, side * 0.134], 0.012, m.frameBlack, 10)
    );
    frameG.add(
      createTubeBetween([0.295, 0.292, side * 0.134], [0.34, 0.62, side * 0.106], 0.012, m.frameBlack, 10)
    );
    frameG.add(
      createTubeBetween([0.34, 0.62, side * 0.106], [0.43, 0.89, side * 0.102], 0.012, m.frameBlack, 10)
    );
    // Diagonal rear structural exo-brace & laser-cut truss badge along charcoal rear skirt
    frameG.add(
      createTubeBetween([-0.22, 0.292, side * 0.13], [-0.46, 0.64, side * 0.114], 0.011, m.frameBlack, 10)
    );
    const skirtTruss = createTrussPlateWithCutouts(
      [
        [-0.075, -0.045],
        [0.075, -0.032],
        [0.06, 0.048],
        [-0.062, 0.038],
      ],
      [
        [
          [-0.036, -0.016],
          [0.032, -0.012],
          [0.024, 0.016],
          [-0.028, 0.014],
        ],
      ],
      0.008,
      m.anodizedGunmetal
    );
    skirtTruss.position.set(-0.275, 0.48, side * 0.116);
    frameG.add(skirtTruss);

    [0.02, -0.22].forEach((px) => {
      const clevis = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.028, 0.026), m.cncBillet);
      clevis.position.set(px, 0.285, side * 0.132);
      frameG.add(clevis);

      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.078, 12), m.knurledGrip);
      peg.rotation.x = Math.PI / 2;
      peg.position.set(px, 0.285, side * 0.172);
      peg.castShadow = true;
      frameG.add(peg);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.008, 10), m.cncBillet);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(px, 0.285, side * 0.212);
      frameG.add(cap);
    });

    [-0.12, 0.04, 0.2].forEach((bx) => {
      frameBolts.push({ pos: [bx, 0.292, side * 0.146], dir: [0, 0, side] });
    });
    // Rear skirt hex rivets
    frameBolts.push(
      { pos: [-0.26, 0.45, side * 0.122], dir: [0, 0, side] },
      { pos: [-0.33, 0.56, side * 0.122], dir: [0, 0, side] },
      { pos: [-0.25, 0.34, side * 0.122], dir: [0, 0, side] }
    );
  });
  frameG.add(createHardwareFasteners(frameBolts, 0.0042, 0.0035, m.cncBillet));

  // Armored orange HV phase harness routed along right chassis skirt & swingarm to rear hub motor
  frameG.add(
    createCableHarness(
      [
        [-0.2, 0.31, 0.118],
        [-0.36, 0.3, 0.124],
        [-0.51, 0.295, 0.122],
        [rearAxle[0] + 0.08, rearAxle[1] + 0.018, 0.114],
      ],
      0.0046,
      m.orangeAccent,
      [
        [-0.36, 0.3, 0.124],
        [-0.51, 0.295, 0.122],
      ],
      m.cncBillet
    )
  );

  // Heavy-duty dual-leg center stand resting cleanly on ground plane y = 0.005
  [-0.1, 0.1].forEach((z) => {
    frameG.add(createTubeBetween([-0.24, 0.26, z], [-0.36, 0.012, z], 0.012, m.frameBlack));
  });
  frameG.add(createTubeBetween([-0.36, 0.012, -0.1], [-0.36, 0.012, 0.1], 0.012, m.frameBlack));

  registerLabelAnchor(ctx, {
    id: 'm05_frame_cowl',
    partId: 'm05_frame',
    label: 'Front Steering Cowl',
    detail: 'Swept charcoal structural steering column fairing.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.49, 0.8, 0.09],
    leaderDir: [0.7, 0.4, 0.6],
  });
  registerLabelAnchor(ctx, {
    id: 'm05_frame_floor',
    partId: 'm05_frame',
    label: 'Step-Through Cargo Floor & Stand',
    detail: 'Modular tie-down floorboard with dual-leg parking center stand.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.04, 0.28, 0.13],
    leaderDir: [0.2, -0.8, 0.6],
  });
  registerLabelAnchor(ctx, {
    id: 'm05_frame_skirt',
    partId: 'm05_frame',
    label: 'Rear Electronics Skirt',
    detail: 'Charcoal structural tail enclosure housing under-seat controller.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [-0.32, 0.52, 0.11],
    leaderDir: [-0.5, 0.2, 0.8],
  });

  ctx.registerPart(
    'm05_frame',
    'Monocoque Chassis & Cargo Floor',
    'Chassis',
    'Sculpted charcoal structural underbody with textured modular tie-down cargo floorboard, dual-leg center stand, billet footpeg clevises, and stainless fasteners.',
    frameG,
    [0, 0.08, 0],
    {
      m05_body_shell: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m05_cargo_doors: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m05_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m05_seat: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m05_fork: { maxSocketOverlap: 0.04, alignmentTolerance: 0.06, slideAxis: [0.35, -0.94, 0] },
      m05_swingarm: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m05_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
      m05_cargo_rack: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
    }
  );

  // 1b. Dual-Cell 48V 24Ah Removable Under-Floor Cargo Battery (chamfered enclosures + cooling louvers)
  const batG = new THREE.Group();
  const baseRail = createChamferedEnclosure(0.365, 0.018, 0.172, 0.008, m.frameBlack, {
    bevel: 0.003,
  });
  baseRail.position.set(0.045, 0.317, 0);
  batG.add(baseRail);

  [-1, 1].forEach((side) => {
    const guideFlange = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.014, 0.006), m.cncBillet);
    guideFlange.position.set(0.045, 0.322, side * 0.086);
    batG.add(guideFlange);
  });

  [-0.045, 0.135].forEach((cx) => {
    const cellPack = createChamferedEnclosure(0.144, 0.104, 0.156, 0.018, m.anodizedGunmetal, {
      louvers: 4,
      seamMat: m.matteBlack,
      boltMat: m.cncBillet,
      bevel: 0.008,
    });
    cellPack.position.set(cx, 0.376, 0);
    batG.add(cellPack);

    const topCap = createChamferedEnclosure(0.122, 0.012, 0.142, 0.008, m.matteBlack, {
      bevel: 0.003,
    });
    topCap.position.set(cx, 0.432, 0);
    batG.add(topCap);
  });

  // Inter-module high-current busbar bridge & routed orange HV harness
  const busBridge = createChamferedEnclosure(0.044, 0.082, 0.132, 0.008, m.frameBlack, {
    bevel: 0.003,
  });
  busBridge.position.set(0.045, 0.376, 0);
  batG.add(busBridge);

  const busAccent = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.14), m.orangeAccent);
  busAccent.position.set(0.045, 0.402, 0);
  batG.add(busAccent);

  batG.add(
    createCableHarness(
      [
        [-0.115, 0.37, 0.02],
        [-0.155, 0.36, 0.025],
        [-0.2, 0.34, 0.02],
      ],
      0.0055,
      m.orangeAccent,
      [[-0.155, 0.36, 0.025]],
      m.cncBillet
    )
  );

  // Anodized billet carry handle spanning across both modules
  [-0.025, 0.115].forEach((hx) => {
    batG.add(createTubeBetween([hx, 0.432, 0], [hx, 0.468, 0], 0.008, m.cncBillet, 10));
  });
  batG.add(createTubeBetween([-0.032, 0.468, 0], [0.122, 0.468, 0], 0.0095, m.knurledGrip, 12));

  // Weather-sealed charge port & frosted LED SOC telemetry gauge
  const chargeCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.008, 14), m.orangeAccent);
  chargeCollar.rotation.x = Math.PI / 2;
  chargeCollar.position.set(0.175, 0.398, 0.08);
  batG.add(chargeCollar);

  const chargeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.01, 12), m.matteBlack);
  chargeCap.rotation.x = Math.PI / 2;
  chargeCap.position.set(0.175, 0.398, 0.081);
  batG.add(chargeCap);

  const socBezel = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.014, 0.032), m.frameBlack);
  socBezel.position.set(0.135, 0.44, 0.042);
  batG.add(socBezel);

  const socGauge = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.005, 0.02), m.rgbLightStrip);
  socGauge.position.set(0.135, 0.444, 0.042);
  batG.add(socGauge);

  const socLens = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.003, 0.022), m.ledDiffuser);
  socLens.position.set(0.135, 0.447, 0.042);
  batG.add(socLens);

  registerLabelAnchor(ctx, {
    id: 'm05_bat_dual',
    partId: 'm05_battery',
    label: 'Dual 48V 24Ah Cargo Modules',
    detail: 'Removable dual-cell slide pack with carry handle & SOC LED gauge.',
    category: 'Powertrain',
    targetObject: batG,
    localOffset: [0.08, 0.42, 0.082],
    leaderDir: [0.2, 0.3, 0.9],
  });

  ctx.registerPart(
    'm05_battery',
    'Dual-Cell 48V 24Ah Under-Floor Cargo Battery',
    'Powertrain',
    'Removable dual-module 48V 24Ah (1152Wh) anodized gunmetal cargo battery pack with cooling louvers, billet slide rail, HV harness, and frosted LED SOC gauge.',
    batG,
    [0, 0.0, 0.46],
    {
      m05_frame: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    },
    {
      priceUsd: 695,
      subcomponents: [
        {
          id: 'm05_battery_cells',
          name: 'Dual 48V 12Ah Modules (1152Wh Total)',
          role: 'Provides extended 24Ah modular delivery range across two balanced lithium sub-packs.',
          priceUsd: 525,
        },
        {
          id: 'm05_battery_cradle',
          name: 'Latching Cargo Slide Rail & Handle',
          role: 'Locks the dual-cell pack onto the floorboard with an anodized fold-clear carry handle.',
          priceUsd: 95,
        },
        {
          id: 'm05_battery_bms',
          name: 'Smart Dual-Pack BMS, Charge Port & SOC Gauge',
          role: 'Balances parallel pack discharge with a weather-sealed charge port and LED state gauge.',
          priceUsd: 75,
        },
      ],
    }
  );
  registerCompartmentSubgroup(ctx, {
    id: 'm05_battery_slide',
    partId: 'm05_battery',
    label: 'Battery Pack',
    group: batG,
    pivotLocal: [0, 0, 0],
    slideVec: [0, 0, 0.24],
    motionType: 'slide',
  });

  // 2. Smooth Organic Satin-White Monocoque Arch & Coral Top Organizer Tray
  const bodyG = new THREE.Group();
  const organicArch = createOrganicArchSweep(
    [
      { p: [0.282, 0.296], halfThick: 0.039, halfWidth: 0.112 },
      { p: [0.285, 0.56], halfThick: 0.041, halfWidth: 0.12 },
      { p: [0.282, 0.785], halfThick: 0.042, halfWidth: 0.124 },
      { p: [0.2, 0.858], halfThick: 0.042, halfWidth: 0.124 },
      { p: [0.06, 0.852], halfThick: 0.042, halfWidth: 0.122 },
      { p: [-0.07, 0.815], halfThick: 0.042, halfWidth: 0.118 },
      { p: [-0.19, 0.675], halfThick: 0.04, halfWidth: 0.112 },
    ],
    m.satinFairingWhite,
    20
  );
  bodyG.add(organicArch);

  // Continuous inner perimeter anodized seal molding tucked cleanly inside cargo bay lip (flush behind doors)
  bodyG.add(
    createCurvedTube(
      [
        [0.254, 0.298, 0],
        [0.256, 0.7, 0],
        [0.19, 0.8, 0],
        [0.035, 0.794, 0],
        [-0.085, 0.748, 0],
        [-0.17, 0.635, 0],
      ],
      0.011,
      m.anodizedGunmetal,
      24,
      8
    )
  );
  [-1, 1].forEach((side) => {
    bodyG.add(
      createCurvedTube(
        [
          [0.252, 0.32, side * 0.108],
          [0.252, 0.68, side * 0.112],
          [0.178, 0.775, side * 0.112],
          [0.03, 0.772, side * 0.11],
          [-0.075, 0.728, side * 0.106],
          [-0.16, 0.63, side * 0.102],
        ],
        0.006,
        m.matteBlack,
        24,
        8
      )
    );
  });

  // Recessed Coral-Red Top Organizer Tray with deeper saturated coral tone for Bright Studio lighting
  const coralTrayMat = m.coralTray.clone();
  if ('color' in coralTrayMat) {
    (coralTrayMat as THREE.MeshStandardMaterial).color.setHex(0xe04f46);
  }
  if ('roughness' in coralTrayMat) {
    (coralTrayMat as THREE.MeshStandardMaterial).roughness = 0.56;
  }

  const trayG = new THREE.Group();
  trayG.position.set(0.125, 0.896, 0);
  trayG.rotation.z = -0.04;
  bodyG.add(trayG);

  const trayOuter = new THREE.Shape();
  trayOuter.moveTo(-0.095, -0.072);
  trayOuter.lineTo(0.095, -0.072);
  trayOuter.quadraticCurveTo(0.112, -0.072, 0.112, -0.055);
  trayOuter.lineTo(0.112, 0.055);
  trayOuter.quadraticCurveTo(0.112, 0.072, 0.095, 0.072);
  trayOuter.lineTo(-0.095, 0.072);
  trayOuter.quadraticCurveTo(-0.112, 0.072, -0.112, 0.055);
  trayOuter.lineTo(-0.112, -0.055);
  trayOuter.quadraticCurveTo(-0.112, -0.072, -0.095, -0.072);

  const trayInner = new THREE.Path();
  trayInner.moveTo(-0.084, -0.056);
  trayInner.lineTo(0.084, -0.056);
  trayInner.lineTo(0.084, 0.056);
  trayInner.lineTo(-0.084, 0.056);
  trayInner.closePath();
  trayOuter.holes.push(trayInner);

  const trayRimGeo = new THREE.ExtrudeGeometry(trayOuter, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 10,
  });
  trayRimGeo.rotateX(Math.PI / 2);
  trayRimGeo.translate(0, 0.016, 0);
  const trayRim = new THREE.Mesh(trayRimGeo, coralTrayMat);
  trayRim.castShadow = true;
  trayG.add(trayRim);

  const trayFloor = new THREE.Mesh(new THREE.BoxGeometry(0.188, 0.008, 0.13), coralTrayMat);
  trayFloor.position.set(0, -0.008, 0);
  trayG.add(trayFloor);

  // Coral organizer internal divider ribs
  [-0.028, 0.032].forEach((dx) => {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.024, 0.112), coralTrayMat);
    rib.position.set(dx, 0.004, 0);
    trayG.add(rib);
  });

  // Top hinged hatch lid with CNC billet rear knuckles (opens cleanly 0..75 deg via Compartments control!)
  const hatchPivot = new THREE.Group();
  hatchPivot.position.set(0.106, 0.018, 0);
  trayG.add(hatchPivot);

  const hatchLid = createChamferedEnclosure(0.228, 0.014, 0.168, 0.026, m.satinFairingWhite, {
    bevel: 0.005,
  });
  hatchLid.position.set(-0.108, 0.006, 0);
  hatchPivot.add(hatchLid);

  const hatchLiner = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.004, 0.115), m.anodizedGunmetal);
  hatchLiner.position.set(-0.108, -0.001, 0);
  hatchPivot.add(hatchLiner);

  [-0.048, 0.048].forEach((hz) => {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.028, 10), m.cncBillet);
    hinge.rotation.x = Math.PI / 2;
    hinge.position.set(0.106, 0.018, hz);
    trayG.add(hinge);
  });

  const lidLatch = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.012, 0.036), m.cncBillet);
  lidLatch.position.set(-0.214, 0.004, 0);
  hatchPivot.add(lidLatch);

  registerCompartmentSubgroup(ctx, {
    id: 'm05_top_hatch',
    partId: 'm05_body_shell',
    label: 'Top Organizer Hatch',
    group: hatchPivot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 72,
    motionType: 'hinge',
  });

  registerLabelAnchor(ctx, {
    id: 'm05_body_arch',
    partId: 'm05_body_shell',
    label: 'Satin-White Monocoque Arch',
    detail: 'Organic lofted composite upper cargo arch with perimeter gasket.',
    category: 'Bodywork',
    targetObject: bodyG,
    localOffset: [0.28, 0.72, 0.12],
    leaderDir: [0.5, 0.6, 0.6],
  });
  registerLabelAnchor(ctx, {
    id: 'm05_body_tray',
    partId: 'm05_body_shell',
    label: 'Coral Top Organizer & Hatch',
    detail: 'Compartmentalized coral top tray under a 72° hinged lid.',
    category: 'Bodywork',
    targetObject: hatchPivot,
    localOffset: [-0.108, 0.014, 0],
    leaderDir: [0.2, 1, 0],
  });

  ctx.registerPart(
    'm05_body_shell',
    'Satin-White Monocoque & Coral Organizer',
    'Bodywork',
    'Smooth organic lofted satin-white composite upper arch with recessed coral-red compartmentalized top organizer tray and hinged hatch lid.',
    bodyG,
    [0.06, 0.4, 0]
  );

  // 3. Gull-Wing Modular Side Cargo Doors with Gasket Trim & Recessed Handles (ZERO BRAND BADGES)
  const doorsG = new THREE.Group();
  const doorShape = new THREE.Shape();
  doorShape.moveTo(-0.165, 0.322);
  doorShape.lineTo(0.245, 0.322);
  doorShape.quadraticCurveTo(0.275, 0.322, 0.275, 0.355);
  doorShape.lineTo(0.272, 0.695);
  doorShape.quadraticCurveTo(0.18, 0.805, 0.02, 0.785);
  doorShape.quadraticCurveTo(-0.088, 0.72, -0.172, 0.47);
  doorShape.closePath();

  const doorBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [-1, 1].forEach((side) => {
    const doorPivot = new THREE.Group();
    doorsG.add(doorPivot);
    const dGeo = new THREE.ExtrudeGeometry(doorShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 3,
      curveSegments: 16,
    });
    dGeo.translate(0, 0, -0.007);
    const dMesh = new THREE.Mesh(dGeo, m.satinFairingWhite);
    dMesh.position.z = side * 0.127;
    dMesh.castShadow = true;
    dMesh.receiveShadow = true;
    dMesh.updateMatrixWorld(true);
    doorPivot.add(dMesh);

    const zOuter = side * 0.146;

    // Perimeter dark rubber weather-seal gasket tracing door edge cleanly
    doorPivot.add(
      createCurvedTube(
        [
          [-0.162, 0.328, side * 0.127],
          [0.258, 0.328, side * 0.127],
          [0.264, 0.682, side * 0.127],
          [0.14, 0.768, side * 0.127],
          [0.015, 0.754, side * 0.127],
          [-0.16, 0.47, side * 0.127],
          [-0.162, 0.328, side * 0.127],
        ],
        0.0045,
        m.matteBlack,
        32,
        6
      )
    );

    // Sculpted recessed cargo handle pull pocket anchored solidly through door panel + billet latch trigger
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.024, 0.036), m.anodizedGunmetal);
    pocket.position.set(0.205, 0.655, side * 0.13);
    doorPivot.add(pocket);

    const pull = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.011, 0.012), m.cncBillet);
    pull.position.set(0.205, 0.655, side * 0.147);
    doorPivot.add(pull);

    // Industrial Scrambler-utility reinforcement ribs, coral stripe & billet tie-down bar across door
    const utilityStripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.016, 0.006), coralTrayMat);
    utilityStripe.position.set(0.045, 0.405, side * 0.146);
    doorPivot.add(utilityStripe);

    [0.46, 0.51, 0.56].forEach((ly) => {
      const louver = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.01, 0.008), m.anodizedGunmetal);
      louver.position.set(0.045, ly, side * 0.146);
      doorPivot.add(louver);
    });

    // Billet external cargo bungee/MOLLE tie-down grab bar spanning lower door face
    doorPivot.add(createTubeBetween([-0.08, 0.365, side * 0.156], [0.19, 0.365, side * 0.156], 0.006, m.cncBillet, 8));
    [-0.08, 0.19].forEach((tx) => {
      doorPivot.add(createTubeBetween([tx, 0.365, side * 0.142], [tx, 0.365, side * 0.156], 0.0055, m.anodizedGunmetal, 8));
    });

    // Billet front gull-wing hinge knuckles anchoring door edge squarely into the white arch
    [0.42, 0.64].forEach((hy) => {
      const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.028, 10), m.cncBillet);
      knuckle.position.set(0.274, hy, side * 0.126);
      doorPivot.add(knuckle);
      doorBolts.push({ pos: [0.256, hy, zOuter], dir: [0, 0, side] });
    });

    // Articulated gull-wing cargo door hinge (swings open cleanly around forward vertical axis!)
    registerCompartmentSubgroup(ctx, {
      id: side > 0 ? 'm05_door_right' : 'm05_door_left',
      partId: 'm05_cargo_doors',
      label: side > 0 ? 'Right Cargo Door' : 'Left Cargo Door',
      group: doorPivot,
      pivotLocal: [0.274, 0.52, side * 0.127],
      axisLocal: [0, side > 0 ? 1 : -1, 0],
      maxAngleDeg: 80,
      motionType: 'hinge',
    });
    if (side > 0) {
      registerLabelAnchor(ctx, {
        id: 'm05_doors_gullwing',
        partId: 'm05_cargo_doors',
        label: 'Hinged Gull-Wing Cargo Door',
        detail: 'Weather-sealed twin side doors opening 80° with recessed pulls.',
        category: 'Bodywork',
        targetObject: doorPivot,
        localOffset: [0.1, 0.58, 0.15],
        leaderDir: [0.2, 0.3, 1],
      });
    }
  });
  doorsG.add(createHardwareFasteners(doorBolts, 0.0038, 0.003, m.cncBillet));

  ctx.registerPart(
    'm05_cargo_doors',
    'Modular Hinged Side Cargo Doors',
    'Bodywork',
    'Contoured twin hinged side cargo doors with rubber weather gaskets, CNC billet hinge knuckles, and recessed handle pulls (zero branding).',
    doorsG,
    [0.0, 0.02, 0.42]
  );

  // 4. Stepped Pearl-Gray Bench Seat & Rear Grab Bar
  if (ctx.twoSeaterMode) {
    buildExtendedTwoSeater(ctx, {
      id: 'm05_seat',
      ox: -0.32,
      oy: 0.72,
      riderLen: 0.28,
      passLen: 0.44,
      stepY: 0.055,
      backHeight: 0.28,
      backLean: -0.17,
      frontLift: 0.04,
      pipingMat: m.coralTray,
      cowlMat: m.satinFairingWhite,
      supportMounts: [
        [
          [-0.74, 0.68, -0.095],
          [-0.74, 0.765, -0.092],
        ],
        [
          [-0.74, 0.68, 0.095],
          [-0.74, 0.765, 0.092],
        ],
        [
          [-0.54, 0.68, -0.095],
          [-0.7, 0.765, -0.092],
        ],
        [
          [-0.54, 0.68, 0.095],
          [-0.7, 0.765, 0.092],
        ],
      ],
      // Seated squarely flush against rear charcoal skirt side face (z=0.122) ahead of concave wheel-well
      pegPos: [-0.295, 0.42, 0.122],
      mechanicalFits: {
        m05_frame: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      },
    });
  } else {
    // Fixed ergonomic level two-up scooter saddle flush onto chassis (fixes steep tilted plank!)
    const seatG = new THREE.Group();
    const seatPivot = new THREE.Group();
    seatG.add(seatPivot);

    const sMesh = createLoftedHull(
      [
        { x: -0.57, points: roundedLoopYZ(0.742, 0, 0.032, 0.104, 0.018, 3) },
        { x: -0.45, points: roundedLoopYZ(0.748, 0, 0.038, 0.114, 0.022, 3) },
        { x: -0.32, points: roundedLoopYZ(0.744, 0, 0.036, 0.114, 0.022, 3) },
        { x: -0.21, points: roundedLoopYZ(0.734, 0, 0.034, 0.110, 0.020, 3) },
        { x: -0.09, points: roundedLoopYZ(0.730, 0, 0.028, 0.102, 0.018, 3) },
        { x: -0.015, points: roundedLoopYZ(0.728, 0, 0.020, 0.088, 0.014, 3) },
      ],
      true,
      m.lightSeatGray
    );
    seatPivot.add(sMesh);

    const seatPan = createChamferedEnclosure(0.50, 0.014, 0.196, 0.022, m.anodizedGunmetal, { bevel: 0.003 });
    seatPan.position.set(-0.31, 0.708, 0);
    seatPivot.add(seatPan);

    // Front hinge knuckles anchoring saddle cleanly to monocoque arch
    [-0.052, 0.052].forEach((hz) => {
      const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.024, 10), m.cncBillet);
      knuckle.rotation.x = Math.PI / 2;
      knuckle.position.set(-0.065, 0.716, hz);
      seatG.add(knuckle);
    });

    // Charcoal rear passenger grab rail integrated cleanly into tail contour
    seatG.add(
      createCurvedTube(
        [
          [-0.535, 0.692, -0.106],
          [-0.652, 0.708, -0.092],
          [-0.665, 0.71, 0],
          [-0.652, 0.708, 0.092],
          [-0.535, 0.692, 0.106],
        ],
        0.014,
        m.anodizedGunmetal,
        22,
        10
      )
    );

    registerCompartmentSubgroup(ctx, {
      id: 'm05_seat_hatch',
      partId: 'm05_seat',
      label: 'Under-Seat Bay',
      group: seatPivot,
      pivotLocal: [-0.065, 0.716, 0],
      axisLocal: [0, 0, -1],
      maxAngleDeg: 58,
      motionType: 'hinge',
    });

    registerLabelAnchor(ctx, {
      id: 'm05_seat_bay',
      partId: 'm05_seat',
      label: 'Hinged Two-Up Saddle & Bay',
      detail: 'Level two-up vinyl saddle lifting 58° to reveal under-seat storage.',
      category: 'Bodywork',
      targetObject: seatPivot,
      localOffset: [-0.34, 0.78, 0],
      leaderDir: [-0.3, 1, 0],
    });
    ctx.registerPart(
      'm05_seat',
      'Contoured Hinged Two-Up Saddle',
      'Bodywork',
      'Ergonomic stepped horizontal two-up saddle in matte light-gray vinyl on a hinged base pan revealing under-seat storage.',
      seatG,
      [-0.18, 0.38, 0]
    );
  }

  // 5. Rear Swingarm & Dual Rear Shocks
  const swingG = new THREE.Group();
  [-0.114, 0.114].forEach((z) => {
    swingG.add(createTubeBetween([-0.26, 0.29, z * 0.9], [rearAxle[0], rearAxle[1], z], 0.022, m.frameBlack));
    const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.024, 16), m.anodizedGunmetal);
    hubCap.rotation.x = Math.PI / 2;
    hubCap.position.set(rearAxle[0], rearAxle[1], z);
    swingG.add(hubCap);
  });
  // Rear hydraulic caliper aligned at z = -0.074, r = 0.095 on discR = 0.105 with CNC mount bracket
  const rCalPos: Vec3Tuple = [rearAxle[0] + 0.0585, rearAxle[1] + 0.0749, -0.074];
  const rCal = createHydraulicCaliper(m.anodizedGunmetal, m.cncBillet);
  rCal.position.set(rCalPos[0], rCalPos[1], rCalPos[2]);
  swingG.add(rCal);
  swingG.add(
    createTubeBetween(
      [rCalPos[0], rearAxle[1] + 0.002, -0.108],
      [rCalPos[0], rCalPos[1] - 0.006, -0.088],
      0.011,
      m.cncBillet,
      10
    )
  );

  // Rear hydraulic brake hose routed cleanly along chassis & swingarm
  swingG.add(
    createCableHarness(
      [
        [-0.22, 0.29, -0.108],
        [-0.38, 0.285, -0.126],
        [-0.52, 0.315, -0.112],
        [rCalPos[0], rCalPos[1] + 0.022, -0.074],
      ],
      0.0038,
      m.matteBlack,
      [[-0.38, 0.285, -0.126]],
      m.cncBillet
    )
  );

  ctx.registerPart(
    'm05_swingarm',
    'Chunky Cast Rear Swingarm',
    'Chassis',
    'Heavy-duty cast rear swingarm with enclosed gunmetal axle caps, routed hydraulic brake hose, and disc caliper.',
    swingG,
    [-0.28, -0.1, 0],
    {
      m05_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m05_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  const shockG = new THREE.Group();
  [-0.118, 0.118].forEach((z) => {
    shockG.add(createCoilShock([-0.44, 0.635, z], [-0.57, 0.31, z], m.candyRed, m, true));
    const upperClevis = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.028, 0.032), m.cncBillet);
    upperClevis.position.set(-0.44, 0.635, z > 0 ? 0.11 : -0.11);
    shockG.add(upperClevis);
    const lowerClevis = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.028, 0.032), m.cncBillet);
    lowerClevis.position.set(-0.57, 0.302, z);
    shockG.add(lowerClevis);
  });
  ctx.registerPart(
    'm05_shocks',
    'Dual Piggyback Heavy-Load Shocks',
    'Suspension',
    'Twin Scrambler-grade red-reservoir piggyback rear coil-over shocks with billet clevises tuned for cargo hauling.',
    shockG,
    [-0.26, 0.14, 0.2]
  );

  // 6. Scrambler-Grade Brushed-Silver Suspension Fork (widened z = ±0.104 stance, CNC crown, hydraulic caliper & hose)
  const forkG = new THREE.Group();
  const forkCrownCenter: Vec3Tuple = [0.514, 0.638, 0];
  const forkAngle = Math.atan2(frontAxle[0] - forkCrownCenter[0], forkCrownCenter[1] - frontAxle[1]);
  // Steerer column coaxial with headtube from stem down to lower billet fork crown
  forkG.add(createTubeBetween([0.414, 0.98, 0], forkCrownCenter, 0.015, m.steel, 12));
  [-0.104, 0.104].forEach((z) => {
    const midX = forkCrownCenter[0] + (frontAxle[0] - forkCrownCenter[0]) * 0.45;
    const midY = forkCrownCenter[1] + (frontAxle[1] - forkCrownCenter[1]) * 0.45;
    // Brushed CNC silver upper stanchion + matte-black heavy-duty lower slider
    forkG.add(createTubeBetween([forkCrownCenter[0], forkCrownCenter[1], z], [midX, midY, z], 0.02, m.cncBillet, 16));
    forkG.add(createTubeBetween([midX, midY, z], [frontAxle[0], frontAxle[1], z], 0.024, m.matteBlack, 14));
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0265, 0.0265, 0.024, 14), m.matteBlack);
    collar.position.set(midX, midY, z);
    collar.rotation.z = forkAngle;
    forkG.add(collar);
  });
  const crown = createChamferedEnclosure(0.072, 0.028, 0.248, 0.012, m.cncBillet, {
    bevel: 0.004,
  });
  crown.position.set(forkCrownCenter[0], forkCrownCenter[1], 0);
  crown.rotation.z = forkAngle;
  forkG.add(crown);

  // Front hydraulic caliper aligned at z = -0.074, r = 0.095 on discR = 0.105 with CNC mount bracket
  const fCalPos: Vec3Tuple = [frontAxle[0] - 0.0672, frontAxle[1] + 0.0672, -0.074];
  const fCal = createHydraulicCaliper(m.anodizedGunmetal, m.cncBillet);
  fCal.position.set(fCalPos[0], fCalPos[1], fCalPos[2]);
  forkG.add(fCal);
  forkG.add(
    createTubeBetween(
      [frontAxle[0] - 0.0274, frontAxle[1] + 0.0672, -0.104],
      [fCalPos[0] + 0.012, fCalPos[1], -0.088],
      0.011,
      m.cncBillet,
      10
    )
  );

  // Front hydraulic brake hose exiting cleanly beneath lower fork crown along left fork leg
  forkG.add(
    createCableHarness(
      [
        [forkCrownCenter[0], forkCrownCenter[1] - 0.006, -0.098],
        [0.562, 0.52, -0.126],
        [0.612, 0.398, -0.126],
        [fCalPos[0], fCalPos[1] + 0.022, -0.074],
      ],
      0.0038,
      m.matteBlack,
      [
        [0.562, 0.52, -0.126],
        [0.612, 0.398, -0.126],
      ],
      m.cncBillet
    )
  );

  forkG.add(
    createHardwareFasteners(
      [
        { pos: [forkCrownCenter[0], forkCrownCenter[1] + 0.015, -0.104], dir: [0, 1, 0] },
        { pos: [forkCrownCenter[0], forkCrownCenter[1] + 0.015, 0.104], dir: [0, 1, 0] },
      ],
      0.0045,
      0.004,
      m.steel
    )
  );

  const forkSteer = wrapPartSteerPivot(ctx, forkG, [0, 0, 0], headPivot, headAxis);
  registerLabelAnchor(ctx, {
    id: 'm05_fork_legs',
    partId: 'm05_fork',
    label: 'Telescopic Scooter Fork & Caliper',
    detail: 'Widened 248mm crown cargo fork with CNC caliper mount.',
    category: 'Suspension',
    targetObject: forkSteer,
    localOffset: [0.58, 0.48, 0.104],
    leaderDir: [0.7, 0.4, 0.6],
  });
  ctx.registerPart(
    'm05_fork',
    'Reinforced Front Scooter Fork',
    'Suspension',
    'Stiffened front telescopic scooter fork with CNC billet crown, dust seal collars, routed hydraulic hose, and caliper.',
    forkG,
    [0.38, 0.14, 0],
    {
      m05_front_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m05_bars: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m05_lights: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
    }
  );

  // 7. Front & Rear Scrambler-Style Split-Spoke Fat Knobby Utility Wheels
  const fwG = new THREE.Group();
  fwG.position.set(frontAxle[0], frontAxle[1], 0);
  const fwSpin = createFatWheel(
    {
      outerR: 0.28,
      tubeR: 0.064,
      rimColorMat: m.rimBlack,
      spokeStyle: 'split5_silver',
      treadStyle: 'knobby',
      hasMotor: false,
      discSide: -1,
      discR: 0.105,
      partId: 'm05_front_wheel',
      labelCategory: 'Wheels',
      ctx,
    },
    m
  );
  fwG.add(fwSpin);
  ctx.setFrontWheelSpin(fwSpin);
  wrapPartSteerPivot(ctx, fwG, frontAxle, headPivot, headAxis);
  ctx.registerPart(
    'm05_front_wheel',
    'Front Split-Spoke Fat Utility Wheel',
    'Wheels',
    'Heavy-load 5-spoke split cast alloy utility wheel with silver rim stripe and chunky all-terrain knobby fat tire.',
    fwG,
    [0.52, 0.0, 0]
  );

  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createFatWheel(
    {
      outerR: 0.28,
      tubeR: 0.064,
      rimColorMat: m.rimBlack,
      spokeStyle: 'split5_silver',
      treadStyle: 'knobby',
      hasMotor: true,
      discSide: -1,
      discR: 0.105,
      structuralBatteryHub: true,
      partId: 'm05_rear_wheel',
      labelCategory: 'Powertrain',
      ctx,
    },
    m
  );
  rwG.add(rwSpin);
  ctx.setRearWheelSpin(rwSpin);
  ctx.registerPart(
    'm05_rear_wheel',
    'Rear Split-Spoke Hub Motor Wheel',
    'Powertrain',
    'High-torque direct-drive rear hub motor inside a reinforced 5-spoke split alloy utility wheel with knobby fat rubber.',
    rwG,
    [-0.52, 0.0, 0]
  );

  // 8. Scrambler-Adventure Braced Riser Handlebars & Compact Rally Smoked Flyscreen
  const barG = new THREE.Group();
  const stem = createChamferedEnclosure(0.058, 0.038, 0.114, 0.012, m.cncBillet, {
    bevel: 0.004,
  });
  stem.position.set(0.41, 0.98, 0);
  barG.add(stem);

  [-1, 1].forEach((side) => {
    barG.add(
      createCurvedTube(
        [
          [0.41, 0.98, side * 0.045],
          [0.35, 1.045, side * 0.175],
          [0.28, 1.07, side * 0.36],
        ],
        0.014,
        m.frameBlack,
        20,
        10
      )
    );
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.13, 14), m.knurledGrip);
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0.28, 1.07, side * 0.31);
    barG.add(grip);

    // Anodized coral/orange lock-on collars & machined bar-end caps
    [-0.06, 0.06].forEach((dz) => {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0195, 0.0195, 0.009, 14), m.orangeAccent);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0.28, 1.07, side * 0.31 + dz);
      barG.add(collar);
    });

    // Adventure wrap-around aluminum hand-guard loop protecting levers during cargo loading
    barG.add(
      createCurvedTube(
        [
          [0.28, 1.07, side * 0.375],
          [0.36, 1.068, side * 0.355],
          [0.385, 1.06, side * 0.25],
          [0.345, 1.048, side * 0.18],
        ],
        0.0055,
        m.anodizedGunmetal,
        14,
        8
      )
    );

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.01, 0.095), m.cncBillet);
    lever.position.set(0.32, 1.06, side * 0.22);
    lever.rotation.y = side * 0.25;
    barG.add(lever);

    // Master cylinder reservoir
    const res = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.02, 0.032), m.anodizedGunmetal);
    res.position.set(0.332, 1.072, side * 0.195);
    barG.add(res);
  });
  // Braced CNC utility crossbar + compact angled TFT cockpit meter
  barG.add(createTubeBetween([0.35, 1.045, -0.175], [0.35, 1.045, 0.175], 0.0095, m.cncBillet, 10));
  const dashBox = createChamferedEnclosure(0.038, 0.062, 0.098, 0.008, m.matteBlack, { bevel: 0.003 });
  dashBox.position.set(0.39, 1.065, 0);
  dashBox.rotation.z = -0.42;
  barG.add(dashBox);
  const dashFace = new THREE.Mesh(new THREE.PlaneGeometry(0.052, 0.082), m.lcdScreen);
  dashFace.position.set(0.37, 1.072, 0);
  dashFace.rotation.y = -Math.PI / 2;
  dashFace.rotation.x = 0.42;
  barG.add(dashFace);

  // Compact raked adventure rally smoked flyscreen (replaces overly tall paddle windscreen)
  const screenShape = new THREE.Shape();
  screenShape.moveTo(-0.132, 0);
  screenShape.lineTo(0.132, 0);
  screenShape.lineTo(0.105, 0.165);
  screenShape.quadraticCurveTo(0, 0.215, -0.105, 0.165);
  screenShape.closePath();
  const screenGeo = new THREE.ExtrudeGeometry(screenShape, {
    depth: 0.005,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 14,
  });
  screenGeo.translate(0, 0, -0.0025);
  screenGeo.rotateY(Math.PI / 2);
  const windscreen = new THREE.Mesh(screenGeo, m.smokedPolycarbonate);
  windscreen.rotation.z = 0.42;
  windscreen.position.set(0.475, 0.965, 0);
  barG.add(windscreen);

  // Twin CNC billet windscreen brackets + SHCS mounting bolts
  [-0.048, 0.048].forEach((z) => {
    barG.add(createTubeBetween([0.415, 0.98, z], [0.465, 0.99, z], 0.0075, m.cncBillet));
  });
  barG.add(
    createHardwareFasteners(
      [
        { pos: [0.465, 0.99, -0.048], dir: [1, 0, 0] },
        { pos: [0.465, 0.99, 0.048], dir: [1, 0, 0] },
        { pos: [0.41, 1.0, -0.036], dir: [0, 1, 0] },
        { pos: [0.41, 1.0, 0.036], dir: [0, 1, 0] },
      ],
      0.004,
      0.004,
      m.steel
    )
  );

  // Cockpit brake cables looping neatly into steering column top (clear of cowl at ±25°)
  barG.add(
    createCableHarness(
      [
        [0.33, 1.06, -0.19],
        [0.375, 1.0, -0.115],
        [0.41, 0.972, -0.038],
      ],
      0.0038,
      m.matteBlack
    )
  );
  barG.add(
    createCableHarness(
      [
        [0.33, 1.06, 0.19],
        [0.375, 1.0, 0.115],
        [0.41, 0.972, 0.038],
      ],
      0.0038,
      m.matteBlack
    )
  );

  const barSteer = wrapPartSteerPivot(ctx, barG, [0, 0, 0], headPivot, headAxis);
  registerLabelAnchor(ctx, {
    id: 'm05_bars_screen',
    partId: 'm05_bars',
    label: 'Smoked Touring Windscreen & Bars',
    detail: 'Swept commuter handlebars with tall beveled polycarbonate windscreen.',
    category: 'Cockpit',
    targetObject: barSteer,
    localOffset: [0.42, 1.18, 0],
    leaderDir: [0.6, 0.8, 0],
  });
  ctx.registerPart(
    'm05_bars',
    'Scooter Bars & Smoked Windscreen',
    'Cockpit',
    'Swept commuter handlebars with knurled grips, billet levers, master cylinders, and a beveled smoked polycarbonate windscreen on CNC brackets.',
    barG,
    [0.14, 0.44, 0]
  );

  // 9. Scrambler-Style Caged Round LED Utility Headlamp, Tail Light & Neutral License Plate
  const lightG = new THREE.Group();
  const hlExpG = new THREE.Group();
  lightG.add(hlExpG);
  registerSubgroupExplode(ctx, hlExpG, [0.42, 0.2, 0], 'macro');
  const hlBucket = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.066, 0.088, 22), m.frameBlack);
  hlBucket.rotation.z = Math.PI / 2;
  hlBucket.position.set(0.518, 0.822, 0);
  hlExpG.add(hlBucket);

  const hlBezel = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.006, 10, 22), m.cncBillet);
  hlBezel.rotation.y = Math.PI / 2;
  hlBezel.position.set(0.56, 0.822, 0);
  hlExpG.add(hlBezel);

  const hlLensMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xffffff,
    emissiveIntensity: 0.25,
    roughness: 0.08,
  });
  const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.012, 22), hlLensMat);
  hlLens.rotation.z = Math.PI / 2;
  hlLens.position.set(0.558, 0.822, 0);
  hlExpG.add(hlLens);
  ctx.addHeadlightLens(hlLens);

  // Iconic Scrambler protective horizontal headlamp grille bars
  [-0.044, -0.022, 0, 0.022, 0.044].forEach((dy) => {
    const chord = Math.sqrt(Math.max(0.001, 0.074 * 0.074 - dy * dy)) * 2;
    const gBar = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.005, chord), m.matteBlack);
    gBar.position.set(0.567, 0.822 + dy, 0);
    hlExpG.add(gBar);
  });

  const tlExpG = new THREE.Group();
  lightG.add(tlExpG);
  registerSubgroupExplode(ctx, tlExpG, [-0.42, 0.18, 0], 'macro');
  tlExpG.add(createTubeBetween([-0.897, 0.452, 0], [-0.94, 0.456, 0], 0.009, m.frameBlack));
  const tagBack = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.022, 0.14), m.matteBlack);
  tagBack.position.set(-0.945, 0.452, 0);
  tlExpG.add(tagBack);

  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.3,
    roughness: 0.18,
  });
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 0.125), tlMat);
  tl.position.set(-0.952, 0.458, 0);
  tlExpG.add(tl);
  ctx.addTaillightLens(tl);

  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.1, 0.14), m.neutralPlateDark);
  plate.position.set(-0.96, 0.398, 0);
  plate.rotation.z = -0.34;
  tlExpG.add(plate);

  attachHeadlightBeam(ctx, hlExpG, 0.538, 0.818, 0);

  registerLabelAnchor(ctx, {
    id: 'm05_lights_part',
    partId: 'm05_lights',
    tier: 'part',
    label: 'Vertical LED Lighting & Neutral Plate',
    category: 'Lighting',
    targetObject: hlExpG,
    localOffset: [0.53, 0.818, 0],
    leaderDir: [0.9, 0.3, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm05_lights_hl',
    partId: 'm05_lights',
    label: 'Vertical LED Headlamp Blade',
    detail: 'Flush cowl LED strip with frosted diffuser lens.',
    category: 'Lighting',
    targetObject: hlExpG,
    localOffset: [0.53, 0.818, 0],
    leaderDir: [0.9, 0.3, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm05_lights_tl',
    partId: 'm05_lights',
    label: 'Rear Brake Bar & Tag Plate',
    detail: 'Integrated LED tail bar above the angled neutral rear tag.',
    category: 'Lighting',
    targetObject: tlExpG,
    localOffset: [-0.96, 0.45, 0],
    leaderDir: [-1, 0.2, 0],
  });

  ctx.registerPart(
    'm05_lights',
    'Vertical LED Lighting & Neutral Plate',
    'Lighting',
    'Flush vertical front LED headlamp blade with frosted diffuser, rear brake bar, and signature Neutral rear tag bracket.',
    lightG,
    [0, 0, 0]
  );

  // 10. Laser-Cut Perforated Rear Cargo Rack, Side MOLLE Plates & Fenders (split front fender vs rear rack!)
  const rackG = new THREE.Group();
  const rearRackExpG = new THREE.Group();
  rackG.add(rearRackExpG);
  registerSubgroupExplode(ctx, rearRackExpG, [-0.42, 0.22, 0], 'macro');
  const deckHoles: Array<Array<[number, number]>> = [];
  for (let row = -1; row <= 1; row++) {
    for (let col = -1; col <= 1; col++) {
      deckHoles.push(makeSlotHole(col * 0.068, row * 0.056, 0.022, 0.009));
    }
  }
  const deckPlate = createTrussPlateWithCutouts(
    [
      [-0.115, -0.095],
      [0.115, -0.095],
      [0.128, -0.075],
      [0.128, 0.075],
      [0.115, 0.095],
      [-0.115, 0.095],
      [-0.128, 0.075],
      [-0.128, -0.075],
    ],
    deckHoles,
    0.012,
    m.anodizedGunmetal
  );
  deckPlate.rotation.x = Math.PI / 2;
  deckPlate.position.set(-0.815, 0.682, 0);
  rearRackExpG.add(deckPlate);

  // Structural rear rack brackets & diagonal chassis struts under rear deck (clear of wheel-well & shocks)
  const rackBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [-0.095, 0.095].forEach((z) => {
    rearRackExpG.add(createTubeBetween([-0.51, 0.68, z], [-0.82, 0.68, z], 0.009, m.frameBlack));
    rearRackExpG.add(createTubeBetween([-0.48, 0.645, z], [-0.79, 0.676, z], 0.008, m.frameBlack));
    rackBolts.push(
      { pos: [-0.71, 0.69, z], dir: [0, 1, 0] },
      { pos: [-0.89, 0.69, z], dir: [0, 1, 0] }
    );
  });

  // Side laser-cut MOLLE pannier wings with real slot cutouts
  const wingHoles: Array<Array<[number, number]>> = [
    makeSlotHole(-0.048, 0.014, 0.022, 0.008),
    makeSlotHole(0.016, 0.018, 0.022, 0.008),
    makeSlotHole(0.068, 0.02, 0.015, 0.007),
    makeSlotHole(-0.044, -0.014, 0.02, 0.007),
    makeSlotHole(0.022, -0.01, 0.022, 0.007),
  ];
  [-0.132, 0.132].forEach((z) => {
    const sidePlate = createTrussPlateWithCutouts(
      [
        [-0.1, -0.045],
        [0.11, -0.025],
        [0.095, 0.055],
        [-0.085, 0.045],
      ],
      wingHoles,
      0.008,
      m.anodizedGunmetal
    );
    sidePlate.position.set(-0.66, 0.615, z);
    sidePlate.rotation.z = 0.08;
    rearRackExpG.add(sidePlate);

    const railZ = z > 0 ? 0.095 : -0.095;
    rearRackExpG.add(createTubeBetween([-0.73, 0.676, railZ], [-0.72, 0.625, z], 0.007, m.frameBlack));
    rearRackExpG.add(createTubeBetween([-0.57, 0.676, railZ], [-0.58, 0.625, z], 0.007, m.frameBlack));
  });
  rearRackExpG.add(createHardwareFasteners(rackBolts, 0.004, 0.0035, m.cncBillet));

  // Watertight front & rear mudguards (radius = 0.306, width = 0.142) with outboard-bowed stays
  const ffExpG = new THREE.Group();
  const frontFenderSteer = new THREE.Group();
  ffExpG.add(frontFenderSteer);
  rackG.add(ffExpG);
  registerSteerableSubgroup(ctx, frontFenderSteer, headPivot, headAxis);
  registerSubgroupExplode(ctx, ffExpG, [0.44, 0.24, 0], 'macro');
  const fenderR = 0.306;
  const fenderW = 0.142;
  frontFenderSteer.add(
    createFenderArc(frontAxle[0], frontAxle[1], fenderR, fenderW, Math.PI * 0.35, Math.PI * 0.84, m.matteBlack)
  );
  rearRackExpG.add(
    createFenderArc(rearAxle[0], rearAxle[1], fenderR, fenderW, Math.PI * 0.24, Math.PI * 0.92, m.matteBlack)
  );
  [-1, 1].forEach((side) => {
    // Upper front bowed stay (fork mid-leg -> outboard bow -> fender crown edge at 118°)
    frontFenderSteer.add(
      createCurvedTube(
        [
          [0.58, 0.477, side * 0.104],
          [0.548, 0.532, side * 0.102],
          [
            frontAxle[0] + fenderR * Math.cos((118 * Math.PI) / 180),
            frontAxle[1] + fenderR * Math.sin((118 * Math.PI) / 180),
            side * 0.067,
          ],
        ],
        0.0065,
        m.matteBlack,
        10,
        7
      )
    );
    // Lower front bowed stay (fork lower boss -> outboard clear of caliper & tire -> fender tail at 144°)
    frontFenderSteer.add(
      createCurvedTube(
        [
          [0.648, 0.309, side * 0.104],
          [0.54, 0.38, side * 0.112],
          [0.455, 0.435, side * 0.104],
          [
            frontAxle[0] + fenderR * Math.cos((144 * Math.PI) / 180),
            frontAxle[1] + fenderR * Math.sin((144 * Math.PI) / 180),
            side * 0.067,
          ],
        ],
        0.0065,
        m.matteBlack,
        14,
        7
      )
    );
    // Rear swingarm-to-tail bowed stay (axle boss -> outboard clear of tire & disc -> fender tail at 140°)
    rearRackExpG.add(
      createCurvedTube(
        [
          [rearAxle[0], rearAxle[1], side * 0.114],
          [rearAxle[0] - 0.11, rearAxle[1] + 0.07, side * 0.114],
          [rearAxle[0] - 0.2, rearAxle[1] + 0.15, side * 0.106],
          [
            rearAxle[0] + fenderR * Math.cos((140 * Math.PI) / 180),
            rearAxle[1] + fenderR * Math.sin((140 * Math.PI) / 180),
            side * 0.067,
          ],
        ],
        0.0065,
        m.matteBlack,
        14,
        7
      )
    );
    // Upper rear rack-to-fender bowed stay (rack rail -> outboard bow -> fender crown edge at 105°)
    rearRackExpG.add(
      createCurvedTube(
        [
          [-0.7, 0.676, side * 0.095],
          [-0.7, 0.625, side * 0.096],
          [
            rearAxle[0] + fenderR * Math.cos((105 * Math.PI) / 180),
            rearAxle[1] + fenderR * Math.sin((105 * Math.PI) / 180),
            side * 0.067,
          ],
        ],
        0.0065,
        m.matteBlack,
        10,
        7
      )
    );
  });

  registerLabelAnchor(ctx, {
    id: 'm05_rack_part',
    partId: 'm05_cargo_rack',
    tier: 'part',
    label: 'Laser-Cut Rear Rack & MOLLE Plates',
    category: 'Accessories',
    targetObject: rearRackExpG,
    localOffset: [-0.815, 0.69, 0],
    leaderDir: [-0.8, 0.6, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm05_rack_deck',
    partId: 'm05_cargo_rack',
    label: 'Slotted Rear Cargo Deck & MOLLE Wings',
    detail: 'Perforated rear utility rack with side MOLLE pannier plates.',
    category: 'Accessories',
    targetObject: rearRackExpG,
    localOffset: [-0.815, 0.69, 0],
    leaderDir: [-0.8, 0.6, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm05_rack_front_fender',
    partId: 'm05_cargo_rack',
    label: 'Front Scooter Mudguard',
    detail: 'Wrap-around urban front tire fender.',
    category: 'Accessories',
    targetObject: frontFenderSteer,
    localOffset: [frontAxle[0] - 0.06, frontAxle[1] + 0.3, 0],
    leaderDir: [0.6, 0.8, 0],
  });

  ctx.registerPart(
    'm05_cargo_rack',
    'Laser-Cut Rear Rack & MOLLE Plates',
    'Accessories',
    'Cantilevered laser-cut slotted rear cargo deck, matching side MOLLE pannier plates with billet hardware, and wrap-around urban mudguards.',
    rackG,
    [0, 0, 0]
  );
}
