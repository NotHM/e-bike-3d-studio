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

export function buildTamobykeT73(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const frontAxle: Vec3Tuple = [0.62, 0.33, 0];
  const rearAxle: Vec3Tuple = [-0.62, 0.33, 0];
  const headPivot: Vec3Tuple = [0.43, 0.74, 0];
  const headAxis: Vec3Tuple = [-0.07, 0.22, 0];

  // 1. Main Tubular Double-Cradle Frame
  const frameG = new THREE.Group();
  // Headtube + bearing cups
  frameG.add(createTubeBetween([0.36, 0.96, 0], [0.43, 0.74, 0], 0.027, m.frameBlack, 16));
  // Side cradle rails widened slightly (z = +-0.096) so center battery & controller sit cleanly inside
  [-0.096, 0.096].forEach((z) => {
    frameG.add(createTubeBetween([0.39, 0.83, z * 0.32], [0.24, 0.82, z], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([0.24, 0.82, z], [-0.74, 0.81, z], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([0.41, 0.77, z * 0.36], [0.22, 0.34, z], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([0.22, 0.34, z], [-0.26, 0.33, z], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([-0.26, 0.33, z], [-0.26, 0.81, z], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([0.29, 0.56, z], [-0.26, 0.56, z], 0.014, m.frameBlack));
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
    // Model 01 side badge
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 0.008), m.neutralPlateDark);
    badge.position.set(-0.56, 0.75, z * 1.12);
    frameG.add(badge);
  });
  // Rear cross-brace & tank saddle crossbars
  frameG.add(createTubeBetween([-0.74, 0.81, -0.096], [-0.74, 0.81, 0.096], 0.016, m.frameBlack));
  frameG.add(createTubeBetween([0.24, 0.82, -0.096], [0.24, 0.82, 0.096], 0.014, m.frameBlack));
  frameG.add(createTubeBetween([-0.02, 0.82, -0.096], [-0.02, 0.82, 0.096], 0.014, m.frameBlack));

  // Laser-cut front steering neck gusset tucked cleanly inside neck triangle (clear of battery bay)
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

  // Rear hydraulic brake hose routed along left cradle rail with billet P-clamps to rear caliper banjo
  frameG.add(
    createCableHarness(
      [
        [0.37, 0.81, -0.09],
        [0.24, 0.79, -0.106],
        [-0.04, 0.56, -0.108],
        [-0.26, 0.46, -0.108],
        [-0.44, 0.43, -0.106],
        [rearAxle[0] + 0.079, rearAxle[1] + 0.102, -0.074],
      ],
      0.0038,
      m.matteBlack,
      [
        [0.24, 0.79, -0.106],
        [-0.04, 0.56, -0.108],
        [-0.26, 0.46, -0.108],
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

  // Watertight Bottom Bracket shell (width 0.136m so chainring at z=0.08 & cranks at z=+-0.118 clear cleanly)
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
    id: 'm01_frame_cradle',
    partId: 'm01_frame',
    label: 'Tubular Double-Cradle Rails',
    detail: 'High-carbon steel twin cradle rails framing the battery and controller bay.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.02, 0.56, 0.096],
    leaderDir: [0.2, 0.3, 0.9],
  });
  registerLabelAnchor(ctx, {
    id: 'm01_frame_controller',
    partId: 'm01_frame',
    label: 'Louvered Controller Skid',
    detail: 'Armored lower motor controller enclosure with HV phase loom.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.02, 0.415, 0.08],
    leaderDir: [0.2, -0.7, 0.7],
  });

  ctx.registerPart(
    'm01_frame',
    'Tubular Double-Cradle Frame',
    'Chassis',
    'High-carbon steel scrambler double-cradle chassis with slotted front gussets, battery tray rail, lower controller guard, and Model 01 side plates.',
    frameG,
    [0, 0.08, 0],
    {
      m01_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m01_tank: { maxSocketOverlap: 0.012, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m01_seat: { maxSocketOverlap: 0.012, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m01_fork: { maxSocketOverlap: 0.04, alignmentTolerance: 0.06, slideAxis: [0.35, -0.94, 0] },
      m01_swingarm: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m01_drivetrain: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m01_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
      m01_fenders: { maxSocketOverlap: 0.018, alignmentTolerance: 0.06 },
    }
  );

  // 2. Rear Pivoting Swingarm (z = +-0.114 outside cassette cogs & chainline at z=0.08)
  const swingG = new THREE.Group();
  const pivotBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.21, 14), m.frameBlack);
  pivotBar.rotation.x = Math.PI / 2;
  pivotBar.position.set(-0.26, 0.34, 0);
  swingG.add(pivotBar);

  [-0.114, 0.114].forEach((z) => {
    swingG.add(
      createTubeBetween([-0.26, 0.34, z * 0.88], [rearAxle[0], rearAxle[1], z], 0.015, m.frameBlack)
    );
    swingG.add(
      createTubeBetween([-0.26, 0.42, z * 0.88], [-0.52, 0.4, z], 0.012, m.frameBlack)
    );
    const dropout = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.056, 0.014), m.frameBlack);
    dropout.position.set(rearAxle[0], rearAxle[1], z);
    swingG.add(dropout);
  });
  // Rear hydraulic caliper aligned at z = -0.074 on outer rotor track (r = discR * 0.90 = 0.099m)
  const rCalAngle = 1.01;
  const rCalR = 0.11 * 0.9;
  const rCal = createHydraulicCaliper(m.matteBlack, m.steel);
  rCal.position.set(
    rearAxle[0] + Math.cos(rCalAngle) * rCalR,
    rearAxle[1] + Math.sin(rCalAngle) * rCalR,
    -0.074
  );
  rCal.rotation.z = rCalAngle - Math.PI / 2;
  swingG.add(rCal);
  // CNC billet post-mount rear caliper adapter bolting caliper outboard onto left swingarm arm
  swingG.add(
    createTubeBetween(
      [-0.545, 0.365, -0.111],
      [rearAxle[0] + Math.cos(rCalAngle) * rCalR, rearAxle[1] + Math.sin(rCalAngle) * rCalR - 0.004, -0.085],
      0.007,
      m.anodizedGunmetal,
      10
    )
  );

  registerLabelAnchor(ctx, {
    id: 'm01_swingarm_arms',
    partId: 'm01_swingarm',
    label: 'Reinforced Rear Swingarm',
    detail: 'Dual-arm rear swingarm with forged dropouts and disc caliper.',
    category: 'Chassis',
    targetObject: swingG,
    localOffset: [-0.46, 0.34, 0.114],
    leaderDir: [-0.4, -0.5, 0.8],
  });

  ctx.registerPart(
    'm01_swingarm',
    'Rear Pivoting Swingarm',
    'Chassis',
    'Reinforced dual-arm rear swingarm with forged axle dropouts and left-side hydraulic disc brake caliper mount.',
    swingG,
    [-0.3, -0.1, 0],
    {
      m01_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m01_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
      m01_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 3. Scrambler Faux Tank (seated cleanly ON TOP of top frame rails at y=0.836 with zero tube clipping)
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
    bevelSegments: 4,
    curveSegments: 24,
  });
  tankGeo.translate(0, 0, -0.095);
  const tMesh = new THREE.Mesh(tankGeo, m.tankBlack);
  tMesh.position.set(0.11, 0.84, 0);
  tMesh.castShadow = true;
  tMesh.receiveShadow = true;
  tankG.add(tMesh);

  // Tank base rubber mount grommets seated on cross-rails
  [-0.08, 0.08].forEach((z) => {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.016, 0.028), m.matteBlack);
    pad.position.set(0.11, 0.836, z);
    tankG.add(pad);
  });

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.018, 18), m.anodizedGunmetal);
  cap.position.set(0.15, 1.032, 0);
  tankG.add(cap);
  const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.004, 8, 18), m.cncBillet);
  capRing.rotation.x = Math.PI / 2;
  capRing.position.set(0.15, 1.04, 0);
  tankG.add(capRing);

  // Polished CNC billet scrambler tank trim strips, knee bolsters & cap ring fasteners
  [-1, 1].forEach((side) => {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.012, 0.006), m.cncBillet);
    trim.position.set(0.09, 0.945, side * 0.123);
    trim.rotation.z = 0.09;
    tankG.add(trim);
    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.044, 0.008), m.knurledGrip);
    kneePad.position.set(0.02, 0.902, side * 0.122);
    kneePad.rotation.z = -0.04;
    tankG.add(kneePad);
  });
  const capBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    capBolts.push({
      pos: [0.15 + Math.cos(a) * 0.038, 1.038, Math.sin(a) * 0.038],
      dir: [0, 1, 0],
    });
  }
  tankG.add(createHardwareFasteners(capBolts, 0.0032, 0.0032, m.cncBillet));

  registerLabelAnchor(ctx, {
    id: 'm01_tank_shell',
    partId: 'm01_tank',
    label: 'Scrambler Top Tank & Cap',
    detail: 'Sculpted faux fuel tank with billet filler collar and knee bolsters.',
    category: 'Bodywork',
    targetObject: tankG,
    localOffset: [0.14, 1.03, 0],
    leaderDir: [0.3, 1, 0],
  });

  ctx.registerPart(
    'm01_tank',
    'Scrambler Top Tank',
    'Bodywork',
    'Matte-black motorcycle-inspired sculpted faux fuel tank seated on rubber vibration mounts atop the top rails.',
    tankG,
    [0.12, 0.4, 0]
  );

  // 4. Removable 48V Modular Battery Pack (chamfered gunmetal enclosure, seated flush on tray y=0.569)
  const batG = new THREE.Group();
  const batBody = createChamferedEnclosure(0.41, 0.166, 0.14, 0.018, m.anodizedGunmetal, {
    boltMat: m.cncBillet,
    seamMat: m.matteBlack,
    bevel: 0.009,
  });
  batBody.position.set(0.02, 0.651, 0);
  batG.add(batBody);

  // Symmetric right keylock cylinder & left waterproof charge port cap
  const keyLock = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.01, 12), m.chrome);
  keyLock.rotation.x = Math.PI / 2;
  keyLock.position.set(0.18, 0.706, 0.073);
  batG.add(keyLock);

  const chargeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.01, 12), m.matteBlack);
  chargeCap.rotation.x = Math.PI / 2;
  chargeCap.position.set(0.18, 0.706, -0.073);
  batG.add(chargeCap);

  // Crisp bolted steel retention straps clamping pack flush down onto tray rails (z = +-0.084)
  [-0.1, 0.14].forEach((sx) => {
    const topStrap = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.008, 0.148), m.frameBlack);
    topStrap.position.set(sx, 0.737, 0);
    topStrap.castShadow = true;
    batG.add(topStrap);

    [-1, 1].forEach((side) => {
      const sideStrap = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.168, 0.006), m.frameBlack);
      sideStrap.position.set(sx, 0.653, side * 0.073);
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

  // 5. Seat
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
  } else {
    const seatG = new THREE.Group();
    const sShape = new THREE.Shape();
    sShape.moveTo(-0.3, 0);
    sShape.lineTo(0.28, 0);
    sShape.lineTo(0.26, 0.095);
    sShape.lineTo(-0.25, 0.105);
    sShape.quadraticCurveTo(-0.31, 0.08, -0.3, 0);
    const sGeo = new THREE.ExtrudeGeometry(sShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 3,
    });
    sGeo.translate(0, 0, -0.09);
    const sMesh = new THREE.Mesh(sGeo, m.stitchLeather);
    sMesh.position.set(-0.44, 0.834, 0);
    sMesh.castShadow = true;
    seatG.add(sMesh);

    const pan = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.012, 0.175), m.matteBlack);
    pan.position.set(-0.44, 0.824, 0);
    seatG.add(pan);

    registerLabelAnchor(ctx, {
      id: 'm01_seat_bench',
      partId: 'm01_seat',
      label: 'Stitched Scrambler Bench',
      detail: 'High-density foam moto bench saddle on molded pan.',
      category: 'Bodywork',
      targetObject: seatG,
      localOffset: [-0.44, 0.93, 0],
      leaderDir: [-0.3, 1, 0],
    });
    ctx.registerPart(
      'm01_seat',
      'Extended Scrambler Bench Seat',
      'Bodywork',
      'Plush stitched high-density foam moto-style bench seat on a molded seat pan upholstered in weather-resistant matte black vinyl (zero floating ribs).',
      seatG,
      [-0.18, 0.38, 0]
    );
  }

  // 6. Dual-Crown Front Suspension Fork (widened sliders at z = +-0.104, 0.248m triple clamps)
  const forkG = new THREE.Group();
  const forkHalfW = 0.104;
  const forkAngle = Math.atan2(frontAxle[0] - 0.38, 1.0 - frontAxle[1]);
  // Steerer tube inside headtube
  forkG.add(createTubeBetween([0.36, 1.0, 0], [0.43, 0.74, 0], 0.015, m.steel, 12));
  [-forkHalfW, forkHalfW].forEach((z) => {
    forkG.add(createTubeBetween([0.38, 1.0, z], [0.5, 0.665, z], 0.016, m.chrome, 14));
    const wiper = new THREE.Mesh(new THREE.CylinderGeometry(0.0235, 0.0225, 0.022, 14), m.matteBlack);
    wiper.position.set(0.485, 0.706, z);
    wiper.rotation.z = forkAngle;
    forkG.add(wiper);
    forkG.add(
      createTubeBetween([0.488, 0.699, z], [frontAxle[0], frontAxle[1], z], 0.022, m.frameBlack, 14)
    );
    const forkEnd = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.048, 0.016), m.matteBlack);
    forkEnd.position.set(frontAxle[0], frontAxle[1], z);
    forkG.add(forkEnd);
  });
  [0.97, 0.77].forEach((y, idx) => {
    const x = idx === 0 ? 0.39 : 0.46;
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.022, 0.248), m.anodizedGunmetal);
    clamp.position.set(x, y, 0);
    clamp.rotation.z = forkAngle;
    forkG.add(clamp);
  });
  // Instanced CNC triple-clamp pinch bolts (upper & lower clamps, front/back + center steerer)
  const clampBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [
    { x: 0.39, y: 0.97 },
    { x: 0.46, y: 0.77 },
  ].forEach(({ x, y }) => {
    [-0.124, 0.124].forEach((z) => {
      clampBolts.push({ pos: [x + 0.028, y, z], dir: [0, 0, z > 0 ? 1 : -1] });
      clampBolts.push({ pos: [x - 0.024, y, z], dir: [0, 0, z > 0 ? 1 : -1] });
    });
    clampBolts.push({ pos: [x, y + 0.011, 0], dir: [0, 1, 0] });
  });
  forkG.add(createHardwareFasteners(clampBolts, 0.0046, 0.0045, m.cncBillet));

  // Raised tubular fork arch bridge at [0.495, 0.688, +-0.104] (r = 0.379m, 49mm above tire crown)
  forkG.add(
    createTubeBetween([0.495, 0.688, -forkHalfW], [0.495, 0.688, forkHalfW], 0.011, m.frameBlack, 12)
  );
  // Downward CNC billet fork arch clevis ear (mates flush against front fender crown billet pad)
  const archEarTilt = Math.atan2(0.505 - 0.495, 0.688 - 0.665);
  const archCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.013, 0.013, 0.032, 12),
    m.anodizedGunmetal
  );
  archCollar.rotation.x = Math.PI / 2;
  archCollar.position.set(0.495, 0.688, 0);
  forkG.add(archCollar);
  const archEar = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.013, 0.028), m.cncBillet);
  archEar.position.set(0.4976, 0.682, 0);
  archEar.rotation.z = archEarTilt;
  forkG.add(archEar);

  // Front hydraulic caliper aligned at z = -0.074 on outer rotor track (r = discR * 0.90 = 0.099m)
  const fCalAngle = Math.PI * 0.75;
  const fCalR = 0.11 * 0.9;
  const fCalX = frontAxle[0] + Math.cos(fCalAngle) * fCalR;
  const fCalY = frontAxle[1] + Math.sin(fCalAngle) * fCalR;
  const fCal = createHydraulicCaliper(m.matteBlack, m.steel);
  fCal.position.set(fCalX, fCalY, -0.074);
  fCal.rotation.z = fCalAngle - Math.PI / 2;
  forkG.add(fCal);
  // CNC billet post-mount caliper bracket bolting front caliper cleanly onto widened left slider
  forkG.add(
    createTubeBetween(
      [0.592, 0.408, -forkHalfW],
      [fCalX + 0.008, fCalY + 0.005, -0.085],
      0.007,
      m.anodizedGunmetal,
      10
    )
  );

  // Front hydraulic brake hose routed cleanly down outboard side of widened left fork leg (steers with forkG)
  forkG.add(
    createCableHarness(
      [
        [0.37, 0.99, -0.112],
        [0.44, 0.82, -0.128],
        [0.515, 0.62, -0.128],
        [0.565, 0.46, -0.122],
        [fCalX - 0.011, fCalY + 0.03, -0.074],
      ],
      0.0036,
      m.matteBlack,
      [
        [0.44, 0.82, -0.128],
        [0.515, 0.62, -0.128],
      ],
      m.cncBillet
    )
  );

  const forkSteer = wrapPartSteerPivot(ctx, forkG, [0, 0, 0], headPivot, headAxis);
  registerLabelAnchor(ctx, {
    id: 'm01_fork_legs',
    partId: 'm01_fork',
    label: 'Dual-Crown Fork & Clamps',
    detail: 'Widened chrome stanchions, lower sliders, raised arch bridge & front brake caliper.',
    category: 'Suspension',
    targetObject: forkSteer,
    localOffset: [0.51, 0.65, forkHalfW],
    leaderDir: [0.7, 0.4, 0.6],
  });
  ctx.registerPart(
    'm01_fork',
    'Dual-Crown Suspension Fork',
    'Suspension',
    'Heavy-duty hydraulic dual-crown front suspension fork with chrome stanchions, steerer column, and aluminum triple clamps.',
    forkG,
    [0.38, 0.14, 0],
    {
      m01_front_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m01_bars: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m01_lights: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m01_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 7. Dual Rear Coil Shocks
  const shockG = new THREE.Group();
  [-0.108, 0.108].forEach((z) => {
    shockG.add(createCoilShock([-0.55, 0.775, z], [-0.59, 0.4, z], m.redAnodized, m, false));
  });
  registerLabelAnchor(ctx, {
    id: 'm01_shocks_coil',
    partId: 'm01_shocks',
    label: 'Dual Rear Coil-Over Shocks',
    detail: 'Twin hydraulic rear dampers with red preload collars.',
    category: 'Suspension',
    targetObject: shockG,
    localOffset: [-0.57, 0.59, 0.11],
    leaderDir: [-0.3, 0.4, 0.9],
  });
  ctx.registerPart(
    'm01_shocks',
    'Dual Rear Coil-Over Shocks',
    'Suspension',
    'Twin hydraulic coil-over rear shock absorbers with red anodized preload adjustment collars.',
    shockG,
    [-0.3, 0.18, 0.22]
  );

  // 8. Front 20"x4" Fat Wheel
  const fwG = new THREE.Group();
  fwG.position.set(frontAxle[0], frontAxle[1], 0);
  const fwSpin = createFatWheel(
    {
      outerR: 0.33,
      tubeR: 0.068,
      rimColorMat: m.rimBlack,
      spokeStyle: 'split5',
      treadStyle: 'knobby',
      hasMotor: false,
      discSide: -1,
      partId: 'm01_front_wheel',
      labelCategory: 'Wheels',
      ctx,
    },
    m
  );
  fwG.add(fwSpin);
  ctx.setFrontWheelSpin(fwSpin);
  wrapPartSteerPivot(ctx, fwG, frontAxle, headPivot, headAxis);
  ctx.registerPart(
    'm01_front_wheel',
    'Front 20"×4" Knobby Fat Wheel',
    'Wheels',
    'All-terrain 20×4.0" puncture-resistant knobby fat tire mounted on a watertight 5-spoke split alloy mag rim with 180mm disc rotor.',
    fwG,
    [0.54, 0.0, 0]
  );

  // 9. Rear 20"x4" Fat Wheel & Hub Motor
  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createFatWheel(
    {
      outerR: 0.33,
      tubeR: 0.068,
      rimColorMat: m.rimBlack,
      spokeStyle: 'split5',
      treadStyle: 'knobby',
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
  ctx.setRearWheelSpin(rwSpin);
  ctx.registerPart(
    'm01_rear_wheel',
    'Rear Wheel & Brushless Hub Motor',
    'Powertrain',
    'High-torque brushless geared rear hub motor integrated into a 20×4.0" fat wheel with 7-speed cassette and disc rotor.',
    rwG,
    [-0.54, 0.0, 0],
    {
      m01_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // 10. BMX Riser Handlebars & Cockpit
  const barG = new THREE.Group();
  // Direct-mount CNC stem seated on upper triple clamp
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.036, 0.11), m.anodizedGunmetal);
  stem.position.set(0.37, 1.0, 0);
  barG.add(stem);
  barG.add(
    createHardwareFasteners(
      [
        { pos: [0.355, 1.018, -0.04], dir: [0, 1, 0] },
        { pos: [0.355, 1.018, 0.04], dir: [0, 1, 0] },
        { pos: [0.385, 1.018, -0.04], dir: [0, 1, 0] },
        { pos: [0.385, 1.018, 0.04], dir: [0, 1, 0] },
      ],
      0.004,
      0.004,
      m.cncBillet
    )
  );

  barG.add(
    createCurvedTube(
      [
        [0.37, 1.01, -0.05],
        [0.32, 1.18, -0.14],
        [0.27, 1.24, -0.34],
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
        [0.37, 1.01, 0.05],
        [0.32, 1.18, 0.14],
        [0.27, 1.24, 0.34],
      ],
      0.013,
      m.frameBlack,
      20,
      10
    )
  );
  barG.add(createTubeBetween([0.37, 1.01, -0.05], [0.37, 1.01, 0.05], 0.013, m.frameBlack));
  barG.add(createTubeBetween([0.31, 1.18, -0.14], [0.31, 1.18, 0.14], 0.01, m.frameBlack));
  [-1, 1].forEach((side) => {
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.017, 0.017, 0.13, 14),
      m.knurledGrip
    );
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0.27, 1.24, side * 0.29);
    barG.add(grip);

    const endCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0175, 0.0175, 0.01, 12),
      m.cncBillet
    );
    endCap.rotation.x = Math.PI / 2;
    endCap.position.set(0.27, 1.24, side * 0.355);
    barG.add(endCap);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.01, 0.09), m.anodizedGunmetal);
    lever.position.set(0.31, 1.225, side * 0.21);
    lever.rotation.y = side * 0.25;
    barG.add(lever);
  });

  const lcdBox = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.075, 0.095), m.matteBlack);
  lcdBox.position.set(0.35, 1.22, 0);
  lcdBox.rotation.z = -0.35;
  barG.add(lcdBox);

  const lcdFace = new THREE.Mesh(new THREE.PlaneGeometry(0.062, 0.082), m.lcdScreen);
  lcdFace.position.set(0.324, 1.229, 0);
  lcdFace.rotation.y = -Math.PI / 2;
  lcdFace.rotation.x = 0.35;
  barG.add(lcdFace);

  const barSteer = wrapPartSteerPivot(ctx, barG, [0, 0, 0], headPivot, headAxis);
  registerLabelAnchor(ctx, {
    id: 'm01_bars_lcd',
    partId: 'm01_bars',
    label: 'BMX Riser Bars & LCD',
    detail: 'High-rise crossbar handlebars with CNC stem and center LCD dash.',
    category: 'Cockpit',
    targetObject: barSteer,
    localOffset: [0.35, 1.24, 0],
    leaderDir: [0.2, 1, 0],
  });
  ctx.registerPart(
    'm01_bars',
    'BMX Riser Handlebars & LCD',
    'Cockpit',
    'High-rise BMX-style handlebars with CNC stem, crossbar brace, twist throttle, hydraulic brake levers, and center LCD display.',
    barG,
    [0.16, 0.44, 0]
  );

  // 11. Retro Caged LED Headlight & Tail Light (split front/rear!)
  const lightG = new THREE.Group();
  const hlExpG = new THREE.Group();
  const hlSteerG = new THREE.Group();
  hlExpG.add(hlSteerG);
  lightG.add(hlExpG);
  registerSteerableSubgroup(ctx, hlSteerG, headPivot, headAxis);
  registerSubgroupExplode(ctx, hlExpG, [0.46, 0.24, 0], 'macro');

  const hlHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.065, 0.1, 24),
    m.frameBlack
  );
  hlHousing.rotation.z = Math.PI / 2;
  hlHousing.position.set(0.56, 0.85, 0);
  hlHousing.castShadow = true;
  hlSteerG.add(hlHousing);

  const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.012, 24), m.ledDiffuser);
  hlLens.rotation.z = Math.PI / 2;
  hlLens.position.set(0.612, 0.85, 0);
  hlSteerG.add(hlLens);
  ctx.addHeadlightLens(hlLens);

  const hlVisor = new THREE.Mesh(
    new THREE.TorusGeometry(0.078, 0.006, 8, 24),
    m.smokedPolycarbonate
  );
  hlVisor.rotation.y = Math.PI / 2;
  hlVisor.position.set(0.617, 0.85, 0);
  hlSteerG.add(hlVisor);

  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.006, 0.15), m.matteBlack);
    bar.position.set(0.625, 0.85 + i * 0.026, 0);
    hlSteerG.add(bar);
  }
  [-forkHalfW, forkHalfW].forEach((z) => {
    hlSteerG.add(createTubeBetween([0.434, 0.85, z], [0.54, 0.85, z * 0.65], 0.008, m.frameBlack));
  });

  const tlExpG = new THREE.Group();
  lightG.add(tlExpG);
  registerSubgroupExplode(ctx, tlExpG, [-0.44, 0.22, 0], 'macro');

  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.028, 0.11), tlMat);
  tl.position.set(-0.76, 0.78, 0);
  tlExpG.add(tl);
  ctx.addTaillightLens(tl);

  attachHeadlightBeam(ctx, hlSteerG, 0.62, 0.85, 0);

  registerLabelAnchor(ctx, {
    id: 'm01_lights_part',
    partId: 'm01_lights',
    tier: 'part',
    label: 'Caged LED Headlight & Tail Light',
    category: 'Lighting',
    targetObject: hlSteerG,
    localOffset: [0.62, 0.85, 0],
    leaderDir: [0.9, 0.4, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm01_lights_hl',
    partId: 'm01_lights',
    label: 'Retro Caged LED Headlight',
    detail: 'High-lumen round LED headlamp with protective steel grill.',
    category: 'Lighting',
    targetObject: hlSteerG,
    localOffset: [0.62, 0.85, 0],
    leaderDir: [0.9, 0.4, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm01_lights_tl',
    partId: 'm01_lights',
    label: 'Rear LED Brake Light',
    detail: 'Under-tail rear brake and tail light bar.',
    category: 'Lighting',
    targetObject: tlExpG,
    localOffset: [-0.76, 0.78, 0],
    leaderDir: [-0.9, 0.4, 0],
  });

  ctx.registerPart(
    'm01_lights',
    'Caged LED Headlight & Tail Light',
    'Lighting',
    'High-lumen round retro LED headlamp with protective steel grill cage and rear integrated LED brake/tail light.',
    lightG,
    [0, 0, 0]
  );

  // 12. Drivetrain
  const dtG = buildDrivetrainAssembly(ctx, [-0.18, 0.33, 0], [rearAxle[0], rearAxle[1], 0], 0.115, 'm01_drivetrain');
  ctx.registerPart(
    'm01_drivetrain',
    '7-Speed Crankset & Chain',
    'Drivetrain',
    '48T alloy chainring with protective bash guard, closed-loop roller chain, BB spindle, rear 7-speed derailleur, and platform pedals.',
    dtG,
    [0, -0.14, 0.34]
  );

  // 13. Watertight Extruded Fenders & Grounded Kickstand (split front/rear/kickstand!)
  const accG = new THREE.Group();
  const ffExpG = new THREE.Group();
  const frontFenderSteer = new THREE.Group();
  ffExpG.add(frontFenderSteer);
  accG.add(ffExpG);
  registerSteerableSubgroup(ctx, frontFenderSteer, headPivot, headAxis);
  registerSubgroupExplode(ctx, ffExpG, [0.46, 0.26, 0], 'macro');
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
  // CNC billet front fender crown mounting pad anchoring cleanly to fork arch clevis ear at [0.495, 0.688, 0] -> [0.505, 0.665, 0]
  const fCrownPad = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.011, 0.028), m.cncBillet);
  fCrownPad.position.set(0.5024, 0.6708, 0);
  fCrownPad.rotation.z = archEarTilt;
  frontFenderSteer.add(fCrownPad);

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
  // 4-point outboard-bowed rear fender clearance stays clearing tire sidewall (+-0.112) until r = 0.362m, then bolting flush onto fender edge (+-0.068)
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
        20,
        8
      )
    );
  });

  // Kickstand seated cleanly on ground plane y = 0.004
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
    label: 'Full-Coverage Fenders & Kickstand',
    category: 'Accessories',
    targetObject: frontFenderSteer,
    localOffset: [frontAxle[0] - 0.1, frontAxle[1] + 0.35, 0],
    leaderDir: [0.6, 0.8, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm01_fenders_front',
    partId: 'm01_fenders',
    label: 'Front Steel Mudguard',
    detail: 'Full-coverage beveled fat-tire front fender.',
    category: 'Accessories',
    targetObject: frontFenderSteer,
    localOffset: [frontAxle[0] - 0.1, frontAxle[1] + 0.35, 0],
    leaderDir: [0.6, 0.8, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm01_fenders_rear',
    partId: 'm01_fenders',
    label: 'Rear Steel Mudguard',
    detail: 'Wrap-around rear fat-tire fender with stay braces.',
    category: 'Accessories',
    targetObject: rfExpG,
    localOffset: [rearAxle[0] - 0.18, rearAxle[1] + 0.3, 0],
    leaderDir: [-0.8, 0.6, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm01_fenders_stand',
    partId: 'm01_fenders',
    label: 'Side Parking Kickstand',
    detail: 'Heavy-duty left-side kickstand with flat base foot.',
    category: 'Accessories',
    targetObject: standExpG,
    localOffset: [-0.36, 0.12, -0.18],
    leaderDir: [-0.2, -0.8, -0.6],
  });

  ctx.registerPart(
    'm01_fenders',
    'Full-Coverage Fenders & Kickstand',
    'Accessories',
    'Watertight beveled steel front and rear fat-tire mudguards paired with a grounded heavy-duty side kickstand.',
    accG,
    [0, 0, 0]
  );
}
