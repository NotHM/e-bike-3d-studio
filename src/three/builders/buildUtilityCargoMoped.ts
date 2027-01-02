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
  registerSteerableSubgroup,
  registerSubgroupExplode,
  wrapPartSteerPivot,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';
import {
  createFrictionBrakePadPair,
  createGreaseFilmCollar,
  createHeadsetRaceStack,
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
 * Generates a smooth rounded-rectangle closed cross-section in the YZ plane centered at (cy, cz).
 */
function roundedLoopYZ(
  cy: number,
  cz: number,
  halfY: number,
  halfZ: number,
  cornerR: number,
  segPerCorner = 2
): Array<[number, number]> {
  const r = Math.min(cornerR, halfY * 0.92, halfZ * 0.92);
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

/**
 * Generates a chamfered octagonal/architectural cross-section in the YZ plane
 * with subtle top/bottom taper for crisp hydroformed monocoque surfacing.
 */
function chamferedLoopYZ(
  cy: number,
  cz: number,
  halfY: number,
  halfZTop: number,
  halfZBot: number,
  chamfer = 0.014
): Array<[number, number]> {
  const cTop = Math.min(chamfer, halfY * 0.45, halfZTop * 0.45);
  const cBot = Math.min(chamfer, halfY * 0.45, halfZBot * 0.45);
  return [
    [cy + halfY, cz + halfZTop - cTop],
    [cy + halfY - cTop, cz + halfZTop],
    [cy - halfY + cBot, cz + halfZBot],
    [cy - halfY, cz + halfZBot - cBot],
    [cy - halfY, cz - halfZBot + cBot],
    [cy - halfY + cBot, cz - halfZBot],
    [cy + halfY - cTop, cz - halfZTop],
    [cy + halfY, cz - halfZTop + cTop],
  ];
}

/**
 * Lean chamfered CNC/molded block (~120 tris vs ~560 tris for full multi-segment enclosures)
 * preserving crisp beveled industrial edges while keeping vehicle triangle budget lean.
 */
function createBeveledBlock(
  w: number,
  h: number,
  d: number,
  radius: number,
  mat: THREE.Material,
  bevel?: number
): THREE.Mesh {
  const b = Math.min(bevel ?? Math.min(w, h, d) * 0.08, Math.min(w, h, d) * 0.22);
  const hw = Math.max(0.003, w * 0.5 - b);
  const hh = Math.max(0.003, h * 0.5 - b);
  const r = Math.max(0.0015, Math.min(radius, hw * 0.88, hh * 0.88));
  const innerD = Math.max(0.002, d - b * 2);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 1,
    curveSegments: 3,
  });
  geo.translate(0, 0, -innerD * 0.5);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds a sleek sculpted curved CNC brake lever blade + pivot clevis (no flat boxes).
 */
function createSculptedBrakeLever(
  pivot: Vec3Tuple,
  side: number,
  mat: THREE.Material,
  pivotMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const clevis = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.015, 8), pivotMat);
  clevis.position.set(pivot[0], pivot[1], pivot[2]);
  g.add(clevis);

  const blade = createCurvedTube(
    [
      [pivot[0], pivot[1], pivot[2]],
      [pivot[0] + 0.014, pivot[1] - 0.003, pivot[2] + side * 0.036],
      [pivot[0] + 0.008, pivot[1] - 0.005, pivot[2] + side * 0.078],
      [pivot[0] + 0.016, pivot[1] - 0.005, pivot[2] + side * 0.104],
    ],
    0.0044,
    mat,
    8,
    6
  );
  g.add(blade);

  const tipBall = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 6, 5), mat);
  tipBall.position.set(pivot[0] + 0.016, pivot[1] - 0.005, pivot[2] + side * 0.106);
  g.add(tipBall);

  return g;
}

/**
 * Ground-up flagship Modular Utility Cargo E-Moped (`cargo_05`).
 *
 * Architecture:
 * - Hydroformed step-through monocoque keel (`455 mm` honest standover, `195 mm` ground clearance)
 * - `1,360 mm` wheelbase (`frontAxle [0.680, 0.305, 0]`, `rearAxle [-0.680, 0.305, 0]`)
 * - `69.4°` head angle, `+32 mm` CNC dual-crown offset, `80 mm` trail, `16" x 3.5"` cast street wheels
 * - Twin hot-swap `48V 15Ah (1,440Wh)` low-CG keel battery cartridges (`m05_battery_slide`)
 * - Flush top-keel charger/tool glovebox (`m05_top_hatch`) + open flat step-through cargo deck
 * - Recessed twin 28L hard-shell rear-subframe pannier lockers with lofted clam-doors (`m05_door_left/right`)
 * - Thick sculpted dark charcoal rider bench (`m05_seat_hatch`) + modular 2P flip-up pillion cushion
 * - Frame-mounted non-steered front cargo rack (`280 x 310 mm`, center-headtube Y-yoke clearing ±28° fork lock!)
 *   with integrated twin-projector LED nose shroud & U-DRL
 * - Heavy-duty Euro-crate rear platform (`425 x 290 mm`), thin `6 mm` full-coverage mudguards
 * - Grounded double-leg center cargo kickstand (`minY = 0.001 m`), continuous clamped hydraulic brake hoses
 */
export function buildUtilityCargoMoped(ctx: BuildContext): void {
  const { mat: m } = ctx;

  // Authoritative Master Datums (world meters, +X forward, +Y up, +Z right)
  const frontAxle: Vec3Tuple = [0.68, 0.305, 0];
  const rearAxle: Vec3Tuple = [-0.68, 0.305, 0];
  const headTop: Vec3Tuple = [0.415, 0.92, 0];
  const headBot: Vec3Tuple = [0.505, 0.68, 0];
  const headPivot: Vec3Tuple = [0.505, 0.68, 0];
  const headAxis: Vec3Tuple = [-0.09, 0.24, 0]; // 69.44° head angle, 256.3 mm headtube

  // Exact collinear fork centers (+32 mm offset ahead of headtube -> 80 mm mechanical trail)
  const upperForkCenter: Vec3Tuple = [0.452, 0.912, 0];
  const lowerForkCenter: Vec3Tuple = [0.535, 0.691, 0];
  const forkHalfW = 0.098;
  const wheelOuterR = 0.305;
  const wheelTubeR = 0.056;
  const discR = 0.09; // 180 mm ventilated 2-piece floating rotors
  const rotorZ = -0.072;

  // =========================================================================
  // 1. HYDROFORMED STEP-THROUGH KEEL CHASSIS, SUBFRAME & CENTER STAND
  // =========================================================================
  const frameG = new THREE.Group();

  // Tapered ZS44/56 steering headtube with precision angular-contact headset race stack
  frameG.add(createTubeBetween(headTop, headBot, 0.031, m.frameBlack, 14, false));
  const htDir = new THREE.Vector3(
    headTop[0] - headBot[0],
    headTop[1] - headBot[1],
    0
  ).normalize();
  frameG.add(
    createHeadsetRaceStack({
      headtubeR: 0.031,
      steererR: 0.0155,
      height: Math.hypot(headTop[0] - headBot[0], headTop[1] - headBot[1]) + 0.005,
      topPos: new THREE.Vector3(headTop[0], headTop[1], headTop[2]),
      axis: htDir,
      name: 'm05_headset',
    })
  );

  // CNC-machined headtube internal bearing sleeve collars + Viton headset cup seal O-rings
  frameG.add(
    createTubeInternalSleeveCollar({
      pos: [headTop[0] - htDir.x * 0.011, headTop[1] - htDir.y * 0.011, 0],
      axis: [htDir.x, htDir.y, 0],
      outerR: 0.0312,
      innerR: 0.022,
      length: 0.022,
      withOring: true,
      name: 'm05_headtube_sleeve_top',
    }),
    createTubeInternalSleeveCollar({
      pos: [headBot[0] + htDir.x * 0.011, headBot[1] + htDir.y * 0.011, 0],
      axis: [-htDir.x, -htDir.y, 0],
      outerR: 0.0312,
      innerR: 0.022,
      length: 0.022,
      withOring: true,
      name: 'm05_headtube_sleeve_bot',
    }),
    createOringSealRing({
      radius: 0.032,
      tubeR: 0.0014,
      pos: [headTop[0] + htDir.x * 0.005, headTop[1] + htDir.y * 0.005, 0],
      axis: [htDir.x, htDir.y, 0],
      name: 'm05_headset_cup_oring_top',
    }),
    createOringSealRing({
      radius: 0.032,
      tubeR: 0.0014,
      pos: [headBot[0] - htDir.x * 0.005, headBot[1] - htDir.y * 0.005, 0],
      axis: [htDir.x, htDir.y, 0],
      name: 'm05_headset_cup_oring_bot',
    })
  );

  // Dual-bore sleeved internal routing grommets on hydroformed step-through keel tube entries/exits
  frameG.add(
    createInternalRoutingGrommet({
      pos: [0.31, 0.486, 0],
      normal: [-0.87, 0.49, 0],
      tangent: [0.49, 0.87, 0],
      boreCount: 2,
      withSleeve: true,
      label: 'm05_keel_entry_spine_grommet',
    }),
    createInternalRoutingGrommet({
      pos: [0.422, 0.695, 0.076],
      normal: [0.22, 0.1, 0.97],
      tangent: [-0.36, -0.93, 0],
      boreCount: 2,
      withSleeve: true,
      label: 'm05_keel_entry_hv_r_grommet',
    }),
    createInternalRoutingGrommet({
      pos: [0.422, 0.695, -0.076],
      normal: [0.22, 0.1, -0.97],
      tangent: [-0.36, -0.93, 0],
      boreCount: 2,
      withSleeve: true,
      label: 'm05_keel_entry_brake_l_grommet',
    }),
    createInternalRoutingGrommet({
      pos: [-0.21, 0.295, 0.107],
      normal: [-0.22, 0.04, 0.97],
      tangent: [0.98, 0, 0.2],
      boreCount: 2,
      withSleeve: true,
      label: 'm05_keel_exit_hv_r_grommet',
    }),
    createInternalRoutingGrommet({
      pos: [-0.235, 0.318, -0.107],
      normal: [-0.22, 0.04, -0.97],
      tangent: [-0.98, 0, 0.2],
      boreCount: 2,
      withSleeve: true,
      label: 'm05_keel_exit_brake_l_grommet',
    })
  );

  // Weatherproof EPDM keel battery-bay slide perimeter seal on the right service opening
  const keelBaySeal = createOringSealRing({
    radius: 0.09,
    tubeR: 0.0012,
    pos: [0.018, 0.312, 0.095],
    axis: [0, 0, 1],
    name: 'm05_keel_battery_slide_seal',
  });
  keelBaySeal.scale.set(2.26, 0.84, 1);
  frameG.add(keelBaySeal);

  // Forged CNC front-face headtube rack mounting block (sits cleanly between steered stanchions!)
  const headRackBoss = createBeveledBlock(0.044, 0.104, 0.046, 0.008, m.anodizedGunmetal, 0.003);
  headRackBoss.position.set(0.492, 0.796, 0);
  headRackBoss.rotation.z = 0.35;
  frameG.add(headRackBoss);

  // Sculpted hydroformed front downtube spine (headtube -> front keel bulkhead)
  // Leaves open lateral window at x ∈ [-0.195, +0.230] for visible hot-swap low-CG keel batteries!
  const frontNeckHull = createLoftedHull(
    [
      { x: 0.225, points: chamferedLoopYZ(0.312, 0, 0.104, 0.104, 0.108, 0.016) },
      { x: 0.285, points: chamferedLoopYZ(0.348, 0, 0.094, 0.09, 0.096, 0.016) },
      { x: 0.335, points: chamferedLoopYZ(0.445, 0, 0.086, 0.074, 0.082, 0.015) },
      { x: 0.388, points: chamferedLoopYZ(0.572, 0, 0.082, 0.06, 0.066, 0.014) },
      { x: 0.442, points: chamferedLoopYZ(0.702, 0, 0.078, 0.05, 0.054, 0.014) },
      { x: 0.482, points: chamferedLoopYZ(0.78, 0, 0.07, 0.04, 0.044, 0.012) },
    ],
    true,
    m.frameBlack
  );
  frameG.add(frontNeckHull);

  // Structural rear keel bulkhead & swingarm pivot housing (x = -0.268..-0.195)
  const rearBulkhead = createLoftedHull(
    [
      { x: -0.268, points: chamferedLoopYZ(0.312, 0, 0.092, 0.098, 0.098, 0.014) },
      { x: -0.232, points: chamferedLoopYZ(0.312, 0, 0.104, 0.106, 0.108, 0.016) },
      { x: -0.195, points: chamferedLoopYZ(0.312, 0, 0.104, 0.106, 0.108, 0.016) },
    ],
    true,
    m.frameBlack
  );
  frameG.add(rearBulkhead);

  // Structural lower keel floor pan & upper step-through bridge deck framing the twin-battery bay
  const keelFloor = createBeveledBlock(0.46, 0.022, 0.214, 0.012, m.frameBlack, 0.004);
  keelFloor.position.set(0.015, 0.215, 0);
  frameG.add(keelFloor);

  const keelTopDeck = createBeveledBlock(0.46, 0.024, 0.212, 0.014, m.frameBlack, 0.004);
  keelTopDeck.position.set(0.015, 0.406, 0);
  frameG.add(keelTopDeck);

  // Left structural keel armor plate with cooling louvers (secures battery bay on left side)
  const leftKeelWall = createChamferedEnclosure(0.42, 0.172, 0.014, 0.01, m.anodizedGunmetal, {
    bevel: 0.003,
    louvers: 4,
    seamMat: m.matteBlack,
  });
  leftKeelWall.position.set(0.015, 0.31, -0.098);
  frameG.add(leftKeelWall);

  // Right-side upper & lower beveled keel frame rails framing the flush visible battery cartridges
  [0.396, 0.222].forEach((ry) => {
    frameG.add(
      createTubeBetween([-0.205, ry, 0.103], [0.235, ry, 0.103], 0.01, m.anodizedGunmetal, 8, false)
    );
  });

  // 4 mm brushed CNC aluminum under-keel bash skid plate (minY = 0.195 m ground clearance!)
  const skidPlate = createBeveledBlock(0.49, 0.01, 0.186, 0.01, m.cncBillet, 0.002);
  skidPlate.position.set(0.012, 0.2, 0);
  frameG.add(skidPlate);

  const skidLip = createBeveledBlock(0.088, 0.01, 0.172, 0.008, m.cncBillet, 0.002);
  skidLip.position.set(0.285, 0.224, 0);
  skidLip.rotation.z = 0.62;
  frameG.add(skidLip);

  // Textured non-slip rubberized step-through cargo deck inlay (y_top = 0.425 m -> 455 mm honest standover)
  const stepDeckMat = createBeveledBlock(0.42, 0.01, 0.188, 0.012, m.cargoFloorMat, 0.002);
  stepDeckMat.position.set(0.01, 0.42, 0);
  frameG.add(stepDeckMat);

  // 4 functional hi-vis orange tie-down D-ring cleats flanking step-through cargo deck
  [-0.145, 0.19].forEach((cx) => {
    [-1, 1].forEach((side) => {
      const cleat = new THREE.Mesh(
        new THREE.TorusGeometry(0.011, 0.0032, 6, 10, Math.PI),
        m.orangeAccent
      );
      cleat.position.set(cx, 0.422, side * 0.098);
      cleat.rotation.y = Math.PI / 2;
      cleat.rotation.x = side * 0.35;
      frameG.add(cleat);

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.008, 0.012), m.anodizedGunmetal);
      base.position.set(cx, 0.42, side * 0.098);
      frameG.add(base);
    });
  });

  // Cantilevered die-cast rider floorboards + forward angled toe-kick shields + open twin-spar tail subframe
  [-1, 1].forEach((side) => {
    // Die-cast ribbed floorboard carrier deck (x = -0.06..+0.23, y = 0.244, z = ±0.112..±0.194)
    const board = createBeveledBlock(0.285, 0.018, 0.088, 0.012, m.anodizedGunmetal, 0.003);
    board.position.set(0.08, 0.244, side * 0.148);
    frameG.add(board);

    const boardPad = createBeveledBlock(0.255, 0.008, 0.072, 0.008, m.cargoFloorMat, 0.002);
    boardPad.position.set(0.08, 0.255, side * 0.15);
    frameG.add(boardPad);

    [-0.01, 0.16].forEach((sx) => {
      frameG.add(
        createTubeBetween([sx, 0.222, side * 0.096], [sx, 0.242, side * 0.168], 0.009, m.frameBlack, 8, false)
      );
    });

    const toeKick = createBeveledBlock(0.084, 0.016, 0.078, 0.008, m.anodizedGunmetal, 0.003);
    toeKick.position.set(0.245, 0.278, side * 0.142);
    toeKick.rotation.z = 0.72;
    frameG.add(toeKick);

    // Architectural open twin-spar cast-alloy rear subframe
    frameG.add(
      createTubeBetween(
        [-0.205, 0.4, side * 0.092],
        [-0.17, 0.702, side * 0.094],
        0.019,
        m.frameBlack,
        10,
        true
      )
    );
    frameG.add(
      createTubeBetween(
        [-0.17, 0.702, side * 0.094],
        [-0.86, 0.706, side * 0.094],
        0.017,
        m.frameBlack,
        10,
        true
      )
    );
    frameG.add(
      createTubeBetween(
        [-0.25, 0.31, side * 0.096],
        [-0.47, 0.655, side * 0.102],
        0.015,
        m.frameBlack,
        10,
        true
      )
    );
    frameG.add(
      createTubeBetween(
        [-0.47, 0.655, side * 0.102],
        [-0.56, 0.704, side * 0.094],
        0.014,
        m.frameBlack,
        8,
        false
      )
    );
    frameG.add(
      createTubeBetween(
        [-0.245, 0.365, side * 0.096],
        [-0.485, 0.365, side * 0.098],
        0.012,
        m.frameBlack,
        8,
        false
      )
    );
    frameG.add(
      createTubeBetween(
        [-0.485, 0.365, side * 0.098],
        [-0.47, 0.655, side * 0.102],
        0.012,
        m.frameBlack,
        8,
        false
      )
    );

    // CNC billet rear passenger footpeg bracket & folding knurled peg at [-0.440, 0.315, ±0.168]
    frameG.add(
      createTubeBetween(
        [-0.26, 0.31, side * 0.096],
        [-0.44, 0.315, side * 0.118],
        0.011,
        m.anodizedGunmetal,
        8,
        false
      )
    );
    frameG.add(
      createTubeBetween(
        [-0.44, 0.365, side * 0.098],
        [-0.44, 0.315, side * 0.118],
        0.009,
        m.anodizedGunmetal,
        8,
        false
      )
    );
    const pegClevis = createBeveledBlock(0.032, 0.026, 0.024, 0.004, m.cncBillet, 0.002);
    pegClevis.position.set(-0.44, 0.315, side * 0.122);
    frameG.add(pegClevis);

    const paxPeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.072, 10),
      m.knurledGrip
    );
    paxPeg.rotation.x = Math.PI / 2;
    paxPeg.position.set(-0.44, 0.315, side * 0.166);
    paxPeg.castShadow = true;
    frameG.add(paxPeg);

    const paxCap = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.008, 8), m.cncBillet);
    paxCap.rotation.x = Math.PI / 2;
    paxCap.position.set(-0.44, 0.315, side * 0.204);
    frameG.add(paxCap);
  });

  // Transverse structural cross-bridges tying left/right tail spars rigidly together
  [
    [-0.175, 0.702],
    [-0.49, 0.704],
    [-0.84, 0.706],
  ].forEach(([cx, cy]) => {
    frameG.add(createTubeBetween([cx, cy, -0.094], [cx, cy, 0.094], 0.014, m.frameBlack, 8, false));
  });

  // Recessed under-seat controller & U-lock service vault (revealed when saddle lifts!)
  const underSeatVault = createBeveledBlock(0.28, 0.058, 0.168, 0.012, m.anodizedGunmetal, 0.004);
  underSeatVault.position.set(-0.33, 0.674, 0);
  frameG.add(underSeatVault);

  // Armored orange HV 3-phase power loom routed cleanly from keel rear bulkhead to rear hub axle
  frameG.add(
    createCableHarness(
      [
        [-0.21, 0.295, 0.098],
        [-0.36, 0.302, 0.112],
        [-0.53, 0.304, 0.112],
        [rearAxle[0] + 0.055, rearAxle[1] + 0.008, 0.104],
      ],
      0.0046,
      m.orangeAccent,
      [
        [-0.36, 0.302, 0.112],
        [-0.53, 0.304, 0.112],
      ],
      m.cncBillet
    )
  );

  // Heavy-Duty Double-Leg Cargo Center Kickstand grounded squarely at y = 0.001 m!
  const standPivotX = -0.215;
  const standPivotY = 0.205;
  const standFootX = -0.335;
  const standFootZ = 0.152;
  frameG.add(
    createTubeBetween(
      [standPivotX, standPivotY, -0.1],
      [standPivotX, standPivotY, 0.1],
      0.01,
      m.cncBillet,
      8,
      false
    )
  );
  [-1, 1].forEach((side) => {
    const clevis = createBeveledBlock(0.036, 0.028, 0.022, 0.004, m.anodizedGunmetal, 0.002);
    clevis.position.set(standPivotX, standPivotY + 0.006, side * 0.096);
    frameG.add(clevis);

    frameG.add(
      createTubeBetween(
        [standPivotX, standPivotY, side * 0.096],
        [standFootX, 0.014, side * standFootZ],
        0.0115,
        m.frameBlack,
        8,
        false
      )
    );
    // Wide flat rubber-shod anti-slip cargo foot pad resting cleanly at y = 0.001..0.011 m!
    const footPad = createBeveledBlock(0.058, 0.01, 0.044, 0.006, m.matteBlack, 0.0015);
    footPad.position.set(standFootX, 0.006, side * standFootZ);
    frameG.add(footPad);

    const footCap = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.006, 0.032), m.cncBillet);
    footCap.position.set(standFootX, 0.013, side * standFootZ);
    frameG.add(footCap);
  });
  frameG.add(
    createTubeBetween([-0.312, 0.05, -0.14], [-0.312, 0.05, 0.14], 0.01, m.frameBlack, 8, false)
  );
  // Forged left-side foot-deploy lever tang + orange rubber toe tip + return spring
  frameG.add(
    createTubeBetween([-0.312, 0.05, -0.14], [-0.355, 0.112, -0.215], 0.0085, m.frameBlack, 8, true)
  );
  const deployTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0105, 0.0105, 0.034, 8),
    m.orangeAccent
  );
  deployTip.rotation.x = Math.PI / 2;
  deployTip.position.set(-0.355, 0.112, -0.222);
  frameG.add(deployTip);
  frameG.add(
    createTubeBetween([-0.215, 0.205, -0.072], [-0.268, 0.11, -0.115], 0.004, m.steel, 6, false)
  );

  registerLabelAnchor(ctx, {
    id: 'm05_frame_keel',
    partId: 'm05_frame',
    label: 'Hydroformed Step-Through Keel',
    detail: '455 mm low step-through alloy monocoque spine with 195 mm bash skid.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [0.34, 0.45, 0.085],
    leaderDir: [0.6, 0.4, 0.7],
  });
  registerLabelAnchor(ctx, {
    id: 'm05_frame_stand',
    partId: 'm05_frame',
    label: 'Double-Leg Cargo Center Stand',
    detail: '304 mm splayed heavy-load stand with flat rubber pads & deploy tang.',
    category: 'Chassis',
    targetObject: frameG,
    localOffset: [standFootX, 0.06, -standFootZ],
    leaderDir: [-0.3, -0.7, -0.6],
  });

  ctx.registerPart(
    'm05_frame',
    'Hydroformed Step-Through Keel & Center Stand',
    'Chassis',
    'Sculpted hydroformed step-through alloy monocoque spine with deep low-CG battery keel, 4 mm billet bash skid, cantilevered rubber floorboards, open twin-spar cast rear subframe, and grounded double-leg center cargo stand.',
    frameG,
    [0, 0.06, 0],
    {
      m05_body_shell: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m05_cargo_doors: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m05_battery: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
      m05_seat: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
      m05_fork: { maxSocketOverlap: 0.04, alignmentTolerance: 0.06, slideAxis: [0.35, -0.94, 0] },
      m05_swingarm: { maxSocketOverlap: 0.025, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m05_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
      m05_cargo_rack: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
    }
  );

  // =========================================================================
  // 2. DUAL HOT-SWAP 48V 30Ah (1,440Wh) LOW-CG KEEL BATTERY SYSTEM
  // =========================================================================
  const batG = new THREE.Group();

  const sled = createBeveledBlock(0.415, 0.014, 0.178, 0.008, m.cncBillet, 0.003);
  sled.position.set(0.018, 0.23, 0);
  batG.add(sled);

  // Twin side-by-side longitudinal hot-swap 48V 15Ah anodized-gunmetal battery cartridges
  // Seated INSIDE the low-CG structural keel (y = 0.237..0.388) — keeps step-through deck 100% open!
  [-0.044, 0.044].forEach((cz, idx) => {
    if (idx === 1) {
      const cartridge = createChamferedEnclosure(0.398, 0.146, 0.08, 0.014, m.anodizedGunmetal, {
        louvers: 5,
        seamMat: m.matteBlack,
        boltMat: m.cncBillet,
        bevel: 0.005,
      });
      cartridge.position.set(0.018, 0.312, cz);
      batG.add(cartridge);
    } else {
      const cartridge = createBeveledBlock(0.398, 0.146, 0.08, 0.014, m.anodizedGunmetal, 0.005);
      cartridge.position.set(0.018, 0.312, cz);
      batG.add(cartridge);
    }

    const endCap = createBeveledBlock(0.028, 0.132, 0.072, 0.008, m.matteBlack, 0.003);
    endCap.position.set(-0.178, 0.312, cz);
    batG.add(endCap);

    // Blind-mate rear battery cartridge connector Viton seal O-ring
    batG.add(
      createOringSealRing({
        radius: 0.028,
        tubeR: 0.0015,
        pos: [-0.193, 0.312, cz],
        axis: [-1, 0, 0],
        name: `m05_battery_cartridge_oring_${idx === 0 ? 'l' : 'r'}`,
      })
    );
  });

  // High-visibility functional orange recessed lateral pull-out handle bar on right service face
  [-0.072, 0.108].forEach((hx) => {
    batG.add(createTubeBetween([hx, 0.312, 0.084], [hx, 0.312, 0.104], 0.006, m.cncBillet, 8, false));
  });
  batG.add(
    createTubeBetween([-0.076, 0.312, 0.104], [0.112, 0.312, 0.104], 0.0075, m.orangeAccent, 8, true)
  );

  // Flush weather-sealed charge port & frosted LED SOC telemetry gauge on right flank
  const chargeRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.008, 10),
    m.orangeAccent
  );
  chargeRing.rotation.x = Math.PI / 2;
  chargeRing.position.set(0.168, 0.345, 0.086);
  batG.add(chargeRing);

  const chargeCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0085, 0.0085, 0.01, 10),
    m.matteBlack
  );
  chargeCap.rotation.x = Math.PI / 2;
  chargeCap.position.set(0.168, 0.345, 0.087);
  batG.add(chargeCap);
  batG.add(
    createOringSealRing({
      radius: 0.0125,
      tubeR: 0.0011,
      pos: [0.168, 0.345, 0.0905],
      axis: [0, 0, 1],
      name: 'm05_battery_charge_port_oring',
    })
  );

  const socBezel = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.02, 0.008), m.frameBlack);
  socBezel.position.set(0.018, 0.362, 0.086);
  batG.add(socBezel);

  const socBar = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.01, 0.004), m.rgbLightStrip);
  socBar.position.set(0.018, 0.362, 0.09);
  batG.add(socBar);

  registerLabelAnchor(ctx, {
    id: 'm05_bat_keel',
    partId: 'm05_battery',
    label: 'Dual 48V 30Ah Low-CG Keel Packs',
    detail: 'Twin hot-swap 1,440Wh cartridges nested inside the structural keel.',
    category: 'Powertrain',
    targetObject: batG,
    localOffset: [0.02, 0.312, 0.104],
    leaderDir: [0.2, -0.2, 1],
  });

  ctx.registerPart(
    'm05_battery',
    'Dual 48V 30Ah Low-CG Keel Battery System',
    'Powertrain',
    'Twin hot-swap 48V 15Ah (30Ah / 1,440Wh) anodized gunmetal battery cartridges nested cleanly inside the low-CG structural keel with lateral CNC slide sled, hi-vis orange release handle, and SOC LED gauge.',
    batG,
    [0, 0, 0.48],
    {
      m05_frame: { maxSocketOverlap: 0.015, alignmentTolerance: 0.06, slideAxis: [0, 0, 1] },
    },
    {
      priceUsd: 840,
      subcomponents: [
        {
          id: 'm05_battery_cells',
          name: 'Twin 48V 15Ah Hot-Swap Modules (1,440Wh)',
          role: 'Delivers extended commercial delivery range while centering heavy mass at axle height.',
          priceUsd: 645,
        },
        {
          id: 'm05_battery_cradle',
          name: 'Lateral CNC Slide Sled & Orange Release Bar',
          role: 'Allows tool-free side extraction without unloading cargo from the step-through deck.',
          priceUsd: 110,
        },
        {
          id: 'm05_battery_bms',
          name: 'Dual-Pack Balancing BMS, Charge Port & SOC Bar',
          role: 'Coordinates dual-cartridge discharge with blind-mate rear contacts and LED state readout.',
          priceUsd: 85,
        },
      ],
    }
  );
  registerCompartmentSubgroup(ctx, {
    id: 'm05_battery_slide',
    partId: 'm05_battery',
    label: 'Keel Battery Sled',
    group: batG,
    pivotLocal: [0, 0, 0],
    slideVec: [0, 0, 0.26],
    motionType: 'slide',
  });

  // =========================================================================
  // 3. SCULPTED MONOCOQUE FAIRING CHEEKS & FLUSH KEEL UTILITY GLOVEBOX
  // =========================================================================
  const bodyG = new THREE.Group();

  // Sculpted satin-white front leg-shield & headtube cheek shrouds (smooth 8-pt contoured profiles!)
  [-1, 1].forEach((side) => {
    const cheekLoop = (yTop: number, yBot: number, zIn: number, zOut: number): Array<[number, number]> => {
      const yMidTop = yTop - (yTop - yBot) * 0.2;
      const yMidBot = yBot + (yTop - yBot) * 0.2;
      const zShoulder = zIn + (zOut - zIn) * 0.72;
      return [
        [yTop, side * zIn],
        [yTop - 0.006, side * zShoulder],
        [yMidTop, side * zOut],
        [yMidBot, side * zOut],
        [yBot + 0.006, side * zShoulder],
        [yBot, side * zIn],
      ];
    };
    const frontCheek = createLoftedHull(
      [
        { x: 0.262, points: cheekLoop(0.446, 0.354, 0.088, 0.115) },
        { x: 0.305, points: cheekLoop(0.505, 0.398, 0.08, 0.109) },
        { x: 0.352, points: cheekLoop(0.592, 0.468, 0.066, 0.098) },
        { x: 0.405, points: cheekLoop(0.73, 0.595, 0.05, 0.082) },
        { x: 0.445, points: cheekLoop(0.818, 0.688, 0.04, 0.068) },
        { x: 0.48, points: cheekLoop(0.87, 0.745, 0.032, 0.056) },
      ],
      true,
      m.satinFairingWhite
    );
    bodyG.add(frontCheek);

    const rearBlade = createLoftedHull(
      [
        { x: -0.785, points: cheekLoop(0.716, 0.66, 0.097, 0.114) },
        { x: -0.62, points: cheekLoop(0.718, 0.648, 0.097, 0.119) },
        { x: -0.45, points: cheekLoop(0.718, 0.644, 0.097, 0.119) },
        { x: -0.185, points: cheekLoop(0.712, 0.65, 0.096, 0.115) },
      ],
      true,
      m.satinFairingWhite
    );
    bodyG.add(rearBlade);

    const accentTrim = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.012, 0.004), m.orangeAccent);
    accentTrim.position.set(-0.62, 0.688, side * 0.118);
    bodyG.add(accentTrim);
  });

  // Flush Recessed Step-Through Keel Utility Glovebox (200 x 156 mm, printable 220x220 bed!)
  const gloveboxG = new THREE.Group();
  gloveboxG.position.set(0.125, 0.422, 0);
  bodyG.add(gloveboxG);

  const gbBezel = createBeveledBlock(0.204, 0.018, 0.158, 0.014, m.anodizedGunmetal, 0.003);
  gbBezel.position.set(0, -0.004, 0);
  gloveboxG.add(gbBezel);

  const gbLiner = createBeveledBlock(0.184, 0.014, 0.138, 0.01, m.coralTray, 0.002);
  gbLiner.position.set(0, -0.002, 0);
  gloveboxG.add(gbLiner);

  [-0.03, 0.032].forEach((dx) => {
    const div = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.012, 0.128), m.anodizedGunmetal);
    div.position.set(dx, 0.004, 0);
    gloveboxG.add(div);
  });

  [-0.042, 0.042].forEach((hz) => {
    const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.024, 8), m.cncBillet);
    kn.rotation.x = Math.PI / 2;
    kn.position.set(0.098, 0.006, hz);
    gloveboxG.add(kn);
  });

  const hatchPivot = new THREE.Group();
  hatchPivot.position.set(0.098, 0.008, 0);
  gloveboxG.add(hatchPivot);

  const hatchLid = createBeveledBlock(0.198, 0.012, 0.15, 0.012, m.satinFairingWhite, 0.003);
  hatchLid.position.set(-0.098, 0.004, 0);
  hatchPivot.add(hatchLid);

  const hatchGrip = createBeveledBlock(0.135, 0.004, 0.11, 0.008, m.cargoFloorMat, 0.001);
  hatchGrip.position.set(-0.092, 0.01, 0);
  hatchPivot.add(hatchGrip);

  const hatchLatch = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.006, 0.036), m.orangeAccent);
  hatchLatch.position.set(-0.182, 0.009, 0);
  hatchPivot.add(hatchLatch);

  registerCompartmentSubgroup(ctx, {
    id: 'm05_top_hatch',
    partId: 'm05_body_shell',
    label: 'Keel Utility Glovebox',
    group: hatchPivot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 75,
    motionType: 'hinge',
  });

  registerLabelAnchor(ctx, {
    id: 'm05_body_glovebox',
    partId: 'm05_body_shell',
    label: 'Flush Keel Glovebox & Fairings',
    detail: 'Recessed 3-slot charger/tool compartment with 75° hinged flush lid.',
    category: 'Bodywork',
    targetObject: hatchPivot,
    localOffset: [-0.098, 0.014, 0],
    leaderDir: [0.3, 0.9, 0.3],
  });

  ctx.registerPart(
    'm05_body_shell',
    'Sculpted Fairing Shrouds & Keel Glovebox',
    'Bodywork',
    'Compound-lofted satin-white front leg-shield cheeks, rear quarter aero blades, and flush step-through keel charger glovebox with 75° hinged lid.',
    bodyG,
    [0.08, 0.34, 0]
  );

  // =========================================================================
  // 4. RECESSED DUAL 28L HARD-SHELL SIDE PANNIER LOCKERS & CLAM-DOORS
  // =========================================================================
  const doorsG = new THREE.Group();

  const tubShape = new THREE.Shape();
  tubShape.moveTo(-0.505, 0.378);
  tubShape.lineTo(-0.175, 0.378);
  tubShape.lineTo(-0.175, 0.646);
  tubShape.lineTo(-0.41, 0.646);
  tubShape.closePath();

  [-1, 1].forEach((side) => {
    const tubGeo = new THREE.ExtrudeGeometry(tubShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 1,
      curveSegments: 4,
    });
    tubGeo.translate(0, 0, -0.018);
    const tubMesh = new THREE.Mesh(tubGeo, m.anodizedGunmetal);
    tubMesh.position.z = side * 0.112;
    tubMesh.castShadow = true;
    tubMesh.receiveShadow = true;
    doorsG.add(tubMesh);

    doorsG.add(
      createCurvedTube(
        [
          [-0.498, 0.384, side * 0.132],
          [-0.18, 0.384, side * 0.132],
          [-0.18, 0.64, side * 0.132],
          [-0.405, 0.64, side * 0.132],
          [-0.498, 0.384, side * 0.132],
        ],
        0.0042,
        m.matteBlack,
        18,
        5
      )
    );

    [0.445, 0.585].forEach((hy) => {
      const knuckle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0068, 0.0068, 0.026, 8),
        m.cncBillet
      );
      knuckle.position.set(-0.174, hy, side * 0.134);
      doorsG.add(knuckle);
      doorsG.add(
        createStandardFastenerBolt({
          size: 'M6',
          pos: [-0.174, hy, side * 0.143],
          axis: [0, 0, side],
          lengthMm: 20,
          withWasher: true,
          withNylocNut: true,
          name: `m05_pannier_hinge_m6_${side > 0 ? 'r' : 'l'}_${hy < 0.5 ? 'bot' : 'top'}`,
        })
      );
    });

    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.174, 0.512, side * 0.134);
    doorsG.add(doorPivot);

    const clamLoop = (yBot: number, yTop: number, crown: number): Array<[number, number]> => {
      const h = yTop - yBot;
      return [
        [yBot, side * 0.002],
        [yBot + h * 0.08, side * (crown * 0.72)],
        [yBot + h * 0.24, side * crown],
        [yTop - h * 0.24, side * crown],
        [yTop - h * 0.08, side * (crown * 0.72)],
        [yTop, side * 0.002],
      ];
    };
    const clamDoor = createLoftedHull(
      [
        { x: -0.328, points: clamLoop(-0.128, -0.072, 0.018) },
        { x: -0.275, points: clamLoop(-0.13, 0.042, 0.03) },
        { x: -0.228, points: clamLoop(-0.13, 0.132, 0.035) },
        { x: -0.11, points: clamLoop(-0.13, 0.132, 0.036) },
        { x: -0.032, points: clamLoop(-0.13, 0.132, 0.031) },
        { x: 0.0, points: clamLoop(-0.128, 0.128, 0.018) },
      ],
      true,
      m.satinFairingWhite
    );
    doorPivot.add(clamDoor);

    const latchBezel = createBeveledBlock(0.056, 0.028, 0.012, 0.005, m.anodizedGunmetal, 0.002);
    latchBezel.position.set(-0.185, 0.078, side * 0.033);
    doorPivot.add(latchBezel);

    const latchTrigger = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.011, 0.006), m.orangeAccent);
    latchTrigger.position.set(-0.185, 0.078, side * 0.038);
    doorPivot.add(latchTrigger);

    doorPivot.add(
      createTubeBetween(
        [-0.245, -0.058, side * 0.036],
        [-0.065, -0.058, side * 0.036],
        0.0045,
        m.cncBillet,
        6,
        false
      )
    );
    [-0.245, -0.065].forEach((sx) => {
      doorPivot.add(
        createTubeBetween(
          [sx, -0.058, side * 0.024],
          [sx, -0.058, side * 0.036],
          0.004,
          m.anodizedGunmetal,
          6,
          false
        )
      );
    });

    registerCompartmentSubgroup(ctx, {
      id: side > 0 ? 'm05_door_right' : 'm05_door_left',
      partId: 'm05_cargo_doors',
      label: side > 0 ? 'Right Pannier Locker' : 'Left Pannier Locker',
      group: doorPivot,
      pivotLocal: [0, 0, 0],
      axisLocal: [0, side > 0 ? 1 : -1, 0],
      maxAngleDeg: 75,
      motionType: 'hinge',
    });

    if (side > 0) {
      registerLabelAnchor(ctx, {
        id: 'm05_doors_pannier',
        partId: 'm05_cargo_doors',
        label: 'Recessed 28L Hard-Shell Panniers',
        detail: 'Twin weatherproof subframe lockers with lofted 75° clam-doors.',
        category: 'Bodywork',
        targetObject: doorPivot,
        localOffset: [-0.15, 0, 0.038],
        leaderDir: [-0.1, 0.2, 1],
      });
    }
  });

  ctx.registerPart(
    'm05_cargo_doors',
    'Recessed Side Pannier Lockers & Clam-Doors',
    'Bodywork',
    'Twin integrated 14L (28L total) weatherproof rear-subframe hard-shell pannier lockers with compound-curved satin-white clam-doors, CNC hinges, and flush orange paddle latches.',
    doorsG,
    [0, 0.02, 0.44]
  );

  // =========================================================================
  // 5. SCULPTED THICK DARK BENCH SADDLE + UNDER-SEAT VAULT (+ 2P PILLION)
  // =========================================================================
  // Matte dark charcoal stitched rider saddle (cloned locally, roughness 0.84 — zero plastic glare)
  const seatLeatherMat = m.stitchLeather.clone();
  seatLeatherMat.roughness = 0.84;
  seatLeatherMat.metalness = 0.02;
  const seatG = new THREE.Group();

  [-0.052, 0.052].forEach((hz) => {
    const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.026, 8), m.cncBillet);
    kn.rotation.x = Math.PI / 2;
    kn.position.set(-0.155, 0.71, hz);
    seatG.add(kn);
  });

  const seatPivot = new THREE.Group();
  seatPivot.position.set(-0.155, 0.71, 0);
  seatG.add(seatPivot);

  const seatPan = createBeveledBlock(0.355, 0.016, 0.208, 0.022, m.anodizedGunmetal, 0.003);
  seatPan.position.set(-0.168, 0.004, 0);
  seatPivot.add(seatPan);

  const riderCushion = createLoftedHull(
    [
      { x: -0.355, points: roundedLoopYZ(0.048, 0, 0.038, 0.112, 0.024, 3) },
      { x: -0.305, points: roundedLoopYZ(0.051, 0, 0.041, 0.12, 0.026, 3) },
      { x: -0.235, points: roundedLoopYZ(0.046, 0, 0.039, 0.12, 0.026, 3) },
      { x: -0.16, points: roundedLoopYZ(0.043, 0, 0.037, 0.114, 0.024, 3) },
      { x: -0.085, points: roundedLoopYZ(0.04, 0, 0.034, 0.102, 0.022, 3) },
      { x: -0.025, points: roundedLoopYZ(0.038, 0, 0.03, 0.089, 0.02, 3) },
      { x: 0.005, points: roundedLoopYZ(0.034, 0, 0.025, 0.078, 0.017, 3) },
    ],
    true,
    seatLeatherMat
  );
  seatPivot.add(riderCushion);

  [-1, 1].forEach((side) => {
    seatPivot.add(
      createCurvedTube(
        [
          [-0.35, 0.016, side * 0.11],
          [-0.25, 0.016, side * 0.118],
          [-0.12, 0.016, side * 0.11],
          [0.0, 0.016, side * 0.08],
        ],
        0.0032,
        m.orangeAccent,
        12,
        5
      )
    );
  });

  if (ctx.twoSeaterMode) {
    const pillionPan = createBeveledBlock(0.325, 0.016, 0.214, 0.018, m.anodizedGunmetal, 0.003);
    pillionPan.position.set(-0.68, 0.734, 0);
    seatG.add(pillionPan);

    const pillionCushion = createLoftedHull(
      [
        { x: -0.845, points: roundedLoopYZ(0.772, 0, 0.032, 0.108, 0.02, 2) },
        { x: -0.68, points: roundedLoopYZ(0.778, 0, 0.036, 0.114, 0.022, 2) },
        { x: -0.52, points: roundedLoopYZ(0.774, 0, 0.034, 0.112, 0.022, 2) },
      ],
      true,
      seatLeatherMat
    );
    seatG.add(pillionCushion);

    seatG.add(
      createCurvedTube(
        [
          [-0.815, 0.734, -0.104],
          [-0.855, 0.87, -0.098],
          [-0.875, 0.995, -0.072],
          [-0.88, 1.015, 0],
          [-0.875, 0.995, 0.072],
          [-0.855, 0.87, 0.098],
          [-0.815, 0.734, 0.104],
        ],
        0.011,
        m.frameBlack,
        14,
        7
      )
    );
    const lumbarPad = createBeveledBlock(0.044, 0.125, 0.185, 0.016, seatLeatherMat, 0.005);
    lumbarPad.position.set(-0.855, 0.945, 0);
    lumbarPad.rotation.z = 0.2;
    seatG.add(lumbarPad);
  }

  registerCompartmentSubgroup(ctx, {
    id: 'm05_seat_hatch',
    partId: 'm05_seat',
    label: 'Under-Seat Service Vault',
    group: seatPivot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 58,
    motionType: 'hinge',
  });

  registerLabelAnchor(ctx, {
    id: 'm05_seat_bench',
    partId: 'm05_seat',
    label: ctx.twoSeaterMode ? 'Two-Up Utility Bench & Backrest' : 'Sculpted Rider Bench & Vault',
    detail: 'Thick charcoal stitched saddle lifting 58° to reveal controller & U-lock vault.',
    category: 'Bodywork',
    targetObject: seatPivot,
    localOffset: [-0.17, 0.088, 0],
    leaderDir: [-0.25, 1, 0],
  });

  ctx.registerPart(
    'm05_seat',
    ctx.twoSeaterMode ? 'Two-Up Utility Bench & Pillion Backrest' : 'Sculpted Hinged Rider Bench',
    'Bodywork',
    'Thick sculpted dual-density dark charcoal waterproof vinyl saddle with orange perimeter piping on a 58° hinged composite base pan (plus snap-on 2P pillion pad & lumbar backrest in 2P mode).',
    seatG,
    [-0.18, 0.36, 0]
  );

  // =========================================================================
  // 6. TAPERED CAST-ALUMINUM BOX-SECTION SWINGARM & REAR HYDRAULIC BRAKE
  // =========================================================================
  const swingG = new THREE.Group();

  const pivotBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.224, 12),
    m.anodizedGunmetal
  );
  pivotBarrel.rotation.x = Math.PI / 2;
  pivotBarrel.position.set(-0.25, 0.31, 0);
  swingG.add(pivotBarrel);

  [-1, 1].forEach((side) => {
    const pivBearing = createPrecisionBallBearing({
      outerR: 0.026,
      innerR: 0.014,
      width: 0.008,
      sealColor: 0x1d4ed8,
      showGrease: true,
      greaseColor: 0x2b74b8,
      name: `m05_swing_pivot_bearing_${side > 0 ? 'r' : 'l'}`,
    });
    pivBearing.position.set(-0.25, 0.31, side * 0.117);
    swingG.add(pivBearing);
    const pivGrease = createGreaseFilmCollar({
      radius: 0.025,
      width: 0.01,
      color: 0x2b74b8,
      name: `m05_swing_pivot_grease_${side > 0 ? 'r' : 'l'}`,
    });
    pivGrease.position.set(-0.25, 0.31, side * 0.107);
    swingG.add(pivGrease);
    swingG.add(
      createTubeInternalSleeveCollar({
        pos: [-0.25, 0.31, side * 0.104],
        axis: [0, 0, side],
        outerR: 0.0252,
        innerR: 0.0142,
        length: 0.016,
        withOring: true,
        name: `m05_swing_pivot_sleeve_${side > 0 ? 'r' : 'l'}`,
      }),
      createOringSealRing({
        radius: 0.0255,
        tubeR: 0.0013,
        pos: [-0.25, 0.31, side * 0.1215],
        axis: [0, 0, side],
        name: `m05_swing_pivot_oring_${side > 0 ? 'r' : 'l'}`,
      }),
      createStandardFastenerBolt({
        size: 'M8',
        pos: [-0.25, 0.31, side * 0.122],
        axis: [0, 0, side],
        lengthMm: 45,
        withWasher: true,
        withNylocNut: true,
        name: `m05_swing_pivot_m8_${side > 0 ? 'r' : 'l'}`,
      })
    );
  });

  // Dual-bore sleeved routing ports for swingarm HV hub motor cable (entry + exit)
  swingG.add(
    createInternalRoutingGrommet({
      pos: [-0.355, 0.308, 0.116],
      normal: [0, 0, 1],
      tangent: [-1, 0, 0],
      boreCount: 2,
      withSleeve: true,
      label: 'm05_swingarm_motor_port_entry',
    }),
    createInternalRoutingGrommet({
      pos: [-0.625, 0.305, 0.117],
      normal: [0, 0, 1],
      tangent: [-1, 0, 0],
      boreCount: 2,
      withSleeve: true,
      label: 'm05_swingarm_motor_port_exit',
    })
  );

  const yokeBridge = createBeveledBlock(0.044, 0.042, 0.206, 0.008, m.frameBlack, 0.003);
  yokeBridge.position.set(-0.335, 0.308, 0);
  swingG.add(yokeBridge);

  [-1, 1].forEach((side) => {
    const arm = createLoftedHull(
      [
        { x: rearAxle[0] - 0.022, points: chamferedLoopYZ(rearAxle[1], side * 0.104, 0.022, 0.011, 0.011, 0.004) },
        { x: rearAxle[0] + 0.06, points: chamferedLoopYZ(rearAxle[1], side * 0.104, 0.026, 0.013, 0.013, 0.005) },
        { x: -0.45, points: chamferedLoopYZ(0.308, side * 0.102, 0.029, 0.015, 0.015, 0.006) },
        { x: -0.25, points: chamferedLoopYZ(0.31, side * 0.098, 0.03, 0.016, 0.016, 0.006) },
      ],
      true,
      m.frameBlack
    );
    swingG.add(arm);

    const dropBlock = createBeveledBlock(0.048, 0.044, 0.024, 0.006, m.cncBillet, 0.003);
    dropBlock.position.set(rearAxle[0], rearAxle[1], side * 0.106);
    swingG.add(dropBlock);

    const axleCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.017, 0.017, 0.014, 6),
      m.anodizedGunmetal
    );
    axleCap.rotation.x = Math.PI / 2;
    axleCap.position.set(rearAxle[0], rearAxle[1], side * 0.12);
    swingG.add(axleCap);
  });

  // Post-mount rear hydraulic brake caliper straddling 180 mm rotor at z = -0.072 (r = 0.0825 on discR = 0.090)
  const rCalPos: Vec3Tuple = [rearAxle[0] + 0.052, rearAxle[1] + 0.064, rotorZ];
  const rCal = createHydraulicCaliper(m.anodizedGunmetal, m.cncBillet);
  rCal.position.set(rCalPos[0], rCalPos[1], rCalPos[2]);
  swingG.add(rCal);

  // Twin sintered copper-bronze rear brake pads straddling the 180 mm rotor at z = rotorZ
  const rPads = createFrictionBrakePadPair({
    radius: discR,
    thickness: 0.004,
    padWidth: 0.024,
    angleRad: Math.atan2(rCalPos[1] - rearAxle[1], rCalPos[0] - rearAxle[0]),
    sideZ: rotorZ,
    name: 'm05_rear_brake_pads',
  });
  rPads.position.x = rearAxle[0];
  rPads.position.y = rearAxle[1];
  swingG.add(rPads);

  const rCalPlate = createBeveledBlock(0.062, 0.056, 0.014, 0.006, m.cncBillet, 0.002);
  rCalPlate.position.set(rCalPos[0], rearAxle[1] + 0.036, -0.094);
  swingG.add(rCalPlate);
  swingG.add(
    createStandardFastenerBolt({
      size: 'M5',
      pos: [rCalPos[0] - 0.018, rearAxle[1] + 0.054, -0.101],
      axis: [0, 0, -1],
      lengthMm: 22,
      withWasher: true,
      withNylocNut: true,
      name: 'm05_rear_caliper_m5_rear',
    }),
    createStandardFastenerBolt({
      size: 'M5',
      pos: [rCalPos[0] + 0.018, rearAxle[1] + 0.054, -0.101],
      axis: [0, 0, -1],
      lengthMm: 22,
      withWasher: true,
      withNylocNut: true,
      name: 'm05_rear_caliper_m5_fwd',
    })
  );
  swingG.add(
    createTubeBetween(
      [rCalPos[0], rCalPos[1] - 0.006, -0.094],
      [rCalPos[0], rCalPos[1] - 0.006, -0.08],
      0.008,
      m.cncBillet,
      8,
      false
    )
  );

  // Continuous clamped rear hydraulic brake hose -> exact rear caliper banjo [rCalPos + (0.013, 0.0245, 0)]
  const rBanjoPos: Vec3Tuple = [rCalPos[0] + 0.013, rCalPos[1] + 0.0245, rotorZ];
  swingG.add(
    createCableHarness(
      [
        [-0.235, 0.318, -0.098],
        [-0.36, 0.324, -0.118],
        [-0.51, 0.33, -0.118],
        [-0.585, 0.376, -0.096],
        rBanjoPos,
      ],
      0.0038,
      m.matteBlack,
      [
        [-0.36, 0.324, -0.118],
        [-0.51, 0.33, -0.118],
      ],
      m.cncBillet
    )
  );

  ctx.registerPart(
    'm05_swingarm',
    'Tapered Cast-Alloy Box Swingarm',
    'Chassis',
    'Tapered cast-aluminum box-section rear swingarm with CNC axle tensioner blocks, billet post-mount brake carrier, hydraulic caliper, and clamped brake hose.',
    swingG,
    [-0.28, -0.1, 0],
    {
      m05_rear_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [-1, 0, 0] },
      m05_shocks: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06 },
    }
  );

  // =========================================================================
  // 7. DUAL PROGRESSIVE HEAVY-LOAD COIL-OVER SHOCKS
  // =========================================================================
  const shockG = new THREE.Group();
  [-1, 1].forEach((side) => {
    const z = side * 0.108;
    const pTop: Vec3Tuple = [-0.47, 0.655, z];
    const pBot: Vec3Tuple = [-0.635, 0.33, z];
    shockG.add(createCoilShock(pTop, pBot, m.orangeAccent, m, false));

    const upperClevis = createBeveledBlock(0.036, 0.028, 0.032, 0.004, m.cncBillet, 0.002);
    upperClevis.position.set(pTop[0], pTop[1], side * 0.104);
    shockG.add(upperClevis);

    const lowerClevis = createBeveledBlock(0.036, 0.03, 0.032, 0.004, m.cncBillet, 0.002);
    lowerClevis.position.set(pBot[0], pBot[1] - 0.012, side * 0.105);
    shockG.add(lowerClevis);

    shockG.add(
      createStandardFastenerBolt({
        size: 'M8',
        pos: [pTop[0], pTop[1], side * 0.12],
        axis: [0, 0, side],
        lengthMm: 38,
        withWasher: true,
        withNylocNut: true,
        name: `m05_shock_upper_m8_${side > 0 ? 'r' : 'l'}`,
      }),
      createStandardFastenerBolt({
        size: 'M8',
        pos: [pBot[0], pBot[1] - 0.012, side * 0.121],
        axis: [0, 0, side],
        lengthMm: 38,
        withWasher: true,
        withNylocNut: true,
        name: `m05_shock_lower_m8_${side > 0 ? 'r' : 'l'}`,
      })
    );
  });

  ctx.registerPart(
    'm05_shocks',
    'Dual Heavy-Load Progressive Shocks',
    'Suspension',
    'Matched pair of heavy-duty cargo coil-over shocks with anodized orange preload collars and CNC billet mounting clevises.',
    shockG,
    [-0.26, 0.14, 0.2]
  );

  // =========================================================================
  // 8. DUAL-CROWN CNC UTILITY SUSPENSION FORK & FRONT HYDRAULIC BRAKE
  // =========================================================================
  const forkG = new THREE.Group();
  const forkDir = new THREE.Vector3(
    frontAxle[0] - upperForkCenter[0],
    frontAxle[1] - upperForkCenter[1],
    0
  );
  const forkAngle = Math.atan2(forkDir.x, -forkDir.y);

  // Full-length internal steerer column linking upper & lower CNC triple trees through headtube
  forkG.add(createTubeBetween([0.398, 0.965, 0], [0.508, 0.672, 0], 0.0155, m.steel, 10, false));

  // True Dual-Crown CNC Billet Triple Clamps (upper & lower, +32 mm fork offset!)
  [
    { p: [0.436, 0.906, 0] as Vec3Tuple, w: 0.088, h: 0.026, d: 0.236 },
    { p: [0.52, 0.686, 0] as Vec3Tuple, w: 0.094, h: 0.03, d: 0.24 },
  ].forEach(({ p, w, h, d }) => {
    const clamp = createBeveledBlock(w, h, d, 0.012, m.cncBillet, 0.004);
    clamp.position.set(p[0], p[1], p[2]);
    clamp.rotation.z = forkAngle;
    forkG.add(clamp);
  });

  // Dual-bore sleeved internal routing grommets on upper & lower fork triple-clamp crowns
  forkG.add(
    createInternalRoutingGrommet({
      pos: [0.431, 0.918, 0.055],
      normal: [-0.351, 0.936, 0],
      tangent: [0.936, 0.351, 0],
      boreCount: 2,
      withSleeve: true,
      label: 'm05_fork_upper_crown_grommet',
    }),
    createInternalRoutingGrommet({
      pos: [0.515, 0.7, -0.055],
      normal: [-0.351, 0.936, 0],
      tangent: [0.936, 0.351, 0],
      boreCount: 2,
      withSleeve: true,
      label: 'm05_fork_lower_crown_grommet',
    })
  );

  const forkBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
  const lerpPt = (a: Vec3Tuple, b: Vec3Tuple, t: number): Vec3Tuple => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
  const forkAxisQuat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, -1, 0),
    forkDir.clone().normalize()
  );

  [-forkHalfW, forkHalfW].forEach((z) => {
    const pTop: Vec3Tuple = [upperForkCenter[0], upperForkCenter[1], z];
    const pBot: Vec3Tuple = [frontAxle[0], frontAxle[1], z];
    const pWiper = lerpPt(pTop, pBot, 0.52);

    forkG.add(createTubeBetween(pTop, pWiper, 0.0185, m.chrome, 12, false));
    const topCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019, 0.019, 0.014, 10),
      m.orangeAccent
    );
    topCap.position.set(pTop[0], pTop[1] + 0.015, z);
    topCap.quaternion.copy(forkAxisQuat);
    forkG.add(topCap);

    forkG.add(createTubeBetween(pWiper, pBot, 0.023, m.matteBlack, 12, false));
    const wiper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0255, 0.0255, 0.024, 12),
      m.anodizedGunmetal
    );
    wiper.position.set(pWiper[0], pWiper[1], z);
    wiper.quaternion.copy(forkAxisQuat);
    forkG.add(wiper);

    // Side street-legal amber fork reflector inset on lower sliders
    const sideRefl = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.044, 0.005), m.amberReflector);
    const pRefl = lerpPt(pTop, pBot, 0.72);
    sideRefl.position.set(pRefl[0], pRefl[1], z > 0 ? z + 0.023 : z - 0.023);
    sideRefl.rotation.z = forkAngle;
    forkG.add(sideRefl);

    const lug = createBeveledBlock(0.044, 0.048, 0.026, 0.008, m.cncBillet, 0.003);
    lug.position.set(frontAxle[0], frontAxle[1], z);
    forkG.add(lug);

    forkBolts.push(
      { pos: [upperForkCenter[0] + 0.02, upperForkCenter[1], z], dir: [1, 0, 0] },
      { pos: [lowerForkCenter[0] + 0.022, lowerForkCenter[1], z], dir: [1, 0, 0] }
    );
  });

  // Sculpted forged lower slider brace arch clearing front fender crown (y = 0.634) cleanly
  const archBase = lerpPt(upperForkCenter, frontAxle, 0.44);
  forkG.add(
    createCurvedTube(
      [
        [archBase[0], archBase[1] - 0.042, -forkHalfW],
        [archBase[0] - 0.008, archBase[1] - 0.006, -0.068],
        [archBase[0] - 0.012, archBase[1] + 0.012, 0],
        [archBase[0] - 0.008, archBase[1] - 0.006, 0.068],
        [archBase[0], archBase[1] - 0.042, forkHalfW],
      ],
      0.011,
      m.anodizedGunmetal,
      14,
      7
    )
  );

  // Front post-mount hydraulic brake caliper straddling 180 mm rotor at z = -0.072 (r = 0.0825, upper quadrant)
  const fCalAngle = Math.PI * 0.56;
  const fCalR = 0.0825;
  const fCalRotZ = fCalAngle - Math.PI / 2;
  const fCalPos: Vec3Tuple = [
    frontAxle[0] + Math.cos(fCalAngle) * fCalR,
    frontAxle[1] + Math.sin(fCalAngle) * fCalR,
    rotorZ,
  ];
  const fCal = createHydraulicCaliper(m.anodizedGunmetal, m.cncBillet);
  fCal.position.set(fCalPos[0], fCalPos[1], fCalPos[2]);
  fCal.rotation.z = fCalRotZ;
  forkG.add(fCal);

  // Twin sintered copper-bronze front brake pads straddling the 180 mm rotor at z = rotorZ
  const fPads = createFrictionBrakePadPair({
    radius: discR,
    thickness: 0.004,
    padWidth: 0.024,
    angleRad: fCalAngle,
    sideZ: rotorZ,
    name: 'm05_front_brake_pads',
  });
  fPads.position.x = frontAxle[0];
  fPads.position.y = frontAxle[1];
  forkG.add(fPads);

  const fCalPlate = createBeveledBlock(0.052, 0.048, 0.014, 0.006, m.cncBillet, 0.002);
  fCalPlate.position.set(fCalPos[0] - 0.006, fCalPos[1] - 0.006, -0.09);
  forkG.add(fCalPlate);
  forkG.add(
    createStandardFastenerBolt({
      size: 'M5',
      pos: [fCalPos[0] - 0.016, fCalPos[1] - 0.012, -0.097],
      axis: [0, 0, -1],
      lengthMm: 22,
      withWasher: true,
      withNylocNut: true,
      name: 'm05_front_caliper_m5_rear',
    }),
    createStandardFastenerBolt({
      size: 'M5',
      pos: [fCalPos[0] + 0.006, fCalPos[1] - 0.016, -0.097],
      axis: [0, 0, -1],
      lengthMm: 22,
      withWasher: true,
      withNylocNut: true,
      name: 'm05_front_caliper_m5_fwd',
    })
  );
  forkG.add(
    createTubeBetween(
      [frontAxle[0] - 0.022, frontAxle[1] + 0.058, -forkHalfW],
      [fCalPos[0] - 0.004, fCalPos[1] - 0.004, -0.084],
      0.0085,
      m.cncBillet,
      8,
      false
    )
  );

  // Continuous clamped front hydraulic brake hose:
  // Exact handoff from cockpit [0.498, 0.705, -0.094] -> clamped down left fork leg -> exact caliper banjo above rotor crown!
  const fBanjoPos: Vec3Tuple = [
    fCalPos[0] + 0.013 * Math.cos(fCalRotZ) - 0.0245 * Math.sin(fCalRotZ),
    fCalPos[1] + 0.013 * Math.sin(fCalRotZ) + 0.0245 * Math.cos(fCalRotZ),
    rotorZ,
  ];
  forkG.add(
    createCableHarness(
      [
        [0.498, 0.705, -0.094],
        [0.556, 0.578, -0.116],
        [0.612, 0.456, -0.118],
        [fBanjoPos[0] - 0.018, fBanjoPos[1] + 0.026, -0.104],
        fBanjoPos,
      ],
      0.0038,
      m.matteBlack,
      [
        [0.556, 0.578, -0.116],
        [0.612, 0.456, -0.118],
      ],
      m.cncBillet
    )
  );

  forkG.add(createHardwareFasteners(forkBolts, 0.0042, 0.004, m.steel));

  const forkSteer = wrapPartSteerPivot(ctx, forkG, [0, 0, 0], headPivot, headAxis, 1, 'fork');
  registerLabelAnchor(ctx, {
    id: 'm05_fork_dualcrown',
    partId: 'm05_fork',
    label: 'Dual-Crown Cargo Suspension Fork',
    detail: 'CNC upper/lower triple clamps, 41 mm legs, brace arch & post-mount caliper.',
    category: 'Suspension',
    targetObject: forkSteer,
    localOffset: [0.58, 0.54, forkHalfW],
    leaderDir: [0.7, 0.4, 0.6],
  });

  ctx.registerPart(
    'm05_fork',
    'Dual-Crown Utility Suspension Fork',
    'Suspension',
    'Heavy-load dual-crown CNC billet triple-tree suspension fork with 41 mm telescopic legs, forged slider brace arch, billet dropouts, post-mount hydraulic caliper, and clamped brake hose.',
    forkG,
    [0.38, 0.14, 0],
    {
      m05_front_wheel: { maxSocketOverlap: 0.05, alignmentTolerance: 0.06, slideAxis: [1, 0, 0] },
      m05_bars: { maxSocketOverlap: 0.02, alignmentTolerance: 0.06, slideAxis: [0, 1, 0] },
    }
  );

  // =========================================================================
  // 9. REFINED 16" x 3.5" CAST SPLIT-5 STREET UTILITY WHEELS
  // =========================================================================
  const fwG = new THREE.Group();
  fwG.position.set(frontAxle[0], frontAxle[1], 0);
  const fwSpin = createFatWheel(
    {
      outerR: wheelOuterR,
      tubeR: wheelTubeR,
      rimColorMat: m.rimBlack,
      spokeStyle: 'split5_silver',
      treadStyle: 'street',
      hasMotor: false,
      discSide: -1,
      discR,
      partId: 'm05_front_wheel',
      labelCategory: 'Wheels',
      ctx,
    },
    m
  );
  fwG.add(fwSpin);
  const fBurnish = createSweptRotorBurnishOverlay({
    outerR: 0.086,
    innerR: 0.062,
    zOffset: 0.00215,
    name: 'm05_front_rotor_burnish',
  });
  fBurnish.position.z = rotorZ;
  fwSpin.add(fBurnish);
  [-1, 1].forEach((side) => {
    const fHubBrg = createPrecisionBallBearing({
      outerR: 0.023,
      innerR: 0.011,
      width: 0.006,
      sealColor: 0x1a1f26,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: `m05_front_hub_bearing_${side > 0 ? 'r' : 'l'}`,
    });
    fHubBrg.position.z = side * 0.063;
    fwG.add(fHubBrg);
    const fGrease = createGreaseFilmCollar({
      radius: 0.011,
      width: 0.012,
      color: 0x2b74b8,
      name: `m05_front_axle_grease_${side > 0 ? 'r' : 'l'}`,
    });
    fGrease.position.z = side * 0.082;
    fwG.add(fGrease);
    fwG.add(
      createOringSealRing({
        radius: 0.0225,
        tubeR: 0.0012,
        pos: [0, 0, side * 0.068],
        axis: [0, 0, side],
        name: `m05_front_hub_endcap_oring_${side > 0 ? 'r' : 'l'}`,
      })
    );
  });
  ctx.setFrontWheelSpin(fwSpin);
  wrapPartSteerPivot(ctx, fwG, frontAxle, headPivot, headAxis, 1, 'wheel');

  ctx.registerPart(
    'm05_front_wheel',
    '16" Cast Split-5 Utility Front Wheel',
    'Wheels',
    'Heavy-load 16" x 3.5" cast split-5 alloy wheel with machined silver rim pinstripe, grooved urban cargo street tread, and 180 mm 2-piece floating rotor.',
    fwG,
    [0.52, 0, 0]
  );

  const rwG = new THREE.Group();
  rwG.position.set(rearAxle[0], rearAxle[1], 0);
  const rwSpin = createFatWheel(
    {
      outerR: wheelOuterR,
      tubeR: wheelTubeR,
      rimColorMat: m.rimBlack,
      spokeStyle: 'split5_silver',
      treadStyle: 'street',
      hasMotor: true,
      showCassette: false,
      discSide: -1,
      discR,
      structuralBatteryHub: true,
      partId: 'm05_rear_wheel',
      labelCategory: 'Powertrain',
      ctx,
    },
    m
  );
  rwG.add(rwSpin);
  const rBurnish = createSweptRotorBurnishOverlay({
    outerR: 0.086,
    innerR: 0.062,
    zOffset: 0.00215,
    name: 'm05_rear_rotor_burnish',
  });
  rBurnish.position.z = rotorZ;
  rwSpin.add(rBurnish);
  [-1, 1].forEach((side) => {
    const rHubBrg = createPrecisionBallBearing({
      outerR: 0.023,
      innerR: 0.011,
      width: 0.006,
      sealColor: 0x1a1f26,
      showGrease: true,
      greaseColor: 0xc88b2e,
      name: `m05_rear_hub_bearing_${side > 0 ? 'r' : 'l'}`,
    });
    rHubBrg.position.z = side * 0.063;
    rwG.add(rHubBrg);
    const rGrease = createGreaseFilmCollar({
      radius: 0.011,
      width: 0.012,
      color: 0x2b74b8,
      name: `m05_rear_axle_grease_${side > 0 ? 'r' : 'l'}`,
    });
    rGrease.position.z = side * 0.082;
    rwG.add(rGrease);
    rwG.add(
      createOringSealRing({
        radius: 0.0225,
        tubeR: 0.0012,
        pos: [0, 0, side * 0.068],
        axis: [0, 0, side],
        name: `m05_rear_hub_endcap_oring_${side > 0 ? 'r' : 'l'}`,
      })
    );
  });
  ctx.setRearWheelSpin(rwSpin);

  ctx.registerPart(
    'm05_rear_wheel',
    '16" Direct-Drive Structural Hub Rear Wheel',
    'Powertrain',
    'Beltless 1000W direct-drive CF/Si structural hub motor inside a 16" x 3.5" street cargo tire with 180 mm floating brake rotor.',
    rwG,
    [-0.52, 0, 0]
  );

  // =========================================================================
  // 10. URBAN UTILITY COCKPIT: SWEPT BARS, CURVED LEVERS, MIRRORS & TFT DASH
  // =========================================================================
  const barG = new THREE.Group();

  const stemRiser = createBeveledBlock(0.056, 0.058, 0.088, 0.012, m.cncBillet, 0.004);
  stemRiser.position.set(0.408, 0.942, 0);
  barG.add(stemRiser);

  const barClamp = createBeveledBlock(0.044, 0.036, 0.112, 0.012, m.anodizedGunmetal, 0.004);
  barClamp.position.set(0.395, 0.968, 0);
  barG.add(barClamp);

  [-1, 1].forEach((side) => {
    barG.add(
      createCurvedTube(
        [
          [0.395, 0.968, side * 0.042],
          [0.335, 1.028, side * 0.165],
          [0.255, 1.055, side * 0.365],
        ],
        0.0145,
        m.frameBlack,
        14,
        8
      )
    );

    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0185, 0.0185, 0.128, 10),
      m.knurledGrip
    );
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0.255, 1.055, side * 0.312);
    barG.add(grip);

    const lockRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.01, 10),
      m.orangeAccent
    );
    lockRing.rotation.x = Math.PI / 2;
    lockRing.position.set(0.255, 1.055, side * 0.246);
    barG.add(lockRing);

    const masterCyl = createBeveledBlock(0.03, 0.022, 0.044, 0.005, m.anodizedGunmetal, 0.002);
    masterCyl.position.set(0.308, 1.058, side * 0.205);
    masterCyl.rotation.y = side * 0.22;
    barG.add(masterCyl);

    barG.add(
      createSculptedBrakeLever([0.322, 1.052, side * 0.205], side, m.cncBillet, m.anodizedGunmetal)
    );

    const pod = createBeveledBlock(0.03, 0.032, 0.026, 0.006, m.matteBlack, 0.002);
    pod.position.set(0.285, 1.052, side * 0.228);
    barG.add(pod);
    if (side > 0) {
      const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.012, 0.018), m.orangeAccent);
      paddle.position.set(0.268, 1.044, 0.236);
      barG.add(paddle);
    }

    // Sleek street-legal CNC bar-end utility mirror
    barG.add(
      createCurvedTube(
        [
          [0.255, 1.055, side * 0.368],
          [0.265, 1.095, side * 0.388],
          [0.28, 1.132, side * 0.376],
        ],
        0.0045,
        m.anodizedGunmetal,
        8,
        6
      )
    );
    const mirrorShell = createBeveledBlock(0.018, 0.068, 0.104, 0.022, m.matteBlack, 0.003);
    mirrorShell.position.set(0.284, 1.136, side * 0.355);
    mirrorShell.rotation.y = side * -0.25;
    barG.add(mirrorShell);

    const mirrorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.056, 0.09), m.chrome);
    mirrorGlass.position.set(0.275, 1.136, side * 0.353);
    mirrorGlass.rotation.y = side * -0.25;
    barG.add(mirrorGlass);
  });

  // Integrated angled 4.5" beveled TFT cockpit console + compact sculpted smoked brow cowl
  const dashBody = createBeveledBlock(0.036, 0.072, 0.114, 0.01, m.anodizedGunmetal, 0.003);
  dashBody.position.set(0.415, 1.016, 0);
  dashBody.rotation.z = -0.46;
  barG.add(dashBody);

  const dashGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.058, 0.096), m.lcdScreen);
  dashGlass.position.set(0.397, 1.024, 0);
  dashGlass.rotation.y = -Math.PI / 2;
  dashGlass.rotation.x = 0.46;
  barG.add(dashGlass);

  const browShape = new THREE.Shape();
  browShape.moveTo(-0.088, 0);
  browShape.lineTo(0.088, 0);
  browShape.lineTo(0.072, 0.092);
  browShape.quadraticCurveTo(0, 0.114, -0.072, 0.092);
  browShape.closePath();
  const browGeo = new THREE.ExtrudeGeometry(browShape, {
    depth: 0.005,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 1,
    curveSegments: 8,
  });
  browGeo.translate(0, 0, -0.0025);
  browGeo.rotateY(Math.PI / 2);
  const meterBrow = new THREE.Mesh(browGeo, m.smokedPolycarbonate);
  meterBrow.position.set(0.462, 0.968, 0);
  meterBrow.rotation.z = 0.68;
  barG.add(meterBrow);

  [-0.044, 0.044].forEach((z) => {
    barG.add(createTubeBetween([0.415, 0.978, z], [0.456, 0.976, z], 0.006, m.cncBillet, 6, false));
  });

  // Continuous clamped cockpit hydraulic brake hoses (zero floating stubs!)
  barG.add(
    createCableHarness(
      [
        [0.32, 1.052, -0.205],
        [0.365, 1.0, -0.14],
        [0.412, 0.92, -0.094],
        [0.465, 0.805, -0.094],
        [0.498, 0.705, -0.094],
      ],
      0.0038,
      m.matteBlack,
      [[0.412, 0.92, -0.094]],
      m.cncBillet
    )
  );
  barG.add(
    createCableHarness(
      [
        [0.32, 1.052, 0.205],
        [0.375, 0.995, 0.135],
        [0.425, 0.91, 0.036],
      ],
      0.0038,
      m.matteBlack,
      [[0.375, 0.995, 0.135]],
      m.cncBillet
    )
  );

  [-0.036, 0.036].forEach((sz) => {
    [-0.012, 0.012].forEach((sx) => {
      barG.add(
        createStandardFastenerBolt({
          size: 'M6',
          pos: [0.395 + sx, 0.986, sz],
          axis: [0, 1, 0],
          lengthMm: 22,
          withWasher: true,
          name: `m05_stem_clamp_m6_${sx < 0 ? 'r' : 'f'}_${sz < 0 ? 'l' : 'r'}`,
        })
      );
    });
  });
  [-0.044, 0.044].forEach((bz) => {
    barG.add(
      createStandardFastenerBolt({
        size: 'M5',
        pos: [0.458, 0.978, bz],
        axis: [1, 0, 0],
        lengthMm: 14,
        withWasher: true,
        name: `m05_meter_brow_m5_${bz < 0 ? 'l' : 'r'}`,
      })
    );
  });

  const barSteer = wrapPartSteerPivot(ctx, barG, [0, 0, 0], headPivot, headAxis, 1, 'bars');
  registerLabelAnchor(ctx, {
    id: 'm05_bars_cockpit',
    partId: 'm05_bars',
    label: 'Utility Cockpit, TFT Dash & Mirrors',
    detail: 'Swept 31.8 mm riser bars, curved CNC levers, 4.5" TFT console & bar-end mirrors.',
    category: 'Cockpit',
    targetObject: barSteer,
    localOffset: [0.415, 1.045, 0],
    leaderDir: [0.4, 0.9, 0.2],
  });

  ctx.registerPart(
    'm05_bars',
    'Utility Riser Cockpit, TFT Console & Mirrors',
    'Cockpit',
    'Swept 31.8 mm utility riser bars on a 4-bolt CNC stem with sculpted curved hydraulic levers, bar-end mirrors, angled 4.5" TFT cockpit display, smoked meter brow, and continuous routed hoses.',
    barG,
    [0.14, 0.42, 0]
  );

  // =========================================================================
  // 11. RACK-INTEGRATED TWIN-PROJECTOR LED HEADLAMP SHROUD & REAR TAIL BAR
  // =========================================================================
  const lightG = new THREE.Group();

  const hlExpG = new THREE.Group();
  lightG.add(hlExpG);
  registerSubgroupExplode(ctx, hlExpG, [0.44, 0.22, 0], 'macro');

  const hlShroud = createBeveledBlock(0.068, 0.056, 0.194, 0.014, m.satinFairingWhite, 0.005);
  hlShroud.position.set(0.896, 0.728, 0);
  hlExpG.add(hlShroud);

  const hlBezel = createBeveledBlock(0.016, 0.044, 0.174, 0.01, m.anodizedGunmetal, 0.002);
  hlBezel.position.set(0.926, 0.728, 0);
  hlExpG.add(hlBezel);

  const hlLensMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xffffff,
    emissiveIntensity: 0.3,
    roughness: 0.08,
  });
  [-0.044, 0.044].forEach((lz) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.011, 0.012, 12), m.chrome);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(0.931, 0.728, lz);
    hlExpG.add(cup);

    const proj = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.022, 0.056), hlLensMat);
    proj.position.set(0.935, 0.728, lz);
    hlExpG.add(proj);
    ctx.addHeadlightLens(proj);
  });

  const drlBar = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, 0.162), m.ledDiffuser);
  drlBar.position.set(0.936, 0.71, 0);
  hlExpG.add(drlBar);
  [-0.08, 0.08].forEach((dz) => {
    const drlSide = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.032, 0.006), m.ledDiffuser);
    drlSide.position.set(0.936, 0.726, dz);
    hlExpG.add(drlSide);

    const sig = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.012), m.amberReflector);
    sig.position.set(0.906, 0.728, dz > 0 ? 0.101 : -0.101);
    hlExpG.add(sig);

    hlExpG.add(
      createStandardFastenerBolt({
        size: 'M5',
        pos: [0.896, 0.728, dz > 0 ? 0.097 : -0.097],
        axis: [0, 0, dz > 0 ? 1 : -1],
        lengthMm: 14,
        withWasher: true,
        name: `m05_headlamp_m5_${dz > 0 ? 'r' : 'l'}`,
      })
    );
  });

  // Beam cone origin placed cleanly OUTSIDE front lens (x = 0.942 > 0.936)!
  attachHeadlightBeam(ctx, hlExpG, 0.942, 0.728, 0);

  const tlExpG = new THREE.Group();
  lightG.add(tlExpG);
  registerSubgroupExplode(ctx, tlExpG, [-0.44, 0.2, 0], 'macro');

  const tlHousing = createBeveledBlock(0.024, 0.032, 0.196, 0.008, m.anodizedGunmetal, 0.003);
  tlHousing.position.set(-0.946, 0.718, 0);
  tlExpG.add(tlHousing);

  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.35,
    roughness: 0.16,
  });
  const tlBar = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.016, 0.156), tlMat);
  tlBar.position.set(-0.956, 0.718, 0);
  tlExpG.add(tlBar);
  ctx.addTaillightLens(tlBar);

  [-0.088, 0.088].forEach((tz) => {
    const rSig = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.014, 0.016), m.amberReflector);
    rSig.position.set(-0.956, 0.718, tz);
    tlExpG.add(rSig);
  });

  [-0.042, 0.042].forEach((pz) => {
    tlExpG.add(
      createTubeBetween([-0.938, 0.712, pz], [-0.945, 0.648, pz], 0.006, m.frameBlack, 6, false),
      createStandardFastenerBolt({
        size: 'M5',
        pos: [-0.958, 0.64, pz],
        axis: [-0.97, 0.24, 0],
        lengthMm: 14,
        withWasher: true,
        withNylocNut: true,
        name: `m05_taillight_m5_${pz < 0 ? 'l' : 'r'}`,
      })
    );
  });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.095, 0.136), m.neutralPlateDark);
  plate.position.set(-0.954, 0.608, 0);
  plate.rotation.z = -0.24;
  tlExpG.add(plate);

  registerLabelAnchor(ctx, {
    id: 'm05_lights_part',
    partId: 'm05_lights',
    tier: 'part',
    label: 'Integrated LED Lighting System',
    category: 'Lighting',
    targetObject: hlExpG,
    localOffset: [0.935, 0.728, 0],
    leaderDir: [1, 0.2, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm05_lights_hl',
    partId: 'm05_lights',
    label: 'Rack-Nose Twin-Projector LED & U-DRL',
    detail: 'Frame-mounted twin LED optics tucked inside front rack nose shroud.',
    category: 'Lighting',
    targetObject: hlExpG,
    localOffset: [0.935, 0.728, 0],
    leaderDir: [0.9, 0.25, 0.3],
  });
  registerLabelAnchor(ctx, {
    id: 'm05_lights_tl',
    partId: 'm05_lights',
    label: 'Flush Rear Rack Brake Bar & Tag',
    detail: 'Wide horizontal LED tail/brake bar with amber signals & tucked tag plate.',
    category: 'Lighting',
    targetObject: tlExpG,
    localOffset: [-0.958, 0.718, 0],
    leaderDir: [-1, 0.2, 0],
  });

  ctx.registerPart(
    'm05_lights',
    'Integrated Rack-Nose LED Headlamp & Tail Bar',
    'Lighting',
    'Twin-projector LED headlamp with frosted U-DRL and amber turn signals integrated into the frame-mounted front rack nose shroud, paired with a wide flush rear rack LED brake bar and neutral tag plate.',
    lightG,
    [0, 0, 0]
  );

  // =========================================================================
  // 12. FRAME-MOUNTED FRONT RACK, REAR EURO-CRATE DECK & FULL MUDGUARDS
  // =========================================================================
  const rackG = new THREE.Group();

  // --- 12a. Frame-Mounted Non-Steered Modular Front Cargo Rack (280 x 310 mm) ---
  // True center-headtube twin-beam Y-yoke routing strictly at z = ±0.022 BETWEEN the ±0.098
  // fork stanchions up to x = 0.638 before branching outward to ±0.152 — guarantees >= 25 mm
  // 3D clearance to steered fork stanchions & triple clamps across full ±28° steering lock!
  const frontRackExpG = new THREE.Group();
  rackG.add(frontRackExpG);
  registerSubgroupExplode(ctx, frontRackExpG, [0.4, 0.24, 0], 'macro');

  const fRackY = 0.765;
  const fRackHalfZ = 0.152;
  const fRackX0 = 0.655;
  const fRackX1 = 0.935;

  [-1, 1].forEach((side) => {
    const z = side * fRackHalfZ;
    // Twin-beam central headtube truss arms exiting straight forward at z = ±0.018 (clear of ±28° stanchions by >=26 mm!)
    frontRackExpG.add(
      createTubeBetween(
        [0.492, 0.824, side * 0.018],
        [fRackX0, fRackY, side * 0.02],
        0.0095,
        m.frameBlack,
        8,
        false
      )
    );
    frontRackExpG.add(
      createTubeBetween(
        [0.504, 0.768, side * 0.018],
        [fRackX0 + 0.095, fRackY, side * 0.02],
        0.0085,
        m.frameBlack,
        8,
        false
      )
    );
    // Diagonal outrigger gussets branching well forward of fork lock envelope (x >= 0.655) out to ±0.152 rails
    frontRackExpG.add(
      createTubeBetween(
        [fRackX0, fRackY, side * 0.02],
        [fRackX0 + 0.11, fRackY, z],
        0.009,
        m.frameBlack,
        8,
        false
      )
    );

    // Outer perimeter side rail + raised 28 mm cargo retention rail hoop
    frontRackExpG.add(
      createTubeBetween([fRackX0, fRackY, z], [fRackX1, fRackY, z], 0.0095, m.frameBlack, 8, true)
    );
    frontRackExpG.add(
      createTubeBetween(
        [fRackX0 + 0.015, fRackY + 0.028, z],
        [fRackX1 - 0.015, fRackY + 0.028, z],
        0.007,
        m.anodizedGunmetal,
        8,
        true
      )
    );
    [fRackX0 + 0.015, fRackX1 - 0.015].forEach((px) => {
      frontRackExpG.add(
        createTubeBetween([px, fRackY, z], [px, fRackY + 0.028, z], 0.007, m.anodizedGunmetal, 6, false)
      );
    });
    const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.018, 6), m.orangeAccent);
    hook.rotation.x = Math.PI / 2;
    hook.position.set(0.795, fRackY - 0.004, side * (fRackHalfZ + 0.008));
    frontRackExpG.add(hook);

    // M6 thru-bolts securing front cargo rack twin-beam yoke onto headtube boss
    frontRackExpG.add(
      createStandardFastenerBolt({
        size: 'M6',
        pos: [0.514, 0.824, side * 0.018],
        axis: [0.94, 0.34, 0],
        lengthMm: 28,
        withWasher: true,
        withNylocNut: true,
        name: `m05_front_rack_yoke_m6_top_${side > 0 ? 'r' : 'l'}`,
      }),
      createStandardFastenerBolt({
        size: 'M6',
        pos: [0.52, 0.768, side * 0.018],
        axis: [0.94, 0.34, 0],
        lengthMm: 28,
        withWasher: true,
        withNylocNut: true,
        name: `m05_front_rack_yoke_m6_bot_${side > 0 ? 'r' : 'l'}`,
      })
    );
  });

  // Leading & trailing cross-rails + protective tubular headlamp bumper hoop
  frontRackExpG.add(
    createTubeBetween([fRackX0, fRackY, -fRackHalfZ], [fRackX0, fRackY, fRackHalfZ], 0.0095, m.frameBlack, 8, false)
  );
  frontRackExpG.add(
    createTubeBetween([fRackX1, fRackY, -fRackHalfZ], [fRackX1, fRackY, fRackHalfZ], 0.0095, m.frameBlack, 8, false)
  );
  frontRackExpG.add(
    createCurvedTube(
      [
        [0.88, fRackY, -0.125],
        [0.936, 0.706, -0.106],
        [0.948, 0.696, 0],
        [0.936, 0.706, 0.106],
        [0.88, fRackY, 0.125],
      ],
      0.0075,
      m.frameBlack,
      12,
      6
    )
  );

  // Slatted anodized-alloy front cargo deck slats
  for (let i = -2; i <= 2; i++) {
    const slat = createBeveledBlock(0.268, 0.009, 0.036, 0.004, m.anodizedGunmetal, 0.002);
    slat.position.set((fRackX0 + fRackX1) * 0.5, fRackY + 0.004, i * 0.056);
    frontRackExpG.add(slat);
  }

  // --- 12b. Heavy-Duty Rear Euro-Crate Modular Cargo Platform (425 x 290 mm) ---
  const rearRackExpG = new THREE.Group();
  rackG.add(rearRackExpG);
  registerSubgroupExplode(ctx, rearRackExpG, [-0.42, 0.22, 0], 'macro');

  const rRackY = 0.722;
  const rRackHalfZ = 0.142;
  const rRackX0 = -0.52;
  const rRackX1 = -0.94;

  [-1, 1].forEach((side) => {
    const z = side * rRackHalfZ;
    rearRackExpG.add(
      createTubeBetween([rRackX0, rRackY, z], [rRackX1, rRackY, z], 0.01, m.frameBlack, 8, true)
    );
    [-0.55, -0.84].forEach((mx) => {
      rearRackExpG.add(
        createTubeBetween([mx, 0.706, side * 0.094], [mx, rRackY, z], 0.009, m.frameBlack, 6, false),
        createStandardFastenerBolt({
          size: 'M6',
          pos: [mx, rRackY + 0.009, z],
          axis: [0, 1, 0],
          lengthMm: 24,
          withWasher: true,
          withNylocNut: true,
          name: `m05_rear_rack_m6_${mx < -0.7 ? 'rear' : 'fwd'}_${side > 0 ? 'r' : 'l'}`,
        })
      );
    });
    rearRackExpG.add(
      createTubeBetween([-0.48, 0.655, side * 0.102], [-0.88, rRackY, z], 0.0085, m.frameBlack, 6, false)
    );
    rearRackExpG.add(
      createCurvedTube(
        [
          [-0.58, rRackY, z],
          [-0.6, 0.625, side * 0.146],
          [-0.86, 0.625, side * 0.146],
          [-0.9, rRackY, z],
        ],
        0.0075,
        m.anodizedGunmetal,
        10,
        6
      )
    );
    [-0.62, -0.84].forEach((hx) => {
      const cleat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.005, 0.005, 0.016, 6),
        m.orangeAccent
      );
      cleat.rotation.x = Math.PI / 2;
      cleat.position.set(hx, rRackY - 0.004, side * (rRackHalfZ + 0.008));
      rearRackExpG.add(cleat);
    });
  });

  rearRackExpG.add(
    createTubeBetween([rRackX0, rRackY, -rRackHalfZ], [rRackX0, rRackY, rRackHalfZ], 0.01, m.frameBlack, 8, false)
  );
  rearRackExpG.add(
    createTubeBetween([rRackX1, rRackY, -rRackHalfZ], [rRackX1, rRackY, rRackHalfZ], 0.01, m.frameBlack, 8, false)
  );
  for (let i = -2; i <= 2; i++) {
    const slat = createBeveledBlock(0.405, 0.01, 0.036, 0.004, m.anodizedGunmetal, 0.002);
    slat.position.set((rRackX0 + rRackX1) * 0.5, rRackY + 0.004, i * 0.052);
    rearRackExpG.add(slat);
  }

  // --- 12c. Sculpted Thin 6 mm Full-Coverage Front & Rear Mudguards ---
  const fenderR = 0.326;
  const fenderW = 0.132;
  const fenderThick = 0.006;

  const ffExpG = new THREE.Group();
  const frontFenderSteer = new THREE.Group();
  ffExpG.add(frontFenderSteer);
  rackG.add(ffExpG);
  registerSteerableSubgroup(ctx, frontFenderSteer, headPivot, headAxis, 1, 'fork');
  registerSubgroupExplode(ctx, ffExpG, [0.44, 0.18, 0], 'macro');

  frontFenderSteer.add(
    createFenderArc(
      frontAxle[0],
      frontAxle[1],
      fenderR,
      fenderW,
      (42 * Math.PI) / 180,
      (155 * Math.PI) / 180,
      m.matteBlack,
      fenderThick
    )
  );

  const fCrownAng = (104 * Math.PI) / 180;
  frontFenderSteer.add(
    createTubeBetween(
      [archBase[0] - 0.01, archBase[1] + 0.008, 0],
      [frontAxle[0] + fenderR * Math.cos(fCrownAng), frontAxle[1] + fenderR * Math.sin(fCrownAng), 0],
      0.007,
      m.anodizedGunmetal,
      6,
      false
    ),
    createStandardFastenerBolt({
      size: 'M5',
      pos: [
        frontAxle[0] + (fenderR + 0.004) * Math.cos(fCrownAng),
        frontAxle[1] + (fenderR + 0.004) * Math.sin(fCrownAng),
        0,
      ],
      axis: [Math.cos(fCrownAng), Math.sin(fCrownAng), 0],
      lengthMm: 14,
      withWasher: true,
      name: 'm05_front_fender_crown_m5',
    })
  );
  [-1, 1].forEach((side) => {
    const fTailAng = (146 * Math.PI) / 180;
    frontFenderSteer.add(
      createCurvedTube(
        [
          [frontAxle[0] - 0.016, frontAxle[1] + 0.032, side * (forkHalfW + 0.01)],
          [frontAxle[0] - 0.15, frontAxle[1] + 0.102, side * 0.1],
          [
            frontAxle[0] + (fenderR + 0.005) * Math.cos(fTailAng),
            frontAxle[1] + (fenderR + 0.005) * Math.sin(fTailAng),
            side * 0.068,
          ],
        ],
        0.0028,
        m.anodizedGunmetal,
        8,
        5
      ),
      createStandardFastenerBolt({
        size: 'M5',
        pos: [frontAxle[0] - 0.016, frontAxle[1] + 0.032, side * (forkHalfW + 0.013)],
        axis: [0, 0, side],
        lengthMm: 16,
        withWasher: true,
        name: `m05_front_fender_stay_m5_${side > 0 ? 'r' : 'l'}`,
      })
    );
  });

  rearRackExpG.add(
    createFenderArc(
      rearAxle[0],
      rearAxle[1],
      fenderR,
      fenderW,
      (28 * Math.PI) / 180,
      (155 * Math.PI) / 180,
      m.matteBlack,
      fenderThick
    )
  );
  [-1, 1].forEach((side) => {
    const rTailAng = (144 * Math.PI) / 180;
    rearRackExpG.add(
      createCurvedTube(
        [
          [rearAxle[0], rearAxle[1], side * 0.104],
          [rearAxle[0] - 0.14, rearAxle[1] + 0.09, side * 0.098],
          [
            rearAxle[0] + fenderR * Math.cos(rTailAng),
            rearAxle[1] + fenderR * Math.sin(rTailAng),
            side * 0.064,
          ],
        ],
        0.005,
        m.anodizedGunmetal,
        8,
        5
      ),
      createStandardFastenerBolt({
        size: 'M5',
        pos: [rearAxle[0], rearAxle[1], side * 0.118],
        axis: [0, 0, side],
        lengthMm: 16,
        withWasher: true,
        name: `m05_rear_fender_stay_m5_${side > 0 ? 'r' : 'l'}`,
      })
    );
    const rTopAng = (96 * Math.PI) / 180;
    rearRackExpG.add(
      createTubeBetween(
        [-0.71, rRackY, side * 0.088],
        [
          rearAxle[0] + fenderR * Math.cos(rTopAng),
          rearAxle[1] + fenderR * Math.sin(rTopAng),
          side * 0.062,
        ],
        0.0055,
        m.anodizedGunmetal,
        6,
        false
      ),
      createStandardFastenerBolt({
        size: 'M5',
        pos: [
          rearAxle[0] + (fenderR + 0.004) * Math.cos(rTopAng),
          rearAxle[1] + (fenderR + 0.004) * Math.sin(rTopAng),
          side * 0.062,
        ],
        axis: [Math.cos(rTopAng), Math.sin(rTopAng), 0],
        lengthMm: 14,
        withWasher: true,
        name: `m05_rear_fender_arch_m5_${side > 0 ? 'r' : 'l'}`,
      })
    );
  });

  registerLabelAnchor(ctx, {
    id: 'm05_rack_part',
    partId: 'm05_cargo_rack',
    tier: 'part',
    label: 'Modular Front & Rear Cargo Racks',
    category: 'Accessories',
    targetObject: rearRackExpG,
    localOffset: [-0.74, rRackY + 0.015, 0],
    leaderDir: [-0.7, 0.7, 0],
  });
  registerLabelAnchor(ctx, {
    id: 'm05_rack_front',
    partId: 'm05_cargo_rack',
    label: 'Frame-Mounted Front Cargo Rack',
    detail: '280 x 310 mm non-steered slatted front deck bolted to headtube.',
    category: 'Accessories',
    targetObject: frontRackExpG,
    localOffset: [0.795, fRackY + 0.025, 0],
    leaderDir: [0.7, 0.7, 0.2],
  });
  registerLabelAnchor(ctx, {
    id: 'm05_rack_rear',
    partId: 'm05_cargo_rack',
    label: 'Rear Euro-Crate Platform & Mudguards',
    detail: '425 x 290 mm slatted rear utility deck, side bag hoops & 6 mm fenders.',
    category: 'Accessories',
    targetObject: rearRackExpG,
    localOffset: [-0.78, rRackY + 0.015, 0],
    leaderDir: [-0.8, 0.6, 0],
  });

  ctx.registerPart(
    'm05_cargo_rack',
    'Modular Front & Rear Cargo Racks & Fenders',
    'Accessories',
    'Frame-mounted non-steered 280 x 310 mm slatted front cargo rack with headlamp bumper hoop, heavy-duty 425 x 290 mm rear Euro-crate platform with pannier rails, and thin 6 mm full-coverage mudguards.',
    rackG,
    [0, 0, 0]
  );
}
