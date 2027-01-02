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
  createLoftedHull,
  createTrussPlateWithCutouts,
  createTubeBetween,
  registerCompartmentSubgroup,
  registerLabelAnchor,
  registerSubgroupExplode,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';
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

export function buildStealthTrike(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const frontX = 0.64;
  const frontY = 0.32;
  const trackHalf = 0.49;
  const knuckleZ = 0.385;
  const rearAxle: Vec3Tuple = [-0.68, 0.32, 0];
  const headPivot: Vec3Tuple = [0.42, 0.94, 0];
  const headAxis: Vec3Tuple = [-0.06, 0.7, 0];
  const headAxisLen = Math.hypot(headAxis[0], headAxis[1], headAxis[2]);
  const headAxisNorm: Vec3Tuple = [headAxis[0] / headAxisLen, headAxis[1] / headAxisLen, 0];
  const isClassic = Boolean(ctx.classicNonElectric);

  // 1. Heavy-Duty Vertical Headstock & Dual-A-Arm Carrier Frame
  const frameG = new THREE.Group();
  // Tall vertical front steerer tower
  frameG.add(createTubeBetween([0.42, 0.94, 0], [0.48, 0.24, 0], 0.026, m.frameBlack, 16));

  // Twin laser-cut central A-arm carrier gusset plates ahead of headtube base (matches photo)
  [-0.064, 0.064].forEach((pz) => {
    const carrierPlate = createTrussPlateWithCutouts(
      [
        [-0.062, -0.12],
        [0.064, -0.12],
        [0.058, 0.125],
        [-0.058, 0.125],
      ],
      [
        [
          [-0.026, -0.04],
          [0.026, -0.04],
          [0.022, 0.018],
          [-0.022, 0.018],
        ],
      ],
      0.016,
      m.anodizedGunmetal
    );
    carrierPlate.position.set(0.54, 0.34, pz);
    frameG.add(carrierPlate);
  });
  const carrierCore = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.22, 0.12), m.matteBlack);
  carrierCore.position.set(0.54, 0.34, 0);
  frameG.add(carrierCore);

  frameG.add(createTubeBetween([0.48, 0.25, 0], [0.54, 0.25, 0], 0.018, m.frameBlack, 10));
  frameG.add(createTubeBetween([0.46, 0.44, 0], [0.54, 0.44, 0], 0.018, m.frameBlack, 10));

  // Instanced SHCS A-arm pivot bolts on front carrier gusset plates
  const carrierBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [-0.055, 0.055].forEach((z) => {
    [0.26, 0.38].forEach((y) => {
      carrierBolts.push({ pos: [0.602, y, z], dir: [1, 0, 0] });
    });
  });
  [-0.072, 0.072].forEach((z) => {
    [0.25, 0.38, 0.445].forEach((y) => {
      carrierBolts.push({ pos: [0.54, y, z], dir: [0, 0, z > 0 ? 1 : -1] });
    });
  });
  frameG.add(createHardwareFasteners(carrierBolts, 0.0085, 0.007, m.cncBillet));

  // Main MTB backbone rails
  [-0.048, 0.048].forEach((z) => {
    frameG.add(createTubeBetween([0.44, 0.72, z * 0.7], [-0.24, 0.64, z * 1.15], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([0.46, 0.5, z * 0.7], [-0.18, 0.33, z * 1.15], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([-0.24, 0.64, z * 1.15], [-0.18, 0.33, z * 1.15], 0.014, m.frameBlack));
  });
  frameG.add(createTubeBetween([-0.24, 0.64, -0.055], [-0.24, 0.64, 0.055], 0.014, m.frameBlack));
  frameG.add(createTubeBetween([-0.18, 0.33, -0.055], [-0.18, 0.33, 0.055], 0.014, m.frameBlack));

  // Seatpost mast & bottom bracket shell
  frameG.add(createTubeBetween([-0.18, 0.33, 0], [-0.28, 0.76, 0], 0.021, m.frameBlack));
  const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.136, 18), m.frameBlack);
  bb.rotation.x = Math.PI / 2;
  bb.position.set(-0.18, 0.33, 0);
  frameG.add(bb);
  // Sealed 2RS BB cartridge bearings & anti-seize grease film collars on both faces
  [-0.072, 0.072].forEach((bz) => {
    const bbBrg = createPrecisionBallBearing({
      outerR: 0.029,
      innerR: 0.017,
      width: 0.008,
      sealColor: 0x1d4ed8,
      showGrease: true,
      greaseColor: 0x2b74b8,
      name: `m07_bb_bearing_${bz > 0 ? 'r' : 'l'}`,
    });
    bbBrg.position.set(-0.18, 0.33, bz);
    frameG.add(bbBrg);
  });
  const bbGrease = createGreaseFilmCollar({
    radius: 0.018,
    width: 0.014,
    color: 0x2b74b8,
    name: 'm07_bb_grease_collar',
  });
  bbGrease.position.set(-0.18, 0.33, 0.08);
  frameG.add(bbGrease);
  frameG.add(
    createOringSealRing({
      pos: [-0.18, 0.33, 0.077],
      axis: [0, 0, 1],
      radius: 0.024,
      tubeR: 0.0013,
      name: 'm07_bb_endcap_oring_r',
    })
  );

  // Upper & lower steerer tower bearings + CNC internal sleeve collars (with Viton O-rings)
  const headSteerQuat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(headAxisNorm[0], headAxisNorm[1], headAxisNorm[2])
  );
  [
    { pos: [0.42, 0.94, 0] as Vec3Tuple, tag: 'upper', seal: 0x1d4ed8, grease: 0x2b74b8 },
    { pos: [0.48, 0.24, 0] as Vec3Tuple, tag: 'lower', seal: 0xd95f18, grease: 0xc88b2e },
  ].forEach(({ pos, tag, seal, grease }) => {
    const hBrg = createPrecisionBallBearing({
      outerR: 0.029,
      innerR: 0.019,
      width: 0.008,
      sealColor: seal,
      showGrease: true,
      greaseColor: grease,
      name: `m07_headset_bearing_${tag}`,
    });
    hBrg.position.set(pos[0], pos[1], pos[2]);
    hBrg.quaternion.copy(headSteerQuat);
    frameG.add(hBrg);
  });
  [
    { pos: [0.422, 0.922, 0] as Vec3Tuple, tag: 'upper' },
    { pos: [0.478, 0.258, 0] as Vec3Tuple, tag: 'lower' },
  ].forEach(({ pos, tag }) => {
    frameG.add(
      createTubeInternalSleeveCollar({
        pos,
        axis: headAxisNorm,
        outerR: 0.026,
        innerR: 0.019,
        length: 0.02,
        withOring: true,
        name: `m07_headtube_sleeve_${tag}`,
      })
    );
  });

  // Internal frame brake hose & motor cable routing grommets (anodized oval port + EPDM boot + PTFE sleeve)
  [
    { pos: [0.455, 0.74, 0] as Vec3Tuple, normal: [0.9, 0.4, 0] as Vec3Tuple, boreCount: 2 as const, label: 'm07_grommet_headstock_twin' },
    { pos: [0.505, 0.42, 0.056] as Vec3Tuple, normal: [0.3, 0.3, 0.9] as Vec3Tuple, boreCount: 1 as const, label: 'm07_grommet_carrier_brake_l' },
    { pos: [0.505, 0.42, -0.056] as Vec3Tuple, normal: [0.3, 0.3, -0.9] as Vec3Tuple, boreCount: 1 as const, label: 'm07_grommet_carrier_brake_r' },
    { pos: [0.16, 0.41, -0.055] as Vec3Tuple, normal: [0, 0.3, -0.95] as Vec3Tuple, boreCount: 1 as const, label: 'm07_grommet_backbone_rear_brake' },
  ].forEach((g) => frameG.add(createInternalRoutingGrommet({ ...g, withSleeve: true })));

  // Fixed headstock cable guide & splash guard (mounted on frameG so it never clips backbone rails when steered)
  const guideShape = new THREE.Shape();
  guideShape.moveTo(-0.04, -0.006);
  guideShape.lineTo(0.14, -0.004);
  guideShape.lineTo(0.12, 0.008);
  guideShape.lineTo(-0.04, 0.008);
  guideShape.closePath();
  const guideGeo = new THREE.ExtrudeGeometry(guideShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  guideGeo.translate(0, 0, -0.0375);
  const nosePlate = new THREE.Mesh(guideGeo, m.matteBlack);
  nosePlate.position.set(0.46, 0.73, 0);
  nosePlate.rotation.z = -0.08;
  nosePlate.castShadow = true;
  frameG.add(nosePlate);

  const steererCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.032, 14),
    m.silverAluminum
  );
  steererCap.position.set(0.44, 0.75, 0);
  frameG.add(steererCap);

  // Continuous fixed lower headstock-to-manifold brake hose bridge joining bar hoses to front caliper lines
  [-1, 1].forEach((side) => {
    frameG.add(
      createCableHarness(
        [
          [0.48, 0.74, side * 0.022],
          [0.5, 0.56, side * 0.048],
          [0.55, 0.38, side * 0.072],
        ],
        0.0033,
        m.matteBlack,
        [[0.5, 0.56, side * 0.048]],
        m.cncBillet
      )
    );
  });

  registerLabelAnchor(ctx, {
    id: 'm07_frame_carrier',
    partId: 'm07_frame',
    label: 'A-Arm Headstock Carrier',
    detail: 'Bolted twin laser-cut gusset plates anchoring the front wishbones.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.54, 0.36, 0.072],
    leaderDir: [0.6, 0.2, 0.8],
  });
  registerLabelAnchor(ctx, {
    id: 'm07_frame_backbone',
    partId: 'm07_frame',
    label: 'Trail Twin Backbone Rails',
    detail: 'Sloped steel backbone rails with vertical seatpost mast.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.1, 0.68, 0.052],
    leaderDir: [0, 0.9, 0.4],
  });

  ctx.registerPart(
    'm07_frame',
    'Headstock Carrier & Trail Frame',
    'Chassis',
    'Heavy-duty matte-black tubular frame with bolted central dual-A-arm carrier tower and stable 3-wheel stance (no kickstand needed).',
    frameG,
    [0, 0.08, 0],
    {
      m07_front_suspension: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m07_swingarm: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      ...(isClassic
        ? {}
        : {
            m07_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] as Vec3Tuple },
          }),
      m07_seat: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m07_bars: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m07_drivetrain: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m07_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 2. Dual-A-Arm Front Suspension with Red Anodized Uprights & Twin Angled Shocks
  const suspG = new THREE.Group();
  const frontCalDX = -0.072;
  const frontCalDY = 0.054;
  const frontCalRotZ = Math.atan2(frontCalDY, frontCalDX) - Math.PI / 2;
  // Central rotating Pitman arm at steerer column base linked to dynamic tie-rods
  const pitmanPivot = new THREE.Group();
  pitmanPivot.position.set(0.476, 0.29, 0);
  pitmanPivot.add(createTubeBetween([0, 0, -0.044], [0, 0, 0.044], 0.01, m.redAnodized, 8, false));
  const pitmanCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.022, 10), m.anodizedGunmetal);
  pitmanPivot.add(pitmanCollar);
  [-0.04, 0.04].forEach((tz) => {
    const pitmanGrease = createGreaseFilmCollar({
      radius: 0.0085,
      width: 0.012,
      color: 0x2b74b8,
      name: `m07_pitman_tie_grease_${tz > 0 ? 'l' : 'r'}`,
    });
    pitmanGrease.rotation.x = Math.PI / 2;
    pitmanGrease.position.set(0.014, 0, tz);
    pitmanPivot.add(pitmanGrease);
  });
  suspG.add(pitmanPivot);

  const m07TieRods: Array<{
    mesh: THREE.Mesh;
    side: 1 | -1;
    pitmanLocal: Vec3Tuple;
    knucklePivot: Vec3Tuple;
    knuckleArmLocal: Vec3Tuple;
  }> = [];

  [-1, 1].forEach((side) => {
    const s = side as 1 | -1;
    const zIn = s * 0.068;
    const zOut = s * knuckleZ;
    const calZ = s * (trackHalf - 0.072);

    // Lower & upper fabricated A-arms + M8 suspension pivot thru-bolts with washer & Nyloc nut
    suspG.add(createTubeBetween([0.58, 0.25, zIn], [frontX, 0.24, zOut], 0.012, m.matteBlack));
    suspG.add(createTubeBetween([0.5, 0.25, zIn], [frontX, 0.24, zOut], 0.012, m.matteBlack));
    suspG.add(createTubeBetween([0.58, 0.38, zIn], [frontX, 0.38, zOut], 0.012, m.matteBlack));
    suspG.add(createTubeBetween([0.5, 0.38, zIn], [frontX, 0.38, zOut], 0.012, m.matteBlack));
    [0.25, 0.38].forEach((py, aIdx) => {
      suspG.add(
        createStandardFastenerBolt({
          size: 'M8',
          pos: [0.585, py, zIn],
          axis: [1, 0, 0],
          lengthMm: 92,
          withWasher: true,
          withNylocNut: true,
          name: `m07_aarm_m8_${s > 0 ? 'l' : 'r'}_${aIdx}`,
        })
      );
    });
    // Welded transverse cross-bridge tying lower A-arm legs beneath shockTab (eliminates floating tab!)
    suspG.add(createTubeBetween([0.589, 0.244, s * 0.27], [0.618, 0.244, s * 0.27], 0.011, m.matteBlack, 8, false));

    // Animated steering tie-rod driven by rotating Pitman arm & knuckle steering arm
    const rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 1, 8), m.steel);
    suspG.add(rodMesh);
    m07TieRods.push({
      mesh: rodMesh,
      side: s,
      pitmanLocal: [0.014, 0, s * 0.04],
      knucklePivot: [frontX, frontY, zOut],
      knuckleArmLocal: [-0.05, -0.03, 0],
    });

    // Twin diagonal coil-over shocks from central tower out to gusseted lower A-arm shock mounts
    suspG.add(
      createCoilShock(
        [0.54, 0.45, side * 0.065],
        [0.6, 0.255, side * 0.27],
        m.redAnodized,
        m,
        false
      )
    );
    const shockTab = createTrussPlateWithCutouts(
      [
        [-0.026, -0.016],
        [0.026, -0.016],
        [0.018, 0.022],
        [-0.018, 0.022],
      ],
      [
        [
          [-0.007, -0.004],
          [0.007, -0.004],
          [0.005, 0.01],
          [-0.005, 0.01],
        ],
      ],
      0.016,
      m.anodizedGunmetal
    );
    shockTab.rotation.y = Math.PI / 2;
    shockTab.position.set(0.6, 0.258, side * 0.27);
    suspG.add(shockTab);

    // Routed twin lower front hydraulic brake hoses from carrier tower along upper A-arms to calipers
    suspG.add(
      createCableHarness(
        [
          [0.55, 0.38, side * 0.072],
          [0.575, 0.395, side * 0.21],
          [0.585, 0.405, side * 0.34],
          [frontX - 0.0838, frontY + 0.0791, calZ],
        ],
        0.0034,
        m.matteBlack,
        [
          [0.575, 0.395, side * 0.21],
          [0.585, 0.405, side * 0.34],
        ],
        m.cncBillet
      )
    );

    // Steerable Red Anodized Billet Steering Knuckle, Stub Axle, Splash Guard & Caliper
    const knuckleSteerG = new THREE.Group();
    suspG.add(knuckleSteerG);
    ctx.addSteeringTarget?.({
      group: knuckleSteerG,
      pivotLocal: [frontX, frontY, zOut],
      axisLocal: [0, 1, 0],
      gain: 0.85,
      role: 'fork',
    });

    // Compact knuckle-mounted front MTB splash guard centered over tire (lean 14-seg arc keeps budget crisp)
    const gShape = new THREE.Shape();
    const gSegs = 14;
    const gA0 = Math.PI * 0.28;
    const gA1 = Math.PI * 0.72;
    for (let i = 0; i <= gSegs; i++) {
      const a = gA0 + (gA1 - gA0) * (i / gSegs);
      const gx = frontX + Math.cos(a) * 0.352;
      const gy = frontY + Math.sin(a) * 0.352;
      if (i === 0) gShape.moveTo(gx, gy);
      else gShape.lineTo(gx, gy);
    }
    for (let i = gSegs; i >= 0; i--) {
      const a = gA0 + (gA1 - gA0) * (i / gSegs);
      gShape.lineTo(frontX + Math.cos(a) * 0.344, frontY + Math.sin(a) * 0.344);
    }
    gShape.closePath();
    const gGeo = new THREE.ExtrudeGeometry(gShape, {
      depth: 0.106,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.002,
      bevelSegments: 1,
    });
    gGeo.translate(0, 0, -0.053);
    const frontGuard = new THREE.Mesh(gGeo, m.matteBlack);
    frontGuard.position.z = side * trackHalf;
    frontGuard.castShadow = true;
    knuckleSteerG.add(frontGuard);
    const guardZ = side * (trackHalf - 0.052);
    [
      [0.015, Math.PI * 0.36],
      [-0.015, Math.PI * 0.64],
    ].forEach(([dxTop, ang]) => {
      knuckleSteerG.add(
        createTubeBetween(
          [frontX + dxTop, frontY + 0.068, zOut],
          [
            frontX + Math.cos(ang) * 0.348,
            frontY + Math.sin(ang) * 0.348,
            guardZ,
          ],
          0.0055,
          m.frameBlack,
          6,
          false
        )
      );
    });

    const knuckle = createTrussPlateWithCutouts(
      [
        [-0.024, -0.072],
        [0.024, -0.072],
        [0.026, 0.072],
        [-0.026, 0.072],
      ],
      [
        [
          [-0.01, -0.022],
          [0.01, -0.022],
          [0.01, 0.022],
          [-0.01, 0.022],
        ],
      ],
      0.032,
      m.redAnodized
    );
    knuckle.position.set(frontX, frontY, zOut);
    knuckleSteerG.add(knuckle);

    // CNC billet steering arm tab connecting knuckle to tie-rod end
    knuckleSteerG.add(
      createTubeBetween(
        [frontX - 0.022, 0.29, zOut],
        [frontX - 0.05, 0.29, zOut],
        0.008,
        m.redAnodized,
        8
      )
    );

    // SHCS kingpin & pinch bolts on red anodized upright + M8 kingpin bolt & Viton O-ring seal
    knuckleSteerG.add(
      createHardwareFasteners(
        [
          { pos: [frontX, frontY - 0.072, zOut], dir: [0, -1, 0] },
          { pos: [frontX + 0.025, frontY + 0.044, zOut], dir: [1, 0, 0] },
          { pos: [frontX + 0.025, frontY - 0.044, zOut], dir: [1, 0, 0] },
        ],
        0.0052,
        0.005,
        m.cncBillet
      )
    );
    knuckleSteerG.add(
      createStandardFastenerBolt({
        size: 'M8',
        pos: [frontX, frontY + 0.072, zOut],
        axis: [0, 1, 0],
        lengthMm: 22,
        withWasher: true,
        name: `m07_kingpin_m8_${s > 0 ? 'l' : 'r'}`,
      })
    );
    knuckleSteerG.add(
      createOringSealRing({
        pos: [frontX, 0.393, zOut],
        axis: [0, 1, 0],
        radius: 0.015,
        tubeR: 0.0012,
        name: `m07_kingpin_oring_${s > 0 ? 'l' : 'r'}`,
      })
    );

    // Stub axle spindle engaging wheel axle/locknut cleanly inboard of disc rotor
    knuckleSteerG.add(
      createTubeBetween(
        [frontX, frontY, zOut],
        [frontX, frontY, side * (trackHalf - 0.078)],
        0.012,
        m.steel,
        12,
        false
      )
    );

    // CNC caliper post-mount ears clearing rotor while anchoring inward caliper to knuckle
    knuckleSteerG.add(
      createTubeBetween(
        [frontX - 0.02, frontY + 0.056, zOut],
        [frontX - 0.056, frontY + 0.068, side * (trackHalf - 0.086)],
        0.0065,
        m.redAnodized,
        8
      )
    );
    knuckleSteerG.add(
      createTubeBetween(
        [frontX - 0.02, frontY + 0.024, zOut],
        [frontX - 0.072, frontY + 0.042, side * (trackHalf - 0.086)],
        0.0065,
        m.redAnodized,
        8
      )
    );

    // Hydraulic front caliper at r = 0.090m, z = side * (trackHalf - 0.072) straddling discR = 0.10m rotor
    const fCal = createHydraulicCaliper(m.matteBlack, m.steel);
    fCal.position.set(frontX + frontCalDX, frontY + frontCalDY, calZ);
    fCal.rotation.z = frontCalRotZ;
    knuckleSteerG.add(fCal);
    [0.01, -0.01].forEach((dy, bIdx) => {
      knuckleSteerG.add(
        createStandardFastenerBolt({
          size: 'M5',
          pos: [frontX + frontCalDX, frontY + frontCalDY + dy, calZ - s * 0.013],
          axis: [0, 0, -s],
          lengthMm: 16,
          withWasher: true,
          name: `m07_front_caliper_m5_${s > 0 ? 'l' : 'r'}_${bIdx}`,
        })
      );
    });

    // Twin sintered copper-bronze brake pads straddling front disc rotor (0.55 mm clearance)
    const fPads = createFrictionBrakePadPair({
      radius: 0.1,
      thickness: 0.004,
      padWidth: 0.026,
      angleRad: Math.atan2(frontCalDY, frontCalDX),
      sideZ: calZ,
      name: `m07_front_pads_${s > 0 ? 'l' : 'r'}`,
    });
    fPads.position.x = frontX;
    fPads.position.y = frontY;
    knuckleSteerG.add(fPads);

    // Precision upper/lower kingpin 2RS ball bearings with amber PTFE grease bead
    [0.388, 0.252].forEach((ky, idx) => {
      const kpBrg = createPrecisionBallBearing({
        outerR: 0.017,
        innerR: 0.009,
        width: 0.0085,
        sealColor: 0xdc2626,
        showGrease: true,
        greaseColor: 0xc88b2e,
        name: `m07_kingpin_bearing_${s > 0 ? 'l' : 'r'}_${idx}`,
      });
      kpBrg.rotation.x = Math.PI / 2;
      kpBrg.position.set(frontX, ky, zOut);
      knuckleSteerG.add(kpBrg);
    });

    // PTFE grease film collar & Viton O-ring seal on outer steering-arm tie-rod ball joint
    const rodGrease = createGreaseFilmCollar({
      radius: 0.008,
      width: 0.011,
      color: 0x2b74b8,
      name: `m07_tierod_outer_grease_${s > 0 ? 'l' : 'r'}`,
    });
    rodGrease.rotation.x = Math.PI / 2;
    rodGrease.position.set(frontX - 0.05, 0.29, zOut);
    knuckleSteerG.add(rodGrease);
    knuckleSteerG.add(
      createOringSealRing({
        pos: [frontX - 0.05, 0.29, zOut + s * 0.0065],
        axis: [0, 1, 0],
        radius: 0.0085,
        tubeR: 0.001,
        name: `m07_tierod_oring_${s > 0 ? 'l' : 'r'}`,
      })
    );
  });

  // Live Pitman arm & dual tie-rod kinematic update
  const m07Up = new THREE.Vector3(0, 1, 0);
  const m07P0 = new THREE.Vector3();
  const m07P1 = new THREE.Vector3();
  const m07Dir = new THREE.Vector3();
  const updateM07Linkage = (steerRad: number) => {
    const theta = steerRad * 0.85;
    pitmanPivot.rotation.y = theta;
    const ca = Math.cos(theta);
    const sa = Math.sin(theta);
    for (const r of m07TieRods) {
      m07P0.set(
        pitmanPivot.position.x + r.pitmanLocal[0] * ca + r.pitmanLocal[2] * sa,
        pitmanPivot.position.y + r.pitmanLocal[1],
        pitmanPivot.position.z - r.pitmanLocal[0] * sa + r.pitmanLocal[2] * ca
      );
      m07P1.set(
        r.knucklePivot[0] + r.knuckleArmLocal[0] * ca + r.knuckleArmLocal[2] * sa,
        r.knucklePivot[1] + r.knuckleArmLocal[1],
        r.knucklePivot[2] - r.knuckleArmLocal[0] * sa + r.knuckleArmLocal[2] * ca
      );
      m07Dir.subVectors(m07P1, m07P0);
      r.mesh.position.copy(m07P0).add(m07P1).multiplyScalar(0.5);
      r.mesh.scale.set(1, Math.max(0.01, m07Dir.length()), 1);
      r.mesh.quaternion.setFromUnitVectors(m07Up, m07Dir.normalize());
    }
  };
  updateM07Linkage(0);
  ctx.addLinkageCallback?.(updateM07Linkage);

  registerLabelAnchor(ctx, {
    id: 'm07_susp_arms',
    partId: 'm07_front_suspension',
    label: 'Dual-A-Arm Control Arms',
    detail: 'Independent fabricated upper and lower trail wishbones with tie-rods.',
    category: 'Suspension',
    targetObject: suspG,
    localOffset: [0.6, 0.38, 0.24],
    leaderDir: [0.4, 0.5, 0.8],
  });
  registerLabelAnchor(ctx, {
    id: 'm07_susp_shocks',
    partId: 'm07_front_suspension',
    label: 'Twin Diagonal Coil Shocks',
    detail: 'Long-travel red-collar dampers braced to the central carrier tower.',
    category: 'Suspension',
    targetObject: suspG,
    localOffset: [0.57, 0.37, -0.16],
    leaderDir: [0.3, 0.8, -0.5],
  });
  registerLabelAnchor(ctx, {
    id: 'm07_susp_knuckles',
    partId: 'm07_front_suspension',
    label: 'Red Anodized Steering Knuckles',
    detail: 'Slotted CNC uprights carrying stub axles and inward calipers.',
    category: 'Suspension',
    targetObject: suspG,
    localOffset: [frontX, frontY, knuckleZ],
    leaderDir: [0.3, 0.3, 0.9],
  });

  ctx.registerPart(
    'm07_front_suspension',
    'Dual-A-Arm Front End & Red Knuckles',
    'Suspension',
    'Long-travel independent double-A-arm front suspension with twin angled coil-overs, steel tie-rods, and red anodized uprights.',
    suspG,
    [0.44, 0.1, 0],
    {
      m07_front_wheel_left: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m07_front_wheel_right: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, -1] },
    }
  );

  // 3. Left & Right 24" Knobby MTB Front Wheels
  [-1, 1].forEach((side) => {
    const isLeft = side > 0;
    const fwG = new THREE.Group();
    fwG.position.set(frontX, frontY, side * trackHalf);
    const fwSpin = createFatWheel(
      {
        outerR: 0.32,
        tubeR: 0.044,
        rimColorMat: m.rimBlack,
        spokeStyle: 'wire',
        treadStyle: 'mx_knobby',
        hasMotor: false,
        discSide: isLeft ? -1 : 1,
        discR: 0.1,
        showReflector: false,
        partId: isLeft ? 'm07_front_wheel_left' : 'm07_front_wheel_right',
        labelCategory: 'Wheels',
        ctx,
      },
      m
    );
    fwG.add(fwSpin);
    // Swept radial brake-pad burnish overlay on both faces of spinning front rotor (z = discSide * 0.072)
    const fDiscSide = isLeft ? -1 : 1;
    const fBurnish = createSweptRotorBurnishOverlay({
      outerR: 0.098,
      innerR: 0.068,
      zOffset: 0.0022,
      name: `m07_front_rotor_burnish_${isLeft ? 'l' : 'r'}`,
    });
    fBurnish.position.z = fDiscSide * 0.072;
    fwSpin.add(fBurnish);

    // Front wheel hub 2RS cartridge bearings + PTFE grease collar on stub axle
    [-0.044, 0.044].forEach((hz) => {
      const wBrg = createPrecisionBallBearing({
        outerR: 0.02,
        innerR: 0.01,
        width: 0.008,
        sealColor: 0x1d4ed8,
        showGrease: true,
        greaseColor: 0xc88b2e,
        name: `m07_front_hub_bearing_${isLeft ? 'l' : 'r'}_${hz > 0 ? 'p' : 'n'}`,
      });
      wBrg.position.z = hz;
      fwG.add(wBrg);
    });
    const fAxleGrease = createGreaseFilmCollar({
      radius: 0.0125,
      width: 0.016,
      color: 0x2b74b8,
      name: `m07_front_axle_grease_${isLeft ? 'l' : 'r'}`,
    });
    fAxleGrease.position.z = fDiscSide * 0.058;
    fwG.add(fAxleGrease);

    ctx.setFrontWheelSpin(fwSpin);
    {
      const carrier = new THREE.Group();
      for (const c of [...fwG.children]) carrier.add(c);
      fwG.add(carrier);
      ctx.addSteeringTarget?.({
        group: carrier,
        pivotLocal: [0, 0, side * (knuckleZ - trackHalf)],
        axisLocal: [0, 1, 0],
        gain: 0.85,
        role: 'wheel',
      });
    }
    ctx.registerPart(
      isLeft ? 'm07_front_wheel_left' : 'm07_front_wheel_right',
      isLeft ? 'Front Left 24" Knobby Wheel' : 'Front Right 24" Knobby Wheel',
      'Wheels',
      '24-inch wire-spoked off-road knobby MTB wheel paired with inward-mounted hydraulic disc rotor.',
      fwG,
      [0.42, 0.02, side * 0.44]
    );
  });

  // 4. Rear Swingarm, Rear Coil Shock & 24" Hub Motor Wheel
  const swingG = new THREE.Group();
  const piv = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.21, 14), m.frameBlack);
  piv.rotation.x = Math.PI / 2;
  piv.position.set(-0.24, 0.33, 0);
  swingG.add(piv);
  [-0.109, 0.109].forEach((pz) => {
    const pivBrg = createPrecisionBallBearing({
      outerR: 0.025,
      innerR: 0.014,
      width: 0.009,
      sealColor: 0xd95f18,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: `m07_swingarm_pivot_bearing_${pz > 0 ? 'r' : 'l'}`,
    });
    pivBrg.position.set(-0.24, 0.33, pz);
    swingG.add(pivBrg);
  });
  const pivGrease = createGreaseFilmCollar({
    radius: 0.0145,
    width: 0.018,
    color: 0x2b74b8,
    name: 'm07_swingarm_pivot_grease',
  });
  pivGrease.position.set(-0.24, 0.33, 0.116);
  swingG.add(pivGrease);

  [-0.114, 0.114].forEach((z) => {
    swingG.add(
      createTubeBetween([-0.24, 0.33, z * 0.88], [rearAxle[0], rearAxle[1], z], 0.015, m.frameBlack)
    );
    swingG.add(
      createTubeBetween([-0.26, 0.54, z * 0.6], [rearAxle[0], rearAxle[1], z], 0.012, m.frameBlack)
    );
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.052, 0.014), m.frameBlack);
    drop.position.set(rearAxle[0], rearAxle[1], z);
    swingG.add(drop);
  });
  // Upper swingarm crossbar cleanly ahead of rear tire for front fender bridge mount
  swingG.add(createTubeBetween([-0.352, 0.492, -0.078], [-0.352, 0.492, 0.078], 0.011, m.frameBlack, 10));

  // Rear hydraulic caliper aligned dead-center on rotor plane z = -0.072, r = 0.090m on discR = 0.10m rotor
  const rearCalDX = 0.045;
  const rearCalDY = 0.078;
  swingG.add(
    createTubeBetween(
      [rearAxle[0] + rearCalDX, rearAxle[1] + 0.024, -0.109],
      [rearAxle[0] + rearCalDX, rearAxle[1] + 0.069, -0.083],
      0.0065,
      m.frameBlack,
      8
    )
  );
  const rCal = createHydraulicCaliper(m.matteBlack, m.steel);
  rCal.position.set(rearAxle[0] + rearCalDX, rearAxle[1] + rearCalDY, -0.072);
  rCal.rotation.z = Math.atan2(rearCalDY, rearCalDX) - Math.PI / 2;
  swingG.add(rCal);
  [0.01, -0.01].forEach((dy, bIdx) => {
    swingG.add(
      createStandardFastenerBolt({
        size: 'M5',
        pos: [rearAxle[0] + rearCalDX, rearAxle[1] + rearCalDY + dy, -0.085],
        axis: [0, 0, -1],
        lengthMm: 16,
        withWasher: true,
        name: `m07_rear_caliper_m5_${bIdx}`,
      })
    );
  });
  // Left swingarm rear brake hose routing grommet
  swingG.add(
    createInternalRoutingGrommet({
      pos: [-0.56, 0.335, -0.116],
      normal: [0, 0.25, -0.97],
      tangent: [1, 0, 0],
      boreCount: 1,
      withSleeve: true,
      label: 'm07_grommet_swingarm_brake_out',
    })
  );

  // Twin sintered copper-bronze brake pads straddling rear disc rotor cleanly
  const rPads = createFrictionBrakePadPair({
    radius: 0.1,
    thickness: 0.004,
    padWidth: 0.026,
    angleRad: Math.atan2(rearCalDY, rearCalDX),
    sideZ: -0.072,
    name: 'm07_rear_brake_pads',
  });
  rPads.position.x = rearAxle[0];
  rPads.position.y = rearAxle[1];
  swingG.add(rPads);

  // Continuous clamped rear hydraulic brake line along left swingarm -> rear caliper banjo
  swingG.add(
    createCableHarness(
      [
        [-0.24, 0.33, -0.098],
        [-0.44, 0.34, -0.108],
        [rearAxle[0] + 0.0685, rearAxle[1] + 0.0927, -0.072],
      ],
      0.0034,
      m.matteBlack,
      [[-0.44, 0.34, -0.108]],
      m.cncBillet
    )
  );

  ctx.registerPart(
    'm07_swingarm',
    'Rear Trail Swingarm',
    'Chassis',
    'Triangulated tubular rear swingarm with forged axle dropouts and left-side hydraulic disc caliper.',
    swingG,
    [-0.28, -0.1, 0],
    {
      m07_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m07_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  const shockG = new THREE.Group();
  shockG.add(createCoilShock([-0.24, 0.62, 0], [-0.34, 0.34, 0], m.redAnodized, m, false));
  shockG.add(
    createStandardFastenerBolt({
      size: 'M8',
      pos: [-0.24, 0.62, 0.016],
      axis: [0, 0, 1],
      lengthMm: 32,
      withWasher: true,
      withNylocNut: true,
      name: 'm07_rear_monoshock_m8_upper',
    })
  );
  ctx.registerPart(
    'm07_shocks',
    'Central Rear Coil Monoshock',
    'Suspension',
    'Rear hydraulic coil-over monoshock with red anodized preload collar bridging the main seat mast and swingarm.',
    shockG,
    [-0.2, 0.14, 0.28]
  );

  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createFatWheel(
    {
      outerR: 0.32,
      tubeR: 0.048,
      rimColorMat: m.rimBlack,
      spokeStyle: 'wire',
      treadStyle: 'mx_knobby',
      hasMotor: !isClassic,
      discSide: -1,
      discR: 0.1,
      showReflector: false,
      structuralBatteryHub: !isClassic,
      partId: 'm07_rear_wheel',
      labelCategory: isClassic ? 'Wheels' : 'Powertrain',
      ctx,
    },
    m
  );
  rwG.add(rwSpin);
  // Swept radial brake-pad burnish overlay on spinning rear disc rotor (z = -0.072)
  const rBurnish = createSweptRotorBurnishOverlay({
    outerR: 0.098,
    innerR: 0.068,
    zOffset: 0.0022,
    name: 'm07_rear_rotor_burnish',
  });
  rBurnish.position.z = -0.072;
  rwSpin.add(rBurnish);

  // Rear wheel hub 2RS cartridge bearings + PTFE axle grease collars
  [-0.056, 0.056].forEach((rz) => {
    const rwBrg = createPrecisionBallBearing({
      outerR: 0.022,
      innerR: 0.012,
      width: 0.009,
      sealColor: 0x0284c7,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: `m07_rear_hub_bearing_${rz > 0 ? 'r' : 'l'}`,
    });
    rwBrg.position.z = rz;
    rwG.add(rwBrg);
  });
  const rAxleGrease = createGreaseFilmCollar({
    radius: 0.0125,
    width: 0.02,
    color: 0x2b74b8,
    name: 'm07_rear_axle_grease',
  });
  rAxleGrease.position.z = -0.062;
  rwG.add(rAxleGrease);
  rwG.add(
    createOringSealRing({
      pos: [0, 0, -0.062],
      axis: [0, 0, 1],
      radius: 0.021,
      tubeR: 0.0012,
      name: 'm07_rear_hub_endcap_oring',
    })
  );

  ctx.setRearWheelSpin(rwSpin);
  ctx.registerPart(
    'm07_rear_wheel',
    isClassic ? 'Rear 24" Classic Knobby Wheel' : 'Rear 24" Hub Motor Knobby Wheel',
    isClassic ? 'Wheels' : 'Powertrain',
    isClassic
      ? 'Pure non-electric 24-inch wire-laced knobby trail rear wheel with mechanical cassette freehub and disc brake.'
      : '24-inch wire-laced rear brushless hub motor wrapped in aggressive trail knobby rubber.',
    rwG,
    [-0.54, 0.0, 0],
    {
      m07_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // 5. Slope-Matched Lower-Backbone Cradle Battery Pack (omitted in Non-Electric Classics view!)
  if (!isClassic) {
  const batG = new THREE.Group();
  const railSlope = Math.atan2(0.5 - 0.33, 0.46 - -0.18);
  const railLen = Math.hypot(0.46 - -0.18, 0.5 - 0.33);
  const railCenterT = 0.58;
  const batMountG = new THREE.Group();
  batMountG.position.set(-0.18 + 0.64 * railCenterT, 0.33 + 0.17 * railCenterT, 0);
  batMountG.rotation.z = railSlope;
  batG.add(batMountG);

  // Extruded aluminum cradle tray seated dead flush atop the twin lower backbone rails (local y = +0.016)
  const trayPlate = new THREE.Mesh(new THREE.BoxGeometry(0.368, 0.016, 0.098), m.silverAluminum);
  trayPlate.position.set(0, 0.022, 0);
  trayPlate.castShadow = true;
  batMountG.add(trayPlate);

  [-0.178, 0.178].forEach((lx) => {
    const endStop = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.036, 0.098), m.frameBlack);
    endStop.position.set(lx, 0.036, 0);
    batMountG.add(endStop);
  });

  // Contoured wedge lithium trail pack sitting snugly inside tray, clearing upper rail & rear drivetrain
  const batShape = new THREE.Shape();
  batShape.moveTo(-0.165, 0.036);
  batShape.lineTo(0.165, 0.036);
  batShape.lineTo(0.165, 0.114);
  batShape.lineTo(0.136, 0.128);
  batShape.lineTo(-0.136, 0.15);
  batShape.lineTo(-0.165, 0.134);
  batShape.closePath();

  const batGeo = new THREE.ExtrudeGeometry(batShape, {
    depth: 0.078,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
  });
  batGeo.translate(0, 0, -0.039);
  const batBody = new THREE.Mesh(batGeo, m.matteBlack);
  batBody.castShadow = true;
  batBody.receiveShadow = true;
  batMountG.add(batBody);

  // Hinged gunmetal armor hatch with red anodized seam & corner billet fasteners
  const batLidPivot = new THREE.Group();
  batLidPivot.position.set(0, 0.142, 0.046);
  batMountG.add(batLidPivot);
  const sidePod = createChamferedEnclosure(0.24, 0.062, 0.095, 0.01, m.anodizedGunmetal, {
    louvers: 3,
    boltMat: m.cncBillet,
    seamMat: m.redAnodized,
    bevel: 0.004,
  });
  sidePod.position.set(0, -0.054, -0.046);
  batLidPivot.add(sidePod);
  registerCompartmentSubgroup(ctx, {
    id: 'm07_battery_hatch',
    partId: 'm07_battery',
    label: 'Battery Access Hatch',
    group: batLidPivot,
    pivotLocal: [0, 0.142, 0.046],
    axisLocal: [1, 0, 0],
    maxAngleDeg: 70,
    motionType: 'hinge',
  });

  // Keylock cylinder & weatherproof charge port
  const keyLock = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 12), m.chrome);
  keyLock.rotation.x = Math.PI / 2;
  keyLock.position.set(0.118, 0.112, 0.048);
  batMountG.add(keyLock);

  const chargePort = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 12), m.frameBlack);
  chargePort.rotation.x = Math.PI / 2;
  chargePort.position.set(-0.122, 0.066, 0.048);
  batMountG.add(chargePort);

  // Twin CNC rail clamp saddles & wrap-around retention straps seated cleanly atop both lower backbone tubes
  [-0.112, 0.112].forEach((lx) => {
    const tRail = railCenterT + lx / railLen;
    const zRail = 0.048 * (1.15 - 0.45 * tRail);

    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.126, 0.104), m.frameBlack);
    strap.position.set(lx, 0.088, 0);
    strap.castShadow = true;
    batMountG.add(strap);

    [-zRail, zRail].forEach((lz) => {
      const sideSign = lz > 0 ? 1 : -1;
      // Upper saddle cap resting flush on rail top (+4mm seat overlap, <15mm socket tolerance)
      const saddleCap = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.014, 0.026), m.frameBlack);
      saddleCap.position.set(lx, 0.016, lz);
      batMountG.add(saddleCap);

      // Outer clamp flange & silver billet web hugging side of tube cleanly
      const sideEar = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.026, 0.008), m.silverAluminum);
      sideEar.position.set(lx, 0.005, lz + sideSign * 0.016);
      batMountG.add(sideEar);
    });
  });

  registerLabelAnchor(ctx, {
    id: 'm07_bat_hatch',
    partId: 'm07_battery',
    label: '48V Trail Battery & Service Hatch',
    detail: 'Sloped backbone lithium pack with 70° hinged gunmetal hatch.',
    category: 'Powertrain',
    targetObject: batLidPivot,
    localOffset: [0, -0.05, 0.01],
    leaderDir: [0.2, 0.4, 0.9],
  });

  ctx.registerPart(
    'm07_battery',
    '48V Trail Triangle Battery',
    'Powertrain',
    'Weatherproof matte-black lithium pack strapped cleanly atop the sloped lower backbone cradle rails.',
    batG,
    [0.0, 0.04, 0.38]
  );
  } else {
    // Pure non-electric Classic matte olive/charcoal zippered canvas roll + bottle/pump cage (zero red battery look!)
    const toolG = new THREE.Group();
    const railSlope = Math.atan2(0.5 - 0.33, 0.46 - -0.18);
    const railCenterT = 0.56;
    const mountG = new THREE.Group();
    mountG.position.set(-0.18 + 0.64 * railCenterT, 0.33 + 0.17 * railCenterT, 0);
    mountG.rotation.z = railSlope;
    toolG.add(mountG);

    const oliveCanvasMat = new THREE.MeshStandardMaterial({
      color: 0x3f4a3c,
      roughness: 0.88,
      metalness: 0.04,
    });
    // Cylindrical matte-olive canvas tool roll strapped directly atop lower rails
    const toolRoll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.21, 18),
      oliveCanvasMat
    );
    toolRoll.rotation.z = Math.PI / 2;
    toolRoll.position.set(-0.045, 0.052, 0);
    toolRoll.castShadow = true;
    mountG.add(toolRoll);

    // Charcoal nylon retention straps
    [-0.1, 0.01].forEach((sx) => {
      const strap = new THREE.Mesh(
        new THREE.TorusGeometry(0.037, 0.0045, 8, 18),
        m.matteBlack
      );
      strap.rotation.y = Math.PI / 2;
      strap.position.set(sx, 0.052, 0);
      mountG.add(strap);
    });

    // Matte-charcoal mini bottle + hand-pump cage forward of canvas roll
    const cageBase = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.012, 0.076), m.matteBlack);
    cageBase.position.set(0.115, 0.022, 0);
    mountG.add(cageBase);
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.029, 0.029, 0.11, 16),
      m.anodizedGunmetal
    );
    bottle.position.set(0.115, 0.078, 0);
    mountG.add(bottle);

    const capPivot = new THREE.Group();
    capPivot.position.set(0.115, 0.133, 0);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.018, 14), m.matteBlack);
    cap.position.y = 0.009;
    capPivot.add(cap);
    mountG.add(capPivot);

    registerCompartmentSubgroup(ctx, {
      id: 'm07_classic_toolcase',
      partId: 'm07_toolbox',
      label: 'Tool Roll & Bottle',
      group: capPivot,
      pivotLocal: [0, 0, 0],
      axisLocal: [0, 0, 1],
      maxAngleDeg: 55,
      motionType: 'hinge',
    });

    ctx.registerPart(
      'm07_toolbox',
      'Classic Canvas Tool Roll & Bottle Cage',
      'Accessories',
      'Pure mechanical matte-olive canvas tool roll with nylon straps paired with a charcoal water bottle and pump cage.',
      toolG,
      [0.0, 0.08, 0.32]
    );
  }

  // 6. MTB Saddle (or Extended 2-Seater)
  if (ctx.twoSeaterMode) {
    buildExtendedTwoSeater(ctx, {
      id: 'm07_seat',
      ox: -0.36,
      oy: 0.75,
      riderLen: 0.25,
      passLen: 0.44,
      stepY: 0.045,
      backHeight: 0.27,
      backLean: -0.17,
      frontLift: 0.02,
      pipingMat: m.redAnodized,
      cowlMat: m.matteBlack,
      supportMounts: [
        [
          [-0.5, 0.415, -0.104],
          [-0.78, 0.785, -0.104],
        ],
        [
          [-0.5, 0.415, 0.104],
          [-0.78, 0.785, 0.104],
        ],
        [
          [-0.36, 0.728, -0.104],
          [-0.68, 0.785, -0.104],
        ],
        [
          [-0.36, 0.728, 0.104],
          [-0.68, 0.785, 0.104],
        ],
      ],
      pegPos: [-0.46, 0.34, 0.13],
      mechanicalFits: {
        m07_frame: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      },
    });
  } else {
    const seatG = new THREE.Group();
    const saddleLoop = (cy: number, hy: number, hz: number): Array<[number, number]> => {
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
    const sMesh = createLoftedHull(
      [
        { x: -0.435, points: saddleLoop(0.802, 0.022, 0.072) },
        { x: -0.37, points: saddleLoop(0.790, 0.024, 0.074) },
        { x: -0.29, points: saddleLoop(0.782, 0.020, 0.046) },
        { x: -0.21, points: saddleLoop(0.782, 0.017, 0.028) },
        { x: -0.145, points: saddleLoop(0.786, 0.014, 0.022) },
      ],
      true,
      m.seatLeather
    );
    seatG.add(sMesh);

    const railClamp = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.018, 0.058), m.cncBillet);
    railClamp.position.set(-0.28, 0.758, 0);
    seatG.add(railClamp);
    [-1, 1].forEach((s) => {
      seatG.add(
        createStandardFastenerBolt({
          size: 'M6',
          pos: [-0.28, 0.758, s * 0.0295],
          axis: [0, 0, s],
          lengthMm: 20,
          withWasher: true,
          name: `m07_seat_clamp_m6_${s > 0 ? 'l' : 'r'}`,
        })
      );
    });

    [-0.026, 0.026].forEach((z) => {
      seatG.add(createTubeBetween([-0.37, 0.764, z], [-0.21, 0.762, z], 0.004, m.steel, 8));
    });

    registerLabelAnchor(ctx, {
      id: 'm07_seat_mtb',
      partId: 'm07_seat',
      label: 'Tapered Trail MTB Saddle',
      detail: 'Ergonomic matte-black trail saddle on twin steel rails.',
      category: 'Bodywork',
      targetObject: seatG,
      localOffset: [-0.3, 0.81, 0],
      leaderDir: [-0.2, 1, 0],
    });
    ctx.registerPart(
      'm07_seat',
      'Contoured Trail MTB Saddle',
      'Bodywork',
      'Ergonomic tapered matte-black trail saddle (46mm nose to 148mm rear) on twin steel rails and CNC clamp.',
      seatG,
      [-0.14, 0.36, 0]
    );
  }

  // 7. Wide MTB Riser Handlebars & Red Lock-On Collars (nosePlate now fixed on frameG)
  const barG = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.036, 0.095), m.matteBlack);
  stem.position.set(0.42, 0.95, 0);
  barG.add(stem);
  [-0.032, 0.032].forEach((dz) => {
    barG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [0.42, 0.9685, dz],
        axis: [0, 1, 0],
        lengthMm: 18,
        withWasher: true,
        name: `m07_stem_m6_${dz > 0 ? 'l' : 'r'}`,
      })
    );
  });

  [-1, 1].forEach((side) => {
    barG.add(
      createCurvedTube(
        [
          [0.42, 0.95, side * 0.04],
          [0.34, 1.03, side * 0.16],
          [0.24, 1.06, side * 0.36],
        ],
        0.013,
        m.frameBlack,
        14,
        8
      )
    );
    // Hydraulic brake cable sweep from lever down to headstock guide with billet P-clamps
    barG.add(
      createCableHarness(
        [
          [0.28, 1.045, side * 0.21],
          [0.43, 0.91, side * 0.11],
          [0.48, 0.74, side * 0.022],
        ],
        0.0032,
        m.matteBlack,
        [[0.43, 0.91, side * 0.11]],
        m.cncBillet
      )
    );
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.125, 10),
      m.knurledGrip
    );
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0.24, 1.06, side * 0.31);
    barG.add(grip);

    // Signature red lock-on grip collars
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0185, 0.0185, 0.016, 12),
      m.redAnodized
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0.24, 1.06, side * 0.252);
    barG.add(collar);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.01, 0.088), m.matteBlack);
    lever.position.set(0.28, 1.045, side * 0.21);
    lever.rotation.y = side * 0.22;
    barG.add(lever);
  });

  const barSteer = new THREE.Group();
  for (const c of [...barG.children]) barSteer.add(c);
  barG.add(barSteer);
  ctx.addSteeringTarget?.({
    group: barSteer,
    pivotLocal: headPivot,
    axisLocal: headAxisNorm,
    gain: 1,
    role: 'bars',
  });
  registerLabelAnchor(ctx, {
    id: 'm07_bars_riser',
    partId: 'm07_bars',
    label: 'MTB Riser Bars & Lock-On Grips',
    detail: 'Wide ergonomic backswept riser bars with red lock-on collars.',
    category: 'Cockpit',
    targetObject: barSteer,
    localOffset: [0.25, 1.06, 0.28],
    leaderDir: [0.2, 0.8, 0.6],
  });
  ctx.registerPart(
    'm07_bars',
    'MTB Riser Bars & Nose Fairing',
    'Cockpit',
    'Wide MTB riser handlebars with red anodized lock-on grip collars and forward headstock fairing plate.',
    barG,
    [0.14, 0.42, 0]
  );

  // 8. Drivetrain & Lighting
  const dtG = buildDrivetrainAssembly(ctx, [-0.18, 0.33, 0], [rearAxle[0], rearAxle[1], 0], 0.105, 'm07_drivetrain');
  ctx.registerPart(
    'm07_drivetrain',
    'Crankset & Chain Drivetrain',
    'Drivetrain',
    'Alloy trail crankset with closed roller chain, rear derailleur, and platform pedals.',
    dtG,
    [0, -0.14, 0.34]
  );

  const lightG = new THREE.Group();
  const hlExpG = new THREE.Group();
  lightG.add(hlExpG);
  registerSubgroupExplode(ctx, hlExpG, [0.38, 0.22, 0], 'macro');
  const hlSteerG = new THREE.Group();
  hlExpG.add(hlSteerG);
  ctx.addSteeringTarget?.({
    group: hlSteerG,
    pivotLocal: headPivot,
    axisLocal: headAxisNorm,
    gain: 1,
    role: 'bars',
  });
  hlSteerG.add(createTubeBetween([0.45, 0.82, 0], [0.51, 0.82, 0], 0.008, m.frameBlack));
  const hlBody = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.042, 0.105), m.frameBlack);
  hlBody.position.set(0.53, 0.82, 0);
  hlSteerG.add(hlBody);

  const hlLens = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.032, 0.092), m.ledDiffuser);
  hlLens.position.set(0.56, 0.82, 0);
  hlSteerG.add(hlLens);
  ctx.addHeadlightLens(hlLens);
  const hlShield = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.038, 0.1), m.smokedPolycarbonate);
  hlShield.position.set(0.567, 0.82, 0);
  hlSteerG.add(hlShield);

  const tlExpG = new THREE.Group();
  lightG.add(tlExpG);
  registerSubgroupExplode(ctx, tlExpG, [-0.36, 0.24, 0], 'macro');
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  tlExpG.add(createTubeBetween([-0.28, 0.72, 0], [-0.36, 0.72, 0], 0.007, m.frameBlack));
  const tlBezel = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, 0.086), m.matteBlack);
  tlBezel.position.set(-0.365, 0.72, 0);
  tlExpG.add(tlBezel);
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.072), tlMat);
  tl.position.set(-0.376, 0.72, 0);
  tlExpG.add(tl);
  ctx.addTaillightLens(tl);

  attachHeadlightBeam(ctx, hlSteerG, 0.57, 0.82, 0);

  registerLabelAnchor(ctx, {
    id: 'm07_lights_part',
    partId: 'm07_lights',
    tier: 'part',
    label: 'Trail LED Headlamp & Rear Lamp',
    category: 'Lighting',
    targetObject: hlExpG,
    localOffset: [0.56, 0.82, 0],
    leaderDir: [0.9, 0.4, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm07_lights_hl',
    partId: 'm07_lights',
    label: 'Trail LED Flood Headlamp',
    detail: 'High-output forward bar LED lamp with smoked lens shield.',
    category: 'Lighting',
    targetObject: hlExpG,
    localOffset: [0.56, 0.82, 0],
    leaderDir: [0.9, 0.4, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm07_lights_tl',
    partId: 'm07_lights',
    label: 'Seatpost Rear Tail Lamp',
    detail: 'Red LED brake light mounted behind the seat mast.',
    category: 'Lighting',
    targetObject: tlExpG,
    localOffset: [-0.37, 0.72, 0],
    leaderDir: [-0.9, 0.5, 0],
  });

  ctx.registerPart(
    'm07_lights',
    'Trail LED Headlamp & Rear Lamp',
    'Lighting',
    'Compact high-output bar-mounted LED flood headlamp and seatpost rear tail lamp.',
    lightG,
    [0, 0, 0]
  );

  // 9. Rear MTB Mudguard
  const accG = new THREE.Group();
  const rearFenderR = 0.348;
  accG.add(
    createFenderArc(
      rearAxle[0],
      rearAxle[1],
      rearFenderR,
      0.118,
      Math.PI * 0.26,
      Math.PI * 0.73,
      m.matteBlack
    )
  );
  // Outboard-bowed rear stays from forged dropout eyelets bowing past knobby tire to 0.70*PI fender lip
  const rearStayAngle = Math.PI * 0.7;
  const rearLipX = rearAxle[0] + Math.cos(rearStayAngle) * rearFenderR;
  const rearLipY = rearAxle[1] + Math.sin(rearStayAngle) * rearFenderR;
  [-1, 1].forEach((side) => {
    accG.add(
      createCurvedTube(
        [
          [rearAxle[0] - 0.02, rearAxle[1] + 0.016, side * 0.114],
          [rearAxle[0] - 0.088, rearAxle[1] + 0.105, side * 0.112],
          [rearAxle[0] - 0.168, rearAxle[1] + 0.215, side * 0.106],
          [rearAxle[0] - 0.212, rearAxle[1] + 0.278, side * 0.088],
          [rearLipX, rearLipY, side * 0.055],
        ],
        0.0055,
        m.frameBlack,
        16,
        8
      )
    );
  });
  // Front bridge tab anchored cleanly to upper swingarm crossbar (zero upper-strut crossing)
  const frontLipX = rearAxle[0] + Math.cos(Math.PI * 0.26) * rearFenderR;
  const frontLipY = rearAxle[1] + Math.sin(Math.PI * 0.26) * rearFenderR;
  [-0.018, 0.018].forEach((bz) => {
    accG.add(
      createCurvedTube(
        [
          [-0.358, 0.498, bz],
          [-0.398, 0.542, bz],
          [frontLipX, frontLipY, bz],
        ],
        0.005,
        m.frameBlack,
        8,
        8
      )
    );
  });

  registerLabelAnchor(ctx, {
    id: 'm07_fender_rear',
    partId: 'm07_fenders',
    label: 'Rear Trail Mudguard',
    detail: 'High-clearance rear knobby fender on twin steel stays.',
    category: 'Accessories',
    targetObject: accG,
    localOffset: [rearAxle[0], rearAxle[1] + 0.35, 0],
    leaderDir: [-0.6, 0.8, 0],
  });

  ctx.registerPart(
    'm07_fenders',
    'Rear Trail Mudguard',
    'Accessories',
    'High-clearance rear knobby mudguard anchored with twin steel stays to the rear swingarm.',
    accG,
    [-0.4, 0.24, 0]
  );
}
