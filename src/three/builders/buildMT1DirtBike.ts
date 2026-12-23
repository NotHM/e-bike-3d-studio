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

export function buildMT1DirtBike(ctx: BuildContext): void {
  const { mat: m } = ctx;
  // Staggered dirt-bike stance: larger 16" spoked front wheel vs 12" spoked rear wheel
  const frontAxle: Vec3Tuple = [0.64, 0.34, 0];
  const rearAxle: Vec3Tuple = [-0.56, 0.25, 0];
  const headPivot: Vec3Tuple = [0.4, 0.77, 0];
  const headAxis: Vec3Tuple = [-0.07, 0.22, 0];

  // 1. Open U-Loop Perimeter Frame & Slotted Rear Truss Subframe
  const frameG = new THREE.Group();
  // Headtube
  frameG.add(createTubeBetween([0.33, 0.99, 0], [0.4, 0.77, 0], 0.028, m.frameBlack, 16));

  // Twin perimeter U-loop rails (z = +-0.095)
  [-0.095, 0.095].forEach((z) => {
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
    // Vertical rear frame post forming open U-loop
    frameG.add(createTubeBetween([-0.22, 0.28, z], [-0.24, 0.82, z], 0.017, m.frameBlack));

    // Slotted rear truss subframe + diagonal support brace + curved rear grab loop
    frameG.add(createTubeBetween([-0.24, 0.82, z], [-0.72, 0.67, z], 0.015, m.frameBlack));
    frameG.add(createTubeBetween([-0.22, 0.56, z], [-0.56, 0.72, z], 0.013, m.frameBlack));

    // Truss gusset plate with MT1 badge
    const trussPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.078, 0.008), m.mt1Plate);
    trussPlate.position.set(-0.39, 0.71, z * 1.02);
    trussPlate.rotation.z = -0.3;
    frameG.add(trussPlate);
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

  // Cross-braces
  frameG.add(createTubeBetween([0.22, 0.87, -0.095], [0.22, 0.87, 0.095], 0.014, m.frameBlack));
  frameG.add(createTubeBetween([-0.24, 0.82, -0.095], [-0.24, 0.82, 0.095], 0.014, m.frameBlack));
  frameG.add(createTubeBetween([-0.22, 0.28, -0.095], [-0.22, 0.28, 0.095], 0.016, m.frameBlack));

  // Knurled moto footpegs on bottom frame loop (no bicycle pedals on pit bike)
  [-1, 1].forEach((side) => {
    const brk = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.025), m.matteBlack);
    brk.position.set(0.05, 0.275, side * 0.105);
    frameG.add(brk);

    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.088, 12), m.matteBlack);
    peg.rotation.x = Math.PI / 2;
    peg.position.set(0.05, 0.275, side * 0.155);
    peg.castShadow = true;
    frameG.add(peg);
  });

  ctx.registerPart(
    'mt1_frame',
    'U-Loop Perimeter Frame & MT1 Truss',
    'Chassis',
    'Heavy-gauge tubular perimeter U-loop steel frame with slotted MT1 rear truss subframe, grab loop, and knurled moto footpegs.',
    frameG,
    [0, 0.12, 0],
    {
      mt1_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      mt1_side_pod: { maxSocketOverlap: 0.012, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      mt1_tank: { maxSocketOverlap: 0.012, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      mt1_seat: { maxSocketOverlap: 0.012, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      mt1_fork: { maxSocketOverlap: 0.04, alignmentTolerance: 0.06, slideAxis: [0.35, -0.94, 0] },
      mt1_swingarm: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      mt1_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 2. Tapered Rear Swingarm
  const swingG = new THREE.Group();
  const piv = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.21, 14), m.frameBlack);
  piv.rotation.x = Math.PI / 2;
  piv.position.set(-0.22, 0.28, 0);
  swingG.add(piv);

  [-0.106, 0.106].forEach((z) => {
    swingG.add(
      createTubeBetween([-0.22, 0.28, z * 0.88], [rearAxle[0], rearAxle[1], z], 0.016, m.frameBlack)
    );
    const drop = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.052, 0.014), m.frameBlack);
    drop.position.set(rearAxle[0], rearAxle[1], z);
    swingG.add(drop);
  });
  const rCal = createHydraulicCaliper(m.matteBlack, m.steel);
  rCal.position.set(rearAxle[0] + 0.05, rearAxle[1] + 0.072, -0.072);
  swingG.add(rCal);

  ctx.registerPart(
    'mt1_swingarm',
    'Box-Section Rear Swingarm',
    'Chassis',
    'Tapered twin-arm rear swingarm linking the central monoshock clevis to the 12-inch hub motor axle.',
    swingG,
    [-0.28, -0.1, 0],
    {
      mt1_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      mt1_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // 3. Vertical Contoured Battery Tower + Sleek Edge RGB Light Strips (nested cleanly inside U-loop)
  const batG = new THREE.Group();
  const batShape = new THREE.Shape();
  batShape.moveTo(0.156, 0.292);
  batShape.lineTo(0.228, 0.294);
  batShape.quadraticCurveTo(0.268, 0.33, 0.278, 0.45);
  batShape.lineTo(0.278, 0.776);
  batShape.lineTo(0.156, 0.782);
  batShape.closePath();
  const batGeo = new THREE.ExtrudeGeometry(batShape, {
    depth: 0.132,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 3,
    curveSegments: 16,
  });
  batGeo.translate(0, 0, -0.066);
  const batTower = new THREE.Mesh(batGeo, m.matteBlack);
  batTower.castShadow = true;
  batG.add(batTower);

  // Welded lower battery cradle tray bridging cleanly onto the bottom U-loop rails (z within +-0.082)
  const batTray = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.014, 0.164), m.frameBlack);
  batTray.position.set(0.194, 0.283, 0);
  batG.add(batTray);

  // Top handle / high-current connector recess cap below upper U-loop & tank cowl
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.01, 0.082), m.frameBlack);
  topCap.position.set(0.216, 0.785, 0);
  topCap.rotation.z = -0.05;
  batG.add(topCap);

  // Narrow vertical RGB light bar accent strips aligned on the recessed front chamfer + CNC frame clamps
  [-1, 1].forEach((side) => {
    const zChannel = side * 0.065;
    const rgbBacking = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.31, 0.009), m.frameBlack);
    rgbBacking.position.set(0.278, 0.605, zChannel);
    batG.add(rgbBacking);

    const rgbStrip = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.29, 0.007), m.rgbLightStrip);
    rgbStrip.position.set(0.281, 0.605, zChannel);
    batG.add(rgbStrip);

    // Side recessed access trim frame + stainless fasteners (strictly inside +-0.082)
    const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.4, 0.005), m.frameBlack);
    sideTrim.position.set(0.214, 0.535, side * 0.0755);
    batG.add(sideTrim);

    [0.4, 0.67].forEach((y) => {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.006, 8), m.steel);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(0.214, y, side * 0.0785);
      batG.add(bolt);
    });

    // Crisp CNC billet side clamping brackets connecting squarely to lower rails and front downtube (frameGap = 0)
    [0.168, 0.216].forEach((bx) => {
      const lowerClamp = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.02, 0.016), m.silverAluminum);
      lowerClamp.position.set(bx, 0.29, side * 0.074);
      batG.add(lowerClamp);
    });

    const frontClamp = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.032, 0.014), m.silverAluminum);
    frontClamp.position.set(0.268, 0.395, side * 0.075);
    batG.add(frontClamp);
  });

  ctx.registerPart(
    'mt1_battery',
    'Vertical Battery Tower & RGB Accent',
    'Powertrain',
    'High-density vertical battery tower nested cleanly inside the forward U-loop perimeter rails with CNC billet clamps and dual edge RGB light bars.',
    batG,
    [0.08, 0.0, 0.42]
  );

  // 4. Contoured Side Storage / Speaker Pod (rounded pill profile inside frame loop)
  const sidePodG = new THREE.Group();
  const podShape = new THREE.Shape();
  podShape.moveTo(-0.145, -0.076);
  podShape.lineTo(0.125, -0.09);
  podShape.quadraticCurveTo(0.165, 0.0, 0.13, 0.088);
  podShape.lineTo(-0.145, 0.082);
  podShape.quadraticCurveTo(-0.195, 0.0, -0.145, -0.076);
  podShape.closePath();
  const podGeo = new THREE.ExtrudeGeometry(podShape, {
    depth: 0.148,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 4,
    curveSegments: 16,
  });
  podGeo.translate(0, 0, -0.074);
  const podMesh = new THREE.Mesh(podGeo, m.stitchLeather);
  podMesh.position.set(-0.02, 0.718, 0);
  podMesh.castShadow = true;
  sidePodG.add(podMesh);

  ctx.registerPart(
    'mt1_side_pod',
    'Side Storage & Speaker Module',
    'Accessories',
    'Contoured stealth-black side storage and Bluetooth speaker pod mounted flush inside the upper U-loop frame.',
    sidePodG,
    [0.0, 0.04, -0.4]
  );

  // 5. Sculpted Upper Tank Cover seated flush on rails & blending smoothly into sloped seat
  const tankG = new THREE.Group();
  const tkShape = new THREE.Shape();
  tkShape.moveTo(-0.24, 0.0);
  tkShape.lineTo(0.24, 0.0);
  tkShape.quadraticCurveTo(0.25, 0.075, 0.12, 0.118);
  tkShape.lineTo(-0.09, 0.115);
  tkShape.quadraticCurveTo(-0.22, 0.085, -0.24, 0.0);
  tkShape.closePath();
  const tkGeo = new THREE.ExtrudeGeometry(tkShape, {
    depth: 0.17,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.016,
    bevelSegments: 4,
    curveSegments: 18,
  });
  tkGeo.translate(0, 0, -0.085);
  const tkMesh = new THREE.Mesh(tkGeo, m.tankBlack);
  tkMesh.position.set(0.03, 0.838, 0);
  tkMesh.rotation.z = -0.11;
  tkMesh.castShadow = true;
  tankG.add(tkMesh);

  const keyCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.016, 12), m.chrome);
  keyCylinder.rotation.x = Math.PI / 2;
  keyCylinder.position.set(-0.13, 0.858, 0.102);
  tankG.add(keyCylinder);

  ctx.registerPart(
    'mt1_tank',
    'Contoured Top Fairing & Keylock',
    'Bodywork',
    'Sculpted matte-black upper tank cowl with recessed ignition key cylinder seated flush atop the perimeter rails.',
    tankG,
    [0.12, 0.36, 0]
  );

  // 6. Sloped Moto Seat (or Bosozoku 2-Seater) seated flush on rear truss subframe
  if (ctx.twoSeaterMode) {
    buildBosozokuTwoSeater(ctx, {
      id: 'mt1_seat',
      ox: -0.42,
      oy: 0.77,
      riderLen: 0.25,
      passLen: 0.38,
      stepY: 0.04,
      backHeight: 0.27,
      backLean: -0.17,
      frontLift: 0.055,
      pipingMat: m.orangeAccent,
      cowlMat: m.tankBlack,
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
      pegPos: [-0.52, 0.34, 0.13],
      mechanicalFits: {
        mt1_frame: { maxSocketOverlap: 0.012, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      },
    });
  } else {
    const seatG = new THREE.Group();
    const sShape = new THREE.Shape();
    sShape.moveTo(-0.27, -0.008);
    sShape.lineTo(0.24, 0.0);
    sShape.lineTo(0.21, 0.062);
    sShape.lineTo(-0.22, 0.068);
    sShape.quadraticCurveTo(-0.29, 0.042, -0.27, -0.008);
    sShape.closePath();
    const sGeo = new THREE.ExtrudeGeometry(sShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 3,
    });
    sGeo.translate(0, 0, -0.08);
    const sMesh = new THREE.Mesh(sGeo, m.seatLeather);
    sMesh.position.set(-0.44, 0.752, 0);
    sMesh.rotation.z = -0.29;
    sMesh.castShadow = true;
    seatG.add(sMesh);

    ctx.registerPart(
      'mt1_seat',
      'Sloped Ribbed MX Saddle',
      'Bodywork',
      'Aggressive rearward-sloping dirt-bike bench saddle seated flush on the MT1 truss subframe.',
      seatG,
      [-0.18, 0.36, 0]
    );
  }

  // 7. Inverted USD Front Suspension Fork (anodized silver uppers, wiper seals, black lower sliders)
  const forkG = new THREE.Group();
  const forkAngle = Math.atan2(frontAxle[0] - 0.33, 1.0 - frontAxle[1]);
  forkG.add(createTubeBetween([0.33, 1.0, 0], [0.4, 0.77, 0], 0.015, m.steel, 12));
  [-0.09, 0.09].forEach((z) => {
    forkG.add(createTubeBetween([0.34, 1.02, z], [0.49, 0.67, z], 0.022, m.silverAluminum, 16));
    const wiper = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.022, 0.02, 14), m.matteBlack);
    wiper.position.set(0.485, 0.68, z);
    wiper.rotation.z = forkAngle;
    forkG.add(wiper);
    forkG.add(
      createTubeBetween([0.48, 0.7, z], [frontAxle[0], frontAxle[1], z], 0.016, m.frameBlack, 14)
    );
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.044, 0.014), m.matteBlack);
    lug.position.set(frontAxle[0], frontAxle[1], z);
    forkG.add(lug);
  });
  [0.98, 0.79].forEach((y, idx) => {
    const x = idx === 0 ? 0.35 : 0.43;
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.024, 0.22), m.matteBlack);
    clamp.position.set(x, y, 0);
    clamp.rotation.z = forkAngle;
    forkG.add(clamp);
  });
  const fCal = createHydraulicCaliper(m.matteBlack, m.steel);
  fCal.position.set(frontAxle[0] - 0.075, frontAxle[1] + 0.072, -0.07);
  forkG.add(fCal);

  wrapPartSteerPivot(ctx, forkG, [0, 0, 0], headPivot, headAxis);
  ctx.registerPart(
    'mt1_fork',
    'Inverted USD Front Suspension Fork',
    'Suspension',
    'Upside-down motocross front suspension fork with brushed silver upper tubes, black sliders, and hydraulic disc caliper.',
    forkG,
    [0.36, 0.14, 0],
    {
      mt1_front_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      mt1_bars: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      mt1_lights: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      mt1_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
    }
  );

  // 8. Central Piggyback Monoshock with Frame & Swingarm Clevises
  const shockG = new THREE.Group();
  shockG.add(createCoilShock([-0.26, 0.73, 0], [-0.31, 0.33, 0], m.matteBlack, m, true));
  const upperClevis = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, 0.055), m.matteBlack);
  upperClevis.position.set(-0.25, 0.73, 0);
  shockG.add(upperClevis);
  const lowerClevis = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, 0.055), m.matteBlack);
  lowerClevis.position.set(-0.31, 0.315, 0);
  shockG.add(lowerClevis);

  ctx.registerPart(
    'mt1_shocks',
    'Central Piggyback Monoshock',
    'Suspension',
    'Vertical central rear coil-over monoshock with external anodized piggyback reservoir tucked behind the main frame.',
    shockG,
    [-0.18, 0.1, 0.32]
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
    },
    m
  );
  fwG.add(fwSpin);
  ctx.setFrontWheelSpin(fwSpin);
  wrapPartSteerPivot(ctx, fwG, frontAxle, headPivot, headAxis);
  ctx.registerPart(
    'mt1_front_wheel',
    'Front 16" Spoked MX Knobby Wheel',
    'Wheels',
    'Large-diameter 16-inch wire-spoked dirt bike front wheel wrapped in deep knobby MX rubber with oversized rotor.',
    fwG,
    [0.5, -0.04, 0]
  );

  // 10. Rear 12" Spoked MX Hub Motor Wheel
  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createFatWheel(
    {
      outerR: 0.25,
      tubeR: 0.054,
      rimColorMat: m.rimBlack,
      spokeStyle: 'wire',
      treadStyle: 'mx_knobby',
      hasMotor: true,
      discSide: -1,
      discR: 0.1,
      showReflector: false,
    },
    m
  );
  rwG.add(rwSpin);
  ctx.setRearWheelSpin(rwSpin);
  ctx.registerPart(
    'mt1_rear_wheel',
    'Rear 12" MX Hub Motor Wheel',
    'Powertrain',
    'High-torque 12-inch rear brushless hub motor laced with chrome wire spokes and aggressive dirt-track tread.',
    rwG,
    [-0.48, -0.04, 0]
  );

  // 11. MX Riser Bars & Wide LCD Dash
  const barG = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.036, 0.1), m.matteBlack);
  stem.position.set(0.34, 1.02, 0);
  barG.add(stem);

  barG.add(
    createCurvedTube(
      [
        [0.34, 1.03, -0.045],
        [0.29, 1.15, -0.15],
        [0.24, 1.19, -0.35],
      ],
      0.013,
      m.frameBlack,
      20,
      10
    )
  );
  barG.add(
    createCurvedTube(
      [
        [0.34, 1.03, 0.045],
        [0.29, 1.15, 0.15],
        [0.24, 1.19, 0.35],
      ],
      0.013,
      m.frameBlack,
      20,
      10
    )
  );
  barG.add(createTubeBetween([0.34, 1.03, -0.045], [0.34, 1.03, 0.045], 0.013, m.frameBlack));
  [-1, 1].forEach((side) => {
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.017, 0.017, 0.13, 14),
      m.tireRubber
    );
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0.24, 1.19, side * 0.3);
    barG.add(grip);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.01, 0.095), m.matteBlack);
    lever.position.set(0.28, 1.18, side * 0.22);
    lever.rotation.y = side * 0.25;
    barG.add(lever);
  });

  // Wide rectangular angled LCD dash + twin CNC stem mounting arms
  [-0.035, 0.035].forEach((z) => {
    barG.add(createTubeBetween([0.34, 1.02, z], [0.39, 1.07, z], 0.008, m.matteBlack));
  });
  const lcdBox = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.145), m.matteBlack);
  lcdBox.position.set(0.39, 1.07, 0);
  lcdBox.rotation.z = -0.45;
  barG.add(lcdBox);

  const lcdFace = new THREE.Mesh(new THREE.PlaneGeometry(0.125, 0.072), m.lcdScreen);
  lcdFace.position.set(0.369, 1.08, 0);
  lcdFace.rotation.y = -Math.PI / 2;
  lcdFace.rotation.x = 0.45;
  barG.add(lcdFace);

  wrapPartSteerPivot(ctx, barG, [0, 0, 0], headPivot, headAxis);
  ctx.registerPart(
    'mt1_bars',
    'MX Riser Handlebars & Wide Dash',
    'Cockpit',
    'Motocross-geometry riser handlebars with CNC bar mounts, hydraulic levers, and wide-format digital dash.',
    barG,
    [0.14, 0.42, 0]
  );

  // 12. Rectangular High-Lumen LED Headlight & Under-Tail Light with Mounting Brackets
  const lightG = new THREE.Group();
  const hlSteerG = new THREE.Group();
  lightG.add(hlSteerG);
  registerSteerableSubgroup(ctx, hlSteerG, headPivot, headAxis);

  [-0.088, 0.088].forEach((z) => {
    hlSteerG.add(
      createTubeBetween([0.355, 0.98, z], [0.455, 0.985, z * 0.68], 0.008, m.matteBlack)
    );
  });

  const hlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.055, 0.135), m.frameBlack);
  hlHousing.position.set(0.46, 0.985, 0);
  hlHousing.rotation.z = -0.25;
  hlHousing.castShadow = true;
  hlSteerG.add(hlHousing);

  const hlLensMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0xffffff,
    emissiveIntensity: 0.22,
    roughness: 0.08,
  });
  const hlLens = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.042, 0.12), hlLensMat);
  hlLens.position.set(0.5, 0.975, 0);
  hlLens.rotation.z = -0.25;
  hlSteerG.add(hlLens);
  ctx.addHeadlightLens(hlLens);

  // Under-tail bracket anchoring brake light flush under rear grab loop
  [-0.042, 0.042].forEach((z) => {
    lightG.add(createTubeBetween([-0.7, 0.67, z], [-0.73, 0.642, z], 0.007, m.frameBlack));
  });
  const tlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.014, 0.12), m.frameBlack);
  tlHousing.position.set(-0.73, 0.645, 0);
  tlHousing.rotation.z = -0.22;
  lightG.add(tlHousing);

  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.28,
    roughness: 0.18,
  });
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.025, 0.115), tlMat);
  tl.position.set(-0.73, 0.633, 0);
  tl.rotation.z = -0.22;
  lightG.add(tl);
  ctx.addTaillightLens(tl);

  attachHeadlightBeam(ctx, hlSteerG, 0.52, 0.975, 0);

  ctx.registerPart(
    'mt1_lights',
    'Rectangular LED Headlamp & Tail Unit',
    'Lighting',
    'Compact high-output rectangular LED projector headlamp and under-tail integrated brake light.',
    lightG,
    [0.44, 0.24, 0]
  );

  // 13. High-Mount MX Beak Fender, Rear Wheel Hugger Stays & Grounded Kickstand
  const accG = new THREE.Group();
  const beakSteerG = new THREE.Group();
  accG.add(beakSteerG);
  registerSteerableSubgroup(ctx, beakSteerG, headPivot, headAxis);
  // High motocross front beak fender anchored solidly under lower triple clamp (x=0.43, y=0.79)
  beakSteerG.add(
    createFenderArc(
      0.565,
      0.475,
      0.32,
      0.125,
      Math.PI * 0.25,
      Math.PI * 0.7,
      m.matteBlack,
      0.015
    )
  );
  const beakBracket = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.042, 0.11), m.matteBlack);
  beakBracket.position.set(0.445, 0.775, 0);
  beakBracket.rotation.z = 0.35;
  beakSteerG.add(beakBracket);

  // Rear under-frame splash guard + twin swingarm hugger stays
  accG.add(
    createFenderArc(
      rearAxle[0],
      rearAxle[1],
      0.275,
      0.125,
      Math.PI * 0.22,
      Math.PI * 0.56,
      m.matteBlack,
      0.011
    )
  );
  [-1, 1].forEach((side) => {
    accG.add(
      createTubeBetween(
        [rearAxle[0] + 0.15, rearAxle[1] + 0.015, side * 0.098],
        [rearAxle[0] + 0.145, rearAxle[1] + 0.23, side * 0.068],
        0.007,
        m.matteBlack
      )
    );
  });

  // Grounded kickstand
  accG.add(createTubeBetween([-0.24, 0.28, -0.095], [-0.42, 0.012, -0.2], 0.011, m.frameBlack));
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.01, 0.036), m.matteBlack);
  foot.position.set(-0.42, 0.005, -0.2);
  accG.add(foot);

  ctx.registerPart(
    'mt1_fenders',
    'High MX Beak Fender & Kickstand',
    'Accessories',
    'High-clearance motocross front beak mudguard, rear wheel hugger with swingarm stays, and grounded side kickstand.',
    accG,
    [0.24, -0.2, -0.28]
  );
}
