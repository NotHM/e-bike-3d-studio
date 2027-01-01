import * as THREE from 'three';
import {
  createDiscBrake,
  createTubeBetween,
  registerLabelAnchor,
  smoothstep01,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';
import type { StudioMaterialLibrary } from '../materials';
import type { PartCategory } from '../../types/studio';

export interface ClassicMaterialSet {
  brushedAlloy: THREE.MeshStandardMaterial;
  violetLug: THREE.MeshStandardMaterial;
  goldChain: THREE.MeshStandardMaterial;
  carbonFork: THREE.MeshPhysicalMaterial;
  darkHub: THREE.MeshStandardMaterial;
  satinSilver: THREE.MeshStandardMaterial;
}

export function createClassicMaterials(m: StudioMaterialLibrary): ClassicMaterialSet {
  const bump = m.steel.bumpMap ?? null;
  return {
    brushedAlloy: new THREE.MeshStandardMaterial({
      color: 0x7e8896,
      metalness: 0.88,
      roughness: 0.24,
      bumpMap: bump,
      bumpScale: 0.0016,
    }),
    violetLug: new THREE.MeshStandardMaterial({
      color: 0x8b5cf6,
      metalness: 0.78,
      roughness: 0.22,
    }),
    goldChain: new THREE.MeshStandardMaterial({
      color: 0xeab308,
      metalness: 0.88,
      roughness: 0.2,
    }),
    carbonFork: new THREE.MeshPhysicalMaterial({
      color: 0x161920,
      metalness: 0.22,
      roughness: 0.34,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
    }),
    darkHub: new THREE.MeshStandardMaterial({
      color: 0x1e222a,
      metalness: 0.74,
      roughness: 0.28,
    }),
    satinSilver: new THREE.MeshStandardMaterial({
      color: 0xd8dee9,
      metalness: 0.9,
      roughness: 0.2,
      bumpMap: bump,
      bumpScale: 0.001,
    }),
  };
}

/**
 * Machined CNC lock-lug collar aligned cleanly along the segment a -> b at `pos`.
 */
export function createLugCollar(
  pos: Vec3Tuple,
  axisDir: Vec3Tuple,
  radius: number,
  length: number,
  mat: THREE.Material
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(radius, radius, length, 18);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  const dir = new THREE.Vector3(axisDir[0], axisDir[1], axisDir[2]).normalize();
  if (dir.lengthSq() > 1e-6) {
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  }
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Slim sculpted classic performance road/track saddle with twin steel rails & seatpost clamp head.
 * Anchor [0, 0, 0] is the seatpost topper junction; saddle deck top sits at y ≈ +0.028.
 */
export function createClassicRoadSaddle(
  m: StudioMaterialLibrary,
  clampMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  // Seatpost clamp head collar + horizontal cradle
  const clampCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0175, 0.0185, 0.028, 16),
    clampMat
  );
  clampCollar.position.set(0, -0.006, 0);
  clampCollar.castShadow = true;
  g.add(clampCollar);

  const railClamp = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.016, 0.044), m.matteBlack);
  railClamp.position.set(0, 0.008, 0);
  g.add(railClamp);

  // Twin chromoly saddle rails
  [-0.018, 0.018].forEach((z) => {
    g.add(
      createTubeBetween([-0.082, 0.016, z], [0.068, 0.014, z * 0.72], 0.0036, m.steel, 8, true)
    );
    g.add(
      createTubeBetween([-0.082, 0.016, z], [-0.095, 0.026, z], 0.0036, m.steel, 8, true)
    );
    g.add(
      createTubeBetween([0.068, 0.014, z * 0.72], [0.092, 0.024, z * 0.35], 0.0036, m.steel, 8, true)
    );
  });

  // Sculpted tapered road saddle shell (narrow nose + contoured rear wings)
  const profile = new THREE.Shape();
  profile.moveTo(-0.125, 0.034);
  profile.quadraticCurveTo(-0.075, 0.026, -0.01, 0.025);
  profile.quadraticCurveTo(0.07, 0.024, 0.138, 0.025);
  profile.quadraticCurveTo(0.146, 0.021, 0.134, 0.015);
  profile.quadraticCurveTo(0.06, 0.014, -0.02, 0.016);
  profile.quadraticCurveTo(-0.09, 0.018, -0.128, 0.024);
  profile.closePath();

  const shellGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 0.078,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 14,
  });
  shellGeo.translate(0, 0, -0.039);
  const shell = new THREE.Mesh(shellGeo, m.seatLeather);
  shell.castShadow = true;
  shell.receiveShadow = true;
  g.add(shell);

  // Subtle rear tail flare wings for authentic road-saddle profile
  [-1, 1].forEach((s) => {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 10), m.seatLeather);
    wing.scale.set(1.65, 0.32, 0.92);
    wing.position.set(-0.068, 0.026, s * 0.032);
    wing.castShadow = true;
    g.add(wing);
  });

  return g;
}

export interface ClassicRoadWheelOptions {
  outerR: number;
  tireTubeR?: number;
  rimDepth?: number;
  spokeCount?: number;
  hubWidth?: number;
  hubMat: THREE.Material;
  rimMat?: THREE.Material;
  discSide?: -1 | 1;
  discR?: number;
  showDisc?: boolean;
  partId?: string;
  labelCategory?: PartCategory;
  ctx?: BuildContext;
}

/**
 * Slender 700c / 20" deep-V aero road/track wheel with smooth slick road tire,
 * double-wall deep-section rim, 3-cross radial stainless spokes, anodized CNC hub,
 * brass Presta valve, and optional ventilated 160 mm disc rotor.
 * Strictly bounded within `outerR` so placing at `y = outerR` grounds flush at `y = 0.000`.
 */
export function createClassicRoadWheel(
  opts: ClassicRoadWheelOptions,
  m: StudioMaterialLibrary
): THREE.Group {
  const {
    outerR,
    tireTubeR = 0.024,
    rimDepth = 0.038,
    spokeCount = 28,
    hubWidth = 0.112,
    hubMat,
    rimMat = m.rimBlack,
    discSide = -1,
    discR = 0.078,
    showDisc = true,
    partId,
    labelCategory = 'Wheels',
    ctx,
  } = opts;

  const spinG = new THREE.Group();
  const tireLayerG = new THREE.Group();
  const rimLayerG = new THREE.Group();
  const spokeLayerG = new THREE.Group();
  const hubLayerG = new THREE.Group();
  const rotorLayerG = new THREE.Group();
  spinG.add(tireLayerG, rimLayerG, spokeLayerG, hubLayerG, rotorLayerG);

  const rimOuterR = outerR - tireTubeR * 1.18;
  const rimInnerR = rimOuterR - rimDepth;
  const tireHalfW = tireTubeR * 0.68;
  const rimHalfW = tireHalfW * 0.78;

  // 1. Sleek road slick tire carcass (LatheGeometry strictly <= outerR)
  const tirePts: THREE.Vector2[] = [
    new THREE.Vector2(rimOuterR - 0.001, -rimHalfW * 0.88),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.35, -tireHalfW),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.78, -tireHalfW * 0.84),
    new THREE.Vector2(outerR - 0.004, -tireHalfW * 0.42),
    new THREE.Vector2(outerR, 0),
    new THREE.Vector2(outerR - 0.004, tireHalfW * 0.42),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.78, tireHalfW * 0.84),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.35, tireHalfW),
    new THREE.Vector2(rimOuterR - 0.001, rimHalfW * 0.88),
    new THREE.Vector2(rimOuterR - 0.001, -rimHalfW * 0.88),
  ];
  const tireGeo = new THREE.LatheGeometry(tirePts, 48);
  tireGeo.rotateX(Math.PI / 2);
  tireGeo.computeVertexNormals();
  const tireMesh = new THREE.Mesh(tireGeo, m.tireRubber);
  tireMesh.castShadow = true;
  tireMesh.receiveShadow = true;
  tireLayerG.add(tireMesh);

  // 2. Deep-V aerodynamic double-wall rim
  const rimPts: THREE.Vector2[] = [
    new THREE.Vector2(rimOuterR + 0.002, -rimHalfW),
    new THREE.Vector2(rimOuterR - rimDepth * 0.42, -rimHalfW * 0.92),
    new THREE.Vector2(rimInnerR, -rimHalfW * 0.48),
    new THREE.Vector2(rimInnerR, rimHalfW * 0.48),
    new THREE.Vector2(rimOuterR - rimDepth * 0.42, rimHalfW * 0.92),
    new THREE.Vector2(rimOuterR + 0.002, rimHalfW),
    new THREE.Vector2(rimOuterR - 0.003, rimHalfW * 0.7),
    new THREE.Vector2(rimOuterR - 0.003, -rimHalfW * 0.7),
    new THREE.Vector2(rimOuterR + 0.002, -rimHalfW),
  ];
  const rimGeo = new THREE.LatheGeometry(rimPts, 44);
  rimGeo.rotateX(Math.PI / 2);
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.castShadow = true;
  rimMesh.receiveShadow = true;
  rimLayerG.add(rimMesh);

  // Machined subtle brake-track / aero pinstripe highlight on rim sidewall
  [-rimHalfW * 0.92, rimHalfW * 0.92].forEach((z) => {
    const track = new THREE.Mesh(
      new THREE.TorusGeometry(rimOuterR - 0.004, 0.0014, 6, 44),
      m.anodizedGunmetal
    );
    track.position.z = z;
    track.userData.isNonSolidHelper = true;
    rimLayerG.add(track);
  });

  // Presta brass valve stem
  const valve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0024, 0.0028, 0.022, 8),
    m.copperAnodized
  );
  valve.position.set(0, -(rimInnerR - 0.01), 0);
  valve.userData.isNonSolidHelper = true;
  rimLayerG.add(valve);

  // 3. Slim CNC high-flange track/road hub
  const hubFlangeR = 0.032;
  const flangeZ = hubWidth * 0.31;
  const hubBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, hubWidth * 0.92, 20),
    hubMat
  );
  hubBody.rotation.x = Math.PI / 2;
  hubBody.castShadow = true;
  hubLayerG.add(hubBody);

  [-flangeZ, flangeZ].forEach((fz) => {
    const flange = new THREE.Mesh(
      new THREE.CylinderGeometry(hubFlangeR, hubFlangeR, 0.006, 24),
      hubMat
    );
    flange.rotation.x = Math.PI / 2;
    flange.position.z = fz;
    flange.castShadow = true;
    hubLayerG.add(flange);
  });

  const axle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0075, 0.0075, hubWidth + 0.034, 12),
    m.steel
  );
  axle.rotation.x = Math.PI / 2;
  hubLayerG.add(axle);

  [-(hubWidth * 0.5 + 0.014), hubWidth * 0.5 + 0.014].forEach((z) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.009, 6), hubMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = z;
    hubLayerG.add(cap);
  });

  // 4. 3-Cross tangent stainless spokes + brass nipples
  const spokeGeo = new THREE.CylinderGeometry(0.0012, 0.0012, 1, 5);
  const nippleGeo = new THREE.CylinderGeometry(0.0022, 0.0022, 0.009, 5);
  const spokeInst = new THREE.InstancedMesh(spokeGeo, m.chrome, spokeCount);
  const nippleInst = new THREE.InstancedMesh(nippleGeo, m.copperAnodized, spokeCount);
  spokeInst.userData.isNonSolidHelper = true;
  nippleInst.userData.isNonSolidHelper = true;

  const p1 = new THREE.Vector3();
  const p2 = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion();
  const mat4 = new THREE.Matrix4();
  const scaleVec = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const crossRad = 0.42;

  for (let i = 0; i < spokeCount; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const leadTrail = Math.floor(i / 2) % 2 === 0 ? 1 : -1;
    const a = (i / spokeCount) * Math.PI * 2;
    const aRim = a + leadTrail * crossRad;

    p1.set(Math.cos(a) * (hubFlangeR - 0.003), Math.sin(a) * (hubFlangeR - 0.003), side * flangeZ);
    p2.set(Math.cos(aRim) * (rimInnerR + 0.003), Math.sin(aRim) * (rimInnerR + 0.003), side * 0.004);
    dir.subVectors(p2, p1);
    const len = dir.length();
    dir.normalize();
    quat.setFromUnitVectors(up, dir);
    mid.copy(p1).add(p2).multiplyScalar(0.5);
    scaleVec.set(1, len, 1);
    mat4.compose(mid, quat, scaleVec);
    spokeInst.setMatrixAt(i, mat4);

    mid.copy(p2).addScaledVector(dir, -0.005);
    scaleVec.set(1, 1, 1);
    mat4.compose(mid, quat, scaleVec);
    nippleInst.setMatrixAt(i, mat4);
  }
  spokeInst.instanceMatrix.needsUpdate = true;
  nippleInst.instanceMatrix.needsUpdate = true;
  spokeInst.computeBoundingSphere();
  nippleInst.computeBoundingSphere();
  spokeLayerG.add(spokeInst, nippleInst);

  // 4 solid structural anchor spokes keep hub + rim in one connected body for geometry audit
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    const side = k % 2 === 0 ? 1 : -1;
    spokeLayerG.add(
      createTubeBetween(
        [Math.cos(a) * (hubFlangeR - 0.002), Math.sin(a) * (hubFlangeR - 0.002), side * flangeZ],
        [Math.cos(a) * (rimInnerR + 0.005), Math.sin(a) * (rimInnerR + 0.005), 0],
        0.0014,
        m.chrome,
        5,
        false
      )
    );
  }

  // 5. Optional 160 mm stainless rotor
  if (showDisc) {
    const rotor = createDiscBrake(discR, m.steel, hubMat);
    rotor.position.z = discSide * (hubWidth * 0.42);
    rotorLayerG.add(rotor);
  }

  // Stage-2 axial wheel-layer explode
  if (ctx) {
    const outSign = discSide >= 0 ? -1 : 1;
    ctx.addExplodeCallback?.((r) => {
      const r2 = smoothstep01(0.38, 1.0, r);
      rotorLayerG.position.z = discSide * r2 * 0.16;
      spokeLayerG.position.z = outSign * r2 * 0.08;
      rimLayerG.position.z = outSign * r2 * 0.15;
      tireLayerG.position.z = outSign * r2 * 0.23;
    });

    if (partId) {
      registerLabelAnchor(ctx, {
        id: `${partId}_lbl_tire`,
        partId,
        label: outerR > 0.3 ? '700c Slick Road Tire' : '20" Cargo Road Tire',
        detail: `${Math.round(outerR * 2000)}mm OD low-rolling-resistance tire`,
        category: labelCategory,
        targetObject: tireLayerG,
        localOffset: [0, outerR * 0.94, 0],
        leaderDir: [0, 1, 0],
      });
      registerLabelAnchor(ctx, {
        id: `${partId}_lbl_rim`,
        partId,
        label: 'Deep-V Aero Rim',
        detail: `${Math.round(rimDepth * 1000)}mm double-wall alloy rim`,
        category: labelCategory,
        targetObject: rimLayerG,
        localOffset: [rimOuterR * 0.72, rimOuterR * 0.72, 0],
        leaderDir: [0.6, 0.8, 0],
      });
      registerLabelAnchor(ctx, {
        id: `${partId}_lbl_hub`,
        partId,
        label: 'High-Flange CNC Hub',
        detail: 'Sealed cartridge bearing hub & 3-cross spokes',
        category: labelCategory,
        targetObject: hubLayerG,
        localOffset: [0, 0, 0],
        leaderDir: [0, -1, 0],
      });
    }
  }

  return spinG;
}
