import * as THREE from 'three';
import {
  attachHeadlightBeam,
  buildExtendedTwoSeater,
  createCableHarness,
  createChamferedEnclosure,
  createCurvedTube,
  createDiscBrake,
  createFenderArc,
  createHardwareFasteners,
  createLoftedHull,
  createTubeBetween,
  registerCompartmentSubgroup,
  registerLabelAnchor,
  registerSubgroupExplode,
  smoothstep01,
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

  // Seats an internal routing grommet mathematically flush on a cylindrical frame tube segment
  const addTubeGrommet = (
    parent: THREE.Object3D,
    p0: Vec3Tuple,
    p1: Vec3Tuple,
    t: number,
    tubeRadius: number,
    outwardHint: Vec3Tuple,
    label: string
  ): void => {
    const a = new THREE.Vector3(p0[0], p0[1], p0[2]);
    const b = new THREE.Vector3(p1[0], p1[1], p1[2]);
    const dir = new THREE.Vector3().subVectors(b, a).normalize();
    const center = new THREE.Vector3().lerpVectors(a, b, t);
    const hint = new THREE.Vector3(outwardHint[0], outwardHint[1], outwardHint[2]);
    const normal = hint.addScaledVector(dir, -hint.dot(dir)).normalize();
    const pos = center.addScaledVector(normal, tubeRadius);
    parent.add(
      createInternalRoutingGrommet({
        pos: [pos.x, pos.y, pos.z],
        normal: [normal.x, normal.y, normal.z],
        tangent: [dir.x, dir.y, dir.z],
        boreCount: 2,
        withSleeve: true,
        label,
      })
    );
  };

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

  // Under-belly cooling skid ribs + F1-inspired Venturi rear aero diffuser vanes under hollow cargo core
  for (let i = -3; i <= 3; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.02, 0.26), m.matteBlack);
    rib.position.set(0.02 + i * 0.09, 0.194, 0);
    rib.rotation.y = 0.32;
    frameG.add(rib);
  }
  const diffuserShape = new THREE.Shape();
  diffuserShape.moveTo(0, 0);
  diffuserShape.lineTo(0.21, 0);
  diffuserShape.lineTo(0.21, -0.016);
  diffuserShape.quadraticCurveTo(0.08, -0.024, 0, -0.036);
  diffuserShape.closePath();
  const diffuserVaneGeo = new THREE.ExtrudeGeometry(diffuserShape, {
    depth: 0.0055,
    bevelEnabled: false,
  });
  diffuserVaneGeo.translate(0, 0, -0.00275);
  [-0.105, -0.052, 0, 0.052, 0.105].forEach((vz) => {
    const vane = new THREE.Mesh(diffuserVaneGeo, m.carbonTwill);
    vane.position.set(-0.335, 0.196, vz);
    vane.castShadow = true;
    frameG.add(vane);
  });

  // Forward steering headtube & precision upper/lower 2RS cartridge headset bearings w/ PTFE grease
  frameG.add(createTubeBetween([0.515, 0.855, 0], [0.605, 0.655, 0], 0.032, darkAlumMat, 18));
  {
    const htAxis = new THREE.Vector3(-0.09, 0.2, 0).normalize();
    const htQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), htAxis);
    const upperBrg = createPrecisionBallBearing({
      outerR: 0.0345,
      innerR: 0.019,
      width: 0.009,
      sealColor: 0x1d4ed8,
      showGrease: true,
      greaseColor: 0x2b74b8,
      name: 'm09_headset_upper_bearing',
    });
    upperBrg.position.set(0.515, 0.855, 0).addScaledVector(htAxis, 0.0055);
    upperBrg.quaternion.copy(htQuat);
    frameG.add(upperBrg);

    const lowerBrg = createPrecisionBallBearing({
      outerR: 0.035,
      innerR: 0.019,
      width: 0.009,
      sealColor: 0xd95f18,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: 'm09_headset_lower_bearing',
    });
    // Placed 26mm above headBot to clear lower triple clamp cleanly (0 Z-fighting)
    lowerBrg.position.set(0.605, 0.655, 0).addScaledVector(htAxis, 0.026);
    lowerBrg.quaternion.copy(htQuat);
    frameG.add(lowerBrg);

    // CNC-machined headtube internal bearing bore sleeves & Viton headset dust-seal O-rings
    const htTop = new THREE.Vector3(0.515, 0.855, 0);
    const htBot = new THREE.Vector3(0.605, 0.655, 0);
    const htUpperSleevePos = htTop.clone().addScaledVector(htAxis, -0.01);
    frameG.add(
      createTubeInternalSleeveCollar({
        pos: [htUpperSleevePos.x, htUpperSleevePos.y, htUpperSleevePos.z],
        axis: [htAxis.x, htAxis.y, htAxis.z],
        outerR: 0.0332,
        innerR: 0.02,
        length: 0.018,
        withOring: false,
        name: 'm09_headtube_upper_sleeve',
      })
    );
    const htLowerSleevePos = htBot.clone().addScaledVector(htAxis, 0.041);
    frameG.add(
      createTubeInternalSleeveCollar({
        pos: [htLowerSleevePos.x, htLowerSleevePos.y, htLowerSleevePos.z],
        axis: [htAxis.x, htAxis.y, htAxis.z],
        outerR: 0.0332,
        innerR: 0.02,
        length: 0.018,
        withOring: false,
        name: 'm09_headtube_lower_sleeve',
      })
    );
    const htUpperOringPos = htTop.clone().addScaledVector(htAxis, 0.0108);
    frameG.add(
      createOringSealRing({
        radius: 0.0342,
        tubeR: 0.0014,
        pos: [htUpperOringPos.x, htUpperOringPos.y, htUpperOringPos.z],
        axis: [htAxis.x, htAxis.y, htAxis.z],
        name: 'm09_headset_upper_oring',
      })
    );
    const htLowerOringPos = htBot.clone().addScaledVector(htAxis, 0.0205);
    frameG.add(
      createOringSealRing({
        radius: 0.0345,
        tubeR: 0.0014,
        pos: [htLowerOringPos.x, htLowerOringPos.y, htLowerOringPos.z],
        axis: [htAxis.x, htAxis.y, htAxis.z],
        name: 'm09_headset_lower_oring',
      })
    );
  }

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

    // Cast billet swingarm pivot boss plate + sealed 2RS bearing & marine PTFE grease collar
    const pivotBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.024, 16), machinedAlumMat);
    pivotBoss.rotation.x = Math.PI / 2;
    pivotBoss.position.set(-0.26, 0.34, z);
    frameG.add(pivotBoss);
    const pvBrg = createPrecisionBallBearing({
      outerR: 0.033,
      innerR: 0.022,
      width: 0.01,
      sealColor: 0xd95f18,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: `m09_swingarm_bearing_${side > 0 ? 'r' : 'l'}`,
    });
    pvBrg.position.set(-0.26, 0.34, z + side * 0.018);
    frameG.add(pvBrg);
    const pvGrease = createGreaseFilmCollar({
      radius: 0.024,
      width: 0.02,
      color: 0x2b74b8,
      name: `m09_swingarm_grease_${side > 0 ? 'r' : 'l'}`,
    });
    pvGrease.position.set(-0.26, 0.34, z - side * 0.022);
    frameG.add(pvGrease);

    // CNC swingarm pivot bore sleeve collar & Viton moisture seal (M8 pivot bolt provided by hublessModules)
    frameG.add(
      createTubeInternalSleeveCollar({
        pos: [-0.26, 0.34, z],
        axis: [0, 0, side],
        outerR: 0.0368,
        innerR: 0.0245,
        length: 0.02,
        withOring: false,
        name: `m09_swingarm_sleeve_${side > 0 ? 'r' : 'l'}`,
      })
    );
    frameG.add(
      createOringSealRing({
        radius: 0.0342,
        tubeR: 0.0014,
        pos: [-0.26, 0.34, z + side * 0.0125],
        axis: [0, 0, side],
        name: `m09_swingarm_pivot_oring_${side > 0 ? 'r' : 'l'}`,
      })
    );

    // Front dual-disc brake hose entry/exit routing grommets on upper spar & forward downtube
    addTubeGrommet(
      frameG,
      [0.535, 0.81, side * 0.03],
      [0.3, 0.8, side * 0.132],
      0.3,
      0.021,
      [0.42, 0, side * 0.91],
      `m09_front_brake_entry_grommet_${side > 0 ? 'r' : 'l'}`
    );
    addTubeGrommet(
      frameG,
      [0.58, 0.69, side * 0.03],
      [0.43, 0.56, side * 0.132],
      0.32,
      0.021,
      [0.6, -0.1, side * 0.8],
      `m09_front_brake_exit_grommet_${side > 0 ? 'r' : 'l'}`
    );

    // Cantilevered open-lattice rear tail subframe spars
    frameG.add(createTubeBetween([-0.18, 0.74, z * 0.78], [-0.74, 0.88, side * 0.072], 0.016, darkAlumMat, 10));
    frameG.add(createTubeBetween([-0.23, 0.6, z * 0.85], [-0.75, 0.84, side * 0.068], 0.014, darkAlumMat, 10));
    frameG.add(createTubeBetween([-0.46, 0.8, side * 0.088], [-0.46, 0.7, side * 0.088], 0.011, m.frameBlack, 8));

    // Rider billet aluminum footpeg rearset brackets & knurled pegs
    const rearset = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.052, 0.016), machinedAlumMat);
    rearset.position.set(-0.21, 0.285, side * 0.145);
    frameG.add(rearset);
    frameG.add(
      createStandardFastenerBolt({
        size: 'M8',
        pos: [-0.21, 0.285, side * 0.153],
        axis: [0, 0, side],
        lengthMm: 22,
        withWasher: true,
        withNylocNut: true,
        name: `m09_rearset_mount_m8_${side > 0 ? 'r' : 'l'}`,
      })
    );

    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.078, 12), m.knurledGrip);
    peg.rotation.x = Math.PI / 2;
    peg.position.set(-0.21, 0.275, side * 0.205);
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

  // Continuous clamped rear hydraulic brake line along left perimeter rail -> swingarm -> rear hubless caliper banjo
  frameG.add(
    createCableHarness(
      [
        [0.45, 0.76, -0.085],
        [0.2, 0.62, -0.128],
        [-0.18, 0.42, -0.132],
        [-0.26, 0.34, -0.13],
        [( -0.26 + rearCenter[0]) * 0.5, 0.345, -0.126],
        [rearCenter[0] - 0.209, rearCenter[1] + 0.055, -0.082],
      ],
      0.0034,
      m.matteBlack,
      [
        [0.2, 0.62, -0.128],
        [-0.18, 0.42, -0.132],
        [(-0.26 + rearCenter[0]) * 0.5, 0.345, -0.126],
      ],
      machinedAlumMat
    )
  );

  // Right trellis rail HV motor phase-wire entry & exit internal routing grommets (dual-bore + PTFE sleeve)
  addTubeGrommet(
    frameG,
    [0.38, 0.385, 0.132],
    [-0.27, 0.385, 0.132],
    0.22,
    0.015,
    [0, 0, 1],
    'm09_hv_phase_entry_grommet'
  );
  addTubeGrommet(
    frameG,
    [0.38, 0.385, 0.132],
    [-0.27, 0.385, 0.132],
    0.88,
    0.015,
    [0, 0, 1],
    'm09_hv_phase_exit_grommet'
  );

  // Upper rear shock clevis tower anchored cleanly under tail subframe (M8 thru-bolt provided by hublessModules)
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
  // Shifted +20mm forward (rear x = -0.20) for 26mm clearance ahead of swingarm pivot shaft (-0.236)
  const batG = buildHublessFloorBatteryMesh(m, hm, {
    centerX: 0.07,
    bottomY: 0.224,
    lengthX: 0.54,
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
    bevelSegments: 1,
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
    bevelSegments: 1,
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
    // Recessed strictly inside perimeter trellis inner face (0.111) so gullwing doors never clash with frame rails
    const doorPivot = new THREE.Group();
    doorPivot.position.set(0.05, 0.71, side * 0.098);
    cargoG.add(doorPivot);

    const doorFrame = new THREE.Mesh(doorFrameGeo, m.carbonTwill);
    doorFrame.scale.set(1, 1, 0.65);
    doorFrame.position.set(-0.05, -0.71, side > 0 ? -0.002 : -0.01);
    doorFrame.castShadow = true;
    doorPivot.add(doorFrame);

    const glassPane = new THREE.Mesh(windowGlassGeo, hm.smokedCargoGlassMat);
    glassPane.position.set(-0.05, -0.71, side > 0 ? 0.004 : -0.004);
    doorPivot.add(glassPane);

    // Orange billet latch pull-tab on lower door edge
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.014, 0.008), m.orangeAccent);
    latch.position.set(0.0, -0.27, side * 0.01);
    doorPivot.add(latch);

    // ISO 4762 M5 stainless hinge cap screws + washers securing gullwing door frames
    const doorOuterZ = side > 0 ? 0.013 : -0.0133;
    [-0.12, 0.12].forEach((hx, hi) => {
      doorPivot.add(
        createStandardFastenerBolt({
          size: 'M5',
          pos: [hx, -0.014, doorOuterZ],
          axis: [0, 0, side],
          lengthMm: 14,
          withWasher: true,
          name: `m09_cargo_door_${side > 0 ? 'r' : 'l'}_m5_${hi}`,
        })
      );
    });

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
  [-0.075, 0.075].forEach((lz, li) => {
    topLidPivot.add(
      createStandardFastenerBolt({
        size: 'M5',
        pos: [
          -0.16 + 0.13 * Math.cos(0.07),
          0.004 + 0.13 * Math.sin(0.07) + 0.008 * Math.cos(0.07),
          lz,
        ],
        axis: [-Math.sin(0.07), Math.cos(0.07), 0],
        lengthMm: 14,
        withWasher: true,
        name: `m09_cargo_lid_m5_${li}`,
      })
    );
  });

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

  // Sculpted upper spine aero tank-cowl fairing seated flush atop perimeter trellis rail slope (0.80 -> 0.74)
  const cowlShape = new THREE.Shape();
  cowlShape.moveTo(-0.22, -0.018);
  cowlShape.lineTo(0.24, -0.008);
  cowlShape.quadraticCurveTo(0.25, 0.068, 0.13, 0.106);
  cowlShape.lineTo(-0.08, 0.102);
  cowlShape.quadraticCurveTo(-0.2, 0.082, -0.22, -0.018);
  cowlShape.closePath();

  const spineCowlGeo = new THREE.ExtrudeGeometry(cowlShape, {
    depth: 0.256,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 14,
  });
  spineCowlGeo.translate(0, 0, -0.128);
  const cowlMesh = new THREE.Mesh(spineCowlGeo, hm.glossBodyMat);
  cowlMesh.position.set(0.11, 0.778, 0);
  cowlMesh.rotation.z = 0.124; // exact slope match to trellis top rail [0.30,0.80] -> [-0.18,0.74]
  cowlMesh.castShadow = true;
  shellsG.add(cowlMesh);

  // Sculpted wrap-around forward aero intake shrouds seated flush onto downtube + gusset mounts
  const fairingBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [-1, 1].forEach((side) => {
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(0.2, 0.785);
    cheekShape.quadraticCurveTo(0.41, 0.755, 0.465, 0.675);
    cheekShape.quadraticCurveTo(0.45, 0.51, 0.34, 0.26);
    cheekShape.lineTo(0.29, 0.28);
    cheekShape.quadraticCurveTo(0.37, 0.53, 0.34, 0.685);
    cheekShape.quadraticCurveTo(0.28, 0.75, 0.19, 0.76);
    cheekShape.closePath();
    const cheekGeo = new THREE.ExtrudeGeometry(cheekShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 12,
    });
    const cheek = new THREE.Mesh(cheekGeo, hm.glossBodyMat);
    cheek.position.z = side > 0 ? 0.138 : -0.156;
    cheek.castShadow = true;
    shellsG.add(cheek);

    // CNC mounting tabs bridging cheek flush to perimeter trellis spar
    shellsG.add(createTubeBetween([0.36, 0.69, side * 0.132], [0.36, 0.69, side * 0.146], 0.007, machinedAlumMat, 8));
    shellsG.add(createTubeBetween([0.34, 0.38, side * 0.132], [0.34, 0.38, side * 0.146], 0.007, machinedAlumMat, 8));

    // Orange aero edge accent vane hugging intake contour
    shellsG.add(
      createCurvedTube(
        [
          [0.448, 0.665, side * 0.162],
          [0.422, 0.52, side * 0.162],
          [0.336, 0.295, side * 0.158],
        ],
        0.0055,
        m.orangeAccent,
        18,
        8
      )
    );

    fairingBolts.push(
      { pos: [0.42, 0.65, side * 0.166], dir: [0, 0, side] },
      { pos: [0.355, 0.365, side * 0.162], dir: [0, 0, side] }
    );
  });
  shellsG.add(createHardwareFasteners(fairingBolts, 0.0045, 0.0038, machinedAlumMat));

  // Sculpted tapered tail seat cowl with rounded top shoulder wrapping over lattice subframe
  const tailCowlShape = new THREE.Shape();
  tailCowlShape.moveTo(-0.18, 0.728);
  tailCowlShape.quadraticCurveTo(-0.48, 0.822, -0.74, 0.888);
  tailCowlShape.lineTo(-0.752, 0.848);
  tailCowlShape.quadraticCurveTo(-0.48, 0.715, -0.22, 0.668);
  tailCowlShape.closePath();
  const tailCowlGeo = new THREE.ExtrudeGeometry(tailCowlShape, {
    depth: 0.176,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 12,
  });
  tailCowlGeo.translate(0, 0, -0.088);
  const tailCowl = new THREE.Mesh(tailCowlGeo, hm.glossBodyMat);
  tailCowl.castShadow = true;
  shellsG.add(tailCowl);

  // Carbon center spine strip + Flush Hinged CCS Fast-Charge Hatch (85°) matched to 0.124 rad cowl slope
  const spineStrip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.012, 0.056), m.carbonTwill);
  spineStrip.position.set(0.11, 0.888, 0);
  spineStrip.rotation.z = 0.124;
  shellsG.add(spineStrip);

  const chargeHatchPivot = new THREE.Group();
  chargeHatchPivot.position.set(0.22, 0.902, 0);
  shellsG.add(chargeHatchPivot);

  const chargeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.014, 18), darkAlumMat);
  chargeCap.position.set(-0.034, 0.001, 0);
  chargeCap.rotation.z = 0.124;
  chargeHatchPivot.add(chargeCap);

  const chargeAccent = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.0038, 8, 18),
    m.orangeAccent
  );
  chargeAccent.rotation.x = Math.PI / 2;
  chargeAccent.rotation.y = -0.124;
  chargeAccent.position.set(-0.033, 0.007, 0);
  chargeHatchPivot.add(chargeAccent);
  chargeHatchPivot.add(
    createOringSealRing({
      radius: 0.0315,
      tubeR: 0.0014,
      pos: [-0.034, -0.0062, 0],
      axis: [-Math.sin(0.124), Math.cos(0.124), 0],
      name: 'm09_ccs_hatch_oring',
    })
  );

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
      oy: 0.786,
      riderLen: 0.22,
      passLen: 0.44,
      stepY: 0.105,
      backHeight: 0.26,
      backLean: -0.17,
      frontLift: 0.015,
      pipingMat: m.orangeAccent,
      cowlMat: hm.glossBodyMat,
      supportMounts: [
        [
          [-0.56, 0.8, -0.085],
          [-0.76, 0.882, -0.085],
        ],
        [
          [-0.56, 0.8, 0.085],
          [-0.76, 0.882, 0.085],
        ],
        [
          [-0.52, 0.7, -0.09],
          [-0.74, 0.882, -0.085],
        ],
        [
          [-0.52, 0.7, 0.09],
          [-0.74, 0.882, -0.085],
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
        { x: -0.47, points: sportLoop(0.892, 0.036, 0.076) },
        { x: -0.37, points: sportLoop(0.86, 0.028, 0.094) },
        { x: -0.25, points: sportLoop(0.812, 0.024, 0.098) },
        { x: -0.14, points: sportLoop(0.778, 0.022, 0.072) },
        { x: -0.05, points: sportLoop(0.76, 0.018, 0.052) },
      ],
      true,
      m.seatLeather
    );
    seatG.add(seatMesh);
    // Distinct orange trim bolster separating seat pad cleanly from tail cowl
    seatG.add(
      createCurvedTube(
        [
          [-0.47, 0.868, -0.076],
          [-0.47, 0.868, 0.076],
        ],
        0.0045,
        m.orangeAccent,
        8,
        8
      )
    );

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
  // 7. INVERTED GOLD FRONT FORKS (EXACT 0.472 rad RAKE -> AXLE CENTER) & RADIAL CALIPERS
  // ===========================================================================
  const forkG = new THREE.Group();
  const forkRake = Math.atan2(frontAxle[0] - 0.55, 0.78 - frontAxle[1]); // 0.4722 rad -> dead-center on [0.79, 0.31]
  const forkSpan = Math.hypot(frontAxle[0] - 0.55, 0.78 - frontAxle[1]); // 0.5277 m
  const forkPivot = new THREE.Group();
  forkPivot.position.set(0.55, 0.78, 0);
  forkPivot.rotation.z = forkRake;
  forkG.add(forkPivot);

  forkPivot.add(createTubeBetween([0, 0.07, 0], [0, -0.15, 0], 0.018, m.steel, 12));

  [-0.1, 0.1].forEach((zPos) => {
    const upperTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.024, 0.36, 16),
      hm.anodizedGold
    );
    upperTube.position.set(0, -0.11, zPos);
    upperTube.castShadow = true;
    forkPivot.add(upperTube);

    const wiperSeal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0255, 0.0245, 0.022, 16),
      m.matteBlack
    );
    wiperSeal.position.set(0, -0.295, zPos);
    forkPivot.add(wiperSeal);
    forkPivot.add(
      createOringSealRing({
        radius: 0.0215,
        tubeR: 0.0015,
        pos: [0, -0.307, zPos],
        axis: [0, 1, 0],
        name: `m09_fork_wiper_oring_${zPos > 0 ? 'r' : 'l'}`,
      })
    );

    // Chrome slider terminates strictly at axle center (-forkSpan) inside forged CNC radial axle foot
    const lowerSlider = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019, 0.019, 0.235, 16),
      m.chrome
    );
    lowerSlider.position.set(0, -forkSpan + 0.1175, zPos);
    lowerSlider.castShadow = true;
    forkPivot.add(lowerSlider);

    const axleFoot = createChamferedEnclosure(0.056, 0.052, 0.036, 0.008, darkAlumMat, {
      bevel: 0.004,
    });
    axleFoot.position.set(0, -forkSpan, zPos);
    forkPivot.add(axleFoot);

    const side = zPos > 0 ? 1 : -1;
    // Routed front hydraulic brake hose hugging slider foot up to triple clamp & radial caliper top
    forkG.add(
      createCableHarness(
        [
          [0.57, 0.8, side * 0.085],
          [0.64, 0.61, side * 0.112],
          [0.71, 0.45, side * 0.105],
          [frontAxle[0] - 0.093, frontAxle[1] + 0.125, side * 0.072],
        ],
        0.0036,
        m.matteBlack,
        [[0.64, 0.61, side * 0.112]],
        machinedAlumMat
      )
    );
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
    // ISO 4762 M5 radial caliper housing bolts + washers
    [-0.022, 0.022].forEach((by, bi) => {
      fCalG.add(
        createStandardFastenerBolt({
          size: 'M5',
          pos: [0.014, by, side * 0.017],
          axis: [0, 0, side],
          lengthMm: 22,
          withWasher: true,
          name: `m09_front_caliper_${side > 0 ? 'r' : 'l'}_m5_${bi}`,
        })
      );
    });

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
    // Stationary sintered copper-bronze brake pad pair straddling each front 290mm floating rotor
    const fPads = createFrictionBrakePadPair({
      radius: 0.145,
      thickness: 0.004,
      padWidth: 0.034,
      angleRad: Math.PI * 0.75,
      sideZ: 0,
      name: `m09_front_brake_pads_${side > 0 ? 'r' : 'l'}`,
    });
    fPads.position.set(frontAxle[0], frontAxle[1], side * 0.064);
    forkG.add(fPads);
    // Front axle PTFE grease film collar between hub seal and fork foot
    const fAxleGrease = createGreaseFilmCollar({
      radius: 0.012,
      width: 0.016,
      color: 0x2b74b8,
      name: `m09_front_axle_grease_${side > 0 ? 'r' : 'l'}`,
    });
    fAxleGrease.position.set(frontAxle[0], frontAxle[1], side * 0.08);
    forkG.add(fAxleGrease);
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

  (
    [
      { pos: [0.028, 0.06, -0.125], axis: [0, 0, -1], lengthMm: 22, name: 'm09_upper_clamp_m6_l' },
      { pos: [0.028, 0.06, 0.125], axis: [0, 0, 1], lengthMm: 22, name: 'm09_upper_clamp_m6_r' },
      { pos: [0.028, -0.14, -0.125], axis: [0, 0, -1], lengthMm: 22, name: 'm09_lower_clamp_m6_l' },
      { pos: [0.028, -0.14, 0.125], axis: [0, 0, 1], lengthMm: 22, name: 'm09_lower_clamp_m6_r' },
      { pos: [0, 0.0725, 0], axis: [0, 1, 0], lengthMm: 24, name: 'm09_stem_cap_m6' },
    ] as Array<{ pos: Vec3Tuple; axis: Vec3Tuple; lengthMm: number; name: string }>
  ).forEach((spec) => {
    forkPivot.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: spec.pos,
        axis: spec.axis,
        lengthMm: spec.lengthMm,
        withWasher: true,
        name: spec.name,
      })
    );
  });

  // Short sculpted carbon front fender hugging 17" front sport tire
  forkG.add(
    createFenderArc(
      frontAxle[0],
      frontAxle[1],
      0.324,
      0.132,
      Math.PI * 0.28,
      Math.PI * 0.72,
      m.carbonTwill,
      0.008
    )
  );
  [-0.098, 0.098].forEach((zPos) => {
    forkG.add(
      createTubeBetween([frontAxle[0] - 0.04, frontAxle[1] + 0.14, zPos], [frontAxle[0] - 0.08, frontAxle[1] + 0.3, zPos * 0.62], 0.006, darkAlumMat, 8)
    );
  });

  const forkSteer = new THREE.Group();
  for (const c of [...forkG.children]) forkSteer.add(c);
  forkG.add(forkSteer);
  const fAxisLen = Math.hypot(-Math.sin(forkRake), Math.cos(forkRake));
  ctx.addSteeringTarget?.({
    group: forkSteer,
    pivotLocal: [0.55, 0.78, 0],
    axisLocal: [-Math.sin(forkRake) / fAxisLen, Math.cos(forkRake) / fAxisLen, 0],
    gain: 1,
    role: 'fork',
  });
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

  // Profiled LatheGeometry 120/70-17 sport tire (outerR = 0.310) with staggered chevron tread grooves
  const fTirePts = [
    new THREE.Vector2(0.194, -0.056),
    new THREE.Vector2(0.228, -0.068),
    new THREE.Vector2(0.278, -0.062),
    new THREE.Vector2(0.304, -0.03),
    new THREE.Vector2(0.31, 0.0),
    new THREE.Vector2(0.304, 0.03),
    new THREE.Vector2(0.278, 0.062),
    new THREE.Vector2(0.228, 0.068),
    new THREE.Vector2(0.194, 0.056),
  ];
  const fTireGeo = new THREE.LatheGeometry(fTirePts, 24);
  fTireGeo.rotateX(Math.PI / 2);
  const fTire = new THREE.Mesh(fTireGeo, m.tireRubber);
  fTire.castShadow = true;
  fTire.receiveShadow = true;
  fwTireG.add(fTire);

  const fTreadGeo = new THREE.BoxGeometry(0.008, 0.003, 0.044);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const gr = new THREE.Mesh(fTreadGeo, m.matteBlack);
    gr.position.set(Math.cos(a) * 0.308, Math.sin(a) * 0.308, (i % 2 === 0 ? 1 : -1) * 0.012);
    gr.rotation.z = a + Math.PI / 2;
    gr.rotation.y = i % 2 === 0 ? 0.32 : -0.32;
    gr.userData.isNonSolidHelper = true;
    fwTireG.add(gr);
  }

  // Double-wall LatheGeometry alloy sport rim + orange rim pinstripe
  const fRimPts = [
    new THREE.Vector2(0.2, -0.054),
    new THREE.Vector2(0.172, -0.044),
    new THREE.Vector2(0.172, 0.044),
    new THREE.Vector2(0.2, 0.054),
    new THREE.Vector2(0.2, 0.044),
    new THREE.Vector2(0.18, 0.036),
    new THREE.Vector2(0.18, -0.036),
    new THREE.Vector2(0.2, -0.044),
    new THREE.Vector2(0.2, -0.054),
  ];
  const fRimGeo = new THREE.LatheGeometry(fRimPts, 22);
  fRimGeo.rotateX(Math.PI / 2);
  const fRim = new THREE.Mesh(fRimGeo, m.matteBlack);
  fRim.castShadow = true;
  fwRimG.add(fRim);

  [-0.05, 0.05].forEach((rz) => {
    const rPin = new THREE.Mesh(new THREE.TorusGeometry(0.194, 0.0028, 6, 20), hm.rimHaloMat);
    rPin.position.z = rz;
    fwRimG.add(rPin);
  });

  const fHub = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.165, 14), m.matteBlack);
  fHub.rotation.x = Math.PI / 2;
  fwHubG.add(fHub);
  // Sealed 2RS front hub cartridge bearings w/ synthetic PTFE grease bead
  [-0.0885, 0.0885].forEach((hz) => {
    const fHubBrg = createPrecisionBallBearing({
      outerR: 0.031,
      innerR: 0.014,
      width: 0.01,
      sealColor: 0x1d4ed8,
      showGrease: true,
      greaseColor: 0x2b74b8,
      name: `m09_front_hub_bearing_${hz > 0 ? 'r' : 'l'}`,
    });
    fHubBrg.position.z = hz;
    fwHubG.add(fHubBrg);
    const side = hz > 0 ? 1 : -1;
    fwHubG.add(
      createOringSealRing({
        radius: 0.0355,
        tubeR: 0.0014,
        pos: [0, 0, side * 0.083],
        axis: [0, 0, side],
        name: `m09_front_hub_endcap_oring_${side > 0 ? 'r' : 'l'}`,
      })
    );
  });

  // Tapered filleted split-5 Y-spokes seated cleanly from hub flange into inner rim bed
  for (let i = 0; i < 5; i++) {
    const baseA = (i / 5) * Math.PI * 2;
    [-0.14, 0.14].forEach((off) => {
      const p0: Vec3Tuple = [Math.cos(baseA) * 0.032, Math.sin(baseA) * 0.032, 0];
      const p1: Vec3Tuple = [Math.cos(baseA + off * 0.45) * 0.095, Math.sin(baseA + off * 0.45) * 0.095, 0];
      const p2: Vec3Tuple = [Math.cos(baseA + off) * 0.175, Math.sin(baseA + off) * 0.175, 0];
      fwRimG.add(createTubeBetween(p0, p1, 0.0095, darkAlumMat, 8));
      fwRimG.add(createTubeBetween(p1, p2, 0.008, darkAlumMat, 8));
    });
  }

  const fDiscLeft = createDiscBrake(0.145, m.steel, m.matteBlack);
  fDiscLeft.position.z = -0.064;
  fwDiscLeftG.add(fDiscLeft);
  const fBurnishLeft = createSweptRotorBurnishOverlay({
    outerR: 0.142,
    innerR: 0.098,
    zOffset: 0.0022,
    name: 'm09_front_rotor_burnish_l',
  });
  fBurnishLeft.position.z = -0.064;
  fwDiscLeftG.add(fBurnishLeft);

  const fDiscRight = createDiscBrake(0.145, m.steel, m.matteBlack);
  fDiscRight.position.z = 0.064;
  fwDiscRightG.add(fDiscRight);
  const fBurnishRight = createSweptRotorBurnishOverlay({
    outerR: 0.142,
    innerR: 0.098,
    zOffset: 0.0022,
    name: 'm09_front_rotor_burnish_r',
  });
  fBurnishRight.position.z = 0.064;
  fwDiscRightG.add(fBurnishRight);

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

  {
    const carrier = new THREE.Group();
    for (const c of [...fwG.children]) carrier.add(c);
    fwG.add(carrier);
    ctx.addSteeringTarget?.({
      group: carrier,
      pivotLocal: [0.55 - frontAxle[0], 0.78 - frontAxle[1], -frontAxle[2]],
      axisLocal: [-Math.sin(forkRake) / fAxisLen, Math.cos(forkRake) / fAxisLen, 0],
      gain: 1,
      role: 'wheel',
    });
  }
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

    // CNC handlebar control switch pods flanking grips
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.036, 0.028), m.matteBlack);
    pod.position.set(-0.085, 0.165, zPos * 0.72);
    barPivot.add(pod);
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.009, 0.01), zPos > 0 ? m.orangeAccent : m.cncBillet);
    btn.position.set(-0.102, 0.168, zPos * 0.72);
    barPivot.add(btn);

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

  {
    const carrier = new THREE.Group();
    for (const c of [...barG.children]) carrier.add(c);
    barG.add(carrier);
    ctx.addSteeringTarget?.({
      group: carrier,
      pivotLocal: [0.55, 0.78, 0],
      axisLocal: [-Math.sin(forkRake) / fAxisLen, Math.cos(forkRake) / fAxisLen, 0],
      gain: 1,
      role: 'bars',
    });
  }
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
  ctx.addSteeringTarget?.({
    group: hlSteerG,
    pivotLocal: [0.55, 0.78, 0],
    axisLocal: [-Math.sin(forkRake) / fAxisLen, Math.cos(forkRake) / fAxisLen, 0],
    gain: 1,
    role: 'fork',
  });
  registerSubgroupExplode(ctx, hlExpG, [0.4, 0.22, 0], 'macro');

  const hlMount = new THREE.Group();
  hlMount.position.set(0.55, 0.78, 0);
  hlMount.rotation.z = forkRake;
  hlSteerG.add(hlMount);

  // Fork-hugging CNC upper yoke mask brackets
  [-0.088, 0.088].forEach((zPos) => {
    hlMount.add(createTubeBetween([0, -0.02, zPos], [0.045, -0.03, zPos * 0.72], 0.008, darkAlumMat, 8));
    hlMount.add(createTubeBetween([0, -0.09, zPos], [0.045, -0.07, zPos * 0.72], 0.008, darkAlumMat, 8));
  });

  // Sleek sculpted fork-hugging streetfighter projector mask (tucked closely against USD forks)
  const cowlProfile = new THREE.Shape();
  cowlProfile.moveTo(-0.022, -0.075);
  cowlProfile.quadraticCurveTo(0.055, -0.072, 0.068, -0.005);
  cowlProfile.quadraticCurveTo(0.062, 0.058, 0.018, 0.082);
  cowlProfile.quadraticCurveTo(-0.024, 0.058, -0.022, -0.075);
  cowlProfile.closePath();
  const cowlGeo = new THREE.ExtrudeGeometry(cowlProfile, {
    depth: 0.132,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 12,
  });
  cowlGeo.translate(0, 0, -0.066);
  scaleGeometryUvs(cowlGeo, 5.5, 5.5);
  const headlightHousing = new THREE.Mesh(cowlGeo, m.carbonTwill);
  headlightHousing.position.set(0.046, -0.048, 0);
  headlightHousing.rotation.z = -forkRake;
  headlightHousing.castShadow = true;
  hlMount.add(headlightHousing);

  const hblLensMat = m.ledDiffuser.clone();
  hblLensMat.emissiveIntensity = Math.min(0.35, m.ledDiffuser.emissiveIntensity);
  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.052, 0.106), hblLensMat);
  ledStrip.position.set(0.102, -0.042, 0);
  ledStrip.rotation.z = -forkRake - 0.18;
  hlMount.add(ledStrip);
  ctx.addHeadlightLens(ledStrip);

  [-0.032, 0.032].forEach((pz) => {
    const bezel = new THREE.Mesh(
      new THREE.TorusGeometry(0.018, 0.0032, 6, 12),
      m.orangeAccent
    );
    bezel.rotation.y = Math.PI / 2;
    bezel.rotation.x = -forkRake - 0.18;
    bezel.position.set(0.108, -0.042, pz);
    hlMount.add(bezel);
    const optic = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.016, 0.016, 10),
      machinedAlumMat
    );
    optic.rotation.z = Math.PI / 2 - forkRake - 0.18;
    optic.position.set(0.104, -0.042, pz);
    hlMount.add(optic);
  });

  const cowlVisor = new THREE.Mesh(
    new THREE.BoxGeometry(0.006, 0.072, 0.124),
    m.smokedPolycarbonate
  );
  cowlVisor.position.set(0.112, -0.04, 0);
  cowlVisor.rotation.z = -forkRake - 0.18;
  hlMount.add(cowlVisor);

  const tlExpG = new THREE.Group();
  lightG.add(tlExpG);
  registerSubgroupExplode(ctx, tlExpG, [-0.4, 0.2, 0], 'macro');

  const tailBezel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.044, 0.018, 16),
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
  const tailLight = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0085, 8, 16), tailLightMat);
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

  // Rear tire hugger widened to 0.260m (clears 200mm / 0.236m tire with 12mm margin per side!)
  huggerExpG.add(
    createFenderArc(
      rearCenter[0],
      rearCenter[1],
      0.372,
      0.26,
      Math.PI * 0.62,
      Math.PI * 1.0,
      hm.glossBodyMat,
      0.01
    )
  );

  // Compact triangulated rear tail-under license plate mount anchored solidly to moved plate (zero air gap!)
  [-1, 1].forEach((side) => {
    huggerExpG.add(
      createTubeBetween(
        [-0.72, 0.84, side * 0.064],
        [-0.986, 0.712, side * 0.044],
        0.0085,
        darkAlumMat,
        8
      )
    );
  });
  huggerExpG.add(createTubeBetween([-0.986, 0.712, -0.044], [-0.986, 0.712, 0.044], 0.008, darkAlumMat, 8));
  // Short center gusset stub welding crossbar solidly to plate back face
  huggerExpG.add(createTubeBetween([-0.986, 0.712, 0], [-0.992, 0.695, 0], 0.007, darkAlumMat, 6));

  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.1, 0.12), hm.glossBodyMat);
  plate.position.set(-0.996, 0.695, 0);
  plate.rotation.z = 0.58;
  plate.castShadow = true;
  huggerExpG.add(plate);

  const reflectorMount = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.036, 0.072), m.matteBlack);
  reflectorMount.position.set(-0.974, 0.646, 0);
  reflectorMount.rotation.z = 0.58;
  huggerExpG.add(reflectorMount);

  const reflector = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.022, 0.064), m.redReflector);
  reflector.position.set(-0.982, 0.642, 0);
  reflector.rotation.z = 0.58;
  huggerExpG.add(reflector);

  // Bolted pivot clevis bracket anchored solidly to belly pan left rail + retract spring pin
  const standExpG = new THREE.Group();
  accG.add(standExpG);
  registerSubgroupExplode(ctx, standExpG, [-0.08, -0.06, -0.24], 'macro');
  const standClevis = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.038, 0.032), darkAlumMat);
  standClevis.position.set(-0.22, 0.205, -0.135);
  standExpG.add(standClevis);
  const standPin = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.044, 10), machinedAlumMat);
  standPin.rotation.x = Math.PI / 2;
  standPin.position.set(-0.22, 0.202, -0.138);
  standExpG.add(standPin);
  standExpG.add(createTubeBetween([-0.22, 0.202, -0.138], [-0.34, 0.012, -0.22], 0.012, m.matteBlack, 10));
  const standFoot = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.01, 0.036), m.matteBlack);
  standFoot.position.set(-0.34, 0.005, -0.22);
  standExpG.add(standFoot);

  // Cutaway precision slew-ring inspection bearing band + amber PTFE grease bead on hubless rear seam
  // Positioned 2mm proud (+0.0865) of m09_bearing (+0.055..+0.081) -> zero Z-fighting, clean inspection view
  const slewInspect = createPrecisionBallBearing({
    outerR: 0.23,
    innerR: 0.188,
    width: 0.007,
    sealColor: 0xd95f18,
    showGrease: true,
    greaseColor: 0xc88b2e,
    showCutawayBalls: true,
    name: 'm09_slew_inspection_bearing',
  });
  slewInspect.position.set(rearCenter[0], rearCenter[1], rearCenter[2] + 0.0865);
  accG.add(slewInspect);
  // 6 ISO 4762 M8 flange bolts + washers + Nyloc nuts securing slew-ring inspection bearing band
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    accG.add(
      createStandardFastenerBolt({
        size: 'M8',
        pos: [
          rearCenter[0] + Math.cos(a) * 0.223,
          rearCenter[1] + Math.sin(a) * 0.223,
          rearCenter[2] + 0.09,
        ],
        axis: [0, 0, 1],
        lengthMm: 16,
        withWasher: true,
        withNylocNut: true,
        name: `m09_slew_mount_m8_${i}`,
      })
    );
  }

  ctx.registerPart(
    'm09_fenders',
    'Tire Hugger, Plate Mount & Kickstand',
    'Accessories',
    'Swingarm-mounted tire-hugging rear mudguard, twin-arm license plate bracket with reflector, and grounded forged steel kickstand.',
    accG,
    [0, 0, 0]
  );
}
