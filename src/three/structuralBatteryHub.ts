import * as THREE from 'three';
import {
  buildSprocketGeometry,
  createDiscBrake,
  type BuildContext,
  type FatWheelOptions,
} from './geometryHelpers';
import type { StudioMaterialLibrary } from './materials';

/**
 * Closed rectangular ring revolved around the Z axis (wheel axle) via LatheGeometry.
 * Lean triangle footprint (4 * segs * 2 tris) keeps all 9 bikes safely under phone-edge 85k tris.
 */
function makeRingLathe(rIn: number, rOut: number, depth: number, segs = 28): THREE.LatheGeometry {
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
 * Bike-Mounted CF/Si Structural Battery Hub Motor Wheel.
 * Matches the sleek open-interior proportions, metallic 2x2 carbon-fiber weave,
 * recessed flared twin-rib spokes w/ copper busbars, amber sidewall pinstripes,
 * pure neon crimson COB LED halos w/ white hot core, and compact direct-drive
 * Halbach/stator/BMS core of `interactive_3d_structural_battery_hub_motor.html`,
 * parameterized cleanly to any bike wheel's `outerR` and `tubeR`.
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
  } = opts;
  const isBatteryOnly = structuralBatteryMode === 'battery_only';

  const spinG = new THREE.Group();

  // Exact HTML viewer radial proportions scaled to this bike wheel's exact outerR (minY === -outerR)
  // In battery_only mode, both the rim-wall battery stack (~2.2x thicker) and hub drum (~1.52x OD) are beefed up!
  const S = outerR / 3.245;
  const crownInset = treadStyle === 'street' ? 0.0025 : 0.0055;
  const crownR = outerR - crownInset;
  const rimOuterR = 2.7 * S;
  const rimInnerR = 2.575 * S;
  const hw = Math.min(tubeR * 0.72, 0.46 * S);
  const tireHalfW = Math.min(tubeR * 0.96, 0.55 * S);

  const anodeOut = 2.57 * S;
  const anodeIn = (isBatteryOnly ? 2.435 : 2.515) * S;
  const elecOut = (isBatteryOnly ? 2.43 : 2.512) * S;
  const elecIn = (isBatteryOnly ? 2.305 : 2.454) * S;
  const cathOut = (isBatteryOnly ? 2.3 : 2.45) * S;
  const cathIn = (isBatteryOnly ? 2.165 : 2.388) * S;
  const ledR = (isBatteryOnly ? 2.125 : 2.352) * S;
  const hubOuterR = (isBatteryOnly ? 0.88 : 0.58) * S;
  const hubInnerR = (isBatteryOnly ? 0.78 : 0.49) * S;
  const rimBatteryAxial = hw * (isBatteryOnly ? 1.84 : 1.68);
  const hubBarrelAxial = hw * (isBatteryOnly ? 2.38 : 2.15);

  // Cutaway-capable local materials; if wheelCenterWorld is supplied, slice cleanly through THIS wheel's axle!
  const localCutPlane = wheelCenterWorld
    ? new THREE.Plane(
        new THREE.Vector3(-0.7, -0.7, 0).normalize(),
        0
      ).setFromNormalAndCoplanarPoint(
        new THREE.Vector3(-0.7, -0.7, 0).normalize(),
        new THREE.Vector3(wheelCenterWorld[0] + 0.015, wheelCenterWorld[1] + 0.015, wheelCenterWorld[2])
      )
    : ctx?.cutawayPlane;
  const clipPlanes = localCutPlane ? [localCutPlane] : [];
  const tireCutMat = m.tireRubber.clone();
  tireCutMat.clippingPlanes = clipPlanes;
  tireCutMat.clipShadows = true;
  tireCutMat.side = THREE.DoubleSide;

  const cfMat = m.carbonTwill.clone();
  cfMat.color.setHex(0x9aa3b2);
  cfMat.roughness = 0.34;
  cfMat.metalness = 0.28;
  cfMat.clearcoat = 0.7;
  cfMat.clippingPlanes = clipPlanes;
  cfMat.clipShadows = true;
  cfMat.side = THREE.DoubleSide;

  const cfDarkMat = m.carbonTwill.clone();
  cfDarkMat.color.setHex(0x525a66);
  cfDarkMat.roughness = 0.42;
  cfDarkMat.metalness = 0.3;
  cfDarkMat.clippingPlanes = clipPlanes;
  cfDarkMat.clipShadows = true;
  cfDarkMat.side = THREE.DoubleSide;

  const anodeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.68,
    roughness: 0.28,
    emissive: 0x78350f,
    emissiveIntensity: 0.12,
    clippingPlanes: clipPlanes,
    clipShadows: true,
    side: THREE.DoubleSide,
  });

  const electrolyteMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    metalness: 0.1,
    roughness: 0.16,
    transparent: true,
    opacity: 0.84,
    emissive: 0x0284c7,
    emissiveIntensity: 0.18,
    clippingPlanes: clipPlanes,
    clipShadows: true,
    side: THREE.DoubleSide,
  });

  const cathodeMat = m.carbonTwill.clone();
  cathodeMat.color.setHex(0x6366f1);
  cathodeMat.roughness = 0.34;
  cathodeMat.metalness = 0.42;
  cathodeMat.clippingPlanes = clipPlanes;
  cathodeMat.clipShadows = true;
  cathodeMat.side = THREE.DoubleSide;

  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.38,
    metalness: 0.22,
    clippingPlanes: clipPlanes,
    side: THREE.DoubleSide,
  });

  // Pure unshaded crimson COB LED neon + white-pink hot core + additive bloom (matches HTML viewer!)
  const ledNeonMat = new THREE.MeshBasicMaterial({ color: 0xff1122, side: THREE.DoubleSide });
  const ledHotMat = new THREE.MeshBasicMaterial({ color: 0xffdfe2, side: THREE.DoubleSide });
  const ledHaloMat = new THREE.MeshBasicMaterial({
    color: 0xff001e,
    transparent: true,
    opacity: ctx?.lightsOn ? 0.42 : 0.3,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'ZYX';

  // =========================================================================
  // 1. Sleek Tire Carcass, Tread & Dual Amber Sidewall Pinstripes
  // =========================================================================
  const tireProfile: THREE.Vector2[] = [
    new THREE.Vector2(2.61 * S, -hw * 0.93),
    new THREE.Vector2(2.74 * S, -tireHalfW * 0.95),
    new THREE.Vector2(2.94 * S, -tireHalfW),
    new THREE.Vector2(3.12 * S, -tireHalfW * 0.84),
    new THREE.Vector2(crownR - 0.002, -tireHalfW * 0.42),
    new THREE.Vector2(crownR, 0),
    new THREE.Vector2(crownR - 0.002, tireHalfW * 0.42),
    new THREE.Vector2(3.12 * S, tireHalfW * 0.84),
    new THREE.Vector2(2.94 * S, tireHalfW),
    new THREE.Vector2(2.74 * S, tireHalfW * 0.95),
    new THREE.Vector2(2.61 * S, hw * 0.93),
    new THREE.Vector2(2.61 * S, -hw * 0.93),
  ];
  const tireGeo = new THREE.LatheGeometry(tireProfile, 32);
  tireGeo.rotateX(Math.PI / 2);
  tireGeo.computeVertexNormals();
  const tire = new THREE.Mesh(tireGeo, tireCutMat);
  tire.castShadow = true;
  tire.receiveShadow = true;
  spinG.add(tire);

  // Dual amber sidewall accent pinstripes
  [-tireHalfW * 0.97, tireHalfW * 0.97].forEach((zSide) => {
    const pin = new THREE.Mesh(new THREE.TorusGeometry(2.88 * S, 0.014 * S, 4, 28), stripeMat);
    pin.position.z = zSide;
    pin.userData.isNonSolidHelper = true;
    spinG.add(pin);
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
    spinG.add(treadInst);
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
    spinG.add(ribInst);
  }

  // =========================================================================
  // 2. Profiled Carbon-Fiber Outer Rim Bead Flanges
  // =========================================================================
  const rimProfile = [
    new THREE.Vector2(rimInnerR, -hw),
    new THREE.Vector2(rimOuterR, -hw),
    new THREE.Vector2(rimOuterR, -hw * 0.89),
    new THREE.Vector2(2.61 * S, -hw * 0.86),
    new THREE.Vector2(2.58 * S, 0),
    new THREE.Vector2(2.61 * S, hw * 0.86),
    new THREE.Vector2(rimOuterR, hw * 0.89),
    new THREE.Vector2(rimOuterR, hw),
    new THREE.Vector2(rimInnerR, hw),
    new THREE.Vector2(rimInnerR, -hw),
  ];
  const rimGeo = new THREE.LatheGeometry(rimProfile, 28);
  rimGeo.rotateX(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, cfMat);
  rim.castShadow = true;
  rim.receiveShadow = true;
  spinG.add(rim);

  // Brass valve stem
  const valveStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024 * S, 0.028 * S, 0.22 * S, 6),
    m.copperAnodized
  );
  valveStem.position.set(0, -(isBatteryOnly ? 2.04 : 2.28) * S, 0);
  valveStem.userData.isNonSolidHelper = true;
  spinG.add(valveStem);

  // =========================================================================
  // 3. Rim-Wall 3-Layer Structural Battery Stack (2.2x thicker in battery_only mode!)
  // =========================================================================
  const anodeGroup = new THREE.Group();
  const anodeRing = new THREE.Mesh(makeRingLathe(anodeIn, anodeOut, rimBatteryAxial, 24), anodeMat);
  anodeRing.castShadow = true;
  anodeGroup.add(anodeRing);
  spinG.add(anodeGroup);

  const electrolyteGroup = new THREE.Group();
  const elecRing = new THREE.Mesh(makeRingLathe(elecIn, elecOut, rimBatteryAxial * 0.97, 24), electrolyteMat);
  elecRing.userData.isNonSolidHelper = true;
  electrolyteGroup.add(elecRing);
  spinG.add(electrolyteGroup);

  const cathodeGroup = new THREE.Group();
  const cathRing = new THREE.Mesh(makeRingLathe(cathIn, cathOut, rimBatteryAxial, 24), cathodeMat);
  cathRing.castShadow = true;
  cathodeGroup.add(cathRing);

  // 6 copper radial collector tabs
  const tabGeo = new THREE.BoxGeometry(0.1 * S, 0.1 * S, (isBatteryOnly ? 0.22 : 0.16) * S);
  const tabInst = new THREE.InstancedMesh(tabGeo, m.copperBusbar, 6);
  tabInst.userData.isNonSolidHelper = true;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const tabR = cathIn - 0.02 * S;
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
  // 4. Dual Inner-Rim Pure Neon Crimson COB LED Halos w/ White Hot Core
  // =========================================================================
  const buildLedHalo = (zPos: number) => {
    const g = new THREE.Group();
    g.position.z = zPos;

    const neon = new THREE.Mesh(new THREE.TorusGeometry(ledR, 0.024 * S, 5, 24), ledNeonMat);
    neon.userData.isNonSolidHelper = true;
    g.add(neon);

    const hot = new THREE.Mesh(new THREE.TorusGeometry(ledR - 0.007 * S, 0.011 * S, 4, 24), ledHotMat);
    hot.userData.isNonSolidHelper = true;
    g.add(hot);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(ledR - 0.004 * S, 0.064 * S, 4, 22), ledHaloMat);
    halo.userData.isNonSolidHelper = true;
    g.add(halo);
    return g;
  };
  const ledZ = hw * (isBatteryOnly ? 0.78 : 0.67);
  const ledLeftGroup = buildLedHalo(-ledZ);
  const ledRightGroup = buildLedHalo(ledZ);
  spinG.add(ledLeftGroup, ledRightGroup);

  // =========================================================================
  // 5. 6 Sculpted Twin-Rib Recessed CF Spokes w/ Copper Busbars & Bosses
  // =========================================================================
  const spokeStartR = hubOuterR - 0.03 * S;
  const spokeEndR = cathIn + 0.05 * S;
  const spokeLen = Math.max(0.4 * S, spokeEndR - spokeStartR);
  const spokeMidR = (spokeStartR + spokeEndR) * 0.5;
  const ribGeo = new THREE.BoxGeometry(spokeLen, (isBatteryOnly ? 0.062 : 0.052) * S, (isBatteryOnly ? 0.3 : 0.24) * S);
  const webGeo = new THREE.BoxGeometry(spokeLen - 0.02 * S, 0.16 * S, (isBatteryOnly ? 0.11 : 0.08) * S);
  const busGeo = new THREE.BoxGeometry(spokeLen - 0.04 * S, (isBatteryOnly ? 0.054 : 0.032) * S, (isBatteryOnly ? 0.14 : 0.098) * S);
  const bossGeo = new THREE.BoxGeometry(0.14 * S, 0.28 * S, (isBatteryOnly ? 0.34 : 0.28) * S);

  const webInst = new THREE.InstancedMesh(webGeo, cfDarkMat, 6);
  const busInst = new THREE.InstancedMesh(busGeo, m.copperBusbar, 6);
  const bossInst = new THREE.InstancedMesh(bossGeo, cfMat, 12);
  webInst.userData.isNonSolidHelper = true;
  busInst.userData.isNonSolidHelper = true;
  bossInst.userData.isNonSolidHelper = true;

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const nx = -sinA;
    const ny = cosA;

    // Twin flared solid CFRP ribs keep rim, battery stack, hub barrel & axle in ONE connected cluster
    [-1, 1].forEach((side) => {
      const lat = side * (isBatteryOnly ? 0.105 : 0.09) * S;
      const rib = new THREE.Mesh(ribGeo, cfMat);
      rib.position.set(cosA * spokeMidR + nx * lat, sinA * spokeMidR + ny * lat, 0);
      rib.rotation.z = a + side * 0.022;
      rib.castShadow = true;
      spinG.add(rib);
    });

    dummy.position.set(cosA * spokeMidR, sinA * spokeMidR, 0);
    dummy.rotation.set(0, 0, a);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    webInst.setMatrixAt(i, dummy.matrix);
    busInst.setMatrixAt(i, dummy.matrix);

    // Hub root gusset & outer rim boss
    dummy.position.set(cosA * (hubOuterR + 0.04 * S), sinA * (hubOuterR + 0.04 * S), 0);
    dummy.updateMatrix();
    bossInst.setMatrixAt(i * 2, dummy.matrix);
    dummy.position.set(cosA * (cathIn - 0.03 * S), sinA * (cathIn - 0.03 * S), 0);
    dummy.updateMatrix();
    bossInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  webInst.instanceMatrix.needsUpdate = true;
  busInst.instanceMatrix.needsUpdate = true;
  bossInst.instanceMatrix.needsUpdate = true;
  webInst.computeBoundingSphere();
  busInst.computeBoundingSphere();
  bossInst.computeBoundingSphere();
  spinG.add(webInst, busInst, bossInst);

  // =========================================================================
  // 6. Hub Barrel + Either Pure All-Battery Core (battery_only) OR Motor Core
  // =========================================================================
  const barrel = new THREE.Mesh(makeRingLathe(hubInnerR, hubOuterR, hubBarrelAxial, 24), cfDarkMat);
  barrel.castShadow = true;
  spinG.add(barrel);

  const halbachGroup = new THREE.Group();
  const stationaryGroup = new THREE.Group();
  spinG.add(halbachGroup, stationaryGroup);

  const phaseMats: THREE.MeshStandardMaterial[] = [];

  if (isBatteryOnly) {
    // PURE ALL-BATTERY HUB CORE (Zero Stator / Zero Magnets — packed with 28 21700 cells + concentric hub battery rings!)
    const cellShrinkMat = new THREE.MeshStandardMaterial({
      color: 0x1d63b8,
      metalness: 0.22,
      roughness: 0.34,
      clippingPlanes: clipPlanes,
      side: THREE.DoubleSide,
    });
    const hubAnodeSleeve = new THREE.Mesh(
      makeRingLathe(0.715 * S, 0.775 * S, hubBarrelAxial * 0.86, 22),
      anodeMat
    );
    hubAnodeSleeve.userData.isNonSolidHelper = true;
    halbachGroup.add(hubAnodeSleeve);

    const hubElecSleeve = new THREE.Mesh(
      makeRingLathe(0.67 * S, 0.71 * S, hubBarrelAxial * 0.84, 22),
      electrolyteMat
    );
    hubElecSleeve.userData.isNonSolidHelper = true;
    halbachGroup.add(hubElecSleeve);

    // 28 cylindrical 21700 lithium cells arranged in 2 concentric packs (18 outer + 10 inner)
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

    // Copper parallel busbar collector rings on both faces of the 28-cell hub pack
    [-cellLen * 0.52, cellLen * 0.52].forEach((cz) => {
      const busRing = new THREE.Mesh(makeRingLathe(0.28 * S, 0.62 * S, 0.03 * S, 20), m.copperBusbar);
      busRing.position.z = cz;
      busRing.userData.isNonSolidHelper = true;
      halbachGroup.add(busRing);
    });
  } else {
    // 24-Pole Halbach Neodymium Magnet Rotor (spins with barrel)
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
    const statorGroup = new THREE.Group();
    const statorCore = new THREE.Mesh(makeRingLathe(0.14 * S, 0.24 * S, 0.66 * S, 18), m.statorSteel);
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
    stationaryGroup.add(statorGroup);
  }

  // Annular Smart BMS Balancing PCB + 12 SMD ICs (present in both hub-motor and battery-only hubs)
  const bmsZ = (isBatteryOnly ? 0.51 : 0.45) * S;
  const bmsGroup = new THREE.Group();
  bmsGroup.position.z = bmsZ;
  const pcbRing = new THREE.Mesh(
    makeRingLathe(0.22 * S, (isBatteryOnly ? 0.74 : 0.49) * S, 0.036 * S, 22),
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

  // Dual ceramic bearing sky-blue seals
  [-(isBatteryOnly ? 0.54 : 0.46) * S, (isBatteryOnly ? 0.54 : 0.46) * S].forEach((bz) => {
    const seal = new THREE.Mesh(new THREE.TorusGeometry(0.165 * S, 0.022 * S, 5, 16), m.ceramicSeal);
    seal.position.z = bz;
    seal.userData.isNonSolidHelper = true;
    stationaryGroup.add(seal);
  });

  // Hollow chromoly torque axle & locknuts (solid structural dropout tie)
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.195, 12), m.steel);
  axle.rotation.x = Math.PI / 2;
  spinG.add(axle);
  [-0.096, 0.096].forEach((z) => {
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.012, 6), m.chrome);
    nut.rotation.x = Math.PI / 2;
    nut.position.z = z;
    spinG.add(nut);
  });

  // Left & Right CF Endcaps w/ titanium bolts & hub boss
  const makeEndcap = (zPos: number, sign: number) => {
    const g = new THREE.Group();
    g.position.z = zPos;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(hubOuterR, hubOuterR, 0.07 * S, 22), cfDarkMat);
    cap.rotation.x = Math.PI / 2;
    cap.castShadow = true;
    g.add(cap);

    const boss = new THREE.Mesh(
      new THREE.CylinderGeometry((isBatteryOnly ? 0.34 : 0.28) * S, (isBatteryOnly ? 0.34 : 0.28) * S, 0.11 * S, 16),
      sign > 0 ? m.cncBillet : cfMat
    );
    boss.rotation.x = Math.PI / 2;
    boss.position.z = sign * 0.04 * S;
    boss.userData.isNonSolidHelper = true;
    g.add(boss);

    if (isBatteryOnly) {
      // Glowing cyan/amber charge-ring accent on outer all-battery hub face
      const batAccent = new THREE.Mesh(
        new THREE.TorusGeometry(hubOuterR * 0.72, 0.022 * S, 5, 22),
        anodeMat
      );
      batAccent.position.z = sign * 0.042 * S;
      batAccent.userData.isNonSolidHelper = true;
      g.add(batAccent);
    }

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
  rotor.position.z = discSide * Math.max(isBatteryOnly ? 0.068 : 0.064, hw * (isBatteryOnly ? 1.44 : 1.32));
  spinG.add(rotor);

  if (showCassette && !isBatteryOnly) {
    const isoPitch = 0.0127;
    const cogTeeth = [28, 24, 21, 18, 16, 14, 12];
    for (let i = 0; i < cogTeeth.length; i++) {
      const t = cogTeeth[i];
      const rp = isoPitch / (2 * Math.sin(Math.PI / t));
      const cog = new THREE.Mesh(buildSprocketGeometry(rp, t, 0.0019), m.steel);
      cog.position.z = 0.061 + i * 0.0048;
      cog.userData.isNonSolidHelper = true;
      spinG.add(cog);
    }
  }

  // =========================================================================
  // 8. 18 Animated Inward Electrical Energy-Flow Orbs (3 per spoke)
  // =========================================================================
  const orbCount = 18;
  const orbGeo = new THREE.OctahedronGeometry(0.042 * S, 0);
  const orbMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const orbInst = new THREE.InstancedMesh(orbGeo, orbMat, orbCount);
  orbInst.userData.isNonSolidHelper = true;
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
  // 9. Animation & Axial Layer Explode Callbacks
  // =========================================================================
  let flowPhase = 0;
  ctx?.addAnimatedCallback?.((dt, elapsedSec, speedMph, maxSpeed) => {
    stationaryGroup.rotation.z = -spinG.rotation.z;

    const speedRatio = maxSpeed > 0 ? Math.min(1, speedMph / maxSpeed) : 0;
    const lightsOn = ctx.getLightsOn?.() ?? false;

    const pulse = 0.9 + Math.sin(elapsedSec * (lightsOn ? 3.8 : 2.4)) * 0.1;
    ledHaloMat.opacity = (lightsOn ? 0.44 : 0.3) * pulse;

    for (let p = 0; p < phaseMats.length; p++) {
      const wave = Math.max(0, Math.sin(elapsedSec * 14 - p * 2.094395));
      phaseMats[p].emissiveIntensity = 0.08 + speedRatio * (0.45 + 0.55 * wave);
    }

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

  ctx?.addExplodeCallback?.((r) => {
    anodeGroup.position.z = -r * 0.24;
    electrolyteGroup.position.z = -r * 0.16;
    cathodeGroup.position.z = -r * 0.08;
    ledLeftGroup.position.z = -ledZ - r * 0.12;
    ledRightGroup.position.z = ledZ + r * 0.12;
    halbachGroup.position.z = r * 0.11;
    bmsGroup.position.z = bmsZ + r * 0.22;
    endcapLeftGroup.position.z = -endcapZ - r * 0.28;
    endcapRightGroup.position.z = endcapZ + r * 0.28;
  });

  return spinG;
}

/**
 * Overlay adapter for Model 09 (hubless donut wheel).
 * Wraps the 3-layer rim-wall structural battery bands, pure neon crimson COB LED halos
 * w/ white hot core, and 18 circumferential animated energy orbs around the outer hubless rim
 * WITHOUT obstructing its open hollow center bore (R < 0.150 m).
 */
export function attachHublessStructuralRimBattery(
  rimSpinGroup: THREE.Group,
  ctx: BuildContext,
  opts: { rimInnerR?: number; rimOuterR?: number; halfWidth?: number } = {}
): void {
  const rimInnerR = opts.rimInnerR ?? 0.246;
  const rimOuterR = opts.rimOuterR ?? 0.262;
  const halfWidth = opts.halfWidth ?? 0.092;
  const clipPlanes = ctx.cutawayPlane ? [ctx.cutawayPlane] : [];

  const anodeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.72,
    roughness: 0.28,
    emissive: 0x78350f,
    emissiveIntensity: 0.16,
    clippingPlanes: clipPlanes,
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
    clippingPlanes: clipPlanes,
    side: THREE.DoubleSide,
  });
  const cathodeMat = new THREE.MeshStandardMaterial({
    color: 0x6366f1,
    metalness: 0.45,
    roughness: 0.34,
    clippingPlanes: clipPlanes,
    side: THREE.DoubleSide,
  });
  const ledNeonMat = new THREE.MeshBasicMaterial({ color: 0xff1122, side: THREE.DoubleSide });
  const ledHotMat = new THREE.MeshBasicMaterial({ color: 0xffdfe2, side: THREE.DoubleSide });
  const ledHaloMat = new THREE.MeshBasicMaterial({
    color: 0xff001e,
    transparent: true,
    opacity: ctx.lightsOn ? 0.42 : 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const bandDepth = 0.006;
  const zSide = halfWidth + 0.002;
  const stackGroup = new THREE.Group();

  const anodeBandL = new THREE.Mesh(makeRingLathe(rimInnerR + 0.009, rimOuterR, bandDepth, 32), anodeMat);
  const anodeBandR = anodeBandL.clone();
  anodeBandL.position.z = -zSide;
  anodeBandR.position.z = zSide;
  anodeBandL.userData.isNonSolidHelper = true;
  anodeBandR.userData.isNonSolidHelper = true;

  const elecBandL = new THREE.Mesh(makeRingLathe(rimInnerR + 0.004, rimInnerR + 0.0085, bandDepth, 32), electrolyteMat);
  const elecBandR = elecBandL.clone();
  elecBandL.position.z = -zSide;
  elecBandR.position.z = zSide;
  elecBandL.userData.isNonSolidHelper = true;
  elecBandR.userData.isNonSolidHelper = true;

  const cathBandL = new THREE.Mesh(makeRingLathe(rimInnerR - 0.001, rimInnerR + 0.0035, bandDepth, 32), cathodeMat);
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

  [ledLeftG, ledRightG].forEach((lg) => {
    const core = new THREE.Mesh(new THREE.TorusGeometry(ledR, 0.003, 5, 32), ledNeonMat);
    core.userData.isNonSolidHelper = true;
    const hot = new THREE.Mesh(new THREE.TorusGeometry(ledR - 0.0008, 0.0014, 4, 28), ledHotMat);
    hot.userData.isNonSolidHelper = true;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(ledR - 0.001, 0.0072, 4, 28), ledHaloMat);
    halo.userData.isNonSolidHelper = true;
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

  let orbitPhase = 0;
  ctx.addAnimatedCallback?.((dt, elapsedSec, speedMph, maxSpeed) => {
    const speedRatio = maxSpeed > 0 ? Math.min(1, speedMph / maxSpeed) : 0;
    const lightsOn = ctx.getLightsOn?.() ?? false;
    const pulse = 0.9 + Math.sin(elapsedSec * (lightsOn ? 3.8 : 2.4)) * 0.1;
    ledHaloMat.opacity = (lightsOn ? 0.44 : 0.28) * pulse;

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
    anodeBandL.position.z = -zSide - r * 0.09;
    anodeBandR.position.z = zSide + r * 0.09;
    elecBandL.position.z = -zSide - r * 0.055;
    elecBandR.position.z = zSide + r * 0.055;
    cathBandL.position.z = -zSide - r * 0.025;
    cathBandR.position.z = zSide + r * 0.025;
    ledLeftG.position.z = -(halfWidth - 0.003) - r * 0.13;
    ledRightG.position.z = halfWidth - 0.003 + r * 0.13;
  });
}
