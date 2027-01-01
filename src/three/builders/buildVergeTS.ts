import * as THREE from 'three';
import {
  attachHeadlightBeam,
  buildExtendedTwoSeater,
  createCableHarness,
  createCoilShock,
  createCurvedTube,
  createDiscBrake,
  createFenderArc,
  createHardwareFasteners,
  createLoftedHull,
  createTrussPlateWithCutouts,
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
import { attachHublessStructuralRimBattery } from '../structuralBatteryHub';

/**
 * Procedural 3D builder for the Model 09 Hubless Motorcycle & Direct-Drive Donut Wheel.
 * Features sculpted monocoque bodywork, tapered billet swingarm, concealed monoshock linkage,
 * faceted streetfighter LED cowl, low-profile mirrors, flush ring taillight, and 7-layer donut motor.
 */
export function buildVergeTS(ctx: BuildContext): void {
  const { mat: m } = ctx;

  const rearCenter: Vec3Tuple = [-0.74, 0.34, 0];
  const frontAxle: Vec3Tuple = [0.79, 0.31, 0];

  // Model 09 signature materials (local materials are cleanly disposed on model switch)
  const glossBodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x13171f,
    metalness: 0.55,
    roughness: 0.22,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
  });
  const anodizedGold = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.85,
    roughness: 0.22,
  });
  const darkAlumMat = m.anodizedGunmetal;
  const machinedAlumMat = m.cncBillet;
  const bearingGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd4a024,
    metalness: 0.82,
    roughness: 0.26,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97736,
    metalness: 0.86,
    roughness: 0.24,
    emissive: 0x9a3412,
    emissiveIntensity: 0,
  });
  const magnetRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.55,
    roughness: 0.35,
  });
  const magnetBlueMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    metalness: 0.55,
    roughness: 0.35,
  });
  const hublessRimMat = new THREE.MeshStandardMaterial({
    color: 0x222831,
    metalness: 0.78,
    roughness: 0.28,
  });
  const orangeCableMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.38,
    metalness: 0.12,
    emissive: 0x7c2d12,
    emissiveIntensity: 0.25,
  });

  // ===========================================================================
  // 1. ANGULAR MONOCOQUE CHASSIS, TRELLIS BELLY & CANTILEVERED TAIL (_frame)
  // ===========================================================================
  const frameG = new THREE.Group();

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-0.34, 0.22);
  bodyShape.lineTo(0.37, 0.22);
  bodyShape.lineTo(0.455, 0.56);
  bodyShape.lineTo(0.29, 0.84);
  bodyShape.lineTo(-0.18, 0.78);
  bodyShape.lineTo(-0.38, 0.46);
  bodyShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.024,
    bevelSegments: 3,
  });
  bodyGeo.translate(0, 0, -0.14);
  const mainBody = new THREE.Mesh(bodyGeo, m.matteBlack);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  frameG.add(mainBody);

  // Helper to scale ExtrudeGeometry meter-space UVs into realistic fine carbon twill density
  const scaleGeometryUvs = (geo: THREE.BufferGeometry, sx: number, sy: number) => {
    const uv = geo.getAttribute('uv') as THREE.BufferAttribute | undefined;
    if (!uv) return;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
    }
    uv.needsUpdate = true;
  };

  // Sculpted hexagonal side armor plates + cooling intake vents
  const panelShape = new THREE.Shape();
  panelShape.moveTo(-0.24, 0.34);
  panelShape.lineTo(0.28, 0.34);
  panelShape.lineTo(0.38, 0.54);
  panelShape.lineTo(0.2, 0.72);
  panelShape.lineTo(-0.16, 0.68);
  panelShape.lineTo(-0.28, 0.48);
  panelShape.closePath();
  const panelGeo = new THREE.ExtrudeGeometry(panelShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
  });
  scaleGeometryUvs(panelGeo, 5.5, 5.5);

  const fairingBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  const panelPerim: Array<[number, number]> = [
    [-0.22, 0.37],
    [0.02, 0.36],
    [0.26, 0.37],
    [0.34, 0.54],
    [0.19, 0.69],
    [-0.14, 0.65],
    [-0.25, 0.48],
  ];

  [-1, 1].forEach((side) => {
    const panelPivot = new THREE.Group();
    panelPivot.position.set(0.28, 0.52, side * 0.16);
    frameG.add(panelPivot);

    const sidePanel = new THREE.Mesh(panelGeo, m.carbonTwill);
    sidePanel.position.set(-0.28, -0.52, side > 0 ? -0.015 : -0.013);
    sidePanel.castShadow = true;
    panelPivot.add(sidePanel);

    const boltZ = side > 0 ? 0.184 : -0.184;
    panelPerim.forEach(([bx, by]) => {
      fairingBolts.push({ pos: [bx, by, boltZ], dir: [0, 0, side] });
    });

    registerCompartmentSubgroup(ctx, {
      id: side > 0 ? 'm09_panel_right' : 'm09_panel_left',
      partId: 'm09_frame',
      label: side > 0 ? 'Right Carbon Panel' : 'Left Carbon Panel',
      group: panelPivot,
      pivotLocal: [0.28, 0.52, side * 0.16],
      axisLocal: [0, side > 0 ? 1 : -1, 0],
      maxAngleDeg: 68,
      motionType: 'hinge',
    });
    if (side > 0) {
      registerLabelAnchor(ctx, {
        id: 'm09_frame_carbon_panel',
        partId: 'm09_frame',
        label: 'Hinged Carbon Side Panel',
        detail: 'Hexagonal 2×2 carbon-twill armor hatch opening 68° for battery access.',
        category: 'Chassis',
        targetObject: panelPivot,
        localOffset: [-0.22, 0, 0.025],
        leaderDir: [0.2, 0.3, 1],
      });
    }

    // Forward air-intake louver scoop along angled monocoque cheek
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.14, 0.016), darkAlumMat);
    scoop.position.set(0.37, 0.55, side * 0.168);
    scoop.rotation.z = -0.38;
    frameG.add(scoop);

    // Rider billet aluminum footpeg rearset brackets & knurled pegs
    const rearset = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.052, 0.014), machinedAlumMat);
    rearset.position.set(-0.21, 0.285, side * 0.168);
    frameG.add(rearset);

    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.075, 10), m.knurledGrip);
    peg.rotation.x = Math.PI / 2;
    peg.position.set(-0.21, 0.275, side * 0.205);
    frameG.add(peg);
  });
  frameG.add(createHardwareFasteners(fairingBolts, 0.0048, 0.0038, machinedAlumMat));

  // Trellis / Lattice under-belly skid plate
  const bellyFrame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.035, 0.24), darkAlumMat);
  bellyFrame.position.set(0.04, 0.2, 0);
  bellyFrame.castShadow = true;
  frameG.add(bellyFrame);
  for (let i = -3; i <= 3; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.04, 0.25), m.matteBlack);
    rib.position.set(0.04 + i * 0.09, 0.195, 0);
    rib.rotation.y = 0.35;
    frameG.add(rib);
  }

  // Forward steering headtube & structural neck gusset bridging monocoque to fork steerer
  frameG.add(createTubeBetween([0.515, 0.855, 0], [0.605, 0.655, 0], 0.032, darkAlumMat, 16));
  frameG.add(createTubeBetween([0.34, 0.78, 0], [0.535, 0.81, 0], 0.026, m.matteBlack, 12));
  frameG.add(createTubeBetween([0.40, 0.60, 0], [0.58, 0.69, 0], 0.028, m.matteBlack, 12));

  // Upper shock clevis bracket tucked cleanly inside rear frame pocket below tail
  const shockUpperClevis = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.048, 0.072), darkAlumMat);
  shockUpperClevis.position.set(-0.39, 0.56, 0);
  frameG.add(shockUpperClevis);

  // Cantilevered rear tail subframe with vertical rear lamp mounting face
  const tailShape = new THREE.Shape();
  tailShape.moveTo(-0.15, 0.72);
  tailShape.lineTo(-0.74, 0.895);
  tailShape.lineTo(-0.76, 0.83);
  tailShape.lineTo(-0.42, 0.65);
  tailShape.lineTo(-0.15, 0.64);
  tailShape.closePath();

  const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.17,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  tailGeo.translate(0, 0, -0.085);
  const tailMesh = new THREE.Mesh(tailGeo, glossBodyMat);
  tailMesh.castShadow = true;
  frameG.add(tailMesh);

  registerLabelAnchor(ctx, {
    id: 'm09_frame_monocoque',
    partId: 'm09_frame',
    label: 'Aluminum Monocoque Chassis',
    detail: 'Structural cast chassis framing the belly battery bay and cooling scoops.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.1, 0.22, 0.14],
    leaderDir: [0.3, -0.7, 0.6],
  });
  registerLabelAnchor(ctx, {
    id: 'm09_frame_neck',
    partId: 'm09_frame',
    label: 'Steering Headtube & Gusset',
    detail: 'High-stiffness headtube anchoring the USD front fork.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.55, 0.76, 0],
    leaderDir: [0.7, 0.7, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm09_frame_tail',
    partId: 'm09_frame',
    label: 'Cantilever Tail Subframe',
    detail: 'Swept tail section carrying the rider saddle and ring taillight.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [-0.54, 0.8, 0],
    leaderDir: [-0.6, 0.8, 0],
  });

  ctx.registerPart(
    'm09_frame',
    'Monocoque Chassis & Cantilever Tail',
    'Chassis',
    'Structural aluminum battery monocoque housing the 20.2 kWh pack with cooling intake scoops, billet rearset footpegs, trellis belly skid, steering neck, and cantilevered tail subframe.',
    frameG,
    [0, 0.08, 0],
    {
      m09_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m09_tank: { maxSocketOverlap: 0.018, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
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
  // 1b. 20.4 kWh STRUCTURAL MONOCOQUE CELL PACK (seated flush inside belly bay)
  // ===========================================================================
  const batG = new THREE.Group();

  const batPackShape = new THREE.Shape();
  batPackShape.moveTo(-0.115, 0.23);
  batPackShape.lineTo(0.34, 0.23);
  batPackShape.lineTo(0.405, 0.50);
  batPackShape.lineTo(0.275, 0.678);
  batPackShape.lineTo(-0.115, 0.678);
  batPackShape.closePath();

  const batPackGeo = new THREE.ExtrudeGeometry(batPackShape, {
    depth: 0.184,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  batPackGeo.translate(0, 0, -0.092);
  const batCore = new THREE.Mesh(batPackGeo, darkAlumMat);
  batCore.castShadow = true;
  batG.add(batCore);

  // Lower monocoque belly mounting rails resting flush on bellyFrame (y = 0.2175, frameGap = 0)
  [-0.088, 0.088].forEach((zPos) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.018, 0.024), machinedAlumMat);
    rail.position.set(0.11, 0.223, zPos);
    batG.add(rail);
  });

  // Lateral finned aluminum thermal dissipation plates & orange HV busbars (contained strictly inside z=+-0.116)
  [-1, 1].forEach((side) => {
    const thermalPlate = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.34, 0.008), darkAlumMat);
    thermalPlate.position.set(0.125, 0.455, side * 0.103);
    batG.add(thermalPlate);

    for (let i = 0; i < 10; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.31, 0.012), machinedAlumMat);
      fin.position.set(-0.035 + i * 0.035, 0.455, side * 0.11);
      batG.add(fin);
    }

    const hvBusbar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.018, 0.01), orangeCableMat);
    hvBusbar.position.set(0.12, 0.642, side * 0.107);
    batG.add(hvBusbar);

    const busRiser = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.056, 0.012), orangeCableMat);
    busRiser.position.set(0.06, 0.664, side * 0.105);
    batG.add(busRiser);
  });

  // Top BMS control module, HV interconnect bridge & status LED strip
  const bmsBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.148), darkAlumMat);
  bmsBox.position.set(0.1, 0.688, 0);
  batG.add(bmsBox);

  const hvPlug = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.014, 0.062), orangeCableMat);
  hvPlug.position.set(0.19, 0.697, 0);
  batG.add(hvPlug);

  const bmsLed = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.006, 0.022), m.rgbLightStrip);
  bmsLed.position.set(0.05, 0.7, 0);
  batG.add(bmsLed);

  registerLabelAnchor(ctx, {
    id: 'm09_bat_cells',
    partId: 'm09_battery',
    label: '20.4 kWh Finned Cell Pack',
    detail: 'High-voltage 400V cell array with vertical thermal cooling fins.',
    category: 'Powertrain',
    targetObject: batG,
    localOffset: [0.14, 0.455, 0.115],
    leaderDir: [0.2, 0.2, 1],
  });
  registerLabelAnchor(ctx, {
    id: 'm09_bat_bms',
    partId: 'm09_battery',
    label: '400V BMS & Orange HV Busbars',
    detail: 'Top BMS control module with laminated orange HV interconnect bus.',
    category: 'Powertrain',
    targetObject: batG,
    localOffset: [0.14, 0.695, 0],
    leaderDir: [0.2, 1, 0.2],
  });

  ctx.registerPart(
    'm09_battery',
    '20.4 kWh Structural Monocoque Cell Pack',
    'Powertrain',
    'High-voltage 20.4 kWh structural lithium pack seated inside the monocoque belly bay with finned thermal plates, orange HV busbars, and top BMS module.',
    batG,
    [0, 0.02, 0.46],
    {
      m09_frame: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    },
    {
      priceUsd: 4850,
      subcomponents: [
        {
          id: 'm09_battery_cells',
          name: '20.4 kWh High-Density 400V Cell Array',
          role: 'Supplies sustained high-voltage current for 1,000 Nm hub motor acceleration and extended range.',
          priceUsd: 3650,
        },
        {
          id: 'm09_battery_thermal',
          name: 'Finned Aluminum Thermal Plates & Mounting Rails',
          role: 'Conducts cell heat into the monocoque housing and bolts the pack flush onto the lower belly rails.',
          priceUsd: 580,
        },
        {
          id: 'm09_battery_bms',
          name: 'Smart 400V BMS Module & HV Orange Busbars',
          role: 'Manages cell balancing, CCS fast-charge negotiation, and routes power via laminated orange busbars.',
          priceUsd: 620,
        },
      ],
    }
  );

  // ===========================================================================
  // 2. SCULPTED AERODYNAMIC UPPER SPINE COWL & CCS CHARGE PORT
  // ===========================================================================
  const tankG = new THREE.Group();
  const tankShape = new THREE.Shape();
  tankShape.moveTo(-0.24, 0.0);
  tankShape.lineTo(0.24, 0.0);
  tankShape.quadraticCurveTo(0.26, 0.085, 0.14, 0.128);
  tankShape.lineTo(-0.08, 0.125);
  tankShape.quadraticCurveTo(-0.22, 0.105, -0.24, 0.0);
  tankShape.closePath();

  const tankGeo = new THREE.ExtrudeGeometry(tankShape, {
    depth: 0.21,
    bevelEnabled: true,
    bevelThickness: 0.026,
    bevelSize: 0.022,
    bevelSegments: 3,
    curveSegments: 18,
  });
  tankGeo.translate(0, 0, -0.105);
  const tankMesh = new THREE.Mesh(tankGeo, glossBodyMat);
  tankMesh.position.set(0.16, 0.815, 0);
  tankMesh.rotation.z = -0.17;
  tankMesh.castShadow = true;
  tankG.add(tankMesh);

  // Brushed center spine trim, carbon accent & flush CCS charge port cap with perimeter fasteners
  const spineStrip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.012, 0.055), m.carbonTwill);
  spineStrip.position.set(0.16, 0.942, 0);
  spineStrip.rotation.z = -0.17;
  tankG.add(spineStrip);
  tankG.add(
    createHardwareFasteners(
      [
        { pos: [0.03, 0.97, -0.02], dir: [0.17, 0.985, 0] },
        { pos: [0.03, 0.97, 0.02], dir: [0.17, 0.985, 0] },
        { pos: [0.29, 0.925, -0.02], dir: [0.17, 0.985, 0] },
        { pos: [0.29, 0.925, 0.02], dir: [0.17, 0.985, 0] },
      ],
      0.0038,
      0.0032,
      machinedAlumMat
    )
  );

  const chargeHatchPivot = new THREE.Group();
  chargeHatchPivot.position.set(0.254, 0.932, 0);
  tankG.add(chargeHatchPivot);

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
    partId: 'm09_tank',
    label: 'CCS Charge Hatch',
    group: chargeHatchPivot,
    pivotLocal: [0.254, 0.932, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 85,
    motionType: 'hinge',
  });

  registerLabelAnchor(ctx, {
    id: 'm09_tank_cowl',
    partId: 'm09_tank',
    label: 'Aerodynamic Spine Cowl',
    detail: 'Tapered gloss-black upper spine fairing with carbon trim.',
    category: 'Bodywork',
    targetObject: tankG,
    localOffset: [0.12, 0.94, 0.08],
    leaderDir: [0.2, 0.9, 0.4],
  });
  registerLabelAnchor(ctx, {
    id: 'm09_tank_ccs',
    partId: 'm09_tank',
    label: 'CCS Fast-Charge Hatch',
    detail: 'Flush hinged Type-2 fast-charge cap opening 85°.',
    category: 'Bodywork',
    targetObject: chargeHatchPivot,
    localOffset: [-0.033, 0.014, 0],
    leaderDir: [0.6, 0.8, 0],
  });

  ctx.registerPart(
    'm09_tank',
    'Sculpted Upper Spine & Charge Port',
    'Bodywork',
    'Aerodynamic tapered gloss-black upper spine cowl with brushed knee bevels and flush CCS Type-2 fast-charge hatch.',
    tankG,
    [0.08, 0.38, 0]
  );

  // ===========================================================================
  // 3. CONTOURED SPORT SADDLE (OR EXTENDED 2-SEATER)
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
      cowlMat: glossBodyMat,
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
          [-0.74, 0.81, 0.085],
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
        { x: -0.46, points: sportLoop(0.870, 0.030, 0.072) },
        { x: -0.37, points: sportLoop(0.848, 0.026, 0.088) },
        { x: -0.25, points: sportLoop(0.798, 0.022, 0.092) },
        { x: -0.14, points: sportLoop(0.768, 0.022, 0.068) },
        { x: -0.05, points: sportLoop(0.750, 0.018, 0.048) },
      ],
      true,
      m.seatLeather
    );
    seatG.add(seatMesh);

    ctx.registerPart(
      'm09_seat',
      'Contoured Stepped Sport Saddle',
      'Bodywork',
      'Sculpted lofted dual-zone rider saddle with tapered thigh waist and stepped lumbar bolster contoured into the cantilevered subframe.',
      seatG,
      [-0.18, 0.34, 0]
    );
  }

  // ===========================================================================
  // 4. TAPERED BILLET DOUBLE-SIDED REAR SWINGARM
  // ===========================================================================
  const swingG = new THREE.Group();

  const pivotShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.29, 14), darkAlumMat);
  pivotShaft.rotation.x = Math.PI / 2;
  pivotShaft.position.set(-0.26, 0.34, 0);
  swingG.add(pivotShaft);

  // Tapered cast-aluminum swingarm beams clearing 200mm donut tire (z = ±0.138)
  const armBeamShape = new THREE.Shape();
  armBeamShape.moveTo(-0.26, 0.31);
  armBeamShape.lineTo(-0.59, 0.315);
  armBeamShape.lineTo(-0.59, 0.365);
  armBeamShape.lineTo(-0.26, 0.375);
  armBeamShape.closePath();
  const armBeamGeo = new THREE.ExtrudeGeometry(armBeamShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });

  const swingBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [-0.138, 0.138].forEach((z) => {
    const beam = new THREE.Mesh(armBeamGeo, darkAlumMat);
    beam.position.z = z - 0.013;
    beam.castShadow = true;
    swingG.add(beam);

    // Laser-cut CNC truss lightening inlay & perimeter SHCS bolts on outer beam face
    const inlay = createTrussPlateWithCutouts(
      [
        [-0.125, -0.016],
        [0.125, -0.016],
        [0.12, 0.016],
        [-0.12, 0.016],
      ],
      [
        [
          [-0.085, -0.007],
          [-0.015, -0.007],
          [-0.015, 0.007],
          [-0.085, 0.007],
        ],
        [
          [0.015, -0.007],
          [0.085, -0.007],
          [0.085, 0.007],
          [0.015, 0.007],
        ],
      ],
      0.006,
      m.carbonTwill
    );
    scaleGeometryUvs(inlay.geometry, 5.5, 5.5);
    inlay.position.set(-0.43, 0.342, z > 0 ? z + 0.015 : z - 0.015);
    swingG.add(inlay);

    const outDir = z > 0 ? 1 : -1;
    [-0.535, -0.325].forEach((bx) => {
      swingBolts.push({ pos: [bx, 0.342, z + outDir * 0.018], dir: [0, 0, outDir] });
    });

    const zIn = z > 0 ? 0.062 : -0.062;
    swingG.add(
      createTubeBetween([-0.572, 0.34, z], [-0.572, 0.34, zIn], 0.016, darkAlumMat, 12)
    );
    const clampPlate = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.056, 0.014), machinedAlumMat);
    clampPlate.position.set(-0.572, 0.34, zIn);
    swingG.add(clampPlate);
    swingBolts.push({ pos: [-0.572, 0.358, zIn + outDir * 0.007], dir: [0, 0, outDir] });
    swingBolts.push({ pos: [-0.572, 0.322, zIn + outDir * 0.007], dir: [0, 0, outDir] });
  });
  swingG.add(createHardwareFasteners(swingBolts, 0.0046, 0.0042, machinedAlumMat));

  // Swingarm shock cross-bridge & clevis ears
  swingG.add(createTubeBetween([-0.32, 0.34, -0.138], [-0.32, 0.34, 0.138], 0.016, m.matteBlack, 10));
  const shockLowerClevis = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.042, 0.065), darkAlumMat);
  shockLowerClevis.position.set(-0.32, 0.355, 0);
  swingG.add(shockLowerClevis);

  ctx.registerPart(
    'm09_swingarm',
    'Tapered Billet Donut Swingarm',
    'Chassis',
    'CNC-milled tapered aluminum twin-arm swingarm routing clear of the 200mm rear tire and clamping onto the stationary donut stator ring.',
    swingG,
    [-0.24, -0.08, 0],
    {
      m09_stator: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m09_shocks: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06 },
      m09_fenders: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // ===========================================================================
  // 5. REAR MONOSHOCK WITH ANODIZED GOLD PIGGYBACK RESERVOIR (recessed cleanly)
  // ===========================================================================
  const shockG = new THREE.Group();
  shockG.add(createCoilShock([-0.39, 0.56, 0], [-0.32, 0.355, 0], anodizedGold, m, true));

  ctx.registerPart(
    'm09_shocks',
    'Adjustable Piggyback Monoshock',
    'Suspension',
    'Adjustable rear coil-over monoshock with anodized gold piggyback gas reservoir tucked into the rear swingarm linkage.',
    shockG,
    [-0.14, 0.18, 0.28]
  );

  // ===========================================================================
  // 6. HUBLESS DONUT LAYER 1: STATIONARY STATOR CORE + 36 COILS + FINS
  // ===========================================================================
  const statorG = new THREE.Group();
  statorG.position.set(rearCenter[0], rearCenter[1], rearCenter[2]);

  const innerRingShape = new THREE.Shape();
  innerRingShape.absarc(0, 0, 0.186, 0, Math.PI * 2, false);
  const innerHole = new THREE.Path();
  innerHole.absarc(0, 0, 0.156, 0, Math.PI * 2, true);
  innerRingShape.holes.push(innerHole);

  const innerRingGeo = new THREE.ExtrudeGeometry(innerRingShape, {
    depth: 0.125,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 48,
  });
  innerRingGeo.translate(0, 0, -0.0625);
  const innerRingMesh = new THREE.Mesh(innerRingGeo, darkAlumMat);
  innerRingMesh.castShadow = true;
  statorG.add(innerRingMesh);

  // 48 radial passive air-cooling fins facing the open hubless bore
  const finCount = 48;
  const finGeo = new THREE.BoxGeometry(0.018, 0.0045, 0.118);
  for (let i = 0; i < finCount; i++) {
    const angle = (i / finCount) * Math.PI * 2;
    const fin = new THREE.Mesh(finGeo, machinedAlumMat);
    fin.position.set(Math.cos(angle) * 0.151, Math.sin(angle) * 0.151, 0);
    fin.rotation.z = angle;
    statorG.add(fin);
  }

  // 36 Laminated Silicon-Steel Stator Teeth + Copper Windings
  const slotCount = 36;
  const toothGeo = new THREE.BoxGeometry(0.032, 0.012, 0.092);
  const coilGeo = new THREE.BoxGeometry(0.022, 0.02, 0.104);
  const shoeGeo = new THREE.BoxGeometry(0.006, 0.024, 0.092);

  for (let i = 0; i < slotCount; i++) {
    const angle = (i / slotCount) * Math.PI * 2;
    const toothGroup = new THREE.Group();
    toothGroup.rotation.z = angle;

    const tooth = new THREE.Mesh(toothGeo, m.steel);
    tooth.position.x = 0.201;
    toothGroup.add(tooth);

    const coil = new THREE.Mesh(coilGeo, copperMat);
    coil.position.x = 0.2;
    toothGroup.add(coil);

    const shoe = new THREE.Mesh(shoeGeo, m.steel);
    shoe.position.x = 0.217;
    toothGroup.add(shoe);

    statorG.add(toothGroup);
  }

  // Forward Stator Terminal Block (outer X = 0.218m <= 0.224m, corner R = 0.2202m clearing 0.2245m magnet airgap & z <= 0.053m clearing bearing)
  const terminalBlock = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.062, 0.106), darkAlumMat);
  terminalBlock.position.set(0.184, 0, 0);
  statorG.add(terminalBlock);

  const silverPlate = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.052, 0.096), machinedAlumMat);
  silverPlate.position.set(0.146, 0, 0);
  statorG.add(silverPlate);

  registerLabelAnchor(ctx, {
    id: 'm09_stator_fins',
    partId: 'm09_stator',
    label: 'Stationary Stator & 48 Cooling Fins',
    detail: 'Inner bore cooling fins and aluminum stator housing.',
    category: 'Powertrain',
    targetObject: statorG,
    localOffset: [0, 0.16, 0.05],
    leaderDir: [0, 0.9, 0.4],
  });
  registerLabelAnchor(ctx, {
    id: 'm09_stator_coils',
    partId: 'm09_stator',
    label: '36 Copper Stator Windings',
    detail: 'Silicon-steel electromagnetic poles driving 1,000 Nm direct rim torque.',
    category: 'Powertrain',
    targetObject: statorG,
    localOffset: [-0.21, 0, 0.04],
    leaderDir: [-0.9, 0.2, 0.4],
  });

  ctx.registerPart(
    'm09_stator',
    'Donut Stator, 36 Coils & Cooling Fins',
    'Powertrain',
    'Stationary structural stator ring bolted rigidly to the swingarm, housing 36 laminated silicon-steel poles with copper windings and 48 passive cooling fins.',
    statorG,
    [-0.14, 0, 0],
    {
      m09_cables: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06 },
      m09_bearing: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m09_caliper: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [0, 0, -1] },
    }
  );

  // ===========================================================================
  // 7. HUBLESS DONUT LAYER 2: 3-PHASE HIGH-VOLTAGE ORANGE POWER CABLES
  // ===========================================================================
  const cablesG = new THREE.Group();
  cablesG.position.set(rearCenter[0], rearCenter[1], rearCenter[2]);

  const cablePulseMeshes: Array<{
    mesh: THREE.Mesh;
    curve: THREE.CatmullRomCurve3;
    offset: number;
  }> = [];

  const yOffsets = [0.022, 0.0, -0.022];
  yOffsets.forEach((yo, idx) => {
    const pts: Vec3Tuple[] = [
      [0.162, yo, 0.048],
      [0.162, yo, 0.126],
      [0.34, yo + 0.042, 0.132],
      [0.49, yo + 0.065, 0.105],
      [0.6, yo + 0.14, 0.075],
    ];
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    cablesG.add(
      createCableHarness(
        pts,
        0.0115,
        orangeCableMat,
        idx === 1
          ? [
              [0.34, yo + 0.042, 0.132],
              [0.49, yo + 0.065, 0.105],
            ]
          : undefined,
        machinedAlumMat
      )
    );

    const pulseGeo = new THREE.SphereGeometry(0.014, 8, 8);
    const pulseMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const pulse = new THREE.Mesh(pulseGeo, pulseMat);
    pulse.userData.isNonSolidHelper = true;
    pulse.visible = false;
    pulse.position.copy(curve.getPointAt(0.5));
    cablesG.add(pulse);
    cablePulseMeshes.push({ mesh: pulse, curve, offset: idx / 3 });
  });

  ctx.registerPart(
    'm09_cables',
    '3-Phase High-Voltage Cables',
    'Powertrain',
    'Three shielded heavy-gauge orange AC phase leads routing power directly from the chassis inverter into the stationary stator terminal block.',
    cablesG,
    [-0.04, 0, 0.16]
  );

  // ===========================================================================
  // 8. HUBLESS DONUT LAYER 3: CROSSED-ROLLER SLEWING BEARING
  // ===========================================================================
  const bearingG = new THREE.Group();
  bearingG.position.set(rearCenter[0], rearCenter[1], rearCenter[2] + 0.068);

  const bInnerShape = new THREE.Shape();
  bInnerShape.absarc(0, 0, 0.204, 0, Math.PI * 2, false);
  const bInnerHole = new THREE.Path();
  bInnerHole.absarc(0, 0, 0.186, 0, Math.PI * 2, true);
  bInnerShape.holes.push(bInnerHole);
  const bInnerGeo = new THREE.ExtrudeGeometry(bInnerShape, {
    depth: 0.026,
    bevelEnabled: false,
    curveSegments: 48,
  });
  bInnerGeo.translate(0, 0, -0.013);
  bearingG.add(new THREE.Mesh(bInnerGeo, m.steel));

  const bOuterShape = new THREE.Shape();
  bOuterShape.absarc(0, 0, 0.232, 0, Math.PI * 2, false);
  const bOuterHole = new THREE.Path();
  bOuterHole.absarc(0, 0, 0.216, 0, Math.PI * 2, true);
  bOuterShape.holes.push(bOuterHole);
  const bOuterGeo = new THREE.ExtrudeGeometry(bOuterShape, {
    depth: 0.026,
    bevelEnabled: false,
    curveSegments: 48,
  });
  bOuterGeo.translate(0, 0, -0.013);
  bearingG.add(new THREE.Mesh(bOuterGeo, machinedAlumMat));

  const rollersSpinGroup = new THREE.Group();
  const rollerCount = 44;
  const rollerGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.014, 8);
  for (let i = 0; i < rollerCount; i++) {
    const angle = (i / rollerCount) * Math.PI * 2;
    const roller = new THREE.Mesh(rollerGeo, i % 2 === 0 ? machinedAlumMat : bearingGoldMat);
    roller.position.set(Math.cos(angle) * 0.21, Math.sin(angle) * 0.21, 0);
    roller.rotation.z = angle;
    roller.rotation.x = i % 2 === 0 ? Math.PI / 4 : -Math.PI / 4;
    rollersSpinGroup.add(roller);
  }
  bearingG.add(rollersSpinGroup);
  ctx.addRearWheelSpin?.(rollersSpinGroup, 0.5);

  registerLabelAnchor(ctx, {
    id: 'm09_bearing_rollers',
    partId: 'm09_bearing',
    label: '44 Crossed Bearing Rollers',
    detail: 'RU-series thin-section slewing bearing supporting radial & axial thrust.',
    category: 'Drivetrain',
    targetObject: bearingG,
    localOffset: [0, 0.215, 0.014],
    leaderDir: [0.1, 0.8, 0.6],
  });

  ctx.registerPart(
    'm09_bearing',
    'Crossed-Roller Slewing Bearing',
    'Drivetrain',
    'Precision RU-series thin-section crossed-roller bearing carrying vertical bike weight, cornering thrust, and braking torque simultaneously.',
    bearingG,
    [-0.14, 0, 0.26],
    {
      m09_rotor: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // ===========================================================================
  // 9. HUBLESS DONUT LAYER 4: ROTATING ROTOR CARRIER + 48 MAGNETS
  // ===========================================================================
  const rotorG = new THREE.Group();
  rotorG.position.set(rearCenter[0], rearCenter[1], rearCenter[2]);

  const rotorSpinGroup = new THREE.Group();
  rotorG.add(rotorSpinGroup);

  const rotorShape = new THREE.Shape();
  rotorShape.absarc(0, 0, 0.2455, 0, Math.PI * 2, false);
  const rotorHole = new THREE.Path();
  rotorHole.absarc(0, 0, 0.236, 0, Math.PI * 2, true);
  rotorShape.holes.push(rotorHole);
  const rotorGeo = new THREE.ExtrudeGeometry(rotorShape, {
    depth: 0.115,
    bevelEnabled: false,
    curveSegments: 48,
  });
  rotorGeo.translate(0, 0, -0.0575);
  rotorSpinGroup.add(new THREE.Mesh(rotorGeo, m.steel));

  const flangeShape = new THREE.Shape();
  flangeShape.absarc(0, 0, 0.2455, 0, Math.PI * 2, false);
  const flangeHole = new THREE.Path();
  flangeHole.absarc(0, 0, 0.22, 0, Math.PI * 2, true);
  flangeShape.holes.push(flangeHole);
  const flangeGeo = new THREE.ExtrudeGeometry(flangeShape, {
    depth: 0.01,
    bevelEnabled: false,
    curveSegments: 48,
  });
  flangeGeo.translate(0, 0, 0.054);
  rotorSpinGroup.add(new THREE.Mesh(flangeGeo, machinedAlumMat));

  // 48 Alternating N/S Permanent Neodymium Arc Magnets
  const poleCount = 48;
  const magGeo = new THREE.BoxGeometry(0.012, 0.022, 0.098);
  for (let i = 0; i < poleCount; i++) {
    const angle = (i / poleCount) * Math.PI * 2;
    const mag = new THREE.Mesh(magGeo, i % 2 === 0 ? magnetRedMat : magnetBlueMat);
    mag.position.set(Math.cos(angle) * 0.2305, Math.sin(angle) * 0.2305, 0);
    mag.rotation.z = angle;
    rotorSpinGroup.add(mag);
  }

  // 12 Lateral Rim Mounting Bolts (r = 0.239m cleanly outside 0.232m bearing outer race and inside 0.2455m flange)
  const boltCount = 12;
  const boltGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.012, 6);
  boltGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < boltCount; i++) {
    const angle = (i / boltCount) * Math.PI * 2;
    const bolt = new THREE.Mesh(boltGeo, machinedAlumMat);
    bolt.position.set(Math.cos(angle) * 0.239, Math.sin(angle) * 0.239, 0.065);
    rotorSpinGroup.add(bolt);
  }

  ctx.addRearWheelSpin?.(rotorSpinGroup, 1.0);

  registerLabelAnchor(ctx, {
    id: 'm09_rotor_magnets',
    partId: 'm09_rotor',
    label: '48 Neodymium Arc Magnets',
    detail: 'Alternating N/S permanent magnet ring inside the rotating rotor carrier.',
    category: 'Powertrain',
    targetObject: rotorG,
    localOffset: [0, 0.235, 0.055],
    leaderDir: [0.2, 0.7, 0.7],
  });

  ctx.registerPart(
    'm09_rotor',
    'Rotor Carrier & 48 Magnets',
    'Powertrain',
    'High-permeability back-iron rotor ring lined with 48 alternating N/S neodymium arc magnets at rim radius for 1,000 Nm direct-drive torque.',
    rotorG,
    [-0.14, 0, 0.56],
    {
      m09_rear_wheel: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // ===========================================================================
  // 10. HUBLESS DONUT LAYER 5: DETACHABLE OUTER RIM + FAT TIRE (rear_wheel)
  // ===========================================================================
  const rimTireG = new THREE.Group();
  rimTireG.position.set(rearCenter[0], rearCenter[1], rearCenter[2]);

  const rimTireSpinGroup = new THREE.Group();
  rimTireG.add(rimTireSpinGroup);

  // ExtrudeGeometry expands walls by bevelSize (0.002), yielding exact bore R = 0.2465m (1mm slip fit over 0.2455m rotor) & outer R = 0.264m
  const rimShape = new THREE.Shape();
  rimShape.absarc(0, 0, 0.262, 0, Math.PI * 2, false);
  const rimHole = new THREE.Path();
  rimHole.absarc(0, 0, 0.2485, 0, Math.PI * 2, true);
  rimShape.holes.push(rimHole);
  const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
    depth: 0.185,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 48,
  });
  rimGeo.translate(0, 0, -0.0925);
  const hublessClip = ctx.cutawayPlanes ?? (ctx.cutawayPlane ? [ctx.cutawayPlane] : []);
  const hublessQuarter = Boolean(ctx.cutawayPlanes && ctx.cutawayPlanes.length >= 2);
  const rimCutMat = hublessClip.length > 0 ? hublessRimMat.clone() : hublessRimMat;
  if (hublessClip.length > 0) {
    rimCutMat.clippingPlanes = hublessClip;
    rimCutMat.clipIntersection = hublessQuarter;
    rimCutMat.clipShadows = true;
    rimCutMat.side = THREE.DoubleSide;
  }
  const rimMesh = new THREE.Mesh(rimGeo, rimCutMat);
  rimMesh.castShadow = true;
  rimTireSpinGroup.add(rimMesh);

  const tirePoints = [
    new THREE.Vector2(0.258, -0.095),
    new THREE.Vector2(0.285, -0.118),
    new THREE.Vector2(0.318, -0.112),
    new THREE.Vector2(0.336, -0.065),
    new THREE.Vector2(0.34, 0.0),
    new THREE.Vector2(0.336, 0.065),
    new THREE.Vector2(0.318, 0.112),
    new THREE.Vector2(0.285, 0.118),
    new THREE.Vector2(0.258, 0.095),
  ];
  const tireGeo = new THREE.LatheGeometry(tirePoints, 48);
  tireGeo.rotateX(Math.PI / 2);
  const tireCutMat = hublessClip.length > 0 ? m.tireRubber.clone() : m.tireRubber;
  if (hublessClip.length > 0) {
    tireCutMat.clippingPlanes = hublessClip;
    tireCutMat.clipIntersection = hublessQuarter;
    tireCutMat.clipShadows = true;
    tireCutMat.side = THREE.DoubleSide;
  }
  const tireMesh = new THREE.Mesh(tireGeo, tireCutMat);
  tireMesh.castShadow = true;
  tireMesh.receiveShadow = true;
  rimTireSpinGroup.add(tireMesh);

  if (ctx.structuralHubMode !== false) {
    attachHublessStructuralRimBattery(rimTireSpinGroup, ctx, {
      rimInnerR: 0.2465,
      rimOuterR: 0.262,
      halfWidth: 0.092,
      partId: 'm09_rear_wheel',
    });
  }

  registerLabelAnchor(ctx, {
    id: 'm09_rw_tire',
    partId: 'm09_rear_wheel',
    label: '200mm Hubless Sport Tire',
    detail: 'Low-profile 200mm rear tire with chevron center tread.',
    category: 'Wheels',
    targetObject: rimTireSpinGroup,
    localOffset: [0, 0.335, 0],
    leaderDir: [-0.2, 0.9, 0.4],
  });
  registerLabelAnchor(ctx, {
    id: 'm09_rw_rim',
    partId: 'm09_rear_wheel',
    label: 'Detachable Hubless Rim',
    detail: 'CNC quick-detach outer rim bolting laterally to the rotor ring.',
    category: 'Wheels',
    targetObject: rimTireSpinGroup,
    localOffset: [-0.255, 0, 0.088],
    leaderDir: [-0.8, 0.1, 0.6],
  });

  // Flush center-patch chevron tread ribs seated cleanly within curved tire crown (zero spikes)
  const treadCount = 28;
  const treadGeo = new THREE.BoxGeometry(0.011, 0.0035, 0.072);
  for (let i = 0; i < treadCount; i++) {
    const angle = (i / treadCount) * Math.PI * 2;
    const tread = new THREE.Mesh(treadGeo, m.matteBlack);
    tread.position.set(Math.cos(angle) * 0.3385, Math.sin(angle) * 0.3385, 0);
    tread.rotation.z = angle + Math.PI / 2;
    tread.rotation.y = i % 2 === 0 ? 0.22 : -0.22;
    rimTireSpinGroup.add(tread);
  }

  ctx.setRearWheelSpin(rimTireSpinGroup);

  ctx.registerPart(
    'm09_rear_wheel',
    'Hubless Rim & 200mm Donut Tire',
    'Wheels',
    'CNC detachable outer rim bolted laterally onto the rotor ring with a low-profile 200mm sport motorcycle tire for quick tire changes.',
    rimTireG,
    [-0.14, 0, 0.94],
    {
      m09_brake_disc: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [0, 0, -1] },
    }
  );

  // ===========================================================================
  // 11. HUBLESS DONUT LAYER 6: PERIMETER WAVY BRAKE DISC
  // ===========================================================================
  const brakeDiscG = new THREE.Group();
  brakeDiscG.position.set(rearCenter[0], rearCenter[1], rearCenter[2] - 0.082);

  const brakeDiscSpinGroup = new THREE.Group();
  brakeDiscG.add(brakeDiscSpinGroup);

  const waveShape = new THREE.Shape();
  const waveSegs = 120;
  const lobes = 24;
  for (let i = 0; i <= waveSegs; i++) {
    const a = (i / waveSegs) * Math.PI * 2;
    const rOuter = 0.238 + Math.sin(a * lobes) * 0.005;
    const x = Math.cos(a) * rOuter;
    const y = Math.sin(a) * rOuter;
    if (i === 0) waveShape.moveTo(x, y);
    else waveShape.lineTo(x, y);
  }
  const waveInner = new THREE.Path();
  for (let i = waveSegs; i >= 0; i--) {
    const a = (i / waveSegs) * Math.PI * 2;
    const rInner = 0.204 + Math.cos(a * lobes) * 0.004;
    const x = Math.cos(a) * rInner;
    const y = Math.sin(a) * rInner;
    if (i === waveSegs) waveInner.moveTo(x, y);
    else waveInner.lineTo(x, y);
  }
  waveShape.holes.push(waveInner);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const hole = new THREE.Path();
    hole.absarc(Math.cos(a) * 0.220, Math.sin(a) * 0.220, 0.0055, 0, Math.PI * 2, true);
    waveShape.holes.push(hole);
  }

  const discGeo = new THREE.ExtrudeGeometry(waveShape, { depth: 0.006, bevelEnabled: false });
  discGeo.translate(0, 0, -0.003);
  brakeDiscSpinGroup.add(new THREE.Mesh(discGeo, m.steel));

  // 12 floating carrier bobbins seated on wave lobe peaks (r = 0.2405 ± 0.004 => 0.2445m, clearing 0.2465m 48-gon rim bore & -0.0866m LED ring)
  const bobbinGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.008, 8);
  bobbinGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 48;
    const bobbin = new THREE.Mesh(bobbinGeo, machinedAlumMat);
    bobbin.position.set(Math.cos(a) * 0.2405, Math.sin(a) * 0.2405, 0);
    brakeDiscSpinGroup.add(bobbin);
  }

  ctx.addRearWheelSpin?.(brakeDiscSpinGroup, 1.0);

  ctx.registerPart(
    'm09_brake_disc',
    'Perimeter Wavy Brake Disc',
    'Drivetrain',
    '24-lobe ventilated perimeter brake ring mounted on floating bobbins along the inner rim lip for maximum mechanical braking leverage.',
    brakeDiscG,
    [-0.14, 0, -0.34]
  );

  // ===========================================================================
  // 12. HUBLESS DONUT LAYER 7: STATIONARY INNER HYDRAULIC CALIPER
  // ===========================================================================
  const caliperG = new THREE.Group();
  caliperG.position.set(rearCenter[0], rearCenter[1], rearCenter[2]);

  // Slotted 4-piston radial body at r = 0.218m ([-0.200, 0.086, -0.082]) straddling the 6mm wave disc (7mm slot, zero rim overlap)
  const rearCalPivot = new THREE.Group();
  rearCalPivot.position.set(-0.200, 0.086, -0.082);
  rearCalPivot.rotation.z = Math.atan2(0.086, -0.200);
  caliperG.add(rearCalPivot);

  const rearCheekGeo = new THREE.BoxGeometry(0.047, 0.070, 0.015);
  const rearPistonGeo = new THREE.CylinderGeometry(0.010, 0.010, 0.004, 10);
  rearPistonGeo.rotateX(Math.PI / 2);
  const rearAccentGeo = new THREE.BoxGeometry(0.015, 0.044, 0.004);
  [-1, 1].forEach((sz) => {
    const cheek = new THREE.Mesh(rearCheekGeo, m.matteBlack);
    cheek.position.set(-0.0095, 0, sz * 0.011);
    cheek.castShadow = true;
    rearCalPivot.add(cheek);

    const accent = new THREE.Mesh(rearAccentGeo, m.orangeAccent);
    accent.position.set(-0.004, 0, sz * 0.0195);
    rearCalPivot.add(accent);

    [-0.017, 0.017].forEach((py) => {
      const piston = new THREE.Mesh(rearPistonGeo, machinedAlumMat);
      piston.position.set(-0.004, py, sz * 0.0195);
      rearCalPivot.add(piston);
    });
  });

  // Inner caliper structural bridge joining opposed halves cleanly inside inner wave radius (< 0.199m)
  const rearBridge = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.064, 0.037), m.matteBlack);
  rearBridge.position.set(-0.0275, 0, 0);
  rearBridge.castShadow = true;
  rearCalPivot.add(rearBridge);

  caliperG.add(
    createTubeBetween([-0.156, 0.067, -0.058], [-0.172, 0.074, -0.080], 0.010, darkAlumMat, 10)
  );

  ctx.registerPart(
    'm09_caliper',
    'Inner Hydraulic Brake Caliper',
    'Drivetrain',
    'Stationary radial-mount 4-piston hydraulic caliper anchored to the inner stator ring inside the open hubless cavity.',
    caliperG,
    [-0.14, 0, -0.18]
  );

  // ===========================================================================
  // 13. INVERTED GOLD FRONT FORKS & RADIAL BRAKE CALIPERS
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
      anodizedGold
    );
    upperTube.position.set(0, -0.14, zPos);
    upperTube.castShadow = true;
    forkPivot.add(upperTube);

    // Anodized dust wiper seal collar between gold upper and chrome slider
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

    forkG.add(createTubeBetween([0.758, 0.31, zPos], [frontAxle[0], frontAxle[1], zPos], 0.018, darkAlumMat, 10));

    // Slotted 4-piston radial-mount front caliper straddling the 290mm rotor at z = ±0.064, r = 0.132m (6mm rotor slot, slim inboard pad cheek |z| >= 0.0565m)
    const side = zPos > 0 ? 1 : -1;
    const fCalG = new THREE.Group();
    fCalG.position.set(frontAxle[0] - 0.093, frontAxle[1] + 0.093, side * 0.064);
    fCalG.rotation.z = Math.PI * 0.75;
    forkG.add(fCalG);

    // Outboard piston cheek (z_local = +side * [0.003..0.017]) & slim inboard pad cheek (z_local = -side * [0.003..0.0075] => |z| >= 0.0565m)
    const outCheek = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.062, 0.014), m.matteBlack);
    outCheek.position.set(0.001, 0, side * 0.010);
    outCheek.castShadow = true;
    fCalG.add(outCheek);

    const inCheek = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.062, 0.0045), m.matteBlack);
    inCheek.position.set(0.001, 0, -side * 0.00525);
    inCheek.castShadow = true;
    fCalG.add(inCheek);

    // Outer radial bridge straddling above the 0.145m rotor outer edge (r = 0.1470..0.1535m, |z| = 0.0565..0.081m)
    const calBridge = new THREE.Mesh(new THREE.BoxGeometry(0.0065, 0.062, 0.0245), m.matteBlack);
    calBridge.position.set(0.01875, 0, side * 0.00475);
    calBridge.castShadow = true;
    fCalG.add(calBridge);

    // 4-piston radial caliper machined piston caps (twin outboard bores + slim flush inboard pad pin bosses at |z| >= 0.0565m)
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

    // Twin radial-mount standoffs staying strictly outboard of the rotor plane (|z| >= 0.068)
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
  registerLabelAnchor(ctx, {
    id: 'm09_fork_calipers',
    partId: 'm09_fork',
    label: 'Dual Radial Brake Calipers',
    detail: 'Twin front radial-mount 4-piston hydraulic calipers.',
    category: 'Suspension',
    targetObject: forkSteer,
    localOffset: [frontAxle[0] - 0.093, frontAxle[1] + 0.093, 0.064],
    leaderDir: [0.3, 0.4, 0.9],
  });
  ctx.registerPart(
    'm09_fork',
    'Inverted Gold USD Front Forks',
    'Suspension',
    'Gold-anodized anodized inverted front forks with dust wipers, chrome sliders, forged triple clamps, and dual radial brake calipers.',
    forkG,
    [0.36, 0.16, 0],
    {
      m09_front_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m09_bars: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m09_lights: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
    }
  );

  // ===========================================================================
  // 14. FRONT WHEEL ASSEMBLY (SPLIT Y-SPOKES + DUAL DRILLED 3D BRAKE DISCS + STAGE-2 AXIAL EXPLODE)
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

  // Split-5 twin cast Y-spokes for sportbike realism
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

  // Stage-2 axial separation + golden dashed axle centerline on front sport wheel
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

  registerLabelAnchor(ctx, {
    id: 'm09_fw_tire',
    partId: 'm09_front_wheel',
    label: '120/70 Sport Tire',
    detail: 'High-grip 17-inch street sport tire.',
    category: 'Wheels',
    targetObject: fwTireG,
    localOffset: [0, 0.3, 0],
    leaderDir: [0.3, 0.9, -0.3],
  });
  registerLabelAnchor(ctx, {
    id: 'm09_fw_rim',
    partId: 'm09_front_wheel',
    label: 'Split-5 Y-Spoke Alloy Rim',
    detail: 'Lightweight cast 10-leg Y-spoke sport wheel.',
    category: 'Wheels',
    targetObject: fwRimG,
    localOffset: [0.16, 0.09, 0],
    leaderDir: [0.8, 0.4, -0.3],
  });
  registerLabelAnchor(ctx, {
    id: 'm09_fw_discs',
    partId: 'm09_front_wheel',
    label: 'Dual 290mm Floating Rotors',
    detail: 'Twin drilled stainless front brake discs.',
    category: 'Wheels',
    targetObject: fwDiscRightG,
    localOffset: [0.13, -0.05, 0.064],
    leaderDir: [0.7, -0.3, 0.7],
  });
  registerLabelAnchor(ctx, {
    id: 'm09_fw_hub',
    partId: 'm09_front_wheel',
    label: 'Front Axle & Hub',
    detail: 'Hollow steel front axle and sealed bearing carrier.',
    category: 'Wheels',
    targetObject: fwHubG,
    localOffset: [0, 0, 0.07],
    leaderDir: [0.2, 0.2, 1],
  });

  ctx.addFrontWheelSpin
    ? ctx.addFrontWheelSpin(fwSpin, 0.34 / 0.31)
    : ctx.setFrontWheelSpin(fwSpin);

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
    'Split-5 cast alloy sport front wheel with 120/70 tire and dual ventilated 320mm floating steel brake rotors.',
    fwG,
    [0.56, 0.0, 0]
  );

  // ===========================================================================
  // 15. STREETFIGHTER HANDLEBARS, RISERS, LEVERS, DASH & STEALTH MIRRORS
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

  // Tapered low-profile mirror housing shape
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

    // CNC brake/regen lever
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

  const barSteer = wrapPartSteerPivot(
    ctx,
    barG,
    [0, 0, 0],
    [0.55, 0.78, 0],
    [-Math.sin(forkRake), Math.cos(forkRake), 0]
  );
  registerLabelAnchor(ctx, {
    id: 'm09_bars_dash',
    partId: 'm09_bars',
    label: 'Streetfighter Bars & TFT Dash',
    detail: 'Wide pullback bar on billet risers with digital TFT telemetry screen.',
    category: 'Cockpit',
    targetObject: barSteer,
    localOffset: [0.43, 0.96, 0],
    leaderDir: [0.3, 1, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm09_bars_mirrors',
    partId: 'm09_bars',
    label: 'Low-Profile Stealth Mirrors',
    detail: 'Tapered bar-mounted mirrors and CNC regen brake levers.',
    category: 'Cockpit',
    targetObject: barSteer,
    localOffset: [0.39, 1.05, 0.29],
    leaderDir: [0.1, 0.8, 0.6],
  });
  ctx.registerPart(
    'm09_bars',
    'Streetfighter Bars, Dash & Utility Mirrors',
    'Cockpit',
    'Wide streetfighter bars on twin billet risers with digital TFT dash, CNC brake levers, grips, and tapered low-profile mirrors.',
    barG,
    [0.16, 0.4, 0]
  );

  // ===========================================================================
  // 16. FACETED LED HEADLIGHT COWL & FLUSH RING TAILLIGHT (split front/rear!)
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

  // Faceted streetfighter headlight mask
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

  // Refined streetfighter LED diffuser blade, twin projector optics & smoked polycarbonate visor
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

  // Recessed black bezel + full 360° Red Circular Ring Taillight mounted cleanly at tail tip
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

  registerLabelAnchor(ctx, {
    id: 'm09_lights_part',
    partId: 'm09_lights',
    tier: 'part',
    label: 'Faceted LED Headlight & Ring Taillight',
    category: 'Lighting',
    targetObject: hlSteerG,
    localOffset: [0.68, 0.77, 0],
    leaderDir: [0.9, 0.4, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm09_lights_hl',
    partId: 'm09_lights',
    label: 'Faceted Carbon LED Mask',
    detail: 'Twin projector optics behind a smoked polycarbonate visor.',
    category: 'Lighting',
    targetObject: hlSteerG,
    localOffset: [0.68, 0.77, 0],
    leaderDir: [0.9, 0.4, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm09_lights_tl',
    partId: 'm09_lights',
    label: '360° Ring LED Taillight',
    detail: 'Flush circular rear brake ring inset in the cantilevered tail.',
    category: 'Lighting',
    targetObject: tlExpG,
    localOffset: [-0.79, 0.865, 0],
    leaderDir: [-0.9, 0.5, 0],
  });

  ctx.registerPart(
    'm09_lights',
    'Faceted LED Headlight & Ring Taillight',
    'Lighting',
    'Sculpted streetfighter LED projector mask with daytime running bar and flush 360° circular ring taillight on a recessed tail bezel.',
    lightG,
    [0, 0, 0]
  );

  // ===========================================================================
  // 17. RADIAL TIRE-HUGGER MUDGUARD, LICENSE PLATE & GROUNDED SIDE KICKSTAND (split!)
  // ===========================================================================
  const accG = new THREE.Group();
  const huggerExpG = new THREE.Group();
  accG.add(huggerExpG);
  registerSubgroupExplode(ctx, huggerExpG, [-0.36, 0.2, 0], 'macro');

  // Rear radial tire hugger hugging top-rear quadrant cleanly (24mm radial gap over 348mm tire, 215mm wide)
  huggerExpG.add(
    createFenderArc(
      rearCenter[0],
      rearCenter[1],
      0.372,
      0.215,
      Math.PI * 0.65,
      Math.PI * 1.05,
      glossBodyMat,
      0.01
    )
  );

  // Twin billet hugger arms routing outboard (z = ±0.144 -> ±0.148) clear of ±0.118m sidewalls, turning inward only behind x = -1.125
  [-1, 1].forEach((side) => {
    huggerExpG.add(
      createCurvedTube(
        [
          [-0.56, 0.34, side * 0.144],
          [-0.84, 0.34, side * 0.148],
          [-1.08, 0.36, side * 0.148],
          [-1.125, 0.40, side * 0.130],
          [-1.145, 0.46, 0.0],
        ],
        0.01,
        darkAlumMat,
        24,
        8
      )
    );
    // Side mounting stays bonding twin arms cleanly to rear hugger shell
    huggerExpG.add(
      createTubeBetween(
        [-1.125, 0.40, side * 0.130],
        [-1.110, 0.392, side * 0.102],
        0.008,
        darkAlumMat,
        8
      )
    );
  });

  // Central license-plate standoff bridge anchoring plate carrier to rear hugger shell
  huggerExpG.add(createTubeBetween([-1.102, 0.458, 0], [-1.145, 0.465, 0], 0.010, darkAlumMat, 8));

  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.14, 0.17), glossBodyMat);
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

  // Grounded left-side kickstand anchored to left lower monocoque rail with foot pad at y=0.005
  const standExpG = new THREE.Group();
  accG.add(standExpG);
  registerSubgroupExplode(ctx, standExpG, [-0.08, -0.06, -0.24], 'macro');
  standExpG.add(createTubeBetween([-0.22, 0.23, -0.135], [-0.34, 0.012, -0.22], 0.012, m.matteBlack, 10));
  const standFoot = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.01, 0.036), m.matteBlack);
  standFoot.position.set(-0.34, 0.005, -0.22);
  standExpG.add(standFoot);

  registerLabelAnchor(ctx, {
    id: 'm09_fenders_part',
    partId: 'm09_fenders',
    tier: 'part',
    label: 'Tire Hugger, Plate Mount & Kickstand',
    category: 'Accessories',
    targetObject: huggerExpG,
    localOffset: [-1.148, 0.48, 0],
    leaderDir: [-1, 0.3, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm09_fenders_hugger',
    partId: 'm09_fenders',
    label: 'Radial Tire Hugger & Plate',
    detail: 'Swingarm-mounted mudguard and twin-arm rear plate carrier.',
    category: 'Accessories',
    targetObject: huggerExpG,
    localOffset: [-1.148, 0.48, 0],
    leaderDir: [-1, 0.3, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm09_fenders_stand',
    partId: 'm09_fenders',
    label: 'Forged Side Kickstand',
    detail: 'Left-side parking stand bolted to the monocoque belly rail.',
    category: 'Accessories',
    targetObject: standExpG,
    localOffset: [-0.3, 0.1, -0.19],
    leaderDir: [-0.2, -0.8, -0.6],
  });

  ctx.registerPart(
    'm09_fenders',
    'Tire Hugger, Plate Mount & Kickstand',
    'Accessories',
    'Swingarm-mounted tire-hugging rear mudguard, twin-arm license plate bracket with reflector, and grounded forged steel kickstand.',
    accG,
    [0, 0, 0]
  );

  // ===========================================================================
  // LIVE MOTOR ANIMATIONS (3-Phase Cable Current Pulses + Copper Winding Glow)
  // ===========================================================================
  ctx.addAnimatedCallback?.((_dt, elapsedSec, speedMph, maxSpeed) => {
    const ratio = maxSpeed > 0 ? Math.min(1, speedMph / maxSpeed) : 0;
    const active = speedMph > 0.1;
    const pulseSpeed = 0.4 + ratio * 2.2;
    cablePulseMeshes.forEach((p) => {
      p.mesh.visible = active;
      if (active) {
        const t = 1 - ((elapsedSec * pulseSpeed + p.offset) % 1);
        p.mesh.position.copy(p.curve.getPointAt(t));
      }
    });
    copperMat.emissiveIntensity = active ? 0.12 + ratio * 0.45 : 0;
  });
}
