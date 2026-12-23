import * as THREE from 'three';
import {
  attachHeadlightBeam,
  buildBosozokuTwoSeater,
  buildDrivetrainAssembly,
  createCableHarness,
  createChamferedEnclosure,
  createCoilShock,
  createConformalDecal,
  createCurvedTube,
  createFatWheel,
  createFenderArc,
  createHardwareFasteners,
  createHydraulicCaliper,
  createLeatherToolRoll,
  createLoftedHull,
  createTubeBetween,
  registerSteerableSubgroup,
  wrapPartSteerPivot,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';

/**
 * Generates a rounded-rectangle cross-section loop in the YZ plane centered at (cy, cz).
 */
function roundedLoopYZ(
  cy: number,
  cz: number,
  halfY: number,
  halfZ: number,
  cornerR: number,
  segPerCorner = 2
): Array<[number, number]> {
  const r = Math.min(cornerR, halfY * 0.9, halfZ * 0.9);
  const corners: Array<[number, number, number]> = [
    [halfY - r, halfZ - r, 0],
    [-halfY + r, halfZ - r, Math.PI * 0.5],
    [-halfY + r, -halfZ + r, Math.PI],
    [halfY - r, -halfZ + r, Math.PI * 1.5],
  ];
  const pts: Array<[number, number]> = [];
  for (const [oy, oz, startA] of corners) {
    for (let i = 0; i <= segPerCorner; i++) {
      const a = startA + (i / segPerCorner) * (Math.PI * 0.5);
      pts.push([cy + oy + Math.cos(a) * r, cz + oz + Math.sin(a) * r]);
    }
  }
  return pts;
}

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
      20,
      10
    )
  );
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
        18,
        8
      )
    );
    frameG.add(createTubeBetween([-0.24, 0.25, z * 0.96], [-0.24, 0.67, z], 0.015, m.frameBlack));
  });
  frameG.add(createTubeBetween([-0.64, 0.64, -0.088], [-0.64, 0.64, 0.088], 0.016, m.frameBlack));

  const podMount = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.014, 0.132), m.frameBlack);
  podMount.position.set(-0.14, 0.262, 0);
  frameG.add(podMount);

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

  // 2. Curved Chopper Swingarm & Routed Rear Brake Hose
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
        16,
        10
      )
    );
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.052, 0.014), m.anodizedGunmetal);
    drop.position.set(rearAxle[0], rearAxle[1], z);
    swingG.add(drop);
  });
  const rCal = createHydraulicCaliper(m.anodizedGunmetal, m.cncBillet);
  rCal.position.set(rearAxle[0] + 0.058, rearAxle[1] + 0.08, -0.072);
  swingG.add(rCal);

  swingG.add(
    createCableHarness(
      [
        [-0.24, 0.27, -0.105],
        [-0.44, 0.295, -0.116],
        [-0.58, 0.35, -0.1],
        [rearAxle[0] + 0.055, rearAxle[1] + 0.082, -0.074],
      ],
      0.0036,
      m.matteBlack,
      [[-0.44, 0.295, -0.116]],
      m.chrome
    )
  );

  ctx.registerPart(
    'bigniu_swingarm',
    'Curved Chopper Swingarm',
    'Chassis',
    'Contoured matte-black rear swingarm with routed hydraulic brake line linking the low cruiser cradle to the rear hub motor axle.',
    swingG,
    [-0.28, -0.1, 0],
    {
      bigniu_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      bigniu_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
      bigniu_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 3. Sculpted Metallic Candy-Red Teardrop Tank with Z-Fighting-Free Conformal Decals
  const tankG = new THREE.Group();
  const tkMesh = createLoftedHull(
    [
      { x: -0.13, points: roundedLoopYZ(0.768, 0, 0.036, 0.058, 0.022, 2) },
      { x: -0.04, points: roundedLoopYZ(0.818, 0, 0.066, 0.098, 0.042, 2) },
      { x: 0.08, points: roundedLoopYZ(0.858, 0, 0.088, 0.122, 0.052, 2) },
      { x: 0.21, points: roundedLoopYZ(0.856, 0, 0.09, 0.118, 0.05, 2) },
      { x: 0.31, points: roundedLoopYZ(0.822, 0, 0.066, 0.084, 0.038, 2) },
      { x: 0.355, points: roundedLoopYZ(0.798, 0, 0.036, 0.044, 0.024, 2) },
    ],
    true,
    m.candyRed
  );
  tkMesh.updateMatrixWorld(true);
  tankG.add(tkMesh);

  // Project BIGNIU tank badge conformally onto the curved candy-red flank (zero Z-fighting)
  const decalRight = createConformalDecal(
    tkMesh,
    [0.125, 0.858, 0.118],
    [0, 0, -0.18],
    [0.205, 0.07, 0.07],
    m.bigniuTankDecal
  );
  const decalLeft = createConformalDecal(
    tkMesh,
    [0.125, 0.858, -0.118],
    [0, Math.PI, 0.18],
    [0.205, 0.07, 0.07],
    m.bigniuTankDecal
  );
  tankG.add(decalRight, decalLeft);

  // Tank front & rear saddle mounts connecting snugly to upper twin frame rails
  [-0.07, 0.07].forEach((z) => {
    tankG.add(createTubeBetween([0.23, 0.76, z * 0.7], [0.23, 0.795, z], 0.008, m.frameBlack));
    tankG.add(createTubeBetween([-0.03, 0.705, z * 1.15], [-0.03, 0.785, z], 0.008, m.frameBlack));
  });

  // Knurled chrome filler cap seated cleanly on tank crown
  const fillerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.014, 16), m.cncBillet);
  fillerBase.position.set(0.19, 0.946, 0);
  fillerBase.rotation.z = -0.12;
  tankG.add(fillerBase);

  const fillerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.033, 0.014, 16), m.chrome);
  fillerCap.position.set(0.192, 0.958, 0);
  fillerCap.rotation.z = -0.12;
  tankG.add(fillerCap);

  ctx.registerPart(
    'bigniu_tank',
    'Candy-Red BIGNIU Teardrop Tank',
    'Bodywork',
    'Sculpted lofted metallic candy-red teardrop chopper tank with billet-collared chrome filler cap and conformal BIGNIU decals.',
    tankG,
    [0.16, 0.36, 0]
  );

  // 4. Rounded Candy-Red Bull-Emblem Battery Pod (chamfered enclosure + conformal emblem)
  const podG = new THREE.Group();
  const podEnclosure = createChamferedEnclosure(0.164, 0.286, 0.132, 0.026, m.candyRed, {
    louvers: 3,
    seamMat: m.matteBlack,
    boltMat: m.chrome,
    bevel: 0.012,
  });
  podEnclosure.position.set(-0.145, 0.422, 0);
  podEnclosure.updateMatrixWorld(true);
  podG.add(podEnclosure);

  const podMesh = podEnclosure.children[0] as THREE.Mesh;
  podG.add(
    createConformalDecal(
      podMesh,
      [-0.145, 0.422, 0.064],
      [0, 0, 0],
      [0.102, 0.102, 0.04],
      m.bullEmblem
    ),
    createConformalDecal(
      podMesh,
      [-0.145, 0.422, -0.064],
      [0, Math.PI, 0],
      [0.102, 0.102, 0.04],
      m.bullEmblem
    )
  );

  // Lower cradle base & spine-gripping U-clamps anchoring pod securely onto bottom spine
  const cradleTray = createChamferedEnclosure(0.142, 0.014, 0.134, 0.006, m.frameBlack, {
    bevel: 0.003,
  });
  cradleTray.position.set(-0.148, 0.268, 0);
  podG.add(cradleTray);

  [-0.19, -0.11].forEach((cx) => {
    [-0.033, 0.033].forEach((cz) => {
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.03, 0.01), m.cncBillet);
      jaw.position.set(cx, 0.255, cz);
      podG.add(jaw);
    });
    const clampBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 8), m.chrome);
    clampBolt.rotation.x = Math.PI / 2;
    clampBolt.position.set(cx, 0.246, 0);
    podG.add(clampBolt);
  });

  [-0.065, 0.065].forEach((cz) => {
    const rearTab = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.022, 0.014), m.cncBillet);
    rearTab.position.set(-0.221, 0.52, cz);
    podG.add(rearTab);
  });

  const podLid = createChamferedEnclosure(0.172, 0.022, 0.136, 0.014, m.matteBlack, {
    bevel: 0.005,
  });
  podLid.position.set(-0.145, 0.568, 0);
  podG.add(podLid);

  const podKey = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.01, 10), m.chrome);
  podKey.rotation.x = Math.PI / 2;
  podKey.position.set(-0.09, 0.542, 0.068);
  podG.add(podKey);

  const podPort = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.01, 10), m.anodizedGunmetal);
  podPort.rotation.x = Math.PI / 2;
  podPort.position.set(-0.09, 0.542, -0.068);
  podG.add(podPort);

  // Braided battery power feed curving into lower frame spine
  podG.add(
    createCableHarness(
      [
        [-0.21, 0.34, -0.025],
        [-0.245, 0.285, -0.035],
        [-0.28, 0.25, -0.06],
      ],
      0.005,
      m.matteBlack
    )
  );

  ctx.registerPart(
    'bigniu_battery',
    'Red Bull-Emblem Battery Pod',
    'Powertrain',
    'Rounded candy-red 48V lithium battery enclosure with cooling louvers, chrome fasteners, billet clamps, and conformal horned-bull insignia.',
    podG,
    [-0.1, 0.0, 0.42]
  );

  // 5 & 6. Contoured Diamond-Quilted Solo Saddle & Sissy Bar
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
    const sMesh = createLoftedHull(
      [
        { x: -0.645, points: roundedLoopYZ(0.715, 0, 0.044, 0.104, 0.024, 2) },
        { x: -0.56, points: roundedLoopYZ(0.704, 0, 0.04, 0.128, 0.026, 2) },
        { x: -0.44, points: roundedLoopYZ(0.692, 0, 0.036, 0.134, 0.026, 2) },
        { x: -0.32, points: roundedLoopYZ(0.696, 0, 0.034, 0.12, 0.024, 2) },
        { x: -0.22, points: roundedLoopYZ(0.708, 0, 0.028, 0.082, 0.02, 2) },
      ],
      true,
      m.seatLeather
    );
    seatG.add(sMesh);

    // Subtle candy-red perimeter contrast piping & diamond-quilt rib lines on rider pocket
    [-1, 1].forEach((side) => {
      seatG.add(
        createCurvedTube(
          [
            [-0.63, 0.688, side * 0.098],
            [-0.55, 0.678, side * 0.126],
            [-0.43, 0.67, side * 0.132],
            [-0.31, 0.676, side * 0.116],
            [-0.225, 0.69, side * 0.078],
          ],
          0.0045,
          m.candyRed,
          16,
          6
        )
      );
    });
    for (let i = -2; i <= 2; i++) {
      const seamA = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.004, 0.004), m.matteBlack);
      seamA.position.set(-0.44, 0.728, i * 0.034);
      seamA.rotation.y = 0.55;
      seatG.add(seamA);

      const seamB = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.004, 0.004), m.matteBlack);
      seamB.position.set(-0.44, 0.728, i * 0.034);
      seamB.rotation.y = -0.55;
      seatG.add(seamB);
    }

    ctx.registerPart(
      'bigniu_seat',
      'Quilted Solo Cruiser Saddle',
      'Bodywork',
      'Sculpted lofted diamond-stitched solo cruiser saddle with lumbar kick-up and candy-red piping seated flush on the twin rails.',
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
        28,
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

  // 7. Long Raked Dual-Crown Chopper Fork with Billet Clamps & Hydraulic Hose
  const forkG = new THREE.Group();
  const forkAngle = Math.atan2(frontAxle[0] - 0.35, 1.0 - frontAxle[1]);
  forkG.add(createTubeBetween([0.34, 0.99, 0], [0.43, 0.77, 0], 0.016, m.steel, 12));
  const forkBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [-0.094, 0.094].forEach((z) => {
    const side = z > 0 ? 1 : -1;
    forkG.add(createTubeBetween([0.35, 1.0, z], [0.55, 0.67, z], 0.018, m.frameBlack, 14));
    forkG.add(createTubeBetween([0.53, 0.7, z], [frontAxle[0], frontAxle[1], z], 0.023, m.matteBlack, 14));
    const wiper = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.02, 12), m.chrome);
    wiper.position.set(0.535, 0.695, z);
    wiper.rotation.z = forkAngle;
    forkG.add(wiper);
    const forkEnd = createChamferedEnclosure(0.04, 0.048, 0.016, 0.008, m.cncBillet, {
      bevel: 0.003,
    });
    forkEnd.position.set(frontAxle[0], frontAxle[1], z);
    forkG.add(forkEnd);
    forkBolts.push(
      { pos: [0.37, 0.97, z + side * 0.022], dir: [0, 0, side] },
      { pos: [0.48, 0.78, z + side * 0.022], dir: [0, 0, side] }
    );
  });
  [0.97, 0.78].forEach((y, idx) => {
    const x = idx === 0 ? 0.37 : 0.48;
    const clamp = createChamferedEnclosure(0.08, 0.024, 0.23, 0.01, m.matteBlack, {
      bevel: 0.003,
    });
    clamp.position.set(x, y, 0);
    clamp.rotation.z = forkAngle;
    forkG.add(clamp);
  });
  forkG.add(createHardwareFasteners(forkBolts, 0.0042, 0.004, m.chrome));

  const fCal = createHydraulicCaliper(m.anodizedGunmetal, m.cncBillet);
  fCal.position.set(frontAxle[0] - 0.072, frontAxle[1] + 0.075, -0.072);
  forkG.add(fCal);

  // Front hydraulic brake hose routed cleanly down left fork leg
  forkG.add(
    createCableHarness(
      [
        [0.34, 0.98, -0.114],
        [0.48, 0.76, -0.118],
        [0.6, 0.56, -0.116],
        [frontAxle[0] - 0.07, frontAxle[1] + 0.08, -0.074],
      ],
      0.0036,
      m.matteBlack,
      [
        [0.48, 0.76, -0.118],
        [0.6, 0.56, -0.116],
      ],
      m.chrome
    )
  );

  wrapPartSteerPivot(ctx, forkG, [0, 0, 0], headPivot, headAxis);
  ctx.registerPart(
    'bigniu_fork',
    'Long-Rake Chopper Fork',
    'Suspension',
    'Extended-rake dual-crown chopper fork with chrome dust seals, machined axle lugs, routed hydraulic hose, and chrome fasteners.',
    forkG,
    [0.42, 0.14, 0],
    {
      bigniu_front_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      bigniu_bars: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      bigniu_lights: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      bigniu_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 8. Copper Piggyback Rear Shocks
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
    'Classic 3-cross wire-spoked 20×4.0" cruiser fat wheel featuring candy-red alloy rims and wave disc rotor.',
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
    'High-output rear hub motor laced to a candy-red wide cruiser rim with sculpted street-tread fat tire.',
    rwG,
    [-0.5, -0.04, 0],
    {
      bigniu_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // 11. Ape-Hanger Bars & Cleanly Raked Smoked Polycarbonate Flyscreen
  const barG = new THREE.Group();
  const stem = createChamferedEnclosure(0.056, 0.038, 0.11, 0.01, m.cncBillet, {
    bevel: 0.004,
  });
  stem.position.set(0.35, 1.0, 0);
  barG.add(stem);

  [-1, 1].forEach((side) => {
    barG.add(
      createCurvedTube(
        [
          [0.35, 1.01, side * 0.045],
          [0.28, 1.24, side * 0.18],
          [0.16, 1.32, side * 0.37],
        ],
        0.014,
        m.frameBlack,
        20,
        10
      )
    );
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.13, 12), m.knurledGrip);
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0.16, 1.32, side * 0.32);
    barG.add(grip);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.01, 0.095), m.cncBillet);
    lever.position.set(0.21, 1.305, side * 0.23);
    lever.rotation.y = side * 0.28;
    barG.add(lever);

    barG.add(
      createCableHarness(
        [
          [0.21, 1.3, side * 0.21],
          [0.29, 1.15, side * 0.14],
          [0.34, 0.99, side * 0.105],
        ],
        0.0036,
        m.matteBlack
      )
    );
  });
  barG.add(createTubeBetween([0.35, 1.01, -0.045], [0.35, 1.01, 0.045], 0.014, m.frameBlack));

  // Cleanly raked smoked polycarbonate flyscreen aligned smoothly with chopper fork angle
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(-0.115, 0);
  shieldShape.lineTo(0.115, 0);
  shieldShape.quadraticCurveTo(0.105, 0.2, 0, 0.235);
  shieldShape.quadraticCurveTo(-0.105, 0.2, -0.115, 0);
  const shieldGeo = new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.005,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 12,
  });
  shieldGeo.translate(0, 0, -0.0025);
  shieldGeo.rotateY(Math.PI / 2);
  const shield = new THREE.Mesh(shieldGeo, m.smokedPolycarbonate);
  shield.rotation.z = forkAngle + 0.08;
  shield.position.set(0.455, 0.985, 0);
  barG.add(shield);

  // Billet flyscreen mounting clamps & chrome fasteners
  [-0.056, 0.056].forEach((z) => {
    barG.add(createTubeBetween([0.355, 1.0, z], [0.435, 1.015, z], 0.0065, m.cncBillet));
  });
  barG.add(
    createHardwareFasteners(
      [
        { pos: [0.435, 1.015, -0.056], dir: [1, 0, 0] },
        { pos: [0.435, 1.015, 0.056], dir: [1, 0, 0] },
      ],
      0.004,
      0.004,
      m.chrome
    )
  );

  wrapPartSteerPivot(ctx, barG, [0, 0, 0], headPivot, headAxis);
  ctx.registerPart(
    'bigniu_bars',
    'Ape-Hanger Bars & Raked Flyscreen',
    'Cockpit',
    'Swept cruiser ape-hanger handlebars with knurled grips, billet levers, routed cables, and a fork-raked smoked polycarbonate flyscreen.',
    barG,
    [0.16, 0.44, 0]
  );

  // 12. Chrome-Caged Halo LED Headlight & Front Leather Fork Bag
  const lightG = new THREE.Group();
  const hlSteerG = new THREE.Group();
  lightG.add(hlSteerG);
  registerSteerableSubgroup(ctx, hlSteerG, headPivot, headAxis);

  const hlHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.058, 0.1, 20), m.chrome);
  hlHousing.rotation.z = Math.PI / 2;
  hlHousing.position.set(0.51, 0.9, 0);
  hlSteerG.add(hlHousing);

  const hlInner = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.008, 8, 20), m.anodizedGunmetal);
  hlInner.rotation.y = Math.PI / 2;
  hlInner.position.set(0.556, 0.9, 0);
  hlSteerG.add(hlInner);

  const hlLensMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0xffffff,
    emissiveIntensity: 0.18,
    roughness: 0.1,
  });
  const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.012, 20), hlLensMat);
  hlLens.rotation.z = Math.PI / 2;
  hlLens.position.set(0.56, 0.9, 0);
  hlSteerG.add(hlLens);
  ctx.addHeadlightLens(hlLens);

  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.0045, 8, 20), m.ledDiffuser);
  haloRing.rotation.y = Math.PI / 2;
  haloRing.position.set(0.566, 0.9, 0);
  hlSteerG.add(haloRing);

  const cageRing = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.0055, 8, 20), m.chrome);
  cageRing.rotation.y = Math.PI / 2;
  cageRing.position.set(0.569, 0.9, 0);
  hlSteerG.add(cageRing);

  const frontBag = createLeatherToolRoll(m, 0.066, 0.25);
  frontBag.position.set(0.535, 0.765, 0);
  hlSteerG.add(frontBag);

  [-0.075, 0.075].forEach((z) => {
    hlSteerG.add(createTubeBetween([0.41, 0.9, z * 1.2], [0.5, 0.9, z], 0.008, m.cncBillet));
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

  lightG.add(createTubeBetween([-0.89, 0.56, 0], [-0.92, 0.56, 0], 0.009, m.matteBlack));
  attachHeadlightBeam(ctx, hlSteerG, 0.57, 0.9, 0);

  ctx.registerPart(
    'bigniu_lights',
    'Chrome Halo Headlight & Fork Bag',
    'Lighting',
    'Deep chrome-bezel LED headlight with frosted halo DRL diffuser on billet mounts above a twin-buckle leather fork tool roll.',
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
    createFenderArc(frontAxle[0], frontAxle[1], 0.354, 0.13, Math.PI * 0.45, Math.PI * 0.85, m.candyRed)
  );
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
    createFenderArc(rearAxle[0], rearAxle[1], 0.344, 0.135, Math.PI * 0.22, Math.PI * 0.92, m.candyRed)
  );
  [-0.068, 0.068].forEach((z) => {
    accG.add(
      createTubeBetween([rearAxle[0], rearAxle[1], z > 0 ? 0.114 : -0.114], [-0.86, 0.58, z], 0.006, m.frameBlack)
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
