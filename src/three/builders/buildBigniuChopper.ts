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
import {
  createFrictionBrakePadPair,
  createGreaseFilmCollar,
  createHeadsetRaceStack,
  createPrecisionBallBearing,
  createSweptRotorBurnishOverlay,
} from '../modules/bearingAndTribology';
import {
  createInternalRoutingGrommet,
  createOringSealRing,
  createStandardFastenerBolt,
  createTubeInternalSleeveCollar,
} from '../modules/tubeRoutingAndHardware';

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

  // Precision upper/lower angular-contact headset stack & sealed BB cartridge bearings
  frameG.add(
    createHeadsetRaceStack({
      headtubeR: 0.03,
      steererR: 0.016,
      height: Math.hypot(0.09, 0.2),
      topPos: new THREE.Vector3(0.34, 0.97, 0),
      axis: new THREE.Vector3(-0.09, 0.2, 0),
      name: 'm02_headset',
    })
  );
  // Internal machined headtube bore sleeve collar (with Viton O-ring) & dual headset cup Viton seals
  frameG.add(
    createTubeInternalSleeveCollar({
      pos: [0.385, 0.87, 0],
      axis: [-0.09, 0.2, 0],
      outerR: 0.024,
      innerR: 0.0165,
      length: 0.022,
      withOring: true,
      name: 'm02_headtube_sleeve',
    })
  );
  frameG.add(
    createOringSealRing({
      radius: 0.029,
      tubeR: 0.0013,
      pos: [0.337, 0.977, 0],
      axis: [-0.09, 0.2, 0],
      name: 'm02_headset_upper_oring',
    })
  );
  frameG.add(
    createOringSealRing({
      radius: 0.029,
      tubeR: 0.0013,
      pos: [0.433, 0.763, 0],
      axis: [-0.09, 0.2, 0],
      name: 'm02_headset_lower_oring',
    })
  );
  // Dual-bore internal frame harness/brake routing grommet at headtube/downtube gusset
  frameG.add(
    createInternalRoutingGrommet({
      pos: [0.37, 0.72, 0.029],
      normal: [0.24, -0.15, 0.96],
      boreCount: 2,
      withSleeve: true,
      label: 'm02_downtube_entry_grommet',
    })
  );
  // Standardized M6 tank backbone mounting bolts
  [-0.088, 0.088].forEach((z) => {
    frameG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [0.06, 0.752, z],
        axis: [0, 1, 0],
        lengthMm: 18,
        withWasher: true,
        name: `m02_tank_mount_m6_${z > 0 ? 'r' : 'l'}`,
      })
    );
  });
  [-1, 1].forEach((side) => {
    const bbBearing = createPrecisionBallBearing({
      outerR: 0.03,
      innerR: 0.017,
      width: 0.007,
      sealColor: 0xd95f18,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: `m02_bb_bearing_${side > 0 ? 'r' : 'l'}`,
    });
    bbBearing.position.set(-0.01, 0.26, side * 0.0725);
    frameG.add(bbBearing);
    const bbGrease = createGreaseFilmCollar({
      radius: 0.0172,
      width: 0.008,
      color: 0xc88b2e,
      name: `m02_bb_grease_${side > 0 ? 'r' : 'l'}`,
    });
    bbGrease.position.set(-0.01, 0.26, side * 0.067);
    frameG.add(bbGrease);
    frameG.add(
      createOringSealRing({
        radius: 0.029,
        tubeR: 0.0012,
        pos: [-0.01, 0.26, side * 0.0685],
        axis: [0, 0, 1],
        name: `m02_bb_oring_${side > 0 ? 'r' : 'l'}`,
      })
    );
  });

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

  // Internal machined swingarm pivot sleeve collar (with Viton O-ring)
  swingG.add(
    createTubeInternalSleeveCollar({
      pos: [-0.26, 0.25, 0],
      axis: [0, 0, 1],
      outerR: 0.0215,
      innerR: 0.0135,
      length: 0.024,
      withOring: true,
      name: 'm02_swing_pivot_sleeve',
    })
  );
  [-1, 1].forEach((side) => {
    const pivBearing = createPrecisionBallBearing({
      outerR: 0.025,
      innerR: 0.013,
      width: 0.008,
      sealColor: 0x1d4ed8,
      showGrease: true,
      greaseColor: 0x2b74b8,
      name: `m02_swing_pivot_bearing_${side > 0 ? 'r' : 'l'}`,
    });
    pivBearing.position.set(-0.26, 0.25, side * 0.111);
    swingG.add(pivBearing);
    const pivGrease = createGreaseFilmCollar({
      radius: 0.0222,
      width: 0.01,
      color: 0x2b74b8,
      name: `m02_swing_pivot_grease_${side > 0 ? 'r' : 'l'}`,
    });
    pivGrease.position.set(-0.26, 0.25, side * 0.098);
    swingG.add(pivGrease);
    swingG.add(
      createOringSealRing({
        radius: 0.0235,
        tubeR: 0.0012,
        pos: [-0.26, 0.25, side * 0.106],
        axis: [0, 0, 1],
        name: `m02_swing_pivot_oring_${side > 0 ? 'r' : 'l'}`,
      })
    );
    // Standardized M8 swingarm pivot thru-bolt with DIN 125 washer & DIN 985 Nyloc nut
    swingG.add(
      createStandardFastenerBolt({
        size: 'M8',
        pos: [-0.26, 0.25, side * 0.116],
        axis: [0, 0, side],
        lengthMm: 28,
        withWasher: true,
        withNylocNut: true,
        name: `m02_swing_pivot_m8_${side > 0 ? 'r' : 'l'}`,
      })
    );
  });
  // Swingarm chainstay internal brake/motor exit grommets
  swingG.add(
    createInternalRoutingGrommet({
      pos: [-0.44, 0.27, -0.128],
      normal: [0, 0.25, -0.97],
      boreCount: 2,
      withSleeve: true,
      label: 'm02_swingarm_exit_grommet_l',
    })
  );
  swingG.add(
    createInternalRoutingGrommet({
      pos: [-0.44, 0.27, 0.128],
      normal: [0, 0.25, 0.97],
      boreCount: 1,
      withSleeve: true,
      label: 'm02_swingarm_exit_grommet_r',
    })
  );
  // Standardized M5 rear caliper mount bolt
  swingG.add(
    createStandardFastenerBolt({
      size: 'M5',
      pos: [rearAxle[0] + 0.058, rearAxle[1] + 0.076, -0.088],
      axis: [0, 0, -1],
      lengthMm: 16,
      withWasher: true,
      name: 'm02_rear_caliper_m5',
    })
  );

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
  rCal.position.set(rearAxle[0] + 0.058, rearAxle[1] + 0.08, -0.072);
  rCal.rotation.z = Math.atan2(0.08, 0.058) - Math.PI / 2;
  rCal.scale.z = 0.84; // Keep bilateral clearance to both rotor (-0.070) and rear hub motor (-0.059)
  swingG.add(rCal);

  // Twin sintered copper-bronze rear brake pads straddling the 220 mm rotor at z = -0.072
  const rPads = createFrictionBrakePadPair({
    radius: 0.11,
    thickness: 0.004,
    padWidth: 0.026,
    angleRad: Math.atan2(0.08, 0.058),
    sideZ: -0.072,
    name: 'm02_rear_brake_pads',
  });
  rPads.position.x = rearAxle[0];
  rPads.position.y = rearAxle[1];
  swingG.add(rPads);

  // CNC billet IS rear caliper mounting bracket anchoring caliper cleanly to left swingarm
  swingG.add(
    createTubeBetween(
      [rearAxle[0] + 0.018, rearAxle[1] - 0.002, -0.114],
      [rearAxle[0] + 0.058, rearAxle[1] + 0.076, -0.081],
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
        [rearAxle[0] + 0.0829, rearAxle[1] + 0.0922, -0.072],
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
    localOffset: [rearAxle[0] + 0.058, rearAxle[1] + 0.08, -0.072],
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

  // 3. Sculpted Multi-Function Candy-Red Teardrop Chopper Tank (Datum-Locked Redesign)
  //    Functions as: Mag-Lock Qi2 Phone Cradle + OLED Rider Interface + Dual USB-C PD (electric)
  //    + 68° Hinged Clamshell Bay holding EITHER 48V 15Ah (720Wh) Battery OR Lockable Storage Glovebox.
  const isClassic = Boolean(ctx.classicNonElectric);
  const drivetrainMode = isClassic
    ? 'hub_chain'
    : (ctx.cruiserDrivetrainMode ?? (ctx.chainlessDirectDrive ? 'direct_chainless' : 'hub_chain'));
  const isChainless = !isClassic && drivetrainMode === 'direct_chainless';
  const isMidDrive = !isClassic && drivetrainMode === 'mid_drive';
  const tankMode = isClassic ? 'storage' : (ctx.cruiserTankMode ?? 'battery');

  const tankG = new THREE.Group();

  // Single authoritative tilted datum plane locking tub, gasket, battery/liner, lid, hinge & console!
  const tankOriginX = 0.07;
  const tankOriginY = 0.815;
  const tankTilt = 0.22; // ~12.6° upward sweep following twin backbone rails
  const cosT = Math.cos(tankTilt);
  const sinT = Math.sin(tankTilt);
  const datumY = (x: number) => tankOriginY + (x - tankOriginX) * Math.tan(tankTilt);

  // Parametric outer half-width & belly profile helpers so knee pads & trims conform to ±1 mm
  const lowerStations: Array<{ x: number; yBotOff: number; halfZ: number }> = [
    { x: -0.2, yBotOff: -0.056, halfZ: 0.068 },
    { x: -0.14, yBotOff: -0.062, halfZ: 0.092 },
    { x: -0.06, yBotOff: -0.068, halfZ: 0.112 },
    { x: 0.02, yBotOff: -0.074, halfZ: 0.124 },
    { x: 0.1, yBotOff: -0.072, halfZ: 0.126 },
    { x: 0.18, yBotOff: -0.068, halfZ: 0.118 },
    { x: 0.25, yBotOff: -0.06, halfZ: 0.098 },
    { x: 0.31, yBotOff: -0.048, halfZ: 0.068 },
    { x: 0.355, yBotOff: -0.032, halfZ: 0.044 },
  ];
  const sampleTankHalfZ = (x: number): number => {
    if (x <= lowerStations[0].x) return lowerStations[0].halfZ;
    for (let i = 0; i < lowerStations.length - 1; i++) {
      const a = lowerStations[i];
      const b = lowerStations[i + 1];
      if (x >= a.x && x <= b.x) {
        const t = (x - a.x) / (b.x - a.x);
        return a.halfZ + (b.halfZ - a.halfZ) * t;
      }
    }
    return lowerStations[lowerStations.length - 1].halfZ;
  };

  // Hollow lower candy-red outer shell (open-top basin below parting plane datumY(x), solid nose/tail taper)
  const lowerTubSectionYZ = (
    yTop: number,
    yBot: number,
    halfZ: number,
    wall: number
  ): Array<[number, number]> => {
    const ry = Math.max(0.018, yTop - yBot);
    const pts: Array<[number, number]> = [];
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * Math.PI;
      pts.push([yTop - Math.pow(Math.sin(theta), 0.65) * ry, Math.cos(theta) * halfZ]);
    }
    const inZ = Math.max(0.02, halfZ - wall);
    const inRy = Math.max(0.01, ry - wall);
    for (let i = steps; i >= 0; i--) {
      const theta = (i / steps) * Math.PI;
      pts.push([yTop - Math.pow(Math.sin(theta), 0.65) * inRy, Math.cos(theta) * inZ]);
    }
    return pts;
  };

  const tkLowerMesh = createLoftedHull(
    lowerStations.map((st) => {
      const top = datumY(st.x);
      const wall = st.x < -0.09 || st.x > 0.24 ? Math.min(0.024, st.halfZ * 0.48) : 0.011;
      return {
        x: st.x,
        points: lowerTubSectionYZ(top, top + st.yBotOff, st.halfZ, wall),
      };
    }),
    true,
    m.candyRed
  );
  tkLowerMesh.updateMatrixWorld(true);
  tankG.add(tkLowerMesh);

  // Tank saddle mounting tabs anchoring lower shell solidly to twin backbone rails
  [-1, 1].forEach((side) => {
    tankG.add(createTubeBetween([0.24, 0.807, side * 0.053], [0.24, 0.822, side * 0.049], 0.0075, m.frameBlack, 8, false));
    tankG.add(createTubeBetween([-0.08, 0.704, side * 0.087], [-0.08, 0.728, side * 0.08], 0.0075, m.frameBlack, 8, false));
    tankG.add(createTubeBetween([-0.175, 0.687, side * 0.088], [-0.175, 0.704, side * 0.06], 0.007, m.frameBlack, 8, false));

    // Surface-conformal rubberized side knee-grip pads (+2 mm proud along exact loft surface!)
    const padPts: Vec3Tuple[] = [-0.07, -0.02, 0.03, 0.08, 0.13, 0.18].map((px) => [
      px,
      datumY(px) - 0.036,
      side * (sampleTankHalfZ(px) + 0.002),
    ]);
    tankG.add(createCurvedTube(padPts, 0.016, m.knurledGrip, 10, 6));

    // Surface-conformal brushed billet racing accent strip along upper tank shoulder
    const trimPts: Vec3Tuple[] = [-0.12, -0.04, 0.04, 0.12, 0.2, 0.27].map((tx) => [
      tx,
      datumY(tx) - 0.011,
      side * (sampleTankHalfZ(tx) + 0.0015),
    ]);
    tankG.add(createCurvedTube(trimPts, 0.0042, m.cncBillet, 12, 5));
  });

  // Datum-locked lower internal tub frame (carries EPDM lip seal, battery retention rails / storage liner)
  const tubDatumG = new THREE.Group();
  tubDatumG.position.set(tankOriginX, tankOriginY, 0);
  tubDatumG.rotation.z = tankTilt;
  tankG.add(tubDatumG);

  // Dark matte internal tub floor & perimeter bulkhead wall (0.264 x 0.052 x 0.124 m strictly below datum y=0!)
  const tubFloor = new THREE.Mesh(new THREE.BoxGeometry(0.264, 0.006, 0.124), m.matteBlack);
  tubFloor.position.set(0, -0.051, 0);
  tubDatumG.add(tubFloor);
  [-0.062, 0.062].forEach((z) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.264, 0.048, 0.006), m.matteBlack);
    sideWall.position.set(0, -0.025, z);
    tubDatumG.add(sideWall);
  });
  [-0.132, 0.132].forEach((x) => {
    const endWall = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.048, 0.124), m.matteBlack);
    endWall.position.set(x, -0.025, 0);
    tubDatumG.add(endWall);
  });

  // Continuous EPDM perimeter gasket lip seal running flush along parting plane y = 0.000
  tubDatumG.add(
    createCurvedTube(
      [
        [-0.132, 0.001, -0.062],
        [0.0, 0.001, -0.066],
        [0.132, 0.001, -0.062],
        [0.138, 0.001, 0],
        [0.132, 0.001, 0.062],
        [0.0, 0.001, 0.066],
        [-0.132, 0.001, 0.062],
        [-0.138, 0.001, 0],
        [-0.132, 0.001, -0.062],
      ],
      0.0032,
      m.matteBlack,
      16,
      4,
      true
    )
  );

  // Twin CNC billet forward hinge knuckles + stainless hinge pin anchored solidly onto tub nose
  const hingeLocalX = 0.215; // World ~[0.280, 0.862, 0]
  [-0.036, 0.036].forEach((hz) => {
    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 0.016), m.cncBillet);
    knuckle.position.set(hingeLocalX, -0.004, hz);
    tubDatumG.add(knuckle);
  });
  tubDatumG.add(
    createTubeBetween([hingeLocalX, 0.001, -0.048], [hingeLocalX, 0.001, 0.048], 0.003, m.chrome, 6, false)
  );

  // Internal Bay Contents — STRICTLY below datum y = 0.000 (≥14 mm clearance to closed inner lid wall!)
  if (tankMode === 'battery') {
    // Aluminum slide-in retention rails + rear spring lock tongue
    [-0.056, 0.056].forEach((rz) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.244, 0.008, 0.006), m.cncBillet);
      rail.position.set(0, -0.044, rz);
      tubDatumG.add(rail);
    });
    const springLatch = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.016, 0.028), m.chrome);
    springLatch.position.set(-0.125, -0.012, 0);
    tubDatumG.add(springLatch);

    // Blind-mate floating chassis XT90 socket mounted on front tub bulkhead
    const chassisXt90 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.026), m.orangeAccent);
    chassisXt90.position.set(0.124, -0.022, 0);
    tubDatumG.add(chassisXt90);

    // Right-sized removable 48V 15Ah (720Wh) battery pack: 0.240 × 0.046 × 0.108 m (clears closed lid ≥14 mm!)
    const packG = new THREE.Group();
    packG.position.set(-0.003, -0.025, 0);
    tubDatumG.add(packG);

    const packCase = createChamferedEnclosure(0.24, 0.046, 0.108, 0.009, m.anodizedGunmetal, {
      louvers: 4,
      bevel: 0.004,
    });
    packG.add(packCase);

    // Flush recessed fold-flat alloy carry bail handle (top ly = +0.001 stowed — never pokes out!)
    const handle = createCurvedTube(
      [
        [-0.052, 0.023, -0.032],
        [-0.052, 0.026, -0.028],
        [-0.052, 0.026, 0.028],
        [-0.052, 0.023, 0.032],
      ],
      0.0032,
      m.cncBillet,
      8,
      5
    );
    packG.add(handle);

    const packPlug = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.024), m.orangeAccent);
    packPlug.position.set(0.118, 0.003, 0);
    packG.add(packPlug);

    const socBar = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.004, 0.014), m.rgbLightStrip);
    socBar.position.set(0.042, 0.024, 0);
    packG.add(socBar);

    // M16 waterproof bulkhead gland + dual-bore routing grommet beneath front tank nose + tank battery seal O-ring
    const glandWorld: Vec3Tuple = [0.27, 0.785, 0.032];
    const gland = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.01, 0.018, 8), m.anodizedGunmetal);
    gland.position.set(...glandWorld);
    gland.rotation.z = 0.25;
    tankG.add(gland);
    tankG.add(
      createInternalRoutingGrommet({
        pos: [0.27, 0.778, 0.032],
        normal: [0.24, -0.96, 0.14],
        boreCount: 2,
        withSleeve: true,
        label: 'm02_tank_console_grommet',
      })
    );
    tankG.add(
      createOringSealRing({
        radius: 0.048,
        tubeR: 0.0014,
        pos: [0.1, 0.835, 0],
        axis: [0, 1, 0],
        name: 'm02_tank_battery_seal_oring',
      })
    );

    tankG.add(
      createCableHarness(
        [
          glandWorld,
          [0.33, 0.72, 0.035],
          [0.355, 0.56, 0.035],
          [0.24, 0.27, 0.032],
        ],
        0.0048,
        m.orangeAccent,
        [
          [0.33, 0.72, 0.035],
          [0.355, 0.56, 0.035],
        ],
        m.cncBillet
      )
    );
  } else {
    // Lockable Internal Storage Glovebox Bay (molded EVA liner strictly inside 0.240 × 0.046 × 0.108 m!)
    const bayG = new THREE.Group();
    bayG.position.set(0, -0.026, 0);
    tubDatumG.add(bayG);

    const liner = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.044, 0.108), m.cargoFloorMat);
    bayG.add(liner);

    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.034, 0.098), m.anodizedGunmetal);
    divider.position.set(-0.015, 0.004, 0);
    bayG.add(divider);

    const miniRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.088, 8), m.stitchLeather);
    miniRoll.rotation.x = Math.PI / 2;
    miniRoll.position.set(-0.068, 0.004, 0);
    bayG.add(miniRoll);

    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.036, 0.094), m.orangeAccent);
    strap.position.set(-0.068, 0.004, 0);
    bayG.add(strap);

    const shadesCase = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.022, 0.044), m.matteBlack);
    shadesCase.position.set(0.048, -0.002, -0.018);
    bayG.add(shadesCase);
  }

  // Hinged Sculpted Candy-Red Upper Clamshell Lid (opens 68° around forward CNC hinge pin!)
  const tankHatchPivot = new THREE.Group();
  tankG.add(tankHatchPivot);

  const lidDatumG = new THREE.Group();
  lidDatumG.position.set(tankOriginX, tankOriginY, 0);
  lidDatumG.rotation.z = tankTilt;
  tankHatchPivot.add(lidDatumG);

  // Smooth upper clamshell shell sitting flush at y = +0.002 (≥16 mm inner clear above stowed pack handle!)
  const lidDomeSectionYZ = (yBase: number, yCrown: number, halfZ: number): Array<[number, number]> => {
    const rise = Math.max(0.012, yCrown - yBase);
    const wall = Math.min(0.012, rise * 0.45);
    const pts: Array<[number, number]> = [];
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * Math.PI;
      pts.push([yBase + Math.pow(Math.sin(theta), 0.72) * rise, Math.cos(theta) * halfZ]);
    }
    const inZ = Math.max(0.018, halfZ - wall);
    const inRise = Math.max(0.006, rise - wall);
    for (let i = steps; i >= 0; i--) {
      const theta = (i / steps) * Math.PI;
      pts.push([yBase + Math.pow(Math.sin(theta), 0.72) * inRise, Math.cos(theta) * inZ]);
    }
    return pts;
  };

  const tkCapLoft = createLoftedHull(
    [
      { x: -0.21, points: lidDomeSectionYZ(0.002, 0.028, 0.068) },
      { x: -0.14, points: lidDomeSectionYZ(0.002, 0.056, 0.094) },
      { x: -0.04, points: lidDomeSectionYZ(0.002, 0.072, 0.112) },
      { x: 0.08, points: lidDomeSectionYZ(0.002, 0.075, 0.114) },
      { x: 0.16, points: lidDomeSectionYZ(0.002, 0.064, 0.098) },
      { x: 0.225, points: lidDomeSectionYZ(0.002, 0.036, 0.068) },
    ],
    true,
    m.candyRed
  );
  lidDatumG.add(tkCapLoft);

  // Recessed interior LED dome bar mounted on lid underside in storage mode (lights bay when open!)
  if (tankMode === 'storage') {
    const domeBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.005, 0.016), m.ledDiffuser);
    domeBar.position.set(0.02, 0.048, 0);
    lidDatumG.add(domeBar);
  }

  // Miniature right-side internal gas-strut stay connecting lid underside
  lidDatumG.add(createTubeBetween([0.145, 0.012, 0.062], [0.065, 0.042, 0.062], 0.0032, m.chrome, 5, false));

  // Coplanar Inlaid Console Spine (`consoleG`) — EVERY cockpit element is strictly seated in lid-local space!
  const consoleG = new THREE.Group();
  consoleG.position.set(0.012, 0.066, 0);
  lidDatumG.add(consoleG);

  const consoleDeck = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.01, 0.092), m.anodizedGunmetal);
  consoleG.add(consoleDeck);

  // (a) Forward OLED Rider Interface Cluster (angled +15° up toward eye line, NEVER buried!)
  const uiGroup = new THREE.Group();
  uiGroup.position.set(0.104, 0.009, 0);
  uiGroup.rotation.z = -0.18;
  consoleG.add(uiGroup);

  const uiHousing = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.014, 0.068), m.matteBlack);
  uiGroup.add(uiHousing);

  const uiScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.052, 0.0025, 0.052),
    isClassic ? m.neutralPlateLight : m.lcdScreen
  );
  uiScreen.position.set(0, 0.0082, 0);
  uiGroup.add(uiScreen);

  // Anti-glare brow hood shielding OLED screen from overhead sun
  const uiHood = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.066), m.matteBlack);
  uiHood.position.set(0.028, 0.012, 0);
  uiHood.rotation.z = 0.25;
  uiGroup.add(uiHood);

  if (!isClassic) {
    [-0.024, 0.024].forEach((bz) => {
      const btn = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.004, 0.01), m.orangeAccent);
      btn.position.set(-0.026, 0.008, bz);
      uiGroup.add(btn);
    });
  }

  // (b) Recessed Qi2 Mag-Lock Phone Cradle (zero coil penetration, zero jaw clipping!)
  const phoneHolderG = new THREE.Group();
  phoneHolderG.position.set(-0.012, 0.005, 0);
  consoleG.add(phoneHolderG);

  const cradleBase = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.008, 0.078), m.cncBillet);
  phoneHolderG.add(cradleBase);

  const siliconePad = new THREE.Mesh(new THREE.BoxGeometry(0.124, 0.002, 0.068), m.knurledGrip);
  siliconePad.position.y = 0.004;
  phoneHolderG.add(siliconePad);

  // Visible Qi2 perimeter halo framing phone cradle outside footprint (zero clipping into phone body)
  if (!isClassic) {
    const qiRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.036, 0.0018, 5, 18),
      m.orangeAccent
    );
    qiRim.rotation.x = Math.PI / 2;
    qiRim.position.y = 0.0052;
    phoneHolderG.add(qiRim);
  }

  // Smartphone seated cleanly at y = +0.0098 (bottom y = +0.0053 strictly above silicone pad top +0.005!)
  const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.009, 0.064), m.matteBlack);
  phoneBody.position.y = 0.0098;
  phoneHolderG.add(phoneBody);

  const phoneFace = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.002, 0.054), m.phoneScreen);
  phoneFace.position.y = 0.015;
  phoneHolderG.add(phoneFace);

  // Bottom U-stop cradle lip & two non-clipping side rubberized clamp arms (inner Z = ±0.0325 vs phone ±0.032)
  const bottomStop = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.012, 0.044), m.anodizedGunmetal);
  bottomStop.position.set(-0.063, 0.009, 0);
  phoneHolderG.add(bottomStop);

  [-0.0345, 0.0345].forEach((jz) => {
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.013, 0.004), m.anodizedGunmetal);
    jaw.position.set(0.005, 0.01, jz);
    phoneHolderG.add(jaw);
  });

  // (c) Weatherproof Dual USB-C PD Pod & 0 mm-gap Braided Right-Angle Pigtail (electric mode only!)
  if (!isClassic) {
    const chgPod = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.011, 0.056), m.matteBlack);
    chgPod.position.set(-0.104, 0.006, 0);
    consoleG.add(chgPod);

    [-0.012, 0.012].forEach((pz) => {
      const usbPort = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.005, 0.012), m.orangeAccent);
      usbPort.position.set(-0.087, 0.008, pz);
      consoleG.add(usbPort);
    });

    // Continuous braided right-angle pigtail seated flush from USB-C receptacle into phone bottom port (0 mm gap)
    consoleG.add(
      createCurvedTube(
        [
          [-0.085, 0.008, 0.012],
          [-0.08, 0.014, 0.008],
          [-0.072, 0.014, 0.0],
        ],
        0.0026,
        m.orangeAccent,
        6,
        4
      )
    );
  }

  // Recessed flush billet chrome push-lock key bezel at aft parting edge
  const latchBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.006, 10), m.matteBlack);
  latchBezel.position.set(-0.156, 0.047, 0);
  latchBezel.rotation.z = 0.25;
  lidDatumG.add(latchBezel);
  const latchBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.007, 10), m.chrome);
  latchBtn.position.set(-0.156, 0.049, 0);
  latchBtn.rotation.z = 0.25;
  lidDatumG.add(latchBtn);

  const hingePivotWorld: Vec3Tuple = [
    tankOriginX + hingeLocalX * cosT,
    tankOriginY + hingeLocalX * sinT,
    0,
  ];
  registerCompartmentSubgroup(ctx, {
    id: 'm02_tank_hatch',
    partId: 'm02_tank',
    label: tankMode === 'battery' ? 'Tank Battery Bay' : 'Tank Storage Bay',
    group: tankHatchPivot,
    pivotLocal: hingePivotWorld,
    axisLocal: [0, 0, -1],
    maxAngleDeg: 68,
    motionType: 'hinge',
  });

  registerLabelAnchor(ctx, {
    id: 'm02_tank_shell',
    partId: 'm02_tank',
    label: isClassic
      ? 'Candy-Red Teardrop Storage Tank'
      : tankMode === 'battery'
        ? 'Candy-Red Tank & 48V 15Ah Battery'
        : 'Candy-Red Tank & Lockable Bay',
    detail: isClassic
      ? 'Hollow candy-red clamshell glovebox with EPDM seal, CNC hinge & passive phone cradle.'
      : 'Datum-locked teardrop tank with Qi2 cradle, OLED dash, IP65 USB-C PD & 68° clamshell bay.',
    category: 'Bodywork',
    targetObject: tankG,
    localOffset: [0.08, 0.84, 0.12],
    leaderDir: [0.2, 0.6, 0.8],
  });
  registerLabelAnchor(ctx, {
    id: 'm02_tank_console',
    partId: 'm02_tank',
    label: isClassic ? 'Passive Phone Cradle & Cover Plate' : 'Qi2 Cradle, USB-C PD & OLED Dash',
    detail: isClassic
      ? 'Mechanical phone cradle with rubberized jaws and analog blank bezel.'
      : 'Flush coplanar smartphone cradle, hooded OLED telemetry cluster and weatherproof USB-C pod.',
    category: 'Bodywork',
    targetObject: consoleG,
    localOffset: [0.02, 0.02, 0],
    leaderDir: [0.3, 1, 0],
  });

  ctx.registerPart(
    'm02_tank',
    isClassic
      ? 'Candy-Red Teardrop Storage Tank (Classic)'
      : tankMode === 'battery'
        ? 'Smart Candy-Red Tank (48V 15Ah + Console)'
        : 'Smart Candy-Red Tank (Storage + Console)',
    'Bodywork',
    isClassic
      ? 'High-gloss candy-red teardrop tank with hollow EPDM-sealed glovebox, CNC forward hinge, push-lock key bezel, and passive phone cradle.'
      : tankMode === 'battery'
        ? 'High-gloss candy-red teardrop console tank integrating a hooded OLED dash, recessed Qi2 phone cradle, IP65 dual USB-C PD pod, and a 68° hinged bay housing a removable 48V 15Ah (720Wh) battery.'
        : 'High-gloss candy-red teardrop console tank integrating a hooded OLED dash, recessed Qi2 phone cradle, IP65 dual USB-C PD pod, and a 68° hinged lockable storage glovebox.',
    tankG,
    [0.16, 0.42, 0]
  );

  // 4 & 5. Extended Overhanging Chopper Saddle (matte leather, zero plastic glare) & Handlebar-Height MOLLE Sissy Bar
  const seatLeatherMat = m.stitchLeather.clone();
  seatLeatherMat.roughness = 0.84;
  seatLeatherMat.metalness = 0.02;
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
    seatLeatherMat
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

  // Tall Handlebar-Height FOLD-DOWN Chopper Sissy Bar:
  // FIXED GEOMETRY: Concealed billet folding hinges tucked cleanly BELOW the rear seat pan (y = 0.736),
  // with the backrest cushion bottom lip seated FLUSH atop the rear saddle cushion (y = 0.802, zero gap!).
  const sissyG = new THREE.Group();
  const sissyAngle = Math.atan2(0.125, 0.54); // ~13 deg classic chopper rear rake
  const foldPivotX = -0.99;
  const foldPivotY = 0.736;

  // Concealed under-pan CNC billet folding hinge brackets & quick-release lock pins bolted under seat rails
  [-1, 1].forEach((side) => {
    const zSide = side * 0.088;
    // Under-seat rail brace from rear frame crossbar directly into recessed under-pan clevis
    sissyG.add(createTubeBetween([-0.64, 0.696, zSide], [foldPivotX, foldPivotY, zSide], 0.011, m.frameBlack, 8, false));

    // Compact concealed billet folding hinge clevis sitting cleanly below the cushion pan
    const clevis = createChamferedEnclosure(0.032, 0.032, 0.026, 0.006, m.cncBillet, { bevel: 0.003 });
    clevis.position.set(foldPivotX, foldPivotY, zSide);
    sissyG.add(clevis);

    // Compact flush red anodized quick-release lock pull-pin tucked under cushion lip
    const lockPin = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.018, 12), m.redAnodized);
    lockPin.rotation.x = Math.PI / 2;
    lockPin.position.set(foldPivotX + 0.012, foldPivotY - 0.01, zSide + side * 0.018);
    sissyG.add(lockPin);
  });
  // Transverse chrome hinge pivot shaft hidden cleanly beneath rear saddle tail
  sissyG.add(createTubeBetween([foldPivotX, foldPivotY, -0.104], [foldPivotX, foldPivotY, 0.104], 0.008, m.chrome, 10));

  // Articulated folding backrest assembly (folds 92° forward flush across top of quilted saddle!)
  const sissyFoldPivot = new THREE.Group();
  sissyG.add(sissyFoldPivot);

  // Continuous tubular uprights rising cleanly from under-pan hinge wrapping up behind saddle lip to y = 1.33m
  sissyFoldPivot.add(
    createCurvedTube(
      [
        [foldPivotX, foldPivotY, -0.088],
        [-1.032, 0.805, -0.092],
        [-1.064, 0.96, -0.092],
        [-1.098, 1.15, -0.092],
        [-1.122, 1.265, -0.09],
        [-1.134, 1.32, -0.048],
        [-1.14, 1.335, 0],
        [-1.134, 1.32, 0.048],
        [-1.122, 1.265, 0.09],
        [-1.098, 1.15, 0.092],
        [-1.064, 0.96, 0.092],
        [-1.032, 0.805, 0.092],
        [foldPivotX, foldPivotY, 0.088],
      ],
      0.0125,
      m.frameBlack,
      38,
      10
    )
  );

  // Structural horizontal tie bars spanning left-to-right folding uprights
  [0.83, 1.03, 1.23].forEach((hy) => {
    const hx = -1.032 - ((hy - 0.805) / (1.335 - 0.805)) * 0.108;
    sissyFoldPivot.add(createTubeBetween([hx, hy, -0.088], [hx, hy, 0.088], 0.009, m.frameBlack, 8, false));
  });

  // Coplanar tall backrest assembly seated FLUSH atop the rear saddle cushion (bottom y = 0.800, zero gap!)
  const sissyRackG = new THREE.Group();
  sissyRackG.position.set(-1.065, 1.036, 0);
  sissyRackG.rotation.z = sissyAngle;
  sissyFoldPivot.add(sissyRackG);

  // 1. Tall Rider-Facing Diamond-Quilted Backrest Cushion (+X side, height 0.46m -> bottom rests flush on saddle!)
  const padMesh = createChamferedEnclosure(0.04, 0.46, 0.172, 0.016, seatLeatherMat, {
    bevel: 0.008,
  });
  padMesh.position.set(0.024, 0.0, 0);
  sissyRackG.add(padMesh);

  const padTrim = createChamferedEnclosure(0.012, 0.468, 0.178, 0.014, m.candyRed, {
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
    pivotLocal: [foldPivotX, foldPivotY, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 92,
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
  forkG.add(createTubeBetween([0.34, 0.99, 0], [0.4325, 0.7645, 0], 0.016, m.steel, 10, false));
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
    // Standardized M6 ISO 4762 triple-clamp pinch bolts with DIN 125 washers
    forkG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [0.37, 0.97, z + side * 0.021],
        axis: [0, 0, side],
        lengthMm: 22,
        withWasher: true,
        name: `m02_fork_upper_clamp_m6_${side > 0 ? 'r' : 'l'}`,
      }),
      createStandardFastenerBolt({
        size: 'M6',
        pos: [0.48, 0.78, z + side * 0.021],
        axis: [0, 0, side],
        lengthMm: 22,
        withWasher: true,
        name: `m02_fork_lower_clamp_m6_${side > 0 ? 'r' : 'l'}`,
      })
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
  // Left fork leg internal hose guide grommet & M5 front brake caliper mount bolt
  forkG.add(
    createInternalRoutingGrommet({
      pos: [0.54, 0.67, -0.129],
      normal: [0.3, -0.1, -0.95],
      boreCount: 1,
      withSleeve: true,
      label: 'm02_fork_hose_grommet_l',
    })
  );
  forkG.add(
    createStandardFastenerBolt({
      size: 'M5',
      pos: [frontAxle[0] - 0.056, frontAxle[1] + 0.104, -0.115],
      axis: [0, 0, -1],
      lengthMm: 16,
      withWasher: true,
      name: 'm02_front_caliper_m5',
    })
  );

  const fCalAngle = Math.PI * 0.56;
  const fCalR = 0.112;
  const fCalX = frontAxle[0] + Math.cos(fCalAngle) * fCalR;
  const fCalY = frontAxle[1] + Math.sin(fCalAngle) * fCalR;
  const fCalRotZ = fCalAngle - Math.PI / 2;
  const fBanjoX = fCalX + 0.013 * Math.cos(fCalRotZ) - 0.0245 * Math.sin(fCalRotZ);
  const fBanjoY = fCalY + 0.013 * Math.sin(fCalRotZ) + 0.0245 * Math.cos(fCalRotZ);
  const fCal = createHydraulicCaliper(m.anodizedGunmetal, m.cncBillet);
  fCal.position.set(fCalX, fCalY, -0.072);
  fCal.rotation.z = fCalRotZ;
  forkG.add(fCal);

  // Twin sintered copper-bronze front brake pads straddling the 250 mm front rotor at z = -0.074
  const fPads = createFrictionBrakePadPair({
    radius: 0.125,
    thickness: 0.004,
    padWidth: 0.028,
    angleRad: fCalAngle,
    sideZ: -0.074,
    name: 'm02_front_brake_pads',
  });
  fPads.position.x = frontAxle[0];
  fPads.position.y = frontAxle[1];
  forkG.add(fPads);

  // CNC billet post-mount front caliper bracket anchoring caliper cleanly to left fork slider
  forkG.add(
    createTubeBetween(
      [frontAxle[0] - 0.056, frontAxle[1] + 0.104, -0.106],
      [fCalX - 0.004, fCalY, -0.082],
      0.0075,
      m.cncBillet,
      8,
      false
    )
  );

  // Front hydraulic brake hose routed cleanly from headtube junction down widened left fork leg to exact banjo above rotor crown
  forkG.add(
    createCableHarness(
      [
        [0.34, 0.99, -0.105],
        [0.48, 0.76, -0.132],
        [0.6, 0.56, -0.132],
        [fBanjoX - 0.028, fBanjoY + 0.036, -0.118],
        [fBanjoX, fBanjoY, -0.072],
      ],
      0.0036,
      m.matteBlack,
      [
        [0.48, 0.76, -0.132],
        [0.6, 0.56, -0.132],
      ],
      m.chrome
    )
  );

  const forkSteer = wrapPartSteerPivot(ctx, forkG, [0, 0, 0], headPivot, headAxis, 1, 'fork');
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
    // Standardized M8 shock eye thru-bolts with DIN 125 washers & DIN 985 Nyloc nuts
    shockG.add(
      createStandardFastenerBolt({
        size: 'M8',
        pos: [-0.56, 0.68, z + zSign * 0.012],
        axis: [0, 0, zSign],
        lengthMm: 34,
        withWasher: true,
        withNylocNut: true,
        name: `m02_shock_upper_m8_${zSign > 0 ? 'r' : 'l'}`,
      }),
      createStandardFastenerBolt({
        size: 'M8',
        pos: [-0.6, 0.33, z + zSign * 0.012],
        axis: [0, 0, zSign],
        lengthMm: 34,
        withWasher: true,
        withNylocNut: true,
        name: `m02_shock_lower_m8_${zSign > 0 ? 'r' : 'l'}`,
      })
    );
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

  // 9. Front Wheel (Classic non-electric wire-spoked cruiser OR All-Battery Structural Wheel in E-Bike view)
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
      structuralBatteryHub: !isClassic && tankMode !== 'battery',
      structuralBatteryMode: 'battery_only',
      wheelCenterWorld: frontAxle,
      partId: 'm02_front_wheel',
      labelCategory: isClassic || tankMode === 'battery' ? 'Wheels' : 'Powertrain',
      ctx,
    },
    m
  );
  fwG.add(fwSpin);
  const fBurnish = createSweptRotorBurnishOverlay({
    outerR: 0.121,
    innerR: 0.088,
    zOffset: 0.00215,
    name: 'm02_front_rotor_burnish',
  });
  fBurnish.position.z = -0.074;
  fwSpin.add(fBurnish);
  [-1, 1].forEach((side) => {
    const fHubBrg = createPrecisionBallBearing({
      outerR: 0.024,
      innerR: 0.011,
      width: 0.006,
      sealColor: 0x1a1f26,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: `m02_front_hub_bearing_${side > 0 ? 'r' : 'l'}`,
    });
    fHubBrg.position.z = side * 0.063;
    fwG.add(fHubBrg);
    const fGrease = createGreaseFilmCollar({
      radius: 0.011,
      width: 0.012,
      color: 0x2b74b8,
      name: `m02_front_axle_grease_${side > 0 ? 'r' : 'l'}`,
    });
    fGrease.position.z = side * 0.082;
    fwG.add(fGrease);
    if (side < 0) {
      fwG.add(
        createOringSealRing({
          radius: 0.0185,
          tubeR: 0.0011,
          pos: [0, 0, -0.09],
          axis: [0, 0, 1],
          name: 'm02_front_hub_endcap_oring_l',
        })
      );
    }
  });
  ctx.setFrontWheelSpin(fwSpin);
  wrapPartSteerPivot(ctx, fwG, frontAxle, headPivot, headAxis, 1, 'wheel');
  ctx.registerPart(
    'm02_front_wheel',
    isClassic || tankMode === 'battery'
      ? 'Front 20" Red-Rim Cruiser Wheel'
      : 'Front All-Battery Structural Wheel',
    isClassic || tankMode === 'battery' ? 'Wheels' : 'Powertrain',
    isClassic || tankMode === 'battery'
      ? '20×4.0" wire-spoked candy-red cruiser front wheel with street-tread fat rubber and mechanical disc rotor.'
      : 'Pure battery-only 20×4.0" structural front wheel featuring a 3-layer rim battery stack and 28-cell lithium hub battery drum (zero motor).',
    fwG,
    [0.56, 0.0, 0]
  );

  // 10. Rear Wheel (Classic mechanical | Mid-Drive mechanical 7-speed | Hub Motor with/without cassette)
  const useRearHubMotor = !isClassic && !isMidDrive;
  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createFatWheel(
    {
      outerR: 0.32,
      tubeR: 0.072,
      rimColorMat: m.candyRed,
      spokeStyle: 'wire',
      treadStyle: 'street',
      hasMotor: useRearHubMotor,
      showCassette: !isChainless,
      discSide: -1,
      structuralBatteryHub: useRearHubMotor && tankMode !== 'battery',
      partId: 'm02_rear_wheel',
      labelCategory: useRearHubMotor ? 'Powertrain' : 'Wheels',
      ctx,
    },
    m
  );
  rwG.add(rwSpin);
  const rBurnish = createSweptRotorBurnishOverlay({
    outerR: 0.106,
    innerR: 0.076,
    zOffset: 0.00215,
    name: 'm02_rear_rotor_burnish',
  });
  rBurnish.position.z = -0.072;
  rwSpin.add(rBurnish);
  [-1, 1].forEach((side) => {
    const rHubBrg = createPrecisionBallBearing({
      outerR: 0.024,
      innerR: 0.011,
      width: 0.007,
      sealColor: 0x1a1f26,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: `m02_rear_hub_bearing_${side > 0 ? 'r' : 'l'}`,
    });
    rHubBrg.position.z = side * 0.064;
    rwG.add(rHubBrg);
    const rGrease = createGreaseFilmCollar({
      radius: 0.011,
      width: 0.014,
      color: 0x2b74b8,
      name: `m02_rear_axle_grease_${side > 0 ? 'r' : 'l'}`,
    });
    rGrease.position.z = side * 0.081;
    rwG.add(rGrease);
    if (side < 0) {
      rwG.add(
        createOringSealRing({
          radius: 0.0185,
          tubeR: 0.0011,
          pos: [0, 0, -0.09],
          axis: [0, 0, 1],
          name: 'm02_rear_hub_endcap_oring_l',
        })
      );
    }
  });
  ctx.setRearWheelSpin(rwSpin);
  ctx.registerPart(
    'm02_rear_wheel',
    isClassic
      ? 'Rear 20" Red-Rim Classic Wheel'
      : isMidDrive
        ? 'Rear 20" Mechanical Cassette Wheel (Mid-Drive)'
        : isChainless
          ? 'Rear Direct-Drive Hub Motor Wheel (Chainless)'
          : 'Rear Red-Rim Hub Motor Wheel',
    useRearHubMotor ? 'Powertrain' : 'Wheels',
    isClassic
      ? 'Non-electric classic 20×4.0" wire-spoked candy-red cruiser rear wheel with mechanical freewheel gears and disc brake.'
      : isMidDrive
        ? 'Lightweight wire-spoked candy-red rear wheel with 7-speed mechanical cassette driven by the BB mid-drive motor (zero unsprung hub motor weight).'
        : isChainless
          ? 'Pure direct-drive brushless rear hub motor laced to a candy-red fat cruiser rim—zero chain, cassette, or derailleur.'
          : 'High-output rear hub motor laced to a candy-red wide cruiser rim with sculpted street-tread fat tire and 7-speed cassette.',
    rwG,
    [-0.56, 0.0, 0],
    isChainless
      ? undefined
      : {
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

    // Right-side (+Z) Cruiser E-Bike Half-Twist Rotary Throttle + Mode/Kill Pod + Throttle Cable!
    if (side === 1 && !isClassic) {
      const throttleCam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0255, 0.0255, 0.026, 16),
        m.anodizedGunmetal
      );
      throttleCam.rotation.x = Math.PI / 2;
      throttleCam.position.set(0.08, 1.24, 0.244);
      barG.add(throttleCam);

      const twistBarrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0215, 0.0215, 0.062, 16),
        m.knurledGrip
      );
      twistBarrel.rotation.x = Math.PI / 2;
      twistBarrel.position.set(0.08, 1.24, 0.285);
      barG.add(twistBarrel);

      const stopCollar = new THREE.Mesh(
        new THREE.TorusGeometry(0.0225, 0.0028, 8, 16),
        m.candyRed
      );
      stopCollar.position.set(0.08, 1.24, 0.256);
      barG.add(stopCollar);

      const switchPod = createChamferedEnclosure(0.028, 0.032, 0.022, 0.005, m.matteBlack, { bevel: 0.002 });
      switchPod.position.set(0.095, 1.248, 0.222);
      barG.add(switchPod);
      const killBtn = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.01, 0.01), m.candyRed);
      killBtn.position.set(0.082, 1.258, 0.222);
      barG.add(killBtn);

      // Dedicated braided throttle cable looping smoothly from cam housing down into headtube
      barG.add(
        createCableHarness(
          [
            [0.102, 1.242, 0.244],
            [0.2, 1.15, 0.165],
            [0.33, 1.0, 0.105],
          ],
          0.0034,
          m.orangeAccent
        )
      );
    }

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

  const barSteer = wrapPartSteerPivot(ctx, barG, [0, 0, 0], headPivot, headAxis, 1, 'bars');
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

  // 13. Drivetrain & Pedals (Hub+Chain | Standard Off-the-Shelf BB Mid-Drive | Chainless Direct-Drive Footpegs)
  if (isChainless) {
    const pegG = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.32, 14), m.cncBillet);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(-0.01, 0.26, 0);
    pegG.add(shaft);

    [-1, 1].forEach((side) => {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.024, 14), m.candyRed);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(-0.01, 0.26, side * 0.088);
      pegG.add(collar);

      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.1, 14), m.knurledGrip);
      peg.rotation.x = Math.PI / 2;
      peg.position.set(-0.01, 0.26, side * 0.155);
      peg.castShadow = true;
      pegG.add(peg);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.01, 12), m.cncBillet);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(-0.01, 0.26, side * 0.208);
      pegG.add(cap);
    });

    ctx.registerPart(
      'm02_drivetrain',
      'Direct-Drive Forward Footpegs (Chainless)',
      'Chassis',
      'Minimalist chainless & gearless setup: knurled CNC billet forward cruiser footpegs with anodized red collars replacing crankset, chain, and derailleur.',
      pegG,
      [0, -0.14, 0.28]
    );
  } else {
    const dtG = buildDrivetrainAssembly(ctx, [-0.01, 0.26, 0], [rearAxle[0], rearAxle[1], 0], 0.105, 'm02_drivetrain', 0.155);

    if (isMidDrive) {
      // Accurate White-Labeled Off-the-Shelf 68–73mm Bottom-Bracket Coaxial Mid-Drive Motor (750W–1000W class)
      // Fits cleanly inside Cruiser's open lower cradle at [-0.01, 0.26, 0] rotated 34° upward toward downtube!
      const mdG = new THREE.Group();
      mdG.position.set(-0.01, 0.26, 0);
      mdG.rotation.z = 0.52;
      dtG.add(mdG);

      // Cylindrical finned die-cast brushless motor barrel tucked forward-up ahead of BB spindle
      const motorBarrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.056, 0.128, 16),
        m.anodizedGunmetal
      );
      motorBarrel.rotation.x = Math.PI / 2;
      motorBarrel.position.set(0.098, 0.0, -0.008);
      motorBarrel.castShadow = true;
      mdG.add(motorBarrel);

      // 12 radial machined aluminum cooling fins wrapping the motor barrel
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, 0.112), m.cncBillet);
        fin.position.set(0.098 + Math.cos(a) * 0.056, Math.sin(a) * 0.056, -0.008);
        fin.rotation.z = a;
        mdG.add(fin);
      }

      // Concentric planetary reduction gearcase bridging motor barrel cleanly onto BB spindle
      const gearBridge = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.088, 0.056), m.matteBlack);
      gearBridge.position.set(0.048, 0, 0.024);
      mdG.add(gearBridge);

      // Integrated sine-wave controller side housing on non-drive (-Z) face
      const ctrlCap = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.072, 0.032), m.anodizedGunmetal);
      ctrlCap.position.set(0.076, -0.006, -0.058);
      mdG.add(ctrlCap);

      // Offset billet CNC narrow-wide spider bash guard ring framing chainring
      const bashRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.106, 0.0055, 6, 20),
        m.candyRed
      );
      bashRing.position.set(0, 0, 0.084);
      mdG.add(bashRing);

      // Anti-rotation steel torque-arm brace clamping motor housing solidly onto cruiser keel/downtube
      dtG.add(createTubeBetween([0.085, 0.305, -0.04], [0.22, 0.25, -0.02], 0.009, m.cncBillet, 8));
      dtG.add(createTubeBetween([0.085, 0.305, 0.02], [0.22, 0.25, 0.02], 0.009, m.cncBillet, 8));

      // Armored orange HV power cable connecting mid-drive controller cleanly into downtube loom
      dtG.add(
        createCableHarness(
          [
            [0.06, 0.31, -0.06],
            [0.2, 0.3, -0.032],
            [0.32, 0.45, -0.03],
            [0.35, 0.65, -0.028],
          ],
          0.0045,
          m.orangeAccent,
          [[0.32, 0.45, -0.03]],
          m.cncBillet
        )
      );

      registerLabelAnchor(ctx, {
        id: 'm02_mid_drive_unit',
        partId: 'm02_drivetrain',
        label: '1000W BB Coaxial Mid-Drive Motor',
        detail: 'Standard 68–73mm bottom-bracket reduction mid-drive with cooling fins, torque arm & bash ring.',
        category: 'Powertrain',
        targetObject: mdG,
        localOffset: [0.098, 0.056, 0.04],
        leaderDir: [0.5, 0.4, 0.8],
      });
    }

    ctx.registerPart(
      'm02_drivetrain',
      isMidDrive
        ? '1000W BB Mid-Drive Motor & Chain Drive'
        : 'Cruiser Crankset & Chain Drive',
      isMidDrive ? 'Powertrain' : 'Drivetrain',
      isMidDrive
        ? 'Standard off-the-shelf 68–73mm bottom-bracket coaxial mid-drive motor with finned brushless barrel, planetary gearcase, controller cap, downtube torque-arm clamp, and chain drive.'
        : 'Forward-positioned cruiser crankset with BB spindle, closed roller chain, alloy pedals, and rear derailleur.',
      dtG,
      [0, -0.14, 0.34]
    );
  }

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
        0.0028,
        m.frameBlack,
        14,
        6
      )
    );
    const fEyelet = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 8), m.cncBillet);
    fEyelet.rotation.x = Math.PI / 2;
    fEyelet.position.set(fLipX, fLipY, side * 0.069);
    frontFenderSteer.add(fEyelet);
    frontFenderSteer.add(
      createStandardFastenerBolt({
        size: 'M5',
        pos: [fLipX, fLipY, side * 0.073],
        axis: [0, 0, side],
        lengthMm: 14,
        withWasher: true,
        name: `m02_front_fender_m5_${side > 0 ? 'r' : 'l'}`,
      })
    );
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
    rfExpG.add(
      createStandardFastenerBolt({
        size: 'M5',
        pos: [rLipX, rLipY, side * 0.074],
        axis: [0, 0, side],
        lengthMm: 14,
        withWasher: true,
        name: `m02_rear_fender_m5_${side > 0 ? 'r' : 'l'}`,
      })
    );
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
