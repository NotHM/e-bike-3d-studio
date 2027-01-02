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
  wrapPartSteerPivot,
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
 * Model 12 — Classic Tandem (Pure Non-Electric Twin-Rider Pedal Bicycle)
 *
 * Brushed satin raw-alloy double-diamond inline tandem frame with 73° head tube,
 * twin 74° integrated seat masts, sleek matte-black aero carbon front fork,
 * matching 700c deep-V road wheels, Captain + seatpost-clamped Stoker cockpits,
 * and synchronized twin cranksets linked by DUAL GOLD ISO 12.70 mm roller chains
 * (full-boom front-to-rear timing chain + rear drive chain).
 */
export function buildClassicTandem(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const cm = createClassicMaterials(m);

  // Authoritative tandem nodes (exact match to BIKE_FRAME_SPECS.tandem_12)
  const rearAxle: Vec3Tuple = [-0.905, 0.345, 0];
  const frontAxle: Vec3Tuple = [0.905, 0.345, 0];
  const stokerBB: Vec3Tuple = [-0.485, 0.29, 0];
  const captainBB: Vec3Tuple = [0.265, 0.29, 0];
  const headTop: Vec3Tuple = [0.654, 0.806, 0];
  const headBot: Vec3Tuple = [0.692, 0.681, 0];
  const headUpper: Vec3Tuple = [0.665, 0.77, 0];
  const headLower: Vec3Tuple = [0.684, 0.706, 0];

  const stokerSeatJunc: Vec3Tuple = [-0.622, 0.768, 0];
  const stokerMastTop: Vec3Tuple = [-0.653, 0.874, 0];
  const captainSeatJunc: Vec3Tuple = [0.128, 0.769, 0];
  const captainMastTop: Vec3Tuple = [0.097, 0.874, 0];

  const steerAxis: Vec3Tuple = [headTop[0] - headBot[0], headTop[1] - headBot[1], 0];
  const seatAxis: Vec3Tuple = [
    captainMastTop[0] - captainBB[0],
    captainMastTop[1] - captainBB[1],
    0,
  ];

  // =========================================================================
  // 1. BRUSHED RAW-ALLOY DOUBLE-DIAMOND TANDEM FRAME
  // =========================================================================
  const frameG = new THREE.Group();

  // Head tube (130 mm, 73°) + machined CNC lock-lug cups + upper/lower headset bearings
  frameG.add(createTubeBetween(headBot, headTop, 0.022, cm.brushedAlloy, 16, true));
  frameG.add(createLugCollar(headTop, steerAxis, 0.025, 0.018, cm.satinSilver));
  frameG.add(createLugCollar(headBot, steerAxis, 0.025, 0.018, cm.satinSilver));
  const tHtDirNorm = new THREE.Vector3(...steerAxis).normalize();
  const zToTHt = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tHtDirNorm);
  [
    { p: headTop, sign: 1, seal: 0x1d4ed8, gr: 0x2b74b8, tag: 'upper' },
    { p: headBot, sign: -1, seal: 0xd95f18, gr: 0xc88b2e, tag: 'lower' },
  ].forEach(({ p, sign, seal, gr, tag }) => {
    const brg = createPrecisionBallBearing({
      outerR: 0.0235,
      innerR: 0.0155,
      width: 0.0052,
      sealColor: seal,
      showGrease: true,
      greaseColor: gr,
      name: `t12_headset_${tag}`,
    });
    brg.position.set(p[0] + tHtDirNorm.x * sign * 0.013, p[1] + tHtDirNorm.y * sign * 0.013, 0);
    brg.quaternion.copy(zToTHt);
    frameG.add(brg);
  });
  const hsGrease = createGreaseFilmCollar({
    radius: 0.016,
    width: 0.006,
    color: 0x2b74b8,
    name: 't12_headset_grease_collar',
  });
  hsGrease.position.set(headTop[0] + tHtDirNorm.x * 0.005, headTop[1] + tHtDirNorm.y * 0.005, 0);
  hsGrease.quaternion.copy(zToTHt);
  frameG.add(hsGrease);
  // Headtube internal bearing sleeve collar (with Viton O-ring) + lower cup Viton seal + dual-bore entry grommet
  frameG.add(
    createTubeInternalSleeveCollar({
      pos: [
        headTop[0] - tHtDirNorm.x * 0.016,
        headTop[1] - tHtDirNorm.y * 0.016,
        0,
      ],
      axis: steerAxis,
      outerR: 0.0224,
      innerR: 0.0156,
      length: 0.02,
      withOring: true,
      name: 't12_headtube_sleeve_collar',
    })
  );
  frameG.add(
    createOringSealRing({
      radius: 0.0242,
      tubeR: 0.0012,
      pos: [
        headBot[0] + tHtDirNorm.x * 0.01,
        headBot[1] + tHtDirNorm.y * 0.01,
        0,
      ],
      axis: steerAxis,
      name: 't12_headset_lower_oring',
    })
  );
  frameG.add(
    createInternalRoutingGrommet({
      pos: [headUpper[0] - 0.006, headUpper[1] - 0.018, -0.022],
      normal: [-0.2, 0, -0.98],
      tangent: [tHtDirNorm.x, tHtDirNorm.y, 0],
      boreCount: 2,
      withSleeve: true,
      label: 't12_grommet_headtube_entry',
    })
  );

  // Continuous horizontal top tube (head tube -> captain seat tube -> stoker seat tube)
  frameG.add(createTubeBetween(headUpper, captainSeatJunc, 0.017, cm.brushedAlloy, 14, true));
  frameG.add(createTubeBetween(captainSeatJunc, stokerSeatJunc, 0.017, cm.brushedAlloy, 14, true));

  // Oversized captain downtube & heavy-gauge horizontal bottom boom tube
  frameG.add(createTubeBetween(headLower, captainBB, 0.0205, cm.brushedAlloy, 14, true));
  frameG.add(createTubeBetween(captainBB, stokerBB, 0.022, cm.brushedAlloy, 16, true));

  // Twin parallel 74° seat tubes + integrated seat masts (ISP)
  frameG.add(createTubeBetween(captainBB, captainMastTop, 0.017, cm.brushedAlloy, 14, true));
  frameG.add(createTubeBetween(stokerBB, stokerMastTop, 0.017, cm.brushedAlloy, 14, true));

  // Internal brake & derailleur routing grommets across top, boom, and captain seat tubes
  [
    { pos: [0.54, 0.7698, -0.017] as Vec3Tuple, normal: [0, -0.45, -0.89] as Vec3Tuple, tangent: [-1, 0, 0] as Vec3Tuple, label: 't12_grommet_top_front' },
    { pos: [0.04, 0.7689, -0.017] as Vec3Tuple, normal: [0, -0.45, -0.89] as Vec3Tuple, tangent: [-1, 0, 0] as Vec3Tuple, label: 't12_grommet_top_mid' },
    { pos: [-0.54, 0.7681, -0.017] as Vec3Tuple, normal: [0, -0.45, -0.89] as Vec3Tuple, tangent: [-1, 0, 0] as Vec3Tuple, label: 't12_grommet_top_rear' },
    { pos: [0.16, 0.29, -0.022] as Vec3Tuple, normal: [0, 0.25, -0.97] as Vec3Tuple, tangent: [-1, 0, 0] as Vec3Tuple, label: 't12_grommet_boom_front' },
    { pos: [-0.38, 0.29, -0.022] as Vec3Tuple, normal: [0, 0.25, -0.97] as Vec3Tuple, tangent: [-1, 0, 0] as Vec3Tuple, label: 't12_grommet_boom_rear' },
    { pos: [0.221, 0.442, -0.017] as Vec3Tuple, normal: [0, 0.15, -0.99] as Vec3Tuple, tangent: [-0.277, 0.961, 0] as Vec3Tuple, label: 't12_grommet_captain_seattube' },
  ].forEach((g) => {
    frameG.add(
      createInternalRoutingGrommet({
        pos: g.pos,
        normal: g.normal,
        tangent: g.tangent,
        boreCount: 1,
        withSleeve: true,
        label: g.label,
      })
    );
  });

  // Precision machined lock-lug junction collars
  frameG.add(createLugCollar(captainSeatJunc, seatAxis, 0.02, 0.026, cm.satinSilver));
  frameG.add(createLugCollar(stokerSeatJunc, seatAxis, 0.02, 0.026, cm.satinSilver));

  // Captain & Stoker 68mm Bottom Bracket shells (eccentric front BB for timing-chain tension)
  for (const [bx, by] of [
    [captainBB[0], captainBB[1]],
    [stokerBB[0], stokerBB[1]],
  ]) {
    const bbShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0245, 0.0245, 0.072, 20),
      cm.brushedAlloy
    );
    bbShell.rotation.x = Math.PI / 2;
    bbShell.position.set(bx, by, 0);
    bbShell.castShadow = true;
    frameG.add(bbShell);

    [-0.037, 0.037].forEach((z) => {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0255, 0.0255, 0.007, 18),
        cm.darkHub
      );
      cup.rotation.x = Math.PI / 2;
      cup.position.set(bx, by, z);
      frameG.add(cup);

      const bbBrg = createPrecisionBallBearing({
        outerR: 0.021,
        innerR: 0.012,
        width: 0.0045,
        sealColor: 0xd95f18,
        showGrease: true,
        greaseColor: 0xc88b2e,
        name: `t12_bb_${bx > 0 ? 'captain' : 'stoker'}_${z > 0 ? 'drive' : 'nondrive'}`,
      });
      bbBrg.position.set(bx, by, z + (z > 0 ? 0.0028 : -0.0028));
      frameG.add(bbBrg);
    });
    const bbGrease = createGreaseFilmCollar({
      radius: 0.0248,
      width: 0.005,
      color: 0xc88b2e,
      name: `t12_bb_grease_${bx > 0 ? 'captain' : 'stoker'}`,
    });
    bbGrease.position.set(bx, by, -0.031);
    frameG.add(bbGrease);
    // Internal BB bearing sleeve collar (drive-side Viton O-ring) + non-drive cup Viton seal
    const bbTag = bx > 0 ? 'captain' : 'stoker';
    frameG.add(
      createTubeInternalSleeveCollar({
        pos: [bx, by, 0],
        axis: [0, 0, 1],
        outerR: 0.0247,
        innerR: 0.0128,
        length: 0.066,
        withOring: true,
        name: `t12_bb_sleeve_${bbTag}`,
      })
    );
    frameG.add(
      createOringSealRing({
        radius: 0.0255,
        tubeR: 0.0012,
        pos: [bx, by, -0.0328],
        axis: [0, 0, 1],
        name: `t12_bb_nondrive_oring_${bbTag}`,
      })
    );
  }

  // Paired Rear Chainstays & Paired Seatstays to 700c Rear Dropouts
  [-1, 1].forEach((side) => {
    const zDrop = side * 0.066;
    frameG.add(
      createTubeBetween(
        [stokerBB[0], stokerBB[1] - 0.003, side * 0.028],
        [rearAxle[0], rearAxle[1], zDrop],
        0.0108,
        cm.brushedAlloy,
        12,
        true
      )
    );
    frameG.add(
      createTubeBetween(
        [stokerSeatJunc[0], stokerSeatJunc[1] - 0.01, side * 0.016],
        [rearAxle[0], rearAxle[1], zDrop],
        0.0085,
        cm.brushedAlloy,
        10,
        true
      )
    );
    const dropout = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.034, 0.009), cm.satinSilver);
    dropout.position.set(rearAxle[0] + 0.006, rearAxle[1], zDrop);
    dropout.castShadow = true;
    frameG.add(dropout);
  });

  // Rear stay bridges (mathematically cleared >=26mm outside 700c rear tire outerR=341mm & spoke plane)
  frameG.add(createTubeBetween([-0.69, 0.662, -0.028], [-0.69, 0.662, 0.028], 0.007, cm.brushedAlloy, 8, false));
  frameG.add(createTubeBetween([-0.542, 0.294, -0.034], [-0.542, 0.294, 0.034], 0.008, cm.brushedAlloy, 8, false));
  // Stoker left seatstay dual-bore rear brake & derailleur internal exit grommet
  frameG.add(
    createInternalRoutingGrommet({
      pos: [-0.758, 0.56, -0.0485],
      normal: [-0.3, 0.2, -0.93],
      tangent: [-0.57, -0.82, -0.1],
      boreCount: 2,
      withSleeve: true,
      label: 't12_grommet_stoker_rear_exit',
    })
  );

  const rearCaliper = createHydraulicCaliper(m.matteBlack, cm.satinSilver);
  rearCaliper.position.set(rearAxle[0] + 0.066, rearAxle[1] + 0.056, -0.052);
  rearCaliper.rotation.z = -0.78;
  frameG.add(rearCaliper);
  [
    [rearAxle[0] + 0.056, rearAxle[1] + 0.044, -0.061],
    [rearAxle[0] + 0.076, rearAxle[1] + 0.064, -0.061],
  ].forEach((bPos, idx) => {
    frameG.add(
      createStandardFastenerBolt({
        size: 'M5',
        pos: bPos as Vec3Tuple,
        axis: [0, 0, -1],
        lengthMm: 14,
        withWasher: true,
        name: `t12_rear_caliper_bolt_${idx}`,
      })
    );
  });

  const rearPads = createFrictionBrakePadPair({
    radius: 0.078,
    thickness: 0.004,
    angleRad: Math.atan2(0.056, 0.066),
    sideZ: -0.116 * 0.42,
    name: 't12_rear_brake_pads',
  });
  rearPads.position.set(rearAxle[0], rearAxle[1], -0.116 * 0.42);
  frameG.add(rearPads);

  // Continuous clamped rear hydraulic brake hose: headtube -> top tube underside -> seatstay -> rear caliper banjo
  frameG.add(
    createCableHarness(
      [
        [headUpper[0] - 0.02, headUpper[1] - 0.02, -0.024],
        [0.4, 0.748, -0.022],
        [0.0, 0.748, -0.022],
        [-0.35, 0.748, -0.022],
        [-0.62, 0.752, -0.028],
        [-0.77, 0.56, -0.048],
        [-0.8125, 0.4093, -0.052],
      ],
      0.003,
      m.matteBlack,
      [
        [0.4, 0.748, -0.022],
        [0.0, 0.748, -0.022],
        [-0.35, 0.748, -0.022],
        [-0.77, 0.56, -0.048],
      ],
      cm.satinSilver
    )
  );

  // Retractable Tandem Center-Boom Parking Kickstand (tucked cleanly under boom at 0%, deployed to ground at 100%)
  const standPivot = new THREE.Group();
  standPivot.position.set(-0.24, 0.268, -0.022);
  const standClamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.044, 0.024, 0.056),
    cm.darkHub
  );
  standPivot.add(standClamp);
  standPivot.add(
    createTubeBetween([0, -0.006, 0], [-0.265, -0.012, -0.038], 0.008, cm.satinSilver, 10, true)
  );
  const standFoot = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.014, 0.026), m.tireRubber);
  standFoot.position.set(-0.268, -0.012, -0.038);
  standPivot.add(standFoot);
  frameG.add(standPivot);

  registerCompartmentSubgroup(ctx, {
    id: 't12_kickstand',
    partId: 't12_frame',
    label: 'Tandem Parking Kickstand',
    group: standPivot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, 1],
    maxAngleDeg: 82,
    motionType: 'hinge',
  });

  registerLabelAnchor(ctx, {
    id: 't12_lbl_boom',
    partId: 't12_frame',
    label: 'Tandem Bottom Boom Tube',
    detail: '44 mm oversized brushed chromoly boom linking Captain & Stoker BBs',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [-0.11, 0.29, 0],
    leaderDir: [0, -1, 0.3],
  });

  ctx.registerPart(
    't12_frame',
    'Double-Diamond Tandem Frame',
    'Chassis',
    'Brushed raw-alloy inline two-rider frame with continuous top tube, oversized 44 mm boom tube, and twin 74° integrated seat masts.',
    frameG,
    [0, 0, 0],
    {
      t12_fork: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
      t12_bars: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
      t12_seats: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
      t12_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
      t12_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
    }
  );

  // =========================================================================
  // 2. MATTE-BLACK AERO CARBON BLADED FRONT FORK
  // =========================================================================
  const forkG = new THREE.Group();
  // Arched aero carbon crown raised +14mm so 700c front tire clears >=14mm radially
  const crownCenter: Vec3Tuple = [headBot[0] + 0.004, headBot[1] - 0.008, 0];

  // Sculpted carbon aero crown arch (no blocky box grazing tire)
  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.022, 0.104), cm.carbonFork);
  crown.position.set(crownCenter[0], crownCenter[1] + 0.004, 0);
  crown.castShadow = true;
  forkG.add(crown);

  // Open-ended internal steerer tube inside headtube (zero hidden end-cap Z-fighting with stem)
  const htAxDir = new THREE.Vector3(...steerAxis).normalize();
  const stLen = Math.hypot(steerAxis[0], steerAxis[1], steerAxis[2]);
  const stMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0138, 0.0138, stLen, 10, 1, true),
    cm.carbonFork
  );
  stMesh.position.set((headBot[0] + headTop[0]) * 0.5, (headBot[1] + headTop[1]) * 0.5, 0);
  stMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), htAxDir);
  forkG.add(stMesh);

  // Tapered ovalized matte-black aero carbon fork blades (exact look of reference image 2!)
  [-1, 1].forEach((side) => {
    const zTop = side * 0.048;
    const zBot = side * 0.054;
    const pTop = new THREE.Vector3(crownCenter[0], crownCenter[1], zTop);
    const pBot = new THREE.Vector3(frontAxle[0], frontAxle[1], zBot);
    const dir = pBot.clone().sub(pTop);
    const len = dir.length();
    const bladeGeo = new THREE.CylinderGeometry(0.012, 0.019, len, 14);
    bladeGeo.scale(1.55, 1, 0.65); // crisp aerodynamic elliptical fork blade cross-section
    const blade = new THREE.Mesh(bladeGeo, cm.carbonFork);
    blade.position.copy(pTop).add(pBot).multiplyScalar(0.5);
    blade.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
    blade.castShadow = true;
    blade.receiveShadow = true;
    forkG.add(blade);

    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 14), cm.darkHub);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(frontAxle[0], frontAxle[1], zBot);
    forkG.add(tip);
  });

  const frontCaliper = createHydraulicCaliper(m.matteBlack, cm.satinSilver);
  frontCaliper.position.set(frontAxle[0] - 0.058, frontAxle[1] + 0.052, -0.048);
  frontCaliper.rotation.z = 0.72;
  forkG.add(frontCaliper);
  [
    [frontAxle[0] - 0.048, frontAxle[1] + 0.042, -0.057],
    [frontAxle[0] - 0.068, frontAxle[1] + 0.06, -0.057],
  ].forEach((bPos, idx) => {
    forkG.add(
      createStandardFastenerBolt({
        size: 'M5',
        pos: bPos as Vec3Tuple,
        axis: [0, 0, -1],
        lengthMm: 14,
        withWasher: true,
        name: `t12_front_caliper_bolt_${idx}`,
      })
    );
  });

  const frontPads = createFrictionBrakePadPair({
    radius: 0.078,
    thickness: 0.004,
    angleRad: Math.atan2(0.052, -0.058),
    sideZ: -0.104 * 0.42,
    name: 't12_front_brake_pads',
  });
  frontPads.position.set(frontAxle[0], frontAxle[1], -0.104 * 0.42);
  forkG.add(frontPads);

  // Continuous clamped front hydraulic brake hose: headtube -> left aero carbon blade -> front caliper banjo
  forkG.add(
    createCableHarness(
      [
        [headUpper[0] - 0.02, headUpper[1] - 0.02, -0.026],
        [crownCenter[0] - 0.016, crownCenter[1], -0.052],
        [0.78, 0.52, -0.058],
        [0.8406, 0.424, -0.048],
      ],
      0.003,
      m.matteBlack,
      [
        [crownCenter[0] - 0.016, crownCenter[1], -0.052],
        [0.78, 0.52, -0.058],
      ],
      cm.satinSilver
    )
  );

  // Subtle aero LED micro-headlamp tucked beneath fork crown
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.014, 0.032, 14), m.matteBlack);
  lamp.rotation.z = Math.PI / 2;
  lamp.position.set(crownCenter[0] + 0.034, crownCenter[1], 0);
  forkG.add(lamp);
  const lampLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.004, 14),
    m.ledDiffuser.clone()
  );
  lampLens.rotation.z = Math.PI / 2;
  lampLens.position.set(crownCenter[0] + 0.051, crownCenter[1], 0);
  forkG.add(lampLens);
  ctx.addHeadlightLens(lampLens);
  attachHeadlightBeam(ctx, forkG, crownCenter[0] + 0.054, crownCenter[1], 0);

  wrapPartSteerPivot(ctx, forkG, [0, 0, 0], headBot, steerAxis, 1);

  ctx.registerPart(
    't12_fork',
    'Aero Bladed Carbon Front Fork',
    'Suspension',
    'Tapered matte-black unidirectional carbon aero front fork with forged disc dropouts.',
    forkG,
    [0.36, -0.04, 0],
    {
      t12_frame: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
      t12_front_wheel: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
    }
  );

  // =========================================================================
  // 3. MATCHING 700c DEEP-V AERO ROAD WHEELS (FRONT & REAR)
  // =========================================================================
  const fwG = new THREE.Group();
  fwG.position.set(frontAxle[0], frontAxle[1], 0);
  const fwSpin = createClassicRoadWheel(
    {
      outerR: 0.345,
      tireTubeR: 0.024,
      rimDepth: 0.044,
      spokeCount: 28,
      hubWidth: 0.104,
      hubMat: cm.darkHub,
      discSide: -1,
      discR: 0.078,
      partId: 't12_front_wheel',
      ctx,
    },
    m
  );
  const fwBurnish = createSweptRotorBurnishOverlay({
    outerR: 0.077,
    innerR: 0.051,
    zOffset: 0.0022,
    name: 't12_front_rotor_burnish',
  });
  fwBurnish.position.z = -0.104 * 0.42;
  fwSpin.add(fwBurnish);
  fwG.add(fwSpin);
  [-0.047, 0.047].forEach((bz) => {
    const fHubBrg = createPrecisionBallBearing({
      outerR: 0.0155,
      innerR: 0.0082,
      width: 0.0048,
      sealColor: 0x1d4ed8,
      showGrease: true,
      greaseColor: 0x2b74b8,
      name: `t12_front_hub_bearing_${bz > 0 ? 'r' : 'l'}`,
    });
    fHubBrg.position.z = bz;
    fwG.add(fHubBrg);
    fwG.add(
      createOringSealRing({
        radius: 0.016,
        tubeR: 0.0011,
        pos: [0, 0, bz > 0 ? 0.0485 : -0.0485],
        axis: [0, 0, 1],
        name: `t12_front_hub_oring_${bz > 0 ? 'r' : 'l'}`,
      })
    );
  });
  ctx.setFrontWheelSpin(fwSpin);
  wrapPartSteerPivot(ctx, fwG, frontAxle, headBot, steerAxis, 1);

  ctx.registerPart(
    't12_front_wheel',
    '700c Deep-V Aero Front Wheel',
    'Wheels',
    '700c × 28mm slick road tire on a 44 mm deep-section matte-black aero rim with 28 stainless spokes.',
    fwG,
    [0.52, -0.04, 0],
    {
      t12_fork: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
    }
  );

  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createClassicRoadWheel(
    {
      outerR: 0.345,
      tireTubeR: 0.024,
      rimDepth: 0.044,
      spokeCount: 28,
      hubWidth: 0.116,
      hubMat: cm.darkHub,
      discSide: -1,
      discR: 0.078,
      partId: 't12_rear_wheel',
      ctx,
    },
    m
  );
  const rwBurnish = createSweptRotorBurnishOverlay({
    outerR: 0.077,
    innerR: 0.051,
    zOffset: 0.0022,
    name: 't12_rear_rotor_burnish',
  });
  rwBurnish.position.z = -0.116 * 0.42;
  rwSpin.add(rwBurnish);
  rwG.add(rwSpin);
  [-0.054, 0.054].forEach((bz) => {
    const rHubBrg = createPrecisionBallBearing({
      outerR: 0.016,
      innerR: 0.0084,
      width: 0.0048,
      sealColor: 0x1d4ed8,
      showGrease: true,
      greaseColor: 0x2b74b8,
      name: `t12_rear_hub_bearing_${bz > 0 ? 'r' : 'l'}`,
    });
    rHubBrg.position.z = bz;
    rwG.add(rHubBrg);
    rwG.add(
      createOringSealRing({
        radius: 0.016,
        tubeR: 0.0011,
        pos: [0, 0, bz > 0 ? 0.0575 : -0.0575],
        axis: [0, 0, 1],
        name: `t12_rear_hub_oring_${bz > 0 ? 'r' : 'l'}`,
      })
    );
  });
  ctx.setRearWheelSpin(rwSpin);

  ctx.registerPart(
    't12_rear_wheel',
    '700c Deep-V Aero Rear Wheel',
    'Wheels',
    'Tandem-duty 700c deep-section matte-black aero rear wheel with 28 spokes and track cog hub.',
    rwG,
    [-0.5, -0.04, 0],
    {
      t12_frame: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
      t12_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
    }
  );

  // =========================================================================
  // 4. TWIN SPORT SADDLES & SEATPOST-MOUNTED STOKER COCKPIT
  // =========================================================================
  const seatsG = new THREE.Group();

  const captainSaddle = createClassicRoadSaddle(m, cm.satinSilver);
  captainSaddle.position.set(captainMastTop[0], captainMastTop[1], 0);
  seatsG.add(captainSaddle);

  const stokerSaddle = createClassicRoadSaddle(m, cm.satinSilver);
  stokerSaddle.position.set(stokerMastTop[0], stokerMastTop[1], 0);
  seatsG.add(stokerSaddle);

  const seatDirQ = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(...seatAxis).normalize()
  );
  [
    { p: captainMastTop, tag: 'captain' },
    { p: stokerMastTop, tag: 'stoker' },
  ].forEach(({ p, tag }) => {
    const gCollar = createGreaseFilmCollar({
      radius: 0.0176,
      width: 0.0075,
      color: 0xc88b2e,
      name: `t12_seatpost_grease_${tag}`,
    });
    gCollar.position.set(p[0], p[1] - 0.018, 0);
    gCollar.quaternion.copy(seatDirQ);
    seatsG.add(gCollar);
    const seatDirNorm = new THREE.Vector3(...seatAxis).normalize();
    seatsG.add(
      createOringSealRing({
        radius: 0.0184,
        tubeR: 0.0011,
        pos: [
          p[0] - seatDirNorm.x * 0.021,
          p[1] - seatDirNorm.y * 0.021,
          0,
        ],
        axis: seatAxis,
        name: `t12_seatmast_oring_${tag}`,
      })
    );
    seatsG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [p[0] - 0.016, p[1] - 0.006, 0.015],
        axis: [0, 0, 1],
        lengthMm: 30,
        withWasher: true,
        withNylocNut: true,
        name: `t12_seatmast_clamp_bolt_${tag}`,
      })
    );
  });

  // Stoker CNC stem clamped cleanly onto the captain's seat mast (signature detail from Image 2!)
  const stokerClampPos: Vec3Tuple = [0.111, 0.824, 0];
  const stokerBarCenter: Vec3Tuple = [-0.075, 0.842, 0];
  seatsG.add(createLugCollar(stokerClampPos, seatAxis, 0.022, 0.032, cm.satinSilver));
  seatsG.add(createTubeBetween(stokerClampPos, stokerBarCenter, 0.0135, cm.satinSilver, 12, true));
  [-0.009, 0.009].forEach((dy, idx) => {
    seatsG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [stokerClampPos[0] - 0.021, stokerClampPos[1] + dy, 0.016],
        axis: [0, 0, 1],
        lengthMm: 32,
        withWasher: true,
        withNylocNut: true,
        name: `t12_stoker_stem_clamp_bolt_${idx}`,
      })
    );
  });

  const stokerFaceplate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.017, 0.017, 0.04, 16),
    cm.darkHub
  );
  stokerFaceplate.rotation.x = Math.PI / 2;
  stokerFaceplate.position.set(stokerBarCenter[0], stokerBarCenter[1], 0);
  seatsG.add(stokerFaceplate);
  [-0.013, 0.013].forEach((bz, idx) => {
    seatsG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [stokerBarCenter[0] - 0.015, stokerBarCenter[1], bz],
        axis: [-1, 0, 0],
        lengthMm: 16,
        withWasher: true,
        name: `t12_stoker_faceplate_bolt_${idx}`,
      })
    );
  });

  // Swept silver stoker handlebars + black rubber grips
  seatsG.add(
    createCurvedTube(
      [
        [-0.145, 0.858, -0.25],
        [-0.112, 0.854, -0.16],
        [-0.082, 0.845, -0.07],
        stokerBarCenter,
        [-0.082, 0.845, 0.07],
        [-0.112, 0.854, 0.16],
        [-0.145, 0.858, 0.25],
      ],
      0.0115,
      cm.satinSilver,
      26,
      10,
      false
    )
  );
  [-1, 1].forEach((side) => {
    seatsG.add(
      createTubeBetween(
        [-0.114, 0.854, side * 0.165],
        [-0.147, 0.858, side * 0.255],
        0.015,
        m.knurledGrip,
        10,
        true
      )
    );
  });

  // Compact LED rear tail lamp beneath stoker saddle
  const tailLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.018, 0.028),
    m.redReflector.clone()
  );
  tailLed.position.set(stokerMastTop[0] - 0.11, stokerMastTop[1] + 0.016, 0);
  seatsG.add(tailLed);
  ctx.addTaillightLens(tailLed);

  registerLabelAnchor(ctx, {
    id: 't12_lbl_stoker_bar',
    partId: 't12_seats',
    label: 'Seatpost-Clamped Stoker Cockpit',
    detail: 'Adjustable alloy stoker stem & swept bars clamped to Captain seat mast',
    category: 'Bodywork',
    targetObject: seatsG,
    localOffset: [-0.08, 0.86, 0.14],
    leaderDir: [-0.2, 1, 0.4],
  });

  ctx.registerPart(
    't12_seats',
    'Twin Sport Saddles & Stoker Cockpit',
    'Bodywork',
    'Matched Captain and Stoker road saddles on integrated seat masts plus Captain-mast-clamped Stoker handlebar stem.',
    seatsG,
    [-0.08, 0.38, 0],
    {
      t12_frame: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
    }
  );

  // =========================================================================
  // 5. CAPTAIN FRONT STEERING COCKPIT
  // =========================================================================
  const barsG = new THREE.Group();
  const stemTop: Vec3Tuple = [0.628, 0.892, 0];
  // Stem starts at headTop - 0.024*axis (38mm below steerer top cap — zero coplanar end-cap ZF!)
  const htDirBars = new THREE.Vector3(...steerAxis).normalize();
  const stemBase: Vec3Tuple = [
    headTop[0] - htDirBars.x * 0.024,
    headTop[1] - htDirBars.y * 0.024,
    0,
  ];
  barsG.add(createTubeBetween(stemBase, [0.638, 0.865, 0], 0.016, cm.darkHub, 12, true));
  barsG.add(createTubeBetween([0.638, 0.865, 0], stemTop, 0.014, cm.darkHub, 12, true));

  const stemClamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0175, 0.0175, 0.042, 16),
    cm.darkHub
  );
  stemClamp.rotation.x = Math.PI / 2;
  stemClamp.position.set(stemTop[0], stemTop[1], 0);
  barsG.add(stemClamp);
  [-0.013, 0.013].forEach((bz, idx) => {
    barsG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [stemTop[0] + 0.015, stemTop[1], bz],
        axis: [1, 0, 0],
        lengthMm: 16,
        withWasher: true,
        name: `t12_captain_faceplate_bolt_${idx}`,
      })
    );
  });
  [
    [0.648, 0.828, -0.015],
    [0.643, 0.848, -0.015],
  ].forEach((bPos, idx) => {
    barsG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: bPos as Vec3Tuple,
        axis: [0, 0, -1],
        lengthMm: 18,
        withWasher: true,
        name: `t12_captain_stem_pinch_bolt_${idx}`,
      })
    );
  });

  // Swept sporty Captain handlebar (560 mm span)
  barsG.add(
    createCurvedTube(
      [
        [0.576, 0.912, -0.282],
        [0.598, 0.909, -0.18],
        [0.622, 0.899, -0.08],
        stemTop,
        [0.622, 0.899, 0.08],
        [0.598, 0.909, 0.18],
        [0.576, 0.912, 0.282],
      ],
      0.0115,
      cm.satinSilver,
      26,
      10,
      false
    )
  );
  [-1, 1].forEach((side) => {
    barsG.add(
      createTubeBetween(
        [0.596, 0.909, side * 0.184],
        [0.575, 0.912, side * 0.284],
        0.015,
        m.knurledGrip,
        12,
        true
      )
    );
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.011, 0.068), m.matteBlack);
    lever.position.set(0.626, 0.897, side * 0.195);
    lever.rotation.y = side * -0.18;
    barsG.add(lever);

    // Cockpit hydraulic brake hose sweeping cleanly from lever master cylinder to headtube port
    barsG.add(
      createCableHarness(
        [
          [0.626, 0.895, side * 0.18],
          [0.648, 0.84, side * 0.11],
          [headUpper[0] - 0.02, headUpper[1] - 0.02, side > 0 ? -0.024 : -0.026],
        ],
        0.003,
        m.matteBlack
      )
    );
  });

  wrapPartSteerPivot(ctx, barsG, [0, 0, 0], headBot, steerAxis, 1);

  ctx.registerPart(
    't12_bars',
    'Captain Cockpit & Brake Levers',
    'Cockpit',
    '560 mm brushed-silver swept sport handlebar with black lock-on grips and dual hydraulic brake levers.',
    barsG,
    [0.24, 0.34, 0],
    {
      t12_frame: { maxSocketOverlap: 0.045, alignmentTolerance: 0.1 },
    }
  );

  // =========================================================================
  // 6. SYNCHRONIZED TWIN CRANKSETS & DUAL GOLD ISO ROLLER CHAINS
  // =========================================================================
  const dtG = new THREE.Group();
  const timingZ = 0.056;
  const driveZ = 0.076;
  const armZ = 0.098;
  const pedalZ = 0.155;
  const isoPitch = 0.0127;

  const timingTeeth = 36;
  const driveTeeth = 48;
  const rearTeeth = 16;
  const timingRp = isoPitch / (2 * Math.sin(Math.PI / timingTeeth));
  const driveRp = isoPitch / (2 * Math.sin(Math.PI / driveTeeth));
  const rearRp = isoPitch / (2 * Math.sin(Math.PI / rearTeeth));

  const buildCrankset = (
    bbPos: Vec3Tuple,
    includeDriveRing: boolean
  ): { spin: THREE.Group; pedals: THREE.Group[] } => {
    const spin = new THREE.Group();
    spin.position.set(bbPos[0], bbPos[1], 0);
    const pedals: THREE.Group[] = [];

    const spindle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0105, 0.0105, armZ * 2 + 0.01, 12),
      m.steel
    );
    spindle.rotation.x = Math.PI / 2;
    spin.add(spindle);

    // 36T silver timing chainring (synchronizes Captain & Stoker!)
    const timingRing = new THREE.Mesh(
      buildSprocketGeometry(timingRp, timingTeeth, 0.0028),
      cm.satinSilver
    );
    timingRing.position.z = timingZ;
    timingRing.userData.isNonSolidHelper = true;
    spin.add(timingRing);

    // Stoker 48T machined cutout black/silver drive chainring
    if (includeDriveRing) {
      const driveRing = new THREE.Mesh(
        buildSprocketGeometry(driveRp, driveTeeth, 0.0032),
        cm.darkHub
      );
      driveRing.position.z = driveZ;
      driveRing.castShadow = true;
      driveRing.userData.isNonSolidHelper = true;
      spin.add(driveRing);

      const accentRing = new THREE.Mesh(
        new THREE.TorusGeometry(driveRp * 0.62, 0.0045, 8, 28),
        cm.satinSilver
      );
      accentRing.position.z = driveZ + 0.002;
      spin.add(accentRing);
    }

    const armLen = 0.145;
    [1, -1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.022, armLen, 0.012), cm.satinSilver);
      arm.position.set(0, side * (armLen * 0.45), side * armZ);
      arm.castShadow = true;
      spin.add(arm);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.016, 10), cm.darkHub);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(0, 0, side * armZ);
      spin.add(cap);
      spin.add(
        createStandardFastenerBolt({
          size: 'M6',
          pos: [0, 0, side * (armZ + 0.008)],
          axis: [0, 0, side],
          lengthMm: 18,
          withWasher: true,
          name: `t12_crank_bolt_${bbPos[0] > 0 ? 'captain' : 'stoker'}_${side > 0 ? 'drive' : 'nondrive'}`,
        })
      );

      const pSpindle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.005, 0.005, Math.abs(pedalZ - armZ) + 0.018, 10),
        m.steel
      );
      pSpindle.rotation.x = Math.PI / 2;
      pSpindle.position.set(0, side * (armLen * 0.9), side * ((armZ + pedalZ) * 0.5));
      spin.add(pSpindle);

      const pPivot = new THREE.Group();
      pPivot.position.set(0, side * (armLen * 0.9), side * pedalZ);
      const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.015, 0.076), m.matteBlack);
      pBody.castShadow = true;
      pPivot.add(pBody);
      spin.add(pPivot);
      pedals.push(pPivot);
    });

    return { spin, pedals };
  };

  const captainCrank = buildCrankset(captainBB, false);
  const stokerCrank = buildCrankset(stokerBB, true);
  dtG.add(captainCrank.spin, stokerCrank.spin);

  // Register Captain crank with engine's main crank spin & keep Stoker synchronized in phase!
  ctx.setCrankSpin(captainCrank.spin);
  captainCrank.pedals.forEach((p) => ctx.addPedalCounter(p));
  ctx.addAnimatedCallback?.(() => {
    stokerCrank.spin.rotation.z = captainCrank.spin.rotation.z;
    stokerCrank.pedals.forEach((p) => {
      p.rotation.z = -stokerCrank.spin.rotation.z;
    });
  });

  // 1) Long Gold Tandem Timing Chain (Captain BB <-> Stoker BB)
  const timingChain = createRollerChainLoop(
    captainBB,
    stokerBB,
    timingRp,
    timingRp,
    timingZ,
    cm.satinSilver,
    cm.goldChain,
    {
      skipFrontSprocket: true,
      skipRearSprocket: true,
      animatedCtx: ctx,
      frontTeeth: timingTeeth,
      rearTeeth: timingTeeth,
    }
  );
  dtG.add(timingChain);

  // 2) Rear Gold Drive Chain (Stoker 48T Chainring -> Rear 16T Track Cog)
  const driveChain = createRollerChainLoop(
    stokerBB,
    rearAxle,
    driveRp,
    rearRp,
    driveZ,
    cm.darkHub,
    cm.goldChain,
    { skipFrontSprocket: true, animatedCtx: ctx, frontTeeth: driveTeeth, rearTeeth }
  );
  dtG.add(driveChain);

  registerLabelAnchor(ctx, {
    id: 't12_lbl_timing_chain',
    partId: 't12_drivetrain',
    label: 'Gold Tandem Timing Chain',
    detail: 'Synchronizes Captain & Stoker 36T timing rings along the 750 mm boom',
    category: 'Drivetrain',
    targetObject: timingChain,
    localOffset: [-0.11, 0.36, timingZ],
    leaderDir: [0, 0.8, 0.6],
  });
  registerLabelAnchor(ctx, {
    id: 't12_lbl_drive_chain',
    partId: 't12_drivetrain',
    label: '48T/16T Gold Drive Chain',
    detail: 'Machined 48T stoker chainring driving the 700c rear track cog',
    category: 'Drivetrain',
    targetObject: driveChain,
    localOffset: [-0.7, 0.38, driveZ],
    leaderDir: [-0.4, 0.7, 0.6],
  });

  ctx.registerPart(
    't12_drivetrain',
    'Synchronized Twin Cranksets & Dual Gold Chains',
    'Drivetrain',
    'In-phase Captain & Stoker alloy cranksets linked by a full-length gold timing chain and a 48T/16T gold rear drive chain.',
    dtG,
    [-0.1, -0.22, 0.32],
    {
      t12_frame: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
      t12_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.12 },
    }
  );
}
