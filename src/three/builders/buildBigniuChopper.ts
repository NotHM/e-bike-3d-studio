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
  createLeatherToolRoll,
  createTubeBetween,
  registerSteerableSubgroup,
  wrapPartSteerPivot,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';

export function buildBigniuChopper(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const frontAxle: Vec3Tuple = [0.76, 0.33, 0];
  const rearAxle: Vec3Tuple = [-0.66, 0.32, 0];
  const headPivot: Vec3Tuple = [0.43, 0.77, 0];
  const headAxis: Vec3Tuple = [-0.09, 0.2, 0];

  // 1. Sweeping Matte-Black Chopper Frame (twin cradle rails around battery pod with zero interpenetration)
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
      32,
      14
    )
  );
  // Twin upper rails wrapping outside the center spine cleanly
  [-0.088, 0.088].forEach((z) => {
    frameG.add(
      createCurvedTube(
        [
          [0.37, 0.86, z * 0.32],
          [0.06, 0.74, z * 0.92],
          [-0.24, 0.67, z],
          [-0.64, 0.64, z],
        ],
        0.017,
        m.frameBlack,
        26,
        10
      )
    );
    // Vertical seat cradle struts flanking the Red Bull battery pod cleanly
    frameG.add(createTubeBetween([-0.24, 0.25, z * 0.96], [-0.24, 0.67, z], 0.015, m.frameBlack));
  });
  frameG.add(createTubeBetween([-0.64, 0.64, -0.088], [-0.64, 0.64, 0.088], 0.016, m.frameBlack));

  // Battery lower mount plate (shifted rearward & narrowed inside +-0.066 to clear BB & chainline)
  const podMount = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.014, 0.132), m.frameBlack);
  podMount.position.set(-0.14, 0.262, 0);
  frameG.add(podMount);

  // Bottom bracket shell at [0.04, 0.26, 0]
  const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.136, 18), m.frameBlack);
  bb.rotation.x = Math.PI / 2;
  bb.position.set(0.04, 0.26, 0);
  frameG.add(bb);

  ctx.registerPart(
    'bigniu_frame',
    'Sweeping Chopper Frame',
    'Chassis',
    'Hydroformed matte-black cruiser-chopper chassis featuring a curved front downtube and twin-rail low-slung center cradle.',
    frameG,
    [0, 0.1, 0],
    {
      bigniu_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      bigniu_tank: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      bigniu_seat: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      bigniu_fork: { maxSocketOverlap: 0.04, alignmentTolerance: 0.06, slideAxis: [0.42, -0.9, 0] },
      bigniu_swingarm: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      bigniu_drivetrain: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      bigniu_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
      bigniu_sissybar: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
    }
  );

  // 2. Curved Chopper Swingarm (widened to z = +-0.114 to clear drivetrain chainline)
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
        18,
        10
      )
    );
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.052, 0.014), m.frameBlack);
    drop.position.set(rearAxle[0], rearAxle[1], z);
    swingG.add(drop);
  });
  const rCal = createHydraulicCaliper(m.matteBlack, m.steel);
  rCal.position.set(rearAxle[0] + 0.058, rearAxle[1] + 0.08, -0.072);
  swingG.add(rCal);

  ctx.registerPart(
    'bigniu_swingarm',
    'Curved Chopper Swingarm',
    'Chassis',
    'Contoured matte-black rear swingarm linking the low cruiser cradle to the rear hub motor axle.',
    swingG,
    [-0.28, -0.1, 0],
    {
      bigniu_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      bigniu_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
      bigniu_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 3. Metallic Candy-Red BIGNIU Teardrop Tank (hugged cleanly down onto twin top rails)
  const tankG = new THREE.Group();
  const tkShape = new THREE.Shape();
  tkShape.moveTo(-0.23, 0);
  tkShape.lineTo(0.22, 0.015);
  tkShape.quadraticCurveTo(0.26, 0.115, 0.13, 0.195);
  tkShape.quadraticCurveTo(-0.04, 0.21, -0.21, 0.095);
  tkShape.quadraticCurveTo(-0.26, 0.04, -0.23, 0);
  const tkGeo = new THREE.ExtrudeGeometry(tkShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.025,
    bevelSegments: 4,
    curveSegments: 24,
  });
  tkGeo.translate(0, 0, -0.1);
  const tkMesh = new THREE.Mesh(tkGeo, m.candyRed);
  tkMesh.position.set(0.1, 0.775, 0);
  tkMesh.rotation.z = -0.28;
  tkMesh.castShadow = true;
  tankG.add(tkMesh);

  [-0.1305, 0.1305].forEach((z) => {
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.072), m.bigniuTankDecal);
    decal.position.set(0.1, 0.855, z);
    decal.rotation.z = -0.28;
    if (z < 0) decal.rotation.y = Math.PI;
    tankG.add(decal);
  });

  // Tank front & rear saddle mounts connecting snugly to upper twin frame rails
  [-0.07, 0.07].forEach((z) => {
    tankG.add(createTubeBetween([0.23, 0.76, z * 0.7], [0.23, 0.79, z], 0.008, m.frameBlack));
    tankG.add(createTubeBetween([-0.03, 0.705, z * 1.15], [-0.03, 0.805, z], 0.008, m.frameBlack));
  });

  const fillerCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.034, 0.018, 18),
    m.chrome
  );
  fillerCap.position.set(0.17, 0.988, 0);
  fillerCap.rotation.z = -0.28;
  tankG.add(fillerCap);

  ctx.registerPart(
    'bigniu_tank',
    'Candy-Red BIGNIU Teardrop Tank',
    'Bodywork',
    'Gloss metallic candy-red teardrop chopper tank with chrome filler cap and seamless white BIGNIU graphics.',
    tankG,
    [0.16, 0.36, 0]
  );

  // 4. Red Bull-Emblem Battery Pod (narrowed cleanly inside +-0.072 & shifted rearward clear of chainring/cranks)
  const podG = new THREE.Group();
  const podShape = new THREE.Shape();
  podShape.moveTo(-0.065, -0.145);
  podShape.lineTo(0.052, -0.145);
  podShape.lineTo(0.074, -0.04);
  podShape.lineTo(0.098, 0.125);
  podShape.lineTo(-0.062, 0.142);
  podShape.closePath();
  const podGeo = new THREE.ExtrudeGeometry(podShape, {
    depth: 0.114,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  podGeo.translate(0, 0, -0.057);
  const podMesh = new THREE.Mesh(podGeo, m.candyRed);
  podMesh.position.set(-0.145, 0.425, 0);
  podMesh.castShadow = true;
  podG.add(podMesh);

  // Lower cradle base & spine-gripping U-clamps anchoring pod securely onto bottom spine (y=0.24..0.27)
  const cradleTray = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.012, 0.128), m.frameBlack);
  cradleTray.position.set(-0.148, 0.268, 0);
  podG.add(cradleTray);

  [-0.19, -0.11].forEach((cx) => {
    [-0.033, 0.033].forEach((cz) => {
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.03, 0.01), m.frameBlack);
      jaw.position.set(cx, 0.255, cz);
      podG.add(jaw);
    });
    const clampBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 8), m.steel);
    clampBolt.rotation.x = Math.PI / 2;
    clampBolt.position.set(cx, 0.246, 0);
    podG.add(clampBolt);
  });

  // Rear cradle strut retention tabs connecting upper pod housing to twin vertical seat struts
  [-0.065, 0.065].forEach((cz) => {
    const rearTab = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.022, 0.014), m.frameBlack);
    rearTab.position.set(-0.221, 0.52, cz);
    podG.add(rearTab);
  });

  // Matte-black top battery cap + symmetric chrome keylock & charge port
  const podLid = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.02, 0.128), m.matteBlack);
  podLid.position.set(-0.135, 0.576, 0);
  podLid.rotation.z = -0.09;
  podG.add(podLid);

  const podKey = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.01, 10), m.chrome);
  podKey.rotation.x = Math.PI / 2;
  podKey.position.set(-0.085, 0.542, 0.067);
  podG.add(podKey);

  const podPort = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.01, 10), m.matteBlack);
  podPort.rotation.x = Math.PI / 2;
  podPort.position.set(-0.085, 0.542, -0.067);
  podG.add(podPort);

  [-0.0685, 0.0685].forEach((z) => {
    const em = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.115), m.bullEmblem);
    em.position.set(-0.145, 0.425, z);
    if (z < 0) em.rotation.y = Math.PI;
    podG.add(em);
  });

  ctx.registerPart(
    'bigniu_battery',
    'Red Bull-Emblem Battery Pod',
    'Powertrain',
    'High-capacity 48V lithium battery compartment seated inside the chopper cradle in candy red with lockable top cap and white horned-bull insignia.',
    podG,
    [-0.1, 0.0, 0.42]
  );

  // 5 & 6. Seat & Backrest
  if (ctx.twoSeaterMode) {
    buildBosozokuTwoSeater(ctx, {
      id: 'bigniu_seat',
      ox: -0.41,
      oy: 0.67,
      riderLen: 0.25,
      passLen: 0.44,
      stepY: 0.09,
      backHeight: 0.28,
      backLean: -0.17,
      frontLift: 0.02,
      pipingMat: m.candyRed,
      cowlMat: m.candyRed,
      supportMounts: [
        [
          [-0.64, 0.635, -0.088],
          [-0.81, 0.75, -0.09],
        ],
        [
          [-0.64, 0.635, 0.088],
          [-0.81, 0.75, 0.09],
        ],
        [
          [-0.58, 0.625, -0.092],
          [-0.78, 0.748, -0.09],
        ],
        [
          [-0.58, 0.625, 0.092],
          [-0.78, 0.748, 0.09],
        ],
      ],
      pegPos: [-0.64, 0.34, 0.132],
      mechanicalFits: {
        bigniu_frame: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      },
    });
  } else {
    const seatG = new THREE.Group();
    const sShape = new THREE.Shape();
    sShape.moveTo(-0.22, 0);
    sShape.lineTo(0.22, 0.015);
    sShape.lineTo(0.19, 0.075);
    sShape.lineTo(-0.2, 0.085);
    sShape.quadraticCurveTo(-0.24, 0.04, -0.22, 0);
    const sGeo = new THREE.ExtrudeGeometry(sShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 3,
    });
    sGeo.translate(0, 0, -0.12);
    const sMesh = new THREE.Mesh(sGeo, m.seatLeather);
    sMesh.position.set(-0.43, 0.665, 0);
    sMesh.castShadow = true;
    seatG.add(sMesh);

    for (let i = -2; i <= 2; i++) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.006, 0.005), m.matteBlack);
      line.position.set(-0.43, 0.756, i * 0.036);
      line.rotation.y = 0.35;
      seatG.add(line);
    }

    ctx.registerPart(
      'bigniu_seat',
      'Quilted Solo Cruiser Saddle',
      'Bodywork',
      'Wide, contoured diamond-stitched solo cruiser saddle positioned cleanly on the twin rear rails.',
      seatG,
      [-0.15, 0.34, 0]
    );

    const sissyG = new THREE.Group();
    sissyG.add(
      createCurvedTube(
        [
          [-0.64, 0.64, -0.088],
          [-0.71, 0.86, -0.065],
          [-0.77, 1.03, 0],
          [-0.71, 0.86, 0.065],
          [-0.64, 0.64, 0.088],
        ],
        0.012,
        m.frameBlack,
        32,
        10
      )
    );
    [-0.088, 0.088].forEach((z) => {
      sissyG.add(createTubeBetween([-0.5, 0.65, z], [-0.68, 0.82, z * 0.8], 0.009, m.frameBlack));
    });

    const mPlate = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.06, 0.115), m.matteBlack);
    mPlate.position.set(-0.735, 0.92, 0);
    mPlate.rotation.z = 0.25;
    sissyG.add(mPlate);

    const rearBag = createLeatherToolRoll(m, 0.068, 0.26);
    rearBag.position.set(-0.755, 0.84, 0);
    sissyG.add(rearBag);

    ctx.registerPart(
      'bigniu_sissybar',
      'Sissy Bar & Rear Saddlebag',
      'Accessories',
      'Tall matte-black tubular chopper sissy bar backrest equipped with a stitched black leather rear tool roll.',
      sissyG,
      [-0.42, 0.28, 0]
    );
  }

  // 7. Long Raked Dual-Crown Chopper Fork
  const forkG = new THREE.Group();
  const forkAngle = Math.atan2(frontAxle[0] - 0.35, 1.0 - frontAxle[1]);
  forkG.add(createTubeBetween([0.34, 0.99, 0], [0.43, 0.77, 0], 0.016, m.steel, 12));
  [-0.094, 0.094].forEach((z) => {
    forkG.add(createTubeBetween([0.35, 1.0, z], [0.55, 0.67, z], 0.018, m.frameBlack, 14));
    forkG.add(
      createTubeBetween([0.53, 0.7, z], [frontAxle[0], frontAxle[1], z], 0.023, m.matteBlack, 14)
    );
    const forkEnd = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.048, 0.014), m.matteBlack);
    forkEnd.position.set(frontAxle[0], frontAxle[1], z);
    forkG.add(forkEnd);
  });
  [0.97, 0.78].forEach((y, idx) => {
    const x = idx === 0 ? 0.37 : 0.48;
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.23), m.matteBlack);
    clamp.position.set(x, y, 0);
    clamp.rotation.z = forkAngle;
    forkG.add(clamp);
  });
  const fCal = createHydraulicCaliper(m.matteBlack, m.steel);
  fCal.position.set(frontAxle[0] - 0.072, frontAxle[1] + 0.075, -0.072);
  forkG.add(fCal);

  wrapPartSteerPivot(ctx, forkG, [0, 0, 0], headPivot, headAxis);
  ctx.registerPart(
    'bigniu_fork',
    'Long-Rake Chopper Fork',
    'Suspension',
    'Extended-rake blacked-out dual-crown telescopic chopper fork with steerer column and forged aluminum triple trees.',
    forkG,
    [0.42, 0.14, 0],
    {
      bigniu_front_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      bigniu_bars: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      bigniu_lights: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      bigniu_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 8. Copper Piggyback Rear Shocks with Frame & Swingarm Clevises
  const shockG = new THREE.Group();
  [-0.108, 0.108].forEach((z) => {
    shockG.add(createCoilShock([-0.58, 0.625, z], [-0.62, 0.34, z], m.copperAnodized, m, true));
    const zSign = z > 0 ? 1 : -1;
    shockG.add(createTubeBetween([-0.58, 0.635, zSign * 0.088], [-0.58, 0.625, z], 0.01, m.frameBlack));
    shockG.add(createTubeBetween([-0.62, 0.34, z], [-0.62, 0.315, zSign * 0.114], 0.01, m.frameBlack));
  });
  ctx.registerPart(
    'bigniu_shocks',
    'Copper Piggyback Rear Shocks',
    'Suspension',
    'Dual heavy-duty chopper coil-over shocks with anodized copper external piggyback gas reservoirs.',
    shockG,
    [-0.28, 0.14, 0.22]
  );

  // 9. Front 24-Spoke Red-Rim Fat Wheel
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
      discSide: -1,
    },
    m
  );
  fwG.add(fwSpin);
  ctx.setFrontWheelSpin(fwSpin);
  wrapPartSteerPivot(ctx, fwG, frontAxle, headPivot, headAxis);
  ctx.registerPart(
    'bigniu_front_wheel',
    'Front Red-Rim Spoked Fat Wheel',
    'Wheels',
    'Classic wire-spoked 20×4.0" cruiser fat wheel featuring watertight candy-red alloy rims and wave disc rotor.',
    fwG,
    [0.5, -0.04, 0]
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
    },
    m
  );
  rwG.add(rwSpin);
  ctx.setRearWheelSpin(rwSpin);
  ctx.registerPart(
    'bigniu_rear_wheel',
    'Rear Red-Rim Hub Motor Wheel',
    'Powertrain',
    'High-output rear hub motor laced to a candy-red wide cruiser rim with all-weather street-tread fat tire.',
    rwG,
    [-0.5, -0.04, 0],
    {
      bigniu_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // 11. Ape-Hanger Bars & Smoked Flyscreen Windshield
  const barG = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.036, 0.105), m.matteBlack);
  stem.position.set(0.35, 1.0, 0);
  barG.add(stem);

  barG.add(
    createCurvedTube(
      [
        [0.35, 1.01, -0.045],
        [0.28, 1.24, -0.18],
        [0.16, 1.32, -0.37],
      ],
      0.014,
      m.frameBlack,
      24,
      10
    )
  );
  barG.add(
    createCurvedTube(
      [
        [0.35, 1.01, 0.045],
        [0.28, 1.24, 0.18],
        [0.16, 1.32, 0.37],
      ],
      0.014,
      m.frameBlack,
      24,
      10
    )
  );
  barG.add(createTubeBetween([0.35, 1.01, -0.045], [0.35, 1.01, 0.045], 0.014, m.frameBlack));
  [-1, 1].forEach((side) => {
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.13, 14),
      m.tireRubber
    );
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0.16, 1.32, side * 0.32);
    barG.add(grip);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.01, 0.095), m.matteBlack);
    lever.position.set(0.21, 1.305, side * 0.23);
    lever.rotation.y = side * 0.28;
    barG.add(lever);
  });

  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(-0.11, 0);
  shieldShape.lineTo(0.11, 0);
  shieldShape.quadraticCurveTo(0.1, 0.22, 0, 0.25);
  shieldShape.quadraticCurveTo(-0.1, 0.22, -0.11, 0);
  const shieldGeo = new THREE.ExtrudeGeometry(shieldShape, { depth: 0.006, bevelEnabled: false });
  shieldGeo.translate(0, 0, -0.003);
  shieldGeo.rotateY(Math.PI / 2);
  const shield = new THREE.Mesh(shieldGeo, m.smokedGlass);
  shield.rotation.z = 0.36;
  shield.position.set(0.43, 0.99, 0);
  barG.add(shield);

  // Billet flyscreen mounting brackets connecting deflector to handlebar stem
  [-0.055, 0.055].forEach((z) => {
    barG.add(createTubeBetween([0.36, 0.99, z], [0.42, 1.02, z], 0.006, m.matteBlack));
  });

  wrapPartSteerPivot(ctx, barG, [0, 0, 0], headPivot, headAxis);
  ctx.registerPart(
    'bigniu_bars',
    'Ape-Hanger Bars & Flyscreen',
    'Cockpit',
    'Swept-back cruiser ape-hanger handlebars paired with a tinted smoked-acrylic front wind deflector.',
    barG,
    [0.16, 0.44, 0]
  );

  // 12. Chrome-Caged LED Headlight & Front Leather Fork Bag
  const lightG = new THREE.Group();
  const hlSteerG = new THREE.Group();
  lightG.add(hlSteerG);
  registerSteerableSubgroup(ctx, hlSteerG, headPivot, headAxis);

  const hlHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.062, 0.095, 24),
    m.chrome
  );
  hlHousing.rotation.z = Math.PI / 2;
  hlHousing.position.set(0.51, 0.9, 0);
  hlSteerG.add(hlHousing);

  const hlLensMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0xffffff,
    emissiveIntensity: 0.15,
    roughness: 0.1,
  });
  const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.012, 24), hlLensMat);
  hlLens.rotation.z = Math.PI / 2;
  hlLens.position.set(0.56, 0.9, 0);
  hlSteerG.add(hlLens);
  ctx.addHeadlightLens(hlLens);

  const cageRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.005, 8, 24), m.chrome);
  cageRing.rotation.y = Math.PI / 2;
  cageRing.position.set(0.568, 0.9, 0);
  hlSteerG.add(cageRing);

  const frontBag = createLeatherToolRoll(m, 0.066, 0.25);
  frontBag.position.set(0.535, 0.765, 0);
  hlSteerG.add(frontBag);

  // Fork-clamp headlight mounting brackets & fork bag straps
  [-0.075, 0.075].forEach((z) => {
    hlSteerG.add(createTubeBetween([0.41, 0.9, z * 1.2], [0.5, 0.9, z], 0.008, m.matteBlack));
    hlSteerG.add(createTubeBetween([0.47, 0.765, z * 1.2], [0.53, 0.765, z], 0.007, m.matteBlack));
  });

  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.07), tlMat);
  tl.position.set(-0.92, 0.56, 0);
  lightG.add(tl);
  ctx.addTaillightLens(tl);

  // Taillight bracket anchoring cleanly to rear fender
  lightG.add(createTubeBetween([-0.89, 0.56, 0], [-0.92, 0.56, 0], 0.009, m.matteBlack));

  attachHeadlightBeam(ctx, hlSteerG, 0.57, 0.9, 0);

  ctx.registerPart(
    'bigniu_lights',
    'Chrome Headlight & Front Fork Bag',
    'Lighting',
    'Chrome-caged round LED headlight mounted above a twin-buckle stitched leather front fork tool bag.',
    lightG,
    [0.46, 0.22, 0]
  );

  // 13. Drivetrain & Pedals
  const dtG = buildDrivetrainAssembly(ctx, [0.04, 0.26, 0], [rearAxle[0], rearAxle[1], 0], 0.105);
  ctx.registerPart(
    'bigniu_drivetrain',
    'Cruiser Crankset & Chain Drive',
    'Drivetrain',
    'Forward-positioned cruiser crankset with BB spindle, closed roller chain, alloy pedals, and rear derailleur.',
    dtG,
    [0, -0.22, 0.3]
  );

  // 14. Candy-Red Watertight Fenders & Grounded Kickstand
  const accG = new THREE.Group();
  const frontFenderSteer = new THREE.Group();
  accG.add(frontFenderSteer);
  registerSteerableSubgroup(ctx, frontFenderSteer, headPivot, headAxis);
  frontFenderSteer.add(
    createFenderArc(
      frontAxle[0],
      frontAxle[1],
      0.354,
      0.13,
      Math.PI * 0.45,
      Math.PI * 0.85,
      m.candyRed
    )
  );
  // Front fender fork stays
  [-0.068, 0.068].forEach((z) => {
    frontFenderSteer.add(
      createTubeBetween(
        [frontAxle[0] - 0.04, frontAxle[1] + 0.08, z > 0 ? 0.094 : -0.094],
        [frontAxle[0] - 0.15, frontAxle[1] + 0.32, z],
        0.006,
        m.frameBlack
      )
    );
  });

  accG.add(
    createFenderArc(
      rearAxle[0],
      rearAxle[1],
      0.344,
      0.135,
      Math.PI * 0.22,
      Math.PI * 0.92,
      m.candyRed
    )
  );
  // Rear fender stays anchoring mudguard to swingarm dropouts
  [-0.068, 0.068].forEach((z) => {
    accG.add(
      createTubeBetween(
        [rearAxle[0], rearAxle[1], z > 0 ? 0.114 : -0.114],
        [-0.86, 0.58, z],
        0.006,
        m.frameBlack
      )
    );
  });

  accG.add(createTubeBetween([-0.24, 0.25, -0.09], [-0.36, 0.012, -0.22], 0.011, m.frameBlack));
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.01, 0.036), m.matteBlack);
  foot.position.set(-0.36, 0.005, -0.22);
  accG.add(foot);

  ctx.registerPart(
    'bigniu_fenders',
    'Candy-Red Fenders & Kickstand',
    'Accessories',
    'Color-matched glossy candy-red watertight cruiser mudguards and grounded steel kickstand.',
    accG,
    [0, -0.26, -0.28]
  );
}
