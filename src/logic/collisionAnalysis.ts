import * as THREE from 'three';
import { BIKE_FRAME_SPECS } from './frameGeometry';
import type {
  BikeModelId,
  GeometricCollisionHotspot,
} from '../types/studio';

export interface WheelEnvelopeSpec {
  id: string;
  label: string;
  wheelPartIds: string[];
  /** World axle center [x, y, z] in meters */
  axle: [number, number, number];
  /** Exact 3D unit axle axis in world space (invariant to wheel Z-spin, exact for raked forks & Ackermann!) */
  axleAxis: [number, number, number];
  /** Outer tire radius in meters (circumference = 2 * PI * outerR) */
  outerR: number;
  /** Inner rim / bead radius in meters where tire/rim volume begins */
  rimInnerR: number;
  /** Half tire section width in meters */
  tireHalfW: number;
  /** Safe hub/rotor exclusion radius in meters (hub motor / rotor caliper zone) */
  hubSafeR: number;
  /** Half axial width of the spinning spoke dish cone (meters) */
  spokeHalfW: number;
  /** True if hollow hubless donut wheel (no inner spokes) */
  isHubless?: boolean;
  /** Optional steering yaw angle (radians) around Y/steer axis */
  steerRad?: number;
}

export interface CollisionAuditOptions {
  /** Extra steering angle (radians) applied to front wheel envelopes if bikeRoot is steered */
  steerRad?: number;
  /** Minimum radial clearance (meters) required outside tire outerR before warning (default 0.005 m = 5 mm) */
  minTireClearanceM?: number;
  /** Maximum hotspots returned (sorted deepest penetration first, default 8) */
  maxHotspots?: number;
  /** Optional explicit wheel envelopes (auto-derived from modelId + scene meshes when omitted) */
  wheelEnvelopes?: WheelEnvelopeSpec[];
}

function isHelperOrNonSolid(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return true;
    const ud = cur.userData;
    if (
      ud?.isNonSolidHelper ||
      ud?.isDecal ||
      ud?.isVolumetricLight ||
      ud?.isLaserProjection ||
      ud?.skipZebra
    ) {
      return true;
    }
    cur = cur.parent;
  }
  return false;
}

function resolvePartId(obj: THREE.Object3D): string {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (typeof cur.userData?.partId === 'string' && cur.userData.partId.length > 0) {
      return cur.userData.partId as string;
    }
    cur = cur.parent;
  }
  return obj.name || 'chassis_part';
}

function isWheelPartId(partId: string): boolean {
  const s = partId.toLowerCase();
  return (
    s.includes('wheel') ||
    s.includes('tire') ||
    s.includes('hub_wheel') ||
    s.includes('donut') ||
    s.endsWith('_fw') ||
    s.endsWith('_rw')
  );
}

function isHublessMotorSelfPart(partId: string): boolean {
  const s = partId.toLowerCase();
  return (
    s === 'm09_rotor' ||
    s === 'm09_stator' ||
    s === 'm09_bearing' ||
    s === 'v10_rotor' ||
    s === 'v10_stator' ||
    s === 'v10_bearing' ||
    s.includes('hubless_rotor') ||
    s.includes('hubless_stator') ||
    s.includes('hubless_bearing')
  );
}

/**
 * Measures the true tire radius, tire half-width, and rim-inner radius directly from
 * rendered wheel meshes when present, falling back to authoritative `BIKE_FRAME_SPECS`.
 */
export function buildWheelEnvelopesForModel(
  modelId: BikeModelId,
  root: THREE.Object3D,
  steerRad = 0
): WheelEnvelopeSpec[] {
  if (modelId === 'wheel_00') return [];
  const spec = BIKE_FRAME_SPECS[modelId];
  if (!spec) return [];

  const isFatTire =
    modelId === 'scrambler_01' ||
    modelId === 'cruiser_02' ||
    modelId === 'cargo_05' ||
    modelId === 'rtrike_06' ||
    modelId === 'hubless_09';
  const isRoadThin =
    modelId === 'road_aero_13' ||
    modelId === 'cargo_front_11' ||
    modelId === 'tandem_12' ||
    modelId === 'rtrike_08';

  const defaultFrontHalfW =
    modelId === 'hubless_09'
      ? 0.056
      : isFatTire
        ? 0.044
        : modelId === 'cargo_front_11'
          ? 0.022
          : isRoadThin
            ? 0.017
            : 0.026;
  const defaultRearHalfW =
    modelId === 'hubless_09' || modelId === 'velomobile_10'
      ? 0.068
      : isFatTire
        ? 0.046
        : isRoadThin
          ? 0.018
          : 0.028;

  // Inspect each distinct wheel part group actually present in the scene,
  // measuring its true rendered world center (cx, cy, cz), true outerR, and true half-width
  // so 1P/2P tandem stretches, dragged wheels, and steering rotations are 100% exact!
  const wheelGroups = new Map<string, THREE.Object3D[]>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry || isHelperOrNonSolid(mesh)) return;
    const pid = resolvePartId(mesh);
    if (!isWheelPartId(pid)) return;
    let list = wheelGroups.get(pid);
    if (!list) {
      list = [];
      wheelGroups.set(pid, list);
    }
    list.push(mesh);
  });

  const envelopes: WheelEnvelopeSpec[] = [];
  const box = new THREE.Box3();
  const meshBox = new THREE.Box3();
  const v = new THREE.Vector3();

  for (const [pid, meshes] of wheelGroups.entries()) {
    box.makeEmpty();
    for (const m of meshes) {
      m.updateMatrixWorld(false);
      meshBox.setFromObject(m);
      box.union(meshBox);
    }
    if (box.isEmpty()) continue;

    const spanX = box.max.x - box.min.x;
    const spanY = box.max.y - box.min.y;
    const spanZ = box.max.z - box.min.z;
    const cx = (box.min.x + box.max.x) * 0.5;
    const cy = (box.min.y + box.max.y) * 0.5;
    const cz = (box.min.z + box.max.z) * 0.5;

    const lowPid = pid.toLowerCase();
    const isRear = lowPid.includes('rear') || lowPid.endsWith('_rw') || cx < 0;
    const isRearHubless = isRear && (modelId === 'hubless_09' || modelId === 'velomobile_10');

    // Measure actual outer radial envelope from the rendered wheel vertices around (cx, cy)
    let maxR = Math.max(spanX, spanY) * 0.5;
    // Detect twin-wheel single-part groups (e.g. a part containing both L & R front wheels spanning wide Z)
    const isTwinFrontSinglePart = !isRear && spec.frontTrackHalfM && spanZ > spec.frontTrackHalfM * 1.4;

    const pushWheelAt = (
      id: string,
      label: string,
      ax: [number, number, number],
      fallbackHalfW: number
    ) => {
      // Extract the exact 3D world axle axis U_z directly from the largest wheel mesh's matrixWorld
      // (local +Z is always the spin axis of our wheel cylinders/tori — exact at any rake/camber/steer!)
      const axisVec = new THREE.Vector3(0, 0, 1);
      let bestMesh: THREE.Mesh | null = null;
      let bestVerts = -1;
      for (const m of meshes) {
        const mesh = m as THREE.Mesh;
        const pos = mesh.geometry.getAttribute('position');
        if (!pos) continue;
        meshBox.setFromObject(mesh);
        const mcz = (meshBox.min.z + meshBox.max.z) * 0.5;
        if (Math.abs(mcz - ax[2]) > 0.25) continue;
        if (pos.count > bestVerts) {
          bestVerts = pos.count;
          bestMesh = mesh;
        }
      }
      if (bestMesh) {
        // Transform local Z axis by world rotation (ignoring translation & non-uniform scale)
        const rotMat = new THREE.Matrix3().setFromMatrix4(bestMesh.matrixWorld);
        // For TorusGeometry (tire) local Z is the wheel axle; for CylinderGeometry rotated X=PI/2, local Y is the axle.
        // Detect axle as the shortest world-projected bounding axis of the wheel's local Z vs Y.
        const eZ = new THREE.Vector3(0, 0, 1).applyMatrix3(rotMat).normalize();
        const eY = new THREE.Vector3(0, 1, 0).applyMatrix3(rotMat).normalize();
        // Choose whichever candidate lies closer to horizontal lateral Z (steered axle always stays near horizontal XZ plane!)
        axisVec.copy(Math.abs(eZ.y) <= Math.abs(eY.y) ? eZ : eY);
        if (axisVec.z < 0) axisVec.negate();
      } else if (Math.abs(steerRad) > 1e-4 && !isRear) {
        axisVec.set(-Math.sin(steerRad), 0, Math.cos(steerRad)).normalize();
      }

      let measuredR = 0;
      const dVec = new THREE.Vector3();
      for (const m of meshes) {
        const mesh = m as THREE.Mesh;
        const pos = mesh.geometry.getAttribute('position');
        if (!pos) continue;
        meshBox.setFromObject(mesh);
        const mcz = (meshBox.min.z + meshBox.max.z) * 0.5;
        if (Math.abs(mcz - ax[2]) > 0.25) continue;
        const step = Math.max(1, Math.floor(pos.count / 120));
        for (let i = 0; i < pos.count; i += step) {
          v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
          dVec.set(v.x - ax[0], v.y - ax[1], v.z - ax[2]);
          const axial = dVec.dot(axisVec);
          dVec.addScaledVector(axisVec, -axial);
          const r = dVec.length();
          if (r > measuredR && r < 0.6) measuredR = r;
        }
      }
      const outerR = measuredR > 0.14 ? measuredR : isRear ? spec.rearWheelR : spec.frontWheelR;
      const tireHalfW = Math.min(fallbackHalfW, Math.max(0.014, isTwinFrontSinglePart ? fallbackHalfW : spanZ * 0.44));
      envelopes.push({
        id,
        label,
        wheelPartIds: [pid],
        axle: ax,
        axleAxis: [axisVec.x, axisVec.y, axisVec.z],
        outerR,
        rimInnerR: isRearHubless
          ? Math.max(0.24, outerR - 0.064)
          : Math.max(0.105, outerR - (isRear ? 0.068 : 0.062)),
        tireHalfW,
        hubSafeR: isRearHubless ? Math.max(0.23, outerR - 0.068) : isRear ? 0.112 : 0.105,
        spokeHalfW: isRear ? 0.016 : 0.015,
        isHubless: isRearHubless,
        steerRad: isRear ? 0 : steerRad,
      });
    };

    if (isTwinFrontSinglePart && spec.frontTrackHalfM) {
      pushWheelAt('front_wheel_left', 'Front Left Wheel & Tire', [cx, cy, -spec.frontTrackHalfM], defaultFrontHalfW);
      pushWheelAt('front_wheel_right', 'Front Right Wheel & Tire', [cx, cy, spec.frontTrackHalfM], defaultFrontHalfW);
    } else {
      const label = isRear
        ? 'Rear Wheel & Tire'
        : cz < -0.05
          ? 'Front Left Wheel & Tire'
          : cz > 0.05
            ? 'Front Right Wheel & Tire'
            : 'Front Wheel & Tire';
      const id = isRear
        ? 'rear_wheel'
        : cz < -0.05
          ? 'front_wheel_left'
          : cz > 0.05
            ? 'front_wheel_right'
            : 'front_wheel';
      void maxR;
      pushWheelAt(id, label, [cx, cy, cz], isRear ? defaultRearHalfW : defaultFrontHalfW);
    }
  }

  return envelopes;
}

function buildCollisionAdvice(
  category: GeometricCollisionHotspot['category'],
  partA: string,
  wheelLabel: string,
  penetrationMm: number
): string {
  const lowA = partA.toLowerCase();
  if (category === 'fork_crown_clearance') {
    return `Raise fork crown / lower headtube by >= ${Math.ceil(penetrationMm + 14)} mm above ${wheelLabel} outer radius and use an arched crown clear of tire width.`;
  }
  if (category === 'spoke_envelope') {
    return `Offset ${partA} outside spoke dish width or radial hub zone (>= ${Math.ceil(penetrationMm + 8)} mm clearance from ${wheelLabel} spokes).`;
  }
  if (lowA.includes('frame') || lowA.includes('deck') || lowA.includes('cargo')) {
    return `Shift headtube / frame tube >= ${Math.ceil(penetrationMm + 12)} mm clear of ${wheelLabel} circumference across full steering lock.`;
  }
  if (lowA.includes('fender') || lowA.includes('mudguard') || lowA.includes('fairing') || lowA.includes('body')) {
    return `Expand wheel-arch / fender radius >= ${Math.ceil(penetrationMm + 10)} mm outside ${wheelLabel} outer radius.`;
  }
  return `Clear ${partA} by >= ${Math.ceil(penetrationMm + 8)} mm from ${wheelLabel} tire circumference.`;
}

/**
 * Exact mathematical collision & tire-circumference clearance analyzer.
 * Tests actual rendered world-space mesh vertices + edge midpoints against every
 * wheel's physical tire torus/cylinder (`outerR`, `tireHalfW`, `rimInnerR`) and
 * spinning spoke plane (`hubSafeR..rimInnerR`, `spokeHalfW`).
 *
 * Every reported hotspot is 100% mathematically verifiable from real 3D coordinates,
 * wheel radius/circumference (`2*PI*R`), and penetration depth in millimeters.
 */
export function analyzeSceneGeometricCollisions(
  modelId: BikeModelId,
  root: THREE.Object3D,
  options: CollisionAuditOptions = {}
): GeometricCollisionHotspot[] {
  const steerRad = options.steerRad ?? 0;
  const minTireClearanceM = options.minTireClearanceM ?? 0.005;
  const maxHotspots = options.maxHotspots ?? 8;

  root.updateMatrixWorld(true);

  const envelopes =
    options.wheelEnvelopes ?? buildWheelEnvelopesForModel(modelId, root, steerRad);
  if (envelopes.length === 0) return [];

  interface RawHit {
    partA: string;
    meshName: string;
    wheel: WheelEnvelopeSpec;
    category: GeometricCollisionHotspot['category'];
    worldPos: [number, number, number];
    penetrationMm: number;
    clearanceMm: number;
    radialMm: number;
    axialAbsMm: number;
  }

  // Track worst penetration per (partA, wheelId, category, spatialBucket)
  const bucketWorst = new Map<string, RawHit>();

  const meshBox = new THREE.Box3();
  const wheelBox = new THREE.Box3();
  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const vMid = new THREE.Vector3();
  const matWorld = new THREE.Matrix4();
  const instMat = new THREE.Matrix4();

  const testPoint = (
    wx: number,
    wy: number,
    wz: number,
    partA: string,
    meshName: string,
    env: WheelEnvelopeSpec
  ) => {
    // Exact 3D projection onto the wheel's true world axle axis U_z (invariant to spin, exact at any rake/camber/steer!)
    const dx = wx - env.axle[0];
    const dy = wy - env.axle[1];
    const dz = wz - env.axle[2];
    const ux = env.axleAxis[0];
    const uy = env.axleAxis[1];
    const uz = env.axleAxis[2];
    const lz = dx * ux + dy * uy + dz * uz;
    const rx = dx - lz * ux;
    const ry = dy - lz * uy;
    const rz = dz - lz * uz;

    const r = Math.hypot(rx, ry, rz);
    const absZ = Math.abs(lz);
    const ly = dy;
    const sYaw = env.steerRad ?? 0;

    // 1. Exact Tire & Rim Outer-Circumference Interference Check
    // Any non-wheel solid geometry with r in [rimInnerR, outerR + minClearance] and |z| <= tireHalfW
    const tireOuterLimit = env.outerR + minTireClearanceM;
    if (r >= env.rimInnerR - 0.008 && r <= tireOuterLimit && absZ <= env.tireHalfW + 0.0015) {
      const radialPenM = env.outerR - r;
      const axialPenM = env.tireHalfW - absZ;
      const truePenM = Math.min(radialPenM, axialPenM);
      const clearanceMm = -radialPenM * 1000;
      const penMm = Math.max(0, truePenM * 1000);

      // Ignore superficial grazing < 1.5 mm only if outside outerR; anything > 1.5 mm inside tire or < 4 mm margin flags
      if (penMm >= 1.8 || (radialPenM > -minTireClearanceM && axialPenM >= 0.002 && radialPenM >= -0.003)) {
        const lowA = partA.toLowerCase();
        const category: GeometricCollisionHotspot['category'] =
          lowA.includes('fork') && ly > env.rimInnerR * 0.5
            ? 'fork_crown_clearance'
            : Math.abs(sYaw) > 0.05
              ? 'steering_sweep'
              : 'tire_circumference';

        const bx = Math.round(wx / 0.11);
        const by = Math.round(wy / 0.11);
        const bz = Math.round(wz / 0.11);
        const key = `${partA}|${env.id}|${category}|${bx},${by},${bz}`;
        const prev = bucketWorst.get(key);
        if (!prev || penMm > prev.penetrationMm || (penMm === prev.penetrationMm && clearanceMm < prev.clearanceMm)) {
          bucketWorst.set(key, {
            partA,
            meshName,
            wheel: env,
            category,
            worldPos: [wx, wy, wz],
            penetrationMm: penMm,
            clearanceMm,
            radialMm: r * 1000,
            axialAbsMm: absZ * 1000,
          });
        }
      }
      return;
    }

    // 2. Exact Spoke-Plane Envelope Interference Check (spoked wheels only)
    // Between hubSafeR and rimInnerR, |z| <= spokeHalfW (excludes hub, brake rotor/caliper, axle)
    if (
      !env.isHubless &&
      r > env.hubSafeR &&
      r < env.rimInnerR - 0.008 &&
      absZ <= env.spokeHalfW
    ) {
      // Ignore brake pads / rotors / calipers / chainstays / dropouts safely near hub
      const lowM = `${partA}_${meshName}`.toLowerCase();
      if (
        lowM.includes('caliper') ||
        lowM.includes('pad') ||
        lowM.includes('rotor') ||
        lowM.includes('cassette') ||
        lowM.includes('chain') ||
        lowM.includes('derailleur')
      ) {
        return;
      }
      const penM = Math.min(env.spokeHalfW - absZ, r - env.hubSafeR);
      const penMm = penM * 1000;
      if (penMm >= 3.0) {
        const bx = Math.round(wx / 0.11);
        const by = Math.round(wy / 0.11);
        const bz = Math.round(wz / 0.11);
        const key = `${partA}|${env.id}|spoke_envelope|${bx},${by},${bz}`;
        const prev = bucketWorst.get(key);
        if (!prev || penMm > prev.penetrationMm) {
          bucketWorst.set(key, {
            partA,
            meshName,
            wheel: env,
            category: 'spoke_envelope',
            worldPos: [wx, wy, wz],
            penetrationMm: penMm,
            clearanceMm: -penMm,
            radialMm: r * 1000,
            axialAbsMm: absZ * 1000,
          });
        }
      }
    }
  };

  root.traverse((obj) => {
    if (isHelperOrNonSolid(obj)) return;
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;

    const partId = resolvePartId(mesh);
    if (isWheelPartId(partId)) return;

    // Exclude drivetrain chain/cassette/crank meshes from rear-wheel spoke false positives where cassette sits in hub
    const pos = mesh.geometry.getAttribute('position');
    if (!pos || pos.count === 0) return;

    const isInstanced = (mesh as THREE.InstancedMesh).isInstancedMesh;
    if (!isInstanced) {
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      if (!mesh.geometry.boundingBox) return;
      meshBox.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
    }

    for (const env of envelopes) {
      if (env.wheelPartIds.includes(partId)) continue;
      if (env.isHubless && isHublessMotorSelfPart(partId)) continue;

      const pad = env.outerR + minTireClearanceM + 0.02;
      wheelBox.min.set(env.axle[0] - pad, env.axle[1] - pad, env.axle[2] - env.tireHalfW - 0.04);
      wheelBox.max.set(env.axle[0] + pad, env.axle[1] + pad, env.axle[2] + env.tireHalfW + 0.04);

      if (!isInstanced && !meshBox.intersectsBox(wheelBox)) continue;

      const idx = mesh.geometry.getIndex();
      const instanceCount = isInstanced ? (mesh as THREE.InstancedMesh).count : 1;
      const maxVertSamples = 420;
      const vertStep = Math.max(1, Math.floor(pos.count / maxVertSamples));

      for (let inst = 0; inst < instanceCount; inst++) {
        if (isInstanced) {
          (mesh as THREE.InstancedMesh).getMatrixAt(inst, instMat);
          matWorld.multiplyMatrices(mesh.matrixWorld, instMat);
        } else {
          matWorld.copy(mesh.matrixWorld);
        }

        // Sample mesh vertices
        for (let i = 0; i < pos.count; i += vertStep) {
          v0.fromBufferAttribute(pos, i).applyMatrix4(matWorld);
          testPoint(v0.x, v0.y, v0.z, partId, mesh.name, env);
        }

        // Also sample triangle edge midpoints (catches long straight tubes/boxes slicing through the tire!)
        if (idx && idx.count >= 3) {
          const triCount = Math.floor(idx.count / 3);
          const triStep = Math.max(1, Math.floor(triCount / 220));
          for (let t = 0; t < triCount; t += triStep) {
            const i0 = idx.getX(t * 3);
            const i1 = idx.getX(t * 3 + 1);
            const i2 = idx.getX(t * 3 + 2);
            v0.fromBufferAttribute(pos, i0).applyMatrix4(matWorld);
            v1.fromBufferAttribute(pos, i1).applyMatrix4(matWorld);
            vMid.copy(v0).add(v1).multiplyScalar(0.5);
            testPoint(vMid.x, vMid.y, vMid.z, partId, mesh.name, env);

            v1.fromBufferAttribute(pos, i2).applyMatrix4(matWorld);
            vMid.copy(v0).add(v1).multiplyScalar(0.5);
            testPoint(vMid.x, vMid.y, vMid.z, partId, mesh.name, env);
          }
        }
      }
    }
  });

  // Sort deepest penetration first and spatially deduplicate within 100 mm
  const sorted = Array.from(bucketWorst.values()).sort(
    (a, b) => b.penetrationMm - a.penetrationMm || a.clearanceMm - b.clearanceMm
  );

  const results: GeometricCollisionHotspot[] = [];
  for (const hit of sorted) {
    if (results.length >= maxHotspots) break;
    const tooClose = results.some(
      (r) =>
        r.partA === hit.partA &&
        r.partB === hit.wheel.id &&
        Math.hypot(
          r.position[0] - hit.worldPos[0],
          r.position[1] - hit.worldPos[1],
          r.position[2] - hit.worldPos[2]
        ) < 0.1
    );
    if (tooClose) continue;

    const pen = Math.round(hit.penetrationMm * 10) / 10;
    const clr = Math.round(hit.clearanceMm * 10) / 10;
    const circumMm = Math.round(2 * Math.PI * hit.wheel.outerR * 1000);
    const tireRMm = Math.round(hit.wheel.outerR * 10000) / 10;
    const tireHalfWMm = Math.round(hit.wheel.tireHalfW * 10000) / 10;

    const severity: 'critical' | 'warn' = pen >= 4.0 ? 'critical' : 'warn';
    const measurement =
      hit.category === 'spoke_envelope'
        ? `r=${hit.radialMm.toFixed(1)}mm inside spoke zone (${(hit.wheel.hubSafeR * 1000).toFixed(0)}–${(hit.wheel.rimInnerR * 1000).toFixed(0)}mm), |z|=${hit.axialAbsMm.toFixed(1)}mm <= ${(hit.wheel.spokeHalfW * 1000).toFixed(1)}mm (${pen.toFixed(1)}mm overlap)`
        : `r=${hit.radialMm.toFixed(1)}mm vs tire R=${tireRMm.toFixed(1)}mm (circum ${circumMm}mm), |z|=${hit.axialAbsMm.toFixed(1)}mm vs tire W/2=${tireHalfWMm.toFixed(1)}mm -> ${pen > 0 ? `${pen.toFixed(1)}mm penetration` : `${clr.toFixed(1)}mm tight clearance`}`;

    results.push({
      id: `col_${hit.partA}_${hit.wheel.id}_${hit.category}_${results.length}`,
      severity,
      category: hit.category,
      partA: hit.partA,
      partB: hit.wheel.id,
      position: [
        Math.round(hit.worldPos[0] * 1000) / 1000,
        Math.round(hit.worldPos[1] * 1000) / 1000,
        Math.round(hit.worldPos[2] * 1000) / 1000,
      ],
      penetrationMm: pen,
      clearanceMm: clr,
      measurement,
      advice: buildCollisionAdvice(hit.category, hit.partA, hit.wheel.label, Math.max(pen, 2)),
    });
  }

  return results;
}
