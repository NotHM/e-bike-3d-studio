import * as THREE from 'three';
import {
  attachHeadlightBeam,
  buildSprocketGeometry,
  createCableHarness,
  createCurvedTube,
  createHydraulicCaliper,
  createRollerChainLoop,
  createTubeBetween,
  registerCompartmentSubgroup,
  registerLabelAnchor,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';
import {
  createClassicMaterials,
  createClassicRoadSaddle,
  createClassicRoadWheel,
  createLugCollar,
} from '../modules/classicRoadModules';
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
 * Model 11 — Long-John Cargo (Pure Non-Electric Classic Front-Loader Pedal Bike)
 *
 * Brushed raw-alloy lugged chromoly frame with anodized violet CNC lock-lugs,
 * 20-slat tubular aluminum forward cargo deck, under-deck indirect steering linkage,
 * 700c deep-V rear / 20" deep-V front road wheels, anodized violet track chainring,
 * gold ISO 12.70 mm roller chain, and retractable center double-leg cargo kickstand.
 */
export function buildCargoFrontClassic(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const cm = createClassicMaterials(m);

  // Authoritative frame nodes (exact match to BIKE_FRAME_SPECS.cargo_front_11)
  const rearAxle: Vec3Tuple = [-1.055, 0.345, 0];
  const frontAxle: Vec3Tuple = [0.805, 0.255, 0];
  const bb: Vec3Tuple = [-0.635, 0.285, 0];
  const seatJunc: Vec3Tuple = [-0.769, 0.751, 0];
  const seatMastTop: Vec3Tuple = [-0.802, 0.867, 0];
  const rearHeadTop: Vec3Tuple = [-0.228, 0.828, 0];
  const rearHeadBot: Vec3Tuple = [-0.149, 0.57, 0];
  const rearHeadUpper: Vec3Tuple = [-0.21, 0.768, 0];
  const rearHeadLower: Vec3Tuple = [-0.162, 0.612, 0];
  // Raised cleanly above 20" front tire (outerR = 255mm -> top y = 0.510m; crown sits +24mm clear)
  const frontHeadTop: Vec3Tuple = [0.705, 0.66, 0];
  const frontHeadBot: Vec3Tuple = [0.735, 0.562, 0];

  const cargoHalfW = 0.195;
  const cargoRearX = -0.115;
  // Shortened cargo bed front to 0.508 so 20" front wheel clears header & struts across full lock
  const cargoFrontX = 0.508;
  const cargoRearY = 0.375;
  const cargoFrontY = 0.365;

  const rearSteerAxis: Vec3Tuple = [
    rearHeadTop[0] - rearHeadBot[0],
    rearHeadTop[1] - rearHeadBot[1],
    0,
  ];
  const frontSteerAxis: Vec3Tuple = [
    frontHeadTop[0] - frontHeadBot[0],
    frontHeadTop[1] - frontHeadBot[1],
    0,
  ];

  // =========================================================================
  // 1. LUGGED CHROMOLY FRONT-LOADER MAIN FRAME & SLATTED CARGO DECK
  // =========================================================================
  const frameG = new THREE.Group();

  // Rear steering column (270 mm) + anodized violet lock-lug cups + upper/lower headset bearings
  frameG.add(createTubeBetween(rearHeadBot, rearHeadTop, 0.022, cm.brushedAlloy, 16, true));
  frameG.add(createLugCollar(rearHeadTop, rearSteerAxis, 0.0255, 0.022, cm.violetLug));
  frameG.add(createLugCollar(rearHeadBot, rearSteerAxis, 0.0255, 0.022, cm.violetLug));
  const rHtDirNorm = new THREE.Vector3(...rearSteerAxis).normalize();
  const zToRearHt = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), rHtDirNorm);
  [
    { p: rearHeadTop, sign: 1, seal: 0x1d4ed8, gr: 0x2b74b8, tag: 'upper' },
    { p: rearHeadBot, sign: -1, seal: 0xd95f18, gr: 0xc88b2e, tag: 'lower' },
  ].forEach(({ p, sign, seal, gr, tag }) => {
    const brg = createPrecisionBallBearing({
      outerR: 0.0235,
      innerR: 0.0155,
      width: 0.0052,
      sealColor: seal,
      showGrease: true,
      greaseColor: gr,
      name: `c11_rear_headset_${tag}`,
    });
    brg.position.set(p[0] + rHtDirNorm.x * sign * 0.015, p[1] + rHtDirNorm.y * sign * 0.015, 0);
    brg.quaternion.copy(zToRearHt);
    frameG.add(brg);
  });
  // Internal rear headtube bearing sleeve collar (with Viton O-ring) + lower cup Viton seal
  frameG.add(
    createTubeInternalSleeveCollar({
      pos: [
        rearHeadTop[0] - rHtDirNorm.x * 0.015,
        rearHeadTop[1] - rHtDirNorm.y * 0.015,
        0,
      ],
      axis: rearSteerAxis,
      outerR: 0.0224,
      innerR: 0.0156,
      length: 0.022,
      withOring: true,
      name: 'c11_rear_headtube_sleeve_collar',
    })
  );
  frameG.add(
    createOringSealRing({
      radius: 0.0242,
      tubeR: 0.0012,
      pos: [
        rearHeadBot[0] + rHtDirNorm.x * 0.012,
        rearHeadBot[1] + rHtDirNorm.y * 0.012,
        0,
      ],
      axis: rearSteerAxis,
      name: 'c11_rear_headset_lower_oring',
    })
  );
  // Dual-bore rear headtube entry grommet + lower hose exit grommet
  frameG.add(
    createInternalRoutingGrommet({
      pos: [-0.1885, 0.699, -0.022],
      normal: [0, 0, -1],
      tangent: [rHtDirNorm.x, rHtDirNorm.y, 0],
      boreCount: 2,
      withSleeve: true,
      label: 'c11_grommet_rht_entry',
    })
  );
  frameG.add(
    createInternalRoutingGrommet({
      pos: [-0.1688, 0.6345, -0.022],
      normal: [-0.25, 0, -0.97],
      tangent: [rHtDirNorm.x, rHtDirNorm.y, 0],
      boreCount: 1,
      withSleeve: true,
      label: 'c11_grommet_rht_exit',
    })
  );

  // Front cargo headtube (103 mm) + anodized violet lock-lug cups + upper/lower pivot bearings
  frameG.add(createTubeBetween(frontHeadBot, frontHeadTop, 0.021, cm.brushedAlloy, 16, true));
  frameG.add(createLugCollar(frontHeadTop, frontSteerAxis, 0.0245, 0.018, cm.violetLug));
  frameG.add(createLugCollar(frontHeadBot, frontSteerAxis, 0.0245, 0.018, cm.violetLug));
  const fHtDirNorm = new THREE.Vector3(...frontSteerAxis).normalize();
  const zToFrontHt = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), fHtDirNorm);
  [
    { p: frontHeadTop, sign: 1, seal: 0x1d4ed8, gr: 0x2b74b8, tag: 'upper' },
    { p: frontHeadBot, sign: -1, seal: 0xd95f18, gr: 0xc88b2e, tag: 'lower' },
  ].forEach(({ p, sign, seal, gr, tag }) => {
    const brg = createPrecisionBallBearing({
      outerR: 0.0225,
      innerR: 0.015,
      width: 0.005,
      sealColor: seal,
      showGrease: true,
      greaseColor: gr,
      name: `c11_front_headset_${tag}`,
    });
    brg.position.set(p[0] + fHtDirNorm.x * sign * 0.013, p[1] + fHtDirNorm.y * sign * 0.013, 0);
    brg.quaternion.copy(zToFrontHt);
    frameG.add(brg);
  });
  // Internal front cargo headtube sleeve collar (with Viton O-ring) + lower cup Viton seal + exit grommet
  frameG.add(
    createTubeInternalSleeveCollar({
      pos: [
        frontHeadTop[0] - fHtDirNorm.x * 0.015,
        frontHeadTop[1] - fHtDirNorm.y * 0.015,
        0,
      ],
      axis: frontSteerAxis,
      outerR: 0.0214,
      innerR: 0.015,
      length: 0.018,
      withOring: true,
      name: 'c11_front_headtube_sleeve_collar',
    })
  );
  frameG.add(
    createOringSealRing({
      radius: 0.0232,
      tubeR: 0.0012,
      pos: [
        frontHeadBot[0] + fHtDirNorm.x * 0.0105,
        frontHeadBot[1] + fHtDirNorm.y * 0.0105,
        0,
      ],
      axis: frontSteerAxis,
      name: 'c11_front_headset_lower_oring',
    })
  );
  frameG.add(
    createInternalRoutingGrommet({
      pos: [0.7262, 0.5894, -0.021],
      normal: [-0.2, 0, -0.98],
      tangent: [fHtDirNorm.x, fHtDirNorm.y, 0],
      boreCount: 1,
      withSleeve: true,
      label: 'c11_grommet_fht_exit',
    })
  );

  // Main rear diamond: horizontal top tube (560 mm), downtube (576 mm), seat tube + mast (605 mm)
  frameG.add(createTubeBetween(seatJunc, rearHeadUpper, 0.017, cm.brushedAlloy, 14, true));
  frameG.add(createTubeBetween(rearHeadLower, bb, 0.0195, cm.brushedAlloy, 14, true));
  frameG.add(createTubeBetween(bb, seatMastTop, 0.017, cm.brushedAlloy, 14, true));

  // Seat cluster & top-tube violet lock-lug accent collars
  const seatAxis: Vec3Tuple = [seatMastTop[0] - bb[0], seatMastTop[1] - bb[1], 0];
  frameG.add(createLugCollar(seatJunc, seatAxis, 0.0205, 0.028, cm.violetLug));
  frameG.add(createLugCollar([-0.228, 0.768, 0], [1, 0.03, 0], 0.0202, 0.024, cm.violetLug));

  // Threaded 68mm BSA Bottom Bracket shell
  const bbShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.072, 20),
    cm.brushedAlloy
  );
  bbShell.rotation.x = Math.PI / 2;
  bbShell.position.set(bb[0], bb[1], 0);
  bbShell.castShadow = true;
  frameG.add(bbShell);

  [-0.037, 0.037].forEach((z) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.0255, 0.0255, 0.008, 18), cm.violetLug);
    cup.rotation.x = Math.PI / 2;
    cup.position.set(bb[0], bb[1], z);
    frameG.add(cup);

    const bbBrg = createPrecisionBallBearing({
      outerR: 0.0205,
      innerR: 0.012,
      width: 0.0044,
      sealColor: 0xd95f18,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: `c11_bb_bearing_${z > 0 ? 'drive' : 'nondrive'}`,
    });
    bbBrg.position.set(bb[0], bb[1], z + (z > 0 ? 0.0028 : -0.0028));
    frameG.add(bbBrg);
  });
  // Internal BB bearing sleeve collar (with drive-side Viton O-ring) + cup-seam Viton seals
  frameG.add(
    createTubeInternalSleeveCollar({
      pos: [bb[0], bb[1], 0],
      axis: [0, 0, 1],
      outerR: 0.0245,
      innerR: 0.0128,
      length: 0.064,
      withOring: true,
      name: 'c11_bb_sleeve_collar',
    })
  );
  frameG.add(
    createOringSealRing({
      radius: 0.0252,
      tubeR: 0.0012,
      pos: [bb[0], bb[1], -0.0325],
      axis: [0, 0, 1],
      name: 'c11_bb_nondrive_oring',
    })
  );
  frameG.add(
    createOringSealRing({
      radius: 0.0218,
      tubeR: 0.0011,
      pos: [bb[0], bb[1], 0.0415],
      axis: [0, 0, 1],
      name: 'c11_bb_drive_oring',
    })
  );

  // Paired Chainstays (424 mm), Paired Seatstays (475 mm) & Violet Rear Dropouts
  [-1, 1].forEach((side) => {
    const zDrop = side * 0.066;
    frameG.add(
      createTubeBetween(
        [bb[0], bb[1] - 0.004, side * 0.028],
        [rearAxle[0], rearAxle[1], zDrop],
        0.0105,
        cm.brushedAlloy,
        12,
        true
      )
    );
    frameG.add(
      createTubeBetween(
        [seatJunc[0], seatJunc[1] - 0.01, side * 0.016],
        [rearAxle[0], rearAxle[1], zDrop],
        0.0085,
        cm.brushedAlloy,
        10,
        true
      )
    );

    const dropout = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.034, 0.009), cm.violetLug);
    dropout.position.set(rearAxle[0] + 0.006, rearAxle[1], zDrop);
    dropout.castShadow = true;
    frameG.add(dropout);
  });

  // Rear seatstay & chainstay bridges (mathematically cleared >=26mm outside 700c tire outerR=341mm)
  frameG.add(createTubeBetween([-0.84, 0.662, -0.028], [-0.84, 0.662, 0.028], 0.007, cm.brushedAlloy, 8, false));
  frameG.add(createTubeBetween([-0.692, 0.292, -0.034], [-0.692, 0.292, 0.034], 0.008, cm.brushedAlloy, 8, false));
  // Chainstay internal brake/shift routing entry & rear exit grommets
  frameG.add(
    createInternalRoutingGrommet({
      pos: [-0.7022, 0.2912, -0.0445],
      normal: [0, 0.35, -0.94],
      tangent: [-1, 0.15, 0],
      boreCount: 1,
      withSleeve: true,
      label: 'c11_grommet_cs_entry',
    })
  );
  frameG.add(
    createInternalRoutingGrommet({
      pos: [-0.9206, 0.3313, -0.0618],
      normal: [0, 0.65, -0.76],
      tangent: [-1, 0.15, 0],
      boreCount: 2,
      withSleeve: true,
      label: 'c11_grommet_cs_exit',
    })
  );

  // Rear left hydraulic disc brake caliper aligned exact radial/axial to 156mm rotor (z = -0.0487, r = 0.0695)
  const rearRotorZ = -0.116 * 0.42;
  const rearCalDX = 0.053;
  const rearCalDY = 0.045;
  frameG.add(
    createTubeBetween(
      [-0.955, 0.355, -0.062],
      [rearAxle[0] + rearCalDX, rearAxle[1] + rearCalDY - 0.012, rearRotorZ - 0.008],
      0.0055,
      cm.violetLug,
      8,
      false
    )
  );
  frameG.add(
    createTubeBetween(
      [-0.995, 0.415, -0.056],
      [rearAxle[0] + rearCalDX - 0.014, rearAxle[1] + rearCalDY + 0.008, rearRotorZ - 0.008],
      0.005,
      cm.violetLug,
      8,
      false
    )
  );
  const rearCaliper = createHydraulicCaliper(m.matteBlack, cm.violetLug);
  rearCaliper.position.set(rearAxle[0] + rearCalDX, rearAxle[1] + rearCalDY, rearRotorZ);
  rearCaliper.rotation.z = Math.atan2(rearCalDY, rearCalDX) - Math.PI / 2;
  frameG.add(rearCaliper);

  const rearPads = createFrictionBrakePadPair({
    radius: 0.078,
    thickness: 0.004,
    angleRad: Math.atan2(rearCalDY, rearCalDX),
    sideZ: rearRotorZ,
    name: 'c11_rear_brake_pads',
  });
  rearPads.position.set(rearAxle[0], rearAxle[1], rearRotorZ);
  frameG.add(rearPads);
  // Standardized M5 rear hydraulic caliper mount bolts
  [
    [rearAxle[0] + rearCalDX, rearAxle[1] + rearCalDY - 0.012, rearRotorZ - 0.012],
    [rearAxle[0] + rearCalDX - 0.014, rearAxle[1] + rearCalDY + 0.008, rearRotorZ - 0.012],
  ].forEach((bPos, idx) => {
    frameG.add(
      createStandardFastenerBolt({
        size: 'M5',
        pos: bPos as Vec3Tuple,
        axis: [0, 0, -1],
        lengthMm: 14,
        withWasher: true,
        name: `c11_rear_caliper_bolt_${idx}`,
      })
    );
  });

  // Rear hydraulic brake hose routed from cockpit downtube under cargo rail to rear caliper
  frameG.add(
    createCableHarness(
      [
        [-0.195, 0.695, -0.028],
        [-0.14, 0.48, -0.06],
        [-0.24, 0.35, -0.058],
        [-0.635, 0.275, -0.056],
        [-0.92, 0.338, -0.064],
        [rearAxle[0] + 0.0801, rearAxle[1] + 0.0509, rearRotorZ],
      ],
      0.0032,
      m.matteBlack,
      [
        [-0.24, 0.35, -0.058],
        [-0.635, 0.275, -0.056],
      ],
      cm.violetLug
    )
  );
  // Front hydraulic brake hose routed under deck left rail up into raised front headtube exit grommet
  frameG.add(
    createCableHarness(
      [
        [-0.195, 0.695, -0.036],
        [-0.12, 0.362, -0.175],
        [0.2, 0.354, -0.175],
        [0.49, 0.352, -0.165],
        [0.64, 0.49, -0.095],
        [0.722, 0.588, -0.028],
      ],
      0.0032,
      m.matteBlack,
      [
        [0.08, 0.356, -0.175],
        [0.36, 0.352, -0.172],
      ],
      cm.violetLug
    )
  );

  // Twin-Rail Forward Long-John Cargo Cradle & Triangulated Truss Stays
  const frontMidNode: Vec3Tuple = [0.72, 0.612, 0];
  [-1, 1].forEach((side) => {
    const zRail = side * cargoHalfW;
    const pRear: Vec3Tuple = [cargoRearX, cargoRearY, zRail];
    const pFront: Vec3Tuple = [cargoFrontX, cargoFrontY, zRail];

    // Main horizontal cargo deck side rails (668 mm)
    frameG.add(createTubeBetween(pRear, pFront, 0.014, cm.brushedAlloy, 12, true));

    // Lower root rail from BB out to rear cargo deck corner (576 mm)
    frameG.add(
      createTubeBetween([bb[0], bb[1] - 0.005, side * 0.028], pRear, 0.0135, cm.brushedAlloy, 12, true)
    );
    // Secondary triangulated lower root rail from downtube mid into rear cargo rail
    frameG.add(
      createTubeBetween([-0.37, 0.468, side * 0.018], pRear, 0.011, cm.brushedAlloy, 10, false)
    );

    // Steering column twin gusset braces (272 mm) dropping cleanly onto the cargo side rail
    frameG.add(
      createTubeBetween(
        [-0.178, 0.658, side * 0.016],
        [cargoRearX + 0.125, cargoRearY - 0.002, zRail],
        0.011,
        cm.brushedAlloy,
        10,
        false
      )
    );
    frameG.add(
      createTubeBetween(
        [rearHeadBot[0], rearHeadBot[1] + 0.008, side * 0.016],
        pRear,
        0.0115,
        cm.brushedAlloy,
        10,
        false
      )
    );

    // Front head-tube converging support struts (clean mitered weld into headtube, zero protruding end balls)
    frameG.add(
      createTubeBetween(
        pFront,
        [frontMidNode[0], frontMidNode[1] + 0.014, side * 0.012],
        0.012,
        cm.brushedAlloy,
        10,
        false
      )
    );
    frameG.add(
      createTubeBetween(
        [cargoFrontX - 0.08, cargoFrontY, zRail],
        [frontHeadBot[0] - 0.004, frontHeadBot[1] + 0.016, side * 0.012],
        0.011,
        cm.brushedAlloy,
        10,
        false
      )
    );
  });

  // Under-deck longitudinal stringers & central keel stiffening spine
  [-0.085, 0.085].forEach((z) => {
    frameG.add(
      createTubeBetween([cargoRearX, cargoRearY - 0.011, z], [cargoFrontX, cargoFrontY - 0.011, z], 0.008, cm.brushedAlloy, 8, false)
    );
  });

  // 20 Slatted Brushed-Alloy Cargo Deck Cross-Bars spanning cleanly between left & right rails
  const slatCount = 20;
  const slatGeo = new THREE.CylinderGeometry(0.0085, 0.0085, cargoHalfW * 2, 10);
  slatGeo.rotateX(Math.PI / 2);
  const slatInst = new THREE.InstancedMesh(slatGeo, cm.satinSilver, slatCount);
  slatInst.castShadow = true;
  slatInst.receiveShadow = true;
  slatInst.userData.isNonSolidHelper = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < slatCount; i++) {
    const t = i / (slatCount - 1);
    const sx = cargoRearX + 0.018 + t * (cargoFrontX - cargoRearX - 0.036);
    const sy = cargoRearY + t * (cargoFrontY - cargoRearY) + 0.004;
    dummy.position.set(sx, sy, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    slatInst.setMatrixAt(i, dummy.matrix);
  }
  slatInst.instanceMatrix.needsUpdate = true;
  slatInst.computeBoundingSphere();
  frameG.add(slatInst);

  // Structural deck cross-ties welding left/right rails solid across the cargo bay
  for (const sx of [0.08, 0.22, 0.38]) {
    const t = (sx - cargoRearX) / (cargoFrontX - cargoRearX);
    const sy = cargoRearY + t * (cargoFrontY - cargoRearY);
    frameG.add(createTubeBetween([sx, sy, -cargoHalfW], [sx, sy, cargoHalfW], 0.0085, cm.brushedAlloy, 8, false));
  }

  // Solid front & rear deck header crossbars
  frameG.add(createTubeBetween([cargoRearX, cargoRearY, -cargoHalfW], [cargoRearX, cargoRearY, cargoHalfW], 0.013, cm.brushedAlloy, 10, true));
  frameG.add(createTubeBetween([cargoFrontX, cargoFrontY, -cargoHalfW], [cargoFrontX, cargoFrontY, cargoHalfW], 0.013, cm.brushedAlloy, 10, true));

  // Cargo keel rail internal brake hose entry/exit grommets
  frameG.add(
    createInternalRoutingGrommet({
      pos: [-0.04, 0.3639, -0.1851],
      normal: [0, -0.71, 0.71],
      tangent: [1, -0.016, 0],
      boreCount: 1,
      withSleeve: true,
      label: 'c11_grommet_keel_rear',
    })
  );
  frameG.add(
    createInternalRoutingGrommet({
      pos: [0.44, 0.3562, -0.1851],
      normal: [0, -0.71, 0.71],
      tangent: [1, -0.016, 0],
      boreCount: 1,
      withSleeve: true,
      label: 'c11_grommet_keel_front',
    })
  );

  // Standardized M5 deck rail corner fasteners
  [
    [cargoRearX + 0.018, cargoRearY + 0.013, -cargoHalfW],
    [cargoRearX + 0.018, cargoRearY + 0.013, cargoHalfW],
    [cargoFrontX - 0.018, cargoFrontY + 0.013, -cargoHalfW],
    [cargoFrontX - 0.018, cargoFrontY + 0.013, cargoHalfW],
  ].forEach((bPos, idx) => {
    frameG.add(
      createStandardFastenerBolt({
        size: 'M5',
        pos: bPos as Vec3Tuple,
        axis: [0, 1, 0],
        lengthMm: 12,
        withWasher: true,
        name: `c11_deck_bolt_${idx}`,
      })
    );
  });

  // 4 Anodized Violet Tie-Down Anchor Rings interpolated cleanly to deck slope
  for (const sx of [cargoRearX + 0.06, cargoFrontX - 0.06]) {
    const tRing = (sx - cargoRearX) / (cargoFrontX - cargoRearX);
    const syRing = cargoRearY + tRing * (cargoFrontY - cargoRearY) - 0.004;
    for (const sz of [-cargoHalfW - 0.009, cargoHalfW + 0.009]) {
      const eye = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0028, 6, 12), cm.violetLug);
      eye.rotation.x = Math.PI / 2;
      eye.position.set(sx, syRing, sz);
      eye.userData.isNonSolidHelper = true;
      frameG.add(eye);
    }
  }

  // Retractable Center Double-Leg Cargo Kickstand (openRatio 0 = tucked cleanly; 1 = foot flush at y = 0.000)
  const standPivot = new THREE.Group();
  standPivot.position.set(0.22, 0.348, 0);
  const standAxle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, 0.24, 12),
    cm.violetLug
  );
  standAxle.rotation.x = Math.PI / 2;
  standPivot.add(standAxle);
  [-1, 1].forEach((side) => {
    // At 83 deg deployment, leg length 0.326m puts rubber footpad bottom flush at y = 0.000
    standPivot.add(
      createTubeBetween([0, 0, side * 0.1], [-0.326, -0.016, side * 0.17], 0.0085, m.matteBlack, 10, true)
    );
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.028), m.tireRubber);
    foot.position.set(-0.328, -0.016, side * 0.17);
    standPivot.add(foot);
  });
  standPivot.add(createTubeBetween([-0.25, -0.012, -0.15], [-0.25, -0.012, 0.15], 0.0065, m.matteBlack, 8, true));
  [-0.1, 0.1].forEach((sz, idx) => {
    standPivot.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [0, 0.011, sz],
        axis: [0, 1, 0],
        lengthMm: 24,
        withWasher: true,
        withNylocNut: true,
        name: `c11_kickstand_pivot_bolt_${idx}`,
      })
    );
  });
  frameG.add(standPivot);

  registerCompartmentSubgroup(ctx, {
    id: 'c11_kickstand',
    partId: 'c11_frame',
    label: 'Center Cargo Kickstand',
    group: standPivot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, 1],
    maxAngleDeg: 83,
    motionType: 'hinge',
  });

  // Animated Under-Deck Indirect Steering Tie-Rod Linkage (clears rear deck header x = -0.115!)
  // Rear drop clears behind cargoRearX (-0.115) via offset drop at x = -0.175 -> under-deck tie-rod -> front steer arm
  const rearPitmanG = new THREE.Group();
  rearPitmanG.position.set(rearHeadBot[0], rearHeadBot[1], 0);
  const steerDropOffset: Vec3Tuple = [-0.026, -0.228, 0]; // world [-0.175, 0.342, 0], 60mm behind header!
  rearPitmanG.add(createTubeBetween([0, 0, 0], steerDropOffset, 0.0115, cm.brushedAlloy, 10, true));
  const rearArmTipLocal: Vec3Tuple = [-0.006, -0.232, -0.102]; // world [-0.181, 0.338, -0.102]
  rearPitmanG.add(createTubeBetween(steerDropOffset, rearArmTipLocal, 0.007, cm.violetLug, 8, true));
  const rearBallJoint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), cm.violetLug);
  rearBallJoint.position.set(rearArmTipLocal[0], rearArmTipLocal[1], rearArmTipLocal[2]);
  rearPitmanG.add(rearBallJoint);
  const rearRodBrg = createPrecisionBallBearing({
    outerR: 0.0125,
    innerR: 0.006,
    width: 0.005,
    sealColor: 0x1a1f26,
    showGrease: true,
    greaseColor: 0x2b74b8,
    name: 'c11_rear_steering_rod_bearing',
  });
  rearRodBrg.rotation.x = Math.PI / 2;
  rearRodBrg.position.set(rearArmTipLocal[0], rearArmTipLocal[1] + 0.004, rearArmTipLocal[2]);
  rearPitmanG.add(rearRodBrg);
  rearPitmanG.add(
    createOringSealRing({
      radius: 0.0096,
      tubeR: 0.001,
      pos: [rearArmTipLocal[0], rearArmTipLocal[1] + 0.0015, rearArmTipLocal[2]],
      axis: [0, 1, 0],
      name: 'c11_rear_linkage_ball_oring',
    })
  );
  rearPitmanG.add(
    createStandardFastenerBolt({
      size: 'M6',
      pos: [rearArmTipLocal[0], rearArmTipLocal[1] + 0.009, rearArmTipLocal[2]],
      axis: [0, 1, 0],
      lengthMm: 22,
      withWasher: true,
      withNylocNut: true,
      name: 'c11_rear_linkage_thrubolt',
    })
  );
  frameG.add(rearPitmanG);

  const frontPitmanG = new THREE.Group();
  frontPitmanG.position.set(frontHeadBot[0], frontHeadBot[1], 0);
  // Outboard L-shaped pitman arm: exits above tire (+36mm clearance) at crown lug, then drops at z=-102mm completely outside wheel
  const frontArmElbowLocal: Vec3Tuple = [0.005, -0.026, -0.102]; // world [0.740, 0.536, -0.102]
  const frontArmTipLocal: Vec3Tuple = [-0.08, -0.226, -0.102]; // world [0.655, 0.336, -0.102]
  frontPitmanG.add(createTubeBetween([0.006, -0.024, 0], frontArmElbowLocal, 0.0075, cm.violetLug, 8, true));
  frontPitmanG.add(createTubeBetween(frontArmElbowLocal, frontArmTipLocal, 0.0075, cm.violetLug, 8, true));
  const frontBallJoint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), cm.violetLug);
  frontBallJoint.position.set(frontArmTipLocal[0], frontArmTipLocal[1], frontArmTipLocal[2]);
  frontPitmanG.add(frontBallJoint);
  const frontRodBrg = createPrecisionBallBearing({
    outerR: 0.0125,
    innerR: 0.006,
    width: 0.005,
    sealColor: 0x1a1f26,
    showGrease: true,
    greaseColor: 0x2b74b8,
    name: 'c11_front_steering_rod_bearing',
  });
  frontRodBrg.rotation.x = Math.PI / 2;
  frontRodBrg.position.set(frontArmTipLocal[0], frontArmTipLocal[1] + 0.004, frontArmTipLocal[2]);
  frontPitmanG.add(frontRodBrg);
  frontPitmanG.add(
    createOringSealRing({
      radius: 0.0096,
      tubeR: 0.001,
      pos: [frontArmTipLocal[0], frontArmTipLocal[1] + 0.0015, frontArmTipLocal[2]],
      axis: [0, 1, 0],
      name: 'c11_front_linkage_ball_oring',
    })
  );
  frontPitmanG.add(
    createStandardFastenerBolt({
      size: 'M6',
      pos: [frontArmTipLocal[0], frontArmTipLocal[1] + 0.009, frontArmTipLocal[2]],
      axis: [0, 1, 0],
      lengthMm: 22,
      withWasher: true,
      withNylocNut: true,
      name: 'c11_front_linkage_thrubolt',
    })
  );
  frameG.add(frontPitmanG);

  const tieRodGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 1, 8);
  const tieRodMesh = new THREE.Mesh(tieRodGeo, cm.satinSilver);
  tieRodMesh.castShadow = true;
  frameG.add(tieRodMesh);

  const rearSteerAxisNorm = new THREE.Vector3(...rearSteerAxis).normalize();
  const frontSteerAxisNorm = new THREE.Vector3(...frontSteerAxis).normalize();
  const upVec = new THREE.Vector3(0, 1, 0);
  const tmpP0 = new THREE.Vector3();
  const tmpP1 = new THREE.Vector3();
  const tmpDir = new THREE.Vector3();
  const tmpQ = new THREE.Quaternion();
  const updateC11Linkage = (steerRad: number) => {
    tmpQ.setFromAxisAngle(rearSteerAxisNorm, steerRad);
    rearPitmanG.quaternion.copy(tmpQ);
    tmpP0.set(...rearArmTipLocal).applyQuaternion(tmpQ).add(rearPitmanG.position);

    tmpQ.setFromAxisAngle(frontSteerAxisNorm, steerRad);
    frontPitmanG.quaternion.copy(tmpQ);
    tmpP1.set(...frontArmTipLocal).applyQuaternion(tmpQ).add(frontPitmanG.position);

    tmpDir.subVectors(tmpP1, tmpP0);
    const len = Math.max(0.01, tmpDir.length());
    tieRodMesh.position.copy(tmpP0).add(tmpP1).multiplyScalar(0.5);
    tieRodMesh.scale.set(1, len, 1);
    tieRodMesh.quaternion.setFromUnitVectors(upVec, tmpDir.normalize());
  };
  updateC11Linkage(0);
  ctx.addLinkageCallback?.(updateC11Linkage);

  registerLabelAnchor(ctx, {
    id: 'c11_lbl_deck',
    partId: 'c11_frame',
    label: 'Slatted Tubular Cargo Bed',
    detail: '623 × 390 mm 20-slat raw alloy front-loader platform',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.2, 0.39, 0],
    leaderDir: [0, 1, 0.4],
  });
  registerLabelAnchor(ctx, {
    id: 'c11_lbl_linkage',
    partId: 'c11_frame',
    label: 'Indirect Steering Tie-Rod',
    detail: 'Under-deck chromoly push-pull rod linking rear cockpit to front fork',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.26, 0.336, -0.102],
    leaderDir: [0, -0.8, -0.6],
  });

  ctx.registerPart(
    'c11_frame',
    'Lugged Front-Loader Frame & Cargo Deck',
    'Chassis',
    'Brushed chromoly long-john frame with violet CNC lock-lugs, 20-slat alloy cargo bed, indirect steering linkage & center cargo kickstand.',
    frameG,
    [0, 0, 0],
    {
      c11_fork: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
      c11_bars: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
      c11_seat: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
      c11_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
      c11_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
    }
  );

  // =========================================================================
  // 2. CURVED-BLADE FRONT FORK (STEERS AROUND RAISED FRONT HEAD TUBE!)
  // =========================================================================
  const forkG = new THREE.Group();
  // Sculpted forged arched crown sitting cleanly +24mm above 20" front tire (top y=0.510m)
  const crownCenter: Vec3Tuple = [frontHeadBot[0] + 0.009, frontHeadBot[1] - 0.028, 0];
  const fHtDir = new THREE.Vector3(...frontSteerAxis).normalize();

  // Forged cylindrical crown race collar aligned to steerer axis
  const crownRace = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.022, 0.022, 16), cm.brushedAlloy);
  crownRace.position.set(crownCenter[0] - fHtDir.x * 0.004, crownCenter[1] - fHtDir.y * 0.004, 0);
  crownRace.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), fHtDir);
  crownRace.castShadow = true;
  forkG.add(crownRace);

  // Smooth forged twin-shoulder arched fork crown sweeping cleanly into left & right fork blades
  forkG.add(
    createCurvedTube(
      [
        [crownCenter[0] + 0.002, crownCenter[1] - 0.018, -0.056],
        [crownCenter[0] + 0.001, crownCenter[1] + 0.002, -0.036],
        [crownCenter[0], crownCenter[1] + 0.006, 0],
        [crownCenter[0] + 0.001, crownCenter[1] + 0.002, 0.036],
        [crownCenter[0] + 0.002, crownCenter[1] - 0.018, 0.056],
      ],
      0.0125,
      cm.brushedAlloy,
      18,
      10,
      false
    )
  );

  // Steerer tube extended +6mm past front headtube caps (zero coplanar end-cap Z-fighting)
  forkG.add(
    createTubeBetween(
      [frontHeadBot[0] - fHtDir.x * 0.026, frontHeadBot[1] - fHtDir.y * 0.026, 0],
      [frontHeadTop[0] + fHtDir.x * 0.006, frontHeadTop[1] + fHtDir.y * 0.006, 0],
      0.0145,
      cm.satinSilver,
      12,
      false
    )
  );

  // Graceful curved fork blades sweeping from arched crown shoulders forward to 20" front axle
  [-1, 1].forEach((side) => {
    const zBlade = side * 0.056;
    forkG.add(
      createCurvedTube(
        [
          [crownCenter[0] + 0.002, crownCenter[1] - 0.018, zBlade],
          [crownCenter[0] + 0.02, (crownCenter[1] + frontAxle[1]) * 0.54, zBlade],
          [frontAxle[0] - 0.022, frontAxle[1] + 0.072, zBlade],
          [frontAxle[0], frontAxle[1], zBlade],
        ],
        0.0115,
        cm.brushedAlloy,
        20,
        10,
        false
      )
    );
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 14), cm.violetLug);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(frontAxle[0], frontAxle[1], zBlade);
    forkG.add(tip);
  });

  // Front left hydraulic caliper aligned exact radial/axial to 150mm rotor (z = -0.042, r = 0.0679)
  const frontRotorZ = -0.1 * 0.42;
  const fCalDX = -0.047;
  const fCalDY = 0.049;
  forkG.add(
    createTubeBetween(
      [frontAxle[0] - 0.022, frontAxle[1] + 0.058, -0.056],
      [frontAxle[0] + fCalDX, frontAxle[1] + fCalDY + 0.012, frontRotorZ - 0.008],
      0.0052,
      cm.violetLug,
      8,
      false
    )
  );
  forkG.add(
    createTubeBetween(
      [frontAxle[0] - 0.01, frontAxle[1] + 0.024, -0.056],
      [frontAxle[0] + fCalDX - 0.008, frontAxle[1] + fCalDY - 0.012, frontRotorZ - 0.008],
      0.005,
      cm.violetLug,
      8,
      false
    )
  );
  const frontCaliper = createHydraulicCaliper(m.matteBlack, cm.violetLug);
  frontCaliper.position.set(frontAxle[0] + fCalDX, frontAxle[1] + fCalDY, frontRotorZ);
  frontCaliper.rotation.z = Math.atan2(fCalDY, fCalDX) - Math.PI / 2;
  forkG.add(frontCaliper);

  const frontPads = createFrictionBrakePadPair({
    radius: 0.075,
    thickness: 0.004,
    angleRad: Math.atan2(fCalDY, fCalDX),
    sideZ: frontRotorZ,
    name: 'c11_front_brake_pads',
  });
  frontPads.position.set(frontAxle[0], frontAxle[1], frontRotorZ);
  forkG.add(frontPads);
  // Standardized M5 front hydraulic caliper mount bolts
  [
    [frontAxle[0] + fCalDX, frontAxle[1] + fCalDY + 0.012, frontRotorZ - 0.012],
    [frontAxle[0] + fCalDX - 0.008, frontAxle[1] + fCalDY - 0.012, frontRotorZ - 0.012],
  ].forEach((bPos, idx) => {
    forkG.add(
      createStandardFastenerBolt({
        size: 'M5',
        pos: bPos as Vec3Tuple,
        axis: [0, 0, -1],
        lengthMm: 14,
        withWasher: true,
        name: `c11_front_caliper_bolt_${idx}`,
      })
    );
  });
  // Fork-side brake hose routed cleanly down back of left curved blade (zero crown clipping)
  forkG.add(
    createCableHarness(
      [
        [0.722, 0.588, -0.028],
        [crownCenter[0] - 0.004, crownCenter[1] - 0.016, -0.06],
        [crownCenter[0] + 0.012, (crownCenter[1] + frontAxle[1]) * 0.54, -0.06],
        [frontAxle[0] - 0.032, frontAxle[1] + 0.09, -0.058],
        [frontAxle[0] - 0.0546, frontAxle[1] + 0.0757, frontRotorZ],
      ],
      0.003,
      m.matteBlack,
      [
        [crownCenter[0] + 0.012, (crownCenter[1] + frontAxle[1]) * 0.54, -0.06],
        [frontAxle[0] - 0.032, frontAxle[1] + 0.09, -0.058],
      ],
      cm.violetLug
    )
  );

  // Minimalist front dynamo headlamp mounted at front head tube nose
  const lampBody = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.016, 0.038, 16), m.matteBlack);
  lampBody.rotation.z = Math.PI / 2;
  lampBody.position.set(frontHeadTop[0] + 0.036, frontHeadTop[1] - 0.01, 0);
  forkG.add(lampBody);
  const lampLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.005, 16),
    m.ledDiffuser.clone()
  );
  lampLens.rotation.z = Math.PI / 2;
  lampLens.position.set(frontHeadTop[0] + 0.056, frontHeadTop[1] - 0.01, 0);
  forkG.add(lampLens);
  ctx.addHeadlightLens(lampLens);
  attachHeadlightBeam(ctx, forkG, frontHeadTop[0] + 0.06, frontHeadTop[1] - 0.01, 0);

  const addRoleTarget = (
    group: THREE.Group,
    pivotWorld: Vec3Tuple,
    axisWorld: Vec3Tuple,
    gain: number,
    role: 'fork' | 'wheel' | 'bars'
  ) => {
    const carrier = new THREE.Group();
    const children = [...group.children];
    for (const c of children) carrier.add(c);
    group.add(carrier);
    const len = Math.hypot(axisWorld[0], axisWorld[1], axisWorld[2]) || 1;
    ctx.addSteeringTarget?.({
      group: carrier,
      pivotLocal: pivotWorld,
      axisLocal: [axisWorld[0] / len, axisWorld[1] / len, axisWorld[2] / len],
      gain,
      role,
    });
  };
  addRoleTarget(forkG, frontHeadBot, frontSteerAxis, 1, 'fork');

  ctx.registerPart(
    'c11_fork',
    'Curved-Blade Cargo Front Fork',
    'Suspension',
    'Raked brushed-chromoly curved-blade 20" cargo fork with violet dropouts and hydraulic disc mount.',
    forkG,
    [0.35, -0.06, 0],
    {
      c11_frame: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
      c11_front_wheel: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
    }
  );

  // =========================================================================
  // 3. 20" FRONT WHEEL & 700c REAR WHEEL (DEEP-V BLACK + VIOLET CNC HUBS)
  // =========================================================================
  const fwG = new THREE.Group();
  fwG.position.set(frontAxle[0], frontAxle[1], 0);
  const fwSpin = createClassicRoadWheel(
    {
      outerR: 0.255,
      tireTubeR: 0.025,
      rimDepth: 0.034,
      spokeCount: 24,
      hubWidth: 0.1,
      hubMat: cm.violetLug,
      discSide: -1,
      discR: 0.075,
      partId: 'c11_front_wheel',
      ctx,
    },
    m
  );
  const fwBurnish = createSweptRotorBurnishOverlay({
    outerR: 0.074,
    innerR: 0.049,
    zOffset: 0.0022,
    name: 'c11_front_rotor_burnish',
  });
  fwBurnish.position.z = -0.1 * 0.42;
  fwSpin.add(fwBurnish);
  fwG.add(fwSpin);
  const fHubBrg = createPrecisionBallBearing({
    outerR: 0.0155,
    innerR: 0.0082,
    width: 0.005,
    sealColor: 0x1d4ed8,
    showGrease: true,
    greaseColor: 0x2b74b8,
    name: 'c11_front_hub_bearing',
  });
  fHubBrg.position.z = 0.046;
  fwG.add(fHubBrg);
  [-0.0485, 0.0485].forEach((oz, idx) => {
    fwG.add(
      createOringSealRing({
        radius: 0.016,
        tubeR: 0.0011,
        pos: [0, 0, oz],
        axis: [0, 0, 1],
        name: `c11_front_hub_oring_${idx}`,
      })
    );
  });
  ctx.setFrontWheelSpin(fwSpin);
  {
    const carrier = new THREE.Group();
    const children = [...fwG.children];
    for (const c of children) carrier.add(c);
    fwG.add(carrier);
    const len = Math.hypot(frontSteerAxis[0], frontSteerAxis[1], frontSteerAxis[2]) || 1;
    ctx.addSteeringTarget?.({
      group: carrier,
      pivotLocal: [
        frontHeadBot[0] - frontAxle[0],
        frontHeadBot[1] - frontAxle[1],
        frontHeadBot[2] - frontAxle[2],
      ],
      axisLocal: [frontSteerAxis[0] / len, frontSteerAxis[1] / len, frontSteerAxis[2] / len],
      gain: 1,
      role: 'wheel',
    });
  }

  ctx.registerPart(
    'c11_front_wheel',
    '20" Deep-V Aero Front Wheel',
    'Wheels',
    'Compact 20" deep-section matte-black aero road wheel with 24 stainless spokes and anodized violet CNC hub.',
    fwG,
    [0.52, -0.06, 0],
    {
      c11_fork: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
    }
  );

  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createClassicRoadWheel(
    {
      outerR: 0.345,
      tireTubeR: 0.024,
      rimDepth: 0.042,
      spokeCount: 28,
      hubWidth: 0.116,
      hubMat: cm.violetLug,
      discSide: -1,
      discR: 0.078,
      singleSpeedCogTeeth: 16,
      cogZ: 0.056,
      partId: 'c11_rear_wheel',
      ctx,
    },
    m
  );
  const rwBurnish = createSweptRotorBurnishOverlay({
    outerR: 0.077,
    innerR: 0.051,
    zOffset: 0.0022,
    name: 'c11_rear_rotor_burnish',
  });
  rwBurnish.position.z = -0.116 * 0.42;
  rwSpin.add(rwBurnish);
  rwG.add(rwSpin);
  const rHubBrg = createPrecisionBallBearing({
    outerR: 0.016,
    innerR: 0.0084,
    width: 0.005,
    sealColor: 0x1d4ed8,
    showGrease: true,
    greaseColor: 0x2b74b8,
    name: 'c11_rear_hub_bearing',
  });
  rHubBrg.position.z = -0.054;
  rwG.add(rHubBrg);
  [-0.0575, 0.0598].forEach((oz, idx) => {
    rwG.add(
      createOringSealRing({
        radius: 0.016,
        tubeR: 0.0011,
        pos: [0, 0, oz],
        axis: [0, 0, 1],
        name: `c11_rear_hub_oring_${idx}`,
      })
    );
  });
  ctx.setRearWheelSpin(rwSpin);

  ctx.registerPart(
    'c11_rear_wheel',
    '700c Deep-V Aero Rear Wheel',
    'Wheels',
    'Full-size 700c deep-section matte-black aero road wheel with 28 stainless spokes, violet CNC hub and single-speed track cog.',
    rwG,
    [-0.48, -0.04, 0],
    {
      c11_frame: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
      c11_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
    }
  );

  // =========================================================================
  // 4. INTEGRATED SEAT MAST & SLIM SPORT SADDLE
  // =========================================================================
  const seatG = new THREE.Group();
  const saddle = createClassicRoadSaddle(m, cm.violetLug);
  saddle.position.set(seatMastTop[0], seatMastTop[1], 0);
  seatG.add(saddle);

  const postGrease = createGreaseFilmCollar({
    radius: 0.0175,
    width: 0.008,
    color: 0xc88b2e,
    name: 'c11_seatpost_clamp_grease',
  });
  postGrease.position.set(seatMastTop[0], seatMastTop[1] - 0.018, 0);
  postGrease.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(...seatAxis).normalize()
  );
  seatG.add(postGrease);
  seatG.add(
    createStandardFastenerBolt({
      size: 'M6',
      pos: [seatMastTop[0] - 0.016, seatMastTop[1] - 0.006, 0.015],
      axis: [0, 0, 1],
      lengthMm: 30,
      withWasher: true,
      withNylocNut: true,
      name: 'c11_seatmast_clamp_bolt',
    })
  );

  // Compact minimalist rear reflector / LED safety blinkie under saddle tail
  const tailLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.018, 0.028),
    m.redReflector.clone()
  );
  tailLed.position.set(seatMastTop[0] - 0.11, seatMastTop[1] + 0.016, 0);
  seatG.add(tailLed);
  ctx.addTaillightLens(tailLed);

  ctx.registerPart(
    'c11_seat',
    'Integrated Seat Mast & Sport Saddle',
    'Bodywork',
    'Violet CNC seat-mast topper with chromoly rails and contoured black sport saddle.',
    seatG,
    [-0.1, 0.36, 0],
    {
      c11_frame: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
    }
  );

  // =========================================================================
  // 5. SWEPT RISER COCKPIT HANDLEBAR (AT REAR STEERING COLUMN)
  // =========================================================================
  const barsG = new THREE.Group();
  const stemTop: Vec3Tuple = [-0.242, 0.885, 0];
  // Stem begins 12mm inside rear headtube (zero coplanar cap Z-fighting)
  const rHtDir = new THREE.Vector3(...rearSteerAxis).normalize();
  const stemBase: Vec3Tuple = [
    rearHeadTop[0] - rHtDir.x * 0.012,
    rearHeadTop[1] - rHtDir.y * 0.012,
    0,
  ];
  barsG.add(createTubeBetween(stemBase, stemTop, 0.015, cm.brushedAlloy, 12, true));

  const stemClamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.044, 16),
    cm.violetLug
  );
  stemClamp.rotation.x = Math.PI / 2;
  stemClamp.position.set(stemTop[0], stemTop[1], 0);
  barsG.add(stemClamp);
  // Standardized M6 stem faceplate & steerer pinch bolts
  [-0.013, 0.013].forEach((bz, idx) => {
    barsG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [stemTop[0] + 0.015, stemTop[1], bz],
        axis: [1, 0, 0],
        lengthMm: 16,
        withWasher: true,
        name: `c11_stem_faceplate_bolt_${idx}`,
      })
    );
  });
  [
    [-0.233, 0.847, -0.015],
    [-0.237, 0.865, -0.015],
  ].forEach((bPos, idx) => {
    barsG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: bPos as Vec3Tuple,
        axis: [0, 0, -1],
        lengthMm: 18,
        withWasher: true,
        name: `c11_stem_pinch_bolt_${idx}`,
      })
    );
  });

  // 640 mm wide swept riser bar
  barsG.add(
    createCurvedTube(
      [
        [-0.27, 0.962, -0.32],
        [-0.258, 0.955, -0.2],
        [-0.244, 0.905, -0.09],
        [stemTop[0], stemTop[1], 0],
        [-0.244, 0.905, 0.09],
        [-0.258, 0.955, 0.2],
        [-0.27, 0.962, 0.32],
      ],
      0.012,
      cm.brushedAlloy,
      28,
      10,
      false
    )
  );

  [-1, 1].forEach((side) => {
    // Textured black rubber grip + violet lock-on collars
    const grip = createTubeBetween(
      [-0.259, 0.956, side * 0.205],
      [-0.271, 0.962, side * 0.324],
      0.0155,
      m.knurledGrip,
      12,
      true
    );
    barsG.add(grip);

    // Sculpted hydraulic brake lever clamp collar, master cylinder & contoured pull blade
    const clamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0165, 0.0165, 0.016, 12),
      cm.violetLug
    );
    clamp.rotation.x = Math.PI / 2;
    clamp.position.set(-0.256, 0.952, side * 0.194);
    barsG.add(clamp);

    const masterCyl = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.02, 0.032), m.matteBlack);
    masterCyl.position.set(-0.242, 0.954, side * 0.198);
    barsG.add(masterCyl);

    barsG.add(
      createCurvedTube(
        [
          [-0.23, 0.95, side * 0.204],
          [-0.214, 0.946, side * 0.238],
          [-0.218, 0.945, side * 0.285],
        ],
        0.0055,
        m.matteBlack,
        10,
        8,
        false
      )
    );
    barsG.add(
      createCableHarness(
        [
          [-0.228, 0.95, side * 0.188],
          [-0.224, 0.875, side * 0.095],
          [-0.198, 0.72, side * -0.032],
        ],
        0.003,
        m.matteBlack
      )
    );
  });

  {
    const carrier = new THREE.Group();
    const children = [...barsG.children];
    for (const c of children) carrier.add(c);
    barsG.add(carrier);
    const len = Math.hypot(rearSteerAxis[0], rearSteerAxis[1], rearSteerAxis[2]) || 1;
    ctx.addSteeringTarget?.({
      group: carrier,
      pivotLocal: rearHeadBot,
      axisLocal: [rearSteerAxis[0] / len, rearSteerAxis[1] / len, rearSteerAxis[2] / len],
      gain: 1,
      role: 'bars',
    });
  }

  ctx.registerPart(
    'c11_bars',
    'Swept Riser Cockpit & Brake Levers',
    'Cockpit',
    '640 mm swept brushed-alloy riser handlebar mounted atop the rear steering mast with violet stem clamp.',
    barsG,
    [-0.08, 0.34, 0],
    {
      c11_frame: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
    }
  );

  // =========================================================================
  // 6. VIOLET 46T TRACK CRANKSET & GOLD ISO 12.70 mm ROLLER CHAIN
  // =========================================================================
  const dtG = new THREE.Group();
  const chainZ = 0.056;
  const armZ = 0.086;
  const pedalZ = 0.148;
  const isoPitch = 0.0127;
  const frontTeeth = 46;
  const rearTeeth = 16;
  const frontRp = isoPitch / (2 * Math.sin(Math.PI / frontTeeth));
  const rearRp = isoPitch / (2 * Math.sin(Math.PI / rearTeeth));

  const crankSpin = new THREE.Group();
  crankSpin.position.set(bb[0], bb[1], 0);
  dtG.add(crankSpin);
  ctx.setCrankSpin(crankSpin);

  // BB spindle
  const spindle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0105, 0.0105, armZ * 2 + 0.01, 12),
    m.steel
  );
  spindle.rotation.x = Math.PI / 2;
  crankSpin.add(spindle);

  // Anodized violet 46T track chainring
  const ring = new THREE.Mesh(buildSprocketGeometry(frontRp, frontTeeth, 0.0032), cm.violetLug);
  ring.position.z = chainZ;
  ring.castShadow = true;
  ring.userData.isNonSolidHelper = true;
  crankSpin.add(ring);

  // Sculpted 5-arm anodized violet crank spider ring
  const spiderRing = new THREE.Mesh(
    new THREE.TorusGeometry(frontRp * 0.56, 0.0055, 8, 28),
    cm.violetLug
  );
  spiderRing.position.z = chainZ + 0.002;
  crankSpin.add(spiderRing);

  const armLen = 0.17;
  [1, -1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.022, armLen, 0.012), cm.satinSilver);
    arm.position.set(0, side * (armLen * 0.45), side * armZ);
    arm.castShadow = true;
    crankSpin.add(arm);

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.016, 10), cm.violetLug);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(0, 0, side * armZ);
    crankSpin.add(bolt);
    crankSpin.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [0, 0, side * (armZ + 0.008)],
        axis: [0, 0, side],
        lengthMm: 18,
        withWasher: true,
        name: `c11_crank_bolt_${side > 0 ? 'drive' : 'nondrive'}`,
      })
    );

    const pedalSpindle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.005, Math.abs(pedalZ - armZ) + 0.018, 10),
      m.steel
    );
    pedalSpindle.rotation.x = Math.PI / 2;
    pedalSpindle.position.set(0, side * (armLen * 0.9), side * ((armZ + pedalZ) * 0.5));
    crankSpin.add(pedalSpindle);

    const pedalPivot = new THREE.Group();
    pedalPivot.position.set(0, side * (armLen * 0.9), side * pedalZ);
    const pedalBody = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.016, 0.078), m.matteBlack);
    pedalBody.castShadow = true;
    pedalPivot.add(pedalBody);
    crankSpin.add(pedalPivot);
    ctx.addPedalCounter(pedalPivot);
  });

  // Gleaming Gold ISO 12.70 mm roller chain loop connecting violet 46T chainring -> 16T rear cog
  const chainLoop = createRollerChainLoop(
    bb,
    rearAxle,
    frontRp,
    rearRp,
    chainZ,
    cm.violetLug,
    cm.goldChain,
    { skipFrontSprocket: true, animatedCtx: ctx, frontTeeth, rearTeeth }
  );
  dtG.add(chainLoop);

  ctx.registerPart(
    'c11_drivetrain',
    'Violet 46T Crankset & Gold Chain',
    'Drivetrain',
    'Pure pedal single-speed drivetrain with anodized violet 46T cutout chainring, alloy cranks and gleaming gold ISO roller chain.',
    dtG,
    [-0.14, -0.22, 0.3],
    {
      c11_frame: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
      c11_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
    }
  );
}
