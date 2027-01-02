import * as THREE from 'three';
import {
  registerCompartmentSubgroup,
  registerLabelAnchor,
  type BuildContext,
  type WheelViewState,
} from '../geometryHelpers';
import {
  createGreaseFilmCollar,
  createPrecisionBallBearing,
} from '../modules/bearingAndTribology';
import {
  createInternalRoutingGrommet,
  createOringSealRing,
  createStandardFastenerBolt,
} from '../modules/tubeRoutingAndHardware';

/**
 * High-fidelity SI-meter Three.js implementation of the CF/Si Structural Battery Hub Motor (`01 Wheel`).
 * - Closed box-section 2×2 twill carbon-fiber monocoque rim sealing all internal solid-state battery layers by default.
 * - 6 sculpted tapered filleted aero-blade CF spokes on unified `i * 60°` angles (aligned 1:1 with cathode collector tabs)
 *   flowing smoothly from a molded hub-spider collar into the closed inner CF rim liner, with recessed internal copper busbars.
 * - Brass Schrader valve centered cleanly at 270° (-Y) midway between the 240° and 300° spokes with rubber rim grommet.
 * - Recessed dark-anodized LED channels with smoked-ruby COB diffusers strictly obeying the `Lights` toggle (zero glare when OFF).
 * - Single continuous coaxial axle-exit waterproof Julet 9-pin motor/BMS harness (zero detached floating leads).
 * - 90° quarter-section stepped cutaway & axial explode revealing internal battery stack, busbars, Halbach rotor, stator & BMS on demand.
 */
export function buildStructuralWheel00(ctx: BuildContext): void {
  const { mat: m } = ctx;

  const S = 0.34 / 3.245; // Exact 0.340 m outer tire radius for y=0 studio grounding
  const cy = 0.34;
  const outerClipPlanes = ctx.cutawayPlanes ?? (ctx.cutawayPlane ? [ctx.cutawayPlane] : []);
  const useQuarterCut = Boolean(ctx.cutawayPlanes && ctx.cutawayPlanes.length >= 2);
  const stepPlanesA = ctx.cutawaySteppedPlanes?.[0] ?? outerClipPlanes;
  const stepPlanesB = ctx.cutawaySteppedPlanes?.[1] ?? outerClipPlanes;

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

  // Creates a sculpted continuous tapered aero-blade spoke profile along +X from hub collar into inner CF rim liner
  const createSculptedSpokeGeo = (): THREE.ExtrudeGeometry => {
    const r0 = 0.54 * S; // Deeply socketed inside hub-spider collar (0.68*S)
    const r1 = 0.92 * S; // End of hub root fillet
    const r2 = 2.04 * S; // Start of rim seat fillet
    const r3 = 2.368 * S; // Deeply socketed into closed CF inner rim liner (2.335*S)
    const wHub = 0.185 * S;
    const wMidIn = 0.088 * S;
    const wMidOut = 0.078 * S;
    const wRim = 0.17 * S;

    const shape = new THREE.Shape();
    shape.moveTo(r0, -wHub);
    shape.quadraticCurveTo(r0 + 0.14 * S, -wHub * 0.92, r1, -wMidIn);
    shape.lineTo(r2, -wMidOut);
    shape.quadraticCurveTo(r3 - 0.13 * S, -wRim * 0.88, r3, -wRim);
    shape.lineTo(r3, wRim);
    shape.quadraticCurveTo(r3 - 0.13 * S, wRim * 0.88, r2, wMidOut);
    shape.lineTo(r1, wMidIn);
    shape.quadraticCurveTo(r0 + 0.14 * S, wHub * 0.92, r0, wHub);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.21 * S,
      bevelEnabled: true,
      bevelThickness: 0.022 * S,
      bevelSize: 0.018 * S,
      bevelSegments: 2,
      curveSegments: 10,
    });
    geo.translate(0, 0, -0.105 * S);
    geo.computeVertexNormals();
    return geo;
  };

  const makeCutMat = (
    params: THREE.MeshStandardMaterialParameters,
    planes: THREE.Plane[] = outerClipPlanes,
    useIntersection = useQuarterCut
  ): THREE.MeshStandardMaterial =>
    new THREE.MeshStandardMaterial({
      side: THREE.DoubleSide,
      clipShadows: true,
      clippingPlanes: planes,
      clipIntersection: useIntersection,
      ...params,
    });

  // Applies active quarter-section cutaway planes cleanly to shared hardware groups
  const applyOuterCutaway = <T extends THREE.Object3D>(obj: T): T => {
    if (outerClipPlanes.length === 0) return obj;
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const mat = mesh.material;
        if (mat instanceof THREE.MeshStandardMaterial) {
          mat.clippingPlanes = outerClipPlanes;
          mat.clipIntersection = useQuarterCut;
          mat.clipShadows = true;
        }
      }
    });
    return obj;
  };

  // Sleek aerospace 2×2 twill carbon-fiber materials (exterior casing sliced cleanly in 90° quarter-section)
  const cfMat = m.carbonTwill.clone();
  cfMat.color.setHex(0x8c96a6);
  cfMat.roughness = 0.32;
  cfMat.metalness = 0.28;
  cfMat.clearcoat = 0.72;
  cfMat.side = THREE.DoubleSide;
  cfMat.clipShadows = true;
  cfMat.clippingPlanes = outerClipPlanes;
  cfMat.clipIntersection = useQuarterCut;

  const cfDarkMat = m.carbonTwill.clone();
  cfDarkMat.color.setHex(0x4b5360);
  cfDarkMat.roughness = 0.4;
  cfDarkMat.metalness = 0.3;
  cfDarkMat.clearcoat = 0.48;
  cfDarkMat.side = THREE.DoubleSide;
  cfDarkMat.clipShadows = true;
  cfDarkMat.clippingPlanes = outerClipPlanes;
  cfDarkMat.clipIntersection = useQuarterCut;

  // Unclipped metallic materials for internal conductors & exposed cutaway core detail
  const cuInternalMat = new THREE.MeshStandardMaterial({
    color: 0xd97736,
    roughness: 0.24,
    metalness: 0.88,
    side: THREE.DoubleSide,
  });
  const cuAnodeTrimMat = makeCutMat({ color: 0xd97736, roughness: 0.24, metalness: 0.88 }, stepPlanesA);
  const alMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.86,
    side: THREE.DoubleSide,
  });
  const flangeMat = makeCutMat({ color: 0xdbeafe, roughness: 0.22, metalness: 0.88 });
  const tireRubberMat = makeCutMat({ color: 0x16191f, roughness: 0.86, metalness: 0.05 });
  const treadBlockMat = makeCutMat({ color: 0x111419, roughness: 0.92, metalness: 0.04 });
  const stripeMat = makeCutMat({ color: 0xf59e0b, roughness: 0.38, metalness: 0.22 });
  const valveMat = makeCutMat({ color: 0xd4af37, roughness: 0.28, metalness: 0.86 });
  const grommetMat = makeCutMat({ color: 0x14161a, roughness: 0.72, metalness: 0.08 });

  // Stepped internal solid-state battery materials (Anode steps past CF, Electrolyte steps past Anode, Cathode full)
  const siAnodeMat = makeCutMat(
    {
      color: 0xf59e0b,
      roughness: 0.28,
      metalness: 0.68,
      bumpMap: m.carbonTwill.bumpMap,
      bumpScale: 0.0012,
    },
    stepPlanesA
  );
  const elecMat = makeCutMat(
    {
      color: 0x0ea5e9,
      roughness: 0.16,
      metalness: 0.1,
      transparent: true,
      opacity: 0.86,
      emissive: 0x0284c7,
      emissiveIntensity: 0.16,
    },
    stepPlanesB
  );
  const cathodeMat = m.carbonTwill.clone();
  cathodeMat.color.setHex(0x6366f1);
  cathodeMat.roughness = 0.34;
  cathodeMat.metalness = 0.42;
  cathodeMat.side = THREE.DoubleSide;

  const backIronMat = makeCutMat({ color: 0x475569, roughness: 0.35, metalness: 0.85 }, stepPlanesA);
  const magNorthMat = makeCutMat({ color: 0xf43f5e, roughness: 0.22, metalness: 0.76 }, stepPlanesB);
  const magSouthMat = makeCutMat({ color: 0x38bdf8, roughness: 0.22, metalness: 0.76 }, stepPlanesB);
  const steelCoreMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.86, side: THREE.DoubleSide });
  const pcbMat = m.bmsPcb.clone();
  pcbMat.side = THREE.DoubleSide;
  const icMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide });
  const goldCapMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.24, metalness: 0.88, side: THREE.DoubleSide });
  const raceMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.94, side: THREE.DoubleSide });
  const sealMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45, metalness: 0.15, side: THREE.DoubleSide });
  const axleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.9, side: THREE.DoubleSide });
  const nutMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.82, side: THREE.DoubleSide });
  const rubberJacketMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.62, metalness: 0.12 });
  const collarAlumMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.85 });
  const redSealMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.12 });
  const pinGoldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.2, metalness: 0.95 });

  // Recessed smoked-ruby COB LED diffuser (dark stealth trim when OFF, crisp crimson COB when Lights = ON)
  const ledTrackMat = makeCutMat({ color: 0x15181e, roughness: 0.48, metalness: 0.52 });
  const ledDiffuserMat = makeCutMat({
    color: 0x261216,
    roughness: 0.24,
    metalness: 0.16,
    emissive: 0xff1628,
    emissiveIntensity: 0.0,
  });
  const ledCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffdfe2,
    side: THREE.DoubleSide,
    clippingPlanes: outerClipPlanes,
    clipIntersection: useQuarterCut,
  });
  const ledGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff0f28,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    clippingPlanes: outerClipPlanes,
    clipIntersection: useQuarterCut,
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

  // Internal visibility groups toggled cleanly by WheelViewState (hidden by default when sealed!)
  const rimInternalGroups: Array<{ partId: string; group: THREE.Object3D }> = [];
  const hubInternalGroups: Array<{ partId: string; group: THREE.Object3D }> = [];
  const spokeBusbarsGroup = new THREE.Group();
  spokeBusbarsGroup.visible = false;

  // =========================================================================
  // 1. SEALED MONOCOQUE 6-SPOKE CARBON-FIBER RIM, FILLETED SPOKES & HUB BARREL
  // =========================================================================
  const wheelSpinRef: { group: THREE.Group | null } = { group: null };
  {
    const { partG, spinG } = makeSpinPart(true);
    wheelSpinRef.group = spinG;

    // Closed Box-Section Monocoque Carbon-Fiber Rim (outer tire beads + left/right CF sidewalls + inner CF liner)
    // Completely seals the internal battery cavity (r = 2.388..2.570*S, z = ±0.39*S) at rest!
    const rimPoints = [
      new THREE.Vector2(2.335 * S, -0.415 * S),
      new THREE.Vector2(2.36 * S, -0.445 * S),
      new THREE.Vector2(2.58 * S, -0.445 * S),
      new THREE.Vector2(2.61 * S, -0.46 * S),
      new THREE.Vector2(2.7 * S, -0.46 * S),
      new THREE.Vector2(2.7 * S, -0.41 * S),
      new THREE.Vector2(2.61 * S, -0.4 * S),
      new THREE.Vector2(2.59 * S, -0.22 * S),
      new THREE.Vector2(2.58 * S, 0.0),
      new THREE.Vector2(2.59 * S, 0.22 * S),
      new THREE.Vector2(2.61 * S, 0.4 * S),
      new THREE.Vector2(2.7 * S, 0.41 * S),
      new THREE.Vector2(2.7 * S, 0.46 * S),
      new THREE.Vector2(2.61 * S, 0.46 * S),
      new THREE.Vector2(2.58 * S, 0.445 * S),
      new THREE.Vector2(2.36 * S, 0.445 * S),
      new THREE.Vector2(2.335 * S, 0.415 * S),
      new THREE.Vector2(2.335 * S, -0.415 * S),
    ];
    const rimGeom = new THREE.LatheGeometry(rimPoints, 64);
    rimGeom.rotateX(Math.PI / 2);
    rimGeom.computeVertexNormals();
    const rimMesh = new THREE.Mesh(rimGeom, cfMat);
    rimMesh.castShadow = true;
    rimMesh.receiveShadow = true;
    spinG.add(rimMesh);

    // Viton moisture-barrier O-rings seated along left/right solid-state cell-ring rim cover lips
    [-0.448 * S, 0.448 * S].forEach((zLip) => {
      const lipSeal = createOringSealRing({
        radius: 2.565 * S,
        tubeR: 0.012 * S,
        pos: [0, 0, zLip],
        axis: [0, 0, zLip > 0 ? 1 : -1],
        name: `w00_cell_ring_cover_oring_${zLip > 0 ? 'r' : 'l'}`,
      });
      spinG.add(applyOuterCutaway(lipSeal));
    });

    // Compact Hub Motor Barrel Housing (0.49..0.58, depth 1.06) + Molded Hub-Spider Collar Flange (0.56..0.67, depth 0.34)
    const barrel = new THREE.Mesh(makeRingLathe(0.49 * S, 0.58 * S, 1.06 * S, 56), cfDarkMat);
    barrel.castShadow = true;
    spinG.add(barrel);

    const spiderProfile = [
      new THREE.Vector2(0.56 * S, -0.185 * S),
      new THREE.Vector2(0.645 * S, -0.155 * S),
      new THREE.Vector2(0.675 * S, -0.115 * S),
      new THREE.Vector2(0.675 * S, 0.115 * S),
      new THREE.Vector2(0.645 * S, 0.155 * S),
      new THREE.Vector2(0.56 * S, 0.185 * S),
      new THREE.Vector2(0.56 * S, -0.185 * S),
    ];
    const spiderGeo = new THREE.LatheGeometry(spiderProfile, 56);
    spiderGeo.rotateX(Math.PI / 2);
    spiderGeo.computeVertexNormals();
    const hubSpiderCollar = new THREE.Mesh(spiderGeo, cfMat);
    hubSpiderCollar.castShadow = true;
    spinG.add(hubSpiderCollar);

    // 6 Sculpted Tapered Monocoque Carbon-Fiber Aero-Blade Spokes at UNIFIED i * 60° (0°, 60°, 120°, 180°, 240°, 300°)
    // Zero hub gaps, smooth curved hub/rim fillets, axially inside [-0.132*S, +0.132*S] (clear of LED channels at ±0.355*S!)
    const spokeGeo = createSculptedSpokeGeo();
    const busGeo = new THREE.BoxGeometry(1.86 * S, 0.042 * S, 0.082 * S);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spokeMesh = new THREE.Mesh(spokeGeo, cfMat);
      spokeMesh.rotation.z = a;
      spokeMesh.castShadow = true;
      spokeMesh.receiveShadow = true;
      spinG.add(spokeMesh);

      // Internal recessed copper power busbar (enclosed inside CF spoke blade; visible ONLY on Cutaway or Explode!)
      const busMesh = new THREE.Mesh(busGeo, cuInternalMat);
      busMesh.position.set(Math.cos(a) * 1.46 * S, Math.sin(a) * 1.46 * S, 0);
      busMesh.rotation.z = a;
      busMesh.userData.isNonSolidHelper = true;
      spokeBusbarsGroup.add(busMesh);
    }
    spinG.add(spokeBusbarsGroup);

    ctx.registerPart(
      'w00_spokes_busbars',
      '6-Spoke Monocoque CF Rim & Busbars',
      'Chassis',
      'Sealed box-section T800 2×2 twill carbon-fiber wheel chassis with closed rim sidewalls, smoothly filleted 6-spoke aero blades, hub-spider collar, and recessed internal copper power busbars.',
      partG,
      [0, 0, 0]
    );
    registerLabelAnchor(ctx, {
      id: 'w00_spokes_busbars_part',
      partId: 'w00_spokes_busbars',
      tier: 'part',
      label: '6-Spoke CF Rim & Frame',
      detail: 'Sealed T800 2×2 twill carbon wheel chassis with internal copper busbars',
      category: 'Chassis',
      targetObject: partG,
      localOffset: [1.45 * S, 0.84 * S, 0],
      leaderDir: [0.8, 0.6, 0],
    });
    registerLabelAnchor(ctx, {
      id: 'w00_spokes_busbars_sub_rim',
      partId: 'w00_spokes_busbars',
      label: 'Sealed CF Rim Box-Section',
      detail: 'Closed carbon-fiber rim cheeks & inner liner enclosing the battery stack',
      category: 'Chassis',
      targetObject: partG,
      localOffset: [2.52 * S, 0.35 * S, 0.42 * S],
      leaderDir: [1, 0.2, 0.3],
    });
    registerLabelAnchor(ctx, {
      id: 'w00_spokes_busbars_sub_bus',
      partId: 'w00_spokes_busbars',
      label: 'Recessed Copper Spoke Busbars',
      detail: 'Internal radial C110 copper conductors feeding hub BMS (visible on Cutaway/Explode)',
      category: 'Powertrain',
      targetObject: spokeBusbarsGroup,
      localOffset: [1.45 * S, 0, 0],
      leaderDir: [0.9, -0.3, 0.4],
    });
    registerLabelAnchor(ctx, {
      id: 'w00_spokes_busbars_sub_hub',
      partId: 'w00_spokes_busbars',
      label: 'Compact CF Hub Barrel',
      detail: 'Structural outer hub drum with molded spoke-spider flange',
      category: 'Chassis',
      targetObject: partG,
      localOffset: [0.58 * S, -0.25 * S, 0],
      leaderDir: [0.7, -0.6, 0],
    });
  }

  // =========================================================================
  // 2. 20" x 4.0" ALL-TERRAIN KNOBBY FAT TIRE + CENTERED BRASS SCHRADER VALVE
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

    // 40 stations of 3D knobby center & shoulder lugs (instanced)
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

    // Brass Schrader valve stem + rubber grommet + knurled cap centered at 270° (-Y), 30° clear of 240° & 300° spokes!
    const valveGrommet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044 * S, 0.048 * S, 0.048 * S, 12),
      grommetMat
    );
    valveGrommet.position.set(0, -2.33 * S, 0);
    valveGrommet.userData.isNonSolidHelper = true;
    spinG.add(valveGrommet);

    const valve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.023 * S, 0.026 * S, 0.2 * S, 12),
      valveMat
    );
    valve.position.set(0, -2.23 * S, 0);
    valve.userData.isNonSolidHelper = true;
    spinG.add(valve);

    const valveCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028 * S, 0.028 * S, 0.06 * S, 10),
      grommetMat
    );
    valveCap.position.set(0, -2.11 * S, 0);
    valveCap.userData.isNonSolidHelper = true;
    spinG.add(valveCap);

    ctx.registerPart(
      'w00_tire_rim',
      '20" × 4.0" Knobby Fat Tire',
      'Wheels',
      'Sculpted high-volume all-terrain fat-tire carcass with 40 chevron center & shoulder cornering tread blocks, amber sidewall pinstripes, and centered brass Schrader valve stem.',
      partG,
      [0, 0, -4.9 * S]
    );
    registerLabelAnchor(ctx, {
      id: 'w00_tire_rim_part',
      partId: 'w00_tire_rim',
      tier: 'part',
      label: '20" × 4.0" Knobby Fat Tire',
      detail: '40-station chevron tread carcass + amber sidewall pinstripe',
      category: 'Wheels',
      targetObject: partG,
      localOffset: [0, 3.18 * S, 0],
      leaderDir: [0, 1, -0.5],
    });
    registerLabelAnchor(ctx, {
      id: 'w00_tire_rim_sub_valve',
      partId: 'w00_tire_rim',
      label: 'Brass Schrader Valve',
      detail: 'Centered between bottom spokes with sealed rubber rim grommet',
      category: 'Wheels',
      targetObject: partG,
      localOffset: [0, -2.22 * S, 0],
      leaderDir: [0, -1, -0.3],
    });
  }

  // =========================================================================
  // 3. RECESSED INNER-RIM SMOKED COB LED CHANNELS (STRICT `Lights` TOGGLE)
  // =========================================================================
  const rimLedLights: THREE.PointLight[] = [];
  const rimLedHalos: THREE.Mesh[] = [];
  const rimLedCores: THREE.Mesh[] = [];
  {
    const { partG, spinG } = makeSpinPart();
    // Recessed cleanly along both outer inner-rim chamfers (z = ±0.355*S), ~20 mm clear of spoke blades!
    [-0.355 * S, 0.355 * S].forEach((zOff) => {
      const track = new THREE.Mesh(makeRingLathe(2.326 * S, 2.362 * S, 0.072 * S, 64), ledTrackMat);
      track.position.z = zOff;
      spinG.add(track);

      const diffuser = new THREE.Mesh(new THREE.TorusGeometry(2.33 * S, 0.018 * S, 12, 72), ledDiffuserMat);
      diffuser.position.z = zOff;
      diffuser.userData.isNonSolidHelper = true;
      spinG.add(diffuser);

      const hotCore = new THREE.Mesh(new THREE.TorusGeometry(2.326 * S, 0.008 * S, 8, 72), ledCoreMat);
      hotCore.position.z = zOff;
      hotCore.visible = false;
      hotCore.userData.isNonSolidHelper = true;
      spinG.add(hotCore);
      rimLedCores.push(hotCore);

      const haloTube = new THREE.Mesh(new THREE.TorusGeometry(2.328 * S, 0.026 * S, 12, 72), ledGlowMat.clone());
      haloTube.position.z = zOff;
      haloTube.visible = false;
      haloTube.userData.isNonSolidHelper = true;
      spinG.add(haloTube);
      rimLedHalos.push(haloTube);
    });

    // Bridge left/right tracks cleanly along inner rim channel for single-cluster topology
    const trackBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * S, 0.014 * S, 0.71 * S, 8), ledTrackMat);
    trackBridge.rotation.x = Math.PI / 2;
    trackBridge.position.set(2.345 * S, 0, 0);
    spinG.add(trackBridge);

    // 3 short-range localized crimson rim PointLights (strictly OFF when Lights = OFF!)
    [
      [0, 2.0 * S, 0.36 * S],
      [1.73 * S, -1.0 * S, 0.36 * S],
      [-1.73 * S, -1.0 * S, -0.36 * S],
    ].forEach(([lx, ly, lz]) => {
      const pt = new THREE.PointLight(0xff182c, 0, 0.34, 2.2);
      pt.position.set(lx, ly, lz);
      pt.visible = false;
      spinG.add(pt);
      rimLedLights.push(pt);
    });

    ctx.registerPart(
      'w00_led_halos',
      'Recessed Inner-Rim COB LED Channels',
      'Lighting',
      'Dual flush-recessed anodized aluminum inner-rim LED tracks with smoked-ruby polycarbonate COB diffusers that remain stealth dark when off and illuminate smoothly when Lights are toggled on.',
      partG,
      [0, 0, 0.88 * S]
    );
    registerLabelAnchor(ctx, {
      id: 'w00_led_halos_part',
      partId: 'w00_led_halos',
      tier: 'part',
      label: 'Recessed COB LED Channels',
      detail: 'Dual smoked-ruby inner-rim LED strips (toggle via Lights)',
      category: 'Lighting',
      targetObject: partG,
      localOffset: [1.65 * S, -1.65 * S, 0.35 * S],
      leaderDir: [0.7, -0.7, 0.3],
    });
  }

  // =========================================================================
  // 4. RIM-WALL SILICON-CARBON (Si/C) STRUCTURAL ANODE (SEALED INSIDE BY DEFAULT)
  // =========================================================================
  {
    const { partG, spinG } = makeSpinPart();
    const visG = new THREE.Group();
    visG.visible = false;
    spinG.add(visG);
    rimInternalGroups.push({ partId: 'w00_battery_anode', group: visG });

    visG.add(new THREE.Mesh(makeRingLathe(2.515 * S, 2.57 * S, 0.76 * S, 64), siAnodeMat));

    [-0.385 * S, 0.385 * S].forEach((tz) => {
      const trim = new THREE.Mesh(makeRingLathe(2.52 * S, 2.565 * S, 0.02 * S, 56), cuAnodeTrimMat);
      trim.position.z = tz;
      trim.userData.isNonSolidHelper = true;
      visG.add(trim);
    });

    const grooveGeo = new THREE.BoxGeometry(0.02 * S, 0.03 * S, 0.76 * S);
    const grooveInst = new THREE.InstancedMesh(grooveGeo, cuAnodeTrimMat, 24);
    grooveInst.userData.isNonSolidHelper = true;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 2.568 * S, Math.sin(a) * 2.568 * S, 0);
      dummy.rotation.set(0, 0, a);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      grooveInst.setMatrixAt(i, dummy.matrix);
    }
    grooveInst.instanceMatrix.needsUpdate = true;
    grooveInst.computeBoundingSphere();
    visG.add(grooveInst);

    ctx.registerPart(
      'w00_battery_anode',
      'Rim-Wall Si/C Structural Anode',
      'Powertrain',
      'Large-diameter silicon-carbon structural anode sealed inside the carbon rim cavity with 24 axial cooling grooves and copper collector trim rings (revealed on Cutaway or Explode).',
      partG,
      [0, 0, -2.95 * S]
    );
    registerLabelAnchor(ctx, {
      id: 'w00_battery_anode_part',
      partId: 'w00_battery_anode',
      tier: 'part',
      label: 'Si/C Structural Anode',
      detail: 'Outer rim-wall silicon-carbon anode ring w/ cooling grooves',
      category: 'Powertrain',
      targetObject: visG,
      localOffset: [-1.85 * S, 1.75 * S, 0],
      leaderDir: [-0.8, 0.7, -0.4],
    });
  }

  // =========================================================================
  // 5. RIM-WALL SOLID-STATE POLYMER ELECTROLYTE (SEALED INSIDE BY DEFAULT)
  // =========================================================================
  {
    const { partG, spinG } = makeSpinPart();
    const visG = new THREE.Group();
    visG.visible = false;
    spinG.add(visG);
    rimInternalGroups.push({ partId: 'w00_electrolyte', group: visG });

    visG.add(new THREE.Mesh(makeRingLathe(2.454 * S, 2.512 * S, 0.74 * S, 64), elecMat));

    ctx.registerPart(
      'w00_electrolyte',
      'Rim-Wall Solid-State Electrolyte',
      'Powertrain',
      'High-surface-area translucent cyan solid polymer electrolyte sealed inside the structural rim wall for peak Li+ flux and heat dissipation.',
      partG,
      [0, 0, -1.95 * S]
    );
    registerLabelAnchor(ctx, {
      id: 'w00_electrolyte_part',
      partId: 'w00_electrolyte',
      tier: 'part',
      label: 'Solid-State Electrolyte',
      detail: 'Translucent cyan Li+ ion-conducting polymer separator',
      category: 'Powertrain',
      targetObject: visG,
      localOffset: [-2.42 * S, 0.55 * S, 0],
      leaderDir: [-1, 0.2, -0.3],
    });
  }

  // =========================================================================
  // 6. RIM-WALL CF STRUCTURAL CATHODE & 6 SPOKE-ALIGNED COLLECTOR TABS (SEALED)
  // =========================================================================
  {
    const { partG, spinG } = makeSpinPart();
    const visG = new THREE.Group();
    visG.visible = false;
    spinG.add(visG);
    rimInternalGroups.push({ partId: 'w00_cathode', group: visG });

    visG.add(new THREE.Mesh(makeRingLathe(2.388 * S, 2.45 * S, 0.72 * S, 64), cathodeMat));

    const alCollar = new THREE.Mesh(makeRingLathe(2.392 * S, 2.444 * S, 0.02 * S, 56), alMat);
    alCollar.position.z = 0.36 * S;
    alCollar.userData.isNonSolidHelper = true;
    visG.add(alCollar);

    // 6 radial copper collector tabs aligned EXACTLY at i * 60° (0° error with all 6 spokes!)
    const tabGeo = new THREE.BoxGeometry(0.085 * S, 0.088 * S, 0.14 * S);
    const tabInst = new THREE.InstancedMesh(tabGeo, cuInternalMat, 6);
    tabInst.userData.isNonSolidHelper = true;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 2.382 * S, Math.sin(a) * 2.382 * S, 0);
      dummy.rotation.set(0, 0, a);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tabInst.setMatrixAt(i, dummy.matrix);
    }
    tabInst.instanceMatrix.needsUpdate = true;
    tabInst.computeBoundingSphere();
    visG.add(tabInst);

    ctx.registerPart(
      'w00_cathode',
      'Rim-Wall CF Structural Cathode',
      'Powertrain',
      'Continuous filament-wound indigo carbon-fiber cathode sealed inside the inner rim liner with an aluminum seating collar and 6 spoke-aligned radial copper collector tabs.',
      partG,
      [0, 0, -0.98 * S]
    );
    registerLabelAnchor(ctx, {
      id: 'w00_cathode_part',
      partId: 'w00_cathode',
      tier: 'part',
      label: 'CF Structural Cathode',
      detail: 'Indigo filament-wound cathode + 6 spoke-aligned copper tabs',
      category: 'Powertrain',
      targetObject: visG,
      localOffset: [-1.85 * S, -1.55 * S, 0],
      leaderDir: [-0.8, -0.7, -0.2],
    });
  }

  // =========================================================================
  // 7. 24-POLE HALBACH NEODYMIUM MAGNET ROTOR RING (SEALED INSIDE HUB)
  // =========================================================================
  {
    const { partG, spinG } = makeSpinPart();
    const visG = new THREE.Group();
    visG.visible = false;
    spinG.add(visG);
    hubInternalGroups.push({ partId: 'w00_halbach_rotor', group: visG });

    visG.add(new THREE.Mesh(makeRingLathe(0.455 * S, 0.485 * S, 0.76 * S, 56), backIronMat));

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
    visG.add(magNInst, magSInst);

    ctx.registerPart(
      'w00_halbach_rotor',
      'Halbach Neodymium Magnet Rotor',
      'Powertrain',
      '24 alternating N/S arc-segment neodymium magnets bonded inside the hub motor back-iron ring, concentrating flux inward toward the 18-slot copper stator.',
      partG,
      [0, 0, 1.45 * S]
    );
    registerLabelAnchor(ctx, {
      id: 'w00_halbach_rotor_part',
      partId: 'w00_halbach_rotor',
      tier: 'part',
      label: '24-Pole Halbach Rotor',
      detail: 'Alternating N/S neodymium arc magnets inside hub back-iron',
      category: 'Powertrain',
      targetObject: visG,
      localOffset: [0, 0.48 * S, 0],
      leaderDir: [0, 1, 0.3],
    });
  }

  // =========================================================================
  // 8. 18-SLOT LAMINATED SILICON-STEEL STATOR CORE + 3-PHASE COILS (SEALED)
  // =========================================================================
  const phaseMats = [0, 1, 2].map(
    () =>
      new THREE.MeshStandardMaterial({
        color: 0xd97736,
        roughness: 0.25,
        metalness: 0.86,
        emissive: 0xf97316,
        emissiveIntensity: 0.08,
        side: THREE.DoubleSide,
      })
  );
  {
    const partG = new THREE.Group();
    partG.position.set(0, cy, 0);
    const visG = new THREE.Group();
    visG.visible = false;
    partG.add(visG);
    hubInternalGroups.push({ partId: 'w00_stator_coils', group: visG });

    visG.add(new THREE.Mesh(makeRingLathe(0.14 * S, 0.24 * S, 0.66 * S, 44), steelCoreMat));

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
    visG.add(stemInst, shoeInst);
    phaseInsts.forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      visG.add(inst);
    });

    ctx.registerPart(
      'w00_stator_coils',
      '18-Slot Laminated Copper Stator',
      'Powertrain',
      'Stationary 18-pole silicon-steel electromagnetic core with T-shaped teeth wound with high-fill 3-phase enameled copper coils.',
      partG,
      [0, 0, 2.35 * S]
    );
    registerLabelAnchor(ctx, {
      id: 'w00_stator_coils_part',
      partId: 'w00_stator_coils',
      tier: 'part',
      label: '18-Slot Copper Stator',
      detail: '3-phase laminated silicon-steel electromagnetic core',
      category: 'Powertrain',
      targetObject: visG,
      localOffset: [0.34 * S, 0.16 * S, 0],
      leaderDir: [0.8, 0.5, 0.4],
    });
  }

  // =========================================================================
  // 9. INTEGRATED ANNULAR BMS PCB, 12 ICs & 6 COPPER BUSBARS (SEALED INSIDE HUB)
  // =========================================================================
  {
    const partG = new THREE.Group();
    partG.position.set(0, cy, 0.45 * S);
    const visG = new THREE.Group();
    visG.visible = false;
    partG.add(visG);
    hubInternalGroups.push({ partId: 'w00_bms_pcb', group: visG });

    visG.add(new THREE.Mesh(makeRingLathe(0.22 * S, 0.49 * S, 0.035 * S, 56), pcbMat));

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
    visG.add(icInst, capInst);

    const barGeo = new THREE.BoxGeometry(0.24 * S, 0.045 * S, 0.035 * S);
    const barInst = new THREE.InstancedMesh(barGeo, cuInternalMat, 6);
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
    visG.add(barInst);

    // Dual-bore routing grommet sealing BMS sense & phase busbars into the hollow torque axle
    visG.add(
      createInternalRoutingGrommet({
        pos: [0.22 * S, 0, 0],
        normal: [-1, 0, 0],
        tangent: [0, 0, 1],
        boreCount: 2,
        withSleeve: true,
        label: 'w00_bms_busbar_axle_grommet',
      })
    );

    ctx.registerPart(
      'w00_bms_pcb',
      'Annular BMS PCB & Copper Busbars',
      'Powertrain',
      'Concentric 80A smart BMS PCB with 12 balancing ICs, 12 gold decoupling capacitors, and 6 radial copper busbars receiving current from the spoke conductors.',
      partG,
      [0, 0, (3.35 - 0.45) * S]
    );
    registerLabelAnchor(ctx, {
      id: 'w00_bms_pcb_part',
      partId: 'w00_bms_pcb',
      tier: 'part',
      label: 'Annular Smart BMS PCB',
      detail: '80A active cell balancing board w/ 12 ICs & 12 capacitors',
      category: 'Powertrain',
      targetObject: visG,
      localOffset: [0, -0.46 * S, 0],
      leaderDir: [0.2, -1, 0.5],
    });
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

    // Viton moisture-barrier O-ring sealing non-drive endcap against hub barrel lip
    spinG.add(
      applyOuterCutaway(
        createOringSealRing({
          radius: 0.588 * S,
          tubeR: 0.01 * S,
          pos: [0, 0, 0.033 * S],
          axis: [0, 0, 1],
          name: 'w00_left_endcap_oring',
        })
      )
    );

    // 6 standardized ISO 4762 M5 stainless cap screws + DIN 125 washers around non-drive endcap perimeter
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      spinG.add(
        applyOuterCutaway(
          createStandardFastenerBolt({
            size: 'M5',
            pos: [Math.cos(a) * 0.52 * S, Math.sin(a) * 0.52 * S, -0.035 * S],
            axis: [0, 0, -1],
            lengthMm: 7,
            withWasher: true,
            name: `w00_left_endcap_m5_${i}`,
          })
        )
      );
    }

    ctx.registerPart(
      'w00_hub_barrel',
      'Left CF Endcap & Ti Fasteners',
      'Bodywork',
      'Precision-molded non-drive carbon-fiber cover plate with stiffening boss, O-ring seal seat, and 6 countersunk titanium M5 bolts.',
      partG,
      [0, 0, (-4.25 + 0.56) * S]
    );
    registerLabelAnchor(ctx, {
      id: 'w00_hub_barrel_part',
      partId: 'w00_hub_barrel',
      tier: 'part',
      label: 'Left CF Endcap & Ti Bolts',
      detail: 'Non-drive carbon-fiber hub cover w/ 6 M5 titanium bolts',
      category: 'Bodywork',
      targetObject: partG,
      localOffset: [-0.45 * S, -0.45 * S, 0],
      leaderDir: [-0.7, -0.7, -0.7],
    });
  }

  // =========================================================================
  // 11. DRIVE-SIDE (RIGHT) ENDCAP & SCALLOPED 6-BOLT ROTOR FLANGE
  //     Slides open via "Open Bays" to expose the internal BMS & stator!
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

    // Viton moisture-barrier O-ring sealing drive-side service endcap against hub barrel lip
    capSlideGroup.add(
      applyOuterCutaway(
        createOringSealRing({
          radius: 0.588 * S,
          tubeR: 0.01 * S,
          pos: [0, 0, -0.033 * S],
          axis: [0, 0, 1],
          name: 'w00_right_endcap_oring',
        })
      )
    );

    const earGeo = makeRingLathe(0.024 * S, 0.056 * S, 0.14 * S, 16);
    const earInst = new THREE.InstancedMesh(earGeo, flangeMat, 6);
    earInst.userData.isNonSolidHelper = true;

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 0.28 * S, Math.sin(a) * 0.28 * S, 0.09 * S);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      earInst.setMatrixAt(i, dummy.matrix);

      // Standardized ISO 4762 M5 stainless cap screw + DIN 125 washer around drive-side cover perimeter
      capSlideGroup.add(
        applyOuterCutaway(
          createStandardFastenerBolt({
            size: 'M5',
            pos: [Math.cos(a) * 0.52 * S, Math.sin(a) * 0.52 * S, 0.035 * S],
            axis: [0, 0, 1],
            lengthMm: 7,
            withWasher: true,
            name: `w00_right_endcap_m5_${i}`,
          })
        )
      );
    }
    earInst.instanceMatrix.needsUpdate = true;
    earInst.computeBoundingSphere();
    capSlideGroup.add(earInst);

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
    registerLabelAnchor(ctx, {
      id: 'w00_endcaps_part',
      partId: 'w00_endcaps',
      tier: 'part',
      label: 'Right Endcap & Rotor Flange',
      detail: 'Drive-side CF cover + scalloped 7075-T6 6-bolt flange',
      category: 'Bodywork',
      targetObject: capSlideGroup,
      localOffset: [0.48 * S, 0.44 * S, 0.05 * S],
      leaderDir: [0.7, 0.7, 0.7],
    });
  }

  // =========================================================================
  // 12. DUAL SEALED HYBRID CERAMIC HUB BEARINGS (6004-2RS CUTAWAY INSPECTION)
  // =========================================================================
  {
    const partG = new THREE.Group();
    partG.position.set(0, cy, 0);
    const visG = new THREE.Group();
    visG.visible = false;
    partG.add(visG);
    hubInternalGroups.push({ partId: 'w00_brake_disc', group: visG });

    // Upgrade bearing seats to precision cutaway 52100 chrome-race 6004-2RS bearings
    // exposing steel ball complements, bronze wave retainer cages, blue 2RS rear seals,
    // and amber PTFE lithium-complex grease beads on both outboard faces!
    [-0.46 * S, 0.46 * S].forEach((zPos) => {
      const brg = createPrecisionBallBearing({
        outerR: 0.22 * S,
        innerR: 0.125 * S,
        width: 0.11 * S,
        sealColor: 0x0284c7,
        showGrease: true,
        greaseColor: 0xc88b2e,
        showCutawayBalls: true,
        name: `w00_6004_2rs_${zPos > 0 ? 'drive' : 'nondrive'}`,
      });
      brg.position.z = zPos;
      if (zPos < 0) brg.rotation.y = Math.PI;
      visG.add(brg);
    });
    // Shortened inner preload spacer sleeve (0.81*S) butts flush between bearings at ±0.405*S
    visG.add(new THREE.Mesh(makeRingLathe(0.125 * S, 0.142 * S, 0.81 * S, 24), raceMat));

    ctx.registerPart(
      'w00_brake_disc',
      'Dual Sealed Ceramic Hub Bearings',
      'Drivetrain',
      'Precision 6004-2RS cutaway bearings with 52100 chrome races, chrome ball complement, bronze wave retainer cage, blue 2RS labyrinth seals, and amber PTFE grease bead.',
      partG,
      [0, 0, 4.7 * S]
    );
    registerLabelAnchor(ctx, {
      id: 'w00_brake_disc_part',
      partId: 'w00_brake_disc',
      tier: 'part',
      label: 'Ceramic 6004-2RS Bearings',
      detail: 'Cutaway chrome races, steel balls, bronze cage & PTFE grease bead',
      category: 'Drivetrain',
      targetObject: visG,
      localOffset: [0, -0.22 * S, 0.45 * S],
      leaderDir: [0.3, -0.9, 0.6],
    });
  }

  // =========================================================================
  // 13. HOLLOW CHROMOLY TORQUE AXLE & LOCKNUT HARDWARE
  // =========================================================================
  {
    const partG = new THREE.Group();
    partG.position.set(0, cy, 0);
    partG.add(new THREE.Mesh(makeRingLathe(0.065 * S, 0.12 * S, 2.05 * S, 36), axleMat));

    [-0.46 * S, 0.46 * S].forEach((zBrg) => {
      const axleGrease = createGreaseFilmCollar({
        radius: 0.1205 * S,
        width: 0.12 * S,
        color: 0x2b74b8,
        name: `w00_axle_grease_seat_${zBrg > 0 ? 'drive' : 'nondrive'}`,
      });
      axleGrease.position.z = zBrg;
      partG.add(axleGrease);
    });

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
    registerLabelAnchor(ctx, {
      id: 'w00_bearings_axle_part',
      partId: 'w00_bearings_axle',
      tier: 'part',
      label: 'Hollow 4140 Torque Axle',
      detail: 'Chromoly slotted torque shaft + M14×1.5 hex locknuts',
      category: 'Drivetrain',
      targetObject: partG,
      localOffset: [0, 0.16 * S, 0],
      leaderDir: [0.4, 0.8, 0.8],
    });
  }

  // =========================================================================
  // 14. SINGLE CONTINUOUS AXLE-EXIT WATERPROOF JULET 9-PIN HARNESS (NO FLOATING ROD!)
  // =========================================================================
  {
    const partG = new THREE.Group();
    partG.position.set(0, cy, 0);

    // Keyed anti-rotation aluminum exit collar seated squarely over the right hollow axle bore
    const exitCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.112 * S, 0.122 * S, 0.12 * S, 16),
      collarAlumMat
    );
    exitCollar.rotation.x = Math.PI / 2;
    exitCollar.position.set(0, 0, 0.98 * S);
    partG.add(exitCollar);

    // Oval dual-bore routing grommet sealing BMS sense & 3-phase leads exiting the hollow torque axle
    partG.add(
      createInternalRoutingGrommet({
        pos: [0, 0, 1.04 * S],
        normal: [0, 0, 1],
        tangent: [1, 0, 0],
        boreCount: 2,
        withSleeve: true,
        label: 'w00_axle_exit_phase_bms_grommet',
      })
    );

    // Stepped molded rubber strain-relief boot transitioning coaxially out of the axle bore
    const boot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068 * S, 0.102 * S, 0.2 * S, 16),
      rubberJacketMat
    );
    boot.rotation.x = Math.PI / 2;
    boot.position.set(0, 0, 1.12 * S);
    partG.add(boot);

    // 4 stepped flex-relief ribs along the boot collar
    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry((0.088 - r * 0.006) * S, 0.011 * S, 8, 16),
        rubberJacketMat
      );
      rib.position.set(0, 0, (1.06 + r * 0.042) * S);
      rib.userData.isNonSolidHelper = true;
      partG.add(rib);
    }

    // Single smooth continuous sweeping 3-phase & BMS cable exiting cleanly downward-aft
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.0, 1.02 * S),
      new THREE.Vector3(0.02 * S, -0.02 * S, 1.24 * S),
      new THREE.Vector3(0.22 * S, -0.18 * S, 1.32 * S),
      new THREE.Vector3(0.46 * S, -0.52 * S, 1.22 * S),
      new THREE.Vector3(0.58 * S, -0.92 * S, 1.1 * S),
    ]);
    const cableMesh = new THREE.Mesh(
      new THREE.TubeGeometry(mainCurve, 36, 0.038 * S, 12, false),
      rubberJacketMat
    );
    cableMesh.castShadow = true;
    partG.add(cableMesh);

    // Coaxial IP67 Waterproof Julet 9-Pin Connector oriented 100% tangent to the cable tip!
    const endPt = mainCurve.getPointAt(1);
    const endTan = mainCurve.getTangentAt(1).normalize();
    const connectorG = new THREE.Group();
    connectorG.position.copy(endPt);
    connectorG.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endTan);

    // Tapered strain grip collar blending into cable jacket
    const strainGrip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062 * S, 0.04 * S, 0.14 * S, 14),
      rubberJacketMat
    );
    strainGrip.position.y = -0.02 * S;
    connectorG.add(strainGrip);

    // Molded cylindrical Julet 9-pin barrel housing
    const plugBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068 * S, 0.068 * S, 0.24 * S, 16),
      rubberJacketMat
    );
    plugBody.position.y = 0.14 * S;
    connectorG.add(plugBody);

    // Alignment key ridge along connector barrel
    const alignRib = new THREE.Mesh(
      new THREE.BoxGeometry(0.016 * S, 0.18 * S, 0.022 * S),
      collarAlumMat
    );
    alignRib.position.set(0, 0.14 * S, 0.068 * S);
    alignRib.userData.isNonSolidHelper = true;
    connectorG.add(alignRib);

    // Crimson silicone IP67 waterproof O-ring seal
    const plugRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072 * S, 0.072 * S, 0.034 * S, 16),
      redSealMat
    );
    plugRing.position.y = 0.22 * S;
    plugRing.userData.isNonSolidHelper = true;
    connectorG.add(plugRing);

    // Recessed gold 9-pin contact nose (3 heavy phase pins + 6 Hall/BMS signal pins)
    const noseFace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056 * S, 0.058 * S, 0.045 * S, 14),
      collarAlumMat
    );
    noseFace.position.y = 0.275 * S;
    connectorG.add(noseFace);

    const phasePinGeo = new THREE.CylinderGeometry(0.009 * S, 0.009 * S, 0.038 * S, 8);
    const sigPinGeo = new THREE.CylinderGeometry(0.0045 * S, 0.0045 * S, 0.034 * S, 6);
    for (let p = 0; p < 3; p++) {
      const a = (p / 3) * Math.PI * 2;
      const pin = new THREE.Mesh(phasePinGeo, pinGoldMat);
      pin.position.set(Math.cos(a) * 0.028 * S, 0.305 * S, Math.sin(a) * 0.028 * S);
      pin.userData.isNonSolidHelper = true;
      connectorG.add(pin);
    }
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2 + Math.PI / 6;
      const pin = new THREE.Mesh(sigPinGeo, pinGoldMat);
      pin.position.set(Math.cos(a) * 0.042 * S, 0.302 * S, Math.sin(a) * 0.042 * S);
      pin.userData.isNonSolidHelper = true;
      connectorG.add(pin);
    }

    partG.add(connectorG);

    ctx.registerPart(
      'w00_cassette',
      'Waterproof Julet 9-Pin Phase Harness',
      'Powertrain',
      'Single continuous axle-exit 3-phase & BMS cable with aluminum torque collar, 4-rib rubber strain boot, and tangent-aligned IP67 waterproof Julet 9-pin gold-contact connector.',
      partG,
      [0, 0, 6.35 * S]
    );
    registerLabelAnchor(ctx, {
      id: 'w00_cassette_part',
      partId: 'w00_cassette',
      tier: 'part',
      label: 'Julet 9-Pin Phase Harness',
      detail: 'Coaxial axle-exit waterproof 3-phase & BMS connector',
      category: 'Powertrain',
      targetObject: partG,
      localOffset: [0.48 * S, -0.6 * S, 1.2 * S],
      leaderDir: [0.7, -0.6, 1],
    });
  }

  // =========================================================================
  // 18 ANIMATED 3-STAGE ENERGY-FLOW PULSES (HIDDEN BY DEFAULT UNTIL CUTAWAY/EXPLODE)
  // =========================================================================
  const orbCount = 18;
  const orbGeo = new THREE.SphereGeometry(0.04 * S, 8, 8);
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

  const fxGroup = new THREE.Group();
  fxGroup.position.set(0, cy, 0);
  fxGroup.add(orbInst);

  // Golden dashed centerline explode axis (visible when exploded > 0%)
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, -5.8 * S),
    new THREE.Vector3(0, 0, 7.4 * S),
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

  if (wheelSpinRef.group?.parent?.parent) {
    wheelSpinRef.group.parent.parent.add(fxGroup);
  }

  let currentExplode = 0;
  let currentCutaway = false;
  let currentLightsOn = ctx.lightsOn;

  const applyViewState = (state: WheelViewState) => {
    currentExplode = state.explodeRatio;
    currentCutaway = state.cutawayOn;
    currentLightsOn = state.lightsOn;

    const showRimInternals = state.cutawayOn || state.explodeRatio > 0.02;
    const showHubInternals = state.cutawayOn || state.explodeRatio > 0.02 || state.compartmentOpen > 0.05;

    for (const item of rimInternalGroups) {
      item.group.visible = showRimInternals || state.selectedPartId === item.partId;
    }
    for (const item of hubInternalGroups) {
      item.group.visible = showHubInternals || state.selectedPartId === item.partId;
    }
    spokeBusbarsGroup.visible = showRimInternals;
    orbInst.visible = showRimInternals;
    axisMat.opacity = Math.min(0.55, state.explodeRatio * 0.65);

    // Strictly enforce Lights = OFF (dark stealth smoked diffuser, zero glow/PointLight!)
    if (!state.lightsOn) {
      ledDiffuserMat.emissiveIntensity = 0;
      rimLedCores.forEach((c) => {
        c.visible = false;
      });
      rimLedHalos.forEach((h) => {
        h.visible = false;
        (h.material as THREE.MeshBasicMaterial).opacity = 0;
      });
      rimLedLights.forEach((l) => {
        l.intensity = 0;
        l.visible = false;
      });
    } else {
      ledDiffuserMat.emissiveIntensity = 1.65;
      rimLedCores.forEach((c) => {
        c.visible = true;
      });
      rimLedHalos.forEach((h) => {
        h.visible = true;
        (h.material as THREE.MeshBasicMaterial).opacity = 0.22;
      });
      rimLedLights.forEach((l) => {
        l.visible = true;
        l.intensity = 0.42;
      });
    }
  };

  ctx.addViewStateCallback?.(applyViewState);
  ctx.addExplodeCallback?.((r) => {
    currentExplode = r;
    axisMat.opacity = Math.min(0.55, r * 0.65);
    const showInternals = currentCutaway || r > 0.02;
    for (const item of rimInternalGroups) {
      if (showInternals) item.group.visible = true;
    }
    for (const item of hubInternalGroups) {
      if (showInternals) item.group.visible = true;
    }
    spokeBusbarsGroup.visible = showInternals;
    orbInst.visible = showInternals;
  });

  // Apply initial sealed closed default state immediately
  applyViewState({
    cutawayOn: ctx.getCutawayOn?.() ?? false,
    explodeRatio: 0,
    compartmentOpen: 0,
    lightsOn: ctx.getLightsOn?.() ?? ctx.lightsOn,
    selectedPartId: null,
  });

  ctx.addAnimatedCallback?.((dt, elapsedSec, speedMph, maxSpeed) => {
    const speedRatio = maxSpeed > 0 ? Math.min(1, speedMph / maxSpeed) : 0;
    const lightsOn = ctx.getLightsOn?.() ?? currentLightsOn;

    // Gentle breathing crimson glow ONLY when Lights = ON
    if (lightsOn) {
      const ledPulse = 0.92 + Math.sin(elapsedSec * 3.2) * 0.08;
      ledDiffuserMat.emissiveIntensity = 1.65 * ledPulse;
      rimLedLights.forEach((l) => {
        l.visible = true;
        l.intensity = 0.42 * ledPulse;
      });
      rimLedHalos.forEach((h) => {
        h.visible = true;
        (h.material as THREE.MeshBasicMaterial).opacity = 0.22 * ledPulse;
      });
      rimLedCores.forEach((c) => {
        c.visible = true;
      });
    } else {
      ledDiffuserMat.emissiveIntensity = 0;
      rimLedLights.forEach((l) => {
        l.intensity = 0;
        l.visible = false;
      });
      rimLedHalos.forEach((h) => {
        h.visible = false;
        (h.material as THREE.MeshBasicMaterial).opacity = 0;
      });
      rimLedCores.forEach((c) => {
        c.visible = false;
      });
    }

    // 3-phase electromagnetic stator coil wave
    for (let p = 0; p < 3; p++) {
      const wave = Math.max(0, Math.sin(elapsedSec * 12 + p * ((Math.PI * 2) / 3)));
      phaseMats[p].emissiveIntensity = speedRatio > 0.02 ? 0.1 + speedRatio * wave * 0.72 : 0.06;
    }

    // Animate energy-flow orbs ONLY when internal layers are visible (Cutaway or Explode > 2%)
    if (!orbInst.visible) return;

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
      // Exact unified spoke angles: i * 60°
      const spokeAngle = wheelRotZ + ((i % 6) / 6) * Math.PI * 2;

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
