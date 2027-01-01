import * as THREE from 'three';
import {
  buildSprocketGeometry,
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
  /** Optional single-speed track/freewheel cog tooth count rendered on drive (+Z) side of hub */
  singleSpeedCogTeeth?: number;
  /** Optional drive-side cog Z offset (defaults to hubWidth * 0.42) */
  cogZ?: number;
  /** Render flat ovalized carbon aero bladed spokes instead of round stainless wires */
  bladedSpokes?: boolean;
  /** Optional custom spoke material override */
  spokeMat?: THREE.Material;
  /** Optional subtle dark-graphite brake track pinstripe color hex */
  brakeTrackColor?: number;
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
    singleSpeedCogTeeth,
    cogZ,
    bladedSpokes = false,
    spokeMat,
    brakeTrackColor,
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

  // 1. Sleek road slick tire carcass with crisp rim-bead step & scuff rib (strictly <= outerR)
  const tirePts: THREE.Vector2[] = [
    new THREE.Vector2(rimOuterR - 0.001, -rimHalfW * 0.9),
    new THREE.Vector2(rimOuterR + 0.0012, -rimHalfW * 0.96),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.35, -tireHalfW),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.56, -tireHalfW * 0.98),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.62, -tireHalfW * 0.93),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.78, -tireHalfW * 0.84),
    new THREE.Vector2(outerR - 0.004, -tireHalfW * 0.42),
    new THREE.Vector2(outerR, 0),
    new THREE.Vector2(outerR - 0.004, tireHalfW * 0.42),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.78, tireHalfW * 0.84),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.62, tireHalfW * 0.93),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.56, tireHalfW * 0.98),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.35, tireHalfW),
    new THREE.Vector2(rimOuterR + 0.0012, rimHalfW * 0.96),
    new THREE.Vector2(rimOuterR - 0.001, rimHalfW * 0.9),
    new THREE.Vector2(rimOuterR - 0.001, -rimHalfW * 0.9),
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
  const trackMat =
    brakeTrackColor !== undefined
      ? new THREE.MeshStandardMaterial({
          color: brakeTrackColor,
          metalness: 0.45,
          roughness: 0.36,
        })
      : m.anodizedGunmetal;
  [-rimHalfW * 0.92, rimHalfW * 0.92].forEach((z) => {
    const track = new THREE.Mesh(
      new THREE.TorusGeometry(rimOuterR - 0.004, 0.0014, 6, 44),
      trackMat
    );
    track.position.z = z;
    track.userData.isNonSolidHelper = true;
    rimLayerG.add(track);
  });

  // Presta brass valve stem + knurled alloy locknut
  const valve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0024, 0.0028, 0.022, 8),
    m.copperAnodized
  );
  valve.position.set(0, -(rimInnerR - 0.01), 0);
  valve.userData.isNonSolidHelper = true;
  rimLayerG.add(valve);

  const valveLocknut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0042, 0.0042, 0.004, 8),
    hubMat
  );
  valveLocknut.position.set(0, -(rimInnerR - 0.0025), 0);
  valveLocknut.userData.isNonSolidHelper = true;
  rimLayerG.add(valveLocknut);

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

  // 4. 3-Cross tangent stainless spokes or flat bladed aero spokes + brass nipples
  const effSpokeMat = spokeMat ?? (bladedSpokes ? hubMat : m.chrome);
  const spokeGeo = bladedSpokes
    ? new THREE.BoxGeometry(0.0009, 1, 0.0032)
    : new THREE.CylinderGeometry(0.0012, 0.0012, 1, 5);
  const nippleGeo = new THREE.CylinderGeometry(0.0022, 0.0022, 0.009, 5);
  const spokeInst = new THREE.InstancedMesh(spokeGeo, effSpokeMat, spokeCount);
  const nippleInst = new THREE.InstancedMesh(nippleGeo, bladedSpokes ? hubMat : m.copperAnodized, spokeCount);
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
  const crossRad = bladedSpokes ? 0.14 : 0.42;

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
        bladedSpokes ? 0.0012 : 0.0014,
        effSpokeMat,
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

  // 6. Optional drive-side ISO 606 single-speed track/freewheel cog + lockring
  if (singleSpeedCogTeeth && singleSpeedCogTeeth >= 10) {
    const cogRp = 0.0127 / (2 * Math.sin(Math.PI / singleSpeedCogTeeth));
    const cz = cogZ ?? hubWidth * 0.48;
    const cogMesh = new THREE.Mesh(
      buildSprocketGeometry(cogRp, singleSpeedCogTeeth, 0.0034),
      m.steel
    );
    cogMesh.position.z = cz;
    cogMesh.castShadow = true;
    hubLayerG.add(cogMesh);

    const lockring = new THREE.Mesh(
      new THREE.CylinderGeometry(Math.max(0.016, cogRp * 0.55), Math.max(0.016, cogRp * 0.55), 0.005, 16),
      hubMat
    );
    lockring.rotation.x = Math.PI / 2;
    lockring.position.z = cz + 0.0038;
    hubLayerG.add(lockring);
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
        label: outerR > 0.3 ? '700c Slick Road Tire' : '20" Slick Road Tire',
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

export interface CarbonDiscWheelOptions {
  outerR: number;
  tireTubeR?: number;
  hubWidth?: number;
  cassetteTeeth?: number[];
  cassetteStartZ?: number;
  cassettePitchZ?: number;
  discMat?: THREE.Material;
  hubMat: THREE.Material;
  cassetteMat?: THREE.Material;
  partId?: string;
  labelCategory?: PartCategory;
  ctx?: BuildContext;
}

/**
 * Full solid UD carbon lenticular aero rear disc wheel with 700c slick road tire,
 * recessed drive-side well holding an 11-speed cassette (11–28T), valve cutout window,
 * and strict white-label stealth finish. Solid disc connects hub and rim directly for
 * watertight geometry audit connectivity.
 */
export function createCarbonDiscWheel(
  opts: CarbonDiscWheelOptions,
  m: StudioMaterialLibrary
): THREE.Group {
  const {
    outerR,
    tireTubeR = 0.02,
    hubWidth = 0.13,
    cassetteTeeth = [28, 25, 23, 21, 19, 17, 15, 14, 13, 12, 11],
    cassetteStartZ = 0.02,
    cassettePitchZ = 0.00374,
    discMat,
    hubMat,
    cassetteMat,
    partId,
    labelCategory = 'Wheels',
    ctx,
  } = opts;

  const spinG = new THREE.Group();
  const tireLayerG = new THREE.Group();
  const discLayerG = new THREE.Group();
  const hubLayerG = new THREE.Group();
  const cassetteLayerG = new THREE.Group();
  spinG.add(tireLayerG, discLayerG, hubLayerG, cassetteLayerG);

  const rimOuterR = outerR - tireTubeR * 1.18;
  const tireHalfW = tireTubeR * 0.68;
  const rimHalfW = 0.0128;

  const effDiscMat =
    discMat ??
    new THREE.MeshPhysicalMaterial({
      color: 0x111317,
      metalness: 0.16,
      roughness: 0.36,
      clearcoat: 0.28,
      clearcoatRoughness: 0.24,
    });
  const effCassetteMat =
    cassetteMat ??
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.88,
      roughness: 0.24,
    });
  const spiderMat = new THREE.MeshStandardMaterial({
    color: 0x262b35,
    metalness: 0.68,
    roughness: 0.32,
  });

  // 1. Sleek 700c aero slick tire carcass with crisp rim-bead step & scuff rib
  const tirePts: THREE.Vector2[] = [
    new THREE.Vector2(rimOuterR - 0.001, -rimHalfW * 0.92),
    new THREE.Vector2(rimOuterR + 0.0012, -rimHalfW * 0.98),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.35, -tireHalfW),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.56, -tireHalfW * 0.98),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.62, -tireHalfW * 0.93),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.78, -tireHalfW * 0.84),
    new THREE.Vector2(outerR - 0.004, -tireHalfW * 0.42),
    new THREE.Vector2(outerR, 0),
    new THREE.Vector2(outerR - 0.004, tireHalfW * 0.42),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.78, tireHalfW * 0.84),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.62, tireHalfW * 0.93),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.56, tireHalfW * 0.98),
    new THREE.Vector2(rimOuterR + tireTubeR * 0.35, tireHalfW),
    new THREE.Vector2(rimOuterR + 0.0012, rimHalfW * 0.98),
    new THREE.Vector2(rimOuterR - 0.001, rimHalfW * 0.92),
    new THREE.Vector2(rimOuterR - 0.001, -rimHalfW * 0.92),
  ];
  const tireGeo = new THREE.LatheGeometry(tirePts, 48);
  tireGeo.rotateX(Math.PI / 2);
  tireGeo.computeVertexNormals();
  const tireMesh = new THREE.Mesh(tireGeo, m.tireRubber);
  tireMesh.castShadow = true;
  tireMesh.receiveShadow = true;
  tireLayerG.add(tireMesh);

  // 2. Solid 64-seg lenticular UD carbon disc with recessed drive-side (+Z) cassette well
  // Note: LatheGeometry revolves around Y; after rotateX(+PI/2), profile Y maps directly to +Z.
  const discPts: THREE.Vector2[] = [
    new THREE.Vector2(0.016, -0.025),
    new THREE.Vector2(0.042, -0.026),
    new THREE.Vector2(0.14, -0.024),
    new THREE.Vector2(0.24, -0.0185),
    new THREE.Vector2(rimOuterR - 0.012, -rimHalfW),
    new THREE.Vector2(rimOuterR + 0.0015, -rimHalfW * 0.96),
    new THREE.Vector2(rimOuterR + 0.0015, rimHalfW * 0.96),
    new THREE.Vector2(rimOuterR - 0.012, rimHalfW),
    new THREE.Vector2(0.24, 0.0185),
    new THREE.Vector2(0.14, 0.0235),
    new THREE.Vector2(0.114, 0.022),
    new THREE.Vector2(0.094, 0.016),
    new THREE.Vector2(0.084, 0.0138), // flat recessed cassette well floor
    new THREE.Vector2(0.016, 0.0138),
    new THREE.Vector2(0.016, -0.025),
  ];
  const discGeo = new THREE.LatheGeometry(discPts, 64);
  discGeo.rotateX(Math.PI / 2);
  discGeo.computeVertexNormals();
  const discMesh = new THREE.Mesh(discGeo, effDiscMat);
  discMesh.castShadow = true;
  discMesh.receiveShadow = true;
  discLayerG.add(discMesh);

  // Subtle recessed dark-graphite brake track & molded valve cutout patch (strictly white-label)
  const brakeTrackMat = new THREE.MeshStandardMaterial({
    color: 0x262a32,
    metalness: 0.35,
    roughness: 0.4,
  });
  [-rimHalfW * 0.92, rimHalfW * 0.92].forEach((z) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(rimOuterR - 0.006, 0.0014, 6, 56),
      brakeTrackMat
    );
    ring.position.z = z;
    ring.userData.isNonSolidHelper = true;
    discLayerG.add(ring);
  });

  // Recessed oval valve access cutout window + Presta stem & locknut
  const valveCoverGeo = new THREE.CapsuleGeometry(0.016, 0.026, 4, 10);
  valveCoverGeo.scale(1.0, 1.0, 0.16);
  const valveCoverL = new THREE.Mesh(valveCoverGeo, m.matteBlack);
  valveCoverL.position.set(0, -(rimOuterR - 0.068), 0.0185);
  valveCoverL.userData.isNonSolidHelper = true;
  const valveCoverR = valveCoverL.clone();
  valveCoverR.position.z = -0.0185;
  discLayerG.add(valveCoverL, valveCoverR);

  const valveStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0024, 0.0028, 0.022, 8),
    m.copperAnodized
  );
  valveStem.position.set(0, -(rimOuterR - 0.072), 0.004);
  valveStem.userData.isNonSolidHelper = true;
  discLayerG.add(valveStem);

  // 3. Hub axle, endcaps & spline freehub body
  const axle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0072, 0.0072, hubWidth + 0.026, 12),
    m.steel
  );
  axle.rotation.x = Math.PI / 2;
  hubLayerG.add(axle);

  const freehubLen = cassetteTeeth.length * cassettePitchZ + 0.004;
  const freehub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0175, 0.0175, freehubLen, 18),
    hubMat
  );
  freehub.rotation.x = Math.PI / 2;
  freehub.position.z = cassetteStartZ + freehubLen * 0.5 - 0.005;
  hubLayerG.add(freehub);

  [-(hubWidth * 0.5 + 0.002), hubWidth * 0.5 + 0.002].forEach((z) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.01, 14), hubMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = z;
    hubLayerG.add(cap);
  });

  // 4. Recessed 11-speed cassette (11–28T) seated on spline freehub inside the disc well
  const isoPitch = 0.0127;
  cassetteTeeth.forEach((teeth, idx) => {
    const rp = isoPitch / (2 * Math.sin(Math.PI / teeth));
    const cz = cassetteStartZ + idx * cassettePitchZ;
    const cogMat = idx < 3 ? spiderMat : effCassetteMat;
    const cog = new THREE.Mesh(buildSprocketGeometry(rp, teeth, 0.0018), cogMat);
    cog.position.z = cz;
    cog.castShadow = true;
    cassetteLayerG.add(cog);
  });

  const lockringZ = cassetteStartZ + (cassetteTeeth.length - 1) * cassettePitchZ + 0.0032;
  const lockring = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0165, 0.0165, 0.004, 16),
    hubMat
  );
  lockring.rotation.x = Math.PI / 2;
  lockring.position.z = lockringZ;
  cassetteLayerG.add(lockring);

  // Stage-2 axial wheel-layer explode
  if (ctx) {
    ctx.addExplodeCallback?.((r) => {
      const r2 = smoothstep01(0.38, 1.0, r);
      cassetteLayerG.position.z = r2 * 0.16;
      hubLayerG.position.z = -r2 * 0.08;
      tireLayerG.position.z = -r2 * 0.2;
    });

    if (partId) {
      registerLabelAnchor(ctx, {
        id: `${partId}_lbl_disc`,
        partId,
        label: 'Solid Carbon Aero Disc',
        detail: 'Lenticular UD carbon monocoque disc with recessed cassette well',
        category: labelCategory,
        targetObject: discLayerG,
        localOffset: [-0.2, 0.16, 0.02],
        leaderDir: [-0.6, 0.7, 0.4],
      });
      registerLabelAnchor(ctx, {
        id: `${partId}_lbl_cassette`,
        partId,
        label: '11-Speed Cassette (11–28T)',
        detail: 'Recessed stepped steel & alloy-spider road cassette',
        category: labelCategory,
        targetObject: cassetteLayerG,
        localOffset: [0, -0.055, cassetteStartZ + 0.024],
        leaderDir: [0, -0.8, 0.6],
      });
    }
  }

  return spinG;
}
