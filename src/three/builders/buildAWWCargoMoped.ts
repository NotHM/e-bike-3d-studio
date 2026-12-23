import * as THREE from 'three';
import {
  attachHeadlightBeam,
  buildBosozokuTwoSeater,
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

export function buildAWWCargoMoped(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const frontAxle: Vec3Tuple = [0.58, 0.28, 0];
  const rearAxle: Vec3Tuple = [-0.56, 0.28, 0];
  const headPivot: Vec3Tuple = [0.43, 0.72, 0];
  const headAxis: Vec3Tuple = [-0.07, 0.24, 0];

  // 1. Charcoal Monocoque Lower Chassis, Cargo Floor & Center Stand
  const frameG = new THREE.Group();
  frameG.add(createTubeBetween([0.36, 0.96, 0], [0.43, 0.72, 0], 0.028, m.frameBlack, 16));

  // Contoured beveled charcoal front steering cowl (sleek swept profile, no sharp brick corners)
  const cowlShape = new THREE.Shape();
  cowlShape.moveTo(0.32, 0.45);
  cowlShape.lineTo(0.41, 0.45);
  cowlShape.quadraticCurveTo(0.49, 0.68, 0.42, 0.93);
  cowlShape.lineTo(0.33, 0.93);
  cowlShape.closePath();
  const cowlGeo = new THREE.ExtrudeGeometry(cowlShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 3,
    curveSegments: 16,
  });
  cowlGeo.translate(0, 0, -0.08);
  const frontCowl = new THREE.Mesh(cowlGeo, m.matteBlack);
  frontCowl.castShadow = true;
  frameG.add(frontCowl);

  // Lower step-through structural pan
  const lowerPan = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.25), m.matteBlack);
  lowerPan.position.set(0.02, 0.268, 0);
  lowerPan.castShadow = true;
  frameG.add(lowerPan);

  // Textured light-gray cargo floorboard inside open bay
  const cargoFloor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.016, 0.23), m.cargoFloorMat);
  cargoFloor.position.set(0.03, 0.305, 0);
  cargoFloor.receiveShadow = true;
  frameG.add(cargoFloor);

  // Charcoal rear structural skirt housing under-seat electronics
  const rearSkirtShape = new THREE.Shape();
  rearSkirtShape.moveTo(-0.18, 0.26);
  rearSkirtShape.lineTo(-0.36, 0.26);
  rearSkirtShape.lineTo(-0.56, 0.61);
  rearSkirtShape.lineTo(-0.29, 0.72);
  rearSkirtShape.lineTo(-0.18, 0.48);
  rearSkirtShape.closePath();
  const rearSkirtGeo = new THREE.ExtrudeGeometry(rearSkirtShape, {
    depth: 0.21,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  rearSkirtGeo.translate(0, 0, -0.105);
  const rearSkirt = new THREE.Mesh(rearSkirtGeo, m.matteBlack);
  rearSkirt.castShadow = true;
  frameG.add(rearSkirt);

  // Rider & passenger folding footpegs with chassis mounting clevises
  [-1, 1].forEach((side) => {
    [0.02, -0.22].forEach((px) => {
      const clevis = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.026, 0.024), m.frameBlack);
      clevis.position.set(px, 0.285, side * 0.13);
      frameG.add(clevis);

      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.075, 12), m.matteBlack);
      peg.rotation.x = Math.PI / 2;
      peg.position.set(px, 0.285, side * 0.17);
      frameG.add(peg);
    });
  });

  // Heavy-duty dual-leg center stand resting cleanly on ground plane y = 0.005
  [-0.1, 0.1].forEach((z) => {
    frameG.add(createTubeBetween([-0.24, 0.26, z], [-0.36, 0.012, z], 0.012, m.frameBlack));
  });
  frameG.add(createTubeBetween([-0.36, 0.012, -0.1], [-0.36, 0.012, 0.1], 0.012, m.frameBlack));

  ctx.registerPart(
    'aww_frame',
    'Monocoque Chassis & Cargo Floor',
    'Chassis',
    'Sculpted charcoal structural underbody with textured modular tie-down cargo floorboard, dual-leg center stand, and folding pegs.',
    frameG,
    [0, 0.08, 0],
    {
      aww_body_shell: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      aww_cargo_doors: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      aww_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      aww_seat: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      aww_fork: { maxSocketOverlap: 0.04, alignmentTolerance: 0.06, slideAxis: [0.35, -0.94, 0] },
      aww_swingarm: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      aww_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
      aww_cargo_rack: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
    }
  );

  // 1b. Dual-Cell 48V 24Ah Removable Under-Floor Cargo Battery (seated squarely on cargo floorbay)
  const batG = new THREE.Group();

  // Latching cargo floorboard slide-rail cradle resting flush onto cargoFloor (y = 0.313, frameGap = 0)
  const baseRail = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.016, 0.168), m.frameBlack);
  baseRail.position.set(0.045, 0.317, 0);
  baseRail.castShadow = true;
  batG.add(baseRail);

  [-1, 1].forEach((side) => {
    const guideFlange = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.014, 0.006), m.silverAluminum);
    guideFlange.position.set(0.045, 0.322, side * 0.084);
    batG.add(guideFlange);
  });

  // Tandem Dual 48V 12Ah Lithium Cell Modules (total 48V 24Ah / 1152Wh)
  const cellShape = new THREE.Shape();
  cellShape.moveTo(-0.072, 0.0);
  cellShape.lineTo(0.072, 0.0);
  cellShape.lineTo(0.072, 0.088);
  cellShape.lineTo(0.056, 0.102);
  cellShape.lineTo(-0.056, 0.102);
  cellShape.lineTo(-0.072, 0.088);
  cellShape.closePath();

  const cellGeo = new THREE.ExtrudeGeometry(cellShape, {
    depth: 0.148,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  cellGeo.translate(0, 0, -0.074);

  [-0.045, 0.135].forEach((cx) => {
    const cellPack = new THREE.Mesh(cellGeo, m.darkGrayPod);
    cellPack.position.set(cx, 0.325, 0);
    cellPack.castShadow = true;
    batG.add(cellPack);

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.01, 0.144), m.matteBlack);
    topCap.position.set(cx, 0.431, 0);
    batG.add(topCap);

    [-1, 1].forEach((side) => {
      const sideRib = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.056, 0.005), m.silverAluminum);
      sideRib.position.set(cx, 0.378, side * 0.082);
      batG.add(sideRib);
    });
  });

  // Inter-module high-current busbar bridge & locking latch block
  const busBridge = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.078, 0.132), m.frameBlack);
  busBridge.position.set(0.045, 0.376, 0);
  batG.add(busBridge);

  const busAccent = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.016, 0.138), m.orangeAccent);
  busAccent.position.set(0.045, 0.402, 0);
  batG.add(busAccent);

  // Sculpted anodized aluminum carry handle spanning across both modules
  [-0.025, 0.115].forEach((hx) => {
    batG.add(createTubeBetween([hx, 0.431, 0], [hx, 0.466, 0], 0.008, m.silverAluminum, 10));
  });
  batG.add(createTubeBetween([-0.032, 0.466, 0], [0.122, 0.466, 0], 0.0095, m.matteBlack, 12));

  // Weather-sealed charge port & LED SOC telemetry gauge
  const chargeCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.013, 0.013, 0.008, 14),
    m.orangeAccent
  );
  chargeCollar.rotation.x = Math.PI / 2;
  chargeCollar.position.set(0.175, 0.398, 0.08);
  batG.add(chargeCollar);

  const chargeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.01, 12), m.matteBlack);
  chargeCap.rotation.x = Math.PI / 2;
  chargeCap.position.set(0.175, 0.398, 0.081);
  batG.add(chargeCap);

  const socBezel = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.014, 0.032), m.frameBlack);
  socBezel.position.set(0.135, 0.438, 0.042);
  batG.add(socBezel);

  const socGauge = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.006, 0.022), m.rgbLightStrip);
  socGauge.position.set(0.135, 0.443, 0.042);
  batG.add(socGauge);

  ctx.registerPart(
    'aww_battery',
    'Dual-Cell 48V 24Ah Under-Floor Cargo Battery',
    'Powertrain',
    'Removable dual-module 48V 24Ah (1152Wh) lithium cargo battery locked onto a floorboard slide rail with carry handle, charge port, and LED SOC gauge.',
    batG,
    [0, -0.02, 0.44],
    {
      aww_frame: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    },
    {
      priceUsd: 695,
      subcomponents: [
        {
          id: 'aww_battery_cells',
          name: 'Dual 48V 12Ah Modules (1152Wh Total)',
          role: 'Provides extended 24Ah modular delivery range across two balanced lithium sub-packs.',
          priceUsd: 525,
        },
        {
          id: 'aww_battery_cradle',
          name: 'Latching Cargo Slide Rail & Handle',
          role: 'Locks the dual-cell pack onto the floorboard with an anodized fold-clear carry handle.',
          priceUsd: 95,
        },
        {
          id: 'aww_battery_bms',
          name: 'Smart Dual-Pack BMS, Charge Port & SOC Gauge',
          role: 'Balances parallel pack discharge with a weather-sealed charge port and LED state gauge.',
          priceUsd: 75,
        },
      ],
    }
  );

  // 2. Sculpted Pearl-White Monocoque Arch & Coral Top Organizer Tray (clean non-overlapping C-arch)
  const bodyG = new THREE.Group();
  const archShape = new THREE.Shape();
  archShape.moveTo(0.28, 0.31);
  archShape.lineTo(0.355, 0.31);
  archShape.lineTo(0.355, 0.72);
  archShape.quadraticCurveTo(0.335, 0.855, 0.21, 0.892);
  archShape.lineTo(0.02, 0.885);
  archShape.quadraticCurveTo(-0.07, 0.86, -0.17, 0.74);
  archShape.lineTo(-0.22, 0.69);
  archShape.lineTo(-0.18, 0.65);
  archShape.quadraticCurveTo(-0.05, 0.79, 0.04, 0.81);
  archShape.lineTo(0.2, 0.815);
  archShape.quadraticCurveTo(0.275, 0.79, 0.28, 0.7);
  archShape.closePath();

  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.205,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 24,
  });
  archGeo.translate(0, 0, -0.1025);
  const archMesh = new THREE.Mesh(archGeo, m.pearlShellWhite);
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  bodyG.add(archMesh);

  // Coral modular organizer tray nested inside top hatch recess
  const trayRim = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.028, 0.16), m.coralTray);
  trayRim.position.set(0.115, 0.892, 0);
  trayRim.rotation.z = -0.04;
  bodyG.add(trayRim);

  // Top hinged hatch lid seated cleanly over tray
  const hatchLid = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.015, 0.178), m.pearlShellWhite);
  hatchLid.position.set(0.115, 0.908, 0);
  hatchLid.rotation.z = -0.04;
  hatchLid.castShadow = true;
  bodyG.add(hatchLid);

  ctx.registerPart(
    'aww_body_shell',
    'Pearl-White Monocoque & Top Organizer',
    'Bodywork',
    'Sculpted pearl-white composite upper body arch housing the coral-red modular top storage organizer and hinged lid.',
    bodyG,
    [0.06, 0.36, 0]
  );

  // 3. Modular Side Cargo Doors (clean offset flush panels with perimeter seal trim, zero Z-fighting)
  const doorsG = new THREE.Group();
  const doorShape = new THREE.Shape();
  doorShape.moveTo(-0.17, 0.32);
  doorShape.lineTo(0.265, 0.32);
  doorShape.lineTo(0.265, 0.70);
  doorShape.quadraticCurveTo(0.16, 0.79, 0.02, 0.775);
  doorShape.quadraticCurveTo(-0.08, 0.72, -0.17, 0.48);
  doorShape.closePath();

  [-1, 1].forEach((side) => {
    const dGeo = new THREE.ExtrudeGeometry(doorShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    const dMesh = new THREE.Mesh(dGeo, m.pearlShellWhite);
    dMesh.position.z = side > 0 ? 0.12 : -0.134;
    dMesh.castShadow = true;
    doorsG.add(dMesh);

    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.016, 0.008), m.matteBlack);
    latch.position.set(0.22, 0.66, side * 0.142);
    doorsG.add(latch);

    const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.044), m.awwSideBadge);
    badge.position.set(0.17, 0.39, side * 0.144);
    if (side < 0) badge.rotation.y = Math.PI;
    doorsG.add(badge);
  });

  ctx.registerPart(
    'aww_cargo_doors',
    'Modular Hinged Cargo Bay Doors',
    'Bodywork',
    'Removable twin-hinged side cargo bay enclosures keeping center luggage weather-sealed with latch hardware and AWW branding.',
    doorsG,
    [0.0, 0.02, 0.42]
  );

  // 4. Stepped Pearl-Gray Bench Seat & Rear Grab Bar (flush seam matching arch & rear skirt)
  if (ctx.twoSeaterMode) {
    buildBosozokuTwoSeater(ctx, {
      id: 'aww_seat',
      ox: -0.32,
      oy: 0.72,
      riderLen: 0.28,
      passLen: 0.44,
      stepY: 0.055,
      backHeight: 0.28,
      backLean: -0.17,
      frontLift: 0.04,
      pipingMat: m.coralTray,
      cowlMat: m.pearlShellWhite,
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
      pegPos: [-0.46, 0.34, 0.165],
      mechanicalFits: {
        aww_frame: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      },
    });
  } else {
    const seatG = new THREE.Group();
    const sShape = new THREE.Shape();
    sShape.moveTo(-0.30, 0.012);
    sShape.lineTo(0.02, 0.012);
    sShape.lineTo(0.24, 0.13);
    sShape.lineTo(0.20, 0.185);
    sShape.lineTo(0.03, 0.095);
    sShape.lineTo(-0.295, 0.075);
    sShape.closePath();
    const sGeo = new THREE.ExtrudeGeometry(sShape, {
      depth: 0.196,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 3,
    });
    sGeo.translate(0, 0, -0.098);
    const sMesh = new THREE.Mesh(sGeo, m.lightSeatGray);
    sMesh.position.set(-0.25, 0.668, 0);
    sMesh.castShadow = true;
    seatG.add(sMesh);

    // Charcoal rear passenger grab rail
    seatG.add(
      createCurvedTube(
        [
          [-0.54, 0.69, -0.105],
          [-0.65, 0.705, -0.09],
          [-0.66, 0.705, 0.09],
          [-0.54, 0.69, 0.105],
        ],
        0.013,
        m.matteBlack,
        20,
        10
      )
    );

    ctx.registerPart(
      'aww_seat',
      'Contoured Two-Up Urban Saddle',
      'Bodywork',
      'Sculpted stepped two-up saddle in matte light-gray weather-proof vinyl with integrated charcoal rear grab bar.',
      seatG,
      [-0.18, 0.36, 0]
    );
  }

  // 5. Rear Swingarm & Dual Rear Shocks
  const swingG = new THREE.Group();
  [-0.114, 0.114].forEach((z) => {
    swingG.add(
      createTubeBetween([-0.26, 0.29, z * 0.9], [rearAxle[0], rearAxle[1], z], 0.022, m.frameBlack)
    );
    const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.024, 16), m.matteBlack);
    hubCap.rotation.x = Math.PI / 2;
    hubCap.position.set(rearAxle[0], rearAxle[1], z);
    swingG.add(hubCap);
  });
  const rCal = createHydraulicCaliper(m.matteBlack, m.steel);
  rCal.position.set(rearAxle[0] + 0.055, rearAxle[1] + 0.072, -0.072);
  swingG.add(rCal);

  ctx.registerPart(
    'aww_swingarm',
    'Chunky Cast Rear Swingarm',
    'Chassis',
    'Heavy-duty cast rear swingarm with enclosed axle caps and left-side hydraulic disc brake caliper.',
    swingG,
    [-0.28, -0.1, 0],
    {
      aww_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      aww_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  const shockG = new THREE.Group();
  [-0.116, 0.116].forEach((z) => {
    shockG.add(createCoilShock([-0.42, 0.6, z], [-0.52, 0.31, z], m.matteBlack, m, false));
    const upperClevis = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.028, 0.032), m.matteBlack);
    upperClevis.position.set(-0.42, 0.6, z * 0.92);
    shockG.add(upperClevis);
    const lowerClevis = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.028, 0.032), m.matteBlack);
    lowerClevis.position.set(-0.52, 0.3, z);
    shockG.add(lowerClevis);
  });
  ctx.registerPart(
    'aww_shocks',
    'Dual Heavy-Load Rear Shocks',
    'Suspension',
    'Twin progressive-rate rear coil-over shock absorbers tuned for cargo hauling.',
    shockG,
    [-0.26, 0.14, 0.2]
  );

  // 6. Front Suspension Fork
  const forkG = new THREE.Group();
  const forkAngle = Math.atan2(frontAxle[0] - 0.36, 0.96 - frontAxle[1]);
  forkG.add(createTubeBetween([0.36, 0.96, 0], [0.43, 0.72, 0], 0.015, m.steel, 12));
  [-0.092, 0.092].forEach((z) => {
    forkG.add(createTubeBetween([0.38, 0.9, z], [frontAxle[0], frontAxle[1], z], 0.024, m.matteBlack, 14));
  });
  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.026, 0.22), m.matteBlack);
  crown.position.set(0.39, 0.88, 0);
  crown.rotation.z = forkAngle;
  forkG.add(crown);
  const fCal = createHydraulicCaliper(m.matteBlack, m.steel);
  fCal.position.set(frontAxle[0] - 0.068, frontAxle[1] + 0.068, -0.072);
  forkG.add(fCal);

  wrapPartSteerPivot(ctx, forkG, [0, 0, 0], headPivot, headAxis);
  ctx.registerPart(
    'aww_fork',
    'Reinforced Front Scooter Fork',
    'Suspension',
    'Stiffened blacked-out front telescopic scooter fork engineered for front rack cargo stability.',
    forkG,
    [0.36, 0.12, 0],
    {
      aww_front_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      aww_bars: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      aww_lights: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
    }
  );

  // 7. Front & Rear Aero-Disc Scooter Wheels
  const fwG = new THREE.Group();
  fwG.position.set(frontAxle[0], frontAxle[1], 0);
  const fwSpin = createFatWheel(
    {
      outerR: 0.28,
      tubeR: 0.064,
      rimColorMat: m.rimBlack,
      spokeStyle: 'aero_disc',
      treadStyle: 'street',
      hasMotor: false,
      discSide: -1,
      discR: 0.105,
    },
    m
  );
  fwG.add(fwSpin);
  ctx.setFrontWheelSpin(fwSpin);
  wrapPartSteerPivot(ctx, fwG, frontAxle, headPivot, headAxis);
  ctx.registerPart(
    'aww_front_wheel',
    'Front Aero-Disc Cargo Wheel',
    'Wheels',
    'Solid-disc reinforced urban scooter wheel with wide street-tread tire and 5-bolt machined center hub.',
    fwG,
    [0.48, -0.04, 0]
  );

  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createFatWheel(
    {
      outerR: 0.28,
      tubeR: 0.064,
      rimColorMat: m.rimBlack,
      spokeStyle: 'aero_disc',
      treadStyle: 'street',
      hasMotor: true,
      discSide: -1,
      discR: 0.105,
    },
    m
  );
  rwG.add(rwSpin);
  ctx.setRearWheelSpin(rwSpin);
  ctx.registerPart(
    'aww_rear_wheel',
    'Rear Aero-Disc Hub Motor Wheel',
    'Powertrain',
    'High-torque direct-drive rear hub motor enclosed inside an aerodynamic solid-disc wheel.',
    rwG,
    [-0.48, -0.04, 0]
  );

  // 8. Swept Scooter Handlebars & Tall Clear Touring Windscreen
  const barG = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.036, 0.11), m.matteBlack);
  stem.position.set(0.35, 0.98, 0);
  barG.add(stem);

  [-1, 1].forEach((side) => {
    barG.add(
      createCurvedTube(
        [
          [0.35, 0.98, side * 0.045],
          [0.29, 1.03, side * 0.18],
          [0.22, 1.07, side * 0.36],
        ],
        0.015,
        m.frameBlack,
        18,
        10
      )
    );
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.13, 14),
      m.tireRubber
    );
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0.22, 1.07, side * 0.31);
    barG.add(grip);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.01, 0.095), m.matteBlack);
    lever.position.set(0.26, 1.06, side * 0.22);
    lever.rotation.y = side * 0.25;
    barG.add(lever);
  });

  // Tall clear acrylic touring windscreen (rotateY in geometry first so rotation.z sweeps cleanly rearward)
  const screenShape = new THREE.Shape();
  screenShape.moveTo(-0.14, 0);
  screenShape.lineTo(0.14, 0);
  screenShape.quadraticCurveTo(0.13, 0.26, 0.06, 0.34);
  screenShape.quadraticCurveTo(0, 0.37, -0.06, 0.34);
  screenShape.quadraticCurveTo(-0.13, 0.26, -0.14, 0);
  const screenGeo = new THREE.ExtrudeGeometry(screenShape, { depth: 0.006, bevelEnabled: false });
  screenGeo.translate(0, 0, -0.003);
  screenGeo.rotateY(Math.PI / 2);
  const windscreen = new THREE.Mesh(screenGeo, m.clearWindscreen);
  windscreen.rotation.z = 0.34;
  windscreen.position.set(0.41, 0.945, 0);
  barG.add(windscreen);

  // Twin CNC windscreen mounting brackets tying shield base cleanly to handlebar stem
  [-0.045, 0.045].forEach((z) => {
    barG.add(createTubeBetween([0.35, 0.98, z], [0.405, 0.975, z], 0.007, m.matteBlack));
  });

  wrapPartSteerPivot(ctx, barG, [0, 0, 0], headPivot, headAxis);
  ctx.registerPart(
    'aww_bars',
    'Scooter Bars & Touring Windscreen',
    'Cockpit',
    'Wide swept commuter handlebars paired with a tall contoured transparent acrylic touring windscreen.',
    barG,
    [0.14, 0.42, 0]
  );

  // 9. Vertical Front LED Strip, Tail Light & AWW License Plate on Cantilevered Tail-Tidy
  const lightG = new THREE.Group();
  const hlLensMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xffffff,
    emissiveIntensity: 0.2,
    roughness: 0.08,
  });
  const hlLens = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.14, 0.06), hlLensMat);
  hlLens.position.set(0.47, 0.74, 0);
  hlLens.rotation.z = -0.22;
  lightG.add(hlLens);
  ctx.addHeadlightLens(hlLens);

  // Structural rear tail-tidy arm anchoring taillight + AWW tag cleanly behind rear fender
  lightG.add(createTubeBetween([-0.82, 0.45, 0], [-0.88, 0.46, 0], 0.009, m.frameBlack));
  const tagBack = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.022, 0.14), m.matteBlack);
  tagBack.position.set(-0.885, 0.455, 0);
  lightG.add(tagBack);

  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.3,
    roughness: 0.18,
  });
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 0.125), tlMat);
  tl.position.set(-0.892, 0.462, 0);
  lightG.add(tl);
  ctx.addTaillightLens(tl);

  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.1, 0.14), m.awwPlate);
  plate.position.set(-0.9, 0.4, 0);
  plate.rotation.z = -0.34;
  lightG.add(plate);

  attachHeadlightBeam(ctx, lightG, 0.49, 0.74, 0);

  ctx.registerPart(
    'aww_lights',
    'Vertical LED Lighting & AWW Plate',
    'Lighting',
    'Flush vertical front LED headlamp blade, rear brake bar, and signature AWW rear tag bracket.',
    lightG,
    [0.42, 0.2, 0]
  );

  // 10. Modular Perforated Rear Cargo Rack, Side Pannier Plates & Fenders
  const rackG = new THREE.Group();
  // Cantilevered rear perforated cargo deck cleanly behind grab rail
  const rearDeck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.23), m.perfRackMetal);
  rearDeck.position.set(-0.77, 0.68, 0);
  rearDeck.castShadow = true;
  rackG.add(rearDeck);

  // Structural rear rack brackets & diagonal chassis struts under rear deck
  [-0.095, 0.095].forEach((z) => {
    rackG.add(createTubeBetween([-0.54, 0.68, z], [-0.77, 0.68, z], 0.009, m.frameBlack));
    rackG.add(createTubeBetween([-0.46, 0.56, z], [-0.74, 0.675, z], 0.008, m.frameBlack));
  });

  // Side perforated utility pannier wings tucked cleanly along rear skirt
  const wingShape = new THREE.Shape();
  wingShape.moveTo(-0.1, -0.045);
  wingShape.lineTo(0.11, -0.025);
  wingShape.lineTo(0.095, 0.055);
  wingShape.lineTo(-0.085, 0.045);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.01, bevelEnabled: false });

  [-0.125, 0.125].forEach((z) => {
    const sidePlate = new THREE.Mesh(wingGeo, m.perfRackMetal);
    sidePlate.position.set(-0.61, 0.6, z > 0 ? z - 0.005 : z - 0.005);
    sidePlate.rotation.z = 0.08;
    rackG.add(sidePlate);

    const railZ = z > 0 ? 0.095 : -0.095;
    rackG.add(createTubeBetween([-0.68, 0.675, railZ], [-0.67, 0.61, z], 0.007, m.frameBlack));
    rackG.add(createTubeBetween([-0.49, 0.57, railZ], [-0.55, 0.57, z], 0.007, m.frameBlack));
  });

  // Watertight front & rear mudguards with mounting stays
  const frontFenderSteer = new THREE.Group();
  rackG.add(frontFenderSteer);
  registerSteerableSubgroup(ctx, frontFenderSteer, headPivot, headAxis);
  frontFenderSteer.add(
    createFenderArc(
      frontAxle[0],
      frontAxle[1],
      0.305,
      0.135,
      Math.PI * 0.35,
      Math.PI * 0.88,
      m.matteBlack
    )
  );
  rackG.add(
    createFenderArc(
      rearAxle[0],
      rearAxle[1],
      0.305,
      0.135,
      Math.PI * 0.24,
      Math.PI * 0.92,
      m.matteBlack
    )
  );
  [-1, 1].forEach((side) => {
    frontFenderSteer.add(
      createTubeBetween(
        [frontAxle[0] - 0.1, frontAxle[1] + 0.2, side * 0.092],
        [frontAxle[0] - 0.1, frontAxle[1] + 0.29, side * 0.068],
        0.007,
        m.matteBlack
      )
    );
    rackG.add(
      createTubeBetween(
        [rearAxle[0] + 0.14, rearAxle[1] + 0.015, side * 0.112],
        [rearAxle[0] + 0.14, rearAxle[1] + 0.27, side * 0.068],
        0.007,
        m.matteBlack
      )
    );
  });

  ctx.registerPart(
    'aww_cargo_rack',
    'Perforated Rear Rack & Fenders',
    'Accessories',
    'Cantilevered perforated steel modular cargo deck, side pannier brackets, and wrap-around urban mudguards.',
    rackG,
    [-0.36, 0.18, 0]
  );
}
