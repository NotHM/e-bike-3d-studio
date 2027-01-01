import * as THREE from 'three';
import {
  attachHeadlightBeam,
  buildExtendedTwoSeater,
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
  registerSteerableSubgroup,
  registerSubgroupExplode,
  wrapPartSteerPivot,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';

/**
 * Generates a rounded-rectangle cross-section loop in the YZ plane centered at (cy, cz).
 */
function roundedSectionYZ(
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

export function buildMT1DirtBike(ctx: BuildContext): void {
  const { mat: m } = ctx;
  // Balanced MX pit-bike stance: 16" spoked front wheel + chunky 14" deep-knobby spoked rear wheel
  const frontAxle: Vec3Tuple = [0.64, 0.34, 0];
  const rearAxle: Vec3Tuple = [-0.61, 0.3, 0];
  const headPivot: Vec3Tuple = [0.4, 0.77, 0];
  const headAxis: Vec3Tuple = [-0.07, 0.22, 0];

  // 1. Open U-Loop Perimeter Frame & True Laser-Cut Slotted Rear Truss Subframe
  const frameG = new THREE.Group();
  frameG.add(createTubeBetween([0.33, 0.99, 0], [0.4, 0.77, 0], 0.028, m.frameBlack, 16));

  const trussOuter: Array<[number, number]> = [
    [-0.24, 0.82],
    [-0.64, 0.695],
    [-0.57, 0.64],
    [-0.22, 0.56],
  ];
  const trussHoles: Array<Array<[number, number]>> = [
    [
      [-0.275, 0.775],
      [-0.355, 0.75],
      [-0.345, 0.665],
      [-0.265, 0.625],
    ],
    [
      [-0.39, 0.742],
      [-0.475, 0.715],
      [-0.46, 0.668],
      [-0.382, 0.658],
    ],
    [
      [-0.51, 0.708],
      [-0.575, 0.688],
      [-0.54, 0.662],
      [-0.498, 0.672],
    ],
  ];

  [-0.095, 0.095].forEach((z) => {
    const side = z > 0 ? 1 : -1;
    // Upper horizontal loop rail
    frameG.add(createTubeBetween([0.35, 0.88, z * 0.35], [0.22, 0.87, z], 0.017, m.frameBlack));
    frameG.add(createTubeBetween([0.22, 0.87, z], [-0.24, 0.82, z], 0.017, m.frameBlack));

    // Curved front U-loop downtube curving down into bottom rail
    frameG.add(
      createCurvedTube(
        [
          [0.37, 0.83, z * 0.4],
          [0.31, 0.45, z],
          [0.24, 0.29, z],
          [-0.22, 0.28, z],
        ],
        0.017,
        m.frameBlack,
        24,
        10
      )
    );
    // Vertical rear frame post + Scrambler-style mid-cradle horizontal stiffening rail
    frameG.add(createTubeBetween([-0.22, 0.28, z], [-0.24, 0.82, z], 0.017, m.frameBlack));
    frameG.add(createTubeBetween([0.295, 0.52, z], [-0.23, 0.52, z], 0.013, m.frameBlack));

    // Rear truss subframe tubes + diagonal brace
    frameG.add(createTubeBetween([-0.24, 0.82, z], [-0.72, 0.67, z], 0.015, m.frameBlack));
    frameG.add(createTubeBetween([-0.22, 0.56, z], [-0.56, 0.72, z], 0.013, m.frameBlack));

    // True laser-cut slotted Model 04 rear truss gusset plate
    const trussMesh = createTrussPlateWithCutouts(trussOuter, trussHoles, 0.008, m.anodizedGunmetal);
    trussMesh.position.z = z;
    frameG.add(trussMesh);

    // Compact offset Model 04 nameplate mounted flush along forward solid gusset edge (zero Z-fighting)
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.032, 0.003), m.neutralPlateDark);
    badge.position.set(-0.31, 0.78, z + side * 0.006);
    badge.rotation.z = -0.3;
    frameG.add(badge);
  });

  // Rear tubular grab loop around tail
  frameG.add(
    createCurvedTube(
      [
        [-0.64, 0.7, -0.095],
        [-0.78, 0.66, -0.06],
        [-0.81, 0.65, 0],
        [-0.78, 0.66, 0.06],
        [-0.64, 0.7, 0.095],
      ],
      0.014,
      m.frameBlack,
      20,
      10
    )
  );

  // Cross-braces (including welded upper monoshock cross-bridge between rear frame masts)
  frameG.add(createTubeBetween([0.22, 0.87, -0.095], [0.22, 0.87, 0.095], 0.014, m.frameBlack));
  frameG.add(createTubeBetween([-0.24, 0.82, -0.095], [-0.24, 0.82, 0.095], 0.014, m.frameBlack));
  frameG.add(createTubeBetween([-0.237, 0.73, -0.095], [-0.237, 0.73, 0.095], 0.014, m.frameBlack, 10));
  frameG.add(createTubeBetween([-0.22, 0.28, -0.095], [-0.22, 0.28, 0.095], 0.016, m.frameBlack));
  frameG.add(createTubeBetween([0.08, 0.285, -0.095], [0.08, 0.285, 0.095], 0.014, m.frameBlack));

  // Scrambler-grade laser-cut front steering neck gusset
  const neckGusset = createTrussPlateWithCutouts(
    [
      [-0.048, -0.04],
      [0.044, -0.032],
      [0.038, 0.038],
      [-0.042, 0.03],
    ],
    [
      [
        [-0.018, -0.014],
        [0.015, -0.012],
        [0.012, 0.012],
        [-0.015, 0.01],
      ],
    ],
    0.048,
    m.anodizedGunmetal
  );
  neckGusset.position.set(0.34, 0.835, 0);
  frameG.add(neckGusset);

  // Armored finned lower mid-drive controller & billet motor housing filling the lower cradle cleanly
  const ctrlCore = createChamferedEnclosure(0.24, 0.165, 0.156, 0.016, m.anodizedGunmetal, {
    louvers: 5,
    boltMat: m.cncBillet,
    seamMat: m.matteBlack,
    bevel: 0.008,
  });
  ctrlCore.position.set(-0.03, 0.388, 0);
  frameG.add(ctrlCore);

  // Brushed billet lower heatsink fins & perforated aluminum MX skid/bash plate under lower cradle
  [-0.09, -0.03, 0.03].forEach((fx) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.125, 0.168), m.cncBillet);
    fin.position.set(fx, 0.388, 0);
    frameG.add(fin);
  });
  const bashPlate = createChamferedEnclosure(0.38, 0.014, 0.172, 0.008, m.cncBillet, {
    bevel: 0.003,
  });
  bashPlate.position.set(0.01, 0.264, 0);
  frameG.add(bashPlate);
  // Angled front rock-deflector lip of bash plate rising onto lower downtube curve
  const bashLip = createChamferedEnclosure(0.11, 0.012, 0.164, 0.006, m.cncBillet, {
    bevel: 0.002,
  });
  bashLip.position.set(0.228, 0.296, 0);
  bashLip.rotation.z = 0.62;
  frameG.add(bashLip);

  // Armored orange HV phase harness routing from lower controller core along right swingarm to rear hub motor
  frameG.add(
    createCableHarness(
      [
        [0.08, 0.42, 0.08],
        [-0.04, 0.37, 0.096],
        [-0.22, 0.31, 0.106],
        [-0.41, 0.315, 0.112],
        [rearAxle[0] + 0.08, rearAxle[1] + 0.025, 0.102],
      ],
      0.0048,
      m.orangeAccent,
      [
        [-0.04, 0.37, 0.096],
        [-0.22, 0.31, 0.106],
        [-0.41, 0.315, 0.112],
      ],
      m.cncBillet
    )
  );

  // Knurled billet moto footpegs positioned ergonomically beneath rider hip center on bottom U-loop rail
  const frameBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [-1, 1].forEach((side) => {
    const brk = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.032, 0.026), m.cncBillet);
    brk.position.set(-0.14, 0.28, side * 0.105);
    frameG.add(brk);

    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.09, 12), m.knurledGrip);
    peg.rotation.x = Math.PI / 2;
    peg.position.set(-0.14, 0.28, side * 0.156);
    peg.castShadow = true;
    frameG.add(peg);

    const pegCap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 10), m.cncBillet);
    pegCap.rotation.x = Math.PI / 2;
    pegCap.position.set(-0.14, 0.28, side * 0.203);
    frameG.add(pegCap);

    frameBolts.push(
      { pos: [-0.24, 0.82, side * 0.102], dir: [0, 0, side] },
      { pos: [-0.22, 0.56, side * 0.102], dir: [0, 0, side] },
      { pos: [-0.57, 0.68, side * 0.102], dir: [0, 0, side] }
    );
  });
  frameG.add(createHardwareFasteners(frameBolts, 0.0045, 0.0038, m.cncBillet));

  registerLabelAnchor(ctx, {
    id: 'm04_frame_uloop',
    partId: 'm04_frame',
    label: 'U-Loop Perimeter Rails',
    detail: 'Heavy-gauge steel perimeter frame enclosing the vertical battery bay.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.3, 0.52, 0.095],
    leaderDir: [0.6, 0.1, 0.8],
  });
  registerLabelAnchor(ctx, {
    id: 'm04_frame_truss',
    partId: 'm04_frame',
    label: 'Slotted Rear Truss Subframe',
    detail: 'Laser-cut triangulated rear truss plates with grab loop.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [-0.46, 0.72, 0.1],
    leaderDir: [-0.5, 0.6, 0.6],
  });
  registerLabelAnchor(ctx, {
    id: 'm04_frame_pegs',
    partId: 'm04_frame',
    label: 'Knurled Billet MX Footpegs',
    detail: 'Mid-rear U-loop footpeg clevises with knurled moto pegs for standing attack stance.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [-0.14, 0.28, 0.16],
    leaderDir: [0.2, -0.7, 0.7],
  });

  ctx.registerPart(
    'm04_frame',
    'U-Loop Perimeter Frame & Model 04 Truss',
    'Chassis',
    'Heavy-gauge tubular perimeter U-loop steel frame with laser-cut slotted Model 04 rear truss plates, grab loop, billet footpeg clevises, and knurled MX pegs.',
    frameG,
    [0, 0.08, 0],
    {
      m04_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m04_side_pod: { maxSocketOverlap: 0.012, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m04_tank: { maxSocketOverlap: 0.012, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m04_seat: { maxSocketOverlap: 0.012, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m04_fork: { maxSocketOverlap: 0.04, alignmentTolerance: 0.06, slideAxis: [0.35, -0.94, 0] },
      m04_swingarm: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m04_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 2. Tapered Rear Swingarm & Routed Rear Brake Hose
  const swingG = new THREE.Group();
  const piv = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.21, 14), m.frameBlack);
  piv.rotation.x = Math.PI / 2;
  piv.position.set(-0.22, 0.28, 0);
  swingG.add(piv);

  [-0.106, 0.106].forEach((z) => {
    swingG.add(createTubeBetween([-0.22, 0.28, z * 0.88], [rearAxle[0], rearAxle[1], z], 0.016, m.frameBlack));
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.052, 0.014), m.anodizedGunmetal);
    drop.position.set(rearAxle[0], rearAxle[1], z);
    swingG.add(drop);
  });

  // Sturdy welded swingarm cross-bridge & arched monoshock mount ahead of rear tire (>= 22mm tire air gap)
  swingG.add(createTubeBetween([-0.264, 0.276, -0.095], [-0.264, 0.276, 0.095], 0.013, m.frameBlack, 10));
  [-1, 1].forEach((side) => {
    swingG.add(
      createTubeBetween(
        [-0.268, 0.276, side * 0.095],
        [-0.275, 0.308, side * 0.026],
        0.013,
        m.frameBlack,
        10
      )
    );
  });
  swingG.add(createTubeBetween([-0.275, 0.308, -0.028], [-0.275, 0.308, 0.028], 0.013, m.frameBlack, 10));

  // Rear hydraulic caliper aligned to discR = 0.11 (r = 0.099) at z = -0.074 with CNC billet mount stay
  const rCal = createHydraulicCaliper(m.anodizedGunmetal, m.cncBillet);
  rCal.position.set(rearAxle[0] + 0.06, rearAxle[1] + 0.079, -0.074);
  swingG.add(rCal);
  swingG.add(
    createTubeBetween(
      [rearAxle[0] + 0.06, rearAxle[1] + 0.008, -0.104],
      [rearAxle[0] + 0.06, rearAxle[1] + 0.071, -0.085],
      0.0065,
      m.cncBillet,
      8
    )
  );

  swingG.add(
    createCableHarness(
      [
        [-0.22, 0.295, -0.098],
        [-0.37, 0.292, -0.114],
        [-0.49, 0.312, -0.108],
        [rearAxle[0] + 0.08, rearAxle[1] + 0.102, -0.074],
      ],
      0.0036,
      m.matteBlack,
      [[-0.37, 0.292, -0.114]],
      m.cncBillet
    )
  );

  ctx.registerPart(
    'm04_swingarm',
    'Box-Section Rear Swingarm',
    'Chassis',
    'Tapered twin-arm rear swingarm with gunmetal dropouts, routed rear brake hose, and caliper linking to the 14-inch MX hub motor axle.',
    swingG,
    [-0.28, -0.1, 0],
    {
      m04_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m04_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 3. Rounded Vertical Battery Tower with Recessed RGB Light Pipe & Countersunk Fasteners
  const batG = new THREE.Group();
  const batCase = createChamferedEnclosure(0.118, 0.492, 0.148, 0.028, m.anodizedGunmetal, {
    louvers: 5,
    seamMat: m.matteBlack,
    boltMat: m.cncBillet,
    bevel: 0.011,
  });
  batCase.position.set(0.214, 0.538, 0);
  batG.add(batCase);

  // Sculpted lower battery cradle tray bridging cleanly onto bottom U-loop rails (z within +-0.082)
  const batTray = createChamferedEnclosure(0.104, 0.016, 0.162, 0.006, m.frameBlack, {
    bevel: 0.003,
  });
  batTray.position.set(0.202, 0.284, 0);
  batG.add(batTray);

  // Top handle / high-current connector recess cap below upper U-loop & tank cowl
  const topCap = createChamferedEnclosure(0.094, 0.014, 0.094, 0.008, m.matteBlack, {
    bevel: 0.003,
  });
  topCap.position.set(0.214, 0.788, 0);
  topCap.rotation.z = -0.05;
  batG.add(topCap);

  // Recessed side RGB light pipes with frosted ledDiffuser lens strips + CNC billet clamps
  const batBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [-1, 1].forEach((side) => {
    const zChannel = side * 0.072;
    const rgbBacking = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.34, 0.01), m.frameBlack);
    rgbBacking.position.set(0.268, 0.56, zChannel);
    batG.add(rgbBacking);

    const rgbStrip = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.32, 0.006), m.rgbLightStrip);
    rgbStrip.position.set(0.273, 0.56, zChannel);
    batG.add(rgbStrip);

    const rgbDiffuser = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.324, 0.009), m.ledDiffuser);
    rgbDiffuser.position.set(0.277, 0.56, zChannel);
    batG.add(rgbDiffuser);

    // Side access plate recessed fasteners (matching reference photo's 4 vertical screws)
    [0.37, 0.49, 0.61, 0.72].forEach((by) => {
      batBolts.push({ pos: [0.212, by, side * 0.075], dir: [0, 0, side] });
    });

    // Billet mounting clamps connecting squarely to lower U-loop rails & front downtube
    [0.168, 0.218].forEach((bx) => {
      const lowerClamp = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.02, 0.018), m.cncBillet);
      lowerClamp.position.set(bx, 0.292, side * 0.074);
      batG.add(lowerClamp);
    });
    const frontClamp = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.032, 0.016), m.cncBillet);
    frontClamp.position.set(0.268, 0.395, side * 0.074);
    batG.add(frontClamp);
  });
  batG.add(createHardwareFasteners(batBolts, 0.0038, 0.003, m.steel));

  // Main braided power feed routed from top battery cap rearward under tank
  batG.add(
    createCableHarness(
      [
        [0.18, 0.79, 0.03],
        [0.11, 0.81, 0.04],
        [-0.08, 0.8, 0.035],
        [-0.22, 0.73, 0.025],
      ],
      0.0055,
      m.matteBlack,
      [[0.11, 0.81, 0.04]],
      m.cncBillet
    )
  );

  registerLabelAnchor(ctx, {
    id: 'm04_bat_tower',
    partId: 'm04_battery',
    label: 'Vertical Battery Tower & RGB Pipe',
    detail: 'Anodized vertical lithium tower with frosted side RGB light pipe.',
    category: 'Powertrain',
    targetObject: batG,
    localOffset: [0.25, 0.56, 0.078],
    leaderDir: [0.4, 0.2, 0.9],
  });

  ctx.registerPart(
    'm04_battery',
    'Rounded Battery Tower & RGB Pipe',
    'Powertrain',
    'Chamfered anodized gunmetal vertical battery tower inside the U-loop rails with cooling louvers, frosted RGB light pipe, billet clamps, and countersunk fasteners.',
    batG,
    [0.08, 0.0, 0.42]
  );

  // 4. Sculpted Rounded Side Storage / Speaker Pod inside Upper U-Loop
  const sidePodG = new THREE.Group();
  const podHull = createLoftedHull(
    [
      { x: -0.19, points: roundedSectionYZ(0.718, 0, 0.042, 0.072, 0.028, 3) },
      { x: -0.13, points: roundedSectionYZ(0.718, 0, 0.082, 0.09, 0.038, 3) },
      { x: -0.01, points: roundedSectionYZ(0.716, 0, 0.092, 0.092, 0.04, 3) },
      { x: 0.1, points: roundedSectionYZ(0.718, 0, 0.084, 0.088, 0.036, 3) },
      { x: 0.15, points: roundedSectionYZ(0.718, 0, 0.045, 0.068, 0.026, 3) },
    ],
    true,
    m.stitchLeather
  );
  sidePodG.add(podHull);

  [-1, 1].forEach((side) => {
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.004, 8, 22), m.anodizedGunmetal);
    trim.position.set(-0.02, 0.718, side * 0.091);
    sidePodG.add(trim);
  });

  // Articulated side pod access door on right (+Z) with billet knuckle hinge & pull latch
  const podDoorPivot = new THREE.Group();
  podDoorPivot.position.set(0.08, 0.718, 0.091);
  sidePodG.add(podDoorPivot);
  const podDoor = createChamferedEnclosure(0.16, 0.096, 0.012, 0.018, m.matteBlack, { bevel: 0.003 });
  podDoor.position.set(-0.08, 0, 0.005);
  podDoorPivot.add(podDoor);
  const podLatch = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.008), m.cncBillet);
  podLatch.position.set(-0.15, 0, 0.011);
  podDoorPivot.add(podLatch);
  [-0.026, 0.026].forEach((hy) => {
    const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.018, 10), m.cncBillet);
    knuckle.position.set(0.08, 0.718 + hy, 0.091);
    sidePodG.add(knuckle);
  });
  registerCompartmentSubgroup(ctx, {
    id: 'm04_side_pod_door',
    partId: 'm04_side_pod',
    label: 'Side Pod Hatch',
    group: podDoorPivot,
    pivotLocal: [0.08, 0.718, 0.091],
    axisLocal: [0, 1, 0],
    maxAngleDeg: 78,
    motionType: 'hinge',
  });

  registerLabelAnchor(ctx, {
    id: 'm04_pod_door',
    partId: 'm04_side_pod',
    label: 'Hinged Side Storage & Speaker Pod',
    detail: 'Upper U-loop audio & storage bay with 78° swing access door.',
    category: 'Accessories',
    targetObject: podDoorPivot,
    localOffset: [-0.08, 0, 0.014],
    leaderDir: [-0.1, 0.3, 1],
  });

  ctx.registerPart(
    'm04_side_pod',
    'Side Storage & Speaker Module',
    'Accessories',
    'Sculpted lofted stealth-black side storage and Bluetooth speaker pod with gunmetal acoustic trim nestled inside the upper U-loop.',
    sidePodG,
    [0.0, 0.04, -0.4]
  );

  // 5. Scrambler-Crafted Beveled MX Tank & Radiator Side Shrouds seated flush on upper rails
  const tankG = new THREE.Group();
  const mxTankShape = new THREE.Shape();
  mxTankShape.moveTo(-0.23, 0);
  mxTankShape.lineTo(0.24, 0.025);
  mxTankShape.quadraticCurveTo(0.275, 0.085, 0.165, 0.145);
  mxTankShape.quadraticCurveTo(0.02, 0.168, -0.16, 0.102);
  mxTankShape.quadraticCurveTo(-0.25, 0.048, -0.23, 0);
  const mxTankGeo = new THREE.ExtrudeGeometry(mxTankShape, {
    depth: 0.175,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.02,
    bevelSegments: 4,
    curveSegments: 22,
  });
  mxTankGeo.translate(0, 0, -0.0875);
  const tkMesh = new THREE.Mesh(mxTankGeo, m.tankBlack);
  tkMesh.position.set(0.02, 0.848, 0);
  tkMesh.castShadow = true;
  tkMesh.receiveShadow = true;
  tankG.add(tkMesh);

  // Machined CNC filler/charge bezel cap atop MX tank
  const mxCap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.016, 18), m.anodizedGunmetal);
  mxCap.position.set(0.11, 1.015, 0);
  tankG.add(mxCap);
  const mxCapRing = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0038, 8, 18), m.cncBillet);
  mxCapRing.rotation.x = Math.PI / 2;
  mxCapRing.position.set(0.11, 1.022, 0);
  tankG.add(mxCapRing);

  // Angled MX radiator-style side shrouds + billet trim & knee pads (echoing Scrambler tank detailing)
  [-1, 1].forEach((side) => {
    const shroud = createChamferedEnclosure(0.18, 0.072, 0.014, 0.012, m.anodizedGunmetal, {
      bevel: 0.004,
    });
    shroud.position.set(0.16, 0.87, side * 0.112);
    shroud.rotation.z = -0.34;
    tankG.add(shroud);

    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.009, 0.005), m.orangeAccent);
    accent.position.set(0.04, 0.942, side * 0.11);
    accent.rotation.z = 0.08;
    tankG.add(accent);

    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.038, 0.007), m.knurledGrip);
    kneePad.position.set(-0.04, 0.902, side * 0.11);
    kneePad.rotation.z = -0.06;
    tankG.add(kneePad);
  });

  const keyCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.018, 12), m.chrome);
  keyCylinder.rotation.x = Math.PI / 2;
  keyCylinder.position.set(-0.13, 0.885, 0.106);
  tankG.add(keyCylinder);

  registerLabelAnchor(ctx, {
    id: 'm04_tank_cowl',
    partId: 'm04_tank',
    label: 'Sculpted MX Tank & Side Shrouds',
    detail: 'Beveled Scrambler-MX tank cowl with billet cap, side shrouds & keylock.',
    category: 'Bodywork',
    targetObject: tankG,
    localOffset: [0.05, 0.98, 0],
    leaderDir: [0.2, 1, 0],
  });

  ctx.registerPart(
    'm04_tank',
    'Sculpted MX Tank & Side Shrouds',
    'Bodywork',
    'Scrambler-crafted beveled MX top tank with machined billet cap ring, angled side shrouds, knee bolsters, and chrome ignition keylock.',
    tankG,
    [0.12, 0.4, 0]
  );

  // 6. Sloped Moto Seat (or Extended 2-Seater with fixed swingarm-mounted passenger pegs)
  if (ctx.twoSeaterMode) {
    buildExtendedTwoSeater(ctx, {
      id: 'm04_seat',
      ox: -0.42,
      oy: 0.77,
      riderLen: 0.25,
      passLen: 0.38,
      stepY: 0.04,
      backHeight: 0.27,
      backLean: -0.17,
      frontLift: 0.055,
      pipingMat: m.orangeAccent,
      cowlMat: m.matteBlack,
      supportMounts: [
        [
          [-0.62, 0.7, -0.095],
          [-0.78, 0.8, -0.09],
        ],
        [
          [-0.62, 0.7, 0.095],
          [-0.78, 0.8, 0.09],
        ],
        [
          [-0.5, 0.74, -0.095],
          [-0.74, 0.8, -0.09],
        ],
        [
          [-0.5, 0.74, 0.095],
          [-0.74, 0.8, 0.09],
        ],
      ],
      // Seated directly against m04_swingarm tube (x=-0.48 -> y=0.293, z=±0.104, r=0.016)
      pegPos: [-0.48, 0.294, 0.114],
      mechanicalFits: {
        m04_frame: { maxSocketOverlap: 0.012, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      },
    });
  } else {
    const seatG = new THREE.Group();
    const sSub = new THREE.Group();
    // Positive Z rotation matches the downward-sloping rear subframe rail (-0.24,0.82 -> -0.72,0.67)
    sSub.position.set(-0.45, 0.768, 0);
    sSub.rotation.z = 0.3;
    seatG.add(sSub);

    const seatHull = createLoftedHull(
      [
        { x: -0.27, points: roundedSectionYZ(0.022, 0, 0.022, 0.08, 0.014, 2) },
        { x: -0.14, points: roundedSectionYZ(0.035, 0, 0.035, 0.092, 0.018, 2) },
        { x: 0.05, points: roundedSectionYZ(0.034, 0, 0.034, 0.092, 0.018, 2) },
        { x: 0.22, points: roundedSectionYZ(0.03, 0, 0.03, 0.088, 0.016, 2) },
      ],
      true,
      m.stitchLeather
    );
    sSub.add(seatHull);

    registerLabelAnchor(ctx, {
      id: 'm04_seat_mx',
      partId: 'm04_seat',
      label: 'Sloped Ribbed MX Saddle',
      detail: 'Rearward-sloping stitched dirt-bike saddle over rear truss.',
      category: 'Bodywork',
      targetObject: seatG,
      localOffset: [-0.44, 0.79, 0],
      leaderDir: [-0.3, 1, 0],
    });
    ctx.registerPart(
      'm04_seat',
      'Sloped Ribbed MX Saddle',
      'Bodywork',
      'Aggressive rearward-sloping lofted dirt-bike bench saddle seated flush on the rear truss subframe (zero protruding ribs).',
      seatG,
      [-0.18, 0.38, 0]
    );
  }

  // 7. Inverted USD Front Suspension Fork (bright CNC billet uppers, wiper seals, machined axle lugs)
  const forkG = new THREE.Group();
  const forkAngle = Math.atan2(frontAxle[0] - 0.33, 1.0 - frontAxle[1]);
  forkG.add(createTubeBetween([0.33, 1.0, 0], [0.4, 0.77, 0], 0.015, m.steel, 12));

  const forkBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [-0.102, 0.102].forEach((z) => {
    const side = z > 0 ? 1 : -1;
    // Brushed billet aluminum inverted upper tubes (widened ±0.102 USD stance)
    forkG.add(createTubeBetween([0.34, 1.02, z], [0.49, 0.67, z], 0.022, m.cncBillet, 16));
    const wiper = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.022, 14), m.matteBlack);
    wiper.position.set(0.485, 0.68, z);
    wiper.rotation.z = forkAngle;
    forkG.add(wiper);
    forkG.add(createTubeBetween([0.48, 0.7, z], [frontAxle[0], frontAxle[1], z], 0.016, m.frameBlack, 14));
    const lug = createChamferedEnclosure(0.038, 0.048, 0.016, 0.008, m.cncBillet, {
      bevel: 0.003,
    });
    lug.position.set(frontAxle[0], frontAxle[1], z);
    forkG.add(lug);

    forkBolts.push(
      { pos: [0.35, 0.98, z + side * 0.02], dir: [0, 0, side] },
      { pos: [0.43, 0.79, z + side * 0.02], dir: [0, 0, side] },
      { pos: [frontAxle[0], frontAxle[1] - 0.015, z + side * 0.009], dir: [0, 0, side] }
    );
  });
  [0.98, 0.79].forEach((y, idx) => {
    const x = idx === 0 ? 0.35 : 0.43;
    const clamp = createChamferedEnclosure(0.076, 0.024, 0.246, 0.01, m.matteBlack, {
      bevel: 0.003,
    });
    clamp.position.set(x, y, 0);
    clamp.rotation.z = forkAngle;
    forkG.add(clamp);
  });
  forkG.add(createHardwareFasteners(forkBolts, 0.004, 0.0038, m.steel));

  // Front hydraulic caliper aligned to discR = 0.125 (r = 0.112) at z = -0.074 with CNC billet radial bracket
  const fCal = createHydraulicCaliper(m.anodizedGunmetal, m.cncBillet);
  fCal.position.set(frontAxle[0] - 0.0784, frontAxle[1] + 0.08, -0.074);
  forkG.add(fCal);
  forkG.add(
    createTubeBetween(
      [0.604, 0.42, -0.102],
      [frontAxle[0] - 0.068, frontAxle[1] + 0.08, -0.085],
      0.0065,
      m.cncBillet,
      8
    )
  );

  // Front hydraulic brake hose routed cleanly down widened left USD leg with billet P-clamps
  forkG.add(
    createCableHarness(
      [
        [0.33, 1.0, -0.124],
        [0.42, 0.78, -0.128],
        [0.52, 0.56, -0.124],
        [frontAxle[0] - 0.058, frontAxle[1] + 0.104, -0.074],
      ],
      0.0036,
      m.matteBlack,
      [
        [0.42, 0.78, -0.128],
        [0.52, 0.56, -0.124],
      ],
      m.cncBillet
    )
  );

  const forkSteer = wrapPartSteerPivot(ctx, forkG, [0, 0, 0], headPivot, headAxis);
  registerLabelAnchor(ctx, {
    id: 'm04_fork_usd',
    partId: 'm04_fork',
    label: 'Inverted Billet USD Forks',
    detail: 'CNC silver inverted uppers with dust seals & hydraulic front caliper.',
    category: 'Suspension',
    targetObject: forkSteer,
    localOffset: [0.43, 0.82, 0.108],
    leaderDir: [0.7, 0.4, 0.6],
  });
  ctx.registerPart(
    'm04_fork',
    'Inverted USD Billet Fork',
    'Suspension',
    'Upside-down motocross front suspension fork with CNC billet silver uppers, machined axle lugs, routed hydraulic hose, and disc caliper.',
    forkG,
    [0.38, 0.16, 0],
    {
      m04_front_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m04_bars: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m04_lights: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m04_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
    }
  );

  // 8. Central Piggyback Monoshock (candy-red reservoir matching Scrambler suspension craft)
  const shockG = new THREE.Group();
  shockG.add(createCoilShock([-0.245, 0.73, 0], [-0.275, 0.32, 0], m.candyRed, m, true));
  const upperClevis = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.032, 0.052), m.cncBillet);
  upperClevis.position.set(-0.245, 0.73, 0);
  shockG.add(upperClevis);
  const lowerClevis = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.052), m.cncBillet);
  lowerClevis.position.set(-0.275, 0.315, 0);
  shockG.add(lowerClevis);

  registerLabelAnchor(ctx, {
    id: 'm04_shock_mono',
    partId: 'm04_shocks',
    label: 'Central Piggyback Monoshock',
    detail: 'Vertical rear coil-over damper with external gas reservoir.',
    category: 'Suspension',
    targetObject: shockG,
    localOffset: [-0.26, 0.53, 0.04],
    leaderDir: [-0.2, 0.3, 0.9],
  });

  ctx.registerPart(
    'm04_shocks',
    'Central Piggyback Monoshock',
    'Suspension',
    'Vertical central rear coil-over monoshock with anodized gunmetal piggyback reservoir and billet clevises.',
    shockG,
    [-0.18, 0.12, 0.34]
  );

  // 9. Front 16" Spoked MX Knobby Wheel
  const fwG = new THREE.Group();
  fwG.position.set(frontAxle[0], frontAxle[1], 0);
  const fwSpin = createFatWheel(
    {
      outerR: 0.34,
      tubeR: 0.054,
      rimColorMat: m.rimBlack,
      spokeStyle: 'wire',
      treadStyle: 'mx_knobby',
      hasMotor: false,
      discSide: -1,
      discR: 0.125,
      showReflector: false,
      partId: 'm04_front_wheel',
      labelCategory: 'Wheels',
      ctx,
    },
    m
  );
  fwG.add(fwSpin);
  ctx.setFrontWheelSpin(fwSpin);
  wrapPartSteerPivot(ctx, fwG, frontAxle, headPivot, headAxis);
  ctx.registerPart(
    'm04_front_wheel',
    'Front 16" Spoked MX Knobby Wheel',
    'Wheels',
    'Large-diameter 16-inch wire-spoked dirt bike front wheel wrapped in deep knobby MX rubber with oversized rotor.',
    fwG,
    [0.54, 0.0, 0]
  );

  // 10. Rear 14" Deep-Knobby Spoked MX Hub Motor Wheel (matched proportions to 16" front)
  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createFatWheel(
    {
      outerR: 0.3,
      tubeR: 0.06,
      rimColorMat: m.rimBlack,
      spokeStyle: 'wire',
      treadStyle: 'mx_knobby',
      hasMotor: true,
      discSide: -1,
      discR: 0.11,
      showReflector: false,
      structuralBatteryHub: true,
      partId: 'm04_rear_wheel',
      labelCategory: 'Powertrain',
      ctx,
    },
    m
  );
  rwG.add(rwSpin);
  ctx.setRearWheelSpin(rwSpin);
  ctx.registerPart(
    'm04_rear_wheel',
    'Rear 14" MX Hub Motor Wheel',
    'Powertrain',
    'High-torque 14-inch rear brushless hub motor laced with chrome wire spokes and aggressive deep-knobby dirt-track rubber.',
    rwG,
    [-0.52, 0.0, 0]
  );

  // 11. BMX/MX High-Rise Crossbar Handlebars & Wide LCD Dash
  const barG = new THREE.Group();
  const stem = createChamferedEnclosure(0.056, 0.038, 0.106, 0.01, m.cncBillet, {
    bevel: 0.004,
  });
  stem.position.set(0.34, 1.02, 0);
  barG.add(stem);

  [-1, 1].forEach((side) => {
    barG.add(
      createCurvedTube(
        [
          [0.34, 1.03, side * 0.045],
          [0.29, 1.16, side * 0.15],
          [0.24, 1.19, side * 0.35],
        ],
        0.013,
        m.frameBlack,
        22,
        10
      )
    );
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.13, 14), m.knurledGrip);
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0.24, 1.19, side * 0.3);
    barG.add(grip);

    // Anodized red BMX/MX lock-on grip collars & machined end caps
    [-0.06, 0.06].forEach((dz) => {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.009, 14), m.candyRed);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0.24, 1.19, side * 0.3 + dz);
      barG.add(collar);
    });
    const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 12), m.cncBillet);
    endCap.rotation.x = Math.PI / 2;
    endCap.position.set(0.24, 1.19, side * 0.366);
    barG.add(endCap);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.01, 0.095), m.cncBillet);
    lever.position.set(0.28, 1.18, side * 0.22);
    lever.rotation.y = side * 0.25;
    barG.add(lever);

    barG.add(
      createCableHarness(
        [
          [0.28, 1.175, side * 0.2],
          [0.32, 1.08, side * 0.13],
          [0.34, 1.0, side * 0.1],
        ],
        0.0036,
        m.matteBlack
      )
    );
  });
  barG.add(createTubeBetween([0.34, 1.03, -0.045], [0.34, 1.03, 0.045], 0.013, m.frameBlack));
  // Welded BMX/MX crossbar with high-density stitched foam pad
  barG.add(createTubeBetween([0.292, 1.158, -0.155], [0.292, 1.158, 0.155], 0.0095, m.cncBillet, 10));
  const barPad = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.18, 14), m.matteBlack);
  barPad.rotation.x = Math.PI / 2;
  barPad.position.set(0.292, 1.158, 0);
  barG.add(barPad);

  [-0.035, 0.035].forEach((z) => {
    barG.add(createTubeBetween([0.34, 1.02, z], [0.39, 1.07, z], 0.008, m.cncBillet));
  });
  const lcdBox = createChamferedEnclosure(0.042, 0.092, 0.148, 0.01, m.matteBlack, {
    bevel: 0.004,
  });
  lcdBox.position.set(0.39, 1.07, 0);
  lcdBox.rotation.z = -0.45;
  barG.add(lcdBox);

  const lcdFace = new THREE.Mesh(new THREE.PlaneGeometry(0.125, 0.072), m.lcdScreen);
  lcdFace.position.set(-0.0225, 0, 0);
  lcdFace.rotation.y = -Math.PI / 2;
  lcdBox.add(lcdFace);

  const barSteer = wrapPartSteerPivot(ctx, barG, [0, 0, 0], headPivot, headAxis);
  registerLabelAnchor(ctx, {
    id: 'm04_bars_dash',
    partId: 'm04_bars',
    label: 'MX Riser Bars & Wide LCD',
    detail: 'Motocross bars with billet clamps and wide digital speedometer.',
    category: 'Cockpit',
    targetObject: barSteer,
    localOffset: [0.38, 1.12, 0],
    leaderDir: [0.3, 1, 0],
  });
  ctx.registerPart(
    'm04_bars',
    'MX Riser Handlebars & Wide Dash',
    'Cockpit',
    'Motocross-geometry riser handlebars with billet clamps, knurled grips, hydraulic levers, routed cables, and wide-format digital dash.',
    barG,
    [0.14, 0.44, 0]
  );

  // 12. Rectangular High-Lumen LED Headlight & Under-Tail Light (split front/rear!)
  const lightG = new THREE.Group();
  const hlExpG = new THREE.Group();
  const hlSteerG = new THREE.Group();
  hlExpG.add(hlSteerG);
  lightG.add(hlExpG);
  registerSteerableSubgroup(ctx, hlSteerG, headPivot, headAxis);
  registerSubgroupExplode(ctx, hlExpG, [0.46, 0.24, 0], 'macro');

  [-0.1, 0.1].forEach((z) => {
    hlSteerG.add(createTubeBetween([0.355, 0.98, z], [0.455, 0.985, z * 0.6], 0.008, m.cncBillet));
  });

  const hlHousing = createChamferedEnclosure(0.075, 0.056, 0.136, 0.01, m.frameBlack, {
    bevel: 0.005,
  });
  hlHousing.position.set(0.46, 0.985, 0);
  hlHousing.rotation.z = -0.25;
  hlSteerG.add(hlHousing);

  const hlLensMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0xffffff,
    emissiveIntensity: 0.22,
    roughness: 0.08,
  });
  const hlLens = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.042, 0.12), hlLensMat);
  hlLens.position.set(0.498, 0.975, 0);
  hlLens.rotation.z = -0.25;
  hlSteerG.add(hlLens);
  ctx.addHeadlightLens(hlLens);

  const hlDiff = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.044, 0.124), m.ledDiffuser);
  hlDiff.position.set(0.505, 0.973, 0);
  hlDiff.rotation.z = -0.25;
  hlSteerG.add(hlDiff);

  // Scrambler-inspired protective horizontal rock-guard grille bars across the trail headlamp
  [-0.015, 0, 0.015].forEach((dy) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.004, 0.14), m.cncBillet);
    bar.position.set(0.511 + dy * 0.25, 0.973 + dy, 0);
    bar.rotation.z = -0.25;
    hlSteerG.add(bar);
  });

  const tlExpG = new THREE.Group();
  lightG.add(tlExpG);
  registerSubgroupExplode(ctx, tlExpG, [-0.42, 0.22, 0], 'macro');
  [-0.042, 0.042].forEach((z) => {
    tlExpG.add(createTubeBetween([-0.7, 0.67, z], [-0.73, 0.642, z], 0.007, m.frameBlack));
  });
  const tlHousing = createChamferedEnclosure(0.062, 0.016, 0.122, 0.006, m.frameBlack, {
    bevel: 0.002,
  });
  tlHousing.position.set(-0.73, 0.645, 0);
  tlHousing.rotation.z = -0.22;
  tlExpG.add(tlHousing);

  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.28,
    roughness: 0.18,
  });
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.025, 0.115), tlMat);
  tl.position.set(-0.73, 0.633, 0);
  tl.rotation.z = -0.22;
  tlExpG.add(tl);
  ctx.addTaillightLens(tl);

  attachHeadlightBeam(ctx, hlSteerG, 0.52, 0.975, 0);

  registerLabelAnchor(ctx, {
    id: 'm04_lights_part',
    partId: 'm04_lights',
    tier: 'part',
    label: 'Rectangular LED Headlamp & Tail Unit',
    category: 'Lighting',
    targetObject: hlSteerG,
    localOffset: [0.5, 0.98, 0],
    leaderDir: [0.9, 0.5, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm04_lights_hl',
    partId: 'm04_lights',
    label: 'Rectangular LED Headlamp',
    detail: 'High-output projector headlamp with frosted diffuser.',
    category: 'Lighting',
    targetObject: hlSteerG,
    localOffset: [0.5, 0.98, 0],
    leaderDir: [0.9, 0.5, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm04_lights_tl',
    partId: 'm04_lights',
    label: 'Under-Tail LED Brake Light',
    detail: 'Compact tail lamp tucked beneath the rear grab loop.',
    category: 'Lighting',
    targetObject: tlExpG,
    localOffset: [-0.74, 0.64, 0],
    leaderDir: [-0.9, 0.4, 0],
  });

  ctx.registerPart(
    'm04_lights',
    'Rectangular LED Headlamp & Tail Unit',
    'Lighting',
    'Compact high-output rectangular LED projector headlamp with frosted diffuser and under-tail integrated brake light.',
    lightG,
    [0, 0, 0]
  );

  // 13. Sculpted High-Mount MX Beak Fender, Rear Hugger & Grounded Kickstand (split!)
  const accG = new THREE.Group();
  const beakExpG = new THREE.Group();
  const beakSteerG = new THREE.Group();
  beakExpG.add(beakSteerG);
  accG.add(beakExpG);
  registerSteerableSubgroup(ctx, beakSteerG, headPivot, headAxis);
  registerSubgroupExplode(ctx, beakExpG, [0.46, 0.24, 0], 'macro');

  // Tapered sculpted motocross beak fender starting cleanly forward of lower triple clamp (x=0.460 -> 0.86, y=0.782 -> 0.752)
  const beakHull = createLoftedHull(
    [
      { x: 0.46, points: roundedSectionYZ(0.782, 0, 0.007, 0.056, 0.005, 2) },
      { x: 0.54, points: roundedSectionYZ(0.8, 0, 0.01, 0.068, 0.007, 2) },
      { x: 0.66, points: roundedSectionYZ(0.802, 0, 0.009, 0.064, 0.006, 2) },
      { x: 0.77, points: roundedSectionYZ(0.782, 0, 0.007, 0.048, 0.005, 2) },
      { x: 0.86, points: roundedSectionYZ(0.752, 0, 0.005, 0.028, 0.004, 2) },
    ],
    true,
    m.matteBlack
  );
  beakSteerG.add(beakHull);

  // Forward-cantilevered CNC billet bracket flush on lower triple clamp front face ([0.470, 0.789, ±0.032]) to beak underside ([0.484, 0.781, ±0.032])
  [-0.032, 0.032].forEach((z) => {
    beakSteerG.add(createTubeBetween([0.47, 0.789, z], [0.484, 0.781, z], 0.006, m.cncBillet, 8));
  });
  const beakMountPad = createChamferedEnclosure(0.036, 0.01, 0.084, 0.004, m.cncBillet, {
    bevel: 0.002,
  });
  beakMountPad.position.set(0.478, 0.779, 0);
  beakSteerG.add(beakMountPad);

  // Rear wheel hugger (radius=0.326, width=0.134 for 14" MX tire) + stays routed off TOP face of swingarm cleanly clear of tire
  const rfExpG = new THREE.Group();
  accG.add(rfExpG);
  registerSubgroupExplode(ctx, rfExpG, [-0.4, 0.24, 0], 'macro');
  rfExpG.add(
    createFenderArc(rearAxle[0], rearAxle[1], 0.326, 0.134, Math.PI * 0.24, Math.PI * 0.56, m.matteBlack, 0.011)
  );
  [-1, 1].forEach((side) => {
    rfExpG.add(
      createCurvedTube(
        [
          [-0.43, 0.296, side * 0.104],
          [-0.415, 0.435, side * 0.108],
          [-0.422, 0.578, side * 0.104],
          [-0.423, 0.576, side * 0.082],
          [-0.422, 0.568, side * 0.06],
        ],
        0.0065,
        m.matteBlack,
        16,
        8
      )
    );
  });

  // Grounded kickstand
  const standExpG = new THREE.Group();
  accG.add(standExpG);
  registerSubgroupExplode(ctx, standExpG, [-0.08, -0.06, -0.24], 'macro');
  standExpG.add(createTubeBetween([-0.24, 0.28, -0.095], [-0.42, 0.012, -0.2], 0.011, m.frameBlack));
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.01, 0.036), m.matteBlack);
  foot.position.set(-0.42, 0.005, -0.2);
  standExpG.add(foot);

  registerLabelAnchor(ctx, {
    id: 'm04_fenders_part',
    partId: 'm04_fenders',
    tier: 'part',
    label: 'High MX Beak Fender & Kickstand',
    category: 'Accessories',
    targetObject: beakSteerG,
    localOffset: [0.68, 0.81, 0],
    leaderDir: [0.7, 0.7, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm04_fenders_beak',
    partId: 'm04_fenders',
    label: 'High-Mount MX Beak Fender',
    detail: 'Tapered motocross front beak mounted to the lower crown.',
    category: 'Accessories',
    targetObject: beakSteerG,
    localOffset: [0.68, 0.81, 0],
    leaderDir: [0.7, 0.7, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm04_fenders_rear',
    partId: 'm04_fenders',
    label: 'Rear Wheel Hugger',
    detail: 'Swingarm-mounted rear tire splash guard.',
    category: 'Accessories',
    targetObject: rfExpG,
    localOffset: [rearAxle[0] + 0.14, rearAxle[1] + 0.25, 0],
    leaderDir: [-0.7, 0.7, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm04_fenders_stand',
    partId: 'm04_fenders',
    label: 'Side Trail Kickstand',
    detail: 'Grounded left-side parking stand.',
    category: 'Accessories',
    targetObject: standExpG,
    localOffset: [-0.36, 0.12, -0.17],
    leaderDir: [-0.2, -0.8, -0.6],
  });

  ctx.registerPart(
    'm04_fenders',
    'High MX Beak Fender & Kickstand',
    'Accessories',
    'Sculpted high-clearance tapered motocross front beak fender on billet triple-clamp bracket, rear wheel hugger, and grounded kickstand.',
    accG,
    [0, 0, 0]
  );
}
