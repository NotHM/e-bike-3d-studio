import * as THREE from 'three';
import {
  attachHeadlightBeam,
  createCableHarness,
  createChamferedEnclosure,
  createCoilShock,
  createCurvedTube,
  createFatWheel,
  createFenderArc,
  createHardwareFasteners,
  createHydraulicCaliper,
  createLoftedHull,
  createTubeBetween,
  registerCompartmentSubgroup,
  registerLabelAnchor,
  registerSubgroupExplode,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';
import {
  buildHublessDonutWheelAssembly,
  buildHublessFloorBatteryMesh,
  buildHublessSwingarmAndShock,
  createHublessMaterials,
} from '../modules/hublessModules';

/**
 * High-poly aerodynamic closed fuselage cross-section in the YZ plane
 * spanning exact belly `yBot` to upper deck `yTop` with half-width `halfZ`.
 */
function fuselageSectionYZ(
  yBot: number,
  yTop: number,
  halfZ: number,
  segs = 48
): Array<[number, number]> {
  const cy = (yBot + yTop) * 0.5;
  const ry = Math.max(0.015, (yTop - yBot) * 0.5);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const yPow = ca < 0 ? 0.66 : 0.86;
    const zPow = ca < 0 ? 0.74 : 0.82;
    const y = cy + Math.sign(ca) * Math.pow(Math.abs(ca), yPow) * ry;
    const z = Math.sign(sa) * Math.pow(Math.abs(sa), zPow) * halfZ;
    pts.push([y, z]);
  }
  return pts;
}

/**
 * High-poly open-top U-tub cross-section in YZ for seamless cockpit waist continuity.
 */
function cockpitTubSectionYZ(
  yBot: number,
  ySill: number,
  halfZ: number,
  wall = 0.026,
  arcSteps = 24
): Array<[number, number]> {
  const ry = Math.max(0.05, ySill - yBot);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= arcSteps; i++) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * halfZ;
    const y = ySill - Math.pow(Math.sin(theta), 0.72) * ry;
    pts.push([y, z]);
  }
  const innerZ = Math.max(0.06, halfZ - wall);
  const innerBot = yBot + wall * 0.85;
  const innerRy = Math.max(0.04, ySill - innerBot);
  for (let i = arcSteps; i >= 0; i--) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * innerZ;
    const y = ySill - Math.pow(Math.sin(theta), 0.72) * innerRy;
    pts.push([y, z]);
  }
  return pts;
}

/**
 * High-poly smooth fighter-jet polycarbonate canopy dome arch seated flush on cockpit sills.
 */
function canopyDomeSectionYZ(
  ySill: number,
  yCrown: number,
  halfZ: number,
  wall = 0.012,
  arcSteps = 24
): Array<[number, number]> {
  const rise = Math.max(0.012, yCrown - ySill);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= arcSteps; i++) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * halfZ;
    const y = ySill + Math.pow(Math.sin(theta), 0.84) * rise;
    pts.push([y, z]);
  }
  const innerZ = Math.max(0.02, halfZ - wall);
  const innerRise = Math.max(0.008, rise - wall);
  for (let i = arcSteps; i >= 0; i--) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * innerZ;
    const y = ySill + Math.pow(Math.sin(theta), 0.84) * innerRise;
    pts.push([y, z]);
  }
  return pts;
}

function buildBucketSeatUnit(
  seatG: THREE.Group,
  m: BuildContext['mat'],
  panX: number,
  panY: number,
  labelPipingMat: THREE.Material
): void {
  const seatPan = createChamferedEnclosure(0.36, 0.044, 0.34, 0.022, m.stitchLeather, {
    bevel: 0.008,
  });
  seatPan.position.set(panX, panY, 0);
  seatPan.rotation.z = 0.14;
  seatG.add(seatPan);

  const seatBack = createChamferedEnclosure(0.052, 0.44, 0.33, 0.022, m.stitchLeather, {
    bevel: 0.008,
  });
  seatBack.position.set(panX - 0.23, panY + 0.195, 0);
  seatBack.rotation.z = 0.58;
  seatG.add(seatBack);

  const headRest = createChamferedEnclosure(0.055, 0.12, 0.195, 0.018, m.matteBlack, {
    bevel: 0.008,
  });
  headRest.position.set(panX - 0.355, panY + 0.395, 0);
  headRest.rotation.z = 0.4;
  seatG.add(headRest);

  // Side bolsters & outboard flank rail brackets clearing the 400V floor battery (z = ±0.16)
  [-0.158, 0.158].forEach((z) => {
    const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.054, 0.026), labelPipingMat);
    bolster.position.set(panX, panY + 0.03, z);
    bolster.rotation.z = 0.14;
    seatG.add(bolster);
  });
  [-0.185, 0.185].forEach((rz) => {
    const rzIn = rz > 0 ? 0.15 : -0.15;
    seatG.add(createTubeBetween([panX + 0.08, 0.196, rz], [panX + 0.08, panY, rzIn], 0.011, m.cncBillet, 8));
    seatG.add(createTubeBetween([panX - 0.12, 0.196, rz], [panX - 0.12, panY + 0.02, rzIn], 0.011, m.cncBillet, 8));
  });
}

/**
 * Model 10 — High-Poly Single (1P) & Double Tandem (2P) Hubless Velomobile.
 *
 * Directly reuses shared Hubless Moto modules (`hublessModules.ts`):
 *   - Full 7-layer Hubless Direct-Drive Donut Rear Wheel (`v10_stator`..`v10_caliper`, 64-seg)
 *   - Shared CNC Billet Hubless Swingarm & Gold Piggyback Monoshock (`v10_swingarm`, `v10_shocks`)
 *   - Shared Finned 400V Horizontal Floor Battery Module (`v10_battery`, 20.4 kWh 1P / 24.8 kWh 2P)
 * Plus high-poly 48-seg automotive teardrop monocoque fuselage, flush fighter-jet canopy
 * (single canopy in 1P, twin independent pilot + passenger canopies in 2P!), gas-strut lifters,
 * aero side mirrors, rear trunk bay, rear diffuser fins, and steerable double-wishbone front end.
 */
export function buildHublessVelomobile(ctx: BuildContext): void {
  const { mat: m } = ctx;
  const isDouble = Boolean(ctx.twoSeaterMode);
  const stretch = isDouble ? 0.56 : 0;

  const frontAxleX = 0.66;
  const frontAxleY = 0.26;
  const frontTrackZ = 0.42;

  const cockpitRearX = -0.34 - stretch;
  const pivotX = -0.32 - stretch;
  const rearAxle: Vec3Tuple = [-0.8 - stretch, 0.34, 0];
  const tailTipX = -1.18 - stretch;

  const hm = createHublessMaterials();
  const aeroShellMat = new THREE.MeshPhysicalMaterial({
    color: 0x252a34,
    metalness: 0.52,
    roughness: 0.24,
    clearcoat: 0.92,
    clearcoatRoughness: 0.12,
  });
  const carbonTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0x151820,
    metalness: 0.28,
    roughness: 0.36,
    clearcoat: 0.65,
  });
  const canopyGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    metalness: 0.14,
    roughness: 0.06,
    transmission: 0.54,
    transparent: true,
    opacity: 0.62,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });

  // ===========================================================================
  // 1. MONOCOQUE CARBON-ALLOY FLOOR KEEL, ROLL HOOP(S) & FRONT DOUBLE-WISHBONES
  // ===========================================================================
  const chassisG = new THREE.Group();

  const keelLen = 1.32 + stretch;
  const keelCenterX = 0.24 - stretch * 0.5;
  // Inset keel strictly inside cockpitTub bottom curve (yBot 0.160..0.184) so zero flat slab pokes below belly
  const floorKeel = createChamferedEnclosure(keelLen, 0.032, 0.34, 0.018, m.anodizedGunmetal, {
    seamMat: m.matteBlack,
    boltMat: m.cncBillet,
    bevel: 0.006,
  });
  floorKeel.position.set(keelCenterX, 0.182, 0);
  chassisG.add(floorKeel);

  // Twin longitudinal alloy perimeter box-rails tucked inside monocoque wall (z = ±0.175)
  [-0.175, 0.175].forEach((z) => {
    chassisG.add(createTubeBetween([0.86, 0.196, z * 0.72], [0.46, 0.205, z], 0.015, m.frameBlack, 12));
    chassisG.add(createTubeBetween([0.46, 0.205, z], [pivotX - 0.04, 0.215, z * 0.78], 0.015, m.frameBlack, 12));
  });

  // Structural rear swingarm pivot towers & upper monoshock bulkhead rising solidly from floor keel
  const rearBulkhead = createChamferedEnclosure(0.11, 0.36, 0.295, 0.014, m.anodizedGunmetal, {
    bevel: 0.005,
  });
  rearBulkhead.position.set(pivotX + 0.02, 0.36, 0);
  chassisG.add(rearBulkhead);
  [-0.138, 0.138].forEach((z) => {
    const pivBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.026, 16), m.cncBillet);
    pivBoss.rotation.x = Math.PI / 2;
    pivBoss.position.set(pivotX, 0.34, z);
    chassisG.add(pivBoss);
  });
  const shockTopX = pivotX - 0.11;
  chassisG.add(createTubeBetween([pivotX + 0.02, 0.54, -0.11], [shockTopX, 0.58, 0], 0.014, m.anodizedGunmetal, 10));
  chassisG.add(createTubeBetween([pivotX + 0.02, 0.54, 0.11], [shockTopX, 0.58, 0], 0.014, m.anodizedGunmetal, 10));
  const shockUpperClevis = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.044, 0.068), m.anodizedGunmetal);
  shockUpperClevis.position.set(shockTopX, 0.58, 0);
  chassisG.add(shockUpperClevis);

  // Pilot safety roll-hoop arch (plus passenger hoop in 2P) sized to clear raised canopies (>=40mm helmet headroom)
  const hoopXs = isDouble ? [-0.28, cockpitRearX + 0.04] : [cockpitRearX + 0.06];
  hoopXs.forEach((hx, idx) => {
    const topY = isDouble && idx === 1 ? 0.995 : isDouble ? 0.945 : 0.935;
    [-1, 1].forEach((side) => {
      chassisG.add(
        createTubeBetween([hx + 0.02, 0.215, side * 0.17], [hx, topY - 0.14, side * 0.14], 0.014, m.frameBlack, 10)
      );
    });
    chassisG.add(
      createCurvedTube(
        [
          [hx, topY - 0.14, -0.14],
          [hx - 0.02, topY - 0.025, -0.09],
          [hx - 0.026, topY, 0],
          [hx - 0.02, topY - 0.025, 0.09],
          [hx, topY - 0.14, 0.14],
        ],
        0.014,
        m.anodizedGunmetal,
        22,
        12
      )
    );
  });

  // Forward billet foot-rest crossbar inside pilot footwell (aligns with Rider Fit IK!)
  chassisG.add(createTubeBetween([0.62, 0.26, -0.16], [0.62, 0.26, 0.16], 0.014, m.cncBillet, 12));
  [-0.14, 0.14].forEach((z) => {
    const heelPad = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.014, 0.088), m.knurledGrip);
    heelPad.position.set(0.62, 0.268, z);
    heelPad.rotation.z = -0.35;
    chassisG.add(heelPad);
    chassisG.add(createTubeBetween([0.62, 0.26, z], [0.62, 0.195, z], 0.01, m.frameBlack, 8));
  });

  // Independent Front Double-Wishbone Suspension, Steering Tie-Rods, Calipers & Gold Coilovers
  const frontBulkhead = createChamferedEnclosure(0.12, 0.25, 0.34, 0.014, m.anodizedGunmetal, {
    bevel: 0.006,
  });
  frontBulkhead.position.set(frontAxleX, 0.295, 0);
  chassisG.add(frontBulkhead);

  // Steering rack tube bridging forward bulkhead + animated Ackermann tie-rods
  const steerRackMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.31, 10),
    m.cncBillet
  );
  steerRackMesh.rotation.x = Math.PI / 2;
  steerRackMesh.position.set(frontAxleX - 0.055, 0.25, 0);
  chassisG.add(steerRackMesh);

  // Under-floor steering column linking USS cockpit shaft (x=0.08) to front rack pinion
  chassisG.add(
    createTubeBetween([0.08, 0.215, 0], [frontAxleX - 0.055, 0.25, 0], 0.009, m.anodizedGunmetal, 8)
  );

  const v10TieRods: Array<{
    mesh: THREE.Mesh;
    side: 1 | -1;
    kpWorld: Vec3Tuple;
    armLocal: Vec3Tuple;
    rackAnchorZ: number;
  }> = [];

  [-1, 1].forEach((side) => {
    const s = side as 1 | -1;
    const kpZ = s * (frontTrackZ - 0.058);
    // Upper & lower triangulated billet A-arms
    chassisG.add(createTubeBetween([frontAxleX + 0.09, 0.345, s * 0.155], [frontAxleX, 0.335, kpZ], 0.011, m.frameBlack, 10));
    chassisG.add(createTubeBetween([frontAxleX - 0.09, 0.345, s * 0.155], [frontAxleX, 0.335, kpZ], 0.011, m.frameBlack, 10));
    chassisG.add(createTubeBetween([frontAxleX + 0.1, 0.2, s * 0.155], [frontAxleX, 0.205, kpZ], 0.012, m.frameBlack, 10));
    chassisG.add(createTubeBetween([frontAxleX - 0.1, 0.2, s * 0.155], [frontAxleX, 0.205, kpZ], 0.012, m.frameBlack, 10));

    // Dynamic Ackermann steering tie-rod updated live in addLinkageCallback
    const rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 1, 8), m.cncBillet);
    chassisG.add(rodMesh);
    v10TieRods.push({
      mesh: rodMesh,
      side: s,
      kpWorld: [frontAxleX, frontAxleY, kpZ],
      armLocal: [-0.04, -0.01, 0],
      rackAnchorZ: s * 0.148,
    });

    // Fixed kingpin bearing post & suspension coilover (caliper moves inside steerWrap!)
    chassisG.add(createTubeBetween([frontAxleX, 0.345, kpZ], [frontAxleX, 0.195, kpZ], 0.013, m.cncBillet, 12));

    // Anodized gold inclined front suspension coilover shock
    chassisG.add(
      createCoilShock(
        [frontAxleX, 0.42, s * 0.152],
        [frontAxleX, 0.24, s * 0.33],
        hm.anodizedGold,
        m,
        false
      )
    );
  });

  // Kinematic update keeping tie-rods & rack pinned to rotating wheel knuckles
  const v10Up = new THREE.Vector3(0, 1, 0);
  const v10P0 = new THREE.Vector3();
  const v10P1 = new THREE.Vector3();
  const v10Dir = new THREE.Vector3();
  const updateV10Steering = (steerRad: number) => {
    steerRackMesh.position.z = Math.sin(steerRad) * 0.042;
    for (const r of v10TieRods) {
      const ca = Math.cos(steerRad);
      const sa = Math.sin(steerRad);
      const rx = r.armLocal[0] * ca + r.armLocal[2] * sa;
      const rz = -r.armLocal[0] * sa + r.armLocal[2] * ca;
      v10P0.set(frontAxleX - 0.055, 0.25, r.rackAnchorZ + steerRackMesh.position.z);
      v10P1.set(r.kpWorld[0] + rx, r.kpWorld[1] + r.armLocal[1], r.kpWorld[2] + rz);
      v10Dir.subVectors(v10P1, v10P0);
      r.mesh.position.copy(v10P0).add(v10P1).multiplyScalar(0.5);
      r.mesh.scale.set(1, Math.max(0.01, v10Dir.length()), 1);
      r.mesh.quaternion.setFromUnitVectors(v10Up, v10Dir.normalize());
    }
  };
  updateV10Steering(0);
  ctx.addLinkageCallback?.(updateV10Steering);

  // Continuous clamped hydraulic brake hoses: USS master cylinder -> front bulkhead grommets -> lower A-arms -> front caliper banjos
  [-1, 1].forEach((side) => {
    const s = side as 1 | -1;
    chassisG.add(
      createCableHarness(
        [
          [0.08, 0.23, s * 0.15],
          [0.34, 0.212, s * 0.158],
          [frontAxleX - 0.02, 0.215, s * 0.158],
          [frontAxleX - 0.015, 0.228, s * 0.28],
          [frontAxleX - 0.0294, frontAxleY + 0.0597, s * (frontTrackZ - 0.065)],
        ],
        0.0032,
        m.matteBlack,
        [
          [0.34, 0.212, s * 0.158],
          [frontAxleX - 0.015, 0.228, s * 0.28],
        ],
        m.cncBillet
      )
    );
  });
  // Continuous clamped rear hydraulic brake line along left floor keel -> swingarm -> hubless caliper banjo
  chassisG.add(
    createCableHarness(
      [
        [0.08, 0.23, -0.15],
        [-0.12 - stretch * 0.5, 0.212, -0.156],
        [pivotX, 0.34, -0.132],
        [(pivotX + rearAxle[0]) * 0.5, 0.342, -0.126],
        [rearAxle[0] - 0.209, rearAxle[1] + 0.055, -0.082],
      ],
      0.0034,
      m.matteBlack,
      [
        [-0.12 - stretch * 0.5, 0.212, -0.156],
        [(pivotX + rearAxle[0]) * 0.5, 0.342, -0.126],
      ],
      m.cncBillet
    )
  );

  registerLabelAnchor(ctx, {
    id: 'v10_chassis_keel',
    partId: 'v10_frame',
    label: isDouble ? '2P Tandem Carbon-Alloy Keel & A-Arms' : 'Monocoque Floor Keel & Dual A-Arms',
    detail: 'Low-CG chassis pan with front double-wishbones, steering rack, calipers & gold coilovers.',
    category: 'Chassis',
    targetObject: chassisG,
    localOffset: [0.66, 0.32, 0.24],
    leaderDir: [0.5, 0.4, 0.8],
  });

  ctx.registerPart(
    'v10_frame',
    isDouble
      ? 'Tandem 2P Velomobile Keel & Double-Wishbone Chassis'
      : 'Carbon-Alloy Velomobile Keel & A-Arms',
    'Chassis',
    isDouble
      ? 'Elongated 2P tandem structural floor keel with twin safety roll hoops, rear shock bulkhead, independent front double-wishbones, tie-rods, calipers, and gold coilovers.'
      : 'Low center-of-gravity structural floor keel with rear shock bulkhead, roll hoop, independent front double-wishbones, tie-rods, calipers, and gold coilovers.',
    chassisG,
    [0, -0.1, 0],
    {
      v10_body_shell: { maxSocketOverlap: 0.04, alignmentTolerance: 0.08, slideAxis: [0, 1, 0] },
      v10_battery: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      v10_seat: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      v10_swingarm: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      v10_bars: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      v10_front_wheel_l: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, -1] },
      v10_front_wheel_r: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    }
  );

  // ===========================================================================
  // 2. HIGH-POLY 48-SEG CONTINUOUS TEARDROP MONOCOQUE BODY SHELL (`v10_body_shell`)
  // ===========================================================================
  const shellG = new THREE.Group();

  // A) Ultra-smooth 10-station × 48-seg shark-nose aero hood (x = 1.22 -> 0.42)
  // Pinched nose waist around x ∈ [0.58, 0.70] creates recessed wheelhouse/wishbone suspension pockets
  const noseStations: Array<[number, number, number, number]> = [
    [1.22, 0.302, 0.348, 0.054],
    [1.16, 0.258, 0.402, 0.118],
    [1.06, 0.215, 0.452, 0.162],
    [0.94, 0.186, 0.492, 0.186],
    [0.82, 0.172, 0.522, 0.172],
    [0.7, 0.166, 0.546, 0.162],
    [0.58, 0.162, 0.568, 0.178],
    [0.48, 0.162, 0.582, 0.25],
    [0.42, 0.162, 0.59, 0.27],
  ];
  const noseLoft = createLoftedHull(
    noseStations.map(([x, yBot, yTop, halfZ]) => ({
      x,
      points: fuselageSectionYZ(yBot, yTop, halfZ, 48),
    })),
    true,
    aeroShellMat
  );
  shellG.add(noseLoft);

  // Dark carbon wishbone pocket boots framing suspension arm roots cleanly on both nose flanks
  [-1, 1].forEach((side) => {
    const pocket = createChamferedEnclosure(0.24, 0.19, 0.022, 0.014, carbonTrimMat, { bevel: 0.005 });
    pocket.position.set(frontAxleX, 0.285, side * 0.162);
    shellG.add(pocket);
  });

  // Forward carbon nose chin splitter lip & intake grille louvers
  const splitter = createChamferedEnclosure(0.16, 0.014, 0.25, 0.012, carbonTrimMat, { bevel: 0.004 });
  splitter.position.set(1.09, 0.235, 0);
  shellG.add(splitter);

  for (let i = 0; i < 4; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.008, 0.14 - i * 0.018), carbonTrimMat);
    slat.position.set(1.175 - i * 0.018, 0.268 + i * 0.012, 0);
    shellG.add(slat);
  }

  // B) Seamless 48-seg U-channel open-cockpit monocoque waist (scales cleanly for 1P vs 2P Tandem!)
  const tubStations: Array<[number, number, number, number]> = isDouble
    ? [
        [0.44, 0.162, 0.582, 0.268],
        [0.28, 0.16, 0.556, 0.282],
        [0.08, 0.16, 0.544, 0.288],
        [-0.12, 0.162, 0.548, 0.288],
        [-0.3, 0.164, 0.562, 0.286],
        [-0.5, 0.166, 0.576, 0.282],
        [-0.7, 0.172, 0.594, 0.272],
        [cockpitRearX, 0.184, 0.635, 0.254],
      ]
    : [
        [0.44, 0.162, 0.582, 0.268],
        [0.28, 0.16, 0.554, 0.282],
        [0.12, 0.16, 0.544, 0.288],
        [-0.04, 0.162, 0.544, 0.288],
        [-0.2, 0.168, 0.568, 0.276],
        [cockpitRearX, 0.184, 0.625, 0.254],
      ];
  const cockpitTub = createLoftedHull(
    tubStations.map(([x, yBot, ySill, halfZ]) => ({
      x,
      points: cockpitTubSectionYZ(yBot, ySill, halfZ, 0.026, 24),
    })),
    true,
    aeroShellMat
  );
  shellG.add(cockpitTub);

  // Interior cockpit bulkhead liner & matte floor carpet
  const carpet = new THREE.Mesh(
    new THREE.BoxGeometry(0.72 + stretch, 0.01, 0.41),
    m.cargoFloorMat
  );
  carpet.position.set(0.05 - stretch * 0.5, 0.198, 0);
  shellG.add(carpet);

  // C) High-poly 8-station × 48-seg teardrop rear aero tail arching cleanly over the 0.34m Hubless Donut Wheel!
  const tailStartX = cockpitRearX + 0.02;
  const rearDeckTop = isDouble ? 0.905 : 0.865;
  const tailStations: Array<[number, number, number, number]> = [
    [tailStartX, 0.195, rearDeckTop, 0.252],
    [tailStartX - 0.12, 0.38, rearDeckTop - 0.008, 0.224],
    [tailStartX - 0.24, 0.61, rearDeckTop - 0.022, 0.19],
    [tailStartX - 0.36, 0.705, rearDeckTop - 0.04, 0.158],
    [tailStartX - 0.52, 0.712, rearDeckTop - 0.062, 0.126],
    [tailStartX - 0.68, 0.715, rearDeckTop - 0.085, 0.092],
    [tailTipX, 0.718, rearDeckTop - 0.11, 0.058],
  ];
  const tailLoft = createLoftedHull(
    tailStations.map(([x, yBot, yTop, halfZ]) => ({
      x,
      points: fuselageSectionYZ(yBot, yTop, halfZ, 48),
    })),
    true,
    aeroShellMat
  );
  shellG.add(tailLoft);

  // Inner rear wheel-well carbon splash liner arching over the 200mm rear donut tire
  shellG.add(
    createFenderArc(
      rearAxle[0],
      rearAxle[1],
      0.362,
      0.256,
      Math.PI * 0.06,
      Math.PI * 0.82,
      carbonTrimMat,
      0.009
    )
  );

  // 4 Vertical Rear Under-Tail Aero Diffuser Strakes cleanly behind the Hubless Donut Wheel
  [-0.068, -0.024, 0.024, 0.068].forEach((dz) => {
    const strake = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.028, 0.006), carbonTrimMat);
    strake.position.set(tailTipX + 0.12, 0.706, dz);
    shellG.add(strake);
  });

  // Articulated Hinged Rear Tail Aero Trunk Hatch (`v10_trunk_lid`, opens 62°!)
  const trunkPivot = new THREE.Group();
  trunkPivot.position.set(tailStartX - 0.18, rearDeckTop - 0.014, 0);
  shellG.add(trunkPivot);
  const trunkLid = createChamferedEnclosure(0.28, 0.014, 0.19, 0.014, carbonTrimMat, { bevel: 0.004 });
  trunkLid.position.set(-0.15, -0.014, 0);
  trunkLid.rotation.z = 0.095;
  trunkPivot.add(trunkLid);
  const trunkTab = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.006, 0.055), m.orangeAccent);
  trunkTab.position.set(-0.27, -0.018, 0);
  trunkPivot.add(trunkTab);

  registerCompartmentSubgroup(ctx, {
    id: 'v10_trunk_lid',
    partId: 'v10_body_shell',
    label: 'Rear Aero Trunk',
    group: trunkPivot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 62,
    motionType: 'hinge',
  });

  // Sweeping orange Hubless Moto signature accent stripe, lower carbon rocker blades & aero wing mirrors
  const mirrorShape = new THREE.Shape();
  mirrorShape.moveTo(-0.048, -0.016);
  mirrorShape.lineTo(0.044, -0.02);
  mirrorShape.lineTo(0.05, 0.018);
  mirrorShape.lineTo(-0.036, 0.022);
  mirrorShape.closePath();
  const mirrorGeo = new THREE.ExtrudeGeometry(mirrorShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  mirrorGeo.translate(0, 0, -0.007);
  mirrorGeo.rotateY(Math.PI / 2);

  const flankBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  [-1, 1].forEach((side) => {
    shellG.add(
      createCurvedTube(
        [
          [1.08, 0.365, side * 0.155],
          [0.74, 0.425, side * 0.212],
          [0.42, 0.46, side * 0.272],
          [0.04, 0.455, side * 0.29],
          [cockpitRearX, 0.54, side * 0.256],
          [tailStartX - 0.34, 0.755, side * 0.162],
          [tailTipX + 0.08, 0.742, side * 0.072],
        ],
        0.007,
        m.orangeAccent,
        40,
        10
      )
    );

    // Lower carbon rocker blade along chine
    shellG.add(
      createCurvedTube(
        [
          [0.46, 0.212, side * 0.232],
          [0.05 - stretch * 0.5, 0.205, side * 0.25],
          [cockpitRearX + 0.06, 0.222, side * 0.225],
        ],
        0.016,
        carbonTrimMat,
        20,
        10
      )
    );

    // Sculpted aero side-view wing mirror on swept billet stalk
    shellG.add(
      createTubeBetween(
        [0.41, 0.575, side * 0.255],
        [0.42, 0.635, side * 0.345],
        0.0065,
        m.cncBillet,
        8
      )
    );
    const mShell = new THREE.Mesh(mirrorGeo, carbonTrimMat);
    mShell.position.set(0.42, 0.642, side * 0.352);
    mShell.rotation.y = side * -0.24;
    shellG.add(mShell);
    const mGlass = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.032, 0.078), m.chrome);
    mGlass.position.set(0.412, 0.642, side * 0.352);
    mGlass.rotation.y = side * -0.24;
    shellG.add(mGlass);

    [0.24, -0.02, cockpitRearX + 0.14].forEach((bx) => {
      flankBolts.push({ pos: [bx, 0.36, side * 0.282], dir: [0, 0, side] });
    });
  });
  shellG.add(createHardwareFasteners(flankBolts, 0.004, 0.0035, m.cncBillet));

  // Flush-recessed NACA front cooling duct aligned to nose slope (-0.25 rad)
  const nacaDuct = createChamferedEnclosure(0.14, 0.012, 0.105, 0.01, carbonTrimMat, { bevel: 0.003 });
  nacaDuct.position.set(0.68, 0.548, 0);
  nacaDuct.rotation.z = -0.25;
  shellG.add(nacaDuct);

  registerLabelAnchor(ctx, {
    id: 'v10_shell_aero',
    partId: 'v10_body_shell',
    label: isDouble ? '2P Tandem Carbon Teardrop Shell' : 'High-Poly Carbon Velomobile Shell',
    detail: '48-seg monocoque nose, cockpit tub, aero mirrors, diffuser strakes & hinged rear trunk.',
    category: 'Bodywork',
    targetObject: shellG,
    localOffset: [0.06, 0.42, 0.29],
    leaderDir: [0.2, 0.5, 0.8],
  });

  ctx.registerPart(
    'v10_body_shell',
    isDouble
      ? '2P Tandem Carbon Velomobile Body Shell'
      : 'Teardrop Carbon Velomobile Body Shell',
    'Bodywork',
    'High-poly 48-segment carbon-graphite monocoque shell with flush NACA duct, carbon splitter, aero side mirrors, under-tail diffuser strakes, and hinged rear trunk.',
    shellG,
    [0, 0.36, 0],
    {
      v10_canopy: { maxSocketOverlap: 0.03, alignmentTolerance: 0.08, slideAxis: [0, 1, 0] },
      v10_lights: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06 },
    }
  );

  // ===========================================================================
  // 3. HIGH-POLY FLIP-UP SMOKED FIGHTER CANOPY (1P Single OR 2P Twin Independent!)
  // ===========================================================================
  const canopyG = new THREE.Group();
  const canopyPivot = new THREE.Group();
  canopyPivot.position.set(0.44, 0.582, 0);
  canopyG.add(canopyPivot);

  // Raised fighter canopy domes (>=40mm helmet headroom) with fixed 0.08m T-bar bulkhead in 2P mode
  const frontSpan = isDouble ? 0.68 : 0.78;
  const frontDomeStations: Array<[number, number, number, number]> = [
    [0.0, -0.004, 0.04, 0.246],
    [-0.08, -0.018, 0.19, 0.266],
    [-0.18, -0.03, 0.31, 0.276],
    [-0.3, -0.036, 0.385, 0.281],
    [-0.44, -0.038, 0.414, 0.282],
    [-0.56, -0.024, 0.402, 0.275],
    [-frontSpan, isDouble ? -0.012 : 0.04, isDouble ? 0.38 : 0.365, isDouble ? 0.272 : 0.246],
  ];
  const bubbleLoft = createLoftedHull(
    frontDomeStations.map(([x, ySill, yCrown, halfZ]) => ({
      x,
      points: canopyDomeSectionYZ(ySill, yCrown, halfZ, 0.012, 24),
    })),
    true,
    canopyGlassMat
  );
  canopyPivot.add(bubbleLoft);

  // Fixed 80mm carbon T-bar roll-hoop fairing bulkhead separating front & rear 2P domes cleanly
  if (isDouble) {
    const tBarStations: Array<[number, number, number, number]> = [
      [-0.24, 0.565, 0.962, 0.276],
      [-0.28, 0.565, 0.972, 0.278],
      [-0.32, 0.57, 0.968, 0.274],
    ];
    canopyG.add(
      createLoftedHull(
        tBarStations.map(([x, ySill, yCrown, halfZ]) => ({
          x,
          points: canopyDomeSectionYZ(ySill, yCrown, halfZ, 0.022, 20),
        })),
        true,
        carbonTrimMat
      )
    );
  }

  [-1, 1].forEach((side) => {
    canopyPivot.add(
      createCurvedTube(
        [
          [0.0, 0.0, side * 0.245],
          [-0.22, -0.032, side * 0.278],
          [-0.46, -0.036, side * 0.282],
          [-frontSpan, isDouble ? -0.012 : 0.04, side * (isDouble ? 0.272 : 0.246)],
        ],
        0.011,
        carbonTrimMat,
        24,
        10
      )
    );
    // CNC billet hinge knuckles & interior gas-strut lifter cylinder
    const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.028, 12), m.cncBillet);
    knuckle.rotation.x = Math.PI / 2;
    knuckle.position.set(0.44, 0.582, side * 0.12);
    canopyG.add(knuckle);

    canopyPivot.add(
      createTubeBetween(
        [-0.04, -0.006, side * 0.25],
        [-0.24, -0.032, side * 0.276],
        0.0065,
        m.cncBillet,
        8
      )
    );
  });

  // Rear arch frame hoop & recessed flush orange latch tab on pilot canopy
  const archSillY = isDouble ? -0.012 : 0.04;
  const archTopY = isDouble ? 0.38 : 0.365;
  const archHalfZ = isDouble ? 0.272 : 0.246;
  canopyPivot.add(
    createCurvedTube(
      [
        [-frontSpan, archSillY, -archHalfZ],
        [-frontSpan, archSillY + (archTopY - archSillY) * 0.72, -archHalfZ * 0.68],
        [-frontSpan, archTopY, 0],
        [-frontSpan, archSillY + (archTopY - archSillY) * 0.72, archHalfZ * 0.68],
        [-frontSpan, archSillY, archHalfZ],
      ],
      0.011,
      carbonTrimMat,
      20,
      8
    )
  );
  const pullTab = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.008, 0.048), m.orangeAccent);
  pullTab.position.set(-frontSpan, archTopY + 0.002, 0);
  canopyPivot.add(pullTab);

  registerCompartmentSubgroup(ctx, {
    id: 'v10_canopy_lid',
    partId: 'v10_canopy',
    label: isDouble ? 'Pilot Front Canopy' : 'Fighter Canopy',
    group: canopyPivot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 64,
    motionType: 'hinge',
  });

  // Independent Rear Passenger Fighter Canopy in 2P Tandem Mode! (hinges cleanly rearward +64°!)
  if (isDouble) {
    const rearCanopyPivot = new THREE.Group();
    rearCanopyPivot.position.set(cockpitRearX + 0.02, 0.635, 0);
    canopyG.add(rearCanopyPivot);

    const rearSpan = 0.56;
    const rearDomeStations: Array<[number, number, number, number]> = [
      [rearSpan, -0.065, 0.335, 0.272],
      [rearSpan * 0.76, -0.06, 0.395, 0.276],
      [rearSpan * 0.5, -0.048, 0.41, 0.274],
      [rearSpan * 0.24, -0.028, 0.388, 0.266],
      [0.0, 0.0, 0.325, 0.248],
    ];
    const rearBubble = createLoftedHull(
      rearDomeStations.map(([x, ySill, yCrown, halfZ]) => ({
        x,
        points: canopyDomeSectionYZ(ySill, yCrown, halfZ, 0.012, 24),
      })),
      true,
      canopyGlassMat
    );
    rearCanopyPivot.add(rearBubble);

    [-1, 1].forEach((side) => {
      rearCanopyPivot.add(
        createCurvedTube(
          [
            [rearSpan, -0.065, side * 0.272],
            [rearSpan * 0.5, -0.048, side * 0.274],
            [0.0, 0.0, side * 0.248],
          ],
          0.011,
          carbonTrimMat,
          20,
          8
        )
      );
      const rKnuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.028, 12), m.cncBillet);
      rKnuckle.rotation.x = Math.PI / 2;
      rKnuckle.position.set(cockpitRearX + 0.02, 0.635, side * 0.12);
      canopyG.add(rKnuckle);
    });
    const rTab = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.008, 0.048), m.orangeAccent);
    rTab.position.set(rearSpan, 0.337, 0);
    rearCanopyPivot.add(rTab);

    registerCompartmentSubgroup(ctx, {
      id: 'v10_canopy_rear',
      partId: 'v10_canopy',
      label: 'Passenger Rear Canopy',
      group: rearCanopyPivot,
      pivotLocal: [0, 0, 0],
      axisLocal: [0, 0, 1],
      maxAngleDeg: 64,
      motionType: 'hinge',
    });
  }

  registerLabelAnchor(ctx, {
    id: 'v10_canopy_bubble',
    partId: 'v10_canopy',
    label: isDouble ? 'Twin-Bay Fighter Canopies (2P)' : 'Flip-Up Smoked Fighter Canopy',
    detail: isDouble
      ? 'Independent front pilot & rear passenger smoked canopies opening 64°.'
      : 'Flush-seated high-poly smoked polycarbonate canopy lifting 64° with gas struts.',
    category: 'Bodywork',
    targetObject: canopyPivot,
    localOffset: [-0.4, 0.27, 0],
    leaderDir: [0.1, 1, 0.3],
  });

  ctx.registerPart(
    'v10_canopy',
    isDouble ? 'Twin-Bay Smoked Fighter Canopies (2P)' : 'Flip-Up Smoked Fighter Canopy',
    'Bodywork',
    isDouble
      ? 'Dual independent smoked polycarbonate fighter canopies (pilot forward-hinged + passenger rear-hinged) with carbon framing and billet gas-strut hinges.'
      : 'Flush-seated high-poly smoked polycarbonate fighter canopy framed in carbon hoops with forward CNC hinges and gas struts opening 64°.',
    canopyG,
    [0.12, 0.56, 0]
  );

  // ===========================================================================
  // 4. SHARED FINNED 400V FLOOR BATTERY PACK & FLUSH NOSE CCS HATCH (`v10_battery`)
  // ===========================================================================
  const batG = buildHublessFloorBatteryMesh(m, hm, {
    centerX: 0.14 - stretch * 0.5,
    bottomY: 0.198,
    lengthX: 0.76 + stretch,
    heightY: 0.082,
    widthZ: 0.32,
    finCount: isDouble ? 20 : 14,
  });

  const chargePivot = new THREE.Group();
  chargePivot.position.set(0.98, 0.468, 0);
  batG.add(chargePivot);

  const chargeLid = createChamferedEnclosure(0.11, 0.012, 0.115, 0.01, carbonTrimMat, { bevel: 0.003 });
  chargeLid.position.set(-0.052, 0.006, 0);
  chargeLid.rotation.z = -0.245;
  chargePivot.add(chargeLid);

  const ccsTrim = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.004, 0.088), m.orangeAccent);
  ccsTrim.position.set(-0.05, 0.013, 0);
  ccsTrim.rotation.z = -0.245;
  chargePivot.add(ccsTrim);

  registerCompartmentSubgroup(ctx, {
    id: 'v10_charge_hatch',
    partId: 'v10_battery',
    label: 'CCS Charge Hatch',
    group: chargePivot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 62,
    motionType: 'hinge',
  });

  ctx.registerPart(
    'v10_battery',
    isDouble
      ? '24.8 kWh Tandem Floor Battery & CCS Hatch'
      : '20.4 kWh Floor Battery & CCS Hatch',
    'Powertrain',
    'Shared finned 400V floor-pan structural lithium battery pack with orange HV busbars, BMS LED meter, and flush hinged nose CCS fast-charge port.',
    batG,
    [0.0, -0.26, 0]
  );

  // ===========================================================================
  // 5. RECLINED CARBON-BUCKET RECUMBENT SEAT(S) (1P Solo OR 2P Inline Tandem!)
  // ===========================================================================
  const seatG = new THREE.Group();
  buildBucketSeatUnit(seatG, m, isDouble ? 0.02 : -0.04, 0.305, m.orangeAccent);

  if (isDouble) {
    // True inline stadium-seating rear passenger carbon-kevlar bucket seat + footwell bar & grab handles!
    buildBucketSeatUnit(seatG, m, -0.52, 0.355, m.orangeAccent);
    seatG.add(createTubeBetween([-0.24, 0.28, -0.15], [-0.24, 0.28, 0.15], 0.012, m.cncBillet, 10));
    [-0.14, 0.14].forEach((z) => {
      seatG.add(createTubeBetween([-0.24, 0.28, z], [-0.24, 0.196, z], 0.009, m.frameBlack, 8));
    });
    [-0.22, 0.22].forEach((gz) => {
      seatG.add(createTubeBetween([-0.42, 0.52, gz], [-0.58, 0.52, gz], 0.01, m.knurledGrip, 10));
      seatG.add(createTubeBetween([-0.42, 0.52, gz], [-0.42, 0.38, gz * 0.85], 0.008, m.cncBillet, 8));
      seatG.add(createTubeBetween([-0.58, 0.52, gz], [-0.58, 0.38, gz * 0.85], 0.008, m.cncBillet, 8));
    });
  }

  ctx.registerPart(
    'v10_seat',
    isDouble
      ? '2P Tandem Reclined Carbon Bucket Seats'
      : 'Reclined Carbon-Bucket Recumbent Seat',
    'Bodywork',
    isDouble
      ? 'Inline dual 34° reclined carbon-kevlar recumbent bucket seats with stadium rear elevation, passenger footwell bar, and side grab rails.'
      : '34° reclined carbon-kevlar recumbent bucket seat with lateral grip bolsters, ergonomic headrest, and billet floor rails.',
    seatG,
    [-0.1, 0.42, 0]
  );

  // ===========================================================================
  // 6. SHARED HUBLESS BILLET SWINGARM, MONOSHOCK & FULL 7-LAYER DONUT WHEEL!
  // ===========================================================================
  buildHublessSwingarmAndShock(ctx, hm, {
    prefix: 'v10',
    pivotX,
    pivotY: 0.34,
    rearCenter: rearAxle,
    shockTopWorld: [shockTopX, 0.58, 0],
  });

  buildHublessDonutWheelAssembly(ctx, hm, {
    prefix: 'v10',
    rearCenter: rearAxle,
    cableTerminalWorld: [pivotX + 0.06, 0.28, 0.09],
    curveSegments: 64,
    showRimHalos: true,
    enableStructuralRimBattery: true,
  });

  // ===========================================================================
  // 7. FRONT LEFT & RIGHT STEERABLE 20" SPLIT-5 AERO WHEELS + CARBON FENDERS
  // ===========================================================================
  ([-1, 1] as const).forEach((side) => {
    const fwG = new THREE.Group();
    const pos: Vec3Tuple = [frontAxleX, frontAxleY, side * frontTrackZ];
    fwG.position.set(pos[0], pos[1], pos[2]);

    const wheelSpin = createFatWheel(
      {
        outerR: 0.26,
        tubeR: 0.044,
        rimColorMat: m.rimBlack,
        spokeStyle: 'split5_silver',
        treadStyle: 'street',
        hasMotor: false,
        discSide: side > 0 ? -1 : 1,
        discR: 0.1,
        showReflector: false,
        partId: side < 0 ? 'v10_front_wheel_l' : 'v10_front_wheel_r',
        labelCategory: 'Wheels',
        ctx,
      },
      m
    );
    if (side < 0) ctx.setFrontWheelSpin(wheelSpin);
    else ctx.addFrontWheelSpin?.(wheelSpin, 1);

    // Subtle orange perimeter rim accent ring tying front wheels into the rear Hubless Donut look
    const frontRimAccent = new THREE.Mesh(
      new THREE.TorusGeometry(0.214, 0.0032, 8, 40),
      hm.rimHaloMat
    );
    frontRimAccent.position.z = side * 0.036;
    wheelSpin.add(frontRimAccent);

    const steerWrap = new THREE.Group();
    steerWrap.add(wheelSpin);
    // Steerable CNC knuckle block, steering arm & radial caliper mounted inside steerWrap so rotor never leaves caliper!
    const knuckleBlock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.068, 0.032), m.cncBillet);
    knuckleBlock.position.set(0, 0, -side * 0.058);
    steerWrap.add(knuckleBlock);
    steerWrap.add(
      createTubeBetween(
        [-0.018, -0.01, -side * 0.058],
        [-0.04, -0.01, -side * 0.058],
        0.008,
        m.cncBillet,
        8
      )
    );
    const fCal = createHydraulicCaliper(hm.anodizedGold, m.cncBillet);
    fCal.position.set(-0.056, 0.052, -side * 0.065);
    fCal.rotation.z = -0.8;
    steerWrap.add(fCal);

    const cycleFender = createFenderArc(
      0,
      0,
      0.278,
      0.104,
      Math.PI * 0.14,
      Math.PI * 0.86,
      carbonTrimMat
    );
    steerWrap.add(cycleFender);
    steerWrap.add(
      createTubeBetween(
        [0, 0.03, -side * 0.058],
        [-0.06, 0.272, -side * 0.02],
        0.0065,
        m.anodizedGunmetal,
        8
      )
    );
    steerWrap.add(
      createTubeBetween(
        [0, 0.03, -side * 0.058],
        [0.09, 0.262, -side * 0.02],
        0.0065,
        m.anodizedGunmetal,
        8
      )
    );
    fwG.add(steerWrap);
    ctx.addSteeringTarget?.({
      group: steerWrap,
      pivotLocal: [0, 0, -side * 0.058],
      axisLocal: [0, 1, 0],
      gain: 1,
      role: 'wheel',
    });

    ctx.registerPart(
      side < 0 ? 'v10_front_wheel_l' : 'v10_front_wheel_r',
      side < 0 ? 'Front Left 20" Aero Wheel' : 'Front Right 20" Aero Wheel',
      'Wheels',
      'Steerable 20-inch split-5 alloy velomobile front wheel with carbon cycle fender, orange rim halo, low-rolling-resistance rubber, and inboard disc brake.',
      fwG,
      [0.42, 0.0, side * 0.44]
    );
  });

  // ===========================================================================
  // 8. UNDER-SEAT STEERING (USS) COCKPIT & WIDE CURVED HUD DASH (`v10_bars`)
  // ===========================================================================
  const barG = new THREE.Group();
  const barSteer = new THREE.Group();
  barG.add(barSteer);

  barSteer.add(createTubeBetween([0.08, 0.23, -0.2], [0.08, 0.23, 0.2], 0.013, m.anodizedGunmetal, 10));
  [-1, 1].forEach((side) => {
    barSteer.add(
      createCurvedTube(
        [
          [0.08, 0.23, side * 0.19],
          [0.08, 0.35, side * 0.215],
          [0.06, 0.455, side * 0.205],
        ],
        0.012,
        m.frameBlack,
        18,
        10
      )
    );
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.1, 14), m.knurledGrip);
    grip.position.set(0.06, 0.455, side * 0.205);
    grip.rotation.z = 0.25;
    barSteer.add(grip);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0175, 0.0175, 0.009, 14), m.orangeAccent);
    collar.position.set(0.049, 0.502, side * 0.205);
    collar.rotation.z = 0.25;
    barSteer.add(collar);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.068, 0.022), m.cncBillet);
    lever.position.set(0.088, 0.46, side * 0.205);
    lever.rotation.z = 0.18;
    barSteer.add(lever);
  });

  const hudBox = createChamferedEnclosure(0.044, 0.072, 0.175, 0.01, m.matteBlack, { bevel: 0.004 });
  hudBox.position.set(0.33, 0.555, 0);
  hudBox.rotation.z = -0.38;
  barG.add(hudBox);
  barG.add(createTubeBetween([0.35, 0.542, 0], [0.43, 0.562, 0], 0.011, m.cncBillet, 8));
  const hudScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.056, 0.155), m.lcdScreen);
  hudScreen.position.set(0.307, 0.563, 0);
  hudScreen.rotation.y = -Math.PI / 2;
  hudScreen.rotation.x = 0.38;
  barG.add(hudScreen);

  ctx.addSteeringTarget?.({
    group: barSteer,
    pivotLocal: [0.08, 0.23, 0],
    axisLocal: [0, 1, 0],
    gain: 0.45,
    role: 'bars',
  });
  ctx.registerPart(
    'v10_bars',
    'USS Steering Cockpit & HUD Dash',
    'Cockpit',
    'Ergonomic dual under-seat steering handles with orange anodized collars, hydraulic brake levers, and forward hooded wide TFT HUD.',
    barG,
    [0.08, 0.38, 0]
  );

  // ===========================================================================
  // 9. TWIN-PROJECTOR LED NOSE OPTICS & KAMMBACK TAIL BAR (`v10_lights`)
  // ===========================================================================
  const lightG = new THREE.Group();
  const hlExpG = new THREE.Group();
  lightG.add(hlExpG);
  registerSubgroupExplode(ctx, hlExpG, [0.44, 0.12, 0], 'macro');

  const hlLensMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xffffff,
    emissiveIntensity: 0.35,
    roughness: 0.08,
  });
  [-0.068, 0.068].forEach((z) => {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.018, 0.082), hlLensMat);
    blade.position.set(1.168, 0.34, z);
    blade.rotation.y = z > 0 ? -0.36 : 0.36;
    blade.rotation.z = -0.18;
    hlExpG.add(blade);
    ctx.addHeadlightLens(blade);

    const optic = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.016, 14), m.cncBillet);
    optic.rotation.z = Math.PI / 2;
    optic.position.set(1.178, 0.34, z * 0.85);
    hlExpG.add(optic);
  });
  attachHeadlightBeam(ctx, hlExpG, 1.21, 0.335, 0);

  const tlExpG = new THREE.Group();
  lightG.add(tlExpG);
  registerSubgroupExplode(ctx, tlExpG, [-0.46, 0.16, 0], 'macro');
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.4,
    roughness: 0.16,
  });
  const tlBar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, 0.106), tlMat);
  tlBar.position.set(tailTipX - 0.004, Math.max(0.735, rearDeckTop - 0.095), 0);
  tlExpG.add(tlBar);
  ctx.addTaillightLens(tlBar);

  ctx.registerPart(
    'v10_lights',
    'Twin-Projector LED Nose & Kammback Tail Bar',
    'Lighting',
    'Recessed dual-blade projector LED headlights in the nose cone paired with a rear Kammback tail brake light bar.',
    lightG,
    [0, 0, 0]
  );
}
