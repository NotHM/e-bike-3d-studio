import * as THREE from 'three';
import {
  attachHeadlightBeam,
  buildBosozokuTwoSeater,
  buildDrivetrainAssembly,
  createCoilShock,
  createCurvedTube,
  createFatWheel,
  createFenderArc,
  createHydraulicCaliper,
  createTubeBetween,
  registerSteerableSubgroup,
  wrapPartSteerPivot,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';

export function buildS7Moped(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const frontAxle: Vec3Tuple = [0.6, 0.33, 0];
  const rearAxle: Vec3Tuple = [-0.58, 0.32, 0];
  const headPivot: Vec3Tuple = [0.41, 0.77, 0];
  const headAxis: Vec3Tuple = [-0.08, 0.22, 0];

  // 1. Sloped Tubular Frame (widened to z = +-0.094 so wedge battery & center basket fit cleanly inside rails)
  const frameG = new THREE.Group();
  frameG.add(createTubeBetween([0.33, 0.99, 0], [0.41, 0.77, 0], 0.027, m.frameBlack, 16));
  [-0.094, 0.094].forEach((z) => {
    frameG.add(createTubeBetween([0.35, 0.91, z * 0.38], [-0.46, 0.72, z], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([0.28, 0.9, z * 0.56], [-0.18, 0.79, z * 0.96], 0.005, m.candyRed));
    frameG.add(createTubeBetween([-0.46, 0.72, z], [-0.54, 0.68, z], 0.015, m.frameBlack));
    frameG.add(createTubeBetween([-0.46, 0.72, z], [-0.24, 0.33, z], 0.015, m.frameBlack));
    frameG.add(createTubeBetween([0.39, 0.8, z * 0.42], [0.06, 0.33, z], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([0.06, 0.33, z], [-0.24, 0.33, z], 0.016, m.frameBlack));
  });
  frameG.add(createTubeBetween([-0.54, 0.68, -0.094], [-0.54, 0.68, 0.094], 0.015, m.frameBlack));
  frameG.add(createTubeBetween([0.06, 0.33, -0.094], [0.06, 0.33, 0.094], 0.014, m.frameBlack));

  // Bottom bracket shell at [-0.14, 0.33, 0]
  const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.136, 18), m.frameBlack);
  bb.rotation.x = Math.PI / 2;
  bb.position.set(-0.14, 0.33, 0);
  frameG.add(bb);

  ctx.registerPart(
    's7_frame',
    'Sloped Moped Tubular Frame',
    'Chassis',
    'Sleek cafe-moped tubular steel frame with signature rearward-sloping twin top rails and red racing stripe accent.',
    frameG,
    [0, 0.12, 0],
    {
      s7_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      s7_basket: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      s7_phone_pod: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      s7_seat: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      s7_fork: { maxSocketOverlap: 0.04, alignmentTolerance: 0.06, slideAxis: [0.35, -0.94, 0] },
      s7_swingarm: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      s7_drivetrain: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      s7_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 2. Rear Moped Swingarm (widened to z = +-0.114 to clear drivetrain chainline)
  const swingG = new THREE.Group();
  const piv = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.21, 14), m.frameBlack);
  piv.rotation.x = Math.PI / 2;
  piv.position.set(-0.24, 0.33, 0);
  swingG.add(piv);

  [-0.114, 0.114].forEach((z) => {
    swingG.add(
      createTubeBetween([-0.24, 0.33, z * 0.88], [rearAxle[0], rearAxle[1], z], 0.015, m.frameBlack)
    );
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.052, 0.014), m.frameBlack);
    drop.position.set(rearAxle[0], rearAxle[1], z);
    swingG.add(drop);
  });
  const rCal = createHydraulicCaliper(m.matteBlack, m.steel);
  rCal.position.set(rearAxle[0] + 0.055, rearAxle[1] + 0.08, -0.072);
  swingG.add(rCal);

  ctx.registerPart(
    's7_swingarm',
    'Rear Moped Swingarm',
    'Chassis',
    'Compact dual-tube rear swingarm connecting the bottom bracket pivot to the rear hub motor axle.',
    swingG,
    [-0.28, -0.1, 0],
    {
      s7_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      s7_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
      s7_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 3. Sculpted Top Storage Pod with Integrated Smartphone Cradle & Sun Visor (aligned +0.2304 rad flush along sloped top rails)
  const railSlope = Math.atan2(0.19, 0.81);
  const podG = new THREE.Group();
  const podSub = new THREE.Group();
  podSub.position.set(0.168, 0.914, 0);
  podSub.rotation.z = railSlope;
  podG.add(podSub);

  const podShape = new THREE.Shape();
  podShape.moveTo(-0.12, -0.04);
  podShape.lineTo(0.116, -0.04);
  podShape.quadraticCurveTo(0.134, 0.008, 0.095, 0.044);
  podShape.lineTo(-0.088, 0.044);
  podShape.quadraticCurveTo(-0.132, 0.022, -0.12, -0.04);
  podShape.closePath();

  const podGeo = new THREE.ExtrudeGeometry(podShape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 14,
  });
  podGeo.translate(0, 0, -0.065);
  const podBox = new THREE.Mesh(podGeo, m.darkGrayPod);
  podBox.castShadow = true;
  podSub.add(podBox);

  // Saddle bracket clamps bolting storage pod directly onto tapered sloped top rails
  [-0.049, 0.049].forEach((z) => {
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.02, 0.02), m.frameBlack);
    clamp.position.set(0, -0.046, z);
    podSub.add(clamp);
  });

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.03, 0.118), m.matteBlack);
  visor.position.set(0.08, 0.054, 0);
  visor.rotation.z = -0.22;
  podSub.add(visor);

  const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.012, 0.076), m.frameBlack);
  phoneBody.position.set(-0.012, 0.053, 0);
  podSub.add(phoneBody);

  const phoneFace = new THREE.Mesh(new THREE.PlaneGeometry(0.118, 0.066), m.phoneScreen);
  phoneFace.rotation.x = -Math.PI / 2;
  phoneFace.rotation.z = Math.PI / 2;
  phoneFace.position.set(-0.012, 0.06, 0);
  podSub.add(phoneFace);

  ctx.registerPart(
    's7_phone_pod',
    'Smart Storage Pod & Phone Cradle',
    'Cockpit',
    'Sculpted weather-sealed top-tube storage compartment featuring a recessed smartphone mount with glare-reducing sun visor.',
    podG,
    [0.16, 0.36, 0]
  );

  // 4. Contoured Under-Seat Wedge Battery (tucked cleanly beneath sloped top rails, clear of seat, pod & basket)
  const batG = new THREE.Group();
  const batShape = new THREE.Shape();
  batShape.moveTo(-0.12, -0.062);
  batShape.lineTo(0.11, -0.062);
  batShape.lineTo(0.11, 0.054);
  batShape.lineTo(-0.12, 0.025);
  batShape.closePath();
  const batGeo = new THREE.ExtrudeGeometry(batShape, {
    depth: 0.082,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  batGeo.translate(0, 0, -0.041);
  const batMesh = new THREE.Mesh(batGeo, m.matteBlack);
  batMesh.position.set(-0.235, 0.69, 0);
  batMesh.castShadow = true;
  batG.add(batMesh);

  // Flush aluminum rail mounting brackets gripping underside/inner wall of sloped frame tubes (z <= +-0.082)
  const railMounts: Array<{ x: number; railY: number; railZ: number; topY: number }> = [
    { x: -0.32, railY: 0.753, railZ: 0.084, topY: 0.727 },
    { x: -0.19, railY: 0.783, railZ: 0.075, topY: 0.742 },
  ];
  railMounts.forEach(({ x, railY, railZ, topY }) => {
    const bracketTop = Math.min(railY - 0.002, 0.775);
    const armH = Math.max(0.016, bracketTop - (topY - 0.014));
    [-1, 1].forEach((side) => {
      const collarZ = side * Math.min(railZ - 0.012, 0.071);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 0.014), m.silverAluminum);
      collar.position.set(x, bracketTop - 0.009, collarZ);
      collar.rotation.z = railSlope;
      batG.add(collar);

      const bridgeZ = side * ((0.045 + Math.abs(collarZ)) * 0.5);
      const bridgeW = Math.abs(collarZ) - 0.041;
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, armH, bridgeW), m.silverAluminum);
      bridge.position.set(x, topY - 0.006, bridgeZ);
      batG.add(bridge);

      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.006, 6), m.chrome);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(x, bracketTop - 0.01, collarZ + side * 0.005);
      batG.add(bolt);
    });
  });

  // Symmetrical aluminum accent trim & keylock/charge ports on battery flanks
  [-0.05, 0.05].forEach((z) => {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.01, 0.003), m.silverAluminum);
    trim.position.set(-0.24, 0.678, z);
    trim.rotation.z = 0.08;
    batG.add(trim);
  });
  const s7Key = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 10), m.chrome);
  s7Key.rotation.x = Math.PI / 2;
  s7Key.position.set(-0.17, 0.718, 0.051);
  batG.add(s7Key);
  const s7Port = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.008, 10), m.silverAluminum);
  s7Port.rotation.x = Math.PI / 2;
  s7Port.position.set(-0.17, 0.718, -0.051);
  batG.add(s7Port);

  ctx.registerPart(
    's7_battery',
    'Under-Seat Wedge Battery Pack',
    'Powertrain',
    'Slim contoured high-density lithium-ion battery pack tucked beneath the sloped top rails and cafe saddle.',
    batG,
    [-0.08, 0.04, 0.4]
  );

  // 5. Center Slotted Cargo Basket (welded vertical corner posts, reinforced side frames, and chassis mounts)
  const basketG = new THREE.Group();
  const bSub = new THREE.Group();
  bSub.position.set(-0.06, 0.485, 0);
  basketG.add(bSub);

  [-0.07, 0.07].forEach((z) => {
    // Perforated inner liner panel backing the steel slats so basket is solid & cohesive
    const liner = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.185, 0.006), m.perfRackMetal);
    liner.position.set(0.01, -0.01, z > 0 ? z - 0.004 : z + 0.004);
    bSub.add(liner);

    // 5 horizontal protective steel ribs per side
    for (let i = 0; i < 5; i++) {
      const y = -0.085 + i * 0.038;
      const len = 0.22 + i * 0.018;
      const slat = new THREE.Mesh(new THREE.BoxGeometry(len, 0.014, 0.01), m.frameBlack);
      slat.position.set(0.01, y, z);
      slat.rotation.z = -0.1;
      slat.castShadow = true;
      bSub.add(slat);
    }
    bSub.add(createTubeBetween([-0.105, -0.115, z], [-0.145, 0.105, z], 0.01, m.frameBlack));
    bSub.add(createTubeBetween([0.115, -0.115, z], [0.165, 0.085, z], 0.01, m.frameBlack));
    bSub.add(createTubeBetween([-0.145, 0.105, z], [0.165, 0.085, z], 0.01, m.frameBlack));
  });
  bSub.add(createTubeBetween([-0.145, 0.105, -0.07], [-0.145, 0.105, 0.07], 0.009, m.frameBlack));
  bSub.add(createTubeBetween([0.165, 0.085, -0.07], [0.165, 0.085, 0.07], 0.009, m.frameBlack));
  bSub.add(createTubeBetween([-0.145, 0.105, -0.07], [-0.21, 0.105, -0.094], 0.008, m.frameBlack));
  bSub.add(createTubeBetween([-0.145, 0.105, 0.07], [-0.21, 0.105, 0.094], 0.008, m.frameBlack));
  bSub.add(createTubeBetween([0.165, 0.085, -0.07], [0.22, 0.085, -0.085], 0.008, m.frameBlack));
  bSub.add(createTubeBetween([0.165, 0.085, 0.07], [0.22, 0.085, 0.085], 0.008, m.frameBlack));

  const bFloor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.195), m.frameBlack);
  bFloor.position.set(-0.01, -0.145, 0);
  bSub.add(bFloor);
  [-0.07, 0.07].forEach((z) => {
    bSub.add(createTubeBetween([-0.105, -0.115, z], [-0.105, -0.145, z], 0.009, m.frameBlack));
    bSub.add(createTubeBetween([0.105, -0.115, z], [0.105, -0.145, z], 0.009, m.frameBlack));
  });

  ctx.registerPart(
    's7_basket',
    'Center Slotted Cargo Basket',
    'Accessories',
    'Reinforced matte-black louvered steel center basket with perforated side liners mounted inside the main frame triangle.',
    basketG,
    [0.0, -0.04, -0.42]
  );

  // 6. Seat
  if (ctx.twoSeaterMode) {
    buildBosozokuTwoSeater(ctx, {
      id: 's7_seat',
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
          [-0.54, 0.685, -0.094],
          [-0.76, 0.815, -0.092],
        ],
        [
          [-0.54, 0.685, 0.094],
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
        s7_frame: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      },
    });
  } else {
    const seatG = new THREE.Group();
    const stShape = new THREE.Shape();
    stShape.moveTo(-0.26, 0);
    stShape.lineTo(0.24, 0);
    stShape.lineTo(0.22, 0.075);
    stShape.lineTo(-0.22, 0.082);
    stShape.quadraticCurveTo(-0.28, 0.065, -0.26, 0);
    const stGeo = new THREE.ExtrudeGeometry(stShape, {
      depth: 0.17,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 3,
    });
    stGeo.translate(0, 0, -0.085);
    const stMesh = new THREE.Mesh(stGeo, m.seatLeather);
    stMesh.position.set(-0.25, 0.812, 0);
    stMesh.rotation.z = -0.23;
    stMesh.castShadow = true;
    seatG.add(stMesh);

    ctx.registerPart(
      's7_seat',
      'Contoured Cafe Bench Seat',
      'Bodywork',
      'Low-profile ergonomic cafe-moped bench saddle following the continuous sloping top-tube geometry.',
      seatG,
      [-0.18, 0.34, 0]
    );
  }

  // 7. Dual-Crown Front Suspension Fork
  const forkG = new THREE.Group();
  const forkAngle = Math.atan2(frontAxle[0] - 0.35, 1.0 - frontAxle[1]);
  forkG.add(createTubeBetween([0.33, 1.0, 0], [0.41, 0.77, 0], 0.015, m.steel, 12));
  [-0.092, 0.092].forEach((z) => {
    forkG.add(createTubeBetween([0.35, 1.0, z], [0.48, 0.65, z], 0.016, m.frameBlack, 14));
    forkG.add(
      createTubeBetween([0.47, 0.68, z], [frontAxle[0], frontAxle[1], z], 0.022, m.matteBlack, 14)
    );
    const forkEnd = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.046, 0.014), m.matteBlack);
    forkEnd.position.set(frontAxle[0], frontAxle[1], z);
    forkG.add(forkEnd);

    const rRef = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.055, 0.008), m.redReflector);
    rRef.position.set(0.55, 0.48, z > 0 ? z + 0.022 : z - 0.022);
    rRef.rotation.z = forkAngle;
    forkG.add(rRef);
  });
  [0.97, 0.78].forEach((y, idx) => {
    const x = idx === 0 ? 0.36 : 0.43;
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.022, 0.22), m.matteBlack);
    clamp.position.set(x, y, 0);
    clamp.rotation.z = forkAngle;
    forkG.add(clamp);
  });
  const fCal = createHydraulicCaliper(m.matteBlack, m.steel);
  fCal.position.set(frontAxle[0] - 0.072, frontAxle[1] + 0.075, -0.072);
  forkG.add(fCal);

  wrapPartSteerPivot(ctx, forkG, [0, 0, 0], headPivot, headAxis);
  ctx.registerPart(
    's7_fork',
    'Dual-Crown Front Fork',
    'Suspension',
    'Blacked-out dual-crown telescopic suspension fork with steerer column and lower slider safety reflectors.',
    forkG,
    [0.36, 0.12, 0],
    {
      s7_front_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      s7_bars: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      s7_lights: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      s7_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 8. Silver-Collar Dual Rear Shocks with Frame & Swingarm Clevis Brackets
  const shockG = new THREE.Group();
  [-0.106, 0.106].forEach((z) => {
    shockG.add(createCoilShock([-0.49, 0.68, z], [-0.55, 0.38, z], m.silverAluminum, m, false));
    const zSign = z > 0 ? 1 : -1;
    shockG.add(createTubeBetween([-0.49, 0.695, zSign * 0.094], [-0.49, 0.68, z], 0.01, m.frameBlack));
    shockG.add(createTubeBetween([-0.55, 0.38, z], [-0.55, 0.325, zSign * 0.114], 0.01, m.frameBlack));
  });
  ctx.registerPart(
    's7_shocks',
    'Silver-Collar Rear Coil Shocks',
    'Suspension',
    'Matched pair of rear hydraulic coil-over suspension units with brushed silver aluminum upper sleeves.',
    shockG,
    [-0.28, 0.16, 0.18]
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
    },
    m
  );
  fwG.add(fwSpin);
  ctx.setFrontWheelSpin(fwSpin);
  wrapPartSteerPivot(ctx, fwG, frontAxle, headPivot, headAxis);
  ctx.registerPart(
    's7_front_wheel',
    'Front Split-Spoke Fat Wheel',
    'Wheels',
    '20×4.0" knobby fat wheel with machined silver rim pinstripe and 5-spoke split cast alloy construction.',
    fwG,
    [0.48, -0.04, 0]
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
    },
    m
  );
  rwG.add(rwSpin);
  ctx.setRearWheelSpin(rwSpin);
  ctx.registerPart(
    's7_rear_wheel',
    'Rear Hub Motor Fat Wheel',
    'Powertrain',
    'Brushless rear hub motor wheel with machined silver rim accent, 7-speed cassette, and disc rotor.',
    rwG,
    [-0.48, -0.04, 0],
    {
      s7_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // 11. Riser Handlebars & Display
  const barG = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.035, 0.1), m.matteBlack);
  stem.position.set(0.34, 1.0, 0);
  barG.add(stem);

  barG.add(
    createCurvedTube(
      [
        [0.34, 1.01, -0.045],
        [0.27, 1.18, -0.15],
        [0.21, 1.24, -0.34],
      ],
      0.013,
      m.frameBlack,
      20,
      10
    )
  );
  barG.add(
    createCurvedTube(
      [
        [0.34, 1.01, 0.045],
        [0.27, 1.18, 0.15],
        [0.21, 1.24, 0.34],
      ],
      0.013,
      m.frameBlack,
      20,
      10
    )
  );
  barG.add(createTubeBetween([0.34, 1.01, -0.045], [0.34, 1.01, 0.045], 0.013, m.frameBlack));
  [-1, 1].forEach((side) => {
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.017, 0.017, 0.13, 14),
      m.tireRubber
    );
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0.21, 1.24, side * 0.29);
    barG.add(grip);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.01, 0.09), m.matteBlack);
    lever.position.set(0.25, 1.225, side * 0.21);
    lever.rotation.y = side * 0.25;
    barG.add(lever);
  });

  const lcdBox = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.072, 0.095), m.matteBlack);
  lcdBox.position.set(0.32, 1.21, 0);
  lcdBox.rotation.z = -0.35;
  barG.add(lcdBox);

  // CNC stem riser bracket anchoring LCD display cleanly to handlebar crossbar
  barG.add(createTubeBetween([0.34, 1.01, 0], [0.32, 1.18, 0], 0.008, m.matteBlack));

  const lcdFace = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.08), m.lcdScreen);
  lcdFace.position.set(0.295, 1.219, 0);
  lcdFace.rotation.y = -Math.PI / 2;
  lcdFace.rotation.x = 0.35;
  barG.add(lcdFace);

  wrapPartSteerPivot(ctx, barG, [0, 0, 0], headPivot, headAxis);
  ctx.registerPart(
    's7_bars',
    'Moped Riser Bars & Cockpit',
    'Cockpit',
    'Ergonomic swept riser handlebars with CNC stem, thumb throttle, brake cut-off levers, and center digital display.',
    barG,
    [0.16, 0.42, 0]
  );

  // 12. Y-DRL LED Headlight & Tail Light
  const lightG = new THREE.Group();
  const hlSteerG = new THREE.Group();
  lightG.add(hlSteerG);
  registerSteerableSubgroup(ctx, hlSteerG, headPivot, headAxis);

  const hlHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.068, 0.095, 24),
    m.frameBlack
  );
  hlHousing.rotation.z = Math.PI / 2;
  hlHousing.position.set(0.51, 0.9, 0);
  hlSteerG.add(hlHousing);

  // Twin billet fork-clamp headlight mounting brackets connecting bucket to fork tubes
  [-0.078, 0.078].forEach((z) => {
    hlSteerG.add(createTubeBetween([0.39, 0.9, z * 1.15], [0.5, 0.9, z * 0.88], 0.009, m.matteBlack));
  });

  const hlLensMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xffffff,
    emissiveIntensity: 0.18,
    roughness: 0.1,
  });
  const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.012, 24), hlLensMat);
  hlLens.rotation.z = Math.PI / 2;
  hlLens.position.set(0.56, 0.9, 0);
  hlSteerG.add(hlLens);
  ctx.addHeadlightLens(hlLens);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const yBar = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.072, 0.01), m.matteBlack);
    yBar.position.set(0.568, 0.9 + Math.sin(a) * 0.032, Math.cos(a) * 0.032);
    yBar.rotation.x = -a + Math.PI / 2;
    hlSteerG.add(yBar);
  }

  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.026, 0.1), tlMat);
  tl.position.set(-0.56, 0.67, 0);
  lightG.add(tl);
  ctx.addTaillightLens(tl);

  attachHeadlightBeam(ctx, hlSteerG, 0.57, 0.9, 0);

  ctx.registerPart(
    's7_lights',
    'Y-DRL LED Headlight & Tail Light',
    'Lighting',
    'Modern round LED headlamp with signature 3-spoke Y-pattern daytime running light bezel and rear LED tail light.',
    lightG,
    [0.46, 0.24, 0]
  );

  // 13. Drivetrain
  const dtG = buildDrivetrainAssembly(ctx, [-0.14, 0.33, 0], [rearAxle[0], rearAxle[1], 0], 0.11);
  ctx.registerPart(
    's7_drivetrain',
    'Crankset & 7-Speed Drivetrain',
    'Drivetrain',
    'Alloy crankset with BB spindle, closed roller chain, protective chainring guard, rear derailleur, and platform pedals.',
    dtG,
    [0, -0.22, 0.3]
  );

  // 14. Watertight Extruded Fenders & Grounded Kickstand
  const accG = new THREE.Group();
  const frontFenderSteer = new THREE.Group();
  accG.add(frontFenderSteer);
  registerSteerableSubgroup(ctx, frontFenderSteer, headPivot, headAxis);
  frontFenderSteer.add(
    createFenderArc(
      frontAxle[0],
      frontAxle[1],
      0.354,
      0.125,
      Math.PI * 0.42,
      Math.PI * 0.88,
      m.matteBlack
    )
  );
  // Front fender stays anchoring to fork sliders
  [-0.062, 0.062].forEach((z) => {
    frontFenderSteer.add(
      createTubeBetween(
        [0.48, 0.65, z > 0 ? 0.092 : -0.092],
        [0.49, 0.67, z],
        0.007,
        m.frameBlack
      )
    );
  });
  accG.add(
    createFenderArc(
      rearAxle[0],
      rearAxle[1],
      0.344,
      0.125,
      Math.PI * 0.28,
      Math.PI * 0.94,
      m.matteBlack
    )
  );
  // Rear fender stays anchoring mudguard to swingarm dropouts
  [-0.062, 0.062].forEach((z) => {
    accG.add(
      createTubeBetween(
        [rearAxle[0], rearAxle[1], z > 0 ? 0.114 : -0.114],
        [-0.84, 0.53, z],
        0.006,
        m.frameBlack
      )
    );
  });
  accG.add(createTubeBetween([-0.24, 0.31, -0.094], [-0.42, 0.012, -0.22], 0.011, m.frameBlack));
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.01, 0.036), m.matteBlack);
  foot.position.set(-0.42, 0.005, -0.22);
  accG.add(foot);

  ctx.registerPart(
    's7_fenders',
    'Fenders & Side Kickstand',
    'Accessories',
    'Contoured matte-black watertight fat-tire front and rear mudguards with grounded left-side parking kickstand.',
    accG,
    [0, -0.26, -0.28]
  );
}
