import * as THREE from 'three';
import { registerCompartmentSubgroup, type BuildContext } from '../geometryHelpers';

/**
 * High-fidelity 1:1 Three.js implementation of the CF/Si Structural Battery Hub Motor
 * matching `/Users/h/Downloads/interactive_3d_structural_battery_hub_motor.html` in SI meters
 * (scale S = 0.10478 maps HTML outerR 3.245 -> 0.340 m for exact y=0 floor grounding).
 */
export function buildStructuralWheel00(ctx: BuildContext): void {
  const { mat: m } = ctx;

  const S = 0.34 / 3.245; // 1 HTML unit -> 0.104776 m (exact 0.340 m outer tire radius)
  const cy = 0.34;
  const clipPlanes = ctx.cutawayPlane ? [ctx.cutawayPlane] : [];

  const makeRingLathe = (rIn: number, rOut: number, depth: number, segs = 56): THREE.LatheGeometry => {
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
  };

  // Bright metallic-weave carbon-fiber & structural materials matching HTML viewer aesthetics
  const makeCutMat = (params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial =>
    new THREE.MeshStandardMaterial({
      side: THREE.DoubleSide,
      clipShadows: true,
      clippingPlanes: clipPlanes,
      ...params,
    });

  const cfMat = m.carbonTwill.clone();
  cfMat.color.setHex(0x9aa3b2);
  cfMat.roughness = 0.34;
  cfMat.metalness = 0.28;
  cfMat.clearcoat = 0.72;
  cfMat.side = THREE.DoubleSide;
  cfMat.clipShadows = true;
  cfMat.clippingPlanes = clipPlanes;

  const cfDarkMat = m.carbonTwill.clone();
  cfDarkMat.color.setHex(0x525a66);
  cfDarkMat.roughness = 0.42;
  cfDarkMat.metalness = 0.3;
  cfDarkMat.clearcoat = 0.45;
  cfDarkMat.side = THREE.DoubleSide;
  cfDarkMat.clipShadows = true;
  cfDarkMat.clippingPlanes = clipPlanes;

  const cuTrimMat = makeCutMat({ color: 0xd97736, roughness: 0.24, metalness: 0.88 });
  const alMat = makeCutMat({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.86 });
  const flangeMat = makeCutMat({ color: 0xdbeafe, roughness: 0.22, metalness: 0.88 });
  const boltMat = makeCutMat({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.92 });
  const tireRubberMat = makeCutMat({ color: 0x16191f, roughness: 0.86, metalness: 0.05 });
  const treadBlockMat = makeCutMat({ color: 0x111419, roughness: 0.92, metalness: 0.04 });
  const stripeMat = makeCutMat({ color: 0xf59e0b, roughness: 0.38, metalness: 0.22 });
  const valveMat = makeCutMat({ color: 0xd4af37, roughness: 0.28, metalness: 0.86 });

  const siAnodeMat = makeCutMat({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.68,
    bumpMap: m.carbonTwill.bumpMap,
    bumpScale: 0.0012,
  });
  const elecMat = makeCutMat({
    color: 0x0ea5e9,
    roughness: 0.16,
    metalness: 0.1,
    transparent: true,
    opacity: 0.84,
    emissive: 0x0284c7,
    emissiveIntensity: 0.18,
  });
  const cathodeMat = m.carbonTwill.clone();
  cathodeMat.color.setHex(0x6366f1);
  cathodeMat.roughness = 0.34;
  cathodeMat.metalness = 0.42;
  cathodeMat.side = THREE.DoubleSide;
  cathodeMat.clipShadows = true;
  cathodeMat.clippingPlanes = clipPlanes;

  const backIronMat = makeCutMat({ color: 0x475569, roughness: 0.35, metalness: 0.85 });
  const magNorthMat = makeCutMat({ color: 0xf43f5e, roughness: 0.22, metalness: 0.76 });
  const magSouthMat = makeCutMat({ color: 0x38bdf8, roughness: 0.22, metalness: 0.76 });
  const steelCoreMat = makeCutMat({ color: 0x64748b, roughness: 0.32, metalness: 0.86 });
  const pcbMat = m.bmsPcb.clone();
  pcbMat.side = THREE.DoubleSide;
  pcbMat.clipShadows = true;
  pcbMat.clippingPlanes = clipPlanes;
  const icMat = makeCutMat({ color: 0x111827, roughness: 0.4, metalness: 0.3 });
  const goldCapMat = makeCutMat({ color: 0xd4af37, roughness: 0.24, metalness: 0.88 });
  const raceMat = makeCutMat({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.94 });
  const sealMat = makeCutMat({ color: 0x0284c7, roughness: 0.45, metalness: 0.15 });
  const axleMat = makeCutMat({ color: 0x94a3b8, roughness: 0.28, metalness: 0.9 });
  const nutMat = makeCutMat({ color: 0x334155, roughness: 0.35, metalness: 0.82 });
  const rubberJacketMat = makeCutMat({ color: 0x18181b, roughness: 0.65, metalness: 0.1 });
  const redSealMat = makeCutMat({ color: 0xdc2626, roughness: 0.4, metalness: 0.1 });
  const pinGoldMat = makeCutMat({ color: 0xfbbf24, roughness: 0.2, metalness: 0.95 });

  // Pure unshaded crimson COB LED materials + additive halo matching HTML viewer
  const ledTrackMat = makeCutMat({ color: 0x18181b, roughness: 0.55, metalness: 0.4 });
  const ledCoreMat = new THREE.MeshBasicMaterial({ color: 0xffdfe2, side: THREE.DoubleSide });
  const ledNeonMat = new THREE.MeshBasicMaterial({ color: 0xff1122, side: THREE.DoubleSide });
  const ledGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff001e,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const dummy = new THREE.Object3D();
  const makeSpinPart = (primary = false): { partG: THREE.Group; spinG: THREE.Group } => {
    const partG = new THREE.Group();
    partG.position.set(0, cy, 0);
    const spinG = new THREE.Group();
    partG.add(spinG);
    if (primary) ctx.setRearWheelSpin(spinG);
    else ctx.addRearWheelSpin?.(spinG, 1);
    return { partG, spinG };
  };

  // =========================================================================
  // 1. 6-SPOKE CARBON-FIBER RIM FRAME, SCULPTED TWIN-RIB SPOKES & HUB BARREL
  // =========================================================================
  const wheelSpinRef: { group: THREE.Group | null } = { group: null };
  {
    const { partG, spinG } = makeSpinPart(true);
    wheelSpinRef.group = spinG;

    // Outer Fat-Tire Rim Bead Flanges via LatheGeometry (2.575..2.70)
    const rimPoints = [
      new THREE.Vector2(2.575 * S, -0.46 * S),
      new THREE.Vector2(2.7 * S, -0.46 * S),
      new THREE.Vector2(2.7 * S, -0.41 * S),
      new THREE.Vector2(2.61 * S, -0.4 * S),
      new THREE.Vector2(2.59 * S, -0.22 * S),
      new THREE.Vector2(2.58 * S, 0.0),
      new THREE.Vector2(2.59 * S, 0.22 * S),
      new THREE.Vector2(2.61 * S, 0.4 * S),
      new THREE.Vector2(2.7 * S, 0.41 * S),
      new THREE.Vector2(2.7 * S, 0.46 * S),
      new THREE.Vector2(2.575 * S, 0.46 * S),
      new THREE.Vector2(2.575 * S, -0.46 * S),
    ];
    const rimGeom = new THREE.LatheGeometry(rimPoints, 64);
    rimGeom.rotateX(Math.PI / 2);
    rimGeom.computeVertexNormals();
    const rimMesh = new THREE.Mesh(rimGeom, cfMat);
    rimMesh.castShadow = true;
    rimMesh.receiveShadow = true;
    spinG.add(rimMesh);

    // Compact Hub Motor Barrel Housing (0.49..0.58, depth 1.06)
    const barrel = new THREE.Mesh(makeRingLathe(0.49 * S, 0.58 * S, 1.06 * S, 56), cfDarkMat);
    barrel.castShadow = true;
    spinG.add(barrel);

    // 6 Sculpted Twin-Rib Recessed Spokes with embedded copper busbars, hub roots, rim bosses & lugs
    const webGeo = new THREE.BoxGeometry(0.15 * S, 1.82 * S, 0.08 * S);
    const busGeo = new THREE.BoxGeometry(0.032 * S, 1.8 * S, 0.098 * S);
    const ribGeo = new THREE.BoxGeometry(0.052 * S, 1.84 * S, 0.24 * S);
    const rootGeo = new THREE.BoxGeometry(0.26 * S, 0.14 * S, 0.28 * S);
    const bossGeo = new THREE.BoxGeometry(0.28 * S, 0.12 * S, 0.28 * S);
    const lugGeo = new THREE.CylinderGeometry(0.055 * S, 0.055 * S, 1.08 * S, 14);
    lugGeo.rotateX(Math.PI / 2);

    for (let i = 0; i < 6; i++) {
      const spokePivot = new THREE.Group();
      spokePivot.rotation.z = (i / 6) * Math.PI * 2;

      const webMesh = new THREE.Mesh(webGeo, cfDarkMat);
      webMesh.position.y = 1.48 * S;
      spokePivot.add(webMesh);

      const spokeBus = new THREE.Mesh(busGeo, cuTrimMat);
      spokeBus.position.y = 1.48 * S;
      spokeBus.userData.isNonSolidHelper = true;
      spokePivot.add(spokeBus);

      const leftRib = new THREE.Mesh(ribGeo, cfMat);
      leftRib.position.set(-0.09 * S, 1.48 * S, 0);
      leftRib.rotation.z = -0.022;
      leftRib.castShadow = true;
      spokePivot.add(leftRib);

      const rightRib = new THREE.Mesh(ribGeo, cfMat);
      rightRib.position.set(0.09 * S, 1.48 * S, 0);
      rightRib.rotation.z = 0.022;
      rightRib.castShadow = true;
      spokePivot.add(rightRib);

      const hubRoot = new THREE.Mesh(rootGeo, cfMat);
      hubRoot.position.y = 0.62 * S;
      spokePivot.add(hubRoot);

      const rimBoss = new THREE.Mesh(bossGeo, cfMat);
      rimBoss.position.y = 2.34 * S;
      spokePivot.add(rimBoss);

      const lugMesh = new THREE.Mesh(lugGeo, cfDarkMat);
      lugMesh.position.set(0, 0.58 * S, 0);
      lugMesh.userData.isNonSolidHelper = true;
      spokePivot.add(lugMesh);

      spinG.add(spokePivot);
    }

    ctx.registerPart(
      'w00_spokes_busbars',
      '6-Spoke CF Wheel Frame & Busbars',
      'Chassis',
      'Monocoque 6-spoke T800 2×2 twill carbon-fiber wheel chassis with recessed twin-rib spokes, embedded copper power busbars, outer rim bead flanges, and compact direct-drive hub barrel.',
      partG,
      [0, 0, 0]
    );
  }

  // =========================================================================
  // 2. 20" x 4.0" ALL-TERRAIN KNOBBY FAT TIRE + AMBER SIDEWALL PINSTRIPES
  // =========================================================================
  {
    const { partG, spinG } = makeSpinPart();
    const tireProfile = [
      new THREE.Vector2(2.61 * S, -0.43 * S),
      new THREE.Vector2(2.74 * S, -0.52 * S),
      new THREE.Vector2(2.94 * S, -0.55 * S),
      new THREE.Vector2(3.12 * S, -0.46 * S),
      new THREE.Vector2(3.21 * S, -0.24 * S),
      new THREE.Vector2(3.23 * S, 0.0),
      new THREE.Vector2(3.21 * S, 0.24 * S),
      new THREE.Vector2(3.12 * S, 0.46 * S),
      new THREE.Vector2(2.94 * S, 0.55 * S),
      new THREE.Vector2(2.74 * S, 0.52 * S),
      new THREE.Vector2(2.61 * S, 0.43 * S),
      new THREE.Vector2(2.61 * S, -0.43 * S),
    ];
    const carcassGeom = new THREE.LatheGeometry(tireProfile, 64);
    carcassGeom.rotateX(Math.PI / 2);
    carcassGeom.computeVertexNormals();
    const carcass = new THREE.Mesh(carcassGeom, tireRubberMat);
    carcass.castShadow = true;
    carcass.receiveShadow = true;
    spinG.add(carcass);

    // Dual amber sidewall accent pinstripes
    [-0.535 * S, 0.535 * S].forEach((zSide) => {
      const pin = new THREE.Mesh(new THREE.TorusGeometry(2.88 * S, 0.014 * S, 8, 64), stripeMat);
      pin.position.z = zSide;
      pin.userData.isNonSolidHelper = true;
      spinG.add(pin);
    });

    // 40 stations of 3D knobby center & shoulder lugs (instanced for crisp 60fps performance)
    const centerLugGeo = new THREE.BoxGeometry(0.18 * S, 0.085 * S, 0.24 * S);
    const shoulderLugGeo = new THREE.BoxGeometry(0.16 * S, 0.085 * S, 0.16 * S);
    const centerInst = new THREE.InstancedMesh(centerLugGeo, treadBlockMat, 40);
    const shoulderInst = new THREE.InstancedMesh(shoulderLugGeo, treadBlockMat, 80);
    centerInst.userData.isNonSolidHelper = true;
    shoulderInst.userData.isNonSolidHelper = true;
    centerInst.castShadow = true;
    shoulderInst.castShadow = true;

    const pObj = new THREE.Object3D();
    const cObj = new THREE.Object3D();
    pObj.add(cObj);
    let sIdx = 0;
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      pObj.rotation.set(0, 0, a);

      cObj.position.set(0, 3.205 * S, (i % 2 === 0 ? 0.05 : -0.05) * S);
      cObj.rotation.set(0, i % 2 === 0 ? 0.28 : -0.28, 0);
      pObj.updateMatrixWorld(true);
      centerInst.setMatrixAt(i, cObj.matrixWorld);

      cObj.position.set(0, 3.14 * S, -0.34 * S);
      cObj.rotation.set(-0.45, 0, 0);
      pObj.updateMatrixWorld(true);
      shoulderInst.setMatrixAt(sIdx++, cObj.matrixWorld);

      cObj.position.set(0, 3.14 * S, 0.34 * S);
      cObj.rotation.set(0.45, 0, 0);
      pObj.updateMatrixWorld(true);
      shoulderInst.setMatrixAt(sIdx++, cObj.matrixWorld);
    }
    centerInst.instanceMatrix.needsUpdate = true;
    shoulderInst.instanceMatrix.needsUpdate = true;
    centerInst.computeBoundingSphere();
    shoulderInst.computeBoundingSphere();
    spinG.add(centerInst, shoulderInst);

    // Brass Schrader valve stem
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.024 * S, 0.028 * S, 0.24 * S, 10), valveMat);
    valve.position.set(0, -2.26 * S, 0);
    valve.userData.isNonSolidHelper = true;
    spinG.add(valve);

    ctx.registerPart(
      'w00_tire_rim',
      '20" × 4.0" Knobby Fat Tire',
      'Wheels',
      'Sculpted high-volume all-terrain fat-tire carcass with 40 chevron center & shoulder cornering tread blocks, amber sidewall pinstripes, and brass valve stem.',
      partG,
      [0, 0, 0]
    );
  }

  // =========================================================================
  // 3. INNER RIM RED COB LED HALO RINGS + 3 REAL CRIMSON POINT LIGHTS
  // =========================================================================
  const rimLedLights: THREE.PointLight[] = [];
  const rimLedHalos: THREE.Mesh[] = [];
  {
    const { partG, spinG } = makeSpinPart();
    [-0.31 * S, 0.31 * S].forEach((zOff) => {
      const track = new THREE.Mesh(makeRingLathe(2.355 * S, 2.388 * S, 0.075 * S, 64), ledTrackMat);
      track.position.z = zOff;
      spinG.add(track);

      const neonTube = new THREE.Mesh(new THREE.TorusGeometry(2.352 * S, 0.024 * S, 12, 72), ledNeonMat);
      neonTube.position.z = zOff;
      neonTube.userData.isNonSolidHelper = true;
      spinG.add(neonTube);

      const hotCore = new THREE.Mesh(new THREE.TorusGeometry(2.345 * S, 0.011 * S, 8, 72), ledCoreMat);
      hotCore.position.z = zOff;
      hotCore.userData.isNonSolidHelper = true;
      spinG.add(hotCore);

      const haloTube = new THREE.Mesh(new THREE.TorusGeometry(2.348 * S, 0.068 * S, 12, 72), ledGlowMat.clone());
      haloTube.position.z = zOff;
      haloTube.userData.isNonSolidHelper = true;
      spinG.add(haloTube);
      rimLedHalos.push(haloTube);
    });

    // Bridge left/right tracks cleanly across inner rim channel for solid connectivity
    const trackBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.016 * S, 0.016 * S, 0.62 * S, 8), ledTrackMat);
    trackBridge.rotation.x = Math.PI / 2;
    trackBridge.position.set(2.37 * S, 0, 0);
    spinG.add(trackBridge);

    // 3 real crimson PointLights casting warm red glow onto the carbon-fiber spokes & hub barrel!
    [
      [0, 1.95 * S, 0.42 * S],
      [1.7 * S, -0.98 * S, 0.42 * S],
      [-1.7 * S, -0.98 * S, -0.42 * S],
    ].forEach(([lx, ly, lz]) => {
      const pt = new THREE.PointLight(0xff1428, 1.35, 0.72, 1.6);
      pt.position.set(lx, ly, lz);
      spinG.add(pt);
      rimLedLights.push(pt);
    });

    ctx.registerPart(
      'w00_led_halos',
      'Inner Rim Red COB LED Halo Rings',
      'Lighting',
      'Dual continuous high-density red COB LED neon strips recessed into both inner rim channels with hot core filaments, additive halos, and dynamic crimson rim illumination.',
      partG,
      [0, 0, 0.88 * S]
    );
  }

  // =========================================================================
  // 4. RIM-WALL SILICON-CARBON (Si/C) STRUCTURAL ANODE
  // =========================================================================
  {
    const { partG, spinG } = makeSpinPart();
    spinG.add(new THREE.Mesh(makeRingLathe(2.515 * S, 2.57 * S, 0.78 * S, 64), siAnodeMat));

    [-0.4 * S, 0.4 * S].forEach((tz) => {
      const trim = new THREE.Mesh(makeRingLathe(2.52 * S, 2.565 * S, 0.02 * S, 56), cuTrimMat);
      trim.position.z = tz;
      trim.userData.isNonSolidHelper = true;
      spinG.add(trim);
    });

    const grooveGeo = new THREE.BoxGeometry(0.02 * S, 0.03 * S, 0.8 * S);
    const grooveInst = new THREE.InstancedMesh(grooveGeo, cuTrimMat, 24);
    grooveInst.userData.isNonSolidHelper = true;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 2.57 * S, Math.sin(a) * 2.57 * S, 0);
      dummy.rotation.set(0, 0, a);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      grooveInst.setMatrixAt(i, dummy.matrix);
    }
    grooveInst.instanceMatrix.needsUpdate = true;
    grooveInst.computeBoundingSphere();
    spinG.add(grooveInst);

    ctx.registerPart(
      'w00_battery_anode',
      'Rim-Wall Si/C Structural Anode',
      'Powertrain',
      'Large-diameter silicon-carbon structural anode laminated beneath the outer rim bed with 24 axial cooling/bus grooves and copper collector trim rings.',
      partG,
      [0, 0, -2.95 * S]
    );
  }

  // =========================================================================
  // 5. RIM-WALL SOLID-STATE POLYMER STRUCTURAL ELECTROLYTE
  // =========================================================================
  {
    const { partG, spinG } = makeSpinPart();
    spinG.add(new THREE.Mesh(makeRingLathe(2.454 * S, 2.512 * S, 0.76 * S, 64), elecMat));

    ctx.registerPart(
      'w00_electrolyte',
      'Rim-Wall Solid-State Electrolyte',
      'Powertrain',
      'High-surface-area translucent cyan solid polymer electrolyte forming the middle structural rim wall for peak Li+ flux and heat dissipation.',
      partG,
      [0, 0, -1.95 * S]
    );
  }

  // =========================================================================
  // 6. RIM-WALL CARBON-FIBER STRUCTURAL CATHODE & 6 COLLECTOR TABS
  // =========================================================================
  {
    const { partG, spinG } = makeSpinPart();
    spinG.add(new THREE.Mesh(makeRingLathe(2.388 * S, 2.45 * S, 0.78 * S, 64), cathodeMat));

    const alCollar = new THREE.Mesh(makeRingLathe(2.392 * S, 2.444 * S, 0.025 * S, 56), alMat);
    alCollar.position.z = 0.4 * S;
    alCollar.userData.isNonSolidHelper = true;
    spinG.add(alCollar);

    const tabGeo = new THREE.BoxGeometry(0.08 * S, 0.09 * S, 0.16 * S);
    const tabInst = new THREE.InstancedMesh(tabGeo, cuTrimMat, 6);
    tabInst.userData.isNonSolidHelper = true;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 2.365 * S, Math.sin(a) * 2.365 * S, 0);
      dummy.rotation.set(0, 0, a);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tabInst.setMatrixAt(i, dummy.matrix);
    }
    tabInst.instanceMatrix.needsUpdate = true;
    tabInst.computeBoundingSphere();
    spinG.add(tabInst);

    ctx.registerPart(
      'w00_cathode',
      'Rim-Wall CF Structural Cathode',
      'Powertrain',
      'Continuous filament-wound indigo carbon-fiber cathode forming the inner structural rim wall with an aluminum seating collar and 6 radial copper collector tabs.',
      partG,
      [0, 0, -0.98 * S]
    );
  }

  // =========================================================================
  // 7. 24-POLE HALBACH NEODYMIUM MAGNET ROTOR RING
  // =========================================================================
  {
    const { partG, spinG } = makeSpinPart();
    spinG.add(new THREE.Mesh(makeRingLathe(0.455 * S, 0.485 * S, 0.76 * S, 56), backIronMat));

    const magGeo = new THREE.BoxGeometry(0.042 * S, 0.088 * S, 0.7 * S);
    const magNInst = new THREE.InstancedMesh(magGeo, magNorthMat, 12);
    const magSInst = new THREE.InstancedMesh(magGeo, magSouthMat, 12);
    magNInst.userData.isNonSolidHelper = true;
    magSInst.userData.isNonSolidHelper = true;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.43 * S, Math.sin(a) * 0.43 * S, 0);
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
    spinG.add(magNInst, magSInst);

    ctx.registerPart(
      'w00_halbach_rotor',
      'Halbach Neodymium Magnet Rotor',
      'Powertrain',
      '24 alternating N/S arc-segment neodymium magnets bonded inside the hub motor back-iron ring, concentrating flux inward toward the 18-slot copper stator.',
      partG,
      [0, 0, 1.45 * S]
    );
  }

  // =========================================================================
  // 8. 18-SLOT LAMINATED SILICON-STEEL STATOR CORE + T-TEETH & 3-PHASE COILS
  // =========================================================================
  const phaseMats = [0, 1, 2].map(() =>
    makeCutMat({
      color: 0xd97736,
      roughness: 0.25,
      metalness: 0.86,
      emissive: 0xf97316,
      emissiveIntensity: 0.08,
    })
  );
  {
    const partG = new THREE.Group();
    partG.position.set(0, cy, 0);
    partG.add(new THREE.Mesh(makeRingLathe(0.14 * S, 0.24 * S, 0.66 * S, 44), steelCoreMat));

    const stemGeo = new THREE.BoxGeometry(0.14 * S, 0.042 * S, 0.64 * S);
    const shoeGeo = new THREE.BoxGeometry(0.028 * S, 0.095 * S, 0.65 * S);
    const coilGeo = new THREE.BoxGeometry(0.095 * S, 0.072 * S, 0.71 * S);

    const stemInst = new THREE.InstancedMesh(stemGeo, steelCoreMat, 18);
    const shoeInst = new THREE.InstancedMesh(shoeGeo, steelCoreMat, 18);
    stemInst.userData.isNonSolidHelper = true;
    shoeInst.userData.isNonSolidHelper = true;

    const phaseInsts = phaseMats.map((pm) => {
      const inst = new THREE.InstancedMesh(coilGeo, pm, 6);
      inst.userData.isNonSolidHelper = true;
      return inst;
    });

    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);

      dummy.position.set(cosA * 0.3 * S, sinA * 0.3 * S, 0);
      dummy.rotation.set(0, 0, a);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      stemInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(cosA * 0.375 * S, sinA * 0.375 * S, 0);
      dummy.updateMatrix();
      shoeInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(cosA * 0.295 * S, sinA * 0.295 * S, 0);
      dummy.updateMatrix();
      phaseInsts[i % 3].setMatrixAt(Math.floor(i / 3), dummy.matrix);
    }
    stemInst.instanceMatrix.needsUpdate = true;
    shoeInst.instanceMatrix.needsUpdate = true;
    stemInst.computeBoundingSphere();
    shoeInst.computeBoundingSphere();
    partG.add(stemInst, shoeInst);
    phaseInsts.forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      partG.add(inst);
    });

    ctx.registerPart(
      'w00_stator_coils',
      '18-Slot Laminated Copper Stator',
      'Powertrain',
      'Stationary 18-pole silicon-steel electromagnetic core with T-shaped teeth wound with high-fill 3-phase enameled copper coils.',
      partG,
      [0, 0, 2.35 * S]
    );
  }

  // =========================================================================
  // 9. INTEGRATED ANNULAR BMS PCB, 12 ICs, 12 GOLD CAPACITORS & 6 COPPER BUSBARS
  // =========================================================================
  {
    const partG = new THREE.Group();
    partG.position.set(0, cy, 0.45 * S);
    partG.add(new THREE.Mesh(makeRingLathe(0.22 * S, 0.49 * S, 0.035 * S, 56), pcbMat));

    const icGeo = new THREE.BoxGeometry(0.065 * S, 0.05 * S, 0.032 * S);
    const capGeo = new THREE.CylinderGeometry(0.018 * S, 0.018 * S, 0.035 * S, 10);
    capGeo.rotateX(Math.PI / 2);
    const icInst = new THREE.InstancedMesh(icGeo, icMat, 12);
    const capInst = new THREE.InstancedMesh(capGeo, goldCapMat, 12);
    icInst.userData.isNonSolidHelper = true;
    capInst.userData.isNonSolidHelper = true;

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.35 * S, Math.sin(a) * 0.35 * S, 0.028 * S);
      dummy.rotation.set(0, 0, a);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      icInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(Math.cos(a + 0.25) * 0.42 * S, Math.sin(a + 0.25) * 0.42 * S, 0.028 * S);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      capInst.setMatrixAt(i, dummy.matrix);
    }
    icInst.instanceMatrix.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    icInst.computeBoundingSphere();
    capInst.computeBoundingSphere();
    partG.add(icInst, capInst);

    const barGeo = new THREE.BoxGeometry(0.24 * S, 0.045 * S, 0.035 * S);
    const barInst = new THREE.InstancedMesh(barGeo, cuTrimMat, 6);
    barInst.userData.isNonSolidHelper = true;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.36 * S, Math.sin(a) * 0.36 * S, -0.032 * S);
      dummy.rotation.set(0, 0, a);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      barInst.setMatrixAt(i, dummy.matrix);
    }
    barInst.instanceMatrix.needsUpdate = true;
    barInst.computeBoundingSphere();
    partG.add(barInst);

    ctx.registerPart(
      'w00_bms_pcb',
      'Annular BMS PCB & Copper Busbars',
      'Powertrain',
      'Concentric 80A smart BMS PCB with 12 balancing ICs, 12 gold decoupling capacitors, and 6 radial copper busbars receiving current from the spoke conductors.',
      partG,
      [0, 0, (3.35 - 0.45) * S]
    );
  }

  // =========================================================================
  // 10. NON-DRIVE (LEFT) CARBON-FIBER ENDCAP & TITANIUM FASTENERS
  // =========================================================================
  {
    const { partG, spinG } = makeSpinPart();
    partG.position.set(0, cy, -0.56 * S);

    spinG.add(new THREE.Mesh(makeRingLathe(0.22 * S, 0.59 * S, 0.07 * S, 56), cfDarkMat));
    const bossL = new THREE.Mesh(makeRingLathe(0.22 * S, 0.38 * S, 0.09 * S, 44), cfMat);
    bossL.position.z = -0.02 * S;
    spinG.add(bossL);

    const boltGeo = new THREE.CylinderGeometry(0.028 * S, 0.028 * S, 0.04 * S, 10);
    boltGeo.rotateX(Math.PI / 2);
    const boltInst = new THREE.InstancedMesh(boltGeo, boltMat, 6);
    boltInst.userData.isNonSolidHelper = true;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.52 * S, Math.sin(a) * 0.52 * S, -0.045 * S);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      boltInst.setMatrixAt(i, dummy.matrix);
    }
    boltInst.instanceMatrix.needsUpdate = true;
    boltInst.computeBoundingSphere();
    spinG.add(boltInst);

    ctx.registerPart(
      'w00_hub_barrel',
      'Left CF Endcap & Ti Fasteners',
      'Bodywork',
      'Precision-molded non-drive carbon-fiber cover plate with stiffening boss, O-ring seal seat, and 6 countersunk titanium M5 bolts.',
      partG,
      [0, 0, (-4.25 + 0.56) * S]
    );
  }

  // =========================================================================
  // 11. DRIVE-SIDE (RIGHT) ENDCAP & SCALLOPED 6-BOLT ROTOR FLANGE
  //     Also slides open via "Open Bays" / "Service Cover"!
  // =========================================================================
  {
    const { partG, spinG } = makeSpinPart();
    partG.position.set(0, cy, 0.56 * S);

    const capSlideGroup = new THREE.Group();
    spinG.add(capSlideGroup);

    capSlideGroup.add(new THREE.Mesh(makeRingLathe(0.22 * S, 0.59 * S, 0.07 * S, 56), cfDarkMat));

    // Machined 7075-T6 silver alloy scalloped 6-bolt rotor flange
    const flangeHub = new THREE.Mesh(makeRingLathe(0.16 * S, 0.27 * S, 0.14 * S, 44), flangeMat);
    flangeHub.position.z = 0.09 * S;
    capSlideGroup.add(flangeHub);

    const earGeo = makeRingLathe(0.024 * S, 0.056 * S, 0.14 * S, 16);
    const earInst = new THREE.InstancedMesh(earGeo, flangeMat, 6);
    earInst.userData.isNonSolidHelper = true;
    const boltGeo = new THREE.CylinderGeometry(0.028 * S, 0.028 * S, 0.04 * S, 10);
    boltGeo.rotateX(Math.PI / 2);
    const boltInst = new THREE.InstancedMesh(boltGeo, boltMat, 6);
    boltInst.userData.isNonSolidHelper = true;

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.28 * S, Math.sin(a) * 0.28 * S, 0.09 * S);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      earInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(Math.cos(a) * 0.52 * S, Math.sin(a) * 0.52 * S, 0.045 * S);
      dummy.updateMatrix();
      boltInst.setMatrixAt(i, dummy.matrix);
    }
    earInst.instanceMatrix.needsUpdate = true;
    boltInst.instanceMatrix.needsUpdate = true;
    earInst.computeBoundingSphere();
    boltInst.computeBoundingSphere();
    capSlideGroup.add(earInst, boltInst);

    registerCompartmentSubgroup(ctx, {
      id: 'w00_endcap_service',
      partId: 'w00_endcaps',
      label: 'Service Endcap Cover',
      group: capSlideGroup,
      pivotLocal: [0, 0, 0],
      slideVec: [0, 0, 0.14],
      motionType: 'slide',
    });

    ctx.registerPart(
      'w00_endcaps',
      'Right CF Endcap & 6-Bolt Rotor Flange',
      'Bodywork',
      'Drive-side structural carbon-fiber hub cover featuring a scalloped 7075-T6 6-bolt rotor flange and 6 perimeter titanium screws; slides open for quick BMS inspection.',
      partG,
      [0, 0, (4.35 - 0.56) * S]
    );
  }

  // =========================================================================
  // 12. DUAL SEALED HYBRID CERAMIC HUB BEARINGS (6004-2RS)
  // =========================================================================
  {
    const partG = new THREE.Group();
    partG.position.set(0, cy, 0);
    [-0.46 * S, 0.46 * S].forEach((zPos) => {
      const outer = new THREE.Mesh(makeRingLathe(0.18 * S, 0.22 * S, 0.11 * S, 36), raceMat);
      outer.position.z = zPos;
      partG.add(outer);

      const inner = new THREE.Mesh(makeRingLathe(0.125 * S, 0.15 * S, 0.11 * S, 36), raceMat);
      inner.position.z = zPos;
      partG.add(inner);

      const seal = new THREE.Mesh(makeRingLathe(0.15 * S, 0.18 * S, 0.09 * S, 36), sealMat);
      seal.position.z = zPos;
      partG.add(seal);
    });
    // Inner spacer sleeve connects both bearings cleanly in one rigid cluster
    partG.add(new THREE.Mesh(makeRingLathe(0.125 * S, 0.142 * S, 0.92 * S, 24), raceMat));

    ctx.registerPart(
      'w00_brake_disc',
      'Dual Sealed Ceramic Hub Bearings',
      'Drivetrain',
      'Precision 6004-2RS hybrid Si3N4 ceramic deep-groove bearings with 440C steel races and sky-blue waterproof lip seals.',
      partG,
      [0, 0, 0]
    );
  }

  // =========================================================================
  // 13. HOLLOW CHROMOLY TORQUE AXLE & LOCKNUT HARDWARE
  // =========================================================================
  {
    const partG = new THREE.Group();
    partG.position.set(0, cy, 0);
    partG.add(new THREE.Mesh(makeRingLathe(0.065 * S, 0.12 * S, 2.05 * S, 36), axleMat));

    [-0.86 * S, 0.86 * S].forEach((zNut) => {
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * S, 0.18 * S, 0.14 * S, 6), nutMat);
      nut.rotation.x = Math.PI / 2;
      nut.position.z = zNut;
      partG.add(nut);
    });

    ctx.registerPart(
      'w00_bearings_axle',
      'Hollow Chromoly Torque Axle & Locknuts',
      'Drivetrain',
      'Heat-treated 4140 chromoly hollow torque shaft with M14×1.5 hex locknuts and internal conduit bore for routing the 3-phase & BMS harness.',
      partG,
      [0, 0, 5.45 * S]
    );
  }

  // =========================================================================
  // 14. WATERPROOF JULET 9-PIN HARNESS, STRAIN BOOT & COMPANION LEAD
  // =========================================================================
  {
    const partG = new THREE.Group();
    partG.position.set(0, cy, 0);

    // Strain relief boot exiting hollow axle
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * S, 0.11 * S, 0.22 * S, 16), rubberJacketMat);
    boot.rotation.x = Math.PI / 2;
    boot.position.set(0, 0, 1.04 * S);
    partG.add(boot);

    // Sweeping main trunk cable
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.0, 0.95 * S),
      new THREE.Vector3(0.18 * S, 0.28 * S, 1.32 * S),
      new THREE.Vector3(0.68 * S, 0.18 * S, 1.48 * S),
      new THREE.Vector3(0.95 * S, -0.42 * S, 1.24 * S),
      new THREE.Vector3(0.65 * S, -0.95 * S, 1.05 * S),
    ]);
    partG.add(new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 32, 0.042 * S, 10, false), rubberJacketMat));

    // Inline waterproof Julet 9-pin plug w/ red O-ring seal
    const plugMain = new THREE.Mesh(new THREE.CylinderGeometry(0.068 * S, 0.062 * S, 0.26 * S, 14), rubberJacketMat);
    plugMain.position.set(0.6 * S, -1.04 * S, 1.02 * S);
    plugMain.rotation.set(0.25, 0.1, 0.42);
    partG.add(plugMain);

    const plugRing = new THREE.Mesh(new THREE.CylinderGeometry(0.072 * S, 0.072 * S, 0.032 * S, 14), redSealMat);
    plugRing.position.set(0.56 * S, -1.12 * S, 1.0 * S);
    plugRing.rotation.set(0.25, 0.1, 0.42);
    plugRing.userData.isNonSolidHelper = true;
    partG.add(plugRing);

    // Companion spare extension lead beside harness (marked non-solid helper so connectivity graph stays clean)
    const extLead = new THREE.Group();
    extLead.position.set(1.25 * S, -1.35 * S, 0.72 * S);
    extLead.rotation.set(0.2, -0.35, 0.62);
    const extWire = new THREE.Mesh(new THREE.CylinderGeometry(0.032 * S, 0.032 * S, 1.15 * S, 10), rubberJacketMat);
    const extHead = new THREE.Mesh(new THREE.CylinderGeometry(0.068 * S, 0.068 * S, 0.24 * S, 14), rubberJacketMat);
    extHead.position.y = 0.62 * S;
    const extSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.072 * S, 0.072 * S, 0.03 * S, 14), redSealMat);
    extSeal.position.y = 0.68 * S;
    const extPin = new THREE.Mesh(new THREE.CylinderGeometry(0.042 * S, 0.042 * S, 0.1 * S, 10), pinGoldMat);
    extPin.position.y = -0.6 * S;
    [extWire, extHead, extSeal, extPin].forEach((mesh) => {
      mesh.userData.isNonSolidHelper = true;
      extLead.add(mesh);
    });
    partG.add(extLead);

    ctx.registerPart(
      'w00_cassette',
      'Waterproof Julet Phase & BMS Harness',
      'Powertrain',
      'Axle-exit strain-relief grommet, sweeping 9-pin motor/BMS trunk cable, and waterproof quick-disconnect extension pigtail with crimson O-ring seals and gold contacts.',
      partG,
      [0, 0, 6.35 * S]
    );
  }

  // =========================================================================
  // 18 ANIMATED 3-STAGE ENERGY-FLOW PULSES + EXPLODE GUIDE AXIS
  // =========================================================================
  const orbCount = 18;
  const orbGeo = new THREE.SphereGeometry(0.042 * S, 8, 8);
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
  const orbPhases: number[] = [];
  for (let i = 0; i < orbCount; i++) {
    orbPhases.push(i / orbCount);
    orbInst.setColorAt(i, i % 2 === 0 ? amberCol : cyanCol);
    dummy.position.set(0, 0, 0);
    dummy.scale.set(0.001, 0.001, 0.001);
    dummy.updateMatrix();
    orbInst.setMatrixAt(i, dummy.matrix);
  }
  orbInst.instanceMatrix.needsUpdate = true;
  if (orbInst.instanceColor) orbInst.instanceColor.needsUpdate = true;

  // Attach orbs to stationary stator group's parent coordinates via the spokes part? Better: put in a lightweight helper group on wheel root
  const fxGroup = new THREE.Group();
  fxGroup.position.set(0, cy, 0);
  fxGroup.add(orbInst);

  // Subtle golden dashed centerline explode axis (visible when exploded > 0%)
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, -5.2 * S),
    new THREE.Vector3(0, 0, 7.2 * S),
  ]);
  const axisMat = new THREE.LineDashedMaterial({
    color: 0xf59e0b,
    dashSize: 0.16 * S,
    gapSize: 0.12 * S,
    transparent: true,
    opacity: 0,
  });
  const axisLine = new THREE.Line(axisGeo, axisMat);
  axisLine.computeLineDistances();
  fxGroup.add(axisLine);

  // Attach fxGroup cleanly to the axle part so it gets disposed with the model (zero extra part count)
  if (wheelSpinRef.group?.parent?.parent) {
    wheelSpinRef.group.parent.parent.add(fxGroup);
  }

  let currentExplode = 0;
  ctx.addExplodeCallback?.((r) => {
    currentExplode = r;
    axisMat.opacity = Math.min(0.55, r * 0.65);
  });

  ctx.addAnimatedCallback?.((dt, elapsedSec, speedMph, maxSpeed) => {
    const speedRatio = maxSpeed > 0 ? Math.min(1, speedMph / maxSpeed) : 0;
    const lightsOn = ctx.getLightsOn?.() ?? false;

    // Breathing glow on inner-rim crimson COB LEDs & real crimson point lights
    const ledPulse = 0.9 + Math.sin(elapsedSec * (lightsOn ? 3.8 : 2.2)) * 0.1;
    const lightBoost = lightsOn ? 1.85 : 1.35;
    rimLedLights.forEach((l) => {
      l.intensity = lightBoost * ledPulse;
    });
    rimLedHalos.forEach((h) => {
      (h.material as THREE.MeshBasicMaterial).opacity = (lightsOn ? 0.44 : 0.34) * ledPulse;
    });

    // 3-phase electromagnetic stator coil wave
    for (let p = 0; p < 3; p++) {
      const wave = Math.max(0, Math.sin(elapsedSec * 12 + p * ((Math.PI * 2) / 3)));
      phaseMats[p].emissiveIntensity = speedRatio > 0.02 ? 0.1 + speedRatio * wave * 0.72 : 0.06;
    }

    // 3-Stage Energy-Flow Pulses: Rim-Wall Battery -> Spokes -> BMS -> Stator (even while exploded!)
    const wheelRotZ = wheelSpinRef.group ? wheelSpinRef.group.rotation.z : 0;
    const zAnode = -2.95 * S * currentExplode;
    const zCathode = -0.98 * S * currentExplode;
    const zStator = 2.35 * S * currentExplode;
    const zBMS = (0.45 + (3.35 - 0.45) * currentExplode) * S;

    const flowStep = dt * (0.38 + speedRatio * 1.45);
    orbMat.opacity = speedRatio > 0.02 ? 0.94 : 0.65;
    for (let i = 0; i < orbCount; i++) {
      orbPhases[i] = (orbPhases[i] + flowStep) % 1.0;
      const t = orbPhases[i];
      const isAnodeStream = i % 2 === 0;
      const spokeAngle = wheelRotZ + ((i % 6) / 6) * Math.PI * 2 + Math.PI / 2;

      let r: number;
      let z: number;
      if (t < 0.55) {
        const u = t / 0.55;
        z = THREE.MathUtils.lerp(isAnodeStream ? zAnode : zCathode, 0, u);
        r = THREE.MathUtils.lerp(isAnodeStream ? 2.54 * S : 2.42 * S, 0.56 * S, u);
      } else if (t < 0.8) {
        const u = (t - 0.55) / 0.25;
        z = THREE.MathUtils.lerp(0, zBMS, u);
        r = THREE.MathUtils.lerp(0.56 * S, 0.36 * S, u);
      } else {
        const u = (t - 0.8) / 0.2;
        z = THREE.MathUtils.lerp(zBMS, zStator, u);
        r = THREE.MathUtils.lerp(0.36 * S, 0.29 * S, u);
      }

      const sc = 0.75 + Math.sin(t * Math.PI) * 0.55;
      dummy.position.set(Math.cos(spokeAngle) * r, Math.sin(spokeAngle) * r, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      orbInst.setMatrixAt(i, dummy.matrix);
    }
    orbInst.instanceMatrix.needsUpdate = true;
  });
}
