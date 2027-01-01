import * as THREE from 'three';
import {
  buildSprocketGeometry,
  createDiscBrake,
  registerLabelAnchor,
  smoothstep01,
  type BuildContext,
  type FatWheelOptions,
  type WheelViewState,
} from './geometryHelpers';
import type { PartCategory } from '../types/studio';
import type { StudioMaterialLibrary } from './materials';

/**
 * Closed rectangular ring revolved around the Z axis (wheel axle) via LatheGeometry.
 * Lean triangle footprint keeps all 9 bikes safely under phone-edge 85k tris.
 */
function makeRingLathe(rIn: number, rOut: number, depth: number, segs = 24): THREE.LatheGeometry {
  const hd = depth * 0.5;
  const pts = [
    new THREE.Vector2(rIn, -hd),
    new THREE.Vector2(rOut, -hd),
    new THREE.Vector2(rOut, hd),
    new THREE.Vector2(rIn, hd),
    new THREE.Vector2(rIn, -hd),
  ];
  const geo = new THREE.LatheGeometry(pts, segs);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a lean sculpted tapered monocoque carbon-fiber spoke blade along +X
 * with smooth curved hub-root and rim-seat fillets (zero square butt gaps!).
 */
function createBikeSpokeGeo(
  rStart: number,
  rEnd: number,
  halfWHub: number,
  halfWMid: number,
  halfWRim: number,
  depth: number
): THREE.ExtrudeGeometry {
  const span = Math.max(0.01, rEnd - rStart);
  const r1 = rStart + span * 0.22;
  const r2 = rEnd - span * 0.2;

  const shape = new THREE.Shape();
  shape.moveTo(rStart, -halfWHub);
  shape.quadraticCurveTo(rStart + span * 0.09, -halfWHub * 0.9, r1, -halfWMid);
  shape.lineTo(r2, -halfWMid * 0.9);
  shape.quadraticCurveTo(rEnd - span * 0.08, -halfWRim * 0.86, rEnd, -halfWRim);
  shape.lineTo(rEnd, halfWRim);
  shape.quadraticCurveTo(rEnd - span * 0.08, halfWRim * 0.86, r2, halfWMid * 0.9);
  shape.lineTo(r1, halfWMid);
  shape.quadraticCurveTo(rStart + span * 0.09, halfWHub * 0.9, rStart, halfWHub);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 3,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Bike-Mounted CF/Si Structural Battery Hub Motor / All-Battery Wheel.
 * - Closed box-section 2×2 carbon-fiber monocoque rim sealing the 3-layer solid-state battery
 *   stack and hub core by default (`Explode = 0%`, `Cutaway = OFF`).
 * - 6 sculpted filleted aero-blade CF spokes on unified `i * 60°` angles aligned 1:1 with the
 *   cathode collector tabs, with internal copper busbars hidden until Cutaway or Explode.
 * - Recessed smoked-ruby COB LED channels strictly obeying the `Lights` toggle (zero glare when OFF).
 * - Independent 90° quarter-section stepped cutaway when `wheelCenterWorld` is supplied (e.g. Cruiser front wheel).
 */
export function createStructuralBatteryHubWheel(
  opts: FatWheelOptions,
  m: StudioMaterialLibrary,
  ctx?: BuildContext
): THREE.Group {
  const {
    outerR = 0.33,
    tubeR = 0.068,
    treadStyle = 'street',
    discSide = -1,
    discR = 0.11,
    showCassette = true,
    structuralBatteryMode = 'hub_motor',
    wheelCenterWorld,
    partId,
    labelCategory,
  } = opts;
  const isBatteryOnly = structuralBatteryMode === 'battery_only';

  const spinG = new THREE.Group();
  const tireLayerG = new THREE.Group();
  const rimLayerG = new THREE.Group();
  const rotorLayerG = new THREE.Group();
  const cassetteLayerG = new THREE.Group();
  spinG.add(tireLayerG, rimLayerG, rotorLayerG, cassetteLayerG);

  // Exact radial proportions scaled to this bike wheel's outerR (minY === -outerR)
  const S = outerR / 3.245;
  const crownInset = treadStyle === 'street' ? 0.0025 : 0.0055;
  const crownR = outerR - crownInset;
  const rimOuterR = 2.7 * S;
  const hw = Math.min(tubeR * 0.72, 0.46 * S);
  const tireHalfW = Math.min(tubeR * 0.96, 0.55 * S);

  const anodeOut = 2.57 * S;
  const anodeIn = (isBatteryOnly ? 2.435 : 2.515) * S;
  const elecOut = (isBatteryOnly ? 2.43 : 2.512) * S;
  const elecIn = (isBatteryOnly ? 2.305 : 2.454) * S;
  const cathOut = (isBatteryOnly ? 2.3 : 2.45) * S;
  const cathIn = (isBatteryOnly ? 2.165 : 2.388) * S;
  const rimLinerIn = cathIn - 0.052 * S; // Sealed carbon-fiber inner rim wall
  const ledR = rimLinerIn - 0.006 * S;
  const hubOuterR = (isBatteryOnly ? 0.88 : 0.58) * S;
  const hubInnerR = (isBatteryOnly ? 0.78 : 0.49) * S;
  const cheekZ = hw * (isBatteryOnly ? 0.99 : 0.96);
  const rimBatteryAxial = hw * (isBatteryOnly ? 1.7 : 1.6); // Safely sealed inside ±cheekZ!
  const hubBarrelAxial = hw * (isBatteryOnly ? 2.38 : 2.15);

  // Build 90° quarter-section clipping planes (per-wheel independent planes if wheelCenterWorld is supplied)
  const makeQuarterPlanes = (cx: number, cy: number, offset = 0): THREE.Plane[] => [
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0).setFromNormalAndCoplanarPoint(
      new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(cx + offset, cy, 0)
    ),
    new THREE.Plane(new THREE.Vector3(0, -1, 0), 0).setFromNormalAndCoplanarPoint(
      new THREE.Vector3(0, -1, 0),
      new THREE.Vector3(cx, cy + offset, 0)
    ),
  ];

  const outerClipPlanes = wheelCenterWorld
    ? makeQuarterPlanes(wheelCenterWorld[0], wheelCenterWorld[1], -0.008)
    : ctx?.cutawayPlanes ?? (ctx?.cutawayPlane ? [ctx.cutawayPlane] : []);
  const useQuarterCut = outerClipPlanes.length >= 2;
  const stepPlanesA = wheelCenterWorld
    ? makeQuarterPlanes(wheelCenterWorld[0], wheelCenterWorld[1], 0.022)
    : ctx?.cutawaySteppedPlanes?.[0] ?? outerClipPlanes;
  const stepPlanesB = wheelCenterWorld
    ? makeQuarterPlanes(wheelCenterWorld[0], wheelCenterWorld[1], 0.05)
    : ctx?.cutawaySteppedPlanes?.[1] ?? outerClipPlanes;

  const tireCutMat = m.tireRubber.clone();
  tireCutMat.clippingPlanes = outerClipPlanes;
  tireCutMat.clipIntersection = useQuarterCut;
  tireCutMat.clipShadows = true;
  tireCutMat.side = THREE.DoubleSide;

  const cfMat = m.carbonTwill.clone();
  cfMat.color.setHex(0x8c96a6);
  cfMat.roughness = 0.32;
  cfMat.metalness = 0.28;
  cfMat.clearcoat = 0.7;
  cfMat.clippingPlanes = outerClipPlanes;
  cfMat.clipIntersection = useQuarterCut;
  cfMat.clipShadows = true;
  cfMat.side = THREE.DoubleSide;

  const cfDarkMat = m.carbonTwill.clone();
  cfDarkMat.color.setHex(0x4b5360);
  cfDarkMat.roughness = 0.4;
  cfDarkMat.metalness = 0.3;
  cfDarkMat.clippingPlanes = outerClipPlanes;
  cfDarkMat.clipIntersection = useQuarterCut;
  cfDarkMat.clipShadows = true;
  cfDarkMat.side = THREE.DoubleSide;

  const anodeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.68,
    roughness: 0.28,
    emissive: 0x78350f,
    emissiveIntensity: 0.12,
    clippingPlanes: stepPlanesA,
    clipIntersection: useQuarterCut,
    clipShadows: true,
    side: THREE.DoubleSide,
  });

  const electrolyteMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    metalness: 0.1,
    roughness: 0.16,
    transparent: true,
    opacity: 0.86,
    emissive: 0x0284c7,
    emissiveIntensity: 0.16,
    clippingPlanes: stepPlanesB,
    clipIntersection: useQuarterCut,
    clipShadows: true,
    side: THREE.DoubleSide,
  });

  const cathodeMat = m.carbonTwill.clone();
  cathodeMat.color.setHex(0x6366f1);
  cathodeMat.roughness = 0.34;
  cathodeMat.metalness = 0.42;
  cathodeMat.side = THREE.DoubleSide;

  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.38,
    metalness: 0.22,
    clippingPlanes: outerClipPlanes,
    clipIntersection: useQuarterCut,
    side: THREE.DoubleSide,
  });

  // Switchable smoked-ruby recessed COB LED diffuser (stealth dark when Lights = OFF!)
  const ledDiffuserMat = new THREE.MeshStandardMaterial({
    color: 0x261216,
    roughness: 0.24,
    metalness: 0.16,
    emissive: 0xff1628,
    emissiveIntensity: 0,
    clippingPlanes: outerClipPlanes,
    clipIntersection: useQuarterCut,
    side: THREE.DoubleSide,
  });
  const ledHotMat = new THREE.MeshBasicMaterial({
    color: 0xffdfe2,
    side: THREE.DoubleSide,
    clippingPlanes: outerClipPlanes,
    clipIntersection: useQuarterCut,
  });
  const ledHaloMat = new THREE.MeshBasicMaterial({
    color: 0xff0f28,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    clippingPlanes: outerClipPlanes,
    clipIntersection: useQuarterCut,
  });

  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'ZYX';

  // =========================================================================
  // 1. Sleek Tire Carcass, Tread & Dual Amber Sidewall Pinstripes
  // =========================================================================
  const tireProfile: THREE.Vector2[] = [
    new THREE.Vector2(2.6 * S, -hw * 0.88),
    new THREE.Vector2(2.64 * S, -hw * 0.96),
    new THREE.Vector2(2.74 * S, -tireHalfW * 0.95),
    new THREE.Vector2(2.86 * S, -tireHalfW * 1.02), // molded sidewall scuff rib
    new THREE.Vector2(2.94 * S, -tireHalfW),
    new THREE.Vector2(3.12 * S, -tireHalfW * 0.84),
    new THREE.Vector2(crownR - 0.002, -tireHalfW * 0.42),
    new THREE.Vector2(crownR, 0),
    new THREE.Vector2(crownR - 0.002, tireHalfW * 0.42),
    new THREE.Vector2(3.12 * S, tireHalfW * 0.84),
    new THREE.Vector2(2.94 * S, tireHalfW),
    new THREE.Vector2(2.86 * S, tireHalfW * 1.02),
    new THREE.Vector2(2.74 * S, tireHalfW * 0.95),
    new THREE.Vector2(2.64 * S, hw * 0.96),
    new THREE.Vector2(2.6 * S, hw * 0.88),
    new THREE.Vector2(2.6 * S, -hw * 0.88),
  ];
  const tireGeo = new THREE.LatheGeometry(tireProfile, 26);
  tireGeo.rotateX(Math.PI / 2);
  tireGeo.computeVertexNormals();
  const tire = new THREE.Mesh(tireGeo, tireCutMat);
  tire.castShadow = true;
  tire.receiveShadow = true;
  tireLayerG.add(tire);

  [-tireHalfW * 0.97, tireHalfW * 0.97].forEach((zSide) => {
    const pin = new THREE.Mesh(new THREE.TorusGeometry(2.88 * S, 0.014 * S, 4, 24), stripeMat);
    pin.position.z = zSide;
    pin.userData.isNonSolidHelper = true;
    tireLayerG.add(pin);
  });

  if (treadStyle === 'knobby' || treadStyle === 'mx_knobby') {
    const rowCount = treadStyle === 'mx_knobby' ? 28 : 24;
    const lugH = 0.085 * S;
    const lugGeo = new THREE.BoxGeometry(lugH, 0.17 * S, tireHalfW * 0.44);
    const treadInst = new THREE.InstancedMesh(lugGeo, tireCutMat, rowCount * 3);
    treadInst.castShadow = true;
    treadInst.userData.isNonSolidHelper = true;
    let idx = 0;
    const centerR = outerR - lugH * 0.5;
    const shoulderR = crownR - lugH * 0.8;
    for (let i = 0; i < rowCount; i++) {
      const a = (i / rowCount) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * centerR, Math.sin(a) * centerR, (i % 2 === 0 ? 1 : -1) * tireHalfW * 0.09);
      dummy.rotation.set(0, i % 2 === 0 ? 0.24 : -0.24, a);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      treadInst.setMatrixAt(idx++, dummy.matrix);
      [-1, 1].forEach((side) => {
        const as = a + (side * 0.5 * Math.PI * 2) / rowCount;
        dummy.position.set(Math.cos(as) * shoulderR, Math.sin(as) * shoulderR, side * tireHalfW * 0.62);
        dummy.rotation.set(side * 0.16, -side * 0.35, as);
        dummy.scale.set(0.95, 0.88, 0.72);
        dummy.updateMatrix();
        treadInst.setMatrixAt(idx++, dummy.matrix);
      });
    }
    treadInst.instanceMatrix.needsUpdate = true;
    treadInst.computeBoundingSphere();
    tireLayerG.add(treadInst);
  } else {
    const chevronCount = 24;
    const ribGeo = new THREE.BoxGeometry(0.0028, 0.0065, tireHalfW * 0.42);
    const ribInst = new THREE.InstancedMesh(ribGeo, tireCutMat, chevronCount * 2);
    ribInst.userData.isNonSolidHelper = true;
    let idx = 0;
    const ribR = crownR - 0.002;
    for (let i = 0; i < chevronCount; i++) {
      const a = (i / chevronCount) * Math.PI * 2;
      [-1, 1].forEach((side) => {
        const as = a + side * 0.015;
        dummy.position.set(Math.cos(as) * ribR, Math.sin(as) * ribR, side * tireHalfW * 0.34);
        dummy.rotation.set(side * 0.42, -side * 0.14, as);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        ribInst.setMatrixAt(idx++, dummy.matrix);
      });
    }
    ribInst.instanceMatrix.needsUpdate = true;
    ribInst.computeBoundingSphere();
    tireLayerG.add(ribInst);
  }

  // =========================================================================
  // 2. Closed Box-Section Carbon-Fiber Monocoque Rim (Seals Battery Stack!)
  // =========================================================================
  const rimProfile = [
    new THREE.Vector2(rimLinerIn, -cheekZ * 0.94),
    new THREE.Vector2(rimLinerIn + 0.025 * S, -cheekZ),
    new THREE.Vector2(2.6 * S, -cheekZ),
    new THREE.Vector2(rimOuterR, -hw),
    new THREE.Vector2(rimOuterR, -hw * 0.89),
    new THREE.Vector2(2.61 * S, -hw * 0.86),
    new THREE.Vector2(2.58 * S, 0),
    new THREE.Vector2(2.61 * S, hw * 0.86),
    new THREE.Vector2(rimOuterR, hw * 0.89),
    new THREE.Vector2(rimOuterR, hw),
    new THREE.Vector2(2.6 * S, cheekZ),
    new THREE.Vector2(rimLinerIn + 0.025 * S, cheekZ),
    new THREE.Vector2(rimLinerIn, cheekZ * 0.94),
    new THREE.Vector2(rimLinerIn, -cheekZ * 0.94),
  ];
  const rimGeo = new THREE.LatheGeometry(rimProfile, 26);
  rimGeo.rotateX(Math.PI / 2);
  rimGeo.computeVertexNormals();
  const rim = new THREE.Mesh(rimGeo, cfMat);
  rim.castShadow = true;
  rim.receiveShadow = true;
  rimLayerG.add(rim);

  // Brass valve stem + threaded knurled alloy locknut centered cleanly at 270° (-Y)
  const valveStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.023 * S, 0.027 * S, 0.2 * S, 6),
    m.copperAnodized
  );
  valveStem.position.set(0, -(rimLinerIn - 0.1 * S), 0);
  valveStem.userData.isNonSolidHelper = true;
  rimLayerG.add(valveStem);

  const valveLocknut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048 * S, 0.048 * S, 0.026 * S, 6),
    m.cncBillet
  );
  valveLocknut.position.set(0, -(rimLinerIn - 0.015 * S), 0);
  valveLocknut.userData.isNonSolidHelper = true;
  rimLayerG.add(valveLocknut);

  // =========================================================================
  // 3. Rim-Wall 3-Layer Structural Battery Stack (SEALED / HIDDEN BY DEFAULT!)
  // =========================================================================
  const anodeGroup = new THREE.Group();
  anodeGroup.visible = false;
  const anodeRing = new THREE.Mesh(makeRingLathe(anodeIn, anodeOut, rimBatteryAxial, 22), anodeMat);
  anodeRing.castShadow = true;
  anodeGroup.add(anodeRing);
  spinG.add(anodeGroup);

  const electrolyteGroup = new THREE.Group();
  electrolyteGroup.visible = false;
  const elecRing = new THREE.Mesh(makeRingLathe(elecIn, elecOut, rimBatteryAxial * 0.97, 22), electrolyteMat);
  elecRing.userData.isNonSolidHelper = true;
  electrolyteGroup.add(elecRing);
  spinG.add(electrolyteGroup);

  const cathodeGroup = new THREE.Group();
  cathodeGroup.visible = false;
  const cathRing = new THREE.Mesh(makeRingLathe(cathIn, cathOut, rimBatteryAxial, 22), cathodeMat);
  cathRing.castShadow = true;
  cathodeGroup.add(cathRing);

  // 6 copper radial collector tabs aligned EXACTLY at i * 60° (matching all 6 spokes!)
  const tabGeo = new THREE.BoxGeometry(0.085 * S, 0.085 * S, (isBatteryOnly ? 0.18 : 0.14) * S);
  const tabInst = new THREE.InstancedMesh(tabGeo, m.copperBusbar, 6);
  tabInst.userData.isNonSolidHelper = true;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const tabR = cathIn - 0.008 * S;
    dummy.position.set(Math.cos(a) * tabR, Math.sin(a) * tabR, 0);
    dummy.rotation.set(0, 0, a);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    tabInst.setMatrixAt(i, dummy.matrix);
  }
  tabInst.instanceMatrix.needsUpdate = true;
  tabInst.computeBoundingSphere();
  cathodeGroup.add(tabInst);
  spinG.add(cathodeGroup);

  // =========================================================================
  // 4. Dual Recessed Inner-Rim Smoked COB LED Channels (OBEYS `Lights` TOGGLE!)
  // =========================================================================
  const hotRings: THREE.Mesh[] = [];
  const haloRings: THREE.Mesh[] = [];
  const buildLedHalo = (zPos: number) => {
    const g = new THREE.Group();
    g.position.z = zPos;

    const diffuser = new THREE.Mesh(new THREE.TorusGeometry(ledR, 0.018 * S, 5, 22), ledDiffuserMat);
    diffuser.userData.isNonSolidHelper = true;
    g.add(diffuser);

    const hot = new THREE.Mesh(new THREE.TorusGeometry(ledR - 0.005 * S, 0.008 * S, 4, 22), ledHotMat);
    hot.visible = false;
    hot.userData.isNonSolidHelper = true;
    g.add(hot);
    hotRings.push(hot);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(ledR - 0.003 * S, 0.026 * S, 4, 20), ledHaloMat);
    halo.visible = false;
    halo.userData.isNonSolidHelper = true;
    g.add(halo);
    haloRings.push(halo);
    return g;
  };
  const ledZ = cheekZ * 0.8;
  const ledLeftGroup = buildLedHalo(-ledZ);
  const ledRightGroup = buildLedHalo(ledZ);
  spinG.add(ledLeftGroup, ledRightGroup);

  // =========================================================================
  // 5. 6 Sculpted Filleted Monocoque CF Spokes (i * 60°) + Enclosed Copper Busbars
  // =========================================================================
  const spokeStartR = hubOuterR - 0.04 * S;
  const spokeEndR = rimLinerIn + 0.032 * S;
  const spokeLen = Math.max(0.35 * S, spokeEndR - spokeStartR);
  const spokeMidR = (spokeStartR + spokeEndR) * 0.5;
  const spokeDepth = (isBatteryOnly ? 0.28 : 0.23) * S;

  const spokeGeo = createBikeSpokeGeo(
    spokeStartR,
    spokeEndR,
    (isBatteryOnly ? 0.19 : 0.165) * S,
    (isBatteryOnly ? 0.095 : 0.082) * S,
    (isBatteryOnly ? 0.175 : 0.155) * S,
    spokeDepth
  );

  // Continuous molded carbon hub-spider collar seamlessly joining all 6 spokes onto the hub barrel
  const spiderCollar = new THREE.Mesh(
    makeRingLathe(hubOuterR - 0.02 * S, hubOuterR + 0.085 * S, spokeDepth * 1.12, 22),
    cfMat
  );
  spiderCollar.castShadow = true;
  spinG.add(spiderCollar);

  const busGeo = new THREE.BoxGeometry(spokeLen, (isBatteryOnly ? 0.052 : 0.038) * S, (isBatteryOnly ? 0.1 : 0.075) * S);
  const busInst = new THREE.InstancedMesh(busGeo, m.copperBusbar, 6);
  busInst.userData.isNonSolidHelper = true;
  busInst.visible = false; // Enclosed inside CF spoke core until Cutaway or Explode!

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spokeMesh = new THREE.Mesh(spokeGeo, cfMat);
    spokeMesh.rotation.z = a;
    spokeMesh.castShadow = true;
    spokeMesh.receiveShadow = true;
    spinG.add(spokeMesh);

    dummy.position.set(Math.cos(a) * spokeMidR, Math.sin(a) * spokeMidR, 0);
    dummy.rotation.set(0, 0, a);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    busInst.setMatrixAt(i, dummy.matrix);
  }
  busInst.instanceMatrix.needsUpdate = true;
  busInst.computeBoundingSphere();
  spinG.add(busInst);

  // =========================================================================
  // 6. Hub Barrel + Sealed All-Battery Core (battery_only) OR Hub-Motor Core
  // =========================================================================
  const barrel = new THREE.Mesh(makeRingLathe(hubInnerR, hubOuterR, hubBarrelAxial, 22), cfDarkMat);
  barrel.castShadow = true;
  spinG.add(barrel);

  const halbachGroup = new THREE.Group();
  halbachGroup.visible = false;
  const stationaryGroup = new THREE.Group();
  const statorGroup = new THREE.Group();
  statorGroup.visible = false;
  stationaryGroup.add(statorGroup);
  spinG.add(halbachGroup, stationaryGroup);

  const phaseMats: THREE.MeshStandardMaterial[] = [];

  if (isBatteryOnly) {
    // PURE ALL-BATTERY HUB CORE (Zero Stator / Zero Magnets — 28 blue 21700 cells + concentric sleeves, sealed inside!)
    const cellShrinkMat = new THREE.MeshStandardMaterial({
      color: 0x1d63b8,
      metalness: 0.22,
      roughness: 0.34,
      side: THREE.DoubleSide,
    });
    const hubAnodeSleeve = new THREE.Mesh(
      makeRingLathe(0.715 * S, 0.775 * S, hubBarrelAxial * 0.86, 20),
      anodeMat
    );
    hubAnodeSleeve.userData.isNonSolidHelper = true;
    halbachGroup.add(hubAnodeSleeve);

    const hubElecSleeve = new THREE.Mesh(
      makeRingLathe(0.67 * S, 0.71 * S, hubBarrelAxial * 0.84, 20),
      electrolyteMat
    );
    hubElecSleeve.userData.isNonSolidHelper = true;
    halbachGroup.add(hubElecSleeve);

    const cellLen = hubBarrelAxial * 0.76;
    const cellGeo = new THREE.CylinderGeometry(0.088 * S, 0.088 * S, cellLen, 10);
    cellGeo.rotateX(Math.PI / 2);
    const cellInst = new THREE.InstancedMesh(cellGeo, cellShrinkMat, 28);
    cellInst.userData.isNonSolidHelper = true;

    const capGeo = new THREE.CylinderGeometry(0.042 * S, 0.048 * S, cellLen + 0.04 * S, 8);
    capGeo.rotateX(Math.PI / 2);
    const capInst = new THREE.InstancedMesh(capGeo, m.cncBillet, 28);
    capInst.userData.isNonSolidHelper = true;

    let cIdx = 0;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.56 * S, Math.sin(a) * 0.56 * S, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cellInst.setMatrixAt(cIdx, dummy.matrix);
      capInst.setMatrixAt(cIdx++, dummy.matrix);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.16;
      dummy.position.set(Math.cos(a) * 0.34 * S, Math.sin(a) * 0.34 * S, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cellInst.setMatrixAt(cIdx, dummy.matrix);
      capInst.setMatrixAt(cIdx++, dummy.matrix);
    }
    cellInst.instanceMatrix.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    cellInst.computeBoundingSphere();
    capInst.computeBoundingSphere();
    halbachGroup.add(cellInst, capInst);

    [-cellLen * 0.52, cellLen * 0.52].forEach((cz) => {
      const busRing = new THREE.Mesh(makeRingLathe(0.28 * S, 0.62 * S, 0.03 * S, 18), m.copperBusbar);
      busRing.position.z = cz;
      busRing.userData.isNonSolidHelper = true;
      halbachGroup.add(busRing);
    });
  } else {
    // 24-Pole Halbach Neodymium Magnet Rotor (sealed inside hub barrel)
    const magDepth = 0.7 * S;
    const magGeo = new THREE.BoxGeometry(0.042 * S, 0.088 * S, magDepth);
    const magNInst = new THREE.InstancedMesh(magGeo, m.halbachNorth, 12);
    const magSInst = new THREE.InstancedMesh(magGeo, m.halbachSouth, 12);
    magNInst.userData.isNonSolidHelper = true;
    magSInst.userData.isNonSolidHelper = true;
    const magR = 0.43 * S;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * magR, Math.sin(a) * magR, 0);
      dummy.rotation.set(0, 0, a);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      if (i % 2 === 0) magNInst.setMatrixAt(i / 2, dummy.matrix);
      else magSInst.setMatrixAt((i - 1) / 2, dummy.matrix);
    }
    magNInst.instanceMatrix.needsUpdate = true;
    magSInst.instanceMatrix.needsUpdate = true;
    magNInst.computeBoundingSphere();
    magSInst.computeBoundingSphere();
    halbachGroup.add(magNInst, magSInst);

    // Stationary 18-slot copper stator core
    const statorCore = new THREE.Mesh(makeRingLathe(0.14 * S, 0.24 * S, 0.66 * S, 16), m.statorSteel);
    statorCore.userData.isNonSolidHelper = true;
    statorGroup.add(statorCore);

    for (let p = 0; p < 3; p++) {
      phaseMats.push(
        new THREE.MeshStandardMaterial({
          color: 0xd97736,
          metalness: 0.88,
          roughness: 0.22,
          emissive: 0xf97316,
          emissiveIntensity: 0.08,
        })
      );
    }
    const coilGeo = new THREE.BoxGeometry(0.1 * S, 0.072 * S, 0.7 * S);
    const phaseInsts = phaseMats.map((pm) => {
      const inst = new THREE.InstancedMesh(coilGeo, pm, 6);
      inst.userData.isNonSolidHelper = true;
      return inst;
    });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.3 * S, Math.sin(a) * 0.3 * S, 0);
      dummy.rotation.set(0, 0, a);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      phaseInsts[i % 3].setMatrixAt(Math.floor(i / 3), dummy.matrix);
    }
    phaseInsts.forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      statorGroup.add(inst);
    });
  }

  // Annular Smart BMS Balancing PCB + 12 SMD ICs (sealed inside hub)
  const bmsZ = (isBatteryOnly ? 0.51 : 0.45) * S;
  const bmsGroup = new THREE.Group();
  bmsGroup.visible = false;
  bmsGroup.position.z = bmsZ;
  const pcbRing = new THREE.Mesh(
    makeRingLathe(0.22 * S, (isBatteryOnly ? 0.74 : 0.49) * S, 0.036 * S, 20),
    m.bmsPcb
  );
  pcbRing.userData.isNonSolidHelper = true;
  bmsGroup.add(pcbRing);

  const icGeo = new THREE.BoxGeometry(0.068 * S, 0.052 * S, 0.032 * S);
  const icInst = new THREE.InstancedMesh(icGeo, m.matteBlack, 12);
  icInst.userData.isNonSolidHelper = true;
  const icR = (isBatteryOnly ? 0.52 : 0.35) * S;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * icR, Math.sin(a) * icR, 0.028 * S);
    dummy.rotation.set(0, 0, a);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    icInst.setMatrixAt(i, dummy.matrix);
  }
  icInst.instanceMatrix.needsUpdate = true;
  icInst.computeBoundingSphere();
  bmsGroup.add(icInst);
  stationaryGroup.add(bmsGroup);

  // Dual ceramic bearing sky-blue seals (sealed inside hub)
  const bearingSealsG = new THREE.Group();
  bearingSealsG.visible = false;
  [-(isBatteryOnly ? 0.54 : 0.46) * S, (isBatteryOnly ? 0.54 : 0.46) * S].forEach((bz) => {
    const seal = new THREE.Mesh(new THREE.TorusGeometry(0.165 * S, 0.022 * S, 5, 16), m.ceramicSeal);
    seal.position.z = bz;
    seal.userData.isNonSolidHelper = true;
    bearingSealsG.add(seal);
  });
  stationaryGroup.add(bearingSealsG);

  // Hollow chromoly torque axle & locknuts
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.195, 12), m.steel);
  axle.rotation.x = Math.PI / 2;
  spinG.add(axle);
  [-0.096, 0.096].forEach((z) => {
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.012, 6), m.chrome);
    nut.rotation.x = Math.PI / 2;
    nut.position.z = z;
    spinG.add(nut);
  });

  // Left & Right Sealed CF Endcaps w/ titanium bolts & hub boss
  const makeEndcap = (zPos: number, sign: number) => {
    const g = new THREE.Group();
    g.position.z = zPos;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(hubOuterR, hubOuterR, 0.07 * S, 20), cfDarkMat);
    cap.rotation.x = Math.PI / 2;
    cap.castShadow = true;
    g.add(cap);

    const boss = new THREE.Mesh(
      new THREE.CylinderGeometry((isBatteryOnly ? 0.34 : 0.28) * S, (isBatteryOnly ? 0.34 : 0.28) * S, 0.11 * S, 14),
      sign > 0 ? m.cncBillet : cfMat
    );
    boss.rotation.x = Math.PI / 2;
    boss.position.z = sign * 0.04 * S;
    boss.userData.isNonSolidHelper = true;
    g.add(boss);

    const boltGeo = new THREE.CylinderGeometry(0.026 * S, 0.026 * S, 0.04 * S, 6);
    boltGeo.rotateX(Math.PI / 2);
    const boltInst = new THREE.InstancedMesh(boltGeo, m.cncBillet, 6);
    boltInst.userData.isNonSolidHelper = true;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const boltR = hubOuterR * 0.87;
      dummy.position.set(Math.cos(a) * boltR, Math.sin(a) * boltR, sign * 0.045 * S);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      boltInst.setMatrixAt(i, dummy.matrix);
    }
    boltInst.instanceMatrix.needsUpdate = true;
    boltInst.computeBoundingSphere();
    g.add(boltInst);
    return g;
  };
  const endcapZ = hw * (isBatteryOnly ? 1.24 : 1.12);
  const endcapLeftGroup = makeEndcap(-endcapZ, -1);
  const endcapRightGroup = makeEndcap(endcapZ, 1);
  spinG.add(endcapLeftGroup, endcapRightGroup);

  // =========================================================================
  // 7. Disc Brake Rotor & Optional ISO 606 (12.70 mm pitch) Cassette Cogs
  // =========================================================================
  const rotor = createDiscBrake(discR, m.steel, m.matteBlack);
  const rotorBaseZ = discSide * Math.max(isBatteryOnly ? 0.074 : 0.072, endcapZ + 0.014);
  rotor.position.z = rotorBaseZ;
  rotorLayerG.add(rotor);

  if (showCassette && !isBatteryOnly) {
    const isoPitch = 0.0127;
    const cogTeeth = [28, 24, 21, 18, 16, 14, 12];
    for (let i = 0; i < cogTeeth.length; i++) {
      const t = cogTeeth[i];
      const rp = isoPitch / (2 * Math.sin(Math.PI / t));
      const cog = new THREE.Mesh(buildSprocketGeometry(rp, t, 0.0019), m.steel);
      cog.position.z = 0.061 + i * 0.0048;
      cog.userData.isNonSolidHelper = true;
      cassetteLayerG.add(cog);
    }
  }

  // =========================================================================
  // 8. 18 Animated Inward Energy-Flow Orbs (HIDDEN BY DEFAULT UNTIL CUTAWAY/EXPLODE)
  // =========================================================================
  const orbCount = 18;
  const orbGeo = new THREE.OctahedronGeometry(0.04 * S, 0);
  const orbMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const orbInst = new THREE.InstancedMesh(orbGeo, orbMat, orbCount);
  orbInst.userData.isNonSolidHelper = true;
  orbInst.visible = false;
  const amberCol = new THREE.Color(0xfbbf24);
  const cyanCol = new THREE.Color(0x38bdf8);
  const orbMeta: Array<{ spokeAngle: number; phase: number }> = [];
  for (let i = 0; i < orbCount; i++) {
    const spokeIdx = i % 6;
    const slot = Math.floor(i / 6);
    orbMeta.push({
      spokeAngle: (spokeIdx / 6) * Math.PI * 2,
      phase: slot / 3 + spokeIdx * 0.17,
    });
    orbInst.setColorAt(i, i % 2 === 0 ? amberCol : cyanCol);
    const r = cathIn - ((slot / 3) % 1) * (cathIn - hubOuterR);
    dummy.position.set(Math.cos(orbMeta[i].spokeAngle) * r, Math.sin(orbMeta[i].spokeAngle) * r, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    orbInst.setMatrixAt(i, dummy.matrix);
  }
  orbInst.instanceMatrix.needsUpdate = true;
  if (orbInst.instanceColor) orbInst.instanceColor.needsUpdate = true;
  orbInst.computeBoundingSphere();
  spinG.add(orbInst);

  // =========================================================================
  // 9. View-State Sealing, Strict Lights Toggle, Animation & Stage-2 Axial Explode
  // =========================================================================
  let currentCutaway = false;
  let currentExplode = 0;
  let currentLightsOn = ctx?.lightsOn ?? false;

  const syncSealedLayers = (showInternals: boolean) => {
    anodeGroup.visible = showInternals;
    electrolyteGroup.visible = showInternals;
    cathodeGroup.visible = showInternals;
    halbachGroup.visible = showInternals;
    statorGroup.visible = showInternals;
    bmsGroup.visible = showInternals;
    bearingSealsG.visible = showInternals;
    busInst.visible = showInternals;
    orbInst.visible = showInternals;
  };

  const syncLedState = (lightsOn: boolean, pulse = 1) => {
    if (lightsOn) {
      ledDiffuserMat.emissiveIntensity = 1.65 * pulse;
      ledHaloMat.opacity = 0.22 * pulse;
      hotRings.forEach((h) => {
        h.visible = true;
      });
      haloRings.forEach((h) => {
        h.visible = true;
      });
    } else {
      ledDiffuserMat.emissiveIntensity = 0;
      ledHaloMat.opacity = 0;
      hotRings.forEach((h) => {
        h.visible = false;
      });
      haloRings.forEach((h) => {
        h.visible = false;
      });
    }
  };

  const applyViewState = (state: WheelViewState) => {
    currentCutaway = state.cutawayOn;
    currentExplode = state.explodeRatio;
    currentLightsOn = state.lightsOn;
    const showInternals = state.cutawayOn || state.explodeRatio > 0.02;
    syncSealedLayers(showInternals);
    syncLedState(state.lightsOn);
  };

  ctx?.addViewStateCallback?.(applyViewState);
  applyViewState({
    cutawayOn: ctx?.getCutawayOn?.() ?? false,
    explodeRatio: 0,
    compartmentOpen: 0,
    lightsOn: ctx?.getLightsOn?.() ?? ctx?.lightsOn ?? false,
    selectedPartId: null,
  });

  let flowPhase = 0;
  ctx?.addAnimatedCallback?.((dt, elapsedSec, speedMph, maxSpeed) => {
    stationaryGroup.rotation.z = -spinG.rotation.z;

    const speedRatio = maxSpeed > 0 ? Math.min(1, speedMph / maxSpeed) : 0;
    const lightsOn = ctx.getLightsOn?.() ?? currentLightsOn;
    const pulse = 0.92 + Math.sin(elapsedSec * 3.2) * 0.08;
    syncLedState(lightsOn, pulse);

    for (let p = 0; p < phaseMats.length; p++) {
      const wave = Math.max(0, Math.sin(elapsedSec * 14 - p * 2.094395));
      phaseMats[p].emissiveIntensity = 0.08 + speedRatio * (0.45 + 0.55 * wave);
    }

    if (!orbInst.visible) return;
    flowPhase = (flowPhase + dt * (0.38 + speedRatio * 2.8)) % 1000;
    orbMat.opacity = speedRatio > 0.02 ? 0.94 : 0.52;
    const span = Math.max(0.01, cathIn - hubOuterR);
    for (let i = 0; i < orbCount; i++) {
      const meta = orbMeta[i];
      const t = (flowPhase + meta.phase) % 1;
      const r = cathIn - t * span;
      const zOff = (i % 2 === 0 ? 1 : -1) * 0.011;
      dummy.position.set(Math.cos(meta.spokeAngle) * r, Math.sin(meta.spokeAngle) * r, zOff);
      const sc = speedRatio > 0.02 ? 0.85 + 0.55 * Math.sin(t * Math.PI) : 0.65;
      dummy.scale.set(sc, sc, sc);
      dummy.rotation.set(elapsedSec * 3, elapsedSec * 2, 0);
      dummy.updateMatrix();
      orbInst.setMatrixAt(i, dummy.matrix);
    }
    orbInst.instanceMatrix.needsUpdate = true;
  });

  // Golden dashed axle centerline visible when wheel layers explode axially (0 triangles)
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, -0.44),
    new THREE.Vector3(0, 0, 0.44),
  ]);
  const axisMat = new THREE.LineDashedMaterial({
    color: 0xf59e0b,
    dashSize: 0.022,
    gapSize: 0.016,
    transparent: true,
    opacity: 0,
  });
  const axisLine = new THREE.Line(axisGeo, axisMat);
  axisLine.computeLineDistances();
  axisLine.userData.isNonSolidHelper = true;
  spinG.add(axisLine);

  ctx?.addExplodeCallback?.((r) => {
    currentExplode = r;
    const r2 = smoothstep01(0.38, 1.0, r);
    const showInternals = currentCutaway || r > 0.02;
    syncSealedLayers(showInternals);
    axisMat.opacity = Math.min(0.65, r2 * 0.72);
    tireLayerG.position.z = -r2 * 0.34;
    anodeGroup.position.z = -r2 * 0.25;
    electrolyteGroup.position.z = -r2 * 0.17;
    cathodeGroup.position.z = -r2 * 0.09;
    ledLeftGroup.position.z = -ledZ - r2 * 0.13;
    ledRightGroup.position.z = ledZ + r2 * 0.13;
    halbachGroup.position.z = r2 * 0.11;
    statorGroup.position.z = r2 * 0.18;
    bmsGroup.position.z = bmsZ + r2 * 0.25;
    endcapLeftGroup.position.z = -endcapZ - r2 * 0.29;
    endcapRightGroup.position.z = endcapZ + r2 * 0.32;
    rotorLayerG.position.z = discSide * r2 * 0.37;
    if (showCassette && !isBatteryOnly) {
      cassetteLayerG.position.z = r2 * 0.39;
    }
  });

  if (ctx && partId) {
    const cat: PartCategory = labelCategory ?? 'Powertrain';
    const rimPrefix = isBatteryOnly ? 'Thick ' : '';
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_tire`,
      partId,
      label: treadStyle === 'street' ? 'Street Fat Tire' : 'Knobby Fat Tire',
      detail: 'Pneumatic tire carcass with amber sidewall pinstripes',
      category: cat,
      targetObject: tireLayerG,
      localOffset: [0, outerR * 0.94, 0],
      leaderDir: [0, 1, -0.4],
    });
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_rim`,
      partId,
      label: 'Sealed Carbon-Fiber Rim',
      detail: '2×2 twill box-section CF rim casing & centered brass valve',
      category: cat,
      targetObject: rimLayerG,
      localOffset: [rimOuterR * 0.72, rimOuterR * 0.72, 0],
      leaderDir: [0.6, 0.8, 0],
    });
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_anode`,
      partId,
      label: `${rimPrefix}Si/C Anode Ring`,
      detail: isBatteryOnly ? '2.2× thicker high-capacity rim anode stack' : 'Laminated silicon-carbon rim-wall anode',
      category: cat,
      targetObject: anodeGroup,
      localOffset: [-(anodeOut + anodeIn) * 0.38, (anodeOut + anodeIn) * 0.34, 0],
      leaderDir: [-0.8, 0.6, -0.4],
    });
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_electrolyte`,
      partId,
      label: `${rimPrefix}Solid Electrolyte`,
      detail: 'Solid-state polymer ion-conducting separator layer',
      category: cat,
      targetObject: electrolyteGroup,
      localOffset: [-(elecOut + elecIn) * 0.45, 0, 0],
      leaderDir: [-1, 0.1, -0.3],
    });
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_cathode`,
      partId,
      label: `${rimPrefix}CF Cathode Ring`,
      detail: 'Structural carbon-fiber cathode with 6 spoke-aligned collector tabs',
      category: cat,
      targetObject: cathodeGroup,
      localOffset: [-(cathOut + cathIn) * 0.38, -(cathOut + cathIn) * 0.34, 0],
      leaderDir: [-0.8, -0.6, -0.2],
    });
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_led`,
      partId,
      label: 'Recessed COB LED Channels',
      detail: 'Dual inner-rim smoked-ruby LED channels (toggled via Lights)',
      category: 'Lighting',
      targetObject: ledRightGroup,
      localOffset: [ledR * 0.65, -ledR * 0.72, 0],
      leaderDir: [0.7, -0.7, 0.4],
    });
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_spokes`,
      partId,
      label: isBatteryOnly ? 'Filleted All-Battery CF Spokes' : '6 Filleted CF Spokes',
      detail: 'Sculpted monocoque CFRP spokes with internal copper busbars',
      category: cat,
      targetObject: spinG,
      localOffset: [spokeMidR * 0.86, spokeMidR * 0.5, 0],
      leaderDir: [0.8, 0.4, 0.2],
    });
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_hub_core`,
      partId,
      label: isBatteryOnly ? '28-Cell 21700 Hub Core' : '24-Pole Halbach Rotor',
      detail: isBatteryOnly
        ? '18 outer + 10 inner blue 21700 lithium cells & copper bus rings (motorless)'
        : '24-pole N/S neodymium Halbach magnet rotor ring',
      category: cat,
      targetObject: halbachGroup,
      localOffset: [0, hubInnerR * 0.72, 0],
      leaderDir: [0.2, 0.8, 0.5],
    });
    if (!isBatteryOnly) {
      registerLabelAnchor(ctx, {
        id: `${partId}_lbl_stator`,
        partId,
        label: '18-Slot Copper Stator',
        detail: '3-phase laminated silicon-steel electromagnetic stator coils',
        category: cat,
        targetObject: statorGroup,
        localOffset: [0.28 * S, 0, 0],
        leaderDir: [0.8, 0.2, 0.6],
      });
    }
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_bms`,
      partId,
      label: 'Annular Smart BMS PCB',
      detail: '12-MOSFET active cell balancing & thermal protection ring',
      category: cat,
      targetObject: bmsGroup,
      localOffset: [0, -0.38 * S, 0],
      leaderDir: [0.2, -0.8, 0.7],
    });
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_endcap`,
      partId,
      label: 'CF Hub Endcaps & Axle',
      detail: 'Sealed titanium-bolted CF covers, ceramic bearings & chromoly axle',
      category: cat,
      targetObject: endcapRightGroup,
      localOffset: [hubOuterR * 0.6, hubOuterR * 0.5, 0],
      leaderDir: [0.6, 0.6, 0.8],
    });
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_rotor`,
      partId,
      label: `${Math.round(discR * 2000)}mm Disc Rotor`,
      detail: 'Ventilated stainless hydraulic brake rotor',
      category: 'Wheels',
      targetObject: rotorLayerG,
      localOffset: [discR * 0.65, -discR * 0.65, rotorBaseZ],
      leaderDir: [0.5, -0.7, discSide * 0.8],
    });
    if (showCassette && !isBatteryOnly) {
      registerLabelAnchor(ctx, {
        id: `${partId}_lbl_cassette`,
        partId,
        label: '7-Speed ISO Cassette',
        detail: '12–28T 12.70mm-pitch hardened steel freewheel cogs',
        category: 'Drivetrain',
        targetObject: cassetteLayerG,
        localOffset: [0.04, 0.04, 0.08],
        leaderDir: [0.4, 0.4, 1],
      });
    }
  }

  return spinG;
}

/**
 * Overlay adapter for Model 09 (hubless donut wheel).
 * Seals perimeter structural battery bands & energy orbs hidden by default (`Cutaway = OFF`, `Explode = 0%`)
 * and ties the inner-rim COB LED channel strictly to the `Lights` toggle.
 */
export function attachHublessStructuralRimBattery(
  rimSpinGroup: THREE.Group,
  ctx: BuildContext,
  opts: { rimInnerR?: number; rimOuterR?: number; halfWidth?: number; partId?: string } = {}
): void {
  const rimInnerR = opts.rimInnerR ?? 0.246;
  const rimOuterR = opts.rimOuterR ?? 0.262;
  const halfWidth = opts.halfWidth ?? 0.092;
  const partId = opts.partId;
  const clipPlanes = ctx.cutawayPlanes ?? (ctx.cutawayPlane ? [ctx.cutawayPlane] : []);
  const useQuarterCut = clipPlanes.length >= 2;

  const anodeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.72,
    roughness: 0.28,
    emissive: 0x78350f,
    emissiveIntensity: 0.16,
    clippingPlanes: ctx.cutawaySteppedPlanes?.[0] ?? clipPlanes,
    clipIntersection: useQuarterCut,
    side: THREE.DoubleSide,
  });
  const electrolyteMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    metalness: 0.1,
    roughness: 0.14,
    transparent: true,
    opacity: 0.84,
    emissive: 0x0284c7,
    emissiveIntensity: 0.2,
    clippingPlanes: ctx.cutawaySteppedPlanes?.[1] ?? clipPlanes,
    clipIntersection: useQuarterCut,
    side: THREE.DoubleSide,
  });
  const cathodeMat = new THREE.MeshStandardMaterial({
    color: 0x6366f1,
    metalness: 0.45,
    roughness: 0.34,
    side: THREE.DoubleSide,
  });
  const ledDiffuserMat = new THREE.MeshStandardMaterial({
    color: 0x261216,
    roughness: 0.24,
    metalness: 0.16,
    emissive: 0xff1628,
    emissiveIntensity: 0,
    side: THREE.DoubleSide,
  });
  const ledHotMat = new THREE.MeshBasicMaterial({ color: 0xffdfe2, side: THREE.DoubleSide });
  const ledHaloMat = new THREE.MeshBasicMaterial({
    color: 0xff0f28,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const bandDepth = 0.006;
  const zSide = halfWidth + 0.002;
  const stackGroup = new THREE.Group();
  stackGroup.visible = false; // Hidden by default until Cutaway or Explode!

  const anodeBandL = new THREE.Mesh(makeRingLathe(rimInnerR + 0.009, rimOuterR, bandDepth, 28), anodeMat);
  const anodeBandR = anodeBandL.clone();
  anodeBandL.position.z = -zSide;
  anodeBandR.position.z = zSide;
  anodeBandL.userData.isNonSolidHelper = true;
  anodeBandR.userData.isNonSolidHelper = true;

  const elecBandL = new THREE.Mesh(makeRingLathe(rimInnerR + 0.004, rimInnerR + 0.0085, bandDepth, 28), electrolyteMat);
  const elecBandR = elecBandL.clone();
  elecBandL.position.z = -zSide;
  elecBandR.position.z = zSide;
  elecBandL.userData.isNonSolidHelper = true;
  elecBandR.userData.isNonSolidHelper = true;

  const cathBandL = new THREE.Mesh(makeRingLathe(rimInnerR - 0.001, rimInnerR + 0.0035, bandDepth, 28), cathodeMat);
  const cathBandR = cathBandL.clone();
  cathBandL.position.z = -zSide;
  cathBandR.position.z = zSide;
  cathBandL.userData.isNonSolidHelper = true;
  cathBandR.userData.isNonSolidHelper = true;

  stackGroup.add(anodeBandL, anodeBandR, elecBandL, elecBandR, cathBandL, cathBandR);
  rimSpinGroup.add(stackGroup);

  const ledR = rimInnerR - 0.004;
  const ledLeftG = new THREE.Group();
  const ledRightG = new THREE.Group();
  ledLeftG.position.z = -(halfWidth - 0.003);
  ledRightG.position.z = halfWidth - 0.003;

  const hHotRings: THREE.Mesh[] = [];
  const hHaloRings: THREE.Mesh[] = [];
  [ledLeftG, ledRightG].forEach((lg) => {
    const core = new THREE.Mesh(new THREE.TorusGeometry(ledR, 0.0024, 5, 28), ledDiffuserMat);
    core.userData.isNonSolidHelper = true;
    const hot = new THREE.Mesh(new THREE.TorusGeometry(ledR - 0.0006, 0.0011, 4, 24), ledHotMat);
    hot.visible = false;
    hot.userData.isNonSolidHelper = true;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(ledR - 0.0008, 0.0038, 4, 24), ledHaloMat);
    halo.visible = false;
    halo.userData.isNonSolidHelper = true;
    hHotRings.push(hot);
    hHaloRings.push(halo);
    lg.add(core, hot, halo);
  });
  rimSpinGroup.add(ledLeftG, ledRightG);

  const orbCount = 18;
  const orbGeo = new THREE.OctahedronGeometry(0.004, 0);
  const orbMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const orbInst = new THREE.InstancedMesh(orbGeo, orbMat, orbCount);
  orbInst.userData.isNonSolidHelper = true;
  orbInst.visible = false;
  const amberCol = new THREE.Color(0xfbbf24);
  const cyanCol = new THREE.Color(0x38bdf8);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < orbCount; i++) {
    orbInst.setColorAt(i, i % 2 === 0 ? amberCol : cyanCol);
    const a = (i / orbCount) * Math.PI * 2;
    const z = i % 2 === 0 ? zSide + 0.004 : -(zSide + 0.004);
    dummy.position.set(Math.cos(a) * (rimInnerR + 0.006), Math.sin(a) * (rimInnerR + 0.006), z);
    dummy.updateMatrix();
    orbInst.setMatrixAt(i, dummy.matrix);
  }
  orbInst.instanceMatrix.needsUpdate = true;
  if (orbInst.instanceColor) orbInst.instanceColor.needsUpdate = true;
  orbInst.computeBoundingSphere();
  rimSpinGroup.add(orbInst);

  let currentCutaway = false;
  let currentLightsOn = ctx.lightsOn;

  const syncLed = (lightsOn: boolean, pulse = 1) => {
    if (lightsOn) {
      ledDiffuserMat.emissiveIntensity = 1.65 * pulse;
      ledHaloMat.opacity = 0.22 * pulse;
      hHotRings.forEach((h) => {
        h.visible = true;
      });
      hHaloRings.forEach((h) => {
        h.visible = true;
      });
    } else {
      ledDiffuserMat.emissiveIntensity = 0;
      ledHaloMat.opacity = 0;
      hHotRings.forEach((h) => {
        h.visible = false;
      });
      hHaloRings.forEach((h) => {
        h.visible = false;
      });
    }
  };

  ctx.addViewStateCallback?.((state) => {
    currentCutaway = state.cutawayOn;
    currentLightsOn = state.lightsOn;
    const show = state.cutawayOn || state.explodeRatio > 0.02;
    stackGroup.visible = show;
    orbInst.visible = show;
    syncLed(state.lightsOn);
  });
  syncLed(ctx.getLightsOn?.() ?? ctx.lightsOn);

  let orbitPhase = 0;
  ctx.addAnimatedCallback?.((dt, elapsedSec, speedMph, maxSpeed) => {
    const speedRatio = maxSpeed > 0 ? Math.min(1, speedMph / maxSpeed) : 0;
    const lightsOn = ctx.getLightsOn?.() ?? currentLightsOn;
    const pulse = 0.92 + Math.sin(elapsedSec * 3.2) * 0.08;
    syncLed(lightsOn, pulse);

    if (!orbInst.visible) return;
    orbitPhase += dt * (0.4 + speedRatio * 3.0);
    orbMat.opacity = speedRatio > 0.02 ? 0.94 : 0.5;
    for (let i = 0; i < orbCount; i++) {
      const a = (i / orbCount) * Math.PI * 2 + orbitPhase * (i % 2 === 0 ? 1 : -1);
      const z = i % 2 === 0 ? zSide + 0.004 : -(zSide + 0.004);
      dummy.position.set(Math.cos(a) * (rimInnerR + 0.006), Math.sin(a) * (rimInnerR + 0.006), z);
      dummy.rotation.set(elapsedSec * 2, elapsedSec * 3, 0);
      const sc = speedRatio > 0.02 ? 1.15 : 0.72;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      orbInst.setMatrixAt(i, dummy.matrix);
    }
    orbInst.instanceMatrix.needsUpdate = true;
  });

  ctx.addExplodeCallback?.((r) => {
    const r2 = smoothstep01(0.38, 1.0, r);
    const show = currentCutaway || r > 0.02;
    stackGroup.visible = show;
    orbInst.visible = show;
    anodeBandL.position.z = -zSide - r2 * 0.12;
    anodeBandR.position.z = zSide + r2 * 0.12;
    elecBandL.position.z = -zSide - r2 * 0.075;
    elecBandR.position.z = zSide + r2 * 0.075;
    cathBandL.position.z = -zSide - r2 * 0.035;
    cathBandR.position.z = zSide + r2 * 0.035;
    ledLeftG.position.z = -(halfWidth - 0.003) - r2 * 0.16;
    ledRightG.position.z = halfWidth - 0.003 + r2 * 0.16;
  });

  if (partId) {
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_rim_anode`,
      partId,
      label: 'Rim-Wall Si/C Anode',
      detail: 'Perimeter structural silicon-carbon battery band',
      category: 'Powertrain',
      targetObject: anodeBandR,
      localOffset: [0, rimOuterR * 0.96, 0],
      leaderDir: [0, 1, 0.4],
    });
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_rim_elec`,
      partId,
      label: 'Rim Solid Electrolyte',
      detail: 'Perimeter solid-state polymer electrolyte band',
      category: 'Powertrain',
      targetObject: elecBandR,
      localOffset: [-rimInnerR * 0.72, rimInnerR * 0.72, 0],
      leaderDir: [-0.8, 0.6, 0.4],
    });
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_rim_cathode`,
      partId,
      label: 'Rim CF Cathode Band',
      detail: 'Perimeter carbon-fiber structural cathode ring',
      category: 'Powertrain',
      targetObject: cathBandR,
      localOffset: [-rimInnerR * 0.96, 0, 0],
      leaderDir: [-1, 0, 0.3],
    });
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_rim_led`,
      partId,
      label: 'Hubless COB LED Channel',
      detail: 'Perimeter inner-rim smoked-ruby LED diffuser ring',
      category: 'Lighting',
      targetObject: ledRightG,
      localOffset: [0, -ledR * 0.95, 0],
      leaderDir: [0, -1, 0.5],
    });
  }
}
