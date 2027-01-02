import * as THREE from 'three';
import type { ModelTTrim } from '../../types/studio';
import {
  attachHeadlightBeam,
  buildDrivetrainAssembly,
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
import {
  createFrictionBrakePadPair,
  createGreaseFilmCollar,
  createPrecisionBallBearing,
  createSweptRotorBurnishOverlay,
} from '../modules/bearingAndTribology';
import {
  createInternalRoutingGrommet,
  createOringSealRing,
  createStandardFastenerBolt,
  createTubeInternalSleeveCollar,
} from '../modules/tubeRoutingAndHardware';

/** Generates a rounded-rectangle cross-section loop in the YZ plane centered at (cy, cz). */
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

/** Generates a lean oblong slot hole polygon for `createTrussPlateWithCutouts`. */
function makeSlot(cx: number, cy: number, halfLen: number, halfW: number): Array<[number, number]> {
  const r = halfW;
  const dx = Math.max(0.001, halfLen - r);
  return [
    [cx + dx, cy - r],
    [cx + halfLen, cy],
    [cx + dx, cy + r],
    [cx - dx, cy + r],
    [cx - halfLen, cy],
    [cx - dx, cy - r],
  ];
}

/** Builds a chamfered C-profile lower USD fork roost guard protecting the chrome slider face. */
function createLowerForkGuard(
  length: number,
  innerR: number,
  wall: number,
  mat: THREE.Material
): THREE.Mesh {
  const outerR = innerR + wall;
  const s = new THREE.Shape();
  const a0 = -Math.PI * 0.42;
  const a1 = Math.PI * 0.42;
  const segs = 10;
  for (let i = 0; i <= segs; i++) {
    const a = a0 + (i / segs) * (a1 - a0);
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const a = a0 + (i / segs) * (a1 - a0);
    s.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
  }
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0018,
    bevelSegments: 1,
  });
  // Extrude runs along +Z; rotate so guard stands vertically along Y centered at origin, open face toward -X
  geo.rotateX(Math.PI / 2);
  geo.translate(0, length * 0.5, 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Model T (`scrambler_01`) — Modular Scrambler E-Bike.
 * Harvests high-value subsystems from archived `moped_03` & `pitbike_04` builds while
 * preserving all SCAD/STL source assets and keeping exact `m01` ergonomic/frame datums.
 *
 * Supported trims via `ctx.modelTTrim`:
 *   - `'standard'` (default): USD fork + lower guards + slotted truss + side speaker pod +
 *     hinged tank phone pod + split-spoke silver wheels + piggyback shocks + pedals.
 *   - `'mx_trail'`: Adds high-mount MX beak fender, rectangular rock-guard headlamp, ribbed
 *     MX saddle, and mid-frame knurled billet MX footpegs replacing crankset/chain.
 *   - `'cafe_cargo'`: Adds low-swept cafe tracker bars, low TFT dash, and laser-cut slotted
 *     rear tail cargo basket (shifted to extended rack in 2P mode).
 */
export function buildTamobykeT73(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const trim: ModelTTrim =
    (ctx as BuildContext & { modelTTrim?: ModelTTrim }).modelTTrim ?? 'standard';
  const isMx = trim === 'mx_trail';
  const isCafe = trim === 'cafe_cargo';

  const frontAxle: Vec3Tuple = [0.62, 0.33, 0];
  const rearAxle: Vec3Tuple = [-0.62, 0.33, 0];
  const headPivot: Vec3Tuple = [0.43, 0.74, 0];
  const headAxis: Vec3Tuple = [-0.07, 0.22, 0];

  // Shared cockpit master-cylinder world coords for zero-gap brake hose routing
  const masterCylX = isCafe ? 0.272 : 0.312;
  const masterCylY = isCafe ? 1.138 : 1.232;
  const masterCylZ = 0.195;

  // Exact rear caliper banjo world coords (derived from rCalAngle=1.01, rCalR=0.099)
  const rCalAngle = 1.01;
  const rCalR = 0.11 * 0.9;
  const rCalX = rearAxle[0] + Math.cos(rCalAngle) * rCalR;
  const rCalY = rearAxle[1] + Math.sin(rCalAngle) * rCalR;
  const rCalRotZ = rCalAngle - Math.PI / 2;
  const rearBanjoWorld: Vec3Tuple = [
    rCalX + 0.013 * Math.cos(rCalRotZ) - 0.0245 * Math.sin(rCalRotZ),
    rCalY + 0.013 * Math.sin(rCalRotZ) + 0.0245 * Math.cos(rCalRotZ),
    -0.072,
  ];

  // 1. Main Tubular Double-Cradle Frame + Slotted Rear Truss Tail Subframe & Grab Loop
  const frameG = new THREE.Group();
  frameG.add(createTubeBetween([0.36, 0.96, 0], [0.43, 0.74, 0], 0.027, m.frameBlack, 16));
  // CNC steering neck holding sleeve collar w/ Viton O-ring + twin 2RS headset bearings & lower cup O-ring
  {
    const neckAxis: Vec3Tuple = [-0.07, 0.22, 0];
    const neckLen = Math.hypot(0.07, 0.22);
    const neckDir = new THREE.Vector3(...neckAxis).normalize();
    const neckQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), neckDir);

    frameG.add(
      createTubeInternalSleeveCollar({
        pos: [0.36, 0.954, 0],
        axis: neckAxis,
        outerR: 0.0265,
        innerR: 0.016,
        length: 0.022,
        withOring: true,
        name: 'm01_neck_sleeve_collar',
      })
    );
    frameG.add(
      createOringSealRing({
        radius: 0.028,
        tubeR: 0.0014,
        pos: [0.43, 0.742, 0],
        axis: neckAxis,
        name: 'm01_headset_lower_oring',
      })
    );
    const uBrg = createPrecisionBallBearing({
      outerR: 0.0275,
      innerR: 0.0155,
      width: 0.007,
      sealColor: 0x1d4ed8,
      showGrease: true,
      greaseColor: 0x2b74b8,
      name: 'm01_headset_upper_bearing',
    });
    uBrg.position.set(0.36, 0.96, 0).addScaledVector(neckDir, 0.004);
    uBrg.quaternion.copy(neckQuat);
    frameG.add(uBrg);

    const lBrg = createPrecisionBallBearing({
      outerR: 0.0285,
      innerR: 0.0155,
      width: 0.007,
      sealColor: 0xd95f18,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: 'm01_headset_lower_bearing',
    });
    lBrg.position.set(0.43, 0.74, 0).addScaledVector(neckDir, -0.004);
    lBrg.quaternion.copy(neckQuat);
    frameG.add(lBrg);
    void neckLen;
  }

  // Standardized internal routing grommets (with PTFE sleeves) on neck, cradle, controller & battery conduit
  frameG.add(
    createInternalRoutingGrommet({
      pos: [0.388, 0.89, 0.024],
      normal: [0.55, 0.12, 0.82],
      boreCount: 2,
      label: 'm01_grommet_neck',
      withSleeve: true,
    })
  );
  frameG.add(
    createInternalRoutingGrommet({
      pos: [0.24, 0.79, -0.106],
      normal: [0, 0, -1],
      boreCount: 1,
      label: 'm01_grommet_cradle_l',
      withSleeve: true,
    })
  );
  frameG.add(
    createInternalRoutingGrommet({
      pos: [-0.1, 0.41, 0.073],
      normal: [-0.2, 0, 0.98],
      boreCount: 2,
      label: 'm01_grommet_bat_hv',
      withSleeve: true,
    })
  );

  // Standardized ISO 4762 M8 shock upper thru-bolts (washer + Nyloc nut) & M6 tank/seat mounts
  [-1, 1].forEach((side) => {
    frameG.add(
      createStandardFastenerBolt({
        size: 'M8',
        pos: [-0.55, 0.775, side * 0.114],
        axis: [0, 0, side],
        lengthMm: 28,
        withWasher: true,
        withNylocNut: true,
        name: `m01_shock_upper_m8_${side > 0 ? 'r' : 'l'}`,
      })
    );
    frameG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [0.11, 0.84, side * 0.098],
        axis: [0, 0, side],
        lengthMm: 20,
        withWasher: true,
        name: `m01_tank_mount_m6_${side > 0 ? 'r' : 'l'}`,
      })
    );
    frameG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [-0.36, 0.822, side * 0.096],
        axis: [0, 0, side],
        lengthMm: 18,
        withWasher: true,
        name: `m01_seat_mount_m6_${side > 0 ? 'r' : 'l'}`,
      })
    );
  });

  // Laser-cut slotted rear truss gusset plates (harvested from pitbike_04 `m04_frame`)
  // Bottom edge stays >= 24mm clear of rear fender (r=0.356m around [-0.62, 0.33])
  const rearTrussOuter: Array<[number, number]> = [
    [-0.26, 0.81],
    [-0.71, 0.81],
    [-0.69, 0.74],
    [-0.54, 0.71],
    [-0.26, 0.57],
  ];
  const rearTrussHoles: Array<Array<[number, number]>> = [
    [
      [-0.295, 0.778],
      [-0.375, 0.778],
      [-0.365, 0.678],
      [-0.295, 0.638],
    ],
    [
      [-0.415, 0.778],
      [-0.515, 0.778],
      [-0.5, 0.728],
      [-0.41, 0.696],
    ],
    [
      [-0.555, 0.778],
      [-0.655, 0.778],
      [-0.648, 0.75],
      [-0.555, 0.735],
    ],
  ];

  const trussBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [-0.096, 0.096].forEach((z) => {
    const side = z > 0 ? 1 : -1;
    frameG.add(createTubeBetween([0.39, 0.83, z * 0.32], [0.24, 0.82, z], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([0.24, 0.82, z], [-0.74, 0.81, z], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([0.41, 0.77, z * 0.36], [0.22, 0.34, z], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([0.22, 0.34, z], [-0.26, 0.33, z], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([-0.26, 0.33, z], [-0.26, 0.81, z], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([0.29, 0.56, z], [-0.26, 0.56, z], 0.014, m.frameBlack));
    // Rear truss diagonal brace tube beneath slotted plate
    frameG.add(createTubeBetween([-0.26, 0.57, z], [-0.54, 0.71, z], 0.012, m.frameBlack, 10));
    frameG.add(createTubeBetween([-0.54, 0.71, z], [-0.69, 0.74, z], 0.012, m.frameBlack, 10));
    frameG.add(createTubeBetween([-0.69, 0.74, z], [-0.71, 0.81, z], 0.011, m.frameBlack, 10));

    // Laser-cut slotted rear truss gusset plate
    const trussPlate = createTrussPlateWithCutouts(
      rearTrussOuter,
      rearTrussHoles,
      0.009,
      m.anodizedGunmetal
    );
    trussPlate.position.z = z;
    frameG.add(trussPlate);

    // Compact white-label Model T badge mounted flush on forward solid gusset edge
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.028, 0.003), m.neutralPlateDark);
    badge.position.set(-0.335, 0.793, z + side * 0.0065);
    frameG.add(badge);

    // Laser-cut shock upper clevis gusset with lightening hole
    const shockTab = createTrussPlateWithCutouts(
      [
        [-0.028, -0.024],
        [0.028, -0.024],
        [0.018, 0.022],
        [-0.018, 0.022],
      ],
      [
        [
          [-0.008, -0.008],
          [0.008, -0.008],
          [0.006, 0.008],
          [-0.006, 0.008],
        ],
      ],
      0.014,
      m.anodizedGunmetal
    );
    shockTab.position.set(-0.55, 0.785, z * 1.04);
    frameG.add(shockTab);

    trussBolts.push(
      { pos: [-0.26, 0.81, z + side * 0.007], dir: [0, 0, side] },
      { pos: [-0.26, 0.57, z + side * 0.007], dir: [0, 0, side] },
      { pos: [-0.54, 0.71, z + side * 0.007], dir: [0, 0, side] }
    );
  });
  frameG.add(createHardwareFasteners(trussBolts, 0.0044, 0.0038, m.cncBillet));

  // Rear tubular grab loop around tail (harvested from pitbike_04 `m04_frame`)
  frameG.add(
    createCurvedTube(
      [
        [-0.74, 0.81, -0.096],
        [-0.81, 0.802, -0.06],
        [-0.835, 0.798, 0],
        [-0.81, 0.802, 0.06],
        [-0.74, 0.81, 0.096],
      ],
      0.013,
      m.frameBlack,
      18,
      10
    )
  );

  // Rear cross-brace & tank saddle crossbars
  frameG.add(createTubeBetween([-0.74, 0.81, -0.096], [-0.74, 0.81, 0.096], 0.016, m.frameBlack));
  frameG.add(createTubeBetween([0.24, 0.82, -0.096], [0.24, 0.82, 0.096], 0.014, m.frameBlack));
  frameG.add(createTubeBetween([-0.02, 0.82, -0.096], [-0.02, 0.82, 0.096], 0.014, m.frameBlack));

  // Laser-cut front steering neck gusset
  const gusset = createTrussPlateWithCutouts(
    [
      [-0.052, -0.044],
      [0.048, -0.036],
      [0.042, 0.042],
      [-0.046, 0.034],
    ],
    [
      [
        [-0.022, -0.016],
        [0.018, -0.014],
        [0.014, 0.014],
        [-0.018, 0.012],
      ],
    ],
    0.052,
    m.anodizedGunmetal
  );
  gusset.position.set(0.365, 0.79, 0);
  frameG.add(gusset);

  // Chamfered lower controller skid enclosure with cooling louvers & corner billet bolts
  const cage = createChamferedEnclosure(0.28, 0.13, 0.145, 0.016, m.anodizedGunmetal, {
    louvers: 4,
    boltMat: m.cncBillet,
    seamMat: m.matteBlack,
    bevel: 0.008,
  });
  cage.position.set(0.02, 0.415, 0);
  frameG.add(cage);

  // Perforated CNC billet bash plate + angled front rock-deflector lip (harvested from `m04_frame`)
  const bashPlate = createChamferedEnclosure(0.36, 0.012, 0.19, 0.008, m.cncBillet, {
    bevel: 0.0025,
  });
  bashPlate.position.set(0.01, 0.326, 0);
  frameG.add(bashPlate);
  const bashLip = createChamferedEnclosure(0.115, 0.011, 0.178, 0.006, m.cncBillet, {
    bevel: 0.002,
  });
  bashLip.position.set(0.228, 0.364, 0);
  bashLip.rotation.z = 0.64;
  frameG.add(bashLip);

  // Headtube guide collar bridging steering-bar rear brake whip cleanly into frame rail
  const hoseCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.01, 0.022, 10),
    m.anodizedGunmetal
  );
  hoseCollar.position.set(0.38, 0.9, 0.04);
  frameG.add(hoseCollar);

  // Continuous clamped rear hydraulic brake hose from headtube collar along left cradle rail to exact rear caliper banjo
  frameG.add(
    createCableHarness(
      [
        [0.38, 0.9, 0.04],
        [0.365, 0.82, -0.088],
        [0.24, 0.79, -0.106],
        [-0.04, 0.56, -0.108],
        [-0.26, 0.46, -0.108],
        [-0.44, 0.43, -0.106],
        rearBanjoWorld,
      ],
      0.0038,
      m.matteBlack,
      [
        [0.24, 0.79, -0.106],
        [-0.04, 0.56, -0.108],
        [-0.26, 0.46, -0.108],
        [-0.44, 0.43, -0.106],
      ],
      m.cncBillet
    )
  );

  // Armored HV phase loom routed from lower controller skid along right chainstay to rear hub motor
  frameG.add(
    createCableHarness(
      [
        [-0.1, 0.41, 0.074],
        [-0.25, 0.36, 0.108],
        [-0.42, 0.355, 0.122],
        [rearAxle[0] + 0.09, rearAxle[1] + 0.03, 0.112],
      ],
      0.0046,
      m.orangeAccent,
      [
        [-0.25, 0.36, 0.108],
        [-0.42, 0.355, 0.122],
      ],
      m.cncBillet
    )
  );

  // Battery tray rail
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.014, 0.155), m.frameBlack);
  tray.position.set(0.02, 0.562, 0);
  frameG.add(tray);

  // Watertight Bottom Bracket shell (width 0.136m so chainring & cranks clear cleanly)
  const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.136, 18), m.frameBlack);
  bb.rotation.x = Math.PI / 2;
  bb.position.set(-0.18, 0.33, 0);
  frameG.add(bb);

  registerLabelAnchor(ctx, {
    id: 'm01_frame_headtube',
    partId: 'm01_frame',
    label: 'Headtube & Slotted Gusset',
    detail: 'Reinforced steering neck with laser-cut neck gusset plate.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.39, 0.85, 0],
    leaderDir: [0.6, 0.8, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm01_frame_truss',
    partId: 'm01_frame',
    label: 'Slotted Rear Truss Subframe',
    detail: 'Laser-cut triangulated rear truss plates with tubular grab loop.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [-0.46, 0.77, 0.1],
    leaderDir: [-0.4, 0.6, 0.7],
  });
  registerLabelAnchor(ctx, {
    id: 'm01_frame_controller',
    partId: 'm01_frame',
    label: 'Controller Skid & Bash Lip',
    detail: 'Louvered controller enclosure shielded by CNC bash plate & deflector lip.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.02, 0.38, 0.085],
    leaderDir: [0.2, -0.7, 0.7],
  });

  ctx.registerPart(
    'm01_frame',
    'Model T Double-Cradle & Slotted Truss Frame',
    'Chassis',
    'High-carbon steel double-cradle scrambler chassis upgraded with laser-cut slotted rear truss plates, tail grab loop, louvered controller skid, and CNC bash plate deflector.',
    frameG,
    [0, 0.08, 0],
    {
      m01_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m01_side_pod: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m01_tank: { maxSocketOverlap: 0.012, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m01_seat: { maxSocketOverlap: 0.012, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m01_fork: { maxSocketOverlap: 0.04, alignmentTolerance: 0.06, slideAxis: [0.35, -0.94, 0] },
      m01_swingarm: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m01_drivetrain: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m01_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
      m01_fenders: { maxSocketOverlap: 0.018, alignmentTolerance: 0.06 },
    }
  );

  // 2. Rear Pivoting Swingarm + Billet Rear Attack/MX Footpegs (when solo)
  const swingG = new THREE.Group();
  const pivotBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.21, 14), m.frameBlack);
  pivotBar.rotation.x = Math.PI / 2;
  pivotBar.position.set(-0.26, 0.34, 0);
  swingG.add(pivotBar);
  // Sealed 2RS cartridge pivot bearings + marine PTFE grease film collar on swingarm journal
  [-0.1115, 0.1115].forEach((bz) => {
    const pvBrg = createPrecisionBallBearing({
      outerR: 0.028,
      innerR: 0.017,
      width: 0.011,
      sealColor: 0xd95f18,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: `m01_swingarm_bearing_${bz > 0 ? 'r' : 'l'}`,
    });
    pvBrg.position.set(-0.26, 0.34, bz);
    swingG.add(pvBrg);
  });
  const pvGrease = createGreaseFilmCollar({
    radius: 0.022,
    width: 0.022,
    color: 0x2b74b8,
    name: 'm01_swingarm_pivot_grease',
  });
  pvGrease.position.set(-0.26, 0.34, 0);
  swingG.add(pvGrease);
  // Machined swingarm pivot sleeve collar w/ Viton O-ring, outboard O-rings & M8 thru-bolts w/ Nyloc nuts
  swingG.add(
    createTubeInternalSleeveCollar({
      pos: [-0.26, 0.34, 0],
      axis: [0, 0, 1],
      outerR: 0.0245,
      innerR: 0.0165,
      length: 0.024,
      withOring: true,
      name: 'm01_swingarm_sleeve_collar',
    })
  );
  [-1, 1].forEach((side) => {
    swingG.add(
      createOringSealRing({
        radius: 0.023,
        tubeR: 0.0014,
        pos: [-0.26, 0.34, side * 0.105],
        axis: [0, 0, 1],
        name: `m01_swingarm_oring_${side > 0 ? 'r' : 'l'}`,
      })
    );
    swingG.add(
      createStandardFastenerBolt({
        size: 'M8',
        pos: [-0.26, 0.34, side * 0.118],
        axis: [0, 0, side],
        lengthMm: 30,
        withWasher: true,
        withNylocNut: true,
        name: `m01_swingarm_pivot_m8_${side > 0 ? 'r' : 'l'}`,
      })
    );
    swingG.add(
      createStandardFastenerBolt({
        size: 'M8',
        pos: [-0.59, 0.4, side * 0.116],
        axis: [0, 0, side],
        lengthMm: 26,
        withWasher: true,
        withNylocNut: true,
        name: `m01_shock_lower_m8_${side > 0 ? 'r' : 'l'}`,
      })
    );
    swingG.add(
      createStandardFastenerBolt({
        size: 'M5',
        pos: [rearAxle[0], rearAxle[1] + 0.016, side * 0.122],
        axis: [0, 0, side],
        lengthMm: 14,
        withWasher: true,
        name: `m01_fender_stay_m5_${side > 0 ? 'r' : 'l'}`,
      })
    );
  });
  // Swingarm internal routing grommets (left rear brake port + right hub-motor phase exit)
  swingG.add(
    createInternalRoutingGrommet({
      pos: [-0.44, 0.405, -0.118],
      normal: [0, 0.18, -0.98],
      boreCount: 1,
      label: 'm01_grommet_swing_brake',
      withSleeve: true,
    })
  );
  swingG.add(
    createInternalRoutingGrommet({
      pos: [-0.42, 0.34, 0.118],
      normal: [0, 0, 1],
      boreCount: 1,
      label: 'm01_grommet_swing_motor',
      withSleeve: true,
    })
  );
  // Standardized M5 rear brake caliper mounting bolts
  swingG.add(
    createStandardFastenerBolt({
      size: 'M5',
      pos: [rCalX, rCalY - 0.004, -0.086],
      axis: [0, 0, -1],
      lengthMm: 16,
      withWasher: true,
      name: 'm01_rear_caliper_m5_a',
    })
  );
  swingG.add(
    createStandardFastenerBolt({
      size: 'M5',
      pos: [rCalX - 0.014, rCalY + 0.008, -0.086],
      axis: [0, 0, -1],
      lengthMm: 16,
      withWasher: true,
      name: 'm01_rear_caliper_m5_b',
    })
  );
  // Rear axle journal PTFE grease collars inboard of swingarm dropouts
  [-0.098, 0.098].forEach((az) => {
    const rGrease = createGreaseFilmCollar({
      radius: 0.014,
      width: 0.016,
      color: 0xc88b2e,
      name: `m01_rear_axle_grease_${az > 0 ? 'r' : 'l'}`,
    });
    rGrease.position.set(rearAxle[0], rearAxle[1], az);
    swingG.add(rGrease);
  });
  // Stationary sintered copper-bronze brake pad pair straddling rear disc rotor inside caliper
  const rearPads = createFrictionBrakePadPair({
    radius: 0.11,
    thickness: 0.004,
    padWidth: 0.028,
    angleRad: rCalAngle,
    sideZ: 0,
    name: 'm01_rear_brake_pads',
  });
  rearPads.position.set(rearAxle[0], rearAxle[1], -0.072);
  swingG.add(rearPads);

  [-0.114, 0.114].forEach((z) => {
    const side = z > 0 ? 1 : -1;
    swingG.add(
      createTubeBetween([-0.264, 0.34, z * 0.88], [rearAxle[0], rearAxle[1], z], 0.015, m.frameBlack)
    );
    swingG.add(
      createTubeBetween([-0.26, 0.42, z * 0.88], [-0.52, 0.4, z], 0.012, m.frameBlack)
    );
    const dropout = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.056, 0.014), m.frameBlack);
    dropout.position.set(rearAxle[0], rearAxle[1], z);
    swingG.add(dropout);

    // Knurled billet MX attack/passenger footpegs (in 2P mode buildExtendedTwoSeater supplies passenger pegs)
    if (!ctx.twoSeaterMode) {
      const clevis = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.028, 0.022), m.cncBillet);
      clevis.position.set(-0.48, 0.334, z + side * 0.008);
      swingG.add(clevis);
      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.072, 10), m.knurledGrip);
      peg.rotation.x = Math.PI / 2;
      peg.position.set(-0.48, 0.334, z + side * 0.052);
      peg.castShadow = true;
      swingG.add(peg);
      const pegCap = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.007, 10), m.cncBillet);
      pegCap.rotation.x = Math.PI / 2;
      pegCap.position.set(-0.48, 0.334, z + side * 0.09);
      swingG.add(pegCap);
    }
  });

  // Rear hydraulic caliper centered on rotor plane z = -0.072 (r = 0.099m)
  const rCal = createHydraulicCaliper(m.matteBlack, m.steel);
  rCal.position.set(rCalX, rCalY, -0.072);
  rCal.rotation.z = rCalRotZ;
  swingG.add(rCal);
  swingG.add(
    createTubeBetween(
      [-0.545, 0.365, -0.111],
      [rCalX, rCalY - 0.004, -0.083],
      0.007,
      m.anodizedGunmetal,
      10
    )
  );

  registerLabelAnchor(ctx, {
    id: 'm01_swingarm_arms',
    partId: 'm01_swingarm',
    label: 'Reinforced Swingarm & MX Pegs',
    detail: 'Dual-arm rear swingarm with billet dropouts, disc caliper & knurled attack pegs.',
    category: 'Chassis',
    targetObject: swingG,
    localOffset: [-0.48, 0.34, 0.14],
    leaderDir: [-0.4, -0.5, 0.8],
  });

  ctx.registerPart(
    'm01_swingarm',
    'Rear Pivoting Swingarm',
    'Chassis',
    'Reinforced dual-arm rear swingarm with forged axle dropouts, knurled billet MX rear footpegs, and left-side hydraulic disc brake caliper mount.',
    swingG,
    [-0.3, -0.1, 0],
    {
      m01_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m01_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
      m01_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 3. Sculpted Scrambler Tank + Integrated Hinged Phone Storage Pod & Glare Visor (`m03_phone_pod` harvest)
  const tankG = new THREE.Group();
  const tankShape = new THREE.Shape();
  tankShape.moveTo(-0.22, 0);
  tankShape.lineTo(0.21, 0);
  tankShape.quadraticCurveTo(0.25, 0.075, 0.14, 0.155);
  tankShape.quadraticCurveTo(0.0, 0.185, -0.18, 0.115);
  tankShape.quadraticCurveTo(-0.25, 0.055, -0.22, 0);
  const tankGeo = new THREE.ExtrudeGeometry(tankShape, {
    depth: 0.19,
    bevelEnabled: true,
    bevelThickness: 0.026,
    bevelSize: 0.024,
    bevelSegments: 2,
    curveSegments: 14,
  });
  tankGeo.translate(0, 0, -0.095);
  const tMesh = new THREE.Mesh(tankGeo, m.tankBlack);
  tMesh.position.set(0.11, 0.84, 0);
  tMesh.castShadow = true;
  tMesh.receiveShadow = true;
  tankG.add(tMesh);

  // Tank base rubber vibration grommets seated on top rails
  [-0.08, 0.08].forEach((z) => {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.016, 0.028), m.matteBlack);
    pad.position.set(0.11, 0.836, z);
    tankG.add(pad);
  });

  // CNC billet filler collar shifted cleanly aft of the phone pod crown
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.018, 16), m.anodizedGunmetal);
  cap.position.set(-0.028, 0.998, 0);
  cap.rotation.z = 0.2;
  tankG.add(cap);
  const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0038, 8, 16), m.cncBillet);
  capRing.rotation.x = Math.PI / 2;
  capRing.rotation.y = -0.2;
  capRing.position.set(-0.03, 1.006, 0);
  tankG.add(capRing);

  // Billet trim strips, cafe red pinstripe & knurled knee bolsters
  [-1, 1].forEach((side) => {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.011, 0.006), m.cncBillet);
    trim.position.set(0.09, 0.945, side * 0.123);
    trim.rotation.z = 0.09;
    tankG.add(trim);
    const accentLine = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.0055, 0.005), m.candyRed);
    accentLine.position.set(0.08, 0.931, side * 0.123);
    accentLine.rotation.z = 0.09;
    tankG.add(accentLine);
    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.044, 0.008), m.knurledGrip);
    kneePad.position.set(0.02, 0.902, side * 0.122);
    kneePad.rotation.z = -0.04;
    tankG.add(kneePad);
  });

  // Recessed storage bay bezel & hinged CNC smartphone pod lid (pivot wrapper at [0.178, 1.024, 0])
  const podBezel = createChamferedEnclosure(0.156, 0.018, 0.112, 0.01, m.anodizedGunmetal, {
    bevel: 0.003,
  });
  podBezel.position.set(0.105, 1.016, 0);
  tankG.add(podBezel);

  // Inner recessed dark tray cavity visible when `m01_pod_lid` flips open
  const podTray = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.006, 0.084), m.matteBlack);
  podTray.position.set(0.105, 1.023, 0);
  tankG.add(podTray);

  // Hinge knuckle cylinders along front edge of tank phone pod
  [-0.028, 0.028].forEach((hz) => {
    const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.018, 8), m.cncBillet);
    kn.rotation.x = Math.PI / 2;
    kn.position.set(0.178, 1.026, hz);
    tankG.add(kn);
  });

  const podHingeAnchor = new THREE.Group();
  podHingeAnchor.position.set(0.178, 1.026, 0);
  tankG.add(podHingeAnchor);
  const podLidRot = new THREE.Group();
  podHingeAnchor.add(podLidRot);

  // Lid slab offset backward from hinge origin [0,0,0]
  const podLidPlate = createChamferedEnclosure(0.15, 0.012, 0.104, 0.008, m.matteBlack, {
    bevel: 0.0025,
  });
  podLidPlate.position.set(-0.073, 0.003, 0);
  podLidRot.add(podLidPlate);

  // Articulated ball-joint CNC smartphone cradle mounted atop the hinged pod lid
  const ballBase = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.01, 12), m.cncBillet);
  ballBase.position.set(-0.073, 0.012, 0);
  podLidRot.add(ballBase);
  const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), m.anodizedGunmetal);
  knuckle.position.set(-0.073, 0.023, 0);
  podLidRot.add(knuckle);

  const phoneSub = new THREE.Group();
  phoneSub.position.set(-0.073, 0.032, 0);
  phoneSub.rotation.z = 0.08;
  podLidRot.add(phoneSub);

  const phoneBody = createChamferedEnclosure(0.126, 0.012, 0.076, 0.008, m.frameBlack, {
    bevel: 0.002,
  });
  phoneSub.add(phoneBody);

  const phoneFaceMat = m.phoneScreen.clone();
  phoneFaceMat.polygonOffset = true;
  phoneFaceMat.polygonOffsetFactor = -2;
  phoneFaceMat.polygonOffsetUnits = -2;
  const phoneFace = new THREE.Mesh(new THREE.PlaneGeometry(0.112, 0.062), phoneFaceMat);
  phoneFace.rotation.x = -Math.PI / 2;
  phoneFace.rotation.z = Math.PI / 2;
  phoneFace.position.set(0, 0.0072, 0);
  phoneSub.add(phoneFace);

  [-0.052, 0.052].forEach((cx) => {
    [-0.035, 0.035].forEach((cz) => {
      const claw = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.008), m.cncBillet);
      claw.position.set(cx, 0.003, cz);
      phoneSub.add(claw);
    });
  });

  // Contoured glare-reducing smoked polycarbonate sun visor arched over front edge of phone
  const visorShape = new THREE.Shape();
  visorShape.moveTo(-0.042, 0);
  visorShape.lineTo(0.042, 0);
  visorShape.quadraticCurveTo(0.04, 0.032, 0.024, 0.036);
  visorShape.lineTo(-0.024, 0.036);
  visorShape.quadraticCurveTo(-0.04, 0.032, -0.042, 0);
  const visorGeo = new THREE.ExtrudeGeometry(visorShape, { depth: 0.005, bevelEnabled: false });
  visorGeo.translate(0, 0, -0.0025);
  visorGeo.rotateY(Math.PI / 2);
  const visor = new THREE.Mesh(visorGeo, m.smokedPolycarbonate);
  visor.position.set(0.065, 0.0, 0);
  visor.rotation.z = -0.34;
  phoneSub.add(visor);

  registerCompartmentSubgroup(ctx, {
    id: 'm01_pod_lid',
    partId: 'm01_tank',
    label: 'Tank Phone Pod Lid',
    group: podLidRot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 58,
    motionType: 'hinge',
  });

  registerLabelAnchor(ctx, {
    id: 'm01_tank_shell',
    partId: 'm01_tank',
    label: 'Scrambler Tank & Phone Pod',
    detail: 'Sculpted tank with 58° hinged storage lid, CNC smartphone cradle & smoked visor.',
    category: 'Bodywork',
    targetObject: tankG,
    localOffset: [0.11, 1.055, 0],
    leaderDir: [0.3, 1, 0],
  });

  ctx.registerPart(
    'm01_tank',
    'Scrambler Top Tank & Hinged Phone Pod',
    'Bodywork',
    'Matte-black sculpted faux fuel tank upgraded with a recessed 58° hinged storage pod, CNC ball-joint smartphone cradle, retention claws, and smoked glare visor.',
    tankG,
    [0.12, 0.4, 0]
  );

  // 4. Removable 48V Modular Battery Pack
  const batG = new THREE.Group();
  const batBody = createChamferedEnclosure(0.41, 0.166, 0.14, 0.018, m.anodizedGunmetal, {
    boltMat: m.cncBillet,
    seamMat: m.matteBlack,
    bevel: 0.009,
  });
  batBody.position.set(0.02, 0.651, 0);
  batG.add(batBody);

  const keyLock = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.01, 12), m.chrome);
  keyLock.rotation.x = Math.PI / 2;
  keyLock.position.set(0.18, 0.706, 0.073);
  batG.add(keyLock);

  const chargeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.01, 12), m.matteBlack);
  chargeCap.rotation.x = Math.PI / 2;
  chargeCap.position.set(0.18, 0.706, -0.073);
  batG.add(chargeCap);

  [-0.1, 0.14].forEach((sx) => {
    const topStrap = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.008, 0.148), m.frameBlack);
    topStrap.position.set(sx, 0.737, 0);
    topStrap.castShadow = true;
    batG.add(topStrap);
    [-1, 1].forEach((side) => {
      const sideStrap = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.166, 0.006), m.frameBlack);
      sideStrap.position.set(sx, 0.654, side * 0.073);
      batG.add(sideStrap);
      const clampFoot = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.01, 0.02), m.frameBlack);
      clampFoot.position.set(sx, 0.569, side * 0.076);
      batG.add(clampFoot);
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.008, 6), m.steel);
      bolt.position.set(sx, 0.576, side * 0.081);
      batG.add(bolt);
    });
  });

  [-0.0715, 0.0715].forEach((z) => {
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.204, 0.068), m.batteryTrim);
    label.position.set(0.02, 0.651, z);
    if (z < 0) label.rotation.y = Math.PI;
    batG.add(label);
  });

  registerLabelAnchor(ctx, {
    id: 'm01_bat_pack',
    partId: 'm01_battery',
    label: '48V 15.6Ah Slide Battery',
    detail: 'Removable gunmetal lithium pack locked onto the center cradle rail.',
    category: 'Powertrain',
    targetObject: batG,
    localOffset: [0.02, 0.65, 0.075],
    leaderDir: [0.2, 0.2, 1],
  });

  ctx.registerPart(
    'm01_battery',
    '48V 15.6Ah Modular Battery Pack',
    'Powertrain',
    'Removable lockable lithium-ion battery pack mounted in the center triangle cradle with neutral anodized trim.',
    batG,
    [0.0, 0.02, 0.42]
  );
  registerCompartmentSubgroup(ctx, {
    id: 'm01_battery_slide',
    partId: 'm01_battery',
    label: 'Battery Pack',
    group: batG,
    pivotLocal: [0, 0, 0],
    slideVec: [0, 0, 0.24],
    motionType: 'slide',
  });

  // 4b. Side Storage & Speaker Pod Hatch inside Rear Truss Bay (harvested from `m04_side_pod`)
  const sidePodG = new THREE.Group();
  const podHull = createLoftedHull(
    [
      { x: -0.47, points: roundedSectionYZ(0.735, 0, 0.036, 0.068, 0.022, 1) },
      { x: -0.42, points: roundedSectionYZ(0.732, 0, 0.056, 0.084, 0.026, 1) },
      { x: -0.34, points: roundedSectionYZ(0.728, 0, 0.06, 0.086, 0.026, 1) },
      { x: -0.285, points: roundedSectionYZ(0.728, 0, 0.044, 0.074, 0.022, 1) },
    ],
    true,
    m.stitchLeather
  );
  sidePodG.add(podHull);

  // Structural billet tabs bolting pod directly onto rear mast (x=-0.26) & top rails (y=0.81, z=±0.096)
  [-1, 1].forEach((side) => {
    const zTab = side * 0.088;
    sidePodG.add(createTubeBetween([-0.295, 0.728, zTab], [-0.26, 0.728, side * 0.096], 0.008, m.cncBillet, 8));
    sidePodG.add(createTubeBetween([-0.38, 0.778, zTab], [-0.38, 0.81, side * 0.096], 0.008, m.cncBillet, 8));

    // Acoustic speaker grille trim ring on both flanks
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.0038, 6, 12), m.anodizedGunmetal);
    trim.position.set(-0.38, 0.73, side * 0.086);
    sidePodG.add(trim);
  });

  // Right-side (+Z) articulated hatch door via identity hinge group inside positioned anchor
  [-0.018, 0.018].forEach((hy) => {
    const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.014, 8), m.cncBillet);
    kn.position.set(-0.305, 0.73 + hy, 0.088);
    sidePodG.add(kn);
  });
  const sideDoorAnchor = new THREE.Group();
  sideDoorAnchor.position.set(-0.305, 0.73, 0.088);
  sidePodG.add(sideDoorAnchor);
  const sideDoorRot = new THREE.Group();
  sideDoorAnchor.add(sideDoorRot);

  const sideDoor = createChamferedEnclosure(0.135, 0.074, 0.011, 0.014, m.matteBlack, { bevel: 0.0025 });
  sideDoor.position.set(-0.068, 0, 0.004);
  sideDoorRot.add(sideDoor);
  const sideLatch = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.02, 0.007), m.cncBillet);
  sideLatch.position.set(-0.128, 0, 0.01);
  sideDoorRot.add(sideLatch);

  registerCompartmentSubgroup(ctx, {
    id: 'm01_side_pod_door',
    partId: 'm01_side_pod',
    label: 'Side Pod Hatch',
    group: sideDoorRot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 1, 0],
    maxAngleDeg: 78,
    motionType: 'hinge',
  });

  registerLabelAnchor(ctx, {
    id: 'm01_side_pod_hatch',
    partId: 'm01_side_pod',
    label: 'Side Storage & Speaker Pod',
    detail: 'Rear-truss audio & tool bay with 78° swing access hatch.',
    category: 'Accessories',
    targetObject: sideDoorAnchor,
    localOffset: [-0.07, 0, 0.012],
    leaderDir: [-0.1, 0.25, 1],
  });

  ctx.registerPart(
    'm01_side_pod',
    'Side Storage & Speaker Pod',
    'Accessories',
    'Compact lofted stealth-black storage and Bluetooth speaker module nestled inside the rear slotted truss bay with billet mounts, acoustic trim rings, and 78° hinged hatch door.',
    sidePodG,
    [-0.1, 0.04, -0.4]
  );

  // 5. Seat (smooth satin leather, zero gritty noise)
  const scramblerSaddleMat = m.stitchLeather.clone();
  scramblerSaddleMat.roughness = 0.84;
  scramblerSaddleMat.metalness = 0.04;
  scramblerSaddleMat.bumpMap = null;
  scramblerSaddleMat.normalMap = null;
  if (ctx.twoSeaterMode) {
    buildExtendedTwoSeater(ctx, {
      id: 'm01_seat',
      ox: -0.45,
      oy: 0.832,
      riderLen: 0.26,
      passLen: 0.44,
      stepY: 0.045,
      backHeight: 0.28,
      backLean: -0.17,
      frontLift: 0.0,
      pipingMat: m.orangeAccent,
      cowlMat: m.tankBlack,
      supportMounts: [
        [
          [-0.74, 0.81, -0.096],
          [-0.86, 0.868, -0.092],
        ],
        [
          [-0.74, 0.81, 0.096],
          [-0.86, 0.868, 0.092],
        ],
        [
          [-0.56, 0.785, -0.098],
          [-0.83, 0.868, -0.092],
        ],
        [
          [-0.56, 0.785, 0.098],
          [-0.83, 0.868, 0.092],
        ],
      ],
      pegPos: [-0.54, 0.34, 0.132],
      mechanicalFits: {
        m01_frame: { maxSocketOverlap: 0.012, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      },
    });
  } else if (isMx) {
    const seatG = new THREE.Group();
    const sMesh = createLoftedHull(
      [
        { x: -0.68, points: roundedSectionYZ(0.858, 0, 0.028, 0.078, 0.014, 2) },
        { x: -0.52, points: roundedSectionYZ(0.874, 0, 0.036, 0.09, 0.016, 2) },
        { x: -0.32, points: roundedSectionYZ(0.878, 0, 0.038, 0.09, 0.016, 2) },
        { x: -0.16, points: roundedSectionYZ(0.87, 0, 0.03, 0.082, 0.014, 2) },
      ],
      true,
      scramblerSaddleMat
    );
    seatG.add(sMesh);
    const pan = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.014, 0.168), m.matteBlack);
    pan.position.set(-0.42, 0.83, 0);
    seatG.add(pan);
    registerLabelAnchor(ctx, {
      id: 'm01_seat_bench',
      partId: 'm01_seat',
      label: 'Ribbed MX Trail Saddle',
      detail: 'Tapered narrow dirt-style saddle for aggressive off-road transitions.',
      category: 'Bodywork',
      targetObject: seatG,
      localOffset: [-0.42, 0.91, 0],
      leaderDir: [-0.3, 1, 0],
    });
    ctx.registerPart(
      'm01_seat',
      'Ribbed MX Trail Saddle',
      'Bodywork',
      'Trim tapered high-rebound MX saddle mounted over the rear truss frame rails.',
      seatG,
      [-0.18, 0.38, 0]
    );
  } else {
    const seatG = new THREE.Group();
    const sRear = isCafe ? -0.15 : -0.3;
    const sCenterX = isCafe ? -0.38 : -0.44;
    const sShape = new THREE.Shape();
    sShape.moveTo(sRear, 0);
    sShape.lineTo(0.24, 0);
    sShape.lineTo(0.22, 0.095);
    sShape.lineTo(sRear + 0.04, 0.105);
    sShape.quadraticCurveTo(sRear - 0.01, 0.08, sRear, 0);
    const sGeo = new THREE.ExtrudeGeometry(sShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    sGeo.translate(0, 0, -0.09);
    const sMesh = new THREE.Mesh(sGeo, scramblerSaddleMat);
    sMesh.position.set(sCenterX, 0.834, 0);
    sMesh.castShadow = true;
    seatG.add(sMesh);

    const panLen = isCafe ? 0.39 : 0.54;
    const pan = new THREE.Mesh(new THREE.BoxGeometry(panLen, 0.012, 0.175), m.matteBlack);
    pan.position.set(sCenterX + 0.045, 0.824, 0);
    seatG.add(pan);

    registerLabelAnchor(ctx, {
      id: 'm01_seat_bench',
      partId: 'm01_seat',
      label: isCafe ? 'Short Cafe Bench Saddle' : 'Stitched Scrambler Bench',
      detail: isCafe
        ? 'Shortened cafe saddle leaving an open rear deck for the slotted basket.'
        : 'High-density foam moto bench saddle on molded pan.',
      category: 'Bodywork',
      targetObject: seatG,
      localOffset: [sCenterX + 0.04, 0.93, 0],
      leaderDir: [-0.3, 1, 0],
    });
    ctx.registerPart(
      'm01_seat',
      isCafe ? 'Short Cafe Bench Seat' : 'Extended Scrambler Bench Seat',
      'Bodywork',
      isCafe
        ? 'Compact stitched cafe bench saddle clearing the slotted tail cargo basket behind the rider.'
        : 'Plush stitched high-density foam moto-style bench seat on a molded seat pan upholstered in weather-resistant matte black vinyl.',
      seatG,
      [-0.18, 0.38, 0]
    );
  }

  // 6. Inverted USD Front Suspension Fork + Lower Roost Guards + Radial Caliper (`m04_fork` harvest)
  const forkG = new THREE.Group();
  const forkHalfW = 0.104;
  const forkTopX = 0.38;
  const forkTopY = 1.0;
  const forkDx = frontAxle[0] - forkTopX; // 0.24
  const forkDy = forkTopY - frontAxle[1]; // 0.67
  const forkAngle = Math.atan2(forkDx, forkDy); // 0.3440 rad

  const forkPt = (t: number, z: number): Vec3Tuple => [
    forkTopX + forkDx * t,
    forkTopY - forkDy * t,
    z,
  ];

  // Steerer tube inside headtube (extended past bottom cap to eliminate coplanar Z-fighting)
  forkG.add(createTubeBetween([0.36, 1.0, 0], [0.4325, 0.732, 0], 0.015, m.steel, 12));
  // Hollow front axle shaft spanning billet lugs
  forkG.add(createTubeBetween([frontAxle[0], frontAxle[1], -0.108], [frontAxle[0], frontAxle[1], 0.108], 0.012, m.steel, 12));

  const forkBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  const guardMat = isMx ? m.anodizedGunmetal : m.matteBlack;
  [-forkHalfW, forkHalfW].forEach((z) => {
    const side = z > 0 ? 1 : -1;
    // CNC billet inverted outer upper tube (t = 0.00 -> 0.52)
    forkG.add(createTubeBetween(forkPt(0.0, z), forkPt(0.52, z), 0.0225, m.cncBillet, 14));
    // Wiper seal collar
    const wp = forkPt(0.52, z);
    const wiper = new THREE.Mesh(new THREE.CylinderGeometry(0.0245, 0.022, 0.024, 14), m.matteBlack);
    wiper.position.set(wp[0], wp[1], z);
    wiper.rotation.z = forkAngle;
    forkG.add(wiper);
    // Viton wiper seal O-ring beneath USD outer tube edge
    forkG.add(
      createOringSealRing({
        radius: 0.0235,
        tubeR: 0.0014,
        pos: forkPt(0.515, z),
        axis: [-0.24, 0.67, 0],
        name: `m01_fork_wiper_oring_${z > 0 ? 'r' : 'l'}`,
      })
    );
    // Hard-chrome lower inner stanchion (t = 0.51 -> 1.00)
    forkG.add(createTubeBetween(forkPt(0.51, z), [frontAxle[0], frontAxle[1], z], 0.017, m.chrome, 14));
    // Radial-mount CNC billet axle lug
    const lug = createChamferedEnclosure(0.044, 0.052, 0.022, 0.008, m.cncBillet, {
      bevel: 0.003,
    });
    lug.position.set(frontAxle[0], frontAxle[1], z);
    forkG.add(lug);

    // NEW Chamfered Lower USD Fork Roost Guard protecting front face of lower chrome stanchion
    const guardCenter = forkPt(0.755, z);
    const guard = createLowerForkGuard(0.245, 0.0205, 0.0045, guardMat);
    guard.position.set(guardCenter[0], guardCenter[1], z);
    guard.rotation.z = forkAngle;
    forkG.add(guard);

    // Lower guard mounting bracket bolting guard solidly into front face of axle lug
    const lugFront = forkPt(0.955, z);
    forkG.add(
      createTubeBetween(
        [frontAxle[0] + 0.018, frontAxle[1] + 0.008, z],
        [lugFront[0] + 0.022, lugFront[1] + 0.006, z],
        0.006,
        m.cncBillet,
        8
      )
    );

    forkBolts.push(
      { pos: [0.391 + 0.028, 0.97, z + side * 0.022], dir: [0, 0, side] },
      { pos: [0.462 + 0.028, 0.77, z + side * 0.022], dir: [0, 0, side] },
      { pos: [frontAxle[0], frontAxle[1] - 0.016, z + side * 0.012], dir: [0, 0, side] }
    );
  });

  // Upper & lower billet triple clamps
  [0.045, 0.343].forEach((t) => {
    const cp = forkPt(t, 0);
    const clamp = createChamferedEnclosure(0.078, 0.024, 0.252, 0.01, m.anodizedGunmetal, {
      bevel: 0.003,
    });
    clamp.position.set(cp[0], cp[1], 0);
    clamp.rotation.z = forkAngle;
    forkG.add(clamp);
    forkBolts.push({ pos: [cp[0], cp[1] + 0.013, 0], dir: [0, 1, 0] });
  });
  forkG.add(createHardwareFasteners(forkBolts, 0.0044, 0.004, m.cncBillet));

  // Raised tubular fork arch bridge (connects flush to standard/cafe front fender crown pad)
  const archPt = forkPt(0.466, 0);
  const archEarTilt = Math.atan2(0.502 - archPt[0], archPt[1] - 0.665);
  if (!isMx) {
    forkG.add(
      createTubeBetween(
        [archPt[0], archPt[1], -forkHalfW],
        [archPt[0], archPt[1], forkHalfW],
        0.011,
        m.frameBlack,
        12
      )
    );
    const archCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.013, 0.032, 12),
      m.anodizedGunmetal
    );
    archCollar.rotation.x = Math.PI / 2;
    archCollar.position.set(archPt[0], archPt[1], 0);
    forkG.add(archCollar);
    const archEar = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.018, 0.028), m.cncBillet);
    archEar.position.set(archPt[0] + 0.004, archPt[1] - 0.01, 0);
    archEar.rotation.z = archEarTilt;
    forkG.add(archEar);
  }

  // Left fork guard brake-hose guide clip (t = 0.66)
  const clipPt = forkPt(0.66, -forkHalfW);
  const hoseClip = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.018, 0.024), m.cncBillet);
  hoseClip.position.set(clipPt[0] + 0.005, clipPt[1], -forkHalfW - 0.018);
  hoseClip.rotation.z = forkAngle;
  forkG.add(hoseClip);

  // Radial-mount front hydraulic caliper centered on rotor plane z = -0.072 (r = 0.099m, upper quadrant)
  const fCalAngle = Math.PI * 0.58;
  const fCalR = 0.11 * 0.9;
  const fCalX = frontAxle[0] + Math.cos(fCalAngle) * fCalR;
  const fCalY = frontAxle[1] + Math.sin(fCalAngle) * fCalR;
  const fCalRotZ = fCalAngle - Math.PI / 2;
  const frontBanjoWorld: Vec3Tuple = [
    fCalX + 0.013 * Math.cos(fCalRotZ) - 0.0245 * Math.sin(fCalRotZ),
    fCalY + 0.013 * Math.sin(fCalRotZ) + 0.0245 * Math.cos(fCalRotZ),
    -0.072,
  ];
  const fCal = createHydraulicCaliper(m.anodizedGunmetal, m.cncBillet);
  fCal.position.set(fCalX, fCalY, -0.072);
  fCal.rotation.z = fCalRotZ;
  forkG.add(fCal);
  // Stationary sintered copper-bronze front brake pad pair straddling 220mm rotor plane z = -0.072
  const frontPads = createFrictionBrakePadPair({
    radius: 0.11,
    thickness: 0.004,
    padWidth: 0.028,
    angleRad: fCalAngle,
    sideZ: 0,
    name: 'm01_front_brake_pads',
  });
  frontPads.position.set(frontAxle[0], frontAxle[1], -0.072);
  forkG.add(frontPads);
  // Front axle journal PTFE grease film collars inboard of billet lugs
  [-0.088, 0.088].forEach((az) => {
    const fGrease = createGreaseFilmCollar({
      radius: 0.012,
      width: 0.016,
      color: 0x2b74b8,
      name: `m01_front_axle_grease_${az > 0 ? 'r' : 'l'}`,
    });
    fGrease.position.set(frontAxle[0], frontAxle[1], az);
    forkG.add(fGrease);
  });
  // Twin CNC radial-mount caliper struts to left billet axle lug
  forkG.add(
    createTubeBetween(
      [frontAxle[0] - 0.014, frontAxle[1] + 0.048, -forkHalfW],
      [fCalX + 0.004, fCalY + 0.006, -0.082],
      0.0065,
      m.cncBillet,
      8
    )
  );
  forkG.add(
    createTubeBetween(
      [frontAxle[0] - 0.01, frontAxle[1] + 0.018, -forkHalfW],
      [fCalX + 0.008, fCalY - 0.012, -0.082],
      0.0065,
      m.cncBillet,
      8
    )
  );
  // Standardized M5 radial caliper bolts & M6 triple-clamp pinch bolts
  forkG.add(
    createStandardFastenerBolt({
      size: 'M5',
      pos: [fCalX + 0.004, fCalY + 0.006, -0.084],
      axis: [0, 0, -1],
      lengthMm: 16,
      withWasher: true,
      name: 'm01_front_caliper_m5_a',
    })
  );
  forkG.add(
    createStandardFastenerBolt({
      size: 'M5',
      pos: [fCalX + 0.008, fCalY - 0.012, -0.084],
      axis: [0, 0, -1],
      lengthMm: 16,
      withWasher: true,
      name: 'm01_front_caliper_m5_b',
    })
  );
  [0.045, 0.343].forEach((t, ci) => {
    const cp = forkPt(t, 0);
    [-1, 1].forEach((side) => {
      forkG.add(
        createStandardFastenerBolt({
          size: 'M6',
          pos: [cp[0] + 0.028, cp[1], side * 0.128],
          axis: [0, 0, side],
          lengthMm: 22,
          withWasher: true,
          name: `m01_triple_clamp_${ci}_m6_${side > 0 ? 'r' : 'l'}`,
        })
      );
    });
  });

  // Continuous clamped front hydraulic brake hose: left cockpit master cyl -> triple clamps -> fork guard clip -> exact front banjo
  forkG.add(
    createCableHarness(
      [
        [masterCylX, masterCylY, -masterCylZ],
        [0.382, 0.995, -0.122],
        [0.46, 0.775, -0.128],
        [clipPt[0] + 0.004, clipPt[1], -0.129],
        [0.54, 0.49, -0.118],
        frontBanjoWorld,
      ],
      0.0036,
      m.matteBlack,
      [
        [0.46, 0.775, -0.128],
        [clipPt[0] + 0.004, clipPt[1], -0.129],
      ],
      m.cncBillet
    )
  );

  const forkSteer = wrapPartSteerPivot(ctx, forkG, [0, 0, 0], headPivot, headAxis, 1, 'fork');
  registerLabelAnchor(ctx, {
    id: 'm01_fork_legs',
    partId: 'm01_fork',
    label: 'Inverted USD Fork & Guards',
    detail: 'CNC billet inverted uppers, lower roost guards, radial caliper & hose guide clip.',
    category: 'Suspension',
    targetObject: forkSteer,
    localOffset: [0.51, 0.65, forkHalfW],
    leaderDir: [0.7, 0.4, 0.6],
  });
  ctx.registerPart(
    'm01_fork',
    'Inverted USD Fork & Roost Guards',
    'Suspension',
    'Upside-down motocross front suspension fork with CNC billet outer tubes, lower chamfered roost guards, molded brake-hose guide clip, billet axle lugs, and twin-strut radial hydraulic caliper.',
    forkG,
    [0.38, 0.14, 0],
    {
      m01_front_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m01_bars: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m01_lights: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m01_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 7. Dual Rear Piggyback Coil-Over Shocks (harvested from `m03_shocks`)
  const shockG = new THREE.Group();
  [-0.108, 0.108].forEach((z) => {
    shockG.add(createCoilShock([-0.55, 0.775, z], [-0.59, 0.4, z], m.redAnodized, m, true));
  });
  registerLabelAnchor(ctx, {
    id: 'm01_shocks_coil',
    partId: 'm01_shocks',
    label: 'Dual Piggyback Rear Shocks',
    detail: 'Twin hydraulic coil-over dampers with external gas reservoirs & red preload collars.',
    category: 'Suspension',
    targetObject: shockG,
    localOffset: [-0.57, 0.59, 0.11],
    leaderDir: [-0.3, 0.4, 0.9],
  });
  ctx.registerPart(
    'm01_shocks',
    'Dual Piggyback Rear Coil Shocks',
    'Suspension',
    'Twin hydraulic coil-over rear shock absorbers upgraded with external piggyback reservoirs and red anodized preload collars.',
    shockG,
    [-0.3, 0.18, 0.22]
  );

  // 8. Front 20"×4" Split-Spoke Fat Wheel w/ Silver Machined Pinstripe (`m03_front_wheel` harvest)
  const fwG = new THREE.Group();
  fwG.position.set(frontAxle[0], frontAxle[1], 0);
  const fwSpin = createFatWheel(
    {
      outerR: 0.33,
      tubeR: 0.068,
      rimColorMat: m.rimBlack,
      spokeStyle: 'split5_silver',
      treadStyle: isMx ? 'mx_knobby' : 'knobby',
      hasMotor: false,
      discSide: -1,
      partId: 'm01_front_wheel',
      labelCategory: 'Wheels',
      ctx,
    },
    m
  );
  fwG.add(fwSpin);
  // Sealed 2RS front hub cartridge bearings w/ PTFE grease bead + concentric swept rotor burnish track
  [-0.056, 0.056].forEach((hz) => {
    const fHubBrg = createPrecisionBallBearing({
      outerR: 0.026,
      innerR: 0.012,
      width: 0.009,
      sealColor: 0x1d4ed8,
      showGrease: true,
      greaseColor: 0x2b74b8,
      name: `m01_front_hub_bearing_${hz > 0 ? 'r' : 'l'}`,
    });
    fHubBrg.position.z = hz;
    fwG.add(fHubBrg);
    fwG.add(
      createOringSealRing({
        radius: 0.021,
        tubeR: 0.0012,
        pos: [0, 0, hz + (hz > 0 ? 0.0055 : -0.0055)],
        axis: [0, 0, 1],
        name: `m01_front_hub_oring_${hz > 0 ? 'r' : 'l'}`,
      })
    );
  });
  const fwBurnish = createSweptRotorBurnishOverlay({
    outerR: 0.108,
    innerR: 0.074,
    zOffset: 0.0022,
    name: 'm01_front_rotor_burnish',
  });
  fwBurnish.position.z = -0.072;
  fwSpin.add(fwBurnish);
  ctx.setFrontWheelSpin(fwSpin);
  wrapPartSteerPivot(ctx, fwG, frontAxle, headPivot, headAxis, 1, 'wheel');
  ctx.registerPart(
    'm01_front_wheel',
    'Front 20"×4" Split-Spoke Wheel',
    'Wheels',
    'All-terrain 20×4.0" knobby fat tire on a 5-spoke split alloy wheel with machined silver rim pinstripe and 220mm/180mm floating disc rotor.',
    fwG,
    [0.54, 0.0, 0]
  );

  // 9. Rear 20"×4" Split-Spoke Hub Motor Wheel w/ Silver Pinstripe (`m03_rear_wheel` harvest)
  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createFatWheel(
    {
      outerR: 0.33,
      tubeR: 0.068,
      rimColorMat: m.rimBlack,
      spokeStyle: 'split5_silver',
      treadStyle: isMx ? 'mx_knobby' : 'knobby',
      hasMotor: true,
      discSide: -1,
      structuralBatteryHub: true,
      partId: 'm01_rear_wheel',
      labelCategory: 'Powertrain',
      ctx,
    },
    m
  );
  rwG.add(rwSpin);
  // Sealed 2RS rear hub cartridge bearings w/ PTFE grease bead + concentric swept rotor burnish track
  [-0.088, 0.088].forEach((hz) => {
    const rHubBrg = createPrecisionBallBearing({
      outerR: 0.028,
      innerR: 0.014,
      width: 0.009,
      sealColor: 0xd95f18,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: `m01_rear_hub_bearing_${hz > 0 ? 'r' : 'l'}`,
    });
    rHubBrg.position.z = hz;
    rwG.add(rHubBrg);
    rwG.add(
      createOringSealRing({
        radius: 0.023,
        tubeR: 0.0012,
        pos: [0, 0, hz + (hz > 0 ? 0.0055 : -0.0055)],
        axis: [0, 0, 1],
        name: `m01_rear_hub_oring_${hz > 0 ? 'r' : 'l'}`,
      })
    );
  });
  const rwBurnish = createSweptRotorBurnishOverlay({
    outerR: 0.108,
    innerR: 0.074,
    zOffset: 0.0022,
    name: 'm01_rear_rotor_burnish',
  });
  rwBurnish.position.z = -0.072;
  rwSpin.add(rwBurnish);
  ctx.setRearWheelSpin(rwSpin);
  ctx.registerPart(
    'm01_rear_wheel',
    'Rear Split-Spoke Hub Motor Wheel',
    'Powertrain',
    'High-torque brushless geared rear hub motor integrated into a 20×4.0" split-spoke fat wheel with machined silver rim accent, 7-speed cassette, and disc rotor.',
    rwG,
    [-0.54, 0.0, 0],
    {
      m01_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // 10. Handlebars & Cockpit (BMX/MX Riser or Low-Swept Cafe Tracker Bars)
  const barG = new THREE.Group();
  const stem = createChamferedEnclosure(0.055, 0.036, 0.11, 0.01, m.anodizedGunmetal, {
    bevel: 0.003,
  });
  stem.position.set(0.37, 1.0, 0);
  barG.add(stem);
  barG.add(
    createHardwareFasteners(
      [
        { pos: [0.355, 1.019, -0.04], dir: [0, 1, 0] },
        { pos: [0.355, 1.019, 0.04], dir: [0, 1, 0] },
        { pos: [0.385, 1.019, -0.04], dir: [0, 1, 0] },
        { pos: [0.385, 1.019, 0.04], dir: [0, 1, 0] },
      ],
      0.004,
      0.004,
      m.cncBillet
    )
  );

  if (isCafe) {
    [-1, 1].forEach((side) => {
      barG.add(
        createCurvedTube(
          [
            [0.37, 1.015, side * 0.042],
            [0.315, 1.115, side * 0.145],
            [0.235, 1.145, side * 0.345],
          ],
          0.013,
          m.frameBlack,
          20,
          10
        )
      );
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.13, 14), m.knurledGrip);
      grip.rotation.x = Math.PI / 2;
      grip.position.set(0.235, 1.145, side * 0.295);
      barG.add(grip);

      [-0.06, 0.06].forEach((dz) => {
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.009, 12), m.candyRed);
        collar.rotation.x = Math.PI / 2;
        collar.position.set(0.235, 1.145, side * 0.295 + dz);
        barG.add(collar);
      });
      const endPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 10), m.cncBillet);
      endPlug.rotation.x = Math.PI / 2;
      endPlug.position.set(0.235, 1.145, side * 0.362);
      barG.add(endPlug);

      const mc = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.02, 0.028), m.anodizedGunmetal);
      mc.position.set(masterCylX, masterCylY, side * masterCylZ);
      barG.add(mc);
      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.01, 0.092), m.cncBillet);
      lever.position.set(0.275, 1.132, side * 0.21);
      lever.rotation.y = side * 0.24;
      barG.add(lever);
    });
    barG.add(createTubeBetween([0.37, 1.015, -0.045], [0.37, 1.015, 0.045], 0.013, m.frameBlack));
    barG.add(createTubeBetween([0.315, 1.115, -0.145], [0.315, 1.115, 0.145], 0.0095, m.cncBillet, 10));

    const lcdBox = createChamferedEnclosure(0.042, 0.068, 0.096, 0.01, m.matteBlack, {
      bevel: 0.003,
    });
    lcdBox.position.set(0.375, 1.095, 0);
    lcdBox.rotation.z = -0.45;
    barG.add(lcdBox);
    barG.add(createTubeBetween([0.37, 1.015, 0], [0.37, 1.072, 0], 0.008, m.cncBillet));
    const lcdFace = new THREE.Mesh(new THREE.PlaneGeometry(0.056, 0.08), m.lcdScreen);
    lcdFace.position.set(0.354, 1.104, 0);
    lcdFace.rotation.y = -Math.PI / 2;
    lcdFace.rotation.x = 0.45;
    barG.add(lcdFace);
  } else {
    [-1, 1].forEach((side) => {
      barG.add(
        createCurvedTube(
          [
            [0.37, 1.01, side * 0.05],
            [0.32, 1.18, side * 0.14],
            [0.27, 1.24, side * 0.34],
          ],
          0.013,
          m.frameBlack,
          20,
          10
        )
      );
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.13, 14), m.knurledGrip);
      grip.rotation.x = Math.PI / 2;
      grip.position.set(0.27, 1.24, side * 0.29);
      barG.add(grip);

      // Red anodized lock-on grip collars (harvested from `m03_bars`/`m04_bars`)
      [-0.06, 0.06].forEach((dz) => {
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.009, 12), m.candyRed);
        collar.rotation.x = Math.PI / 2;
        collar.position.set(0.27, 1.24, side * 0.29 + dz);
        barG.add(collar);
      });

      const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0175, 0.0175, 0.01, 10), m.cncBillet);
      endCap.rotation.x = Math.PI / 2;
      endCap.position.set(0.27, 1.24, side * 0.356);
      barG.add(endCap);

      const mc = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.02, 0.028), m.anodizedGunmetal);
      mc.position.set(masterCylX, masterCylY, side * masterCylZ);
      barG.add(mc);
      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.01, 0.09), m.anodizedGunmetal);
      lever.position.set(0.31, 1.225, side * 0.21);
      lever.rotation.y = side * 0.25;
      barG.add(lever);
    });
    barG.add(createTubeBetween([0.37, 1.01, -0.05], [0.37, 1.01, 0.05], 0.013, m.frameBlack));
    barG.add(createTubeBetween([0.31, 1.18, -0.14], [0.31, 1.18, 0.14], 0.01, m.frameBlack));
    if (isMx) {
      const barPad = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.18, 12), m.matteBlack);
      barPad.rotation.x = Math.PI / 2;
      barPad.position.set(0.31, 1.18, 0);
      barG.add(barPad);
    }

    const lcdBox = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.075, 0.095), m.matteBlack);
    lcdBox.position.set(0.35, 1.22, 0);
    lcdBox.rotation.z = -0.35;
    barG.add(lcdBox);
    const lcdFace = new THREE.Mesh(new THREE.PlaneGeometry(0.062, 0.082), m.lcdScreen);
    lcdFace.position.set(0.324, 1.229, 0);
    lcdFace.rotation.y = -Math.PI / 2;
    lcdFace.rotation.x = 0.35;
    barG.add(lcdFace);
  }

  // Right-hand master cylinder -> steering-axis headtube guide collar (joins `frameG` rear brake hose cleanly)
  barG.add(
    createCableHarness(
      [
        [masterCylX, masterCylY, masterCylZ],
        [0.355, 1.06, 0.135],
        [0.38, 0.9, 0.04],
      ],
      0.0036,
      m.matteBlack
    )
  );

  const barSteer = wrapPartSteerPivot(ctx, barG, [0, 0, 0], headPivot, headAxis, 1, 'bars');
  registerLabelAnchor(ctx, {
    id: 'm01_bars_lcd',
    partId: 'm01_bars',
    label: isCafe ? 'Cafe Tracker Bars & TFT' : 'Riser Bars & Lock-On Grips',
    detail: isCafe
      ? 'Low-swept tracker bars with red lock-on collars & low-profile TFT dash.'
      : 'High-rise crossbar handlebars with CNC stem, red lock-on collars & LCD dash.',
    category: 'Cockpit',
    targetObject: barSteer,
    localOffset: [0.35, isCafe ? 1.14 : 1.24, 0],
    leaderDir: [0.2, 1, 0],
  });
  ctx.registerPart(
    'm01_bars',
    isCafe ? 'Cafe Tracker Bars & Cockpit' : 'BMX/MX Riser Handlebars & LCD',
    'Cockpit',
    'Crossbar handlebars with CNC direct-mount stem, anodized red lock-on grip collars, master-cylinder brake levers, continuous brake whips, and digital dash.',
    barG,
    [0.16, 0.44, 0]
  );

  // 11. LED Headlamp (Caged Round + Y-DRL Halo, or MX Rectangular Rock-Guard Projector) & Tail Light
  const lightG = new THREE.Group();
  const hlExpG = new THREE.Group();
  const hlSteerG = new THREE.Group();
  hlExpG.add(hlSteerG);
  lightG.add(hlExpG);
  registerSteerableSubgroup(ctx, hlSteerG, headPivot, headAxis, 1, 'fork');
  registerSubgroupExplode(ctx, hlExpG, [0.46, 0.24, 0], 'macro');

  // Restrained headlamp diffuser (<= 1.35 emissive intensity, zero glare bloom)
  const scramblerLensMat = m.ledDiffuser.clone();
  scramblerLensMat.emissiveIntensity = Math.min(0.32, m.ledDiffuser.emissiveIntensity);
  if (isMx) {
    [-forkHalfW, forkHalfW].forEach((z) => {
      hlSteerG.add(createTubeBetween([0.424, 0.875, z], [0.535, 0.88, z * 0.6], 0.008, m.cncBillet, 8));
    });
    const hlHousing = createChamferedEnclosure(0.074, 0.056, 0.136, 0.01, m.frameBlack, {
      bevel: 0.004,
    });
    hlHousing.position.set(0.54, 0.88, 0);
    hlHousing.rotation.z = -0.22;
    hlSteerG.add(hlHousing);

    const hlLens = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.042, 0.12), scramblerLensMat);
    hlLens.position.set(0.578, 0.872, 0);
    hlLens.rotation.z = -0.22;
    hlSteerG.add(hlLens);
    ctx.addHeadlightLens(hlLens);

    [-0.015, 0, 0.015].forEach((dy) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.004, 0.14), m.cncBillet);
      bar.position.set(0.588 + dy * 0.22, 0.872 + dy, 0);
      bar.rotation.z = -0.22;
      hlSteerG.add(bar);
    });
    attachHeadlightBeam(ctx, hlSteerG, 0.605, 0.87, 0);
  } else {
    const hlHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082, 0.065, 0.1, 16),
      m.frameBlack
    );
    hlHousing.rotation.z = Math.PI / 2;
    hlHousing.position.set(0.56, 0.85, 0);
    hlHousing.castShadow = true;
    hlSteerG.add(hlHousing);

    const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.012, 16), scramblerLensMat);
    hlLens.rotation.z = Math.PI / 2;
    hlLens.position.set(0.612, 0.85, 0);
    hlSteerG.add(hlLens);
    ctx.addHeadlightLens(hlLens);

    // Y-DRL halo bezel insert harvested from `m03_lights`
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.0042, 6, 16), scramblerLensMat);
    haloRing.rotation.y = Math.PI / 2;
    haloRing.position.set(0.619, 0.85, 0);
    hlSteerG.add(haloRing);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      const yBar = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.064, 0.008), m.matteBlack);
      yBar.position.set(0.621, 0.85 + Math.sin(a) * 0.029, Math.cos(a) * 0.029);
      yBar.rotation.x = -a + Math.PI / 2;
      hlSteerG.add(yBar);
    }

    const hlVisor = new THREE.Mesh(
      new THREE.TorusGeometry(0.078, 0.006, 6, 16),
      m.smokedPolycarbonate
    );
    hlVisor.rotation.y = Math.PI / 2;
    hlVisor.position.set(0.617, 0.85, 0);
    hlSteerG.add(hlVisor);

    for (let i = -2; i <= 2; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.006, 0.15), m.matteBlack);
      bar.position.set(0.627, 0.85 + i * 0.026, 0);
      hlSteerG.add(bar);
    }
    [-forkHalfW, forkHalfW].forEach((z) => {
      hlSteerG.add(createTubeBetween([0.434, 0.85, z], [0.54, 0.85, z * 0.65], 0.008, m.frameBlack));
    });
    attachHeadlightBeam(ctx, hlSteerG, 0.635, 0.85, 0);
  }

  const tlExpG = new THREE.Group();
  lightG.add(tlExpG);
  registerSubgroupExplode(ctx, tlExpG, [-0.44, 0.22, 0], 'macro');

  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  // Anchored squarely to rear grab loop at x = -0.835, y = 0.798
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.028, 0.11), tlMat);
  tl.position.set(-0.842, 0.795, 0);
  tlExpG.add(tl);
  ctx.addTaillightLens(tl);

  registerLabelAnchor(ctx, {
    id: 'm01_lights_part',
    partId: 'm01_lights',
    tier: 'part',
    label: isMx ? 'MX Rock-Guard Headlamp & Tail' : 'Y-DRL Caged Headlamp & Tail',
    category: 'Lighting',
    targetObject: hlSteerG,
    localOffset: [0.6, 0.85, 0],
    leaderDir: [0.9, 0.4, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm01_lights_tl',
    partId: 'm01_lights',
    label: 'Rear LED Brake Light',
    detail: 'Integrated grab-loop rear brake and tail lamp bar.',
    category: 'Lighting',
    targetObject: tlExpG,
    localOffset: [-0.84, 0.795, 0],
    leaderDir: [-0.9, 0.4, 0],
  });

  ctx.registerPart(
    'm01_lights',
    isMx ? 'MX Rectangular Headlamp & Tail Light' : 'Y-DRL Caged LED Headlamp & Tail Light',
    'Lighting',
    isMx
      ? 'Compact rectangular high-output LED trail headlamp with billet rock-guard grille bars and rear grab-loop LED brake light.'
      : 'High-lumen round LED headlamp blending a protective steel cage with a 3-spoke Y-DRL halo insert and rear grab-loop brake light.',
    lightG,
    [0, 0, 0]
  );

  // 12. Drivetrain (7-Speed Pedal Assembly, or Mid-Frame Billet MX Pegs in `mx_trail` trim)
  if (isMx) {
    const mxPegG = new THREE.Group();
    [-1, 1].forEach((side) => {
      const brk = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.032, 0.026), m.cncBillet);
      brk.position.set(-0.18, 0.33, side * 0.104);
      mxPegG.add(brk);
      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.09, 12), m.knurledGrip);
      peg.rotation.x = Math.PI / 2;
      peg.position.set(-0.18, 0.33, side * 0.156);
      peg.castShadow = true;
      mxPegG.add(peg);
      const capEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 10), m.cncBillet);
      capEnd.rotation.x = Math.PI / 2;
      capEnd.position.set(-0.18, 0.33, side * 0.203);
      mxPegG.add(capEnd);
    });
    const bbCap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.152, 14), m.anodizedGunmetal);
    bbCap.rotation.x = Math.PI / 2;
    bbCap.position.set(-0.18, 0.33, 0);
    mxPegG.add(bbCap);

    ctx.registerPart(
      'm01_drivetrain',
      'MX Mid-Frame Footpegs (Chainless)',
      'Drivetrain',
      'Knurled CNC billet mid-frame moto footpegs replacing pedals & chain for aggressive standing trail control.',
      mxPegG,
      [0, -0.14, 0.34]
    );
  } else {
    const dtG = buildDrivetrainAssembly(ctx, [-0.18, 0.33, 0], [rearAxle[0], rearAxle[1], 0], 0.115, 'm01_drivetrain');
    ctx.registerPart(
      'm01_drivetrain',
      '7-Speed Crankset & Chain',
      'Drivetrain',
      '48T alloy chainring with protective bash guard, closed-loop roller chain, BB spindle, rear 7-speed derailleur, and platform pedals.',
      dtG,
      [0, -0.14, 0.34]
    );
  }

  // 13. Fenders & Grounded Kickstand (Standard mudguards, or High-Mount MX Beak Fender in `mx_trail`)
  const accG = new THREE.Group();
  const ffExpG = new THREE.Group();
  const frontFenderSteer = new THREE.Group();
  ffExpG.add(frontFenderSteer);
  accG.add(ffExpG);
  registerSteerableSubgroup(ctx, frontFenderSteer, headPivot, headAxis, 1, 'fork');
  registerSubgroupExplode(ctx, ffExpG, [0.46, 0.26, 0], 'macro');

  if (isMx) {
    // High-mount tapered motocross beak fender anchored flush onto lower triple clamp front face
    const beakHull = createLoftedHull(
      [
        { x: 0.495, points: roundedSectionYZ(0.768, 0, 0.007, 0.056, 0.005, 2) },
        { x: 0.565, points: roundedSectionYZ(0.788, 0, 0.01, 0.068, 0.007, 2) },
        { x: 0.68, points: roundedSectionYZ(0.79, 0, 0.009, 0.062, 0.006, 2) },
        { x: 0.78, points: roundedSectionYZ(0.768, 0, 0.007, 0.046, 0.005, 2) },
        { x: 0.865, points: roundedSectionYZ(0.74, 0, 0.005, 0.028, 0.004, 2) },
      ],
      true,
      m.matteBlack
    );
    frontFenderSteer.add(beakHull);
    [-0.032, 0.032].forEach((z) => {
      frontFenderSteer.add(createTubeBetween([0.488, 0.77, z], [0.51, 0.768, z], 0.006, m.cncBillet, 8));
    });
    const beakPad = createChamferedEnclosure(0.034, 0.01, 0.084, 0.004, m.cncBillet, { bevel: 0.002 });
    beakPad.position.set(0.498, 0.764, 0);
    frontFenderSteer.add(beakPad);
  } else {
    frontFenderSteer.add(
      createFenderArc(
        frontAxle[0],
        frontAxle[1],
        0.356,
        0.136,
        Math.PI * 0.36,
        Math.PI * 0.68,
        m.matteBlack
      )
    );
    const fCrownPad = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.014, 0.024), m.cncBillet);
    fCrownPad.position.set(archPt[0] + 0.008, archPt[1] - 0.022, 0);
    fCrownPad.rotation.z = archEarTilt;
    frontFenderSteer.add(fCrownPad);
  }

  const rfExpG = new THREE.Group();
  accG.add(rfExpG);
  registerSubgroupExplode(ctx, rfExpG, [-0.46, 0.26, 0], 'macro');
  rfExpG.add(
    createFenderArc(
      rearAxle[0],
      rearAxle[1],
      0.356,
      0.136,
      Math.PI * 0.28,
      Math.PI * 0.94,
      m.matteBlack
    )
  );
  const stayAng = Math.PI * 0.77;
  const stayCos = Math.cos(stayAng);
  const staySin = Math.sin(stayAng);
  [-1, 1].forEach((s) => {
    rfExpG.add(
      createCurvedTube(
        [
          [rearAxle[0], rearAxle[1], s * 0.114],
          [rearAxle[0] + 0.21 * stayCos, rearAxle[1] + 0.21 * staySin, s * 0.115],
          [rearAxle[0] + 0.362 * stayCos, rearAxle[1] + 0.362 * staySin, s * 0.112],
          [rearAxle[0] + 0.356 * stayCos, rearAxle[1] + 0.356 * staySin, s * 0.068],
        ],
        0.006,
        m.frameBlack,
        18,
        8
      )
    );
  });

  // Grounded side kickstand seated on y = 0.000
  const standExpG = new THREE.Group();
  accG.add(standExpG);
  registerSubgroupExplode(ctx, standExpG, [-0.08, -0.06, -0.24], 'macro');
  standExpG.add(createTubeBetween([-0.24, 0.31, -0.096], [-0.42, 0.012, -0.22], 0.011, m.frameBlack));
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.01, 0.036), m.matteBlack);
  foot.position.set(-0.42, 0.005, -0.22);
  standExpG.add(foot);

  registerLabelAnchor(ctx, {
    id: 'm01_fenders_part',
    partId: 'm01_fenders',
    tier: 'part',
    label: isMx ? 'MX Beak Fender & Kickstand' : 'Full-Coverage Fenders & Kickstand',
    category: 'Accessories',
    targetObject: frontFenderSteer,
    localOffset: [isMx ? 0.68 : frontAxle[0] - 0.1, isMx ? 0.8 : frontAxle[1] + 0.35, 0],
    leaderDir: [0.6, 0.8, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm01_fenders_stand',
    partId: 'm01_fenders',
    label: 'Side Parking Kickstand',
    detail: 'Grounded left-side kickstand with flat base foot.',
    category: 'Accessories',
    targetObject: standExpG,
    localOffset: [-0.36, 0.12, -0.18],
    leaderDir: [-0.2, -0.8, -0.6],
  });

  ctx.registerPart(
    'm01_fenders',
    isMx ? 'High MX Beak Fender & Kickstand' : 'Full-Coverage Fenders & Kickstand',
    'Accessories',
    isMx
      ? 'Tapered high-clearance motocross front beak fender bolted to the lower triple clamp, rear steel mudguard, and grounded kickstand.'
      : 'Watertight beveled steel front and rear fat-tire mudguards paired with a grounded heavy-duty side kickstand.',
    accG,
    [0, 0, 0]
  );

  // 14. Optional Cafe Cargo Laser-Cut Slotted Tail Basket (`m03_basket` harvest, `cafe_cargo` trim only)
  if (isCafe) {
    const basketG = new THREE.Group();
    const bCenterX = ctx.twoSeaterMode ? -0.87 : -0.685;
    const bBaseY = 0.838;
    const bHalfLen = 0.11;
    const bHalfW = 0.088;
    const bH = 0.11;

    const sideOuter: Array<[number, number]> = [
      [-bHalfLen, 0],
      [bHalfLen, 0],
      [bHalfLen + 0.015, bH],
      [-bHalfLen - 0.015, bH],
    ];
    const sideHoles: Array<Array<[number, number]>> = [
      makeSlot(0, 0.08, 0.085, 0.011),
      makeSlot(0, 0.048, 0.08, 0.011),
      makeSlot(0, 0.018, 0.072, 0.01),
    ];

    [-bHalfW, bHalfW].forEach((z) => {
      const panel = createTrussPlateWithCutouts(sideOuter, sideHoles, 0.006, m.anodizedGunmetal);
      panel.position.set(bCenterX, bBaseY, z);
      basketG.add(panel);
      // Perimeter tubes (lean 6-seg)
      basketG.add(createTubeBetween([bCenterX - bHalfLen, bBaseY, z], [bCenterX + bHalfLen, bBaseY, z], 0.007, m.frameBlack, 6));
      basketG.add(createTubeBetween([bCenterX - bHalfLen - 0.015, bBaseY + bH, z], [bCenterX + bHalfLen + 0.015, bBaseY + bH, z], 0.007, m.frameBlack, 6));
      basketG.add(createTubeBetween([bCenterX - bHalfLen, bBaseY, z], [bCenterX - bHalfLen - 0.015, bBaseY + bH, z], 0.007, m.frameBlack, 6));
      basketG.add(createTubeBetween([bCenterX + bHalfLen, bBaseY, z], [bCenterX + bHalfLen + 0.015, bBaseY + bH, z], 0.007, m.frameBlack, 6));
      // Vertical stanchions bolting basket solidly onto top frame rails / grab loop
      const railAnchorZ = z > 0 ? 0.096 : -0.096;
      const rearAnchorX = ctx.twoSeaterMode ? -0.78 : bCenterX - 0.055;
      const fwdAnchorX = ctx.twoSeaterMode ? -0.74 : bCenterX + 0.06;
      basketG.add(createTubeBetween([rearAnchorX, 0.808, railAnchorZ], [bCenterX - 0.06, bBaseY, z], 0.0075, m.cncBillet, 6));
      basketG.add(createTubeBetween([fwdAnchorX, 0.81, railAnchorZ], [bCenterX + 0.06, bBaseY, z], 0.0075, m.cncBillet, 6));
    });
    // Cross bars & slotted floor pan
    basketG.add(createTubeBetween([bCenterX - bHalfLen - 0.015, bBaseY + bH, -bHalfW], [bCenterX - bHalfLen - 0.015, bBaseY + bH, bHalfW], 0.007, m.frameBlack, 6));
    basketG.add(createTubeBetween([bCenterX + bHalfLen + 0.015, bBaseY + bH, -bHalfW], [bCenterX + bHalfLen + 0.015, bBaseY + bH, bHalfW], 0.007, m.frameBlack, 6));

    const floorPlate = createTrussPlateWithCutouts(
      [
        [-bHalfLen, -bHalfW],
        [bHalfLen, -bHalfW],
        [bHalfLen, bHalfW],
        [-bHalfLen, bHalfW],
      ],
      [makeSlot(0, -0.04, 0.072, 0.011), makeSlot(0, 0.0, 0.072, 0.011), makeSlot(0, 0.04, 0.072, 0.011)],
      0.007,
      m.frameBlack
    );
    floorPlate.rotation.x = Math.PI / 2;
    floorPlate.position.set(bCenterX, bBaseY + 0.003, 0);
    basketG.add(floorPlate);

    registerLabelAnchor(ctx, {
      id: 'm01_basket_cage',
      partId: 'm01_basket',
      label: 'Slotted Tail Cargo Basket',
      detail: 'Laser-cut slotted steel rear carrier basket mounted atop the truss frame.',
      category: 'Accessories',
      targetObject: basketG,
      localOffset: [bCenterX, bBaseY + bH, bHalfW],
      leaderDir: [-0.3, 0.8, 0.6],
    });
    ctx.registerPart(
      'm01_basket',
      'Slotted Tail Cargo Basket',
      'Accessories',
      'Welded tubular frame rear cargo basket with laser-cut slotted steel side walls and perforated floor pan harvested from the retired cafe moped.',
      basketG,
      [-0.36, 0.34, 0]
    );
  }
}
