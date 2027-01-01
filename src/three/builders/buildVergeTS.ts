import * as THREE from 'three';
import {
  attachHeadlightBeam,
  buildExtendedTwoSeater,
  createChamferedEnclosure,
  createCurvedTube,
  createDiscBrake,
  createFenderArc,
  createHardwareFasteners,
  createLoftedHull,
  createTubeBetween,
  registerCompartmentSubgroup,
  registerLabelAnchor,
  registerSteerableSubgroup,
  registerSubgroupExplode,
  smoothstep01,
  wrapPartSteerPivot,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';
import {
  buildHublessDonutWheelAssembly,
  buildHublessFloorBatteryMesh,
  buildHublessSwingarmAndShock,
  createHublessMaterials,
  scaleGeometryUvs,
} from '../modules/hublessModules';

/**
 * Model 09 — Standalone Hubless Moto & Direct-Drive Donut Architecture.
 *
 * Re-engineered around 4 cleanly standalone, independently selectable & explodable pillars:
 *   1. Open Perimeter Trellis Frame (`m09_frame`) — twin machined alloy spars & lattice tail
 *   2. Standalone Clip-On Outer Shells (`m09_shells`) — aero cheeks, belly spoiler, spine cowl & CCS hatch
 *   3. Standalone Hollow-Like Cargo Core (`m09_cargo_core`) — see-through center bay with smoked
 *      windows, internal tie-down rails, gullwing left/right side doors & top hinged cargo lid
 *   4. Shared 7-Layer Hubless Donut Wheel + Billet Swingarm + Low-CG Floor Battery (`hublessModules.ts`)
 */
export function buildVergeTS(ctx: BuildContext): void {
  const { mat: m } = ctx;

  const rearCenter: Vec3Tuple = [-0.74, 0.34, 0];
  const frontAxle: Vec3Tuple = [0.79, 0.31, 0];
  const hm = createHublessMaterials();
  const darkAlumMat = m.anodizedGunmetal;
  const machinedAlumMat = m.cncBillet;

  // ===========================================================================
  // 1. STANDALONE OPEN PERIMETER TRELLIS FRAME (`m09_frame`)
  // ===========================================================================
  const frameG = new THREE.Group();

  // Horizontal structural belly keel pan carrying the low-CG floor battery (y = 0.195..0.225)
  const bellyPan = createChamferedEnclosure(0.71, 0.032, 0.275, 0.014, darkAlumMat, {
    bevel: 0.006,
  });
  bellyPan.position.set(0.02, 0.21, 0);
  frameG.add(bellyPan);

  // Under-belly cooling skid ribs
  for (let i = -3; i <= 3; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.02, 0.26), m.matteBlack);
    rib.position.set(0.02 + i * 0.09, 0.194, 0);
    rib.rotation.y = 0.32;
    frameG.add(rib);
  }

  // Forward steering headtube & twin cast-alloy triangular neck gussets
  frameG.add(createTubeBetween([0.515, 0.855, 0], [0.605, 0.655, 0], 0.032, darkAlumMat, 18));

  // Open Left & Right Perimeter Trellis Spars framing the hollow center cargo bay (z = ±0.132)
  [-1, 1].forEach((side) => {
    const z = side * 0.132;
    // Upper sculpted main perimeter beam (headtube top -> upper tank shoulder -> seat pivot)
    frameG.add(createTubeBetween([0.535, 0.81, side * 0.03], [0.3, 0.8, z], 0.021, darkAlumMat, 12));
    frameG.add(createTubeBetween([0.3, 0.8, z], [-0.18, 0.74, z], 0.021, darkAlumMat, 12));
    // Rear vertical swingarm-pivot cast upright column
    frameG.add(createTubeBetween([-0.18, 0.74, z], [-0.28, 0.34, z], 0.022, darkAlumMat, 12));
    frameG.add(createTubeBetween([-0.28, 0.34, z], [-0.28, 0.215, z], 0.02, darkAlumMat, 10));
    // Forward twin-spar downtube (headtube bottom -> forward cheek -> belly keel front)
    frameG.add(createTubeBetween([0.58, 0.69, side * 0.03], [0.43, 0.56, z], 0.021, darkAlumMat, 12));
    frameG.add(createTubeBetween([0.43, 0.56, z], [0.35, 0.215, z], 0.02, darkAlumMat, 12));
    // Mid-height horizontal cargo-core floor shelf rail (sits directly above floor battery at y=0.382)
    frameG.add(createTubeBetween([0.38, 0.385, z], [-0.27, 0.385, z], 0.015, m.frameBlack, 10));
    // Diagonal front neck brace
    frameG.add(createTubeBetween([0.43, 0.56, z], [0.3, 0.8, z], 0.014, m.frameBlack, 10));

    // Cast billet swingarm pivot boss plate
    const pivotBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.024, 16), machinedAlumMat);
    pivotBoss.rotation.x = Math.PI / 2;
    pivotBoss.position.set(-0.26, 0.34, z);
    frameG.add(pivotBoss);

    // Cantilevered open-lattice rear tail subframe spars
    frameG.add(createTubeBetween([-0.18, 0.74, z * 0.78], [-0.74, 0.88, side * 0.072], 0.016, darkAlumMat, 10));
    frameG.add(createTubeBetween([-0.23, 0.6, z * 0.85], [-0.75, 0.84, side * 0.068], 0.014, darkAlumMat, 10));
    frameG.add(createTubeBetween([-0.46, 0.8, side * 0.088], [-0.46, 0.7, side * 0.088], 0.011, m.frameBlack, 8));

    // Rider billet aluminum footpeg rearset brackets & knurled pegs
    const rearset = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.052, 0.016), machinedAlumMat);
    rearset.position.set(-0.21, 0.285, side * 0.145);
    frameG.add(rearset);

    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.078, 12), m.knurledGrip);
    peg.rotation.x = Math.PI / 2;
    peg.position.set(-0.21, 0.275, side * 0.19);
    frameG.add(peg);
  });

  // Structural crossbars tying left & right perimeter spars without blocking the hollow cargo core!
  frameG.add(createTubeBetween([0.3, 0.8, -0.132], [0.3, 0.8, 0.132], 0.016, darkAlumMat, 10));
  frameG.add(createTubeBetween([-0.18, 0.74, -0.132], [-0.18, 0.74, 0.132], 0.016, darkAlumMat, 10));
  frameG.add(createTubeBetween([0.37, 0.385, -0.132], [0.37, 0.385, 0.132], 0.014, m.frameBlack, 10));
  frameG.add(createTubeBetween([-0.26, 0.385, -0.132], [-0.26, 0.385, 0.132], 0.014, m.frameBlack, 10));
  frameG.add(createTubeBetween([-0.745, 0.862, -0.072], [-0.745, 0.862, 0.072], 0.016, darkAlumMat, 10));
  // Rear lamp anchor boss block at tail tip
  const tailEndBlock = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.068, 0.142), darkAlumMat);
  tailEndBlock.position.set(-0.752, 0.865, 0);
  frameG.add(tailEndBlock);

  // Upper rear shock clevis tower anchored cleanly under tail subframe
  frameG.add(createTubeBetween([-0.26, 0.62, -0.095], [-0.39, 0.56, 0], 0.014, darkAlumMat, 8));
  frameG.add(createTubeBetween([-0.26, 0.62, 0.095], [-0.39, 0.56, 0], 0.014, darkAlumMat, 8));
  const shockUpperClevis = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.048, 0.072), darkAlumMat);
  shockUpperClevis.position.set(-0.39, 0.56, 0);
  frameG.add(shockUpperClevis);

  registerLabelAnchor(ctx, {
    id: 'm09_frame_trellis',
    partId: 'm09_frame',
    label: 'Standalone Perimeter Trellis Frame',
    detail: 'Open twin-spar cast alloy frame with low battery keel & cantilevered lattice tail.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.1, 0.78, 0.135],
    leaderDir: [0.2, 0.7, 0.7],
  });
  registerLabelAnchor(ctx, {
    id: 'm09_frame_neck',
    partId: 'm09_frame',
    label: 'Steering Headtube & Gusset',
    detail: 'High-stiffness steering neck anchoring the gold USD front fork.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.55, 0.76, 0],
    leaderDir: [0.7, 0.7, 0],
  });

  ctx.registerPart(
    'm09_frame',
    'Standalone Perimeter Trellis Frame',
    'Chassis',
    'Open twin-spar cast-aluminum perimeter chassis with low belly battery cradle, billet rearset footpegs, steering neck, and lattice cantilevered tail subframe.',
    frameG,
    [0, 0.08, 0],
    {
      m09_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m09_cargo_core: { maxSocketOverlap: 0.018, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m09_shells: { maxSocketOverlap: 0.022, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m09_seat: { maxSocketOverlap: 0.018, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m09_fork: { maxSocketOverlap: 0.045, alignmentTolerance: 0.06, slideAxis: [0.41, -0.91, 0] },
      m09_swingarm: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m09_shocks: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06 },
      m09_cables: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m09_lights: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
      m09_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // ===========================================================================
  // 2. LOW-CG 20.4 kWh HORIZONTAL FLOOR BATTERY PACK (`m09_battery`, Shared Module)
  // ===========================================================================
  const batG = buildHublessFloorBatteryMesh(m, hm, {
    centerX: 0.05,
    bottomY: 0.224,
    lengthX: 0.56,
    heightY: 0.145,
    widthZ: 0.228,
    finCount: 12,
  });

  registerLabelAnchor(ctx, {
    id: 'm09_bat_cells',
    partId: 'm09_battery',
    label: 'Low-CG 20.4 kWh Keel Battery',
    detail: 'Horizontal finned 400V floor battery freeing the upper frame for the hollow cargo core.',
    category: 'Powertrain',
    targetObject: batG,
    localOffset: [0.1, 0.3, 0.12],
    leaderDir: [0.2, -0.5, 0.85],
  });

  ctx.registerPart(
    'm09_battery',
    'Low-CG 20.4 kWh Keel Battery Pack',
    'Powertrain',
    'Shared horizontal finned 400V structural battery pack seated low in the belly keel cradle, opening the upper chassis for the hollow pass-through cargo core.',
    batG,
    [0, -0.18, 0.42],
    {
      m09_frame: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // ===========================================================================
  // 3. STANDALONE HOLLOW-LIKE CARGO CORE (`m09_cargo_core` — See-Through Center Bay!)
  // ===========================================================================
  const cargoG = new THREE.Group();

  // Hollow rectangular-trapezoid perimeter carbon core liner (open pass-through along Z!)
  const coreOuter = new THREE.Shape();
  coreOuter.moveTo(-0.21, 0.39);
  coreOuter.lineTo(0.32, 0.39);
  coreOuter.lineTo(0.38, 0.56);
  coreOuter.lineTo(0.25, 0.74);
  coreOuter.lineTo(-0.16, 0.71);
  coreOuter.lineTo(-0.23, 0.54);
  coreOuter.closePath();

  const coreInnerHole = new THREE.Path();
  coreInnerHole.moveTo(-0.17, 0.425);
  coreInnerHole.lineTo(0.285, 0.425);
  coreInnerHole.lineTo(0.338, 0.558);
  coreInnerHole.lineTo(0.225, 0.705);
  coreInnerHole.lineTo(-0.135, 0.678);
  coreInnerHole.lineTo(-0.192, 0.54);
  coreInnerHole.closePath();
  coreOuter.holes.push(coreInnerHole);

  const coreRingGeo = new THREE.ExtrudeGeometry(coreOuter, {
    depth: 0.244,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  coreRingGeo.translate(0, 0, -0.122);
  scaleGeometryUvs(coreRingGeo, 5.0, 5.0);
  const coreRing = new THREE.Mesh(coreRingGeo, m.carbonTwill);
  coreRing.castShadow = true;
  coreRing.receiveShadow = true;
  cargoG.add(coreRing);

  // Internal rubberized cargo floor mat, CNC tie-down rails & warm interior LED ceiling bar
  const floorMat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.012, 0.224), m.cargoFloorMat);
  floorMat.position.set(0.055, 0.426, 0);
  cargoG.add(floorMat);

  [-0.088, 0.088].forEach((tz) => {
    cargoG.add(createTubeBetween([-0.14, 0.445, tz], [0.25, 0.445, tz], 0.0055, machinedAlumMat, 8));
  });

  const domeLed = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.008, 0.032), m.ledDiffuser);
  domeLed.position.set(0.05, 0.695, 0);
  cargoG.add(domeLed);

  // Hinged Left & Right See-Through Smoked Gullwing Cargo Doors (reveal hollow pass-through bay!)
  const doorOuter = new THREE.Shape();
  doorOuter.moveTo(-0.185, 0.415);
  doorOuter.lineTo(0.295, 0.415);
  doorOuter.lineTo(0.352, 0.558);
  doorOuter.lineTo(0.23, 0.715);
  doorOuter.lineTo(-0.145, 0.688);
  doorOuter.lineTo(-0.205, 0.542);
  doorOuter.closePath();

  const windowCut = new THREE.Path();
  windowCut.moveTo(-0.135, 0.455);
  windowCut.lineTo(0.255, 0.455);
  windowCut.lineTo(0.302, 0.556);
  windowCut.lineTo(0.205, 0.676);
  windowCut.lineTo(-0.11, 0.652);
  windowCut.lineTo(-0.158, 0.542);
  windowCut.closePath();
  doorOuter.holes.push(windowCut);

  const doorFrameGeo = new THREE.ExtrudeGeometry(doorOuter, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  scaleGeometryUvs(doorFrameGeo, 5.5, 5.5);

  const windowGlassShape = new THREE.Shape();
  windowGlassShape.moveTo(-0.142, 0.448);
  windowGlassShape.lineTo(0.262, 0.448);
  windowGlassShape.lineTo(0.31, 0.556);
  windowGlassShape.lineTo(0.21, 0.682);
  windowGlassShape.lineTo(-0.116, 0.658);
  windowGlassShape.lineTo(-0.165, 0.542);
  windowGlassShape.closePath();
  const windowGlassGeo = new THREE.ShapeGeometry(windowGlassShape);

  [-1, 1].forEach((side) => {
    const doorPivot = new THREE.Group();
    doorPivot.position.set(0.05, 0.71, side * 0.128);
    cargoG.add(doorPivot);

    const doorFrame = new THREE.Mesh(doorFrameGeo, m.carbonTwill);
    doorFrame.position.set(-0.05, -0.71, side > 0 ? -0.004 : -0.014);
    doorFrame.castShadow = true;
    doorPivot.add(doorFrame);

    const glassPane = new THREE.Mesh(windowGlassGeo, hm.smokedCargoGlassMat);
    glassPane.position.set(-0.05, -0.71, side > 0 ? 0.005 : -0.005);
    doorPivot.add(glassPane);

    // Orange billet latch pull-tab on lower door edge
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.014, 0.01), m.orangeAccent);
    latch.position.set(0.0, -0.27, side * 0.014);
    doorPivot.add(latch);

    registerCompartmentSubgroup(ctx, {
      id: side > 0 ? 'm09_panel_right' : 'm09_panel_left',
      partId: 'm09_cargo_core',
      label: side > 0 ? 'Hollow Core Right Door' : 'Hollow Core Left Door',
      group: doorPivot,
      pivotLocal: [0, 0, 0],
      axisLocal: [side > 0 ? -1 : 1, 0, 0],
      maxAngleDeg: 78,
      motionType: 'hinge',
    });
  });

  // Top Hinged Cargo Core Access Lid nestled inside the upper frame bay
  const topLidPivot = new THREE.Group();
  topLidPivot.position.set(0.24, 0.742, 0);
  cargoG.add(topLidPivot);
  const topLid = createChamferedEnclosure(0.32, 0.016, 0.195, 0.01, darkAlumMat, { bevel: 0.004 });
  topLid.position.set(-0.16, 0.004, 0);
  topLid.rotation.z = 0.07;
  topLidPivot.add(topLid);
  const topLidTrim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.006, 0.036), m.orangeAccent);
  topLidTrim.position.set(-0.16, 0.014, 0);
  topLidTrim.rotation.z = 0.07;
  topLidPivot.add(topLidTrim);

  registerCompartmentSubgroup(ctx, {
    id: 'm09_cargo_lid',
    partId: 'm09_cargo_core',
    label: 'Cargo Core Top Lid',
    group: topLidPivot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 74,
    motionType: 'hinge',
  });

  registerLabelAnchor(ctx, {
    id: 'm09_cargo_window',
    partId: 'm09_cargo_core',
    label: 'Hollow Pass-Through Cargo Core',
    detail: 'See-through center luggage cavity with smoked gullwing doors, tie-down rails & top lid.',
    category: 'Accessories',
    targetObject: cargoG,
    localOffset: [0.06, 0.56, 0.138],
    leaderDir: [0.1, 0.2, 1],
  });

  ctx.registerPart(
    'm09_cargo_core',
    'Standalone Hollow Pass-Through Cargo Core',
    'Accessories',
    'See-through hollow structural cargo bay inside the open perimeter chassis with smoked gullwing side doors, internal CNC tie-down rails, LED dome bar, and hinged top access lid.',
    cargoG,
    [0, 0.16, -0.44],
    {
      m09_frame: { maxSocketOverlap: 0.018, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
    }
  );

  // ===========================================================================
  // 4. STANDALONE CLIP-ON OUTER BODYWORK SHELLS & CCS HATCH (`m09_shells`)
  // ===========================================================================
  const shellsG = new THREE.Group();

  // Sculpted upper spine aero tank-cowl fairing bridging above cargo core
  const cowlShape = new THREE.Shape();
  cowlShape.moveTo(-0.24, 0.0);
  cowlShape.lineTo(0.24, 0.0);
  cowlShape.quadraticCurveTo(0.26, 0.082, 0.14, 0.125);
  cowlShape.lineTo(-0.08, 0.122);
  cowlShape.quadraticCurveTo(-0.22, 0.102, -0.24, 0.0);
  cowlShape.closePath();

  const spineCowlGeo = new THREE.ExtrudeGeometry(cowlShape, {
    depth: 0.224,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 22,
  });
  spineCowlGeo.translate(0, 0, -0.112);
  const cowlMesh = new THREE.Mesh(spineCowlGeo, hm.glossBodyMat);
  cowlMesh.position.set(0.16, 0.812, 0);
  cowlMesh.rotation.z = -0.17;
  cowlMesh.castShadow = true;
  shellsG.add(cowlMesh);

  // Forward louvered aero intake shrouds + lower chin belly fairing clipped cleanly onto perimeter frame spars
  const fairingBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [-1, 1].forEach((side) => {
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(0.26, 0.81);
    cheekShape.lineTo(0.49, 0.72);
    cheekShape.lineTo(0.45, 0.45);
    cheekShape.lineTo(0.32, 0.24);
    cheekShape.lineTo(0.28, 0.27);
    cheekShape.lineTo(0.38, 0.56);
    cheekShape.lineTo(0.23, 0.76);
    cheekShape.closePath();
    const cheekGeo = new THREE.ExtrudeGeometry(cheekShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 2,
    });
    const cheek = new THREE.Mesh(cheekGeo, hm.glossBodyMat);
    cheek.position.z = side > 0 ? 0.132 : -0.156;
    cheek.castShadow = true;
    shellsG.add(cheek);

    // Orange aero edge accent vane along forward scoop
    shellsG.add(
      createCurvedTube(
        [
          [0.46, 0.71, side * 0.158],
          [0.44, 0.54, side * 0.16],
          [0.34, 0.28, side * 0.154],
        ],
        0.006,
        m.orangeAccent,
        16,
        8
      )
    );

    fairingBolts.push(
      { pos: [0.43, 0.66, side * 0.164], dir: [0, 0, side] },
      { pos: [0.36, 0.36, side * 0.16], dir: [0, 0, side] }
    );
  });
  shellsG.add(createHardwareFasteners(fairingBolts, 0.0045, 0.0038, machinedAlumMat));

  // Swept tail seat cowl wrapping cleanly over lattice tail subframe
  const tailCowlShape = new THREE.Shape();
  tailCowlShape.moveTo(-0.18, 0.735);
  tailCowlShape.lineTo(-0.74, 0.895);
  tailCowlShape.lineTo(-0.75, 0.848);
  tailCowlShape.lineTo(-0.42, 0.68);
  tailCowlShape.lineTo(-0.18, 0.67);
  tailCowlShape.closePath();
  const tailCowlGeo = new THREE.ExtrudeGeometry(tailCowlShape, {
    depth: 0.172,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  tailCowlGeo.translate(0, 0, -0.086);
  const tailCowl = new THREE.Mesh(tailCowlGeo, hm.glossBodyMat);
  tailCowl.castShadow = true;
  shellsG.add(tailCowl);

  // Carbon center spine strip + Flush Hinged CCS Fast-Charge Hatch (85°)
  const spineStrip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.012, 0.056), m.carbonTwill);
  spineStrip.position.set(0.16, 0.938, 0);
  spineStrip.rotation.z = -0.17;
  shellsG.add(spineStrip);

  const chargeHatchPivot = new THREE.Group();
  chargeHatchPivot.position.set(0.254, 0.928, 0);
  shellsG.add(chargeHatchPivot);

  const chargeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.014, 18), darkAlumMat);
  chargeCap.position.set(-0.034, 0.003, 0);
  chargeCap.rotation.z = -0.17;
  chargeHatchPivot.add(chargeCap);

  const chargeAccent = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.0038, 8, 18),
    m.orangeAccent
  );
  chargeAccent.rotation.x = Math.PI / 2;
  chargeAccent.rotation.y = 0.17;
  chargeAccent.position.set(-0.033, 0.009, 0);
  chargeHatchPivot.add(chargeAccent);

  registerCompartmentSubgroup(ctx, {
    id: 'm09_charge_hatch',
    partId: 'm09_shells',
    label: 'CCS Charge Hatch',
    group: chargeHatchPivot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 85,
    motionType: 'hinge',
  });

  registerLabelAnchor(ctx, {
    id: 'm09_shells_aero',
    partId: 'm09_shells',
    label: 'Standalone Aero Outer Shells',
    detail: 'Clip-on obsidian & carbon fairing cheeks, spine cowl, tail shell & CCS port.',
    category: 'Bodywork',
    targetObject: shellsG,
    localOffset: [0.43, 0.62, 0.16],
    leaderDir: [0.7, 0.4, 0.6],
  });

  ctx.registerPart(
    'm09_shells',
    'Standalone Outer Aero Shells & CCS Hatch',
    'Bodywork',
    'Modular clip-on gloss-obsidian and carbon outer fairing shells (aero intake cheeks, upper spine cowl, tail shell & 85° CCS charge hatch) independent of the perimeter trellis frame.',
    shellsG,
    [0.14, 0.42, 0]
  );

  // ===========================================================================
  // 5. CONTOURED SPORT SADDLE (OR EXTENDED 2-SEATER)
  // ===========================================================================
  if (ctx.twoSeaterMode) {
    buildExtendedTwoSeater(ctx, {
      id: 'm09_seat',
      ox: -0.34,
      oy: 0.74,
      riderLen: 0.22,
      passLen: 0.44,
      stepY: 0.08,
      backHeight: 0.26,
      backLean: -0.17,
      frontLift: 0.015,
      pipingMat: m.orangeAccent,
      cowlMat: hm.glossBodyMat,
      supportMounts: [
        [
          [-0.56, 0.8, -0.085],
          [-0.76, 0.81, -0.085],
        ],
        [
          [-0.56, 0.8, 0.085],
          [-0.76, 0.81, 0.085],
        ],
        [
          [-0.52, 0.7, -0.09],
          [-0.74, 0.81, -0.085],
        ],
        [
          [-0.52, 0.7, 0.09],
          [-0.74, 0.81, -0.085],
        ],
      ],
      pegPos: [-0.46, 0.34, 0.145],
      mechanicalFits: {
        m09_frame: { maxSocketOverlap: 0.018, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      },
    });
  } else {
    const seatG = new THREE.Group();
    const sportLoop = (cy: number, hy: number, hz: number): Array<[number, number]> => {
      const r = Math.min(hy * 0.85, hz * 0.85);
      const pts: Array<[number, number]> = [];
      const cs: Array<[number, number, number]> = [
        [hy - r, hz - r, 0],
        [-hy + r, hz - r, Math.PI * 0.5],
        [-hy + r, -hz + r, Math.PI],
        [hy - r, -hz + r, Math.PI * 1.5],
      ];
      for (const [oy, oz, sA] of cs) {
        for (let i = 0; i <= 2; i++) {
          const a = sA + (i / 2) * (Math.PI * 0.5);
          pts.push([cy + oy + Math.cos(a) * r, oz + Math.sin(a) * r]);
        }
      }
      return pts;
    };
    const seatMesh = createLoftedHull(
      [
        { x: -0.46, points: sportLoop(0.87, 0.03, 0.072) },
        { x: -0.37, points: sportLoop(0.848, 0.026, 0.088) },
        { x: -0.25, points: sportLoop(0.798, 0.022, 0.092) },
        { x: -0.14, points: sportLoop(0.768, 0.022, 0.068) },
        { x: -0.05, points: sportLoop(0.75, 0.018, 0.048) },
      ],
      true,
      m.seatLeather
    );
    seatG.add(seatMesh);

    ctx.registerPart(
      'm09_seat',
      'Contoured Stepped Sport Saddle',
      'Bodywork',
      'Sculpted lofted dual-zone rider saddle with tapered thigh waist and stepped lumbar bolster contoured onto the cantilevered subframe.',
      seatG,
      [-0.18, 0.34, 0]
    );
  }

  // ===========================================================================
  // 6. SHARED BILLET HUBLESS SWINGARM, MONOSHOCK & 7-LAYER DONUT WHEEL
  // ===========================================================================
  buildHublessSwingarmAndShock(ctx, hm, {
    prefix: 'm09',
    pivotX: -0.26,
    pivotY: 0.34,
    rearCenter,
    shockTopWorld: [-0.39, 0.56, 0],
    extraFits: {
      m09_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    },
  });

  buildHublessDonutWheelAssembly(ctx, hm, {
    prefix: 'm09',
    rearCenter,
    cableTerminalWorld: [-0.14, 0.34, 0.08],
    curveSegments: 48,
    showRimHalos: true,
    enableStructuralRimBattery: true,
  });

  // ===========================================================================
  // 7. INVERTED GOLD FRONT FORKS & RADIAL BRAKE CALIPERS
  // ===========================================================================
  const forkG = new THREE.Group();
  const forkRake = 0.42;
  const forkPivot = new THREE.Group();
  forkPivot.position.set(0.55, 0.78, 0);
  forkPivot.rotation.z = forkRake;
  forkG.add(forkPivot);

  forkPivot.add(createTubeBetween([0, 0.07, 0], [0, -0.15, 0], 0.018, m.steel, 12));

  [-0.1, 0.1].forEach((zPos) => {
    const upperTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.024, 0.44, 16),
      hm.anodizedGold
    );
    upperTube.position.set(0, -0.14, zPos);
    upperTube.castShadow = true;
    forkPivot.add(upperTube);

    const wiperSeal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0255, 0.0245, 0.022, 16),
      m.matteBlack
    );
    wiperSeal.position.set(0, -0.355, zPos);
    forkPivot.add(wiperSeal);

    const lowerSlider = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019, 0.019, 0.32, 16),
      m.chrome
    );
    lowerSlider.position.set(0, -0.44, zPos);
    lowerSlider.castShadow = true;
    forkPivot.add(lowerSlider);

    forkG.add(
      createTubeBetween([0.758, 0.31, zPos], [frontAxle[0], frontAxle[1], zPos], 0.018, darkAlumMat, 10)
    );

    const side = zPos > 0 ? 1 : -1;
    const fCalG = new THREE.Group();
    fCalG.position.set(frontAxle[0] - 0.093, frontAxle[1] + 0.093, side * 0.064);
    fCalG.rotation.z = Math.PI * 0.75;
    forkG.add(fCalG);

    const outCheek = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.062, 0.014), m.matteBlack);
    outCheek.position.set(0.001, 0, side * 0.01);
    outCheek.castShadow = true;
    fCalG.add(outCheek);

    const inCheek = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.062, 0.0045), m.matteBlack);
    inCheek.position.set(0.001, 0, -side * 0.00525);
    inCheek.castShadow = true;
    fCalG.add(inCheek);

    const calBridge = new THREE.Mesh(new THREE.BoxGeometry(0.0065, 0.062, 0.0245), m.matteBlack);
    calBridge.position.set(0.01875, 0, side * 0.00475);
    calBridge.castShadow = true;
    fCalG.add(calBridge);

    const fPistonOutGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.0035, 10);
    fPistonOutGeo.rotateX(Math.PI / 2);
    const fPistonInGeo = new THREE.CylinderGeometry(0.0075, 0.0075, 0.002, 10);
    fPistonInGeo.rotateX(Math.PI / 2);
    [-0.0155, 0.0155].forEach((py) => {
      const pOut = new THREE.Mesh(fPistonOutGeo, machinedAlumMat);
      pOut.position.set(-0.002, py, side * 0.018);
      fCalG.add(pOut);
      const pIn = new THREE.Mesh(fPistonInGeo, machinedAlumMat);
      pIn.position.set(-0.002, py, -side * 0.0064);
      fCalG.add(pIn);
    });

    forkG.add(
      createTubeBetween(
        [0.718, 0.404, side * 0.096],
        [0.708, 0.424, side * 0.075],
        0.0075,
        darkAlumMat,
        8
      )
    );
    forkG.add(
      createTubeBetween(
        [0.752, 0.326, side * 0.096],
        [0.698, 0.382, side * 0.075],
        0.0075,
        darkAlumMat,
        8
      )
    );
  });

  forkG.add(
    createTubeBetween(
      [frontAxle[0], frontAxle[1], -0.108],
      [frontAxle[0], frontAxle[1], 0.108],
      0.012,
      m.steel,
      12
    )
  );

  const upperClamp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.25), darkAlumMat);
  upperClamp.position.set(0, 0.06, 0);
  forkPivot.add(upperClamp);

  const lowerClamp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.25), darkAlumMat);
  lowerClamp.position.set(0, -0.14, 0);
  forkPivot.add(lowerClamp);

  forkPivot.add(
    createHardwareFasteners(
      [
        { pos: [0.028, 0.06, -0.125], dir: [0, 0, -1] },
        { pos: [0.028, 0.06, 0.125], dir: [0, 0, 1] },
        { pos: [0.028, -0.14, -0.125], dir: [0, 0, -1] },
        { pos: [0.028, -0.14, 0.125], dir: [0, 0, 1] },
        { pos: [0, 0.072, 0], dir: [0, 1, 0] },
      ],
      0.005,
      0.0045,
      machinedAlumMat
    )
  );

  const forkSteer = wrapPartSteerPivot(
    ctx,
    forkG,
    [0, 0, 0],
    [0.55, 0.78, 0],
    [-Math.sin(forkRake), Math.cos(forkRake), 0]
  );
  registerLabelAnchor(ctx, {
    id: 'm09_fork_usd',
    partId: 'm09_fork',
    label: 'Gold USD Fork Stanchions',
    detail: 'Anodized gold inverted front tubes with black dust wipers.',
    category: 'Suspension',
    targetObject: forkSteer,
    localOffset: [0.62, 0.64, 0.1],
    leaderDir: [0.6, 0.5, 0.6],
  });
  ctx.registerPart(
    'm09_fork',
    'Inverted Gold USD Front Forks',
    'Suspension',
    'Gold-anodized inverted front forks with dust wipers, chrome sliders, forged triple clamps, and dual radial brake calipers.',
    forkG,
    [0.36, 0.16, 0],
    {
      m09_front_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m09_bars: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m09_lights: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
    }
  );

  // ===========================================================================
  // 8. FRONT 17" SPORT Y-SPOKE WHEEL
  // ===========================================================================
  const fwG = new THREE.Group();
  fwG.position.set(frontAxle[0], frontAxle[1], 0);
  const fwSpin = new THREE.Group();
  fwG.add(fwSpin);

  const fwTireG = new THREE.Group();
  const fwRimG = new THREE.Group();
  const fwHubG = new THREE.Group();
  const fwDiscLeftG = new THREE.Group();
  const fwDiscRightG = new THREE.Group();
  fwSpin.add(fwTireG, fwRimG, fwHubG, fwDiscLeftG, fwDiscRightG);

  const fTire = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.065, 18, 44), m.tireRubber);
  fTire.castShadow = true;
  fTire.receiveShadow = true;
  fwTireG.add(fTire);

  const fRim = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.014, 12, 36), m.matteBlack);
  fRim.castShadow = true;
  fwRimG.add(fRim);

  const fHub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.165, 16), m.matteBlack);
  fHub.rotation.x = Math.PI / 2;
  fwHubG.add(fHub);

  for (let i = 0; i < 5; i++) {
    const baseA = (i / 5) * Math.PI * 2;
    [-0.1, 0.1].forEach((off) => {
      const a = baseA + off;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.012, 0.018), darkAlumMat);
      spoke.position.set(Math.cos(a) * 0.095, Math.sin(a) * 0.095, 0);
      spoke.rotation.z = a;
      spoke.castShadow = true;
      fwRimG.add(spoke);
    });
  }

  const fDiscLeft = createDiscBrake(0.145, m.steel, m.matteBlack);
  fDiscLeft.position.z = -0.064;
  fwDiscLeftG.add(fDiscLeft);

  const fDiscRight = createDiscBrake(0.145, m.steel, m.matteBlack);
  fDiscRight.position.z = 0.064;
  fwDiscRightG.add(fDiscRight);

  registerSubgroupExplode(ctx, fwTireG, [0, 0, -0.22], 'detail');
  registerSubgroupExplode(ctx, fwRimG, [0, 0, -0.07], 'detail');
  registerSubgroupExplode(ctx, fwHubG, [0, 0, 0.04], 'detail');
  registerSubgroupExplode(ctx, fwDiscLeftG, [0, 0, -0.34], 'detail');
  registerSubgroupExplode(ctx, fwDiscRightG, [0, 0, 0.2], 'detail');

  const fwAxisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, -0.42),
    new THREE.Vector3(0, 0, 0.34),
  ]);
  const fwAxisMat = new THREE.LineDashedMaterial({
    color: 0xd99b26,
    dashSize: 0.025,
    gapSize: 0.016,
    transparent: true,
    opacity: 0,
  });
  const fwAxisLine = new THREE.Line(fwAxisGeo, fwAxisMat);
  fwAxisLine.computeLineDistances();
  fwAxisLine.visible = false;
  fwAxisLine.userData.isNonSolidHelper = true;
  fwSpin.add(fwAxisLine);
  ctx.addExplodeCallback?.((r) => {
    const f = smoothstep01(0.38, 1.0, r);
    fwAxisLine.visible = f > 0.02;
    fwAxisMat.opacity = f * 0.65;
  });

  ctx.addFrontWheelSpin ? ctx.addFrontWheelSpin(fwSpin, 0.34 / 0.31) : ctx.setFrontWheelSpin(fwSpin);

  wrapPartSteerPivot(
    ctx,
    fwG,
    frontAxle,
    [0.55, 0.78, 0],
    [-Math.sin(forkRake), Math.cos(forkRake), 0]
  );
  ctx.registerPart(
    'm09_front_wheel',
    'Front 17" Sport Y-Spoke Wheel',
    'Wheels',
    'Split-5 cast alloy sport front wheel with 120/70 tire and dual ventilated 290mm floating steel brake rotors.',
    fwG,
    [0.56, 0.0, 0]
  );

  // ===========================================================================
  // 9. STREETFIGHTER HANDLEBARS, RISERS, LEVERS, DASH & STEALTH MIRRORS
  // ===========================================================================
  const barG = new THREE.Group();
  const barPivot = new THREE.Group();
  barPivot.position.set(0.55, 0.78, 0);
  barPivot.rotation.z = forkRake;
  barG.add(barPivot);

  [-0.04, 0.04].forEach((zPos) => {
    barPivot.add(createTubeBetween([0, 0.06, zPos], [-0.085, 0.165, zPos], 0.012, darkAlumMat, 10));
  });

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.72, 12), m.matteBlack);
  bar.rotation.x = Math.PI / 2;
  bar.position.set(-0.085, 0.165, 0);
  bar.castShadow = true;
  barPivot.add(bar);

  const dashBox = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.068, 0.11), darkAlumMat);
  dashBox.position.set(-0.04, 0.185, 0);
  dashBox.rotation.z = -0.35;
  barPivot.add(dashBox);
  const dashFace = new THREE.Mesh(new THREE.PlaneGeometry(0.094, 0.052), m.lcdScreen);
  dashFace.position.set(-0.062, 0.193, 0);
  dashFace.rotation.y = -Math.PI / 2;
  dashFace.rotation.x = 0.35;
  barPivot.add(dashFace);

  const mirrorShellShape = new THREE.Shape();
  mirrorShellShape.moveTo(-0.055, -0.018);
  mirrorShellShape.lineTo(0.045, -0.024);
  mirrorShellShape.lineTo(0.055, 0.018);
  mirrorShellShape.lineTo(-0.04, 0.024);
  mirrorShellShape.closePath();
  const mirrorShellGeo = new THREE.ExtrudeGeometry(mirrorShellShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  mirrorShellGeo.translate(0, 0, -0.006);
  mirrorShellGeo.rotateY(Math.PI / 2);

  [-0.32, 0.32].forEach((zPos) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.13, 12), m.knurledGrip);
    grip.rotation.x = Math.PI / 2;
    grip.position.set(-0.085, 0.165, zPos);
    barPivot.add(grip);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.01, 0.092), machinedAlumMat);
    lever.position.set(-0.047, 0.157, zPos * 0.76);
    lever.rotation.y = zPos > 0 ? 0.25 : -0.25;
    barPivot.add(lever);

    const clampZ = zPos * 0.72;
    const tipZ = zPos * 0.92;
    barPivot.add(
      createTubeBetween([-0.08, 0.165, clampZ], [-0.075, 0.275, tipZ], 0.0055, m.matteBlack, 8)
    );

    const mirrorShell = new THREE.Mesh(mirrorShellGeo, m.matteBlack);
    mirrorShell.position.set(-0.075, 0.28, tipZ);
    mirrorShell.rotation.y = zPos > 0 ? -0.32 : 0.32;
    barPivot.add(mirrorShell);

    const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.036), m.chrome);
    mirrorGlass.position.set(-0.083, 0.28, tipZ);
    mirrorGlass.rotation.y = -Math.PI / 2 + (zPos > 0 ? -0.32 : 0.32);
    barPivot.add(mirrorGlass);
  });

  wrapPartSteerPivot(
    ctx,
    barG,
    [0, 0, 0],
    [0.55, 0.78, 0],
    [-Math.sin(forkRake), Math.cos(forkRake), 0]
  );
  ctx.registerPart(
    'm09_bars',
    'Streetfighter Bars, Dash & Utility Mirrors',
    'Cockpit',
    'Wide streetfighter bars on twin billet risers with digital TFT dash, CNC brake levers, grips, and tapered low-profile mirrors.',
    barG,
    [0.16, 0.4, 0]
  );

  // ===========================================================================
  // 10. FACETED LED HEADLIGHT COWL & FLUSH RING TAILLIGHT
  // ===========================================================================
  const lightG = new THREE.Group();
  const hlExpG = new THREE.Group();
  const hlSteerG = new THREE.Group();
  hlExpG.add(hlSteerG);
  lightG.add(hlExpG);
  registerSteerableSubgroup(
    ctx,
    hlSteerG,
    [0.55, 0.78, 0],
    [-Math.sin(forkRake), Math.cos(forkRake), 0]
  );
  registerSubgroupExplode(ctx, hlExpG, [0.4, 0.22, 0], 'macro');

  const hlMount = new THREE.Group();
  hlMount.position.set(0.55, 0.78, 0);
  hlMount.rotation.z = forkRake;
  hlSteerG.add(hlMount);

  [-0.075, 0.075].forEach((zPos) => {
    hlMount.add(createTubeBetween([0, -0.05, zPos], [0.06, -0.05, zPos * 0.8], 0.009, darkAlumMat, 8));
  });

  const cowlProfile = new THREE.Shape();
  cowlProfile.moveTo(-0.04, -0.065);
  cowlProfile.lineTo(0.055, -0.055);
  cowlProfile.lineTo(0.075, 0.015);
  cowlProfile.lineTo(0.035, 0.07);
  cowlProfile.lineTo(-0.04, 0.055);
  cowlProfile.closePath();
  const cowlGeo = new THREE.ExtrudeGeometry(cowlProfile, {
    depth: 0.145,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  cowlGeo.translate(0, 0, -0.0725);
  scaleGeometryUvs(cowlGeo, 5.5, 5.5);
  const headlightHousing = new THREE.Mesh(cowlGeo, m.carbonTwill);
  headlightHousing.position.set(0.075, -0.05, 0);
  headlightHousing.rotation.z = -forkRake;
  headlightHousing.castShadow = true;
  hlMount.add(headlightHousing);

  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.068, 0.116), m.ledDiffuser);
  ledStrip.position.set(0.14, -0.042, 0);
  ledStrip.rotation.z = -forkRake - 0.18;
  hlMount.add(ledStrip);
  ctx.addHeadlightLens(ledStrip);

  [-0.034, 0.034].forEach((pz) => {
    const optic = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.018, 0.018, 14),
      machinedAlumMat
    );
    optic.rotation.z = Math.PI / 2 - forkRake - 0.18;
    optic.position.set(0.144, -0.042, pz);
    hlMount.add(optic);
  });

  const cowlVisor = new THREE.Mesh(
    new THREE.BoxGeometry(0.008, 0.088, 0.138),
    m.smokedPolycarbonate
  );
  cowlVisor.position.set(0.15, -0.04, 0);
  cowlVisor.rotation.z = -forkRake - 0.18;
  hlMount.add(cowlVisor);

  const tlExpG = new THREE.Group();
  lightG.add(tlExpG);
  registerSubgroupExplode(ctx, tlExpG, [-0.4, 0.2, 0], 'macro');

  const tailBezel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.044, 0.018, 22),
    m.matteBlack
  );
  tailBezel.rotation.z = Math.PI / 2;
  tailBezel.position.set(-0.774, 0.865, 0);
  tlExpG.add(tailBezel);

  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.35,
    roughness: 0.15,
  });
  const tailLight = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0085, 12, 24), tailLightMat);
  tailLight.position.set(-0.784, 0.865, 0);
  tailLight.rotation.y = Math.PI / 2;
  tlExpG.add(tailLight);
  ctx.addTaillightLens(tailLight);

  attachHeadlightBeam(ctx, hlSteerG, 0.705, 0.79, 0);

  ctx.registerPart(
    'm09_lights',
    'Faceted LED Headlight & Ring Taillight',
    'Lighting',
    'Sculpted streetfighter LED projector mask with daytime running bar and flush 360° circular ring taillight on a recessed tail bezel.',
    lightG,
    [0, 0, 0]
  );

  // ===========================================================================
  // 11. RADIAL TIRE-HUGGER MUDGUARD, LICENSE PLATE & GROUNDED SIDE KICKSTAND
  // ===========================================================================
  const accG = new THREE.Group();
  const huggerExpG = new THREE.Group();
  accG.add(huggerExpG);
  registerSubgroupExplode(ctx, huggerExpG, [-0.36, 0.2, 0], 'macro');

  huggerExpG.add(
    createFenderArc(
      rearCenter[0],
      rearCenter[1],
      0.372,
      0.215,
      Math.PI * 0.65,
      Math.PI * 1.05,
      hm.glossBodyMat,
      0.01
    )
  );

  [-1, 1].forEach((side) => {
    huggerExpG.add(
      createCurvedTube(
        [
          [-0.56, 0.34, side * 0.144],
          [-0.84, 0.34, side * 0.148],
          [-1.08, 0.36, side * 0.148],
          [-1.125, 0.4, side * 0.13],
          [-1.145, 0.46, 0.0],
        ],
        0.01,
        darkAlumMat,
        24,
        8
      )
    );
    huggerExpG.add(
      createTubeBetween(
        [-1.125, 0.4, side * 0.13],
        [-1.11, 0.392, side * 0.102],
        0.008,
        darkAlumMat,
        8
      )
    );
  });

  huggerExpG.add(createTubeBetween([-1.102, 0.458, 0], [-1.145, 0.465, 0], 0.01, darkAlumMat, 8));

  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.14, 0.17), hm.glossBodyMat);
  plate.position.set(-1.148, 0.48, 0);
  plate.rotation.z = 0.42;
  plate.castShadow = true;
  huggerExpG.add(plate);

  const reflectorMount = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.052, 0.088), m.matteBlack);
  reflectorMount.position.set(-1.122, 0.412, 0);
  reflectorMount.rotation.z = 0.42;
  huggerExpG.add(reflectorMount);

  const reflector = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.032, 0.08), m.redReflector);
  reflector.position.set(-1.131, 0.408, 0);
  reflector.rotation.z = 0.42;
  huggerExpG.add(reflector);

  const standExpG = new THREE.Group();
  accG.add(standExpG);
  registerSubgroupExplode(ctx, standExpG, [-0.08, -0.06, -0.24], 'macro');
  standExpG.add(createTubeBetween([-0.22, 0.225, -0.13], [-0.34, 0.012, -0.22], 0.012, m.matteBlack, 10));
  const standFoot = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.01, 0.036), m.matteBlack);
  standFoot.position.set(-0.34, 0.005, -0.22);
  standExpG.add(standFoot);

  ctx.registerPart(
    'm09_fenders',
    'Tire Hugger, Plate Mount & Kickstand',
    'Accessories',
    'Swingarm-mounted tire-hugging rear mudguard, twin-arm license plate bracket with reflector, and grounded forged steel kickstand.',
    accG,
    [0, 0, 0]
  );
}
