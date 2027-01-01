import * as THREE from 'three';
import {
  computeAnthropometrics,
  solveRiderPose,
  type BikeErgonomicSpec,
  type FitAdjustments,
  type RiderMeasurements,
  type Vec3,
} from '../logic/riderErgonomics';

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _upY = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();

interface LimbMesh {
  mesh: THREE.Mesh;
  baseRadius: number;
}

/**
 * Low-poly (~2,200 tris), anatomically proportioned 3D Rider Mannequin driven by
 * real-time analytical 2-bone IK for pedaling, steering, and rider-fit inspection.
 */
export class RiderPreviewRig {
  public readonly group = new THREE.Group();
  private bodyMat: THREE.MeshStandardMaterial;
  private jointOkMat: THREE.MeshStandardMaterial;
  private jointWarnMat: THREE.MeshStandardMaterial;
  private jointErrMat: THREE.MeshStandardMaterial;
  private helmetMat: THREE.MeshPhysicalMaterial;
  private visorMat: THREE.MeshPhysicalMaterial;
  private bootMat: THREE.MeshStandardMaterial;
  private geometries: THREE.BufferGeometry[] = [];

  private pelvisMesh: THREE.Mesh;
  private torsoMesh: THREE.Mesh;
  private chestMesh: THREE.Mesh;
  private neckLimb: LimbMesh;
  private headGroup: THREE.Group;

  private upperArmL: LimbMesh;
  private forearmL: LimbMesh;
  private upperArmR: LimbMesh;
  private forearmR: LimbMesh;
  private thighL: LimbMesh;
  private shinL: LimbMesh;
  private thighR: LimbMesh;
  private shinR: LimbMesh;
  private footL: LimbMesh;
  private footR: LimbMesh;

  private shoulderLMesh: THREE.Mesh;
  private shoulderRMesh: THREE.Mesh;
  private elbowLMesh: THREE.Mesh;
  private elbowRMesh: THREE.Mesh;
  private handLMesh: THREE.Mesh;
  private handRMesh: THREE.Mesh;
  private hipLMesh: THREE.Mesh;
  private hipRMesh: THREE.Mesh;
  private kneeLMesh: THREE.Mesh;
  private kneeRMesh: THREE.Mesh;
  private ankleLMesh: THREE.Mesh;
  private ankleRMesh: THREE.Mesh;

  constructor(isPassenger = false) {
    this.group.name = isPassenger ? 'passenger_preview_rig' : 'rider_preview_rig';
    this.group.visible = false;

    this.bodyMat = new THREE.MeshStandardMaterial({
      color: isPassenger ? 0x3b4252 : 0x2d3544,
      metalness: 0.18,
      roughness: 0.62,
      transparent: false,
      opacity: 1.0,
    });
    this.jointOkMat = new THREE.MeshStandardMaterial({
      color: isPassenger ? 0x64748b : 0x475569,
      metalness: 0.55,
      roughness: 0.35,
    });
    this.jointWarnMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      metalness: 0.45,
      roughness: 0.3,
    });
    this.jointErrMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.55,
      metalness: 0.45,
      roughness: 0.3,
    });
    this.helmetMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      metalness: 0.22,
      roughness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    });
    this.visorMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.7,
      roughness: 0.1,
      clearcoat: 0.9,
    });
    this.bootMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.15,
      roughness: 0.75,
    });

    const unitCyl = this.trackGeo(new THREE.CylinderGeometry(0.85, 1.0, 1.0, 10));
    const sphereGeo = this.trackGeo(new THREE.SphereGeometry(1, 10, 8));
    const torsoGeo = this.trackGeo(new THREE.CapsuleGeometry(0.115, 0.26, 6, 12));
    const pelvisGeo = this.trackGeo(new THREE.CapsuleGeometry(0.088, 0.12, 4, 10));
    pelvisGeo.rotateX(Math.PI / 2);

    this.pelvisMesh = this.makeHelperMesh(pelvisGeo, this.bodyMat);
    this.torsoMesh = this.makeHelperMesh(torsoGeo, this.bodyMat);
    this.chestMesh = this.makeHelperMesh(
      this.trackGeo(new THREE.CapsuleGeometry(0.072, 0.22, 4, 10)).rotateX(Math.PI / 2),
      this.bodyMat
    );
    this.group.add(this.pelvisMesh, this.torsoMesh, this.chestMesh);

    // Sculpted forward-facing aero studio helmet + proud dark visor (+X) + chinbar
    this.headGroup = new THREE.Group();
    const helmetShell = this.makeHelperMesh(this.trackGeo(new THREE.SphereGeometry(0.108, 16, 12)), this.helmetMat);
    helmetShell.scale.set(1.16, 1.02, 0.94);
    // In Three.js SphereGeometry phi=0 is -X and phi=PI is +X -> center visor squarely forward (+X) & proud (r=0.111 > 0.108)
    const visor = this.makeHelperMesh(
      this.trackGeo(new THREE.SphereGeometry(0.111, 14, 10, Math.PI - 0.78, 1.56, 0.92, 0.68)),
      this.visorMat
    );
    visor.scale.set(1.16, 1.02, 0.95);
    visor.position.set(0.004, 0.004, 0);
    const chinbar = this.makeHelperMesh(this.trackGeo(new THREE.BoxGeometry(0.056, 0.044, 0.128)), this.helmetMat);
    chinbar.position.set(0.088, -0.052, 0);
    chinbar.rotation.z = -0.18;
    const aeroTail = this.makeHelperMesh(this.trackGeo(new THREE.ConeGeometry(0.058, 0.095, 10)), this.helmetMat);
    aeroTail.rotation.z = Math.PI / 2 - 0.14;
    aeroTail.position.set(-0.112, -0.006, 0);
    this.headGroup.add(helmetShell, visor, chinbar, aeroTail);
    this.group.add(this.headGroup);

    const makeLimb = (radius: number, mat: THREE.Material = this.bodyMat): LimbMesh => {
      const mesh = this.makeHelperMesh(unitCyl, mat);
      this.group.add(mesh);
      return { mesh, baseRadius: radius };
    };

    const bootGeo = this.trackGeo(new THREE.BoxGeometry(0.14, 0.058, 0.082));
    const handGeo = this.trackGeo(new THREE.BoxGeometry(0.054, 0.044, 0.068));

    this.neckLimb = makeLimb(0.043);
    this.upperArmL = makeLimb(0.038);
    this.forearmL = makeLimb(0.032);
    this.upperArmR = makeLimb(0.038);
    this.forearmR = makeLimb(0.032);
    this.thighL = makeLimb(0.057);
    this.shinL = makeLimb(0.043);
    this.thighR = makeLimb(0.057);
    this.shinR = makeLimb(0.043);
    this.footL = { mesh: this.makeHelperMesh(bootGeo, this.bootMat), baseRadius: 1 };
    this.footR = { mesh: this.makeHelperMesh(bootGeo, this.bootMat), baseRadius: 1 };
    this.group.add(this.footL.mesh, this.footR.mesh);

    const makeJoint = (radius: number, mat: THREE.Material = this.jointOkMat) => {
      const mesh = this.makeHelperMesh(sphereGeo, mat);
      mesh.scale.setScalar(radius);
      this.group.add(mesh);
      return mesh;
    };

    this.shoulderLMesh = makeJoint(0.04);
    this.shoulderRMesh = makeJoint(0.04);
    this.elbowLMesh = makeJoint(0.033);
    this.elbowRMesh = makeJoint(0.033);
    this.handLMesh = this.makeHelperMesh(handGeo, this.bootMat);
    this.handRMesh = this.makeHelperMesh(handGeo, this.bootMat);
    this.group.add(this.handLMesh, this.handRMesh);
    this.hipLMesh = makeJoint(0.045);
    this.hipRMesh = makeJoint(0.045);
    this.kneeLMesh = makeJoint(0.041);
    this.kneeRMesh = makeJoint(0.041);
    this.ankleLMesh = makeJoint(0.03, this.bootMat);
    this.ankleRMesh = makeJoint(0.03, this.bootMat);
  }

  private trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.geometries.push(geo);
    return geo;
  }

  private makeHelperMesh(geo: THREE.BufferGeometry, mat: THREE.Material): THREE.Mesh {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    mesh.userData.isNonSolidHelper = true;
    return mesh;
  }

  private orientLimb(limb: LimbMesh, a: Vec3, b: Vec3, radiusScale = 1): void {
    _vA.set(a[0], a[1], a[2]);
    _vB.set(b[0], b[1], b[2]);
    _dir.subVectors(_vB, _vA);
    const len = Math.max(0.01, _dir.length());
    _mid.addVectors(_vA, _vB).multiplyScalar(0.5);
    _dir.multiplyScalar(1 / len);
    _quat.setFromUnitVectors(_upY, _dir);

    limb.mesh.position.copy(_mid);
    limb.mesh.quaternion.copy(_quat);
    const r = limb.baseRadius * radiusScale;
    limb.mesh.scale.set(r, len, r);
  }

  private orientBoot(limb: LimbMesh, ankle: Vec3, toe: Vec3, scaleH: number): void {
    _vA.set(ankle[0], ankle[1], ankle[2]);
    _vB.set(toe[0], toe[1], toe[2]);
    _dir.subVectors(_vB, _vA);
    const len = Math.max(0.08, _dir.length());
    _mid.addVectors(_vA, _vB).multiplyScalar(0.5);
    const pitchZ = Math.atan2(_dir.y, Math.max(0.001, Math.hypot(_dir.x, _dir.z)));
    const yawY = Math.atan2(-_dir.z, _dir.x);
    limb.mesh.position.copy(_mid);
    limb.mesh.rotation.set(0, yawY, pitchZ);
    limb.mesh.scale.set((len * 1.18) / 0.14, scaleH, scaleH);
  }

  public updatePose(
    spec: BikeErgonomicSpec,
    measurements: RiderMeasurements,
    adjustments: FitAdjustments,
    crankAngleRad = 0,
    steerOverride?: { leftGrip: Vec3; rightGrip: Vec3 }
  ): void {
    const pose = solveRiderPose(spec, measurements, adjustments, crankAngleRad, steerOverride);
    this.applySolvedPose(pose, measurements, spec.postureStyle);
  }

  public applySolvedPose(
    pose: ReturnType<typeof solveRiderPose>,
    measurements: RiderMeasurements,
    postureStyle: BikeErgonomicSpec['postureStyle']
  ): void {
    const anthro = computeAnthropometrics(measurements);
    const scaleH = measurements.heightCm / 175;

    this.pelvisMesh.position.set(pose.pelvis[0], pose.pelvis[1], pose.pelvis[2]);
    this.pelvisMesh.scale.set(scaleH, scaleH, scaleH);

    // Orient torso capsule from pelvis to chest
    _vA.set(pose.pelvis[0], pose.pelvis[1], pose.pelvis[2]);
    _vB.set(pose.chest[0], pose.chest[1], pose.chest[2]);
    _dir.subVectors(_vB, _vA);
    const torsoDist = Math.max(0.15, _dir.length());
    _mid.addVectors(_vA, _vB).multiplyScalar(0.5);
    _dir.multiplyScalar(1 / torsoDist);
    _quat.setFromUnitVectors(_upY, _dir);
    this.torsoMesh.position.copy(_mid);
    this.torsoMesh.quaternion.copy(_quat);
    this.torsoMesh.scale.set(scaleH * 0.92, torsoDist / 0.44, scaleH * 1.18);

    this.chestMesh.position.set(pose.chest[0], pose.chest[1], pose.chest[2]);
    this.chestMesh.scale.set(scaleH, scaleH, scaleH);

    // Extend neck 30 mm into skull base to eliminate floating egg-head gap
    _vA.set(pose.chest[0], pose.chest[1], pose.chest[2]);
    _vB.set(pose.neck[0], pose.neck[1], pose.neck[2]);
    _dir.subVectors(_vB, _vA).normalize().multiplyScalar(0.03);
    const neckTop: Vec3 = [pose.neck[0] + _dir.x, pose.neck[1] + _dir.y, pose.neck[2] + _dir.z];
    this.orientLimb(this.neckLimb, pose.chest, neckTop, scaleH);

    this.headGroup.position.set(pose.head[0], pose.head[1], pose.head[2]);
    this.headGroup.scale.setScalar(anthro.headRadius / 0.1015);
    // Rider looks forward along +X (subtle pitch from spine)
    const headPitch =
      postureStyle === 'recumbent'
        ? 0.08
        : -Math.min(0.16, Math.max(0, ((pose.torsoLeanDeg * Math.PI) / 180) * 0.25));
    this.headGroup.rotation.set(0, 0, headPitch);

    // Arms, Legs & Sculpted Boots
    this.orientLimb(this.upperArmL, pose.shoulderL, pose.elbowL, scaleH);
    this.orientLimb(this.forearmL, pose.elbowL, pose.handL, scaleH);
    this.orientLimb(this.upperArmR, pose.shoulderR, pose.elbowR, scaleH);
    this.orientLimb(this.forearmR, pose.elbowR, pose.handR, scaleH);

    this.orientLimb(this.thighL, pose.hipL, pose.kneeL, scaleH);
    this.orientLimb(this.shinL, pose.kneeL, pose.ankleL, scaleH);
    this.orientLimb(this.thighR, pose.hipR, pose.kneeR, scaleH);
    this.orientLimb(this.shinR, pose.kneeR, pose.ankleR, scaleH);
    this.orientBoot(this.footL, pose.ankleL, pose.toeL, scaleH);
    this.orientBoot(this.footR, pose.ankleR, pose.toeR, scaleH);

    // Joint spheres + live reach health color coding
    const armMat = (stretch: number) =>
      stretch > 0.985 ? this.jointErrMat : stretch > 0.945 ? this.jointWarnMat : this.jointOkMat;
    const legMat = (stretch: number) =>
      stretch > 0.99 ? this.jointErrMat : stretch > 0.975 ? this.jointWarnMat : this.jointOkMat;

    this.shoulderLMesh.position.set(...pose.shoulderL);
    this.shoulderRMesh.position.set(...pose.shoulderR);
    this.elbowLMesh.position.set(...pose.elbowL);
    this.elbowRMesh.position.set(...pose.elbowR);
    this.elbowLMesh.material = armMat(pose.leftArmIK.stretchRatio);
    this.elbowRMesh.material = armMat(pose.rightArmIK.stretchRatio);
    this.handLMesh.position.set(...pose.handL);
    this.handRMesh.position.set(...pose.handR);
    this.handLMesh.scale.setScalar(scaleH);
    this.handRMesh.scale.setScalar(scaleH);

    this.hipLMesh.position.set(...pose.hipL);
    this.hipRMesh.position.set(...pose.hipR);
    this.kneeLMesh.position.set(...pose.kneeL);
    this.kneeRMesh.position.set(...pose.kneeR);
    this.kneeLMesh.material = legMat(pose.leftLegIK.stretchRatio);
    this.kneeRMesh.material = legMat(pose.rightLegIK.stretchRatio);
    this.ankleLMesh.position.set(...pose.ankleL);
    this.ankleRMesh.position.set(...pose.ankleR);
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.bodyMat.dispose();
    this.jointOkMat.dispose();
    this.jointWarnMat.dispose();
    this.jointErrMat.dispose();
    this.helmetMat.dispose();
    this.visorMat.dispose();
    this.bootMat.dispose();
  }
}
