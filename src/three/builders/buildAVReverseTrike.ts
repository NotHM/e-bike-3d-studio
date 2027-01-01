import * as THREE from 'three';
import {
  attachHeadlightBeam,
  buildExtendedTwoSeater,
  createCableHarness,
  createChamferedEnclosure,
  createCoilShock,
  createCurvedTube,
  createFatWheel,
  createHardwareFasteners,
  createHydraulicCaliper,
  createLoftedHull,
  createRollerChainLoop,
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

export function buildAVReverseTrike(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const frontX = 0.84;
  const frontY = 0.27;
  const trackHalf = 0.455;
  const zOutAbs = 0.35;
  const rearDropoutZ = 0.114;
  const rearAxle: Vec3Tuple = [-0.8, 0.34, 0];
  const headPivot: Vec3Tuple = [0.3, 0.77, 0];
  const headAxis: Vec3Tuple = [-0.03, 0.17, 0];

  // 1. Stretched Double-Curve Cruiser Trike Frame
  const frameG = new THREE.Group();
  // Headtube / steering column tower
  frameG.add(createTubeBetween([0.3, 0.77, 0], [0.33, 0.6, 0], 0.025, m.frameBlack, 14));

  // Forward twin boom tubes extending to CNC front suspension bulkhead
  [-0.032, 0.032].forEach((z) => {
    const zBulk = z > 0 ? 0.055 : -0.055;
    frameG.add(createTubeBetween([0.3, 0.73, z], [frontX - 0.02, 0.33, zBulk], 0.016, m.frameBlack));
    frameG.add(createTubeBetween([0.32, 0.62, z], [frontX - 0.02, 0.24, zBulk], 0.015, m.frameBlack));
  });
  frameG.add(createTubeBetween([0.58, 0.49, -0.044], [0.58, 0.49, 0.044], 0.013, m.frameBlack));

  // Twin sweeping cruiser top arch tubes & curved cradle rails
  [-1, 1].forEach((side) => {
    frameG.add(
      createCurvedTube(
        [
          [0.3, 0.74, side * 0.032],
          [0.06, 0.75, side * 0.055],
          [-0.24, 0.68, side * 0.075],
          [-0.52, 0.56, side * 0.088],
          [-0.6, 0.495, side * 0.107],
          [rearAxle[0], rearAxle[1], side * rearDropoutZ],
        ],
        0.016,
        m.frameBlack,
        20,
        8
      )
    );
    // Curved mid-cradle arc supporting mid-drive jackshaft & battery cradle (clears secondary chainline z=0.082)
    frameG.add(
      createCurvedTube(
        [
          [0.31, 0.65, side * 0.032],
          [0.14, 0.45, side * 0.055],
          [-0.14, 0.34, side * 0.068],
          [-0.36, 0.39, side * 0.058],
          [-0.41, 0.5, side * 0.06],
          [-0.46, 0.57, side * 0.088],
        ],
        0.015,
        m.frameBlack,
        18,
        8
      )
    );
    // Lower BB cradle / chainstay tube flaring smoothly around 26" rear tire & hub to z = ±0.114
    frameG.add(
      createCurvedTube(
        [
          [0.32, 0.62, side * 0.032],
          [0.18, 0.27, side * 0.055],
          [0.08, 0.23, side * 0.06],
          [-0.24, 0.27, side * 0.075],
          [-0.52, 0.295, side * 0.105],
          [rearAxle[0], rearAxle[1], side * rearDropoutZ],
        ],
        0.016,
        m.frameBlack,
        18,
        8
      )
    );

    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.05, 0.014), m.frameBlack);
    drop.position.set(rearAxle[0], rearAxle[1], side * rearDropoutZ);
    frameG.add(drop);

    // Stationary slotted billet steel hub-motor torque arm & pinch bolt clamped outboard to rear dropout
    const torqueArm = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.018, 0.008), m.steel);
    torqueArm.position.set(rearAxle[0] + 0.022, rearAxle[1] + 0.006, side * (rearDropoutZ + 0.009));
    torqueArm.rotation.z = 0.16;
    frameG.add(torqueArm);

    const pinchBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.014, 6), m.chrome);
    pinchBolt.rotation.x = Math.PI / 2;
    pinchBolt.position.set(rearAxle[0] + 0.042, rearAxle[1] + 0.01, side * (rearDropoutZ + 0.007));
    frameG.add(pinchBolt);
  });

  // Stationary hub-motor phase cable harness routed cleanly along outboard right rear stay
  frameG.add(
    createCurvedTube(
      [
        [rearAxle[0], rearAxle[1], rearDropoutZ + 0.011],
        [rearAxle[0] + 0.042, rearAxle[1] + 0.024, rearDropoutZ + 0.008],
        [rearAxle[0] + 0.095, rearAxle[1] + 0.052, rearDropoutZ + 0.002],
      ],
      0.0042,
      m.matteBlack,
      10,
      6
    )
  );

  // Cross-braces & seatpost mast (shifted forward to x=-0.40 for ergonomic pedal reach)
  frameG.add(createTubeBetween([-0.46, 0.57, -0.088], [-0.46, 0.57, 0.088], 0.015, m.frameBlack));
  frameG.add(createTubeBetween([-0.4, 0.612, -0.084], [-0.4, 0.612, 0.084], 0.015, m.frameBlack));
  frameG.add(createTubeBetween([-0.4, 0.612, 0], [-0.4, 0.66, 0], 0.018, m.frameBlack));
  frameG.add(createTubeBetween([-0.24, 0.27, -0.075], [-0.24, 0.27, 0.075], 0.015, m.frameBlack));

  // Welded upper shock bridge & lower clevis mounting center coil-over shock solidly to frame
  frameG.add(createTubeBetween([-0.12, 0.345, -0.07], [-0.12, 0.44, 0], 0.012, m.frameBlack));
  frameG.add(createTubeBetween([-0.12, 0.345, 0.07], [-0.12, 0.44, 0], 0.012, m.frameBlack));
  frameG.add(createTubeBetween([-0.24, 0.27, 0], [-0.24, 0.31, 0], 0.013, m.frameBlack));

  // Center frame coil-over shock visible behind crank bay
  frameG.add(createCoilShock([-0.12, 0.44, 0], [-0.24, 0.31, 0], m.silverAluminum, m, false));

  // Bottom bracket shell at [0.08, 0.23, 0]
  const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.132, 18), m.frameBlack);
  bb.rotation.x = Math.PI / 2;
  bb.position.set(0.08, 0.23, 0);
  frameG.add(bb);

  const rCal = createHydraulicCaliper(m.matteBlack, m.steel);
  rCal.position.set(-0.73, 0.41, -0.074);
  rCal.rotation.z = -Math.PI / 4;
  frameG.add(rCal);

  // Billet radial post-mount caliper stays bridging rear caliper cleanly to widened left frame stay
  frameG.add(createTubeBetween([-0.73, 0.41, -0.084], [-0.73, 0.395, -0.112], 0.0075, m.cncBillet, 6, false));
  frameG.add(createTubeBetween([-0.745, 0.395, -0.084], [-0.775, 0.36, -0.114], 0.007, m.cncBillet, 6, false));

  registerLabelAnchor(ctx, {
    id: 'm06_frame_boom',
    partId: 'm06_frame',
    label: 'Twin Forward Boom Tubes',
    detail: 'Triangulated steel boom extending from steering tower to front suspension bulkhead.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.58, 0.49, 0.044],
    leaderDir: [0.5, 0.7, 0.5],
  });
  registerLabelAnchor(ctx, {
    id: 'm06_frame_arch',
    partId: 'm06_frame',
    label: 'Sweeping Twin Top Arch',
    detail: 'Hand-bent double-curve cruiser backbone rails.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [-0.24, 0.68, 0.075],
    leaderDir: [0, 0.9, 0.4],
  });
  registerLabelAnchor(ctx, {
    id: 'm06_frame_shock',
    partId: 'm06_frame',
    label: 'Center Cradle Coil Shock',
    detail: 'Mid-frame suspension damper braced behind the crank bay.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [-0.18, 0.375, 0],
    leaderDir: [0, -0.4, 0.9],
  });
  registerLabelAnchor(ctx, {
    id: 'm06_frame_dropouts',
    partId: 'm06_frame',
    label: 'Rear Dropouts & Caliper',
    detail: 'Welded axle plates and hydraulic rear disc brake caliper.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [rearAxle[0] + 0.04, rearAxle[1] + 0.06, -0.1],
    leaderDir: [-0.5, 0.5, -0.7],
  });

  ctx.registerPart(
    'm06_frame',
    'Stretched Double-Curve Cruiser Frame',
    'Chassis',
    'Hand-bent low-slung stretched tadpole cruiser frame with twin arched top rails, center shock truss, and rear dropouts.',
    frameG,
    [0, 0.08, 0],
    {
      m06_front_suspension: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m06_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m06_seat: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m06_bars: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m06_drivetrain: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m06_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // 2. Pushrod Double-Wishbone Front Suspension & CNC Aluminum Bulkhead
  const suspG = new THREE.Group();
  // CNC milled lightening-hole billet bulkhead plate (matching photo's iconic front plate)
  const bulkhead = createTrussPlateWithCutouts(
    [
      [-0.072, -0.082],
      [0.072, -0.082],
      [0.068, 0.082],
      [-0.068, 0.082],
    ],
    [
      [
        [-0.032, -0.05],
        [0.032, -0.05],
        [0.03, -0.016],
        [-0.03, -0.016],
      ],
      [
        [-0.026, 0.01],
        [0.026, 0.01],
        [0.024, 0.048],
        [-0.024, 0.048],
      ],
    ],
    0.022,
    m.cncBillet
  );
  bulkhead.rotation.y = Math.PI / 2;
  bulkhead.position.set(frontX, 0.285, 0);
  suspG.add(bulkhead);

  const upperBridge = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.028, 0.16), m.cncBillet);
  upperBridge.position.set(frontX - 0.01, 0.375, 0);
  suspG.add(upperBridge);

  const lowerSkid = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.018, 0.13), m.frameBlack);
  lowerSkid.position.set(frontX - 0.03, 0.21, 0);
  suspG.add(lowerSkid);

  // Central steering rack / pitman carrier anchoring inner tie-rod ball joints solidly to bulkhead skid
  const pitmanBase = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.018, 0.02), m.frameBlack);
  pitmanBase.position.set(frontX - 0.064, 0.21, 0);
  suspG.add(pitmanBase);
  const pitmanPost = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.066, 0.022), m.cncBillet);
  pitmanPost.position.set(frontX - 0.088, 0.242, 0);
  suspG.add(pitmanPost);
  suspG.add(createTubeBetween([frontX - 0.088, 0.27, -0.038], [frontX - 0.088, 0.27, 0.038], 0.008, m.steel, 6, false));

  // Collect machined heim-joint/rod-end & knuckle bolts into one instanced call
  const suspBoltTransforms: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [
    { pos: [frontX + 0.011, 0.34, -0.056], dir: [1, 0, 0] },
    { pos: [frontX + 0.011, 0.34, 0.056], dir: [1, 0, 0] },
    { pos: [frontX + 0.011, 0.23, -0.056], dir: [1, 0, 0] },
    { pos: [frontX + 0.011, 0.23, 0.056], dir: [1, 0, 0] },
  ];
  const heimGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.014, 8);
  heimGeo.rotateX(Math.PI / 2);

  [-1, 1].forEach((side) => {
    const zIn = side * 0.062;
    const zOut = side * zOutAbs;
    const fCalZ = side * (trackHalf - 0.072);

    // Upper & lower wishbone A-arms
    suspG.add(createTubeBetween([frontX + 0.03, 0.22, zIn], [frontX, 0.23, zOut], 0.01, m.frameBlack, 8));
    suspG.add(createTubeBetween([frontX - 0.07, 0.22, zIn], [frontX, 0.23, zOut], 0.01, m.frameBlack, 8));
    suspG.add(createTubeBetween([frontX + 0.025, 0.325, zIn], [frontX, 0.33, zOut], 0.01, m.frameBlack, 8));
    suspG.add(createTubeBetween([frontX - 0.065, 0.325, zIn], [frontX, 0.33, zOut], 0.01, m.frameBlack, 8));
    // Lower wishbone pushrod clevis bridge (cleanly joins front & rear lower arms at z = ±0.285)
    suspG.add(
      createTubeBetween(
        [frontX - 0.016, 0.228, side * 0.285],
        [frontX + 0.007, 0.228, side * 0.285],
        0.008,
        m.frameBlack,
        6,
        false
      )
    );

    // Steering tie-rod centered at y = 0.270 (clears upper/lower A-arms, pushrod & tire across ±25° lock)
    suspG.add(
      createTubeBetween(
        [frontX - 0.088, 0.27, side * 0.036],
        [frontX - 0.048, 0.27, side * 0.332],
        0.007,
        m.steel,
        8,
        false
      )
    );
    [
      [frontX - 0.084, 0.27, side * 0.044],
      [frontX - 0.048, 0.27, side * 0.332],
      [frontX - 0.01, 0.354, side * 0.195],
      [frontX - 0.01, 0.242, side * 0.278],
    ].forEach(([hx, hy, hz]) => {
      const heim = new THREE.Mesh(heimGeo, m.cncBillet);
      heim.position.set(hx, hy, hz);
      suspG.add(heim);
    });

    // Twin routed front hydraulic brake hoses from bulkhead along upper A-arms to inward calipers
    suspG.add(
      createCableHarness(
        [
          [frontX - 0.015, 0.34, side * 0.065],
          [frontX - 0.025, 0.345, side * 0.19],
          [frontX - 0.042, 0.342, side * 0.31],
          [frontX - 0.056, frontY + 0.078, fCalZ],
        ],
        0.0034,
        m.matteBlack,
        [
          [frontX - 0.025, 0.345, side * 0.19],
          [frontX - 0.042, 0.342, side * 0.31],
        ],
        m.cncBillet
      )
    );

    // Steerable CNC billet upright, Ackermann arm, stub axle & inward caliper around outer kingpin (zOut = ±0.350)
    const uprightSteerG = new THREE.Group();
    suspG.add(uprightSteerG);
    registerSteerableSubgroup(ctx, uprightSteerG, [frontX, frontY, zOut], [0, 1, 0], 0.85);

    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.125, 0.032), m.cncBillet);
    upright.position.set(frontX, frontY, zOut);
    upright.castShadow = true;
    uprightSteerG.add(upright);

    // Rearward billet Ackermann steering knuckle arm linking upright to outer tie-rod ball joint
    uprightSteerG.add(
      createTubeBetween(
        [frontX - 0.018, frontY, zOut],
        [frontX - 0.048, frontY, side * 0.332],
        0.008,
        m.cncBillet,
        6,
        false
      )
    );

    // Billet steering knuckle kingpin & pinch bolts
    uprightSteerG.add(
      createHardwareFasteners(
        [
          { pos: [frontX, frontY + 0.062, zOut], dir: [0, 1, 0] },
          { pos: [frontX, frontY - 0.062, zOut], dir: [0, -1, 0] },
          { pos: [frontX + 0.022, frontY + 0.035, zOut], dir: [1, 0, 0] },
          { pos: [frontX + 0.022, frontY - 0.035, zOut], dir: [1, 0, 0] },
        ],
        0.0052,
        0.005,
        m.anodizedGunmetal
      )
    );

    uprightSteerG.add(
      createTubeBetween(
        [frontX, frontY, zOut],
        [frontX, frontY, side * trackHalf],
        0.012,
        m.steel,
        10
      )
    );

    // Billet CNC pushrod bellcrank rocker link pivoted cleanly above upper A-arm plane (y = 0.368)
    suspG.add(
      createTubeBetween(
        [frontX - 0.01, 0.375, side * 0.075],
        [frontX - 0.01, 0.368, side * 0.185],
        0.0075,
        m.cncBillet,
        6,
        false
      )
    );
    const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.022, 0.038), m.cncBillet);
    rocker.position.set(frontX - 0.01, 0.368, side * 0.185);
    suspG.add(rocker);
    suspBoltTransforms.push({ pos: [frontX, 0.368, side * 0.185], dir: [1, 0, 0] });

    // Pushrod strut (passing centered through upper A-arm triangle) & horizontal upper coil-over shock
    suspG.add(
      createCoilShock(
        [frontX - 0.01, 0.382, side * 0.032],
        [frontX - 0.01, 0.368, side * 0.185],
        m.cncBillet,
        m,
        false
      )
    );
    suspG.add(
      createTubeBetween(
        [frontX - 0.01, 0.368, side * 0.185],
        [frontX - 0.01, 0.232, side * 0.285],
        0.007,
        m.steel,
        6,
        false
      )
    );

    // Front hydraulic caliper straddling discR = 0.095 outer braking track (r = 0.086, z = ±0.383)
    const fCal = createHydraulicCaliper(m.matteBlack, m.steel);
    fCal.position.set(frontX - 0.056, frontY + 0.065, fCalZ);
    fCal.rotation.z = Math.atan2(0.065, -0.056) - Math.PI / 2;
    uprightSteerG.add(fCal);

    // Billet radial caliper carrier bracket linking caliper body rigidly to CNC upright
    uprightSteerG.add(
      createTubeBetween(
        [frontX - 0.018, frontY + 0.045, zOut],
        [frontX - 0.056, frontY + 0.065, side * (trackHalf - 0.082)],
        0.0075,
        m.cncBillet,
        6,
        false
      )
    );
  });
  suspG.add(createHardwareFasteners(suspBoltTransforms, 0.005, 0.0045, m.anodizedGunmetal));

  registerLabelAnchor(ctx, {
    id: 'm06_susp_bulkhead',
    partId: 'm06_front_suspension',
    label: 'CNC Billet Bulkhead',
    detail: 'Lightened aluminum front truss bulkhead anchoring A-arms and shocks.',
    category: 'Suspension',
    targetObject: suspG,
    localOffset: [frontX + 0.015, 0.29, 0],
    leaderDir: [1, 0.3, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm06_susp_arms',
    partId: 'm06_front_suspension',
    label: 'Double-Wishbone A-Arms',
    detail: 'Upper & lower tubular control arms with heim-joint rod ends.',
    category: 'Suspension',
    targetObject: suspG,
    localOffset: [frontX, 0.33, 0.22],
    leaderDir: [0.3, 0.4, 0.9],
  });
  registerLabelAnchor(ctx, {
    id: 'm06_susp_shocks',
    partId: 'm06_front_suspension',
    label: 'Pushrod Coil Shocks',
    detail: 'Dual horizontal bellcrank pushrod shocks spanning the upper bulkhead.',
    category: 'Suspension',
    targetObject: suspG,
    localOffset: [frontX, 0.38, 0.12],
    leaderDir: [0.3, 0.9, 0.3],
  });
  registerLabelAnchor(ctx, {
    id: 'm06_susp_knuckles',
    partId: 'm06_front_suspension',
    label: 'Kingpin Knuckles & Tie-Rods',
    detail: 'Steerable CNC billet uprights with inward calipers and tie-rod links.',
    category: 'Suspension',
    targetObject: suspG,
    localOffset: [frontX, frontY, -zOutAbs],
    leaderDir: [0.3, 0.3, -0.9],
  });

  ctx.registerPart(
    'm06_front_suspension',
    'Pushrod Double-Wishbone Front End',
    'Suspension',
    'Billet CNC aluminum front bulkhead with twin fabricated double-A-arms, pushrod rockers, dual horizontal coil shocks, and tie-rods.',
    suspG,
    [0.44, 0.1, 0],
    {
      m06_front_wheel_left: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m06_front_wheel_right: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, -1] },
    }
  );

  // 3. Left & Right 20" Wire-Spoked Front Wheels with Oversized Alloy Hubs
  [-1, 1].forEach((side) => {
    const isLeft = side > 0;
    const fwG = new THREE.Group();
    fwG.position.set(frontX, frontY, side * trackHalf);
    const fwSpin = createFatWheel(
      {
        outerR: 0.27,
        tubeR: 0.052,
        rimColorMat: m.rimBlack,
        spokeStyle: 'wire',
        treadStyle: 'street',
        hasMotor: false,
        showCassette: false,
        discSide: isLeft ? -1 : 1,
        discR: 0.095,
        showReflector: false,
        partId: isLeft ? 'm06_front_wheel_left' : 'm06_front_wheel_right',
        labelCategory: 'Wheels',
        ctx,
      },
      m
    );
    // Machined billet alloy front hub drum (clears inward r=0.086 caliper cleanly!) + tapered cone hub cap
    const hubDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.054, 0.054, 0.092, 12),
      m.matteBlack
    );
    hubDrum.rotation.x = Math.PI / 2;
    fwSpin.add(hubDrum);

    const hubCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.056, 0.022, 12),
      m.cncBillet
    );
    hubCap.rotation.x = Math.PI / 2;
    hubCap.position.z = side * 0.056;
    fwSpin.add(hubCap);

    const hubCapRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.004, 6, 16),
      m.matteBlack
    );
    hubCapRing.position.z = side * 0.052;
    fwSpin.add(hubCapRing);

    fwG.add(fwSpin);
    ctx.setFrontWheelSpin(fwSpin);
    wrapPartSteerPivot(
      ctx,
      fwG,
      [frontX, frontY, side * trackHalf],
      [frontX, frontY, side * zOutAbs],
      [0, 1, 0],
      0.85
    );
    ctx.registerPart(
      isLeft ? 'm06_front_wheel_left' : 'm06_front_wheel_right',
      isLeft ? 'Front Left 20" Cruiser Wheel' : 'Front Right 20" Cruiser Wheel',
      'Wheels',
      '20-inch wire-laced cruiser front wheel with wide street tire, CNC machined outer hub drum, and inward-mounted hydraulic disc rotor.',
      fwG,
      [0.44, 0.02, side * 0.44]
    );
  });

  // 4. Rear 26" Wide Street Hub-Motor Cruiser Wheel
  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createFatWheel(
    {
      outerR: 0.34,
      tubeR: 0.06,
      rimColorMat: m.rimBlack,
      spokeStyle: 'wire',
      treadStyle: 'street',
      hasMotor: true,
      discSide: -1,
      discR: 0.11,
      showReflector: false,
      structuralBatteryHub: true,
      partId: 'm06_rear_wheel',
      labelCategory: 'Wheels',
      ctx,
    },
    m
  );
  // Legacy cooling collar & gold phase trim only in classic hub mode (keeps structural CF barrel crisp & saves tris)
  if (ctx.structuralHubMode === false) {
    const hubCoolingRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.112, 0.112, 0.068, 18),
      m.cncBillet
    );
    hubCoolingRing.rotation.x = Math.PI / 2;
    hubCoolingRing.castShadow = true;
    rwSpin.add(hubCoolingRing);
    [-0.056, 0.056].forEach((z) => {
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.005, 6, 18), m.yellowMotor);
      trim.position.z = z;
      rwSpin.add(trim);
    });
  }
  rwG.add(rwSpin);

  // Extended chromoly axle shaft, billet dropout spacers & outer chrome locknuts seating flush in z = ±0.114 dropouts
  const extAxle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0105, 0.0105, rearDropoutZ * 2 + 0.024, 8),
    m.steel
  );
  extAxle.rotation.x = Math.PI / 2;
  rwG.add(extAxle);

  [-1, 1].forEach((side) => {
    const spacer = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.016, 8), m.cncBillet);
    spacer.rotation.x = Math.PI / 2;
    spacer.position.z = side * 0.102;
    rwG.add(spacer);

    const outerNut = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.01, 6), m.chrome);
    outerNut.rotation.x = Math.PI / 2;
    outerNut.position.z = side * (rearDropoutZ + 0.01);
    rwG.add(outerNut);
  });

  ctx.setRearWheelSpin(rwSpin);
  ctx.registerPart(
    'm06_rear_wheel',
    'Rear 26" 1500W Hub-Motor Wheel',
    'Wheels',
    'Oversized 26-inch wide street cruiser rear drive wheel powered by a 1500W direct-drive brushless rear hub motor, slotted billet torque arms, and 6-speed drive cassette.',
    rwG,
    [-0.56, 0.0, 0],
    {
      m06_drivetrain: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // 5. Mid-Frame Chain Differential Jackshaft & Dual-Stage Pedal Drivetrain
  const dtG = new THREE.Group();
  const diffX = -0.36;
  const diffY = 0.405;
  const diffOutZ = 0.082;
  const chainZ = 0.094;
  const diffMidZ = (diffOutZ + chainZ) * 0.5;

  // Signature yellow anodized mid-drive jackshaft housing & billet end plates (matching photo)
  const diffBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.114, 18),
    m.yellowMotor
  );
  diffBody.rotation.x = Math.PI / 2;
  diffBody.position.set(diffX, diffY, 0);
  diffBody.castShadow = true;
  dtG.add(diffBody);

  const diffAxle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, 0.206, 12),
    m.steel
  );
  diffAxle.rotation.x = Math.PI / 2;
  diffAxle.position.set(diffX, diffY, 0);
  dtG.add(diffAxle);

  [-0.059, 0.059].forEach((z) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.012, 16), m.anodizedGunmetal);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(diffX, diffY, z);
    dtG.add(cap);
    // Twin billet hanger struts clamping the chain differential solidly onto the curved frame rails
    dtG.add(createTubeBetween([diffX, diffY, z], [diffX, diffY - 0.025, z], 0.01, m.frameBlack, 8));
    dtG.add(createTubeBetween([diffX, diffY, z], [diffX - 0.04, diffY + 0.075, z], 0.009, m.frameBlack, 8));
  });
  dtG.add(createTubeBetween([diffX, diffY + 0.04, -0.059], [diffX, diffY + 0.04, 0.059], 0.009, m.frameBlack, 8));

  // Coaxial dual-freewheel differential sprockets (real toothed ISO 12.70 mm pitch inside createRollerChainLoop)
  const isoPitch = 0.0127;
  const s1FrontR = isoPitch / (2 * Math.sin(Math.PI / 42));
  const s1RearR = isoPitch / (2 * Math.sin(Math.PI / 18));
  const s2FrontR = isoPitch / (2 * Math.sin(Math.PI / 24));
  const s2RearR = isoPitch / (2 * Math.sin(Math.PI / 16));

  const spiderRing = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.005, 6, 16), m.cncBillet);
  spiderRing.position.set(diffX, diffY, diffMidZ);
  dtG.add(spiderRing);
  const diffLockring = new THREE.Mesh(
    new THREE.CylinderGeometry(0.017, 0.017, 0.008, 12),
    m.orangeAccent
  );
  diffLockring.rotation.x = Math.PI / 2;
  diffLockring.position.set(diffX, diffY, diffMidZ);
  dtG.add(diffLockring);

  // Spring-loaded dual-pulley chain tensioner arm tracking slack on both stages
  dtG.add(
    createTubeBetween(
      [diffX, diffY, diffMidZ],
      [diffX - 0.048, diffY - 0.062, diffMidZ],
      0.008,
      m.silverAluminum
    )
  );
  [
    [diffX - 0.012, diffY - 0.058, chainZ],
    [diffX - 0.048, diffY - 0.062, diffOutZ],
  ].forEach(([ix, iy, iz]) => {
    const idler = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.007, 16), m.matteBlack);
    idler.rotation.x = Math.PI / 2;
    idler.position.set(ix, iy, iz);
    dtG.add(idler);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.012, 10), m.chrome);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(ix, iy, iz);
    dtG.add(pin);
  });

  // Pedal crankset at BB [0.08, 0.23, 0]
  const armZ = 0.115;
  const pedalZ = 0.165;
  const crankSpin = new THREE.Group();
  crankSpin.position.set(0.08, 0.23, 0);
  dtG.add(crankSpin);
  ctx.setCrankSpin(crankSpin);

  const spindle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, armZ * 2 + 0.012, 12),
    m.steel
  );
  spindle.rotation.x = Math.PI / 2;
  crankSpin.add(spindle);

  [1, -1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.145, 0.014), m.frameBlack);
    arm.position.set(0, side * 0.065, side * armZ);
    crankSpin.add(arm);

    const pSpindle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, Math.abs(pedalZ - armZ) + 0.02, 10),
      m.steel
    );
    pSpindle.rotation.x = Math.PI / 2;
    pSpindle.position.set(0, side * 0.13, side * ((armZ + pedalZ) * 0.5));
    crankSpin.add(pSpindle);

    const pPivot = new THREE.Group();
    pPivot.position.set(0, side * 0.13, side * pedalZ);
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.016, 0.08), m.matteBlack);
    pBody.castShadow = true;
    pPivot.add(pBody);
    crankSpin.add(pPivot);
    ctx.addPedalCounter(pPivot);
  });

  // Real toothed ISO 606 12.70 mm primary chain (42T crank -> 18T jackshaft) & secondary (24T -> 16T rear)
  dtG.add(
    createRollerChainLoop(
      [0.08, 0.23, 0],
      [diffX, diffY, 0],
      s1FrontR,
      s1RearR,
      chainZ,
      m.matteBlack,
      m.steel,
      { animatedCtx: ctx, frontTeeth: 42, rearTeeth: 18 }
    )
  );
  dtG.add(
    createRollerChainLoop(
      [diffX, diffY, 0],
      [rearAxle[0], rearAxle[1], 0],
      s2FrontR,
      s2RearR,
      diffOutZ,
      m.matteBlack,
      m.steel,
      { animatedCtx: ctx, frontTeeth: 24, rearTeeth: 16 }
    )
  );

  registerLabelAnchor(ctx, {
    id: 'm06_dt_jackshaft',
    partId: 'm06_drivetrain',
    label: 'Mid-Frame Jackshaft Diff',
    detail: 'Gold-anodized coaxial freewheel overdrive differential.',
    category: 'Powertrain',
    targetObject: dtG,
    localOffset: [diffX, diffY + 0.03, chainZ + 0.01],
    leaderDir: [-0.2, 0.8, 0.6],
  });
  registerLabelAnchor(ctx, {
    id: 'm06_dt_crank',
    partId: 'm06_drivetrain',
    label: '42T Crankset & Pedals',
    detail: 'Forward pedal crankset with ISO 12.7mm primary roller chain.',
    category: 'Powertrain',
    targetObject: dtG,
    localOffset: [0.08, 0.23, 0.11],
    leaderDir: [0.5, -0.6, 0.6],
  });
  registerLabelAnchor(ctx, {
    id: 'm06_dt_tensioner',
    partId: 'm06_drivetrain',
    label: 'Dual-Stage Chains & Idlers',
    detail: 'Spring-loaded dual idler arm tensioning primary and rear chains.',
    category: 'Powertrain',
    targetObject: dtG,
    localOffset: [-0.56, 0.37, diffOutZ],
    leaderDir: [-0.4, -0.5, 0.8],
  });

  ctx.registerPart(
    'm06_drivetrain',
    'Chain Differential & Dual Drive',
    'Powertrain',
    'CNC-machined mid-frame jackshaft chain differential with coaxial freewheel overdrive sprockets, dual tensioner idlers, and closed twin roller chains driving the rear cassette.',
    dtG,
    [0, -0.12, 0.34]
  );

  // 5b. 52V 20Ah Cradle Cruiser Battery Pack nested in mid-front frame bay
  const batG = new THREE.Group();
  const batShape = new THREE.Shape();
  batShape.moveTo(-0.028, 0.482);
  batShape.lineTo(0.135, 0.478);
  batShape.lineTo(0.178, 0.506);
  batShape.lineTo(0.214, 0.548);
  batShape.lineTo(0.244, 0.594);
  batShape.lineTo(0.246, 0.712);
  batShape.lineTo(0.165, 0.724);
  batShape.lineTo(0.06, 0.722);
  batShape.lineTo(-0.036, 0.704);
  batShape.closePath();

  const batGeo = new THREE.ExtrudeGeometry(batShape, {
    depth: 0.072,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
  });
  batGeo.translate(0, 0, -0.036);
  const batBody = new THREE.Mesh(batGeo, m.matteBlack);
  batBody.castShadow = true;
  batBody.receiveShadow = true;
  batG.add(batBody);

  // Hinged gunmetal controller/BMS service lid tucked flush against the main battery pack
  const sidePodPivot = new THREE.Group();
  sidePodPivot.position.set(0.1, 0.66, 0.047);
  batG.add(sidePodPivot);
  const sidePod = createChamferedEnclosure(0.18, 0.11, 0.094, 0.014, m.anodizedGunmetal, {
    louvers: 3,
    boltMat: m.cncBillet,
    seamMat: m.yellowMotor,
    bevel: 0.006,
  });
  sidePod.position.set(0, -0.055, -0.047);
  sidePodPivot.add(sidePod);
  registerCompartmentSubgroup(ctx, {
    id: 'm06_battery_hatch',
    partId: 'm06_battery',
    label: 'Battery Service Hatch',
    group: sidePodPivot,
    pivotLocal: [0.1, 0.66, 0.047],
    axisLocal: [1, 0, 0],
    maxAngleDeg: 68,
    motionType: 'hinge',
  });

  // Gold phase accent stripes & perimeter fasteners
  [-0.0465, 0.0465].forEach((z) => {
    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.01, 0.004), m.yellowMotor);
    accent.position.set(0.095, 0.618, z);
    accent.rotation.z = 0.08;
    batG.add(accent);
  });

  // Upper billet spine saddles & side clamp ears gripping twin top arch undersides (y <= 0.746 clears m06_bars)
  [
    { x: 0.186, yTube: 0.749, zTube: 0.043 },
    { x: 0.002, yTube: 0.742, zTube: 0.06 },
  ].forEach(({ x, yTube, zTube }) => {
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.018, zTube * 2 + 0.03),
      m.silverAluminum
    );
    bridge.position.set(x, yTube - 0.019, 0);
    bridge.castShadow = true;
    batG.add(bridge);

    [-zTube, zTube].forEach((z) => {
      const sideSign = z > 0 ? 1 : -1;
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.02, 0.01), m.frameBlack);
      ear.position.set(x, yTube - 0.013, z + sideSign * 0.016);
      batG.add(ear);
    });
  });

  // Lower billet cradle saddles & side clamp ears gripping twin mid-cradle top surfaces (minY >= 0.465 clears drivetrain)
  [
    { x: 0.193, yTube: 0.499, zTube: 0.049 },
    { x: 0.239, yTube: 0.556, zTube: 0.043 },
  ].forEach(({ x, yTube, zTube }) => {
    const saddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 0.018, zTube * 2 + 0.028),
      m.silverAluminum
    );
    saddle.position.set(x, yTube + 0.017, 0);
    saddle.castShadow = true;
    batG.add(saddle);

    [-zTube, zTube].forEach((z) => {
      const sideSign = z > 0 ? 1 : -1;
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.02, 0.01), m.frameBlack);
      ear.position.set(x, yTube + 0.004, z + sideSign * 0.015);
      batG.add(ear);
    });
  });

  // Chrome keylock cylinder & weatherproof charge port
  const keyLock = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 12), m.chrome);
  keyLock.rotation.x = Math.PI / 2;
  keyLock.position.set(0.195, 0.675, 0.047);
  batG.add(keyLock);

  const chargePort = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 12), m.matteBlack);
  chargePort.rotation.x = Math.PI / 2;
  chargePort.position.set(0.025, 0.545, 0.047);
  batG.add(chargePort);

  registerLabelAnchor(ctx, {
    id: 'm06_bat_pack',
    partId: 'm06_battery',
    label: '52V 20Ah Cradle Pack',
    detail: 'Contoured lithium pack nestled inside the curved cruiser bay.',
    category: 'Powertrain',
    targetObject: batG,
    localOffset: [0.1, 0.6, 0.048],
    leaderDir: [0.3, 0.4, 0.9],
  });
  registerLabelAnchor(ctx, {
    id: 'm06_bat_hatch',
    partId: 'm06_battery',
    label: 'BMS Service Hatch',
    detail: 'Hinged anodized gunmetal controller & BMS access door.',
    category: 'Powertrain',
    targetObject: sidePodPivot,
    localOffset: [0, -0.055, 0.01],
    leaderDir: [0.5, 0.6, 0.7],
  });

  ctx.registerPart(
    'm06_battery',
    '52V 20Ah Cradle Cruiser Pack',
    'Powertrain',
    'Contoured 52V 20Ah cruiser lithium battery pack with brushed aluminum trim plates, billet cradle bridges, and keylock nestled snugly inside the curved mid-front frame bay.',
    batG,
    [0, 0.04, 0.36],
    undefined,
    {
      priceUsd: 545,
      subcomponents: [
        {
          id: 'm06_battery_cells',
          name: '52V 20Ah (1040Wh) Lithium Cruiser Pack',
          role: 'Supplies long-range 52V high-discharge power to the 1500W rear direct-drive hub motor.',
          priceUsd: 435,
        },
        {
          id: 'm06_battery_cradle',
          name: 'Contoured Billet Cradle & Tube Clamp Straps',
          role: 'Secures the contoured cruiser pack dead flush inside the twin curved frame tubes with zero rattle.',
          priceUsd: 78,
        },
        {
          id: 'm06_battery_bms_lock',
          name: 'Smart BMS, Keylock & Weatherproof Charge Port',
          role: 'Protects cell balance under 1500W loads with keyed chassis lock and sealed charging port.',
          priceUsd: 32,
        },
      ],
    }
  );

  // 6. Brushed Aluminum Bobber Saddle (or Extended 2-Seater)
  if (ctx.twoSeaterMode) {
    buildExtendedTwoSeater(ctx, {
      id: 'm06_seat',
      ox: -0.46,
      oy: 0.67,
      riderLen: 0.25,
      passLen: 0.48,
      stepY: 0.095,
      backHeight: 0.28,
      backLean: -0.17,
      frontLift: 0.02,
      pipingMat: m.yellowMotor,
      cowlMat: m.frameBlack,
      supportMounts: [
        [
          [-0.8, 0.34, -0.116],
          [-0.9, 0.751, -0.116],
        ],
        [
          [-0.8, 0.34, 0.116],
          [-0.9, 0.751, 0.116],
        ],
        [
          [-0.9, 0.751, -0.116],
          [-0.9, 0.751, -0.09],
        ],
        [
          [-0.9, 0.751, 0.116],
          [-0.9, 0.751, 0.09],
        ],
        [
          [-0.52, 0.56, -0.088],
          [-0.72, 0.751, -0.092],
        ],
        [
          [-0.52, 0.56, 0.088],
          [-0.72, 0.751, 0.092],
        ],
        [
          [-0.569, 0.302, -0.107],
          [-0.569, 0.302, -0.136],
        ],
        [
          [-0.569, 0.302, 0.107],
          [-0.569, 0.302, 0.136],
        ],
      ],
      pegPos: [-0.569, 0.302, 0.136],
      mechanicalFits: {
        m06_frame: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      },
    });
  } else {
    const seatG = new THREE.Group();
    const bobberLoop = (cy: number, hy: number, hz: number): Array<[number, number]> => {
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
    const pan = createLoftedHull(
      [
        { x: -0.58, points: bobberLoop(0.706, 0.012, 0.095) },
        { x: -0.51, points: bobberLoop(0.68, 0.016, 0.138) },
        { x: -0.41, points: bobberLoop(0.672, 0.015, 0.136) },
        { x: -0.31, points: bobberLoop(0.68, 0.013, 0.088) },
        { x: -0.26, points: bobberLoop(0.688, 0.01, 0.044) },
      ],
      true,
      m.silverAluminum
    );
    seatG.add(pan);

    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.055), m.frameBlack);
    clamp.position.set(-0.4, 0.656, 0);
    seatG.add(clamp);

    registerLabelAnchor(ctx, {
      id: 'm06_seat_pan',
      partId: 'm06_seat',
      label: 'Brushed Bobber Pan Saddle',
      detail: 'Cupped aluminum tractor-pan saddle on CNC rail clamp.',
      category: 'Bodywork',
      targetObject: seatG,
      localOffset: [-0.41, 0.69, 0],
      leaderDir: [-0.3, 1, 0.2],
    });
    ctx.registerPart(
      'm06_seat',
      'Contoured Bobber Pan Saddle',
      'Bodywork',
      'Ergonomic lofted brushed-aluminum cupped tractor-pan bobber saddle with tapered nose and CNC rail clamp ahead of the 26-inch rear wheel.',
      seatG,
      [-0.14, 0.34, 0]
    );
  }

  // 7. Raised Swept Cruiser Handlebars with CNC Riser Stem (clears rider knee stroke cleanly)
  const barG = new THREE.Group();
  barG.add(createTubeBetween([0.3, 0.765, 0], [0.275, 0.945, 0], 0.016, m.frameBlack, 12));
  const stem = createChamferedEnclosure(0.052, 0.034, 0.096, 0.008, m.cncBillet, { bevel: 0.003 });
  stem.position.set(0.275, 0.955, 0);
  barG.add(stem);

  [-1, 1].forEach((side) => {
    barG.add(
      createCurvedTube(
        [
          [0.275, 0.96, side * 0.04],
          [0.16, 1.0, side * 0.18],
          [0.02, 0.98, side * 0.35],
        ],
        0.0135,
        m.frameBlack,
        22,
        10
      )
    );
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.017, 0.017, 0.125, 10),
      m.knurledGrip
    );
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0.02, 0.98, side * 0.305);
    barG.add(grip);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.011, 0.092), m.cncBillet);
    lever.position.set(0.068, 0.972, side * 0.232);
    lever.rotation.y = side * 0.22;
    barG.add(lever);
  });

  const barSteer = wrapPartSteerPivot(ctx, barG, [0, 0, 0], headPivot, headAxis);
  registerLabelAnchor(ctx, {
    id: 'm06_bars_grips',
    partId: 'm06_bars',
    label: 'Raised Swept Cruiser Bars',
    detail: 'Knee-clearing CNC riser & wide swept cruiser grips with billet levers.',
    category: 'Cockpit',
    targetObject: barSteer,
    localOffset: [0.02, 0.98, 0.305],
    leaderDir: [0, 0.9, 0.5],
  });
  ctx.registerPart(
    'm06_bars',
    'Low-Slung Swept Cruiser Bars',
    'Cockpit',
    'Long-reach rearward-swept custom cruiser handlebars mounted cleanly to the forward frame neck.',
    barG,
    [0.08, 0.38, 0]
  );

  // 8. Minimalist Bullet Headlamp & Tail Light (split front/rear explodes!)
  const lightG = new THREE.Group();
  const hlExpG = new THREE.Group();
  lightG.add(hlExpG);
  registerSubgroupExplode(ctx, hlExpG, [0.36, 0.22, 0], 'macro');
  hlExpG.add(createTubeBetween([0.31, 0.69, 0], [0.38, 0.69, 0], 0.009, m.frameBlack));
  const hlBody = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.055, 18), m.frameBlack);
  hlBody.rotation.z = Math.PI / 2;
  hlBody.position.set(0.4, 0.69, 0);
  hlExpG.add(hlBody);

  const hlLensMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0xffffff,
    emissiveIntensity: 0.2,
    roughness: 0.1,
  });
  const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.01, 18), hlLensMat);
  hlLens.rotation.z = Math.PI / 2;
  hlLens.position.set(0.43, 0.69, 0);
  hlExpG.add(hlLens);
  ctx.addHeadlightLens(hlLens);

  const tlExpG = new THREE.Group();
  lightG.add(tlExpG);
  registerSubgroupExplode(ctx, tlExpG, [-0.38, 0.2, 0], 'macro');
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const tlPos: Vec3Tuple = ctx.twoSeaterMode ? [-1.09, 0.782, 0] : [-0.64, 0.695, 0];
  if (ctx.twoSeaterMode) {
    // Billet under-cowl bracket anchored flush to 2P rear subframe crossbar (clears 2P seat & 26" rear tire)
    tlExpG.add(createTubeBetween([-0.96, 0.751, 0], [-1.08, 0.782, 0], 0.0065, m.cncBillet, 6, false));
  } else {
    // Clean billet under-saddle L-bracket anchored directly to seatpost mast behind bobber pan (0mm gap to frame, clears pan & >= 15mm clear above tire crown y=0.680)
    tlExpG.add(createTubeBetween([-0.46, 0.645, 0], [-0.625, 0.67, 0], 0.0065, m.cncBillet, 6, false));
    tlExpG.add(createTubeBetween([-0.625, 0.67, 0], [-0.636, 0.695, 0], 0.0065, m.cncBillet, 6, false));
  }
  const tlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.018, 0.088), m.cncBillet);
  tlHousing.position.set(tlPos[0], tlPos[1], 0);
  tlHousing.castShadow = true;
  tlExpG.add(tlHousing);

  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.014, 0.082), tlMat);
  tl.position.set(tlPos[0] - 0.01, tlPos[1], 0);
  tlExpG.add(tl);
  ctx.addTaillightLens(tl);

  attachHeadlightBeam(ctx, hlExpG, 0.44, 0.69, 0);

  registerLabelAnchor(ctx, {
    id: 'm06_lights_part',
    partId: 'm06_lights',
    tier: 'part',
    label: 'Bullet LED Headlight & Tail Strip',
    category: 'Lighting',
    targetObject: hlExpG,
    localOffset: [0.42, 0.69, 0],
    leaderDir: [0.9, 0.5, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm06_lights_hl',
    partId: 'm06_lights',
    label: 'Bullet LED Headlamp',
    detail: 'Compact cylindrical LED headlight under the forward neck.',
    category: 'Lighting',
    targetObject: hlExpG,
    localOffset: [0.42, 0.69, 0],
    leaderDir: [0.9, 0.5, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm06_lights_tl',
    partId: 'm06_lights',
    label: 'Rear LED Tail Strip',
    detail: 'Billet under-saddle rear brake light bar.',
    category: 'Lighting',
    targetObject: tlExpG,
    localOffset: [tlPos[0] - 0.01, tlPos[1], 0],
    leaderDir: [-0.9, 0.5, 0],
  });

  ctx.registerPart(
    'm06_lights',
    'Bullet LED Headlight & Tail Strip',
    'Lighting',
    'Minimalist matte-black bullet LED headlight tucked under the neck and compact rear frame-mounted tail lamp.',
    lightG,
    [0, 0, 0]
  );
}
