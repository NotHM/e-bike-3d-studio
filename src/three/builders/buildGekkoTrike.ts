import * as THREE from 'three';
import {
  attachHeadlightBeam,
  buildExtendedTwoSeater,
  createCableHarness,
  createCurvedTube,
  createFatWheel,
  createHardwareFasteners,
  createHydraulicCaliper,
  createRollerChainLoop,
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

export function buildGekkoTrike(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const frontX = 0.36;
  const frontY = 0.26;
  const trackHalf = 0.4;
  const rearAxle: Vec3Tuple = [-0.78, 0.33, 0];

  // 1. Acid-Lime Hydroformed Aluminum Cross-Frame
  const frameG = new THREE.Group();
  // Main hydroformed spine boom sloping forward toward crank boom & back to seat pivot
  frameG.add(
    createCurvedTube(
      [
        [0.64, 0.38, 0],
        [0.34, 0.3, 0],
        [-0.14, 0.27, 0],
        [-0.34, 0.34, 0],
      ],
      0.03,
      m.limeAnodized,
      26,
      14
    )
  );

  // Transverse hydroformed front crossbeam out to steering kingpins
  frameG.add(
    createCurvedTube(
      [
        [frontX, 0.265, -0.34],
        [0.32, 0.3, 0],
        [frontX, 0.265, 0.34],
      ],
      0.022,
      m.limeAnodized,
      22,
      12
    )
  );

  // Steerable kingpin knuckles, stub axles & inward disc calipers
  [-1, 1].forEach((side) => {
    const zKing = side * 0.34;
    const knuckleSteerG = new THREE.Group();
    frameG.add(knuckleSteerG);
    registerSteerableSubgroup(
      ctx,
      knuckleSteerG,
      [frontX, frontY, zKing],
      [-0.015, 0.1, 0],
      0.85
    );
    knuckleSteerG.add(
      createTubeBetween(
        [frontX, 0.22, zKing],
        [frontX - 0.015, 0.32, zKing],
        0.014,
        m.matteBlack
      )
    );
    knuckleSteerG.add(
      createTubeBetween(
        [frontX, frontY, zKing],
        [frontX, frontY, side * trackHalf],
        0.012,
        m.matteBlack
      )
    );
    const fCal = createHydraulicCaliper(m.matteBlack, m.steel);
    fCal.position.set(frontX - 0.052, frontY + 0.058, side * 0.352);
    knuckleSteerG.add(fCal);
  });

  // Acid-lime rear triangle stays + folding hinge bridge
  [-1, 1].forEach((side) => {
    const zDrop = side * 0.075;
    frameG.add(
      createTubeBetween([-0.32, 0.34, side * 0.03], [rearAxle[0], rearAxle[1], zDrop], 0.016, m.limeAnodized)
    );
    frameG.add(
      createTubeBetween([-0.42, 0.56, side * 0.055], [rearAxle[0], rearAxle[1], zDrop], 0.013, m.limeAnodized)
    );
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.044, 0.012), m.limeAnodized);
    drop.position.set(rearAxle[0], rearAxle[1], zDrop);
    frameG.add(drop);
  });
  frameG.add(createTubeBetween([-0.42, 0.56, -0.055], [-0.42, 0.56, 0.055], 0.014, m.limeAnodized));
  frameG.add(createTubeBetween([-0.34, 0.34, 0], [-0.42, 0.56, -0.055], 0.014, m.limeAnodized));
  frameG.add(createTubeBetween([-0.34, 0.34, 0], [-0.42, 0.56, 0.055], 0.014, m.limeAnodized));

  // Laser-cut hydroformed acid-lime gussets at crossbeam T-junction & rear folding hinge
  const frontGusset = createTrussPlateWithCutouts(
    [
      [-0.068, -0.018],
      [0.068, -0.018],
      [0.056, 0.024],
      [-0.056, 0.024],
    ],
    [
      [
        [-0.032, -0.006],
        [-0.008, -0.006],
        [-0.008, 0.01],
        [-0.028, 0.01],
      ],
      [
        [0.008, -0.006],
        [0.032, -0.006],
        [0.028, 0.01],
        [0.008, 0.01],
      ],
    ],
    0.095,
    m.limeAnodized
  );
  frontGusset.position.set(0.325, 0.295, 0);
  frameG.add(frontGusset);

  const rearGusset = createTrussPlateWithCutouts(
    [
      [-0.05, -0.038],
      [0.048, -0.038],
      [0.034, 0.048],
      [-0.038, 0.044],
    ],
    [
      [
        [-0.016, -0.012],
        [0.016, -0.012],
        [0.01, 0.016],
        [-0.012, 0.014],
      ],
    ],
    0.064,
    m.limeAnodized
  );
  rearGusset.position.set(-0.37, 0.42, 0);
  frameG.add(rearGusset);

  // Folding hinge hardware fasteners
  frameG.add(
    createHardwareFasteners(
      [
        { pos: [-0.37, 0.42, 0.034], dir: [0, 0, 1] },
        { pos: [-0.37, 0.42, -0.034], dir: [0, 0, -1] },
        { pos: [0.325, 0.295, 0.05], dir: [0, 0, 1] },
        { pos: [0.325, 0.295, -0.05], dir: [0, 0, -1] },
      ],
      0.0052,
      0.0048,
      m.anodizedGunmetal
    )
  );

  // Signature Model 08 graphics along main front boom & rear stays
  [-0.031, 0.031].forEach((z) => {
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.038), m.neutralPlateLight);
    decal.userData.isDecal = true;
    decal.position.set(0.49, 0.338, z);
    decal.rotation.z = 0.25;
    if (z < 0) decal.rotation.y = Math.PI;
    frameG.add(decal);
  });

  const rCal = createHydraulicCaliper(m.matteBlack, m.steel);
  rCal.position.set(rearAxle[0] + 0.052, rearAxle[1] + 0.072, -0.068);
  frameG.add(rCal);

  registerLabelAnchor(ctx, {
    id: 'm08_frame_spine',
    partId: 'm08_frame',
    label: 'Hydroformed Lime Spine',
    detail: 'Main central aluminum spine tube supporting rider and crank boom.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.1, 0.28, 0],
    leaderDir: [0.2, -0.8, 0.5],
  });
  registerLabelAnchor(ctx, {
    id: 'm08_frame_crossbeam',
    partId: 'm08_frame',
    label: 'Transverse Steering Beam',
    detail: 'Curved front crossbeam out to left and right steering kingpins.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.34, 0.285, 0.2],
    leaderDir: [0.4, 0.4, 0.8],
  });
  registerLabelAnchor(ctx, {
    id: 'm08_frame_hinge',
    partId: 'm08_frame',
    label: 'Folding Hinge Gusset',
    detail: 'Laser-cut reinforced folding pivot junction behind the seat.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [-0.37, 0.42, 0.036],
    leaderDir: [-0.2, 0.6, 0.8],
  });
  registerLabelAnchor(ctx, {
    id: 'm08_frame_stays',
    partId: 'm08_frame',
    label: 'Rear Stay Triangle',
    detail: 'Triangulated lime rear dropouts with hydraulic disc caliper.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [-0.58, 0.44, 0.065],
    leaderDir: [-0.6, 0.5, 0.6],
  });

  ctx.registerPart(
    'm08_frame',
    'Hydroformed Lime Cross-Frame',
    'Chassis',
    'Iconic acid-lime folding hydroformed aluminum cross-frame with transverse steering beam and triangulated rear stays.',
    frameG,
    [0, 0.08, 0],
    {
      m08_front_wheel_left: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m08_front_wheel_right: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, -1] },
      m08_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m08_seat: { maxSocketOverlap: 0.018, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m08_bars: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m08_drivetrain: { maxSocketOverlap: 0.04, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m08_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, -1, 0] },
    }
  );

  // 2. Left & Right 20" Spoked Street Front Wheels
  [-1, 1].forEach((side) => {
    const isLeft = side > 0;
    const fwG = new THREE.Group();
    fwG.position.set(frontX, frontY, side * trackHalf);
    const fwSpin = createFatWheel(
      {
        outerR: 0.26,
        tubeR: 0.03,
        rimColorMat: m.rimBlack,
        spokeStyle: 'wire',
        treadStyle: 'street',
        hasMotor: false,
        discSide: isLeft ? -1 : 1,
        discR: 0.09,
        showReflector: false,
        showSidewallStripe: true,
        partId: isLeft ? 'm08_front_wheel_left' : 'm08_front_wheel_right',
        labelCategory: 'Wheels',
        ctx,
      },
      m
    );
    fwG.add(fwSpin);
    ctx.setFrontWheelSpin(fwSpin);
    wrapPartSteerPivot(
      ctx,
      fwG,
      [frontX, frontY, side * trackHalf],
      [frontX, frontY, side * 0.34],
      [-0.015, 0.1, 0],
      0.85
    );
    ctx.registerPart(
      isLeft ? 'm08_front_wheel_left' : 'm08_front_wheel_right',
      isLeft ? 'Front Left 20" Street Wheel' : 'Front Right 20" Street Wheel',
      'Wheels',
      '20-inch lightweight wire-spoked recumbent wheel with low-resistance reflective sidewall tire and disc rotor.',
      fwG,
      [0.34, 0.02, side * 0.42]
    );
  });

  // 3. Rear 26" Spoked Hub Motor Drive Wheel
  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createFatWheel(
    {
      outerR: 0.33,
      tubeR: 0.032,
      rimColorMat: m.rimBlack,
      spokeStyle: 'wire',
      treadStyle: 'street',
      hasMotor: true,
      discSide: -1,
      discR: 0.095,
      showReflector: false,
      showSidewallStripe: true,
      structuralBatteryHub: true,
      partId: 'm08_rear_wheel',
      labelCategory: 'Powertrain',
      ctx,
    },
    m
  );
  rwG.add(rwSpin);
  ctx.setRearWheelSpin(rwSpin);
  ctx.registerPart(
    'm08_rear_wheel',
    'Rear 26" Hub Motor Drive Wheel',
    'Powertrain',
    '26-inch wire-laced rear drive wheel with brushless hub motor, reflective street sidewall, and 10-speed cassette.',
    rwG,
    [-0.54, 0.0, 0],
    {
      m08_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // 4. Reclined Breathable Mesh Recumbent Bucket Seat (or Extended 2-Seater)
  if (ctx.twoSeaterMode) {
    buildExtendedTwoSeater(ctx, {
      id: 'm08_seat',
      ox: -0.24,
      oy: 0.42,
      riderLen: 0.24,
      passLen: 0.56,
      stepY: 0.3,
      backHeight: 0.26,
      backLean: -0.22,
      frontLift: 0.04,
      pipingMat: m.limeAnodized,
      cowlMat: m.matteBlack,
      supportMounts: [
        [
          [-0.24, 0.3, -0.08],
          [-0.24, 0.42, -0.08],
        ],
        [
          [-0.24, 0.3, 0.08],
          [-0.24, 0.42, 0.08],
        ],
        [
          [-0.78, 0.33, -0.075],
          [-0.76, 0.71, -0.085],
        ],
        [
          [-0.78, 0.33, 0.075],
          [-0.76, 0.71, 0.085],
        ],
        [
          [-0.42, 0.56, -0.055],
          [-0.68, 0.71, -0.085],
        ],
        [
          [-0.42, 0.56, 0.055],
          [-0.68, 0.71, 0.085],
        ],
        [
          [-0.52, 0.592, -0.09],
          [-0.52, 0.706, -0.09],
        ],
        [
          [-0.52, 0.592, 0.09],
          [-0.52, 0.706, 0.09],
        ],
        [
          [-0.5, 0.336, -0.056],
          [-0.5, 0.34, -0.135],
        ],
        [
          [-0.5, 0.336, 0.056],
          [-0.5, 0.34, 0.135],
        ],
      ],
      pegPos: [-0.5, 0.34, 0.135],
      mechanicalFits: {
        m08_frame: { maxSocketOverlap: 0.018, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      },
    });
  } else {
    const seatG = new THREE.Group();
    // Tubular aluminum side seat frame rails anchored to main spine & rear seatstay bridge
    [-0.135, 0.135].forEach((z) => {
      seatG.add(
        createCurvedTube(
          [
            [0.06, 0.31, z],
            [-0.14, 0.29, z],
            [-0.26, 0.36, z],
            [-0.48, 0.78, z * 0.88],
          ],
          0.011,
          m.frameBlack,
          20,
          10
        )
      );
      seatG.add(createTubeBetween([-0.14, 0.28, 0], [-0.14, 0.29, z], 0.01, m.frameBlack));
      seatG.add(createTubeBetween([-0.42, 0.56, z * 0.4], [-0.39, 0.6, z * 0.92], 0.01, m.frameBlack));
    });
    seatG.add(createTubeBetween([-0.48, 0.78, -0.118], [-0.48, 0.78, 0.118], 0.011, m.frameBlack));
    seatG.add(createTubeBetween([0.06, 0.31, -0.135], [0.06, 0.31, 0.135], 0.01, m.frameBlack));

    // Contoured beveled recumbent mesh seat pan & ergonomic curved backrest with side bolsters
    const panShape = new THREE.Shape();
    panShape.moveTo(-0.13, 0.0);
    panShape.lineTo(0.12, 0.0);
    panShape.quadraticCurveTo(0.14, 0.024, 0.07, 0.026);
    panShape.lineTo(-0.1, 0.024);
    panShape.quadraticCurveTo(-0.15, 0.02, -0.13, 0.0);
    panShape.closePath();
    const panGeo = new THREE.ExtrudeGeometry(panShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    panGeo.translate(0, 0, -0.12);
    // Continuous seamless seat pan + lumbar transition bridge (eliminates pan/backrest gap)
    const panMesh = new THREE.Mesh(panGeo, m.seatLeather);
    panMesh.position.set(-0.08, 0.308, 0);
    panMesh.rotation.z = -0.1;
    panMesh.castShadow = true;
    seatG.add(panMesh);

    const lumbarBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.242, 14), m.seatLeather);
    lumbarBridge.rotation.x = Math.PI / 2;
    lumbarBridge.position.set(-0.215, 0.335, 0);
    lumbarBridge.castShadow = true;
    seatG.add(lumbarBridge);

    // Contoured S-curved breathable mesh backrest + curved headrest profile (matches Recumbent photo)
    const backShape = new THREE.Shape();
    backShape.moveTo(-0.014, -0.245);
    backShape.lineTo(0.014, -0.245);
    backShape.quadraticCurveTo(0.032, -0.1, 0.01, 0.04);
    backShape.quadraticCurveTo(-0.012, 0.16, 0.022, 0.255);
    backShape.quadraticCurveTo(0.012, 0.275, -0.012, 0.265);
    backShape.quadraticCurveTo(-0.034, 0.15, -0.014, 0.035);
    backShape.quadraticCurveTo(0.008, -0.1, -0.014, -0.245);
    backShape.closePath();

    const backGeo = new THREE.ExtrudeGeometry(backShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 2,
      curveSegments: 16,
    });
    backGeo.translate(0, 0, -0.12);
    const backMesh = new THREE.Mesh(backGeo, m.recumbentMeshSeat);
    backMesh.position.set(-0.36, 0.56, 0);
    backMesh.rotation.z = 0.52;
    backMesh.castShadow = true;
    seatG.add(backMesh);

    // Curved headrest top cushion & CNC clamp bracket
    const headrest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.21, 14),
      m.seatLeather
    );
    headrest.rotation.x = Math.PI / 2;
    headrest.position.set(-0.485, 0.785, 0);
    seatG.add(headrest);

    const headrestClamp = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.022, 0.095), m.cncBillet);
    headrestClamp.position.set(-0.478, 0.778, 0);
    seatG.add(headrestClamp);

    // Curved side lumbar bolsters wrapping breathable backrest
    [-0.122, 0.122].forEach((z) => {
      seatG.add(
        createCurvedTube(
          [
            [-0.23, 0.34, z],
            [-0.285, 0.46, z],
            [-0.365, 0.57, z * 0.98],
            [-0.445, 0.695, z * 0.94],
            [-0.485, 0.785, z * 0.9],
          ],
          0.014,
          m.seatLeather,
          16,
          8
        )
      );
    });

    registerLabelAnchor(ctx, {
      id: 'm08_seat_mesh',
      partId: 'm08_seat',
      label: 'Reclined Mesh Bucket Seat',
      detail: 'Breathable S-curved recumbent seat with padded headrest & bolsters.',
      category: 'Bodywork',
      targetObject: seatG,
      localOffset: [-0.36, 0.58, 0],
      leaderDir: [-0.4, 0.9, 0.2],
    });
    ctx.registerPart(
      'm08_seat',
      'Ergonomic Mesh Recumbent Seat',
      'Bodywork',
      'Reclined breathable mesh recumbent bucket seat with lightweight tubular rails and integrated lumbar support.',
      seatG,
      [-0.16, 0.38, 0]
    );
  }

  // 5. Direct Side-Stick Steering Joysticks & Tie-Rod Linkage
  const barG = new THREE.Group();
  // Cross steering bridge under seat pan + dual tie-rods out to kingpins
  barG.add(createTubeBetween([-0.02, 0.275, -0.25], [-0.02, 0.275, 0.25], 0.011, m.frameBlack));
  barG.add(createTubeBetween([-0.02, 0.275, 0], [-0.02, 0.295, 0], 0.012, m.frameBlack));

  [-1, 1].forEach((side) => {
    // Steering tie-rod forward from cockpit pivot to front kingpin arm
    barG.add(
      createTubeBetween(
        [0.0, 0.275, side * 0.22],
        [frontX - 0.04, 0.25, side * 0.34],
        0.007,
        m.matteBlack
      )
    );
    // Upright joystick handlebar rising beside rider hips (pivots cleanly on side-stick bearing)
    const joySteerG = new THREE.Group();
    barG.add(joySteerG);
    registerSteerableSubgroup(ctx, joySteerG, [-0.02, 0.275, side * 0.25], [0, 1, 0], 0.85);
    joySteerG.add(
      createCurvedTube(
        [
          [-0.02, 0.275, side * 0.25],
          [-0.01, 0.44, side * 0.275],
          [0.02, 0.59, side * 0.265],
        ],
        0.012,
        m.frameBlack,
        16,
        10
      )
    );
    const foamGrip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.13, 12),
      m.knurledGrip
    );
    foamGrip.rotation.z = -0.18;
    foamGrip.position.set(0.015, 0.55, side * 0.268);
    joySteerG.add(foamGrip);

    const gripCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.017, 0.017, 0.012, 12),
      m.cncBillet
    );
    gripCap.rotation.z = -0.18;
    gripCap.position.set(0.026, 0.614, side * 0.268);
    joySteerG.add(gripCap);

    const brakeLever = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.016), m.anodizedGunmetal);
    brakeLever.position.set(0.055, 0.54, side * 0.268);
    brakeLever.rotation.z = -0.45;
    joySteerG.add(brakeLever);
    joySteerG.add(
      createHardwareFasteners(
        [{ pos: [0.025, 0.552, side * 0.278], dir: [0, 0, side] }],
        0.0042,
        0.004,
        m.cncBillet
      )
    );
  });

  registerLabelAnchor(ctx, {
    id: 'm08_bars_sticks',
    partId: 'm08_bars',
    label: 'Side-Stick Steering Grips',
    detail: 'Dual direct under-seat joysticks with vertical brake levers.',
    category: 'Cockpit',
    targetObject: barG,
    localOffset: [0.02, 0.56, 0.27],
    leaderDir: [0.2, 0.8, 0.6],
  });
  registerLabelAnchor(ctx, {
    id: 'm08_bars_tierods',
    partId: 'm08_bars',
    label: 'Steering Tie-Rod Linkage',
    detail: 'Twin tie-rods linking cockpit pivots to left & right front kingpins.',
    category: 'Cockpit',
    targetObject: barG,
    localOffset: [0.18, 0.26, -0.28],
    leaderDir: [0.3, -0.3, -0.9],
  });

  ctx.registerPart(
    'm08_bars',
    'Direct Side-Stick Steering Grips',
    'Cockpit',
    'Ergonomic dual side-stick recumbent steering joysticks with foam grips, vertical brake levers, and direct tie-rod linkage.',
    barG,
    [0.08, 0.34, 0]
  );

  // 6. Telescoping Front Boom, Forward 5-Arm Crankset & Full-Length Chain Tubes
  const dtG = new THREE.Group();
  // Black telescoping front boom sliding cleanly out of the acid-lime main spine
  dtG.add(createTubeBetween([0.58, 0.365, 0], [0.92, 0.44, 0], 0.024, m.matteBlack, 14));

  const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.095, 16), m.matteBlack);
  bb.rotation.x = Math.PI / 2;
  bb.position.set(0.92, 0.44, 0);
  dtG.add(bb);

  const chainZ = 0.068;
  const armZ = 0.098;
  const pedalZ = 0.145;
  const crankSpin = new THREE.Group();
  crankSpin.position.set(0.92, 0.44, 0);
  dtG.add(crankSpin);
  ctx.setCrankSpin(crankSpin);

  const spindle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, armZ * 2 + 0.01, 12),
    m.steel
  );
  spindle.rotation.x = Math.PI / 2;
  crankSpin.add(spindle);

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.005, 24), m.matteBlack);
  ring.rotation.x = Math.PI / 2;
  ring.position.z = chainZ;
  crankSpin.add(ring);

  // 5-arm cutout crank spider & chainring bolts (matching Recumbent photo)
  const spiderArms = 5;
  const spiderOuter: Array<[number, number]> = [];
  for (let i = 0; i < spiderArms * 2; i++) {
    const a = (i / (spiderArms * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.078 : 0.036;
    spiderOuter.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const spiderHoles: Array<Array<[number, number]>> = [];
  const centerHole: Array<[number, number]> = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    centerHole.push([Math.cos(a) * 0.018, Math.sin(a) * 0.018]);
  }
  spiderHoles.push(centerHole);
  const spiderMesh = createTrussPlateWithCutouts(spiderOuter, spiderHoles, 0.006, m.anodizedGunmetal);
  spiderMesh.position.z = chainZ + 0.005;
  crankSpin.add(spiderMesh);

  const ringBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  for (let i = 0; i < spiderArms; i++) {
    const a = (i / spiderArms) * Math.PI * 2;
    ringBolts.push({
      pos: [Math.cos(a) * 0.064, Math.sin(a) * 0.064, chainZ + 0.009],
      dir: [0, 0, 1],
    });
  }
  crankSpin.add(createHardwareFasteners(ringBolts, 0.0045, 0.004, m.cncBillet));

  const ringBash = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.005, 8, 26), m.cncBillet);
  ringBash.position.z = chainZ + 0.005;
  crankSpin.add(ringBash);

  [1, -1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.145, 0.012), m.frameBlack);
    arm.position.set(0, side * 0.065, side * armZ);
    crankSpin.add(arm);

    const pSpindle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, Math.abs(pedalZ - armZ) + 0.02, 10),
      m.steel
    );
    pSpindle.rotation.x = Math.PI / 2;
    pSpindle.position.set(0, side * 0.13, side * ((armZ + pedalZ) * 0.5));
    crankSpin.add(pSpindle);

    const pPivot = new THREE.Group();
    pPivot.position.set(0, side * 0.13, side * pedalZ);
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.078), m.matteBlack);
    pBody.castShadow = true;
    pPivot.add(pBody);
    crankSpin.add(pPivot);
    ctx.addPedalCounter(pPivot);
  });

  // Real toothed ISO 606 12.70 mm long-boom roller chain loop (48T front -> 16T rear) with idler pulley
  const isoPitch = 0.0127;
  const gFrontR = isoPitch / (2 * Math.sin(Math.PI / 48));
  const gRearR = isoPitch / (2 * Math.sin(Math.PI / 16));
  dtG.add(
    createRollerChainLoop(
      [0.92, 0.44, 0],
      [rearAxle[0], rearAxle[1], 0],
      gFrontR,
      gRearR,
      chainZ,
      m.matteBlack,
      m.steel,
      { skipFrontSprocket: true, animatedCtx: ctx, frontTeeth: 48, rearTeeth: 16 }
    )
  );
  // Chain idler pulley & rear derailleur
  const idler = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 14), m.matteBlack);
  idler.rotation.x = Math.PI / 2;
  idler.position.set(0.24, 0.275, chainZ);
  dtG.add(idler);
  dtG.add(createTubeBetween([0.24, 0.29, 0.01], [0.24, 0.275, chainZ], 0.007, m.frameBlack));

  const der = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.085, 0.02), m.matteBlack);
  der.position.set(rearAxle[0] + 0.014, rearAxle[1] - 0.055, chainZ + 0.006);
  der.rotation.z = 0.22;
  dtG.add(der);

  // Routed boom cable harness (derailleur housing + power loom along boom -> spine -> rear derailleur)
  dtG.add(
    createCableHarness(
      [
        [0.86, 0.415, 0.024],
        [0.62, 0.355, 0.028],
        [0.32, 0.282, 0.032],
        [-0.14, 0.252, 0.032],
        [-0.36, 0.312, 0.046],
        [rearAxle[0] + 0.014, rearAxle[1] - 0.03, chainZ + 0.008],
      ],
      0.0036,
      m.matteBlack,
      [
        [0.62, 0.355, 0.028],
        [0.32, 0.282, 0.032],
        [-0.14, 0.252, 0.032],
      ],
      m.cncBillet
    )
  );

  registerLabelAnchor(ctx, {
    id: 'm08_dt_boom',
    partId: 'm08_drivetrain',
    label: 'Telescoping Front Boom',
    detail: 'Length-adjustable anodized front boom for rider leg-length fit.',
    category: 'Drivetrain',
    targetObject: dtG,
    localOffset: [0.75, 0.4, 0],
    leaderDir: [0.6, 0.8, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm08_dt_crank',
    partId: 'm08_drivetrain',
    label: '48T Forward Crankset',
    detail: '5-arm CNC spider crankset with bash guard and platform pedals.',
    category: 'Drivetrain',
    targetObject: dtG,
    localOffset: [0.92, 0.44, 0.08],
    leaderDir: [0.8, 0.4, 0.4],
  });
  registerLabelAnchor(ctx, {
    id: 'm08_dt_chain',
    partId: 'm08_drivetrain',
    label: 'Long-Boom Roller Chain & Idler',
    detail: 'ISO 12.7mm long chain loop guided over center idler to rear derailleur.',
    category: 'Drivetrain',
    targetObject: dtG,
    localOffset: [0.24, 0.275, chainZ],
    leaderDir: [0.1, -0.6, 0.8],
  });

  ctx.registerPart(
    'm08_drivetrain',
    'Telescoping Boom & Long-Chain Drive',
    'Drivetrain',
    'Forward-mounted alloy crankset on telescoping derailleur boom with full-length enclosed chain guide tubes and 10-speed derailleur.',
    dtG,
    [0.36, 0.04, 0.28]
  );

  // 7. Non-Chain Left-Side Rear-Stay Cradle Battery Pack & LED Lights
  const batG = new THREE.Group();

  // CNC billet outer-face frame clamps & standoffs gripping left (-Z) acid-lime rear stays (zero wheel/rotor/2P-seat overlap)
  // Lower stay [-0.32, 0.34, -0.030] -> [-0.78, 0.33, -0.075] (r=0.016); upper stay [-0.42, 0.56, -0.055] -> [-0.78, 0.33, -0.075] (r=0.013)
  const lowerClampXs = [
    { x: -0.555, yLow: 0.335, zLow: -0.053 },
    { x: -0.635, yLow: 0.333, zLow: -0.061 },
  ];
  lowerClampXs.forEach(({ x, yLow, zLow }) => {
    // Half-saddle clamp hugging outer (-Z) side of lower stay (~5mm seat overlap, <15mm socket limit)
    const clampPad = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.026, 0.016), m.frameBlack);
    clampPad.position.set(x, yLow, zLow - 0.018);
    batG.add(clampPad);

    const upperLip = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.008, 0.02), m.frameBlack);
    upperLip.position.set(x, yLow + 0.015, zLow - 0.012);
    batG.add(upperLip);

    const lowerLip = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.008, 0.02), m.frameBlack);
    lowerLip.position.set(x, yLow - 0.015, zLow - 0.012);
    batG.add(lowerLip);

    // Outboard standoff arm + vertical gusset up to side-rail carrier at z = -0.132 (y <= 0.398 clears 2P seat)
    batG.add(createTubeBetween([x, yLow, zLow - 0.022], [x, yLow, -0.132], 0.01, m.silverAluminum, 10));
    batG.add(createTubeBetween([x, yLow, -0.132], [x, 0.395, -0.132], 0.01, m.silverAluminum, 10));
  });

  // Diagonal X-brace stabilizing struts between the two lower-stay clamps & outer carrier rail (y <= 0.398)
  batG.add(createTubeBetween([-0.555, 0.335, -0.075], [-0.635, 0.388, -0.132], 0.009, m.silverAluminum, 10));
  batG.add(createTubeBetween([-0.635, 0.333, -0.083], [-0.555, 0.388, -0.132], 0.009, m.silverAluminum, 10));

  // Machined aluminum side-rail carrier plate & lower support tray outside 2P seat (-0.124) and axle nut (-0.102)
  const railPlate = new THREE.Mesh(new THREE.BoxGeometry(0.282, 0.086, 0.01), m.silverAluminum);
  railPlate.position.set(-0.682, 0.386, -0.131);
  railPlate.castShadow = true;
  batG.add(railPlate);

  const bottomShelf = new THREE.Mesh(new THREE.BoxGeometry(0.282, 0.012, 0.076), m.frameBlack);
  bottomShelf.position.set(-0.682, 0.338, -0.165);
  bottomShelf.castShadow = true;
  batG.add(bottomShelf);

  [-0.82, -0.544].forEach((ex) => {
    const endStop = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.08, 0.074), m.frameBlack);
    endStop.position.set(ex, 0.38, -0.165);
    batG.add(endStop);
  });

  // Contoured 48V 15Ah side-rail lithium enclosure (y in [0.344, 0.448], z in [-0.203, -0.133])
  const batShape = new THREE.Shape();
  batShape.moveTo(-0.81, 0.348);
  batShape.lineTo(-0.554, 0.348);
  batShape.lineTo(-0.554, 0.422);
  batShape.lineTo(-0.578, 0.442);
  batShape.lineTo(-0.786, 0.438);
  batShape.lineTo(-0.81, 0.416);
  batShape.closePath();

  const batGeo = new THREE.ExtrudeGeometry(batShape, {
    depth: 0.058,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 3,
  });
  batGeo.translate(0, 0, -0.197);
  const batSlideG = new THREE.Group();
  const batBody = new THREE.Mesh(batGeo, m.matteBlack);
  batBody.castShadow = true;
  batBody.receiveShadow = true;
  batSlideG.add(batBody);
  batG.add(batSlideG);
  registerCompartmentSubgroup(ctx, {
    id: 'm08_battery_slide',
    partId: 'm08_battery',
    label: 'Side Battery Pack',
    group: batSlideG,
    pivotLocal: [-0.682, 0.39, -0.165],
    slideVec: [0, 0, -0.22],
    motionType: 'slide',
  });

  // Acid-lime Model 08 accent side badge, status strip, keylock cylinder & charge port on outer -Z face
  const limeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.032, 0.006), m.limeAnodized);
  limeStripe.position.set(-0.682, 0.394, -0.205);
  batG.add(limeStripe);

  const statusCap = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.011, 0.006), m.anodizedGunmetal);
  statusCap.position.set(-0.682, 0.422, -0.205);
  batG.add(statusCap);
  batG.add(
    createHardwareFasteners(
      [
        { pos: [-0.79, 0.362, -0.203], dir: [0, 0, -1] },
        { pos: [-0.574, 0.362, -0.203], dir: [0, 0, -1] },
        { pos: [-0.79, 0.422, -0.203], dir: [0, 0, -1] },
        { pos: [-0.574, 0.422, -0.203], dir: [0, 0, -1] },
      ],
      0.0038,
      0.0036,
      m.cncBillet
    )
  );

  const keyLock = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 12), m.chrome);
  keyLock.rotation.x = Math.PI / 2;
  keyLock.position.set(-0.576, 0.428, -0.205);
  batG.add(keyLock);

  const chargePort = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 12), m.frameBlack);
  chargePort.rotation.x = Math.PI / 2;
  chargePort.position.set(-0.78, 0.368, -0.205);
  batG.add(chargePort);

  registerLabelAnchor(ctx, {
    id: 'm08_bat_slide',
    partId: 'm08_battery',
    label: 'Side-Rail 48V 15Ah Pack',
    detail: 'Slide-out lithium pack locked onto left non-chain rear stay rail.',
    category: 'Powertrain',
    targetObject: batSlideG,
    localOffset: [-0.68, 0.4, -0.2],
    leaderDir: [-0.3, 0.3, -0.9],
  });

  ctx.registerPart(
    'm08_battery',
    'Side-Rail 48V 15Ah Lithium Pack',
    'Powertrain',
    'Low-CG 48V 15Ah lithium battery pack locked onto a CNC left rear-stay side rail completely clear of the chainline and steering linkage.',
    batG,
    [0, 0.06, -0.36],
    undefined,
    {
      priceUsd: 438,
      subcomponents: [
        {
          id: 'cells',
          name: '48V 15Ah (720Wh) Side-Rail Lithium Pack',
          role: 'Keeps center of gravity low along the left rear triangle for stable high-speed cornering.',
          priceUsd: 380,
        },
        {
          id: 'mount',
          name: 'Quick-Release Rear-Stay Side Rail & Lock',
          role: 'Clamps cleanly to the non-chain left rear stays with billet standoffs and keyed release lock.',
          priceUsd: 58,
        },
      ],
    }
  );

  const lightG = new THREE.Group();
  const hlExpG = new THREE.Group();
  lightG.add(hlExpG);
  registerSubgroupExplode(ctx, hlExpG, [0.38, 0.22, 0], 'macro');
  hlExpG.add(createTubeBetween([0.84, 0.42, 0], [0.84, 0.485, 0], 0.007, m.frameBlack));
  const hlBody = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.048, 16), m.frameBlack);
  hlBody.rotation.z = Math.PI / 2;
  hlBody.position.set(0.86, 0.495, 0);
  hlExpG.add(hlBody);

  const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.01, 16), m.ledDiffuser);
  hlLens.rotation.z = Math.PI / 2;
  hlLens.position.set(0.885, 0.495, 0);
  hlExpG.add(hlLens);
  ctx.addHeadlightLens(hlLens);
  const hlVisor = new THREE.Mesh(
    new THREE.TorusGeometry(0.025, 0.0035, 6, 16),
    m.smokedPolycarbonate
  );
  hlVisor.rotation.y = Math.PI / 2;
  hlVisor.position.set(0.89, 0.495, 0);
  hlExpG.add(hlVisor);

  const tlExpG = new THREE.Group();
  lightG.add(tlExpG);
  registerSubgroupExplode(ctx, tlExpG, [-0.36, 0.24, 0], 'macro');
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  tlExpG.add(createTubeBetween([-0.48, 0.77, 0], [-0.52, 0.77, 0], 0.007, m.frameBlack));
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.075), tlMat);
  tl.position.set(-0.53, 0.77, 0);
  tlExpG.add(tl);
  ctx.addTaillightLens(tl);

  attachHeadlightBeam(ctx, hlExpG, 0.89, 0.495, 0);

  registerLabelAnchor(ctx, {
    id: 'm08_lights_part',
    partId: 'm08_lights',
    tier: 'part',
    label: 'Boom LED Headlamp & Headrest Tail Lamp',
    category: 'Lighting',
    targetObject: hlExpG,
    localOffset: [0.87, 0.5, 0],
    leaderDir: [0.9, 0.5, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm08_lights_hl',
    partId: 'm08_lights',
    label: 'Boom LED Headlamp',
    detail: 'Forward crank-boom LED projector with smoked visor.',
    category: 'Lighting',
    targetObject: hlExpG,
    localOffset: [0.87, 0.5, 0],
    leaderDir: [0.9, 0.5, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm08_lights_tl',
    partId: 'm08_lights',
    label: 'Headrest Tail Lamp',
    detail: 'High-mounted red LED brake lamp behind headrest.',
    category: 'Lighting',
    targetObject: tlExpG,
    localOffset: [-0.53, 0.77, 0],
    leaderDir: [-0.9, 0.5, 0],
  });

  ctx.registerPart(
    'm08_lights',
    'Boom LED Headlamp & Headrest Tail Lamp',
    'Lighting',
    'Forward crank-boom LED headlamp and high-visibility headrest-mounted rear brake light.',
    lightG,
    [0, 0, 0]
  );
}
