import * as THREE from 'three';
import {
  attachHeadlightBeam,
  buildDrivetrainAssembly,
  createCableHarness,
  createChamferedEnclosure,
  createCoilShock,
  createCurvedTube,
  createFatWheel,
  createFenderArc,
  createHardwareFasteners,
  createHydraulicCaliper,
  createLeatherToolRoll,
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
function roundedLoopYZ(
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

export function buildBigniuChopper(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const frontAxle: Vec3Tuple = [0.76, 0.33, 0];
  const rearAxle: Vec3Tuple = [-0.66, 0.32, 0];
  const headPivot: Vec3Tuple = [0.43, 0.77, 0];
  const headAxis: Vec3Tuple = [-0.09, 0.2, 0];

  // 1. Sweeping Matte-Black Open-Cradle Chopper Frame (powered by rear structural battery wheel)
  const frameG = new THREE.Group();
  frameG.add(createTubeBetween([0.34, 0.97, 0], [0.43, 0.77, 0], 0.03, m.frameBlack, 16));
  frameG.add(
    createCurvedTube(
      [
        [0.41, 0.82, 0],
        [0.36, 0.56, 0],
        [0.24, 0.24, 0],
        [-0.28, 0.24, 0],
      ],
      0.03,
      m.frameBlack,
      20,
      10
    )
  );
  [-0.088, 0.088].forEach((z) => {
    frameG.add(
      createCurvedTube(
        [
          [0.37, 0.86, z * 0.32],
          [0.06, 0.74, z * 0.92],
          [-0.24, 0.68, z],
          [-0.64, 0.692, z],
        ],
        0.017,
        m.frameBlack,
        16,
        8
      )
    );
    frameG.add(createTubeBetween([-0.24, 0.25, z * 0.96], [-0.24, 0.68, z], 0.015, m.frameBlack, 10, false));
  });
  frameG.add(createTubeBetween([-0.64, 0.692, -0.088], [-0.64, 0.692, 0.088], 0.015, m.frameBlack, 10, false));

  const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.136, 18), m.frameBlack);
  bb.rotation.x = Math.PI / 2;
  bb.position.set(-0.01, 0.26, 0);
  frameG.add(bb);

  registerLabelAnchor(ctx, {
    id: 'm02_frame_headtube',
    partId: 'm02_frame',
    label: 'Raked Headtube',
    detail: 'Steerer neck welded into the sweeping chopper frame.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.39, 0.87, 0],
    leaderDir: [0.6, 0.8, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_frame_downtube',
    partId: 'm02_frame',
    label: 'Curved Open Downtube',
    detail: 'Hydroformed sweeping cruiser downtube forming the open battery-free cradle.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.34, 0.5, 0],
    leaderDir: [0.7, -0.3, 0.5],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_frame_backbone',
    partId: 'm02_frame',
    label: 'Twin Backbone Rails',
    detail: 'Parallel contoured upper frame rails supporting tank and overhanging saddle.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [-0.08, 0.71, 0.088],
    leaderDir: [0, 0.5, 0.9],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_frame_bb',
    partId: 'm02_frame',
    label: 'Bottom Bracket Shell',
    detail: 'Precision threaded BB housing at the low cruiser cradle apex.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [-0.01, 0.26, 0],
    leaderDir: [0.2, -0.9, 0.4],
  });

  ctx.registerPart(
    'm02_frame',
    'Open-Cradle Sweeping Chopper Frame',
    'Chassis',
    'Hydroformed matte-black open-triangle cruiser-chopper chassis with curved downtube and twin-rail spine (battery integrated inside the rear structural hub wheel).',
    frameG,
    [0, 0.06, 0],
    {
      m02_tank: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m02_seat: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m02_fork: { maxSocketOverlap: 0.04, alignmentTolerance: 0.06, slideAxis: [0.42, -0.9, 0] },
      m02_swingarm: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m02_drivetrain: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m02_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
      m02_sissybar: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
    }
  );

  // 2. Curved Chopper Swingarm & Routed Rear Brake Hose
  const swingG = new THREE.Group();
  const piv = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.21, 14), m.frameBlack);
  piv.rotation.x = Math.PI / 2;
  piv.position.set(-0.26, 0.25, 0);
  swingG.add(piv);

  [-0.114, 0.114].forEach((z) => {
    swingG.add(
      createCurvedTube(
        [
          [-0.26, 0.25, z * 0.88],
          [-0.46, 0.27, z],
          [rearAxle[0], rearAxle[1], z],
        ],
        0.016,
        m.frameBlack,
        16,
        10
      )
    );
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.052, 0.014), m.anodizedGunmetal);
    drop.position.set(rearAxle[0], rearAxle[1], z);
    swingG.add(drop);
  });
  const rCal = createHydraulicCaliper(m.anodizedGunmetal, m.cncBillet);
  rCal.position.set(rearAxle[0] + 0.058, rearAxle[1] + 0.08, -0.074);
  rCal.rotation.z = Math.atan2(0.08, 0.058) - Math.PI / 2;
  swingG.add(rCal);

  // CNC billet IS rear caliper mounting bracket anchoring caliper cleanly to left swingarm
  swingG.add(
    createTubeBetween(
      [rearAxle[0] + 0.018, rearAxle[1] - 0.002, -0.114],
      [rearAxle[0] + 0.058, rearAxle[1] + 0.076, -0.085],
      0.0075,
      m.cncBillet,
      8,
      false
    )
  );

  swingG.add(
    createCableHarness(
      [
        [-0.24, 0.27, -0.105],
        [-0.44, 0.295, -0.116],
        [-0.58, 0.35, -0.1],
        [rearAxle[0] + 0.068, rearAxle[1] + 0.096, -0.074],
      ],
      0.0036,
      m.matteBlack,
      [[-0.44, 0.295, -0.116]],
      m.chrome
    )
  );

  registerLabelAnchor(ctx, {
    id: 'm02_swingarm_arms',
    partId: 'm02_swingarm',
    label: 'Contoured Swingarm',
    detail: 'Curved dual rear arms linking frame pivot to rear dropouts.',
    category: 'Chassis',
    targetObject: swingG,
    localOffset: [-0.46, 0.27, 0.114],
    leaderDir: [-0.4, -0.6, 0.7],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_swingarm_caliper',
    partId: 'm02_swingarm',
    label: 'Rear Hydraulic Caliper',
    detail: 'Left-side dual-piston rear brake caliper with routed hose.',
    category: 'Chassis',
    targetObject: swingG,
    localOffset: [rearAxle[0] + 0.058, rearAxle[1] + 0.08, -0.074],
    leaderDir: [-0.3, 0.4, -0.9],
  });

  ctx.registerPart(
    'm02_swingarm',
    'Curved Chopper Swingarm',
    'Chassis',
    'Contoured matte-black rear swingarm with routed hydraulic brake line linking the low cruiser cradle to the rear hub motor axle.',
    swingG,
    [-0.3, -0.12, 0],
    {
      m02_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m02_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
      m02_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 3. Sculpted Metallic Candy-Red Teardrop Tank (seated flush & parallel along the sloping twin backbone rails)
  const tankG = new THREE.Group();
  const tkMesh = createLoftedHull(
    [
      { x: -0.19, points: roundedLoopYZ(0.712, 0, 0.028, 0.072, 0.018, 2) },
      { x: -0.08, points: roundedLoopYZ(0.755, 0, 0.053, 0.104, 0.032, 2) },
      { x: 0.04, points: roundedLoopYZ(0.814, 0, 0.078, 0.122, 0.046, 2) },
      { x: 0.16, points: roundedLoopYZ(0.86, 0, 0.086, 0.122, 0.048, 2) },
      { x: 0.26, points: roundedLoopYZ(0.876, 0, 0.066, 0.098, 0.038, 2) },
      { x: 0.33, points: roundedLoopYZ(0.872, 0, 0.036, 0.062, 0.022, 2) },
      { x: 0.355, points: roundedLoopYZ(0.868, 0, 0.022, 0.048, 0.015, 2) },
    ],
    true,
    m.candyRed
  );
  tkMesh.updateMatrixWorld(true);
  tankG.add(tkMesh);
  // White-labeled smooth candy-red tank (zero third-party decals or logos)

  // Hinged top tank filler / glovebox hatch
  const tankHatchPivot = new THREE.Group();
  tankG.add(tankHatchPivot);

  // Tank saddle mounting tabs anchored at exact twin-rail centerlines (front x=0.24, mid x=-0.08, tail x=-0.175)
  [-1, 1].forEach((side) => {
    tankG.add(createTubeBetween([0.24, 0.807, side * 0.053], [0.24, 0.828, side * 0.049], 0.0075, m.frameBlack, 8, false));
    tankG.add(createTubeBetween([-0.08, 0.704, side * 0.087], [-0.08, 0.728, side * 0.08], 0.0075, m.frameBlack, 8, false));
    tankG.add(createTubeBetween([-0.175, 0.687, side * 0.088], [-0.175, 0.704, side * 0.06], 0.007, m.frameBlack, 8, false));
  });

  // Knurled chrome filler cap seated flush on peak tank crown (slope ~ -0.04 rad)
  const fillerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.014, 16), m.cncBillet);
  fillerBase.position.set(0.195, 0.944, 0);
  fillerBase.rotation.z = -0.04;
  tankHatchPivot.add(fillerBase);

  const fillerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.033, 0.014, 16), m.chrome);
  fillerCap.position.set(0.196, 0.956, 0);
  fillerCap.rotation.z = -0.04;
  tankHatchPivot.add(fillerCap);

  registerCompartmentSubgroup(ctx, {
    id: 'm02_tank_hatch',
    partId: 'm02_tank',
    label: 'Tank Hatch',
    group: tankHatchPivot,
    pivotLocal: [0.255, 0.938, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 65,
    motionType: 'hinge',
  });

  registerLabelAnchor(ctx, {
    id: 'm02_tank_shell',
    partId: 'm02_tank',
    label: 'Candy-Red Teardrop Shell',
    detail: 'Lofted metallic candy-red teardrop chopper tank seated flush on twin rails.',
    category: 'Bodywork',
    targetObject: tankG,
    localOffset: [0.08, 0.85, 0.11],
    leaderDir: [0.2, 0.7, 0.7],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_tank_filler',
    partId: 'm02_tank',
    label: 'Hinged Chrome Filler Hatch',
    detail: 'Articulated billet-collared filler cap opening 65°.',
    category: 'Bodywork',
    targetObject: tankHatchPivot,
    localOffset: [0.196, 0.96, 0],
    leaderDir: [0.3, 1, 0],
  });

  ctx.registerPart(
    'm02_tank',
    'Candy-Red Neutral Teardrop Tank',
    'Bodywork',
    'Sculpted lofted metallic candy-red teardrop chopper tank with billet-collared chrome filler cap and conformal Neutral decals.',
    tankG,
    [0.16, 0.42, 0]
  );

  // 4 & 5. Extended Overhanging Chopper Saddle (Past Rear Wheel Above Fender) & Handlebar-Height MOLLE Sissy Bar
  const seatG = new THREE.Group();
  const sMesh = createLoftedHull(
    [
      { x: -1.06, points: roundedLoopYZ(0.772, 0, 0.032, 0.102, 0.022, 2) },
      { x: -0.96, points: roundedLoopYZ(0.762, 0, 0.036, 0.114, 0.024, 2) },
      { x: -0.82, points: roundedLoopYZ(0.746, 0, 0.036, 0.122, 0.024, 2) },
      { x: -0.66, points: roundedLoopYZ(0.73, 0, 0.034, 0.126, 0.024, 2) },
      { x: -0.52, points: roundedLoopYZ(0.706, 0, 0.036, 0.134, 0.026, 2) },
      { x: -0.36, points: roundedLoopYZ(0.698, 0, 0.034, 0.126, 0.024, 2) },
      { x: -0.22, points: roundedLoopYZ(0.708, 0, 0.028, 0.082, 0.02, 2) },
    ],
    true,
    m.stitchLeather
  );
  seatG.add(sMesh);

  // Candy-red perimeter contrast piping seated flush onto the lofted saddle outer contour (wraps cleanly around rear tail)
  seatG.add(
    createCurvedTube(
      [
        [-0.228, 0.692, -0.077],
        [-0.36, 0.68, -0.119],
        [-0.44, 0.682, -0.124],
        [-0.52, 0.686, -0.126],
        [-0.66, 0.71, -0.12],
        [-0.82, 0.724, -0.116],
        [-0.96, 0.74, -0.108],
        [-1.055, 0.753, -0.095],
        [-1.058, 0.753, -0.07],
        [-1.059, 0.753, 0],
        [-1.058, 0.753, 0.07],
        [-1.055, 0.753, 0.095],
        [-0.96, 0.74, 0.108],
        [-0.82, 0.724, 0.116],
        [-0.66, 0.71, 0.12],
        [-0.52, 0.686, 0.126],
        [-0.44, 0.682, 0.124],
        [-0.36, 0.68, 0.119],
        [-0.228, 0.692, 0.077],
      ],
      0.0045,
      m.candyRed,
      44,
      6
    )
  );

  [-1, 1].forEach((side) => {
    // Twin cantilevered matte-black under-seat support rails sweeping cleanly above rear crossbar & candy-red fender
    seatG.add(
      createCurvedTube(
        [
          [-0.32, 0.684, side * 0.088],
          [-0.5, 0.69, side * 0.088],
          [-0.64, 0.698, side * 0.088],
          [-0.82, 0.718, side * 0.088],
          [-1.02, 0.746, side * 0.088],
        ],
        0.0125,
        m.frameBlack,
        18,
        8
      )
    );

    // Gusset posts anchoring cantilevered seat rails solidly onto raised main frame rails
    seatG.add(createTubeBetween([-0.64, 0.692, side * 0.088], [-0.64, 0.71, side * 0.088], 0.011, m.frameBlack, 8, false));
    seatG.add(createTubeBetween([-0.5, 0.684, side * 0.088], [-0.5, 0.698, side * 0.088], 0.01, m.frameBlack, 8, false));

    // In 2P Extended mode, add fold-out rear passenger footpegs anchored cleanly from raised rear frame rail to rear dropout
    if (ctx.twoSeaterMode) {
      seatG.add(createTubeBetween([-0.64, 0.692, side * 0.088], [-0.65, 0.34, side * 0.116], 0.01, m.frameBlack, 8, false));
      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.076, 12), m.knurledGrip);
      peg.rotation.x = Math.PI / 2;
      peg.position.set(-0.65, 0.34, side * 0.146);
      seatG.add(peg);
    }
  });
  // Transverse structural cross-braces under overhanging seat tail
  seatG.add(createTubeBetween([-0.82, 0.718, -0.088], [-0.82, 0.718, 0.088], 0.011, m.frameBlack, 8, false));
  seatG.add(createTubeBetween([-1.02, 0.746, -0.088], [-1.02, 0.746, 0.088], 0.012, m.frameBlack, 8, false));

  registerLabelAnchor(ctx, {
    id: 'm02_seat_cushion',
    partId: 'm02_seat',
    label: 'Overhanging Quilted Saddle',
    detail: 'Diamond-quilted cruiser saddle overhanging past the rear wheel above the fender.',
    category: 'Bodywork',
    targetObject: seatG,
    localOffset: [-0.66, 0.765, 0],
    leaderDir: [0, 1, 0.3],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_seat_rails',
    partId: 'm02_seat',
    label: 'Cantilever Seat Rails',
    detail: 'Twin tubular under-seat truss rails clearing the candy-red rear fender.',
    category: 'Bodywork',
    targetObject: seatG,
    localOffset: [-0.88, 0.71, 0.088],
    leaderDir: [-0.4, -0.3, 0.9],
  });

  ctx.registerPart(
    'm02_seat',
    ctx.twoSeaterMode
      ? 'Extended Overhang 2P Chopper Saddle'
      : 'Extended Overhang Chopper Saddle',
    'Bodywork',
    'Extended diamond-quilted King-and-Queen cruiser saddle cantilevered cleanly past the rear wheel above the candy-red fender with twin under-seat support rails and contrast piping.',
    seatG,
    [-0.16, 0.4, 0],
    {
      m02_frame: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
    }
  );

  // Tall Handlebar-Height FOLD-DOWN Chopper Sissy Bar (top y = 1.34m matching ape-hangers) with Tactical MOLLE Panel & 3D MOLLE Loops
  const sissyG = new THREE.Group();
  const sissyAngle = Math.atan2(0.135, 0.595); // ~12.8 deg classic chopper rear rake
  const foldPivotY = 0.815;

  // Stationary CNC billet folding hinge brackets & quick-release lock pins anchored solidly to rear frame & seat rail
  [-1, 1].forEach((side) => {
    const zSide = side * 0.092;
    // Lower under-seat truss from raised rear frame crossbar cleanly above fender to hinge pedestal
    sissyG.add(createTubeBetween([-0.64, 0.696, side * 0.088], [-1.0, 0.746, zSide], 0.011, m.frameBlack, 8, false));
    sissyG.add(createTubeBetween([-1.0, 0.746, zSide], [-1.0, foldPivotY, zSide], 0.014, m.anodizedGunmetal, 10, false));

    // Machined billet dual-ear folding hinge clevis block
    const clevis = createChamferedEnclosure(0.036, 0.042, 0.032, 0.008, m.cncBillet, { bevel: 0.003 });
    clevis.position.set(-1.0, foldPivotY, zSide);
    sissyG.add(clevis);

    // Slotted folding-detent quadrant cheek plate on outer face
    const quadrant = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.006, 14, 1, false, 0, Math.PI), m.anodizedGunmetal);
    quadrant.rotation.x = Math.PI / 2;
    quadrant.position.set(-1.0, foldPivotY, zSide + side * 0.018);
    sissyG.add(quadrant);

    // Red anodized spring-loaded quick-release lock pull-pin knob
    const lockPin = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.022, 12), m.redAnodized);
    lockPin.rotation.x = Math.PI / 2;
    lockPin.position.set(-0.986, foldPivotY - 0.018, zSide + side * 0.026);
    sissyG.add(lockPin);
  });
  // Transverse billet hinge pivot pin shaft spanning left-to-right clevises
  sissyG.add(createTubeBetween([-1.0, foldPivotY, -0.114], [-1.0, foldPivotY, 0.114], 0.0085, m.chrome, 10));

  // Articulated folding backrest assembly (folds 96° forward onto overhanging seat -> flat tactical MOLLE cargo deck!)
  const sissyFoldPivot = new THREE.Group();
  sissyG.add(sissyFoldPivot);

  // Continuous heavy tubular chopper uprights rising straight from hinge knuckles to handlebar height (y = 1.34m)
  sissyFoldPivot.add(
    createCurvedTube(
      [
        [-1.0, foldPivotY, -0.092],
        [-1.045, 0.96, -0.092],
        [-1.092, 1.15, -0.092],
        [-1.118, 1.265, -0.09],
        [-1.132, 1.325, -0.048],
        [-1.14, 1.34, 0],
        [-1.132, 1.325, 0.048],
        [-1.118, 1.265, 0.09],
        [-1.092, 1.15, 0.092],
        [-1.045, 0.96, 0.092],
        [-1.0, foldPivotY, 0.092],
      ],
      0.013,
      m.frameBlack,
      34,
      8
    )
  );

  // Structural horizontal tie bars spanning left-to-right folding uprights
  [0.85, 1.04, 1.24].forEach((hy) => {
    const hx = -1.0 - ((hy - foldPivotY) / (1.34 - foldPivotY)) * 0.14;
    sissyFoldPivot.add(createTubeBetween([hx, hy, -0.088], [hx, hy, 0.088], 0.009, m.frameBlack, 8, false));
  });

  // Coplanar tall backrest assembly aligned precisely along the 12.8° sissybar rake
  const sissyRackG = new THREE.Group();
  sissyRackG.position.set(-1.067, 1.048, 0);
  sissyRackG.rotation.z = sissyAngle;
  sissyFoldPivot.add(sissyRackG);

  // 1. Tall Rider-Facing Diamond-Quilted Backrest Cushion (+X side) with candy-red perimeter accent
  const padMesh = createChamferedEnclosure(0.036, 0.42, 0.166, 0.016, m.stitchLeather, {
    bevel: 0.007,
  });
  padMesh.position.set(0.022, 0.0, 0);
  sissyRackG.add(padMesh);

  const padTrim = createChamferedEnclosure(0.012, 0.43, 0.174, 0.014, m.candyRed, {
    bevel: 0.003,
  });
  padTrim.position.set(0.006, 0.0, 0);
  sissyRackG.add(padTrim);

  // 2. Laser-Cut Anodized Gunmetal Tactical MOLLE / PALS Slotted Backplate (-X rear face)
  const molleRows = 6;
  const molleCols = 4;
  const molleHoles: Array<Array<[number, number]>> = [];
  for (let r = 0; r < molleRows; r++) {
    const ry = -0.175 + r * 0.07;
    for (let c = 0; c < molleCols; c++) {
      const cx = -0.058 + c * 0.0387;
      const hw = 0.0135;
      const hh = 0.011;
      molleHoles.push([
        [cx - hw, ry - hh],
        [cx + hw, ry - hh],
        [cx + hw, ry + hh],
        [cx - hw, ry + hh],
      ]);
    }
  }
  const mollePlate = createTrussPlateWithCutouts(
    [
      [-0.084, -0.22],
      [0.084, -0.22],
      [0.084, 0.22],
      [-0.084, 0.22],
    ],
    molleHoles,
    0.008,
    m.anodizedGunmetal
  );
  mollePlate.rotation.y = Math.PI / 2;
  mollePlate.position.set(-0.006, 0, 0);
  sissyRackG.add(mollePlate);

  // 3. Genuine 3D Raised Stitched MOLLE Webbing Loops (6 PALS rows x 4 loops = 24 rear loops + 8 side loops)
  const molleLoopCount = molleRows * molleCols + 8; // 24 rear + 4 left + 4 right
  const loopBridgeGeo = new THREE.BoxGeometry(0.005, 0.024, 0.031);
  const loopBridgeInst = new THREE.InstancedMesh(loopBridgeGeo, m.matteBlack, molleLoopCount);
  loopBridgeInst.castShadow = true;

  const stitchGeo = new THREE.BoxGeometry(0.012, 0.025, 0.0055);
  const stitchCount = molleRows * (molleCols + 1) + 16; // bar-tack ribs separating every loop
  const stitchInst = new THREE.InstancedMesh(stitchGeo, m.candyRed, stitchCount);

  const molleDummy = new THREE.Object3D();
  let lIdx = 0;
  let sIdx = 0;

  // Rear face 6x4 PALS webbing rows
  for (let r = 0; r < molleRows; r++) {
    const ry = -0.175 + r * 0.07;
    // Continuous flat backing webbing ribbon flush on the MOLLE plate
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.024, 0.168), m.darkGrayPod);
    ribbon.position.set(-0.0115, ry, 0);
    sissyRackG.add(ribbon);

    for (let c = 0; c < molleCols; c++) {
      const cz = -0.058 + c * 0.0387;
      molleDummy.position.set(-0.0195, ry, cz);
      molleDummy.rotation.set(0, 0, 0);
      molleDummy.scale.set(1, 1, 1);
      molleDummy.updateMatrix();
      loopBridgeInst.setMatrixAt(lIdx++, molleDummy.matrix);
    }
    // 5 vertical bar-tack stitch ribs anchoring the 4 distinct loops on each row
    for (let b = 0; b <= molleCols; b++) {
      const bz = -0.0774 + b * 0.0387;
      molleDummy.position.set(-0.0155, ry, bz);
      molleDummy.rotation.set(0, 0, 0);
      molleDummy.scale.set(1, 1, 1);
      molleDummy.updateMatrix();
      stitchInst.setMatrixAt(sIdx++, molleDummy.matrix);
    }
  }

  // Side rail MOLLE loops along both left (-Z) and right (+Z) edges (clearly visible from side profile!)
  [-1, 1].forEach((side) => {
    const zEdge = side * 0.094;
    for (let r = 0; r < 4; r++) {
      const ry = -0.14 + r * 0.095;
      // Outward-arched 3D webbing loop standing proudly off side tube
      molleDummy.position.set(-0.006, ry, zEdge + side * 0.009);
      molleDummy.rotation.set(0, Math.PI / 2, 0);
      molleDummy.scale.set(1, 1.08, 0.85);
      molleDummy.updateMatrix();
      loopBridgeInst.setMatrixAt(lIdx++, molleDummy.matrix);

      // Upper & lower crimson bar-tack anchor lugs clasping the side upright
      [-0.015, 0.015].forEach((dy) => {
        molleDummy.position.set(-0.006, ry + dy, zEdge + side * 0.004);
        molleDummy.rotation.set(0, Math.PI / 2, 0);
        molleDummy.scale.set(1, 0.42, 1.2);
        molleDummy.updateMatrix();
        stitchInst.setMatrixAt(sIdx++, molleDummy.matrix);
      });
    }
  });

  loopBridgeInst.count = lIdx;
  loopBridgeInst.instanceMatrix.needsUpdate = true;
  loopBridgeInst.computeBoundingBox();
  loopBridgeInst.computeBoundingSphere();
  stitchInst.count = sIdx;
  stitchInst.instanceMatrix.needsUpdate = true;
  stitchInst.computeBoundingBox();
  stitchInst.computeBoundingSphere();
  sissyRackG.add(loopBridgeInst, stitchInst);

  // Billet corner mounting bolts securing MOLLE panel to the sissybar frame
  sissyRackG.add(
    createHardwareFasteners(
      [
        { pos: [-0.011, 0.205, -0.076], dir: [-1, 0, 0] },
        { pos: [-0.011, 0.205, 0.076], dir: [-1, 0, 0] },
        { pos: [-0.011, -0.205, -0.076], dir: [-1, 0, 0] },
        { pos: [-0.011, -0.205, 0.076], dir: [-1, 0, 0] },
      ],
      0.0045,
      0.0045,
      m.chrome
    )
  );

  registerCompartmentSubgroup(ctx, {
    id: 'm02_backrest_fold',
    partId: 'm02_sissybar',
    label: 'Fold Backrest',
    group: sissyFoldPivot,
    pivotLocal: [-1.0, foldPivotY, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 96,
    motionType: 'hinge',
  });

  registerLabelAnchor(ctx, {
    id: 'm02_sissybar_cushion',
    partId: 'm02_sissybar',
    label: 'Fold-Down Tall Backrest',
    detail: 'Handlebar-height (1.34m) quilted rider backrest folding 96° flat.',
    category: 'Accessories',
    targetObject: sissyFoldPivot,
    localOffset: [-1.09, 1.24, 0],
    leaderDir: [-0.5, 0.9, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_sissybar_molle',
    partId: 'm02_sissybar',
    label: 'PALS Plate & 32× MOLLE Loops',
    detail: 'Laser-cut 4×6 PALS grid with 24 rear and 8 side 3D webbing loops.',
    category: 'Accessories',
    targetObject: sissyRackG,
    localOffset: [-0.02, 0.02, 0],
    leaderDir: [-1, 0.2, 0.3],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_sissybar_hinge',
    partId: 'm02_sissybar',
    label: 'CNC Folding Hinge & Lock Pin',
    detail: 'Billet dual-ear clevis hinge with spring-loaded quick-release red pull pin.',
    category: 'Accessories',
    targetObject: sissyG,
    localOffset: [-1.0, foldPivotY, 0.115],
    leaderDir: [-0.3, -0.4, 0.9],
  });

  ctx.registerPart(
    'm02_sissybar',
    'Fold-Down Handlebar-Height MOLLE Backrest',
    'Accessories',
    'Handlebar-height (1.34m) folding tubular chopper backrest on CNC billet locking hinges with diamond-quilted cushion, laser-cut PALS/MOLLE plate, and 32 3D webbing loops—folds 96° forward into a flat tactical cargo deck.',
    sissyG,
    [-0.52, 0.34, 0]
  );

  // 7. Long Raked Dual-Crown Chopper Fork with Billet Clamps & Hydraulic Hose (widened ±0.106m stance)
  const forkG = new THREE.Group();
  const forkAngle = Math.atan2(frontAxle[0] - 0.35, 1.0 - frontAxle[1]);
  forkG.add(createTubeBetween([0.34, 0.99, 0], [0.43, 0.77, 0], 0.016, m.steel, 10, false));
  const forkBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [-0.106, 0.106].forEach((z) => {
    const side = z > 0 ? 1 : -1;
    forkG.add(createTubeBetween([0.35, 1.0, z], [0.55, 0.67, z], 0.018, m.frameBlack, 12));
    forkG.add(createTubeBetween([0.53, 0.7, z], [frontAxle[0], frontAxle[1], z], 0.023, m.matteBlack, 12));
    const wiper = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.02, 12), m.chrome);
    wiper.position.set(0.535, 0.695, z);
    wiper.rotation.z = forkAngle;
    forkG.add(wiper);
    const forkEnd = createChamferedEnclosure(0.04, 0.048, 0.018, 0.008, m.cncBillet, {
      bevel: 0.003,
    });
    forkEnd.position.set(frontAxle[0], frontAxle[1], z);
    forkG.add(forkEnd);
    forkBolts.push(
      { pos: [0.37, 0.97, z + side * 0.022], dir: [0, 0, side] },
      { pos: [0.48, 0.78, z + side * 0.022], dir: [0, 0, side] }
    );
  });
  [0.97, 0.78].forEach((y, idx) => {
    const x = idx === 0 ? 0.37 : 0.48;
    const clamp = createChamferedEnclosure(0.08, 0.024, 0.252, 0.01, m.matteBlack, {
      bevel: 0.003,
    });
    clamp.position.set(x, y, 0);
    clamp.rotation.z = forkAngle;
    forkG.add(clamp);
  });
  forkG.add(createHardwareFasteners(forkBolts, 0.0042, 0.004, m.chrome));

  const fCal = createHydraulicCaliper(m.anodizedGunmetal, m.cncBillet);
  fCal.position.set(frontAxle[0] - 0.064, frontAxle[1] + 0.092, -0.074);
  fCal.rotation.z = Math.atan2(0.092, -0.064) - Math.PI / 2;
  forkG.add(fCal);

  // CNC billet post-mount front caliper bracket anchoring caliper cleanly to left fork slider
  forkG.add(
    createTubeBetween(
      [frontAxle[0] - 0.059, frontAxle[1] + 0.095, -0.106],
      [frontAxle[0] - 0.064, frontAxle[1] + 0.092, -0.084],
      0.0075,
      m.cncBillet,
      8,
      false
    )
  );

  // Front hydraulic brake hose routed cleanly down widened left fork leg
  forkG.add(
    createCableHarness(
      [
        [0.34, 0.98, -0.126],
        [0.48, 0.76, -0.131],
        [0.6, 0.56, -0.13],
        [frontAxle[0] - 0.074, frontAxle[1] + 0.11, -0.074],
      ],
      0.0036,
      m.matteBlack,
      [
        [0.48, 0.76, -0.131],
        [0.6, 0.56, -0.13],
      ],
      m.chrome
    )
  );

  const forkSteer = wrapPartSteerPivot(ctx, forkG, [0, 0, 0], headPivot, headAxis);
  registerLabelAnchor(ctx, {
    id: 'm02_fork_clamps',
    partId: 'm02_fork',
    label: 'Billet Triple Clamps',
    detail: 'Upper & lower forged steering crowns clamping the raked stanchions.',
    category: 'Suspension',
    targetObject: forkSteer,
    localOffset: [0.48, 0.78, 0.126],
    leaderDir: [0.4, 0.6, 0.7],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_fork_legs',
    partId: 'm02_fork',
    label: 'Long-Rake Chopper Legs',
    detail: 'Extended telescopic sliders with chrome dust seals and machined axle lugs.',
    category: 'Suspension',
    targetObject: forkSteer,
    localOffset: [0.64, 0.51, 0.106],
    leaderDir: [0.7, 0.2, 0.7],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_fork_caliper',
    partId: 'm02_fork',
    label: 'Front Brake Caliper',
    detail: 'Hydraulic front disc caliper with braided hose along left leg.',
    category: 'Suspension',
    targetObject: forkSteer,
    localOffset: [frontAxle[0] - 0.064, frontAxle[1] + 0.092, -0.074],
    leaderDir: [0.2, 0.4, -0.9],
  });
  ctx.registerPart(
    'm02_fork',
    'Long-Rake Chopper Fork',
    'Suspension',
    'Extended-rake dual-crown chopper fork with chrome dust seals, machined axle lugs, routed hydraulic hose, and chrome fasteners.',
    forkG,
    [0.44, 0.18, 0],
    {
      m02_front_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m02_bars: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m02_lights: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m02_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 8. Copper Piggyback Rear Shocks (outboard z = ±0.122 with forward +X gas reservoirs & billet standoffs)
  const shockG = new THREE.Group();
  [-0.122, 0.122].forEach((z) => {
    shockG.add(createCoilShock([-0.56, 0.68, z], [-0.6, 0.33, z], m.copperAnodized, m, true));
    const zSign = z > 0 ? 1 : -1;
    shockG.add(createTubeBetween([-0.56, 0.686, zSign * 0.088], [-0.56, 0.68, z], 0.0095, m.cncBillet, 8, false));
    shockG.add(createTubeBetween([-0.6, 0.304, zSign * 0.114], [-0.6, 0.33, z], 0.0095, m.cncBillet, 8, false));
  });
  registerLabelAnchor(ctx, {
    id: 'm02_shocks_res',
    partId: 'm02_shocks',
    label: 'Copper Piggyback Shocks',
    detail: 'Dual coil-over rear dampers with anodized copper gas reservoirs.',
    category: 'Suspension',
    targetObject: shockG,
    localOffset: [-0.58, 0.52, 0.122],
    leaderDir: [-0.3, 0.4, 0.9],
  });
  ctx.registerPart(
    'm02_shocks',
    'Copper Piggyback Rear Shocks',
    'Suspension',
    'Dual heavy-duty chopper coil-over shocks with anodized copper external piggyback gas reservoirs.',
    shockG,
    [-0.32, 0.18, 0.26]
  );

  // 9. Front All-Battery Structural Wheel (Thick 3-Layer Rim Battery + Pure 28-Cell Battery Hub Core, Zero Motor!)
  const fwG = new THREE.Group();
  fwG.position.set(frontAxle[0], frontAxle[1], 0);
  const fwSpin = createFatWheel(
    {
      outerR: 0.33,
      tubeR: 0.072,
      rimColorMat: m.candyRed,
      spokeStyle: 'wire',
      treadStyle: 'street',
      hasMotor: false,
      showCassette: false,
      discSide: -1,
      discR: 0.125,
      structuralBatteryHub: true,
      structuralBatteryMode: 'battery_only',
      wheelCenterWorld: frontAxle,
      partId: 'm02_front_wheel',
      labelCategory: 'Powertrain',
      ctx,
    },
    m
  );
  fwG.add(fwSpin);
  ctx.setFrontWheelSpin(fwSpin);
  wrapPartSteerPivot(ctx, fwG, frontAxle, headPivot, headAxis);
  ctx.registerPart(
    'm02_front_wheel',
    'Front All-Battery Structural Wheel',
    'Powertrain',
    'Pure battery-only 20×4.0" structural front wheel featuring a 2.2× thicker 3-layer rim battery stack (Si/C anode, solid electrolyte, CF cathode) and an enlarged 28-cell lithium hub battery drum with copper busbars and annular BMS (zero motor).',
    fwG,
    [0.56, 0.0, 0]
  );

  // 10. Rear 24-Spoke Red-Rim Hub Motor Wheel
  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createFatWheel(
    {
      outerR: 0.32,
      tubeR: 0.072,
      rimColorMat: m.candyRed,
      spokeStyle: 'wire',
      treadStyle: 'street',
      hasMotor: true,
      discSide: -1,
      structuralBatteryHub: true,
      partId: 'm02_rear_wheel',
      labelCategory: 'Powertrain',
      ctx,
    },
    m
  );
  rwG.add(rwSpin);
  ctx.setRearWheelSpin(rwSpin);
  ctx.registerPart(
    'm02_rear_wheel',
    'Rear Red-Rim Hub Motor Wheel',
    'Powertrain',
    'High-output rear hub motor laced to a candy-red wide cruiser rim with sculpted street-tread fat tire.',
    rwG,
    [-0.56, 0.0, 0],
    {
      m02_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // 11. Ape-Hanger Bars & Cleanly Raked Smoked Polycarbonate Flyscreen
  const barG = new THREE.Group();
  const stem = createChamferedEnclosure(0.056, 0.038, 0.11, 0.01, m.cncBillet, {
    bevel: 0.004,
  });
  stem.position.set(0.35, 1.0, 0);
  barG.add(stem);

  [-1, 1].forEach((side) => {
    barG.add(
      createCurvedTube(
        [
          [0.35, 1.01, side * 0.045],
          [0.24, 1.19, side * 0.18],
          [0.08, 1.24, side * 0.37],
        ],
        0.014,
        m.frameBlack,
        20,
        10
      )
    );
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.13, 12), m.knurledGrip);
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0.08, 1.24, side * 0.32);
    barG.add(grip);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.01, 0.095), m.cncBillet);
    lever.position.set(0.13, 1.228, side * 0.23);
    lever.rotation.y = side * 0.28;
    barG.add(lever);

    barG.add(
      createCableHarness(
        [
          [0.13, 1.222, side * 0.21],
          [0.24, 1.12, side * 0.14],
          [0.34, 0.99, side * 0.105],
        ],
        0.0036,
        m.matteBlack
      )
    );
  });
  barG.add(createTubeBetween([0.35, 1.01, -0.045], [0.35, 1.01, 0.045], 0.014, m.frameBlack));

  // Cleanly raked smoked polycarbonate flyscreen aligned smoothly with chopper fork angle
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(-0.115, 0);
  shieldShape.lineTo(0.115, 0);
  shieldShape.quadraticCurveTo(0.105, 0.2, 0, 0.235);
  shieldShape.quadraticCurveTo(-0.105, 0.2, -0.115, 0);
  const shieldGeo = new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.005,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 12,
  });
  shieldGeo.translate(0, 0, -0.0025);
  shieldGeo.rotateY(Math.PI / 2);
  const shield = new THREE.Mesh(shieldGeo, m.smokedPolycarbonate);
  shield.rotation.z = forkAngle + 0.08;
  shield.position.set(0.455, 0.985, 0);
  barG.add(shield);

  // Billet flyscreen mounting clamps & chrome fasteners
  [-0.056, 0.056].forEach((z) => {
    barG.add(createTubeBetween([0.355, 1.0, z], [0.435, 1.015, z], 0.0065, m.cncBillet));
  });
  barG.add(
    createHardwareFasteners(
      [
        { pos: [0.435, 1.015, -0.056], dir: [1, 0, 0] },
        { pos: [0.435, 1.015, 0.056], dir: [1, 0, 0] },
      ],
      0.004,
      0.004,
      m.chrome
    )
  );

  const barSteer = wrapPartSteerPivot(ctx, barG, [0, 0, 0], headPivot, headAxis);
  registerLabelAnchor(ctx, {
    id: 'm02_bars_grips',
    partId: 'm02_bars',
    label: 'Ape-Hanger Bars & Controls',
    detail: 'Ergonomic pullback cruiser bars with knurled grips and billet levers.',
    category: 'Cockpit',
    targetObject: barSteer,
    localOffset: [0.08, 1.24, 0.32],
    leaderDir: [0.1, 0.9, 0.5],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_bars_flyscreen',
    partId: 'm02_bars',
    label: 'Smoked Polycarbonate Flyscreen',
    detail: 'Fork-raked tinted aero flyscreen on billet clamps.',
    category: 'Cockpit',
    targetObject: barSteer,
    localOffset: [0.46, 1.12, 0],
    leaderDir: [0.8, 0.6, 0],
  });
  ctx.registerPart(
    'm02_bars',
    'Ape-Hanger Bars & Raked Flyscreen',
    'Cockpit',
    'Swept cruiser ape-hanger handlebars with knurled grips, billet levers, routed cables, and a fork-raked smoked polycarbonate flyscreen.',
    barG,
    [0.16, 0.44, 0]
  );

  // 12. Chrome-Caged Halo LED Headlight & Front Leather Fork Bag (split front/rear explodes!)
  const lightG = new THREE.Group();
  const hlExpG = new THREE.Group();
  const hlSteerG = new THREE.Group();
  hlExpG.add(hlSteerG);
  lightG.add(hlExpG);
  registerSteerableSubgroup(ctx, hlSteerG, headPivot, headAxis);
  registerSubgroupExplode(ctx, hlExpG, [0.48, 0.22, 0], 'macro');

  const hlHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.058, 0.1, 20), m.chrome);
  hlHousing.rotation.z = Math.PI / 2;
  hlHousing.position.set(0.51, 0.9, 0);
  hlSteerG.add(hlHousing);

  const hlInner = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.008, 8, 20), m.anodizedGunmetal);
  hlInner.rotation.y = Math.PI / 2;
  hlInner.position.set(0.556, 0.9, 0);
  hlSteerG.add(hlInner);

  const hlLensMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0xffffff,
    emissiveIntensity: 0.18,
    roughness: 0.1,
  });
  const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.012, 20), hlLensMat);
  hlLens.rotation.z = Math.PI / 2;
  hlLens.position.set(0.56, 0.9, 0);
  hlSteerG.add(hlLens);
  ctx.addHeadlightLens(hlLens);

  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.0045, 8, 20), m.ledDiffuser);
  haloRing.rotation.y = Math.PI / 2;
  haloRing.position.set(0.566, 0.9, 0);
  hlSteerG.add(haloRing);

  const cageRing = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.0055, 8, 20), m.chrome);
  cageRing.rotation.y = Math.PI / 2;
  cageRing.position.set(0.569, 0.9, 0);
  hlSteerG.add(cageRing);

  const frontBag = createLeatherToolRoll(m, 0.066, 0.25);
  frontBag.position.set(0.535, 0.765, 0);
  hlSteerG.add(frontBag);

  [-0.075, 0.075].forEach((z) => {
    hlSteerG.add(createTubeBetween([0.41, 0.9, z * 1.4], [0.5, 0.9, z], 0.008, m.cncBillet, 8, false));
    hlSteerG.add(createTubeBetween([0.485, 0.765, z * 1.4], [0.53, 0.765, z], 0.007, m.matteBlack, 8, false));
  });

  const tlExpG = new THREE.Group();
  lightG.add(tlExpG);
  registerSubgroupExplode(ctx, tlExpG, [-0.46, 0.16, 0], 'macro');

  // Rear LED taillight mounted flush on outer rear fender surface (angle = 0.80*PI, r = 0.354, tangent-aligned, zero penetration)
  const tlAngle = Math.PI * 0.8;
  const tlX = rearAxle[0] + Math.cos(tlAngle) * 0.354;
  const tlY = rearAxle[1] + Math.sin(tlAngle) * 0.354;
  const tlGroup = new THREE.Group();
  tlGroup.position.set(tlX, tlY, 0);
  tlGroup.rotation.z = tlAngle;
  tlExpG.add(tlGroup);

  const tlBezel = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.032, 0.072), m.matteBlack);
  tlBezel.position.set(0.0015, 0, 0); // inner face sits flush at r = 0.3505 on outer fender surface (0mm penetration, 0mm gap)
  tlGroup.add(tlBezel);

  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.026, 0.064), tlMat);
  tl.position.set(0.013, 0, 0);
  tlGroup.add(tl);
  ctx.addTaillightLens(tl);

  attachHeadlightBeam(ctx, hlSteerG, 0.57, 0.9, 0);

  registerLabelAnchor(ctx, {
    id: 'm02_lights_part',
    partId: 'm02_lights',
    tier: 'part',
    label: 'Chrome Halo Headlight & Fork Bag',
    category: 'Lighting',
    targetObject: hlSteerG,
    localOffset: [0.56, 0.9, 0],
    leaderDir: [0.9, 0.5, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_lights_hl',
    partId: 'm02_lights',
    label: 'Chrome Halo LED Headlight',
    detail: 'Deep chrome bezel with frosted DRL halo ring and wire cage.',
    category: 'Lighting',
    targetObject: hlSteerG,
    localOffset: [0.56, 0.9, 0],
    leaderDir: [0.9, 0.5, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_lights_roll',
    partId: 'm02_lights',
    label: 'Leather Fork Tool Roll',
    detail: 'Twin-buckle stitched leather tool roll under the lower crown.',
    category: 'Lighting',
    targetObject: hlSteerG,
    localOffset: [0.535, 0.765, 0.09],
    leaderDir: [0.8, -0.1, 0.6],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_lights_tl',
    partId: 'm02_lights',
    label: 'Rear LED Tail Lamp',
    detail: 'Fender-mounted red LED brake/tail lamp.',
    category: 'Lighting',
    targetObject: tlExpG,
    localOffset: [tlX - 0.016, tlY + 0.012, 0],
    leaderDir: [-1, 0.2, 0],
  });

  ctx.registerPart(
    'm02_lights',
    'Chrome Halo Headlight & Fork Bag',
    'Lighting',
    'Deep chrome-bezel LED headlight with frosted halo DRL diffuser on billet mounts above a twin-buckle leather fork tool roll.',
    lightG,
    [0, 0, 0]
  );

  // 13. Drivetrain & Pedals
  const dtG = buildDrivetrainAssembly(ctx, [-0.01, 0.26, 0], [rearAxle[0], rearAxle[1], 0], 0.105, 'm02_drivetrain');
  ctx.registerPart(
    'm02_drivetrain',
    'Cruiser Crankset & Chain Drive',
    'Drivetrain',
    'Forward-positioned cruiser crankset with BB spindle, closed roller chain, alloy pedals, and rear derailleur.',
    dtG,
    [0, -0.14, 0.34]
  );

  // 14. Candy-Red Watertight Fenders & Grounded Kickstand (split front/rear/kickstand explodes!)
  const accG = new THREE.Group();
  const ffExpG = new THREE.Group();
  const frontFenderSteer = new THREE.Group();
  ffExpG.add(frontFenderSteer);
  accG.add(ffExpG);
  registerSteerableSubgroup(ctx, frontFenderSteer, headPivot, headAxis);
  registerSubgroupExplode(ctx, ffExpG, [0.48, 0.26, 0], 'macro');
  frontFenderSteer.add(
    createFenderArc(frontAxle[0], frontAxle[1], 0.354, 0.136, Math.PI * 0.45, Math.PI * 0.85, m.candyRed)
  );
  const fLipA = Math.PI * 0.82;
  const fLipX = frontAxle[0] + Math.cos(fLipA) * 0.354;
  const fLipY = frontAxle[1] + Math.sin(fLipA) * 0.354;
  const fShldX = frontAxle[0] + Math.cos(fLipA) * 0.366;
  const fShldY = frontAxle[1] + Math.sin(fLipA) * 0.366;
  [-1, 1].forEach((side) => {
    // Horizontal billet fork-bridge tabs spanning flush between widened fork slider wall (±0.083) and fender edge (±0.068)
    const fBridgeTab = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.0165), m.cncBillet);
    fBridgeTab.position.set(0.573, 0.63, side * 0.0742);
    frontFenderSteer.add(fBridgeTab);

    // Lower outboard-bowed tubular stays from axle lug rear eyelet to rear fender lip (0.82*PI), clear of slider, tire, rotor & caliper
    frontFenderSteer.add(
      createCurvedTube(
        [
          [0.734, 0.311, side * 0.106],
          [0.605, 0.398, side * 0.114],
          [fShldX, fShldY, side * 0.108],
          [fLipX, fLipY, side * 0.068],
        ],
        0.0055,
        m.frameBlack,
        14,
        6
      )
    );
    const fEyelet = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 8), m.cncBillet);
    fEyelet.rotation.x = Math.PI / 2;
    fEyelet.position.set(fLipX, fLipY, side * 0.069);
    frontFenderSteer.add(fEyelet);
  });

  const rfExpG = new THREE.Group();
  accG.add(rfExpG);
  registerSubgroupExplode(ctx, rfExpG, [-0.46, 0.26, 0], 'macro');
  rfExpG.add(
    createFenderArc(rearAxle[0], rearAxle[1], 0.342, 0.14, Math.PI * 0.32, Math.PI * 0.9, m.candyRed)
  );
  const rStayA = Math.PI * 0.78;
  const rLipX = rearAxle[0] + Math.cos(rStayA) * 0.342;
  const rLipY = rearAxle[1] + Math.sin(rStayA) * 0.342;
  const rShldX = rearAxle[0] + Math.cos(rStayA) * 0.36;
  const rShldY = rearAxle[1] + Math.sin(rStayA) * 0.36;
  [-1, 1].forEach((side) => {
    // Billet crown mounting tabs connecting rear crossbar underside (y=0.677) flush onto rear fender crown (y=0.668)
    const rCrownTab = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.0085, 0.012), m.cncBillet);
    rCrownTab.position.set(-0.64, 0.6722, side * 0.044);
    rfExpG.add(rCrownTab);

    // 4-point outboard-bowed tubular rear stays clearing tire sidewall, spokes & rotor, bolting flush onto fender edge (0.78*PI)
    rfExpG.add(
      createCurvedTube(
        [
          [rearAxle[0], rearAxle[1], side * 0.114],
          [-0.79, 0.425, side * 0.112],
          [rShldX, rShldY, side * 0.108],
          [rLipX, rLipY, side * 0.068],
        ],
        0.0055,
        m.frameBlack,
        14,
        6
      )
    );
    const rEyelet = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 8), m.cncBillet);
    rEyelet.rotation.x = Math.PI / 2;
    rEyelet.position.set(rLipX, rLipY, side * 0.07);
    rfExpG.add(rEyelet);
  });

  const standExpG = new THREE.Group();
  accG.add(standExpG);
  registerSubgroupExplode(ctx, standExpG, [-0.08, -0.06, -0.24], 'macro');
  standExpG.add(createTubeBetween([-0.24, 0.25, -0.09], [-0.36, 0.012, -0.22], 0.011, m.frameBlack));
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.01, 0.036), m.matteBlack);
  foot.position.set(-0.36, 0.005, -0.22);
  standExpG.add(foot);

  registerLabelAnchor(ctx, {
    id: 'm02_fenders_part',
    partId: 'm02_fenders',
    tier: 'part',
    label: 'Candy-Red Fenders & Kickstand',
    category: 'Accessories',
    targetObject: frontFenderSteer,
    localOffset: [frontAxle[0] - 0.1, frontAxle[1] + 0.35, 0],
    leaderDir: [0.6, 0.8, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_fenders_front',
    partId: 'm02_fenders',
    label: 'Front Candy-Red Fender',
    detail: 'Color-matched full-width cruiser front mudguard.',
    category: 'Accessories',
    targetObject: frontFenderSteer,
    localOffset: [frontAxle[0] - 0.1, frontAxle[1] + 0.35, 0],
    leaderDir: [0.6, 0.8, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_fenders_rear',
    partId: 'm02_fenders',
    label: 'Rear Candy-Red Fender',
    detail: 'Wrap-around rear cruiser fender tucked beneath overhanging saddle.',
    category: 'Accessories',
    targetObject: rfExpG,
    localOffset: [rearAxle[0] - 0.18, rearAxle[1] + 0.31, 0],
    leaderDir: [-0.8, 0.6, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_fenders_stand',
    partId: 'm02_fenders',
    label: 'Steel Side Kickstand',
    detail: 'Grounded left-side parking stand with flat footplate.',
    category: 'Accessories',
    targetObject: standExpG,
    localOffset: [-0.32, 0.1, -0.18],
    leaderDir: [-0.2, -0.8, -0.6],
  });

  ctx.registerPart(
    'm02_fenders',
    'Candy-Red Fenders & Kickstand',
    'Accessories',
    'Color-matched glossy candy-red watertight cruiser mudguards and grounded steel kickstand.',
    accG,
    [0, 0, 0]
  );
}
