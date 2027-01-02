import * as THREE from 'three';
import {
  buildSprocketGeometry,
  createCableHarness,
  createCurvedTube,
  createRollerChainLoop,
  createTubeBetween,
  registerCompartmentSubgroup,
  registerLabelAnchor,
  wrapPartSteerPivot,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';
import { buildRoadLaserAndLedDemo } from '../modules/roadLaserAndLedDemo';
import {
  createCarbonDiscWheel,
  createClassicMaterials,
  createClassicRoadWheel,
} from '../modules/classicRoadModules';
import {
  createGreaseFilmCollar,
  createPrecisionBallBearing,
} from '../modules/bearingAndTribology';
import {
  createInternalRoutingGrommet,
  createOringSealRing,
  createStandardFastenerBolt,
  createTubeInternalSleeveCollar,
} from '../modules/tubeRoutingAndHardware';

/**
 * Model 13 — Aero Beam Road Bike (New #1 Classic, Pure Non-Electric Pedal Superbike)
 *
 * Strict white-label cantilever monocoque UD carbon aero beam frame:
 * - Zero down tube, zero seatstays — open belly void under horizontal spine
 * - Matte-orange articulated top aero bento/nutrition pod (r13_bento_lid)
 * - Fat vertical aero seat-tower fairing w/ 18 mm rear-wheel hugger & tool bay (r13_tower_bay_door)
 * - Bladed 68×24 mm carbon aero fork w/ hidden behind-crown & under-BB direct-mount calipers
 * - 80 mm deep-section carbon front wheel (20 bladed spokes) + solid carbon rear disc w/ 11–28T cassette
 * - Hollow 52/36T 2×11 aero crankset, straight gold/silver ISO 12.70 mm chain & rear derailleur
 * - Aero TT wing basebar, raised ski-bend extensions & orange-piped ergonomic forearm pads
 */
export function buildAeroRoadClassic(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const cm = createClassicMaterials(m);

  // Authoritative Aero Beam datums (1010 mm WB, high 275 mm BB, 72.5° HTA, 78.0° STA)
  const rearAxle: Vec3Tuple = [-0.505, 0.345, 0];
  const frontAxle: Vec3Tuple = [0.505, 0.345, 0];
  const bb: Vec3Tuple = [-0.095, 0.275, 0];
  const headBot: Vec3Tuple = [0.344, 0.706, 0];
  const headTop: Vec3Tuple = [0.315, 0.798, 0];
  const seatTowerTop: Vec3Tuple = [-0.203, 0.785, 0];
  const seatTop: Vec3Tuple = [-0.215, 0.838, 0];
  const seatAnchor: Vec3Tuple = [-0.223, 0.875, 0];
  const barClamp: Vec3Tuple = [0.415, 0.782, 0];
  const padAnchorL: Vec3Tuple = [0.37, 0.822, -0.104];
  const padAnchorR: Vec3Tuple = [0.37, 0.822, 0.104];
  const barGripL: Vec3Tuple = [0.605, 0.876, -0.055];
  const barGripR: Vec3Tuple = [0.605, 0.876, 0.055];

  const steerAxis: Vec3Tuple = [headTop[0] - headBot[0], headTop[1] - headBot[1], 0];

  // Strict white-label satin UD carbon & matte-orange pod materials (zero shiny plastic glare)
  const carbonBeamMat = new THREE.MeshPhysicalMaterial({
    color: 0x13161b,
    metalness: 0.14,
    roughness: 0.5,
    clearcoat: 0.12,
    clearcoatRoughness: 0.42,
  });
  const carbonDiscMat = new THREE.MeshPhysicalMaterial({
    color: 0x13161b,
    metalness: 0.15,
    roughness: 0.46,
    clearcoat: 0.16,
    clearcoatRoughness: 0.36,
  });
  const matteOrangeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf97316,
    metalness: 0.04,
    roughness: 0.5,
    clearcoat: 0.08,
    clearcoatRoughness: 0.46,
  });
  const evaPadMat = new THREE.MeshStandardMaterial({
    color: 0x1e2128,
    metalness: 0.04,
    roughness: 0.88,
  });
  const gelPacketMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    metalness: 0.2,
    roughness: 0.45,
  });
  const silverBoltMat = cm.satinSilver;

  const makeExtrudedCenterZ = (
    shape: THREE.Shape,
    totalWidth: number,
    bevel: number,
    mat: THREE.Material,
    curveSegments = 14
  ): THREE.Mesh => {
    const innerDepth = Math.max(0.004, totalWidth - bevel * 2);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: innerDepth,
      bevelEnabled: bevel > 0.0005,
      bevelThickness: bevel,
      bevelSize: bevel * 0.85,
      bevelSegments: 2,
      curveSegments,
    });
    geo.translate(0, 0, -innerDepth * 0.5);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // =========================================================================
  // 1. MONOCOQUE CARBON CANTILEVER BEAM FRAME + STORAGE PODS
  // =========================================================================
  const frameG = new THREE.Group();

  // Horizontal cantilever beam spine (ZERO down tube, clean open belly underside!)
  // Nose sweeps cleanly upward >=30mm clear behind front tire crown arc (center [0.505,0.345], R=0.345)
  const beamShape = new THREE.Shape();
  beamShape.moveTo(-0.19, 0.61);
  beamShape.lineTo(0.214, 0.61);
  beamShape.quadraticCurveTo(0.25, 0.612, 0.278, 0.658);
  beamShape.quadraticCurveTo(0.304, 0.698, 0.354, 0.706);
  beamShape.lineTo(0.34, 0.802);
  beamShape.quadraticCurveTo(0.312, 0.804, 0.296, 0.788);
  beamShape.lineTo(0.286, 0.704);
  beamShape.lineTo(-0.19, 0.704);
  beamShape.closePath();
  frameG.add(makeExtrudedCenterZ(beamShape, 0.048, 0.0045, carbonBeamMat, 20));

  // Aerodynamic bayonet head-tube shroud around [headBot, headTop]
  const htShape = new THREE.Shape();
  htShape.moveTo(0.302, 0.704);
  htShape.lineTo(0.368, 0.704);
  htShape.quadraticCurveTo(0.382, 0.742, 0.342, 0.802);
  htShape.lineTo(0.29, 0.802);
  htShape.closePath();
  frameG.add(makeExtrudedCenterZ(htShape, 0.046, 0.0035, carbonBeamMat, 14));

  // Machined headset bearing cups (flush top & bottom)
  const htCollarBot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.023, 0.024, 0.012, 18),
    cm.darkHub
  );
  htCollarBot.position.set(headBot[0], headBot[1], 0);
  htCollarBot.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(...steerAxis).normalize()
  );
  frameG.add(htCollarBot);

  const htCollarTop = htCollarBot.clone();
  htCollarTop.position.set(headTop[0], headTop[1], 0);
  frameG.add(htCollarTop);

  // Precision upper & lower angular-contact headset bearings + PTFE grease film collar
  const steerDirNorm = new THREE.Vector3(...steerAxis).normalize();
  const zToSteer = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 0, 1),
    steerDirNorm
  );
  const hsUpperBrg = createPrecisionBallBearing({
    outerR: 0.022,
    innerR: 0.0152,
    width: 0.0055,
    sealColor: 0x1d4ed8,
    showGrease: true,
    greaseColor: 0x2b74b8,
    name: 'r13_headset_upper_bearing',
  });
  hsUpperBrg.position.set(
    headTop[0] + steerDirNorm.x * 0.0095,
    headTop[1] + steerDirNorm.y * 0.0095,
    0
  );
  hsUpperBrg.quaternion.copy(zToSteer);
  frameG.add(hsUpperBrg);

  const hsLowerBrg = createPrecisionBallBearing({
    outerR: 0.023,
    innerR: 0.0152,
    width: 0.0058,
    sealColor: 0xd95f18,
    showGrease: true,
    greaseColor: 0xc88b2e,
    name: 'r13_headset_lower_bearing',
  });
  hsLowerBrg.position.set(
    headBot[0] - steerDirNorm.x * 0.0095,
    headBot[1] - steerDirNorm.y * 0.0095,
    0
  );
  hsLowerBrg.quaternion.copy(zToSteer);
  frameG.add(hsLowerBrg);

  const hsGrease = createGreaseFilmCollar({
    radius: 0.0156,
    width: 0.006,
    color: 0x2b74b8,
    name: 'r13_headset_grease_collar',
  });
  hsGrease.position.set(
    headTop[0] + steerDirNorm.x * 0.004,
    headTop[1] + steerDirNorm.y * 0.004,
    0
  );
  hsGrease.quaternion.copy(zToSteer);
  frameG.add(hsGrease);

  // Internal headtube bore holding sleeve collar + Viton/EPDM headset cup O-rings
  frameG.add(
    createTubeInternalSleeveCollar({
      pos: [headTop[0] - steerDirNorm.x * 0.012, headTop[1] - steerDirNorm.y * 0.012, 0],
      axis: steerAxis,
      outerR: 0.0185,
      innerR: 0.0148,
      length: 0.02,
      withOring: true,
      name: 'r13_headtube_bore_sleeve',
    })
  );
  frameG.add(
    createOringSealRing({
      radius: 0.0238,
      tubeR: 0.0012,
      pos: [headTop[0] + steerDirNorm.x * 0.0065, headTop[1] + steerDirNorm.y * 0.0065, 0],
      axis: steerAxis,
      name: 'r13_headset_upper_oring',
    })
  );
  frameG.add(
    createOringSealRing({
      radius: 0.0242,
      tubeR: 0.0012,
      pos: [headBot[0] - steerDirNorm.x * 0.0065, headBot[1] - steerDirNorm.y * 0.0065, 0],
      axis: steerAxis,
      name: 'r13_headset_lower_oring',
    })
  );

  // Internal routing grommets w/ inner PTFE guide sleeves (headtube side, beam top & exit, monostays)
  frameG.add(
    createInternalRoutingGrommet({
      pos: [0.326, 0.752, -0.024],
      normal: [0, 0, -1],
      tangent: [0, 1, 0],
      boreCount: 2,
      label: 'r13_grommet_headtube_entry',
      withSleeve: true,
    })
  );
  frameG.add(
    createInternalRoutingGrommet({
      pos: [0.24, 0.706, 0.018],
      normal: [0, 1, 0],
      tangent: [1, 0, 0],
      boreCount: 1,
      label: 'r13_grommet_beam_top',
      withSleeve: true,
    })
  );
  frameG.add(
    createInternalRoutingGrommet({
      pos: [-0.18, 0.612, 0.016],
      normal: [0, -1, 0],
      tangent: [1, 0, 0],
      boreCount: 2,
      label: 'r13_grommet_beam_rear_exit',
      withSleeve: true,
    })
  );
  frameG.add(
    createInternalRoutingGrommet({
      pos: [-0.452, 0.334, 0.068],
      normal: [0, 0, 1],
      tangent: [1, 0, 0],
      boreCount: 1,
      label: 'r13_grommet_monostay_rd_exit',
      withSleeve: true,
    })
  );
  frameG.add(
    createInternalRoutingGrommet({
      pos: [-0.155, 0.27, -0.026],
      normal: [0, 0, -1],
      tangent: [1, 0, 0],
      boreCount: 1,
      label: 'r13_grommet_bb_brake_exit',
      withSleeve: true,
    })
  );

  // Fat vertical aero seat-tower storage fairing + 18 mm rear-wheel hugger down to BB
  // Rear tire arc centered at [-0.505, 0.345], R_hug = 0.345 + 0.018 = 0.363m
  const towerShape = new THREE.Shape();
  towerShape.moveTo(-0.318, 0.804);
  towerShape.lineTo(-0.184, 0.804);
  towerShape.lineTo(-0.172, 0.704);
  // Slopes cleanly forward into vertical BB spine ahead of rear wheel arc
  towerShape.quadraticCurveTo(-0.142, 0.56, -0.056, 0.33);
  towerShape.quadraticCurveTo(-0.048, 0.258, -0.095, 0.246);
  towerShape.lineTo(-0.146, 0.252);
  towerShape.quadraticCurveTo(-0.132, 0.295, -0.142, 0.345);
  // Follow 18 mm rear-tire hugger clearance arc cleanly upward to Kammback tail base
  const hugR = 0.345 + 0.018;
  for (let i = 1; i <= 14; i++) {
    const deg = (i / 14) * 58.6;
    const rad = (deg * Math.PI) / 180;
    towerShape.lineTo(
      rearAxle[0] + Math.cos(rad) * hugR,
      rearAxle[1] + Math.sin(rad) * hugR
    );
  }
  towerShape.lineTo(-0.318, 0.658);
  towerShape.closePath();
  frameG.add(makeExtrudedCenterZ(towerShape, 0.05, 0.004, carbonBeamMat, 16));

  // Diagonal matte-orange accent trim inlays along seat-tower / bento seam
  [-0.0255, 0.0255].forEach((zSide) => {
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.005, 0.112, 0.002),
      matteOrangeMat
    );
    trim.position.set(-0.188, 0.752, zSide);
    trim.rotation.z = 0.16;
    trim.userData.isNonSolidHelper = true;
    frameG.add(trim);
  });

  // 68 mm BSA bottom bracket shell + bearing cups
  const bbShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.026, 0.068, 22),
    carbonBeamMat
  );
  bbShell.rotation.x = Math.PI / 2;
  bbShell.position.set(bb[0], bb[1], 0);
  bbShell.castShadow = true;
  frameG.add(bbShell);

  [-0.0332, 0.0332].forEach((z) => {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0235, 0.0235, 0.0045, 18),
      cm.darkHub
    );
    cup.rotation.x = Math.PI / 2;
    cup.position.set(bb[0], bb[1], z);
    frameG.add(cup);

    // Precision sealed BSA bottom-bracket cartridge bearing recessed cleanly inside cup
    const side = z > 0 ? 1 : -1;
    const bbBrg = createPrecisionBallBearing({
      outerR: 0.0205,
      innerR: 0.0122,
      width: 0.004,
      sealColor: 0xd95f18,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: `r13_bb_bearing_${side > 0 ? 'drive' : 'nondrive'}`,
    });
    bbBrg.position.set(bb[0], bb[1], z + side * 0.0004);
    frameG.add(bbBrg);
  });

  // Anti-seize PTFE grease film collar at BB spindle thread entry (non-drive face)
  const bbGrease = createGreaseFilmCollar({
    radius: 0.0238,
    width: 0.0042,
    color: 0xc88b2e,
    name: 'r13_bb_thread_grease',
  });
  bbGrease.position.set(bb[0], bb[1], -0.029);
  frameG.add(bbGrease);

  // Internal BB bore holding sleeve collar + twin Viton moisture O-rings
  frameG.add(
    createTubeInternalSleeveCollar({
      pos: [bb[0], bb[1], 0],
      axis: [0, 0, 1],
      outerR: 0.0225,
      innerR: 0.0165,
      length: 0.036,
      withOring: true,
      name: 'r13_bb_bore_sleeve',
    })
  );
  [-0.0308, 0.0308].forEach((oz) => {
    frameG.add(
      createOringSealRing({
        radius: 0.0242,
        tubeR: 0.0012,
        pos: [bb[0], bb[1], oz],
        axis: [0, 0, 1],
        name: `r13_bb_cup_oring_${oz > 0 ? 'drive' : 'nondrive'}`,
      })
    );
  });

  // Dropped aero monostay / chainstay blades splitting cleanly ahead of 700c rear tire (front edge x=-0.164m)
  const stayYoke = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.042, 0.058), carbonBeamMat);
  stayYoke.position.set(-0.125, 0.275, 0);
  stayYoke.castShadow = true;
  frameG.add(stayYoke);

  [-1, 1].forEach((side) => {
    const zDrop = side * 0.069; // 130 mm O.L.D. inner face at ±0.065m
    const bladeStart = new THREE.Vector3(-0.145, 0.275, side * 0.032);
    const bladeEnd = new THREE.Vector3(rearAxle[0], rearAxle[1], zDrop);
    const dir = bladeEnd.clone().sub(bladeStart);
    const len = dir.length();

    const stayGeo = new THREE.BoxGeometry(len, 0.032, 0.011);
    const stay = new THREE.Mesh(stayGeo, carbonBeamMat);
    stay.position.copy(bladeStart).add(bladeEnd).multiplyScalar(0.5);
    stay.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.normalize());
    stay.castShadow = true;
    stay.receiveShadow = true;
    frameG.add(stay);

    // Subtle chainstay inner reinforcement gusset to BB yoke (outboard of ±18mm rear tire width)
    frameG.add(
      createTubeBetween(
        [bb[0] - 0.02, bb[1] - 0.006, side * 0.028],
        [-0.195, 0.28, side * 0.036],
        0.012,
        carbonBeamMat,
        10,
        false
      )
    );

    // Forged CNC vertical rear dropout plate
    const dropout = new THREE.Mesh(
      new THREE.BoxGeometry(0.044, 0.042, 0.008),
      cm.darkHub
    );
    dropout.position.set(rearAxle[0] + 0.004, rearAxle[1], zDrop);
    dropout.castShadow = true;
    frameG.add(dropout);
  });

  // Drive-side forged derailleur hanger tab extending downward from +Z dropout
  const hanger = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.04, 0.007), silverBoltMat);
  hanger.position.set(rearAxle[0], rearAxle[1] - 0.022, 0.071);
  frameG.add(hanger);
  frameG.add(
    createStandardFastenerBolt({
      size: 'M5',
      pos: [rearAxle[0], rearAxle[1] - 0.026, 0.0745],
      axis: [0, 0, 1],
      lengthMm: 12,
      withWasher: true,
      withNylocNut: true,
      name: 'r13_hanger_mount_bolt',
    })
  );

  // Hidden under-BB direct-mount aero rear brake caliper (zero exposed rotor clutter)
  const rearCaliperBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.022, 0.036),
    m.matteBlack
  );
  rearCaliperBody.position.set(-0.148, 0.256, 0);
  frameG.add(rearCaliperBody);
  [-0.01, 0.01].forEach((bz) => {
    frameG.add(
      createStandardFastenerBolt({
        size: 'M5',
        pos: [-0.148, 0.245, bz],
        axis: [0, -1, 0],
        lengthMm: 14,
        withWasher: true,
        name: `r13_rear_caliper_bolt_${bz > 0 ? 'r' : 'l'}`,
      })
    );
  });
  [-0.018, 0.018].forEach((z) => {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.011, 0.006), evaPadMat);
    pad.position.set(-0.158, 0.256, z);
    frameG.add(pad);
  });

  // -------------------------------------------------------------------------
  // ARTICULATED COMPARTMENT #1: MATTE-ORANGE TOP AERO BENTO / NUTRITION POD
  // -------------------------------------------------------------------------
  const bentoTray = new THREE.Group();
  // Tapered orange pod body side walls sitting flush atop the horizontal beam (y=0.696)
  const podBaseShape = new THREE.Shape();
  podBaseShape.moveTo(-0.184, 0.698);
  podBaseShape.lineTo(0.285, 0.698);
  podBaseShape.lineTo(0.285, 0.714);
  podBaseShape.lineTo(-0.198, 0.786);
  podBaseShape.closePath();

  // Outer matte-orange wall shells left & right flanking hollow interior cavity
  [-0.0195, 0.0195].forEach((zOff) => {
    const wall = makeExtrudedCenterZ(podBaseShape, 0.0085, 0.0018, matteOrangeMat, 12);
    wall.position.z = zOff;
    bentoTray.add(wall);
  });
  // Solid tray floor & end bulkheads
  const podFloor = new THREE.Mesh(new THREE.BoxGeometry(0.468, 0.01, 0.044), m.matteBlack);
  podFloor.position.set(0.05, 0.703, 0);
  bentoTray.add(podFloor);

  const podFrontBulk = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.044), matteOrangeMat);
  podFrontBulk.position.set(0.279, 0.707, 0);
  bentoTray.add(podFrontBulk);

  const podRearBulk = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.092, 0.044), matteOrangeMat);
  podRearBulk.position.set(-0.188, 0.744, 0);
  bentoTray.add(podRearBulk);

  // Interior nutrition gels & folded spare tube pouch (revealed when lid opens!)
  const gel1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.022), gelPacketMat);
  gel1.position.set(0.02, 0.717, 0);
  gel1.rotation.z = -0.14;
  bentoTray.add(gel1);
  const gel2 = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.02, 0.024), matteOrangeMat);
  gel2.position.set(-0.095, 0.735, 0);
  gel2.rotation.z = -0.14;
  bentoTray.add(gel2);
  frameG.add(bentoTray);

  // Hinged matte-orange top lid (restPos=[0,0,0], pivotLocal=[0.282, 0.714, 0] matches engine & audit!)
  const bentoLidPivot = new THREE.Group();
  const lidShape = new THREE.Shape();
  lidShape.moveTo(0.284, 0.714);
  lidShape.lineTo(0.284, 0.724);
  lidShape.lineTo(-0.202, 0.806);
  lidShape.lineTo(-0.202, 0.786);
  lidShape.closePath();
  bentoLidPivot.add(makeExtrudedCenterZ(lidShape, 0.048, 0.0028, matteOrangeMat, 16));

  // Flush dark-rubber finger pull tab at rear of bento lid
  const pullTab = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.006, 0.022), evaPadMat);
  pullTab.position.set(-0.19, 0.805, 0);
  pullTab.rotation.z = -0.17;
  bentoLidPivot.add(pullTab);

  // Front anodized hinge knuckle barrel
  const hingePin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0045, 0.0045, 0.048, 12),
    cm.darkHub
  );
  hingePin.rotation.x = Math.PI / 2;
  hingePin.position.set(0.282, 0.714, 0);
  bentoLidPivot.add(hingePin);
  frameG.add(bentoLidPivot);

  registerCompartmentSubgroup(ctx, {
    id: 'r13_bento_lid',
    partId: 'r13_frame',
    label: 'Aero Top Bento Pod Lid',
    group: bentoLidPivot,
    pivotLocal: [0.282, 0.714, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 68,
    motionType: 'hinge',
  });

  // -------------------------------------------------------------------------
  // ARTICULATED COMPARTMENT #2: REAR SEAT-TOWER TOOL BAY DOOR
  // -------------------------------------------------------------------------
  const bayInterior = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.088, 0.036), evaPadMat);
  bayInterior.position.set(-0.278, 0.728, 0);
  frameG.add(bayInterior);

  // Compact CO₂ cartridge & orange tire levers tucked inside bay
  const co2 = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.068, 10), silverBoltMat);
  co2.position.set(-0.285, 0.724, -0.007);
  frameG.add(co2);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.062, 0.011), matteOrangeMat);
  lever.position.set(-0.285, 0.724, 0.008);
  frameG.add(lever);

  // Hinged vertical Kammback rear hatch (restPos=[0,0,0], pivotLocal=[-0.316, 0.727, 0.024])
  const bayDoorPivot = new THREE.Group();
  const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.094, 0.048), carbonBeamMat);
  doorMesh.position.set(-0.316, 0.727, 0);
  doorMesh.castShadow = true;
  bayDoorPivot.add(doorMesh);

  const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.0105, 0.086, 0.004), matteOrangeMat);
  doorSeam.position.set(-0.316, 0.727, -0.022);
  bayDoorPivot.add(doorSeam);

  const doorHinge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0038, 0.0038, 0.094, 10),
    cm.darkHub
  );
  doorHinge.position.set(-0.316, 0.727, 0.024);
  bayDoorPivot.add(doorHinge);
  frameG.add(bayDoorPivot);

  registerCompartmentSubgroup(ctx, {
    id: 'r13_tower_bay_door',
    partId: 'r13_frame',
    label: 'Rear Seat-Tower Tool Bay',
    group: bayDoorPivot,
    pivotLocal: [-0.316, 0.727, 0.024],
    axisLocal: [0, 1, 0],
    maxAngleDeg: 85,
    motionType: 'hinge',
  });

  registerLabelAnchor(ctx, {
    id: 'r13_lbl_beam',
    partId: 'r13_frame',
    label: 'Cantilever Carbon Aero Beam',
    detail: 'UD monocoque horizontal spine — zero down tube, zero seatstays',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.06, 0.65, 0.026],
    leaderDir: [0, -0.9, 0.45],
  });
  registerLabelAnchor(ctx, {
    id: 'r13_lbl_bento',
    partId: 'r13_frame',
    label: 'Aero Bento Nutrition Pod',
    detail: 'Integrated 1.45 L matte-orange storage pod with hinged clamshell lid',
    category: 'Bodywork',
    targetObject: bentoLidPivot,
    localOffset: [0.06, 0.774, 0.026],
    leaderDir: [0, 0.9, 0.4],
  });
  registerLabelAnchor(ctx, {
    id: 'r13_lbl_tower',
    partId: 'r13_frame',
    label: 'Seat-Tower Tool Bay',
    detail: 'Kammback storage fairing with hinged hatch & 18 mm rear-wheel hugger',
    category: 'Bodywork',
    targetObject: bayDoorPivot,
    localOffset: [-0.316, 0.737, 0.0],
    leaderDir: [-0.9, 0.3, 0.3],
  });

  ctx.registerPart(
    'r13_frame',
    'Monocoque Carbon Beam Frame & Storage Pods',
    'Chassis',
    'Unidirectional matte-black cantilever carbon beam chassis with open underside, articulated matte-orange top bento pod (1.45 L), vertical Kammback tool bay, 18 mm wheel hugger, dropped monostay, and hidden under-BB aero caliper.',
    frameG,
    [0, 0, 0],
    {
      r13_fork: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
      r13_bars: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
      r13_seat: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
      r13_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
      r13_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
      r13_lights: { maxSocketOverlap: 0.03, alignmentTolerance: 0.08 },
    }
  );

  // =========================================================================
  // 2. SCULPTED BLADED 68×24 MM CARBON AERO FORK + HIDDEN CROWN CALIPER
  // =========================================================================
  const forkG = new THREE.Group();

  // Internal steerer connecting headBot -> headTop cleanly
  forkG.add(createTubeBetween(headBot, headTop, 0.0145, carbonBeamMat, 12, false));

  // Sculpted tapered airfoil crown fairing clearing front tire crown (0.690m) by +16 mm
  const crownShape = new THREE.Shape();
  crownShape.moveTo(headBot[0] - 0.018, headBot[1] + 0.022);
  crownShape.lineTo(headBot[0] + 0.036, headBot[1] + 0.024);
  crownShape.quadraticCurveTo(headBot[0] + 0.062, headBot[1] + 0.012, headBot[0] + 0.052, headBot[1] - 0.008);
  crownShape.lineTo(headBot[0] - 0.012, headBot[1] - 0.006);
  crownShape.closePath();
  forkG.add(makeExtrudedCenterZ(crownShape, 0.118, 0.004, carbonBeamMat, 14));

  // Subtle motorsport aero fork-crown shroud lip diverting laminar wake over front tire crown
  const crownLipShape = new THREE.Shape();
  crownLipShape.moveTo(headBot[0] + 0.034, headBot[1] - 0.004);
  crownLipShape.lineTo(headBot[0] + 0.072, headBot[1] + 0.004);
  crownLipShape.quadraticCurveTo(headBot[0] + 0.082, headBot[1] + 0.009, headBot[0] + 0.068, headBot[1] + 0.015);
  crownLipShape.lineTo(headBot[0] + 0.036, headBot[1] + 0.012);
  crownLipShape.closePath();
  forkG.add(makeExtrudedCenterZ(crownLipShape, 0.098, 0.0022, carbonBeamMat, 12));

  // Hidden recessed direct-mount front aero brake caliper tucked behind fork crown
  const frontCaliper = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.036, 0.036),
    m.matteBlack
  );
  frontCaliper.position.set(headBot[0] + 0.042, headBot[1] - 0.012, 0);
  forkG.add(frontCaliper);
  [-0.019, 0.019].forEach((bz) => {
    forkG.add(
      createStandardFastenerBolt({
        size: 'M5',
        pos: [headBot[0] + 0.042, headBot[1] - 0.012, bz],
        axis: [0, 0, bz > 0 ? 1 : -1],
        lengthMm: 12,
        withWasher: true,
        name: `r13_front_caliper_bolt_${bz > 0 ? 'r' : 'l'}`,
      })
    );
  });
  // Fork inner blade internal brake line exit grommet
  forkG.add(
    createInternalRoutingGrommet({
      pos: [0.398, 0.608, -0.041],
      normal: [0, 0, 1],
      tangent: [0.35, -0.94, 0],
      boreCount: 1,
      label: 'r13_grommet_fork_blade_exit',
      withSleeve: true,
    })
  );

  // Twin beveled 68×24 mm airfoil carbon blades sweeping down to 45 mm forward rake
  [-1, 1].forEach((side) => {
    const zPos = side * 0.052;
    const pTop = new THREE.Vector3(headBot[0] + 0.016, headBot[1] + 0.002, zPos);
    const pBot = new THREE.Vector3(frontAxle[0], frontAxle[1], zPos);
    const bladeVec = pBot.clone().sub(pTop);
    const bladeLen = bladeVec.length();

    const bladeGeo = new THREE.CylinderGeometry(0.014, 0.022, bladeLen, 24);
    bladeGeo.scale(1.62, 1.0, 0.56); // ~68 mm upper chord × 24 mm width aerodynamic airfoil
    const blade = new THREE.Mesh(bladeGeo, carbonBeamMat);
    blade.position.copy(pTop).add(pBot).multiplyScalar(0.5);
    blade.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), bladeVec.normalize());
    blade.castShadow = true;
    blade.receiveShadow = true;
    forkG.add(blade);

    // Forged dark anodized dropout tip
    const tip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0145, 0.0145, 0.011, 14),
      cm.darkHub
    );
    tip.rotation.x = Math.PI / 2;
    tip.position.set(frontAxle[0], frontAxle[1], zPos);
    forkG.add(tip);
  });

  // Short rear internal-entry crown bridge bridging blade shoulders cleanly
  forkG.add(
    createTubeBetween(
      [headBot[0] + 0.018, headBot[1] + 0.004, -0.052],
      [headBot[0] + 0.018, headBot[1] + 0.004, 0.052],
      0.012,
      carbonBeamMat,
      10,
      true
    )
  );

  wrapPartSteerPivot(ctx, forkG, [0, 0, 0], headBot, steerAxis, 1, 'fork');

  ctx.registerPart(
    'r13_fork',
    'Bladed Carbon Aero Front Fork',
    'Suspension',
    'Sculpted 68×24 mm airfoil unidirectional carbon front fork with seamless crown cowl, 45 mm rake, and hidden direct-mount aero caliper.',
    forkG,
    [0.34, -0.04, 0],
    {
      r13_frame: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
      r13_front_wheel: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
    }
  );

  // =========================================================================
  // 3. 80 MM DEEP-SECTION CARBON FRONT WHEEL (BLADED SPOKES)
  // =========================================================================
  const fwG = new THREE.Group();
  fwG.position.set(frontAxle[0], frontAxle[1], 0);
  const fwSpin = createClassicRoadWheel(
    {
      outerR: 0.345,
      tireTubeR: 0.02,
      rimDepth: 0.08,
      spokeCount: 20,
      hubWidth: 0.1,
      hubMat: cm.darkHub,
      rimMat: carbonDiscMat,
      showDisc: false,
      bladedSpokes: true,
      spokeMat: cm.darkHub,
      brakeTrackColor: 0x262a32,
      partId: 'r13_front_wheel',
      ctx,
    },
    m
  );
  fwG.add(fwSpin);
  [-0.044, 0.044].forEach((bz) => {
    const fHubBrg = createPrecisionBallBearing({
      outerR: 0.0155,
      innerR: 0.0082,
      width: 0.005,
      sealColor: 0x1d4ed8,
      showGrease: true,
      greaseColor: 0x2b74b8,
      name: `r13_front_hub_bearing_${bz > 0 ? 'r' : 'l'}`,
    });
    fHubBrg.position.z = bz;
    fwG.add(fHubBrg);
    fwG.add(
      createOringSealRing({
        radius: 0.0158,
        tubeR: 0.001,
        pos: [0, 0, bz > 0 ? 0.0472 : -0.0472],
        axis: [0, 0, 1],
        name: `r13_front_hub_oring_${bz > 0 ? 'r' : 'l'}`,
      })
    );
  });
  ctx.setFrontWheelSpin(fwSpin);
  wrapPartSteerPivot(ctx, fwG, frontAxle, headBot, steerAxis, 1, 'wheel');

  ctx.registerPart(
    'r13_front_wheel',
    '700c 80mm Deep-Section Carbon Front Wheel',
    'Wheels',
    '700c × 25/28mm aero slick road tire on an 80 mm deep matte carbon rim laced with 20 bladed stealth spokes.',
    fwG,
    [0.52, -0.04, 0],
    {
      r13_fork: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
    }
  );

  // =========================================================================
  // 4. SOLID UD CARBON AERO REAR DISC WHEEL + RECESSED 11–28T CASSETTE
  // =========================================================================
  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createCarbonDiscWheel(
    {
      outerR: 0.345,
      tireTubeR: 0.02,
      hubWidth: 0.13,
      cassetteTeeth: [28, 25, 23, 21, 19, 17, 15, 14, 13, 12, 11],
      cassetteStartZ: 0.02,
      cassettePitchZ: 0.00374,
      discMat: carbonDiscMat,
      hubMat: cm.darkHub,
      partId: 'r13_rear_wheel',
      ctx,
    },
    m
  );
  rwG.add(rwSpin);
  [
    { bz: -0.056, name: 'nondrive' },
    { bz: 0.0605, name: 'drive' },
  ].forEach(({ bz, name }) => {
    const rHubBrg = createPrecisionBallBearing({
      outerR: 0.0155,
      innerR: 0.0082,
      width: 0.0046,
      sealColor: 0x1d4ed8,
      showGrease: true,
      greaseColor: 0x2b74b8,
      name: `r13_rear_hub_bearing_${name}`,
    });
    rHubBrg.position.z = bz;
    rwG.add(rHubBrg);
  });
  rwG.add(
    createOringSealRing({
      radius: 0.016,
      tubeR: 0.001,
      pos: [0, 0, -0.059],
      axis: [0, 0, 1],
      name: 'r13_rear_hub_oring_nondrive',
    })
  );
  ctx.setRearWheelSpin(rwSpin);

  ctx.registerPart(
    'r13_rear_wheel',
    '700c Solid Carbon Aero Rear Disc Wheel',
    'Wheels',
    'Full lenticular UD carbon rear disc wheel featuring a recessed drive-side well carrying an 11-speed (11–28T) stepped cassette.',
    rwG,
    [-0.5, -0.04, 0],
    {
      r13_frame: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
      r13_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
    }
  );

  // =========================================================================
  // 5. BLADED AERO CARBON SEATPOST & SPLIT-NOSE TT SADDLE
  // =========================================================================
  const seatG = new THREE.Group();

  // Integrated bladed carbon seatpost extending solidly inside seat tower
  const postStart = new THREE.Vector3(-0.194, 0.74, 0);
  const postEnd = new THREE.Vector3(seatTop[0], seatTop[1], 0);
  const postVec = postEnd.clone().sub(postStart);
  const postGeo = new THREE.CylinderGeometry(0.013, 0.014, postVec.length(), 14);
  postGeo.scale(1.9, 1.0, 0.62); // Kammback bladed aero post
  const seatpost = new THREE.Mesh(postGeo, carbonBeamMat);
  seatpost.position.copy(postStart).add(postEnd).multiplyScalar(0.5);
  seatpost.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), postVec.normalize());
  seatpost.castShadow = true;
  seatG.add(seatpost);

  // Flush seat-tower aero wedge clamp collar + anti-slip carbon paste / grease collar
  const postCollar = new THREE.Mesh(
    new THREE.BoxGeometry(0.058, 0.016, 0.032),
    cm.darkHub
  );
  postCollar.position.set(seatTowerTop[0], seatTowerTop[1] + 0.018, 0);
  seatG.add(postCollar);

  const postGrease = createGreaseFilmCollar({
    radius: 0.0162,
    width: 0.008,
    color: 0xc88b2e,
    name: 'r13_seatpost_clamp_grease',
  });
  postGrease.position.set(seatTowerTop[0], seatTowerTop[1] + 0.029, 0);
  postGrease.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 0, 1),
    postEnd.clone().sub(postStart).normalize()
  );
  seatG.add(postGrease);
  // Viton seatpost wedge weather seal + dual M6 wedge clamp bolts w/ washers & Nyloc nuts
  seatG.add(
    createOringSealRing({
      radius: 0.0168,
      tubeR: 0.0011,
      pos: [seatTowerTop[0], seatTowerTop[1] + 0.026, 0],
      axis: [postEnd.x - postStart.x, postEnd.y - postStart.y, 0],
      name: 'r13_seatpost_entry_oring',
    })
  );
  [-0.016, 0.016].forEach((bz) => {
    seatG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [seatTowerTop[0] - 0.022, seatTowerTop[1] + 0.018, bz],
        axis: [0, 0, bz > 0 ? 1 : -1],
        lengthMm: 22,
        withWasher: true,
        withNylocNut: true,
        name: `r13_seat_wedge_bolt_${bz > 0 ? 'r' : 'l'}`,
      })
    );
  });

  // Machined rail cradle + twin titanium rails + standardized M6 rail clamp bolt
  const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.018, 0.038), cm.darkHub);
  cradle.position.set(seatTop[0], seatTop[1] + 0.008, 0);
  seatG.add(cradle);
  seatG.add(
    createStandardFastenerBolt({
      size: 'M6',
      pos: [seatTop[0], seatTop[1] - 0.001, 0],
      axis: [0, -1, 0],
      lengthMm: 18,
      withWasher: true,
      name: 'r13_saddle_cradle_bolt',
    })
  );

  [-0.016, 0.016].forEach((z) => {
    seatG.add(
      createTubeBetween(
        [seatAnchor[0] - 0.072, seatTop[1] + 0.018, z],
        [seatAnchor[0] + 0.068, seatTop[1] + 0.018, z * 0.85],
        0.0034,
        silverBoltMat,
        8,
        true
      )
    );
  });

  // Sculpted split-nose TT/triathlon saddle with twin aero relief lobes
  const wingShape = new THREE.Shape();
  wingShape.moveTo(seatAnchor[0] - 0.118, seatAnchor[1] - 0.004);
  wingShape.quadraticCurveTo(seatAnchor[0] - 0.065, seatAnchor[1] + 0.004, seatAnchor[0] + 0.01, seatAnchor[1] - 0.001);
  wingShape.quadraticCurveTo(seatAnchor[0] + 0.088, seatAnchor[1] - 0.004, seatAnchor[0] + 0.118, seatAnchor[1] - 0.01);
  wingShape.lineTo(seatAnchor[0] + 0.108, seatAnchor[1] - 0.022);
  wingShape.lineTo(seatAnchor[0] - 0.106, seatAnchor[1] - 0.02);
  wingShape.closePath();
  [-0.026, 0.026].forEach((z) => {
    const lobe = makeExtrudedCenterZ(wingShape, 0.04, 0.0055, m.seatLeather, 12);
    lobe.position.z = z;
    seatG.add(lobe);
  });

  // Rear saddle bridge connecting split wings cleanly
  const saddleBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.056, 0.016, 0.088),
    m.seatLeather
  );
  saddleBridge.position.set(seatAnchor[0] - 0.078, seatAnchor[1] - 0.008, 0);
  seatG.add(saddleBridge);

  // Subtle matte-orange under-tail trim accent
  const tailStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.004, 0.056),
    matteOrangeMat
  );
  tailStripe.position.set(seatAnchor[0] - 0.088, seatAnchor[1] - 0.017, 0);
  tailStripe.userData.isNonSolidHelper = true;
  seatG.add(tailStripe);

  ctx.registerPart(
    'r13_seat',
    'Bladed Carbon Seatpost & Split-Nose Saddle',
    'Bodywork',
    'Proprietary airfoil carbon seatpost with wedge tower clamp, titanium rails, and split-nose aero triathlon saddle.',
    seatG,
    [-0.14, 0.34, 0],
    {
      r13_frame: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
    }
  );

  // =========================================================================
  // 6. AERO TT WING BASEBAR, ORANGE-PIPED FOREARM PADS & SKI-BEND EXTENSIONS
  // =========================================================================
  const barsG = new THREE.Group();

  // Integrated bayonet aero stem fairing from headTop [0.315, 0.798] -> barClamp [0.415, 0.782]
  barsG.add(
    createTubeBetween(
      [headTop[0], headTop[1] - 0.014, 0],
      barClamp,
      0.018,
      carbonBeamMat,
      14,
      true
    )
  );
  const stemShape = new THREE.Shape();
  stemShape.moveTo(headTop[0] - 0.016, headTop[1] - 0.02);
  stemShape.lineTo(headTop[0] - 0.016, headTop[1] + 0.006);
  stemShape.quadraticCurveTo(barClamp[0] - 0.03, barClamp[1] + 0.018, barClamp[0] + 0.018, barClamp[1] + 0.008);
  stemShape.lineTo(barClamp[0] + 0.018, barClamp[1] - 0.024);
  stemShape.closePath();
  barsG.add(makeExtrudedCenterZ(stemShape, 0.042, 0.0035, carbonBeamMat, 14));
  // Standardized M6 stem steerer pinch bolts w/ washers & Nyloc nuts
  [-0.021, 0.021].forEach((bz) => {
    barsG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [0.324, 0.786, bz],
        axis: [0, 0, bz > 0 ? 1 : -1],
        lengthMm: 22,
        withWasher: true,
        withNylocNut: true,
        name: `r13_stem_pinch_bolt_${bz > 0 ? 'r' : 'l'}`,
      })
    );
  });

  // Swept curved carbon airfoil wing basebar (410 mm span)
  const wingCurve = createCurvedTube(
    [
      [0.016, 0, -0.205],
      [0.01, 0, -0.105],
      [0, 0, 0],
      [0.01, 0, 0.105],
      [0.016, 0, 0.205],
    ],
    0.012,
    carbonBeamMat,
    28,
    12,
    true
  );
  wingCurve.scale.set(1.42, 0.62, 1.0);
  wingCurve.position.set(barClamp[0] + 0.002, barClamp[1] - 0.014, 0);
  barsG.add(wingCurve);

  // Low-profile pursuit horns, levers, routed hoses, risers, cupped pads & ski-bend extensions
  [-1, 1].forEach((side) => {
    // Forward-pointing pursuit basebar horn & knurled grip
    const hornStart: Vec3Tuple = [barClamp[0] + 0.014, barClamp[1] - 0.014, side * 0.202];
    const hornTip: Vec3Tuple = [barClamp[0] + 0.056, barClamp[1] - 0.006, side * 0.205];
    barsG.add(createTubeBetween(hornStart, hornTip, 0.0125, m.knurledGrip, 10, true));

    // Matte-black forward aero brake lever blade + silver pivot
    const leverPivot: Vec3Tuple = [barClamp[0] + 0.056, barClamp[1] - 0.007, side * 0.205];
    const leverTip: Vec3Tuple = [barClamp[0] + 0.108, barClamp[1] - 0.016, side * 0.2];
    barsG.add(createTubeBetween(leverPivot, leverTip, 0.0052, m.matteBlack, 8, true));

    // Routed brake hose from pursuit lever inboard cleanly into bayonet stem nose grommet
    barsG.add(
      createCableHarness(
        [
          [barClamp[0] + 0.038, barClamp[1] - 0.018, side * 0.194],
          [barClamp[0] + 0.02, barClamp[1] - 0.022, side * 0.115],
          [barClamp[0] - 0.012, barClamp[1] - 0.01, side * 0.024],
        ],
        0.0028,
        m.matteBlack,
        [[barClamp[0] + 0.018, barClamp[1] - 0.022, side * 0.115]],
        cm.darkHub
      )
    );

    // Twin angled carbon riser towers lifting armrest pads & extension clamps
    const padPos = side < 0 ? padAnchorL : padAnchorR;
    const gripPos = side < 0 ? barGripL : barGripR;
    barsG.add(
      createTubeBetween(
        [barClamp[0] - 0.012, barClamp[1] - 0.006, side * 0.088],
        [padPos[0], padPos[1] - 0.008, padPos[2]],
        0.0115,
        carbonBeamMat,
        10,
        true
      )
    );

    // Cross-bridge tying extension clamp solidly to riser tower
    barsG.add(
      createTubeBetween(
        [padPos[0], padPos[1] - 0.01, padPos[2]],
        [padPos[0] + 0.015, padPos[1] - 0.01, side * 0.055],
        0.0095,
        cm.darkHub,
        10,
        true
      )
    );

    // Cupped ergonomic forearm armrest cradle shell + dark charcoal EVA pad + orange trim piping
    const padProfile = new THREE.Shape();
    padProfile.moveTo(-0.036, 0.008);
    padProfile.quadraticCurveTo(-0.026, -0.008, 0, -0.009);
    padProfile.quadraticCurveTo(0.026, -0.008, 0.036, 0.008);
    padProfile.lineTo(0.031, 0.011);
    padProfile.quadraticCurveTo(0.021, -0.002, 0, -0.003);
    padProfile.quadraticCurveTo(-0.021, -0.002, -0.031, 0.011);
    padProfile.closePath();
    const padGeo = new THREE.ExtrudeGeometry(padProfile, {
      depth: 0.094,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.0018,
      bevelSegments: 2,
      curveSegments: 10,
    });
    padGeo.rotateY(Math.PI / 2);
    padGeo.translate(-0.047, 0, 0);
    const padCradle = new THREE.Mesh(padGeo, carbonBeamMat);
    padCradle.position.set(padPos[0], padPos[1] - 0.002, padPos[2]);
    padCradle.castShadow = true;
    barsG.add(padCradle);
    // Standardized M5 aero riser clamp bolt beneath armrest cradle
    barsG.add(
      createStandardFastenerBolt({
        size: 'M5',
        pos: [padPos[0], padPos[1] - 0.012, padPos[2]],
        axis: [0, -1, 0],
        lengthMm: 14,
        withWasher: true,
        name: `r13_aero_riser_bolt_${side > 0 ? 'r' : 'l'}`,
      })
    );

    const evaGeo = new THREE.ExtrudeGeometry(padProfile, {
      depth: 0.086,
      bevelEnabled: true,
      bevelThickness: 0.0015,
      bevelSize: 0.001,
      bevelSegments: 1,
      curveSegments: 10,
    });
    evaGeo.rotateY(Math.PI / 2);
    evaGeo.translate(-0.043, 0, 0);
    evaGeo.scale(1.0, 0.72, 0.9);
    const evaPad = new THREE.Mesh(evaGeo, evaPadMat);
    evaPad.position.set(padPos[0], padPos[1] + 0.004, padPos[2]);
    barsG.add(evaPad);

    const padStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.094, 0.004, 0.0045),
      matteOrangeMat
    );
    padStripe.position.set(padPos[0], padPos[1] + 0.005, padPos[2] + side * 0.035);
    padStripe.userData.isNonSolidHelper = true;
    barsG.add(padStripe);

    // Twin Ø22.2 mm ski-bend aero extensions rising forward to grips
    barsG.add(
      createCurvedTube(
        [
          [padPos[0] - 0.028, padPos[1] - 0.01, side * 0.055],
          [padPos[0] + 0.05, padPos[1] - 0.006, side * 0.055],
          [0.525, 0.822, side * 0.055],
          [0.568, 0.842, side * 0.055],
          gripPos,
        ],
        0.0111,
        carbonBeamMat,
        20,
        10,
        true
      )
    );

    // Knurled extension grip wrap, matte-orange collar & barend micro-shifter tip
    barsG.add(
      createTubeBetween(
        [0.555, 0.836, side * 0.055],
        gripPos,
        0.0132,
        m.knurledGrip,
        10,
        true
      )
    );
    const orangeCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0145, 0.0145, 0.008, 12),
      matteOrangeMat
    );
    orangeCollar.position.set(0.555, 0.836, side * 0.055);
    orangeCollar.rotation.z = -1.05;
    orangeCollar.userData.isNonSolidHelper = true;
    barsG.add(orangeCollar);

    const shifterTip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.0105, 0.026, 10),
      silverBoltMat
    );
    shifterTip.position.set(gripPos[0] + 0.01, gripPos[1] + 0.007, side * 0.055);
    shifterTip.rotation.z = -0.92;
    barsG.add(shifterTip);
  });

  // Solid bridge joining riser clamp zone directly to stem barClamp
  barsG.add(
    createTubeBetween(
      [barClamp[0] - 0.012, barClamp[1] - 0.006, -0.095],
      [barClamp[0] - 0.012, barClamp[1] - 0.006, 0.095],
      0.012,
      cm.darkHub,
      10,
      true
    )
  );

  const barsSteerCarrier = wrapPartSteerPivot(ctx, barsG, [0, 0, 0], headBot, steerAxis, 1, 'bars');

  ctx.registerPart(
    'r13_bars',
    'Aero TT Wing Basebar, Forearm Pads & Extensions',
    'Cockpit',
    'Integrated bayonet aero stem, 410 mm carbon wing basebar with pursuit brake levers, orange-piped EVA forearm pads, and Ø22.2 mm ski-bend extensions.',
    barsG,
    [0.24, 0.34, 0],
    {
      r13_frame: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
    }
  );

  // =========================================================================
  // 7. HOLLOW 2×11 AERO CRANKSET (52/36T), STRAIGHT CHAIN & REAR DERAILLEUR
  // =========================================================================
  const dtG = new THREE.Group();
  const isoPitch = 0.0127;
  const ring52Teeth = 52;
  const ring36Teeth = 36;
  const cog14Teeth = 14;
  const r52 = isoPitch / (2 * Math.sin(Math.PI / ring52Teeth)); // 0.10517 m
  const r36 = isoPitch / (2 * Math.sin(Math.PI / ring36Teeth)); // 0.07286 m
  const r14 = isoPitch / (2 * Math.sin(Math.PI / cog14Teeth)); // 0.02854 m
  const chainZ = 0.0462; // Straight 0.0 mm skew onto 14T cog inside 11sp cassette!
  const innerRingZ = 0.039;
  const armOuterZ = 0.068; // 146 mm Q-factor
  const pedalZ = 0.148;
  const crankLen = 0.165;

  const crankSpin = new THREE.Group();
  crankSpin.position.set(bb[0], bb[1], 0);

  // Hollow bottom-bracket spindle
  const spindle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0115, 0.0115, armOuterZ * 2 + 0.014, 14),
    m.steel
  );
  spindle.rotation.x = Math.PI / 2;
  crankSpin.add(spindle);

  // 52T Outer solid-aero beveled chainring + dark machined 4-arm spider face
  const ring52 = new THREE.Mesh(
    buildSprocketGeometry(r52, ring52Teeth, 0.003),
    cm.darkHub
  );
  ring52.position.z = chainZ;
  ring52.castShadow = true;
  crankSpin.add(ring52);

  // Sculpted 4-arm aero chainring guard disc matching the solid matte spider look in photo
  const aeroGuard = new THREE.Mesh(
    new THREE.RingGeometry(0.026, r52 * 0.92, 32),
    carbonBeamMat
  );
  aeroGuard.position.z = chainZ + 0.0022;
  aeroGuard.userData.isNonSolidHelper = true;
  crankSpin.add(aeroGuard);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.024, 0.008), cm.darkHub);
    arm.position.set(Math.cos(a) * 0.056, Math.sin(a) * 0.056, chainZ + 0.004);
    arm.rotation.z = a;
    crankSpin.add(arm);

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.006, 6), silverBoltMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(Math.cos(a) * 0.082, Math.sin(a) * 0.082, chainZ + 0.007);
    bolt.userData.isNonSolidHelper = true;
    crankSpin.add(bolt);
  }

  // 36T Inner compact chainring
  const ring36 = new THREE.Mesh(
    buildSprocketGeometry(r36, ring36Teeth, 0.0026),
    cm.satinSilver
  );
  ring36.position.z = innerRingZ;
  crankSpin.add(ring36);

  // Sculpted hollow tapered crank arms + clipless aero road pedals
  const pedalPivots: THREE.Group[] = [];
  const makeCrankArmGeo = (side: 1 | -1) => {
    const s = new THREE.Shape();
    const y0 = side * -0.018;
    const y1 = side * (crankLen * 0.96);
    const w0 = 0.02;
    const w1 = 0.0125;
    s.moveTo(-w0, y0);
    s.quadraticCurveTo(-w0 * 1.05, y1 * 0.45, -w1, y1);
    s.quadraticCurveTo(0, y1 + side * 0.01, w1, y1);
    s.quadraticCurveTo(w0 * 1.05, y1 * 0.45, w0, y0);
    s.quadraticCurveTo(0, y0 - side * 0.008, -w0, y0);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.01,
      bevelEnabled: true,
      bevelThickness: 0.0025,
      bevelSize: 0.002,
      bevelSegments: 2,
      curveSegments: 10,
    });
    geo.translate(0, 0, -0.005);
    return geo;
  };
  [1, -1].forEach((side) => {
    const arm = new THREE.Mesh(makeCrankArmGeo(side as 1 | -1), carbonBeamMat);
    arm.position.z = side * armOuterZ;
    arm.castShadow = true;
    crankSpin.add(arm);

    const flute = new THREE.Mesh(new THREE.BoxGeometry(0.012, crankLen * 0.62, 0.003), cm.darkHub);
    flute.position.set(0, side * (crankLen * 0.46), side * (armOuterZ + 0.0072));
    flute.userData.isNonSolidHelper = true;
    crankSpin.add(flute);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.018, 12), cm.darkHub);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(0, 0, side * armOuterZ);
    crankSpin.add(cap);

    const pSpindle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0048, 0.0048, Math.abs(pedalZ - armOuterZ) + 0.012, 8),
      m.steel
    );
    pSpindle.rotation.x = Math.PI / 2;
    pSpindle.position.set(0, side * (crankLen * 0.9), side * ((armOuterZ + pedalZ) * 0.5));
    crankSpin.add(pSpindle);

    const pPivot = new THREE.Group();
    pPivot.position.set(0, side * (crankLen * 0.9), side * pedalZ);
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.012, 0.056), cm.darkHub);
    pBody.castShadow = true;
    pPivot.add(pBody);
    crankSpin.add(pPivot);
    pedalPivots.push(pPivot);
  });

  dtG.add(crankSpin);
  ctx.setCrankSpin(crankSpin);
  pedalPivots.forEach((p) => ctx.addPedalCounter(p));

  // Gold/silver ISO 12.70 mm instanced roller chain (52T -> 14T straight aero chainline!)
  const chainLoop = createRollerChainLoop(
    bb,
    rearAxle,
    r52,
    r14,
    chainZ,
    cm.satinSilver,
    cm.goldChain,
    {
      skipFrontSprocket: true,
      skipRearSprocket: true,
      animatedCtx: ctx,
      frontTeeth: ring52Teeth,
      rearTeeth: cog14Teeth,
    }
  );
  dtG.add(chainLoop);

  // Sculpted aero rear derailleur mounted directly on right rear dropout hanger
  const rdG = new THREE.Group();
  rdG.add(
    createTubeBetween(
      [rearAxle[0], rearAxle[1] - 0.032, 0.07],
      [rearAxle[0] + 0.01, rearAxle[1] - 0.056, chainZ + 0.008],
      0.0085,
      cm.darkHub,
      10,
      true
    )
  );
  const rdBody = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, 0.022), carbonBeamMat);
  rdBody.position.set(rearAxle[0] + 0.012, rearAxle[1] - 0.058, chainZ + 0.008);
  rdG.add(rdBody);

  // Carbon pulley cage holding 11T guide pulley + 13T tension pulley
  const cagePlate = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.072, 0.004), carbonBeamMat);
  cagePlate.position.set(rearAxle[0] + 0.014, rearAxle[1] - 0.095, chainZ + 0.011);
  cagePlate.rotation.z = 0.22;
  rdG.add(cagePlate);

  [
    [rearAxle[0] + 0.008, rearAxle[1] - 0.068, 0.019],
    [rearAxle[0] + 0.02, rearAxle[1] - 0.122, 0.023],
  ].forEach(([px, py, pr]) => {
    const pulley = new THREE.Mesh(
      new THREE.CylinderGeometry(pr, pr, 0.006, 12),
      cm.darkHub
    );
    pulley.rotation.x = Math.PI / 2;
    pulley.position.set(px, py, chainZ);
    rdG.add(pulley);
    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, 0.01, 6),
      silverBoltMat
    );
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(px, py, chainZ + 0.006);
    bolt.userData.isNonSolidHelper = true;
    rdG.add(bolt);
  });
  dtG.add(rdG);

  registerLabelAnchor(ctx, {
    id: 'r13_lbl_crank',
    partId: 'r13_drivetrain',
    label: '52/36T Hollow Aero Crankset',
    detail: '165 mm tapered hollow arms with aero outer spider guard & clipless pedals',
    category: 'Drivetrain',
    targetObject: crankSpin,
    localOffset: [0.06, -0.06, armOuterZ],
    leaderDir: [0.6, -0.6, 0.5],
  });
  registerLabelAnchor(ctx, {
    id: 'r13_lbl_rd',
    partId: 'r13_drivetrain',
    label: 'Aero Rear Derailleur',
    detail: 'Carbon-cage 11-speed derailleur with 11T/13T pulleys & straight chainline',
    category: 'Drivetrain',
    targetObject: rdG,
    localOffset: [rearAxle[0] + 0.014, rearAxle[1] - 0.095, chainZ + 0.014],
    leaderDir: [0.2, -0.9, 0.4],
  });

  ctx.registerPart(
    'r13_drivetrain',
    'Hollow 2× Aero Crankset (52/36T) & 11sp Drive',
    'Drivetrain',
    'Sculpted hollow 2×11 aero crankset (52/36T chainrings, 165 mm arms), straight gold/silver ISO 12.70 mm roller chain, and carbon-cage rear derailleur.',
    dtG,
    [-0.08, -0.22, 0.3],
    {
      r13_frame: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
      r13_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
    }
  );

  // =========================================================================
  // 8. SPK-LED-C1 FLUSH LIGHTING, SEQUENTIAL TURN SIGNALS & 3-FT LASER LANE
  // =========================================================================
  buildRoadLaserAndLedDemo(ctx, {
    barsGroup: barsSteerCarrier,
    barGripLeft: barGripL,
    barGripRight: barGripR,
    frontWheelSpin: fwSpin,
    rearWheelSpin: rwSpin,
    wheelOuterR: 0.345,
    rearAxleX: rearAxle[0],
    tailSurfaceX: -0.318,
    mountHeightM: 0.792,
    bezelMat: m.matteBlack,
    darkAlloyMat: cm.darkHub,
    silverMat: silverBoltMat,
    ledDiffuserMat: m.ledDiffuser,
    redReflectorMat: m.redReflector,
  });
}
