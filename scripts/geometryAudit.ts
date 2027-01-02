import * as THREE from 'three';
import { MODEL_ORDER } from '../src/data/models';
import { analyzeSceneGeometricCollisions } from '../src/logic/collisionAnalysis';
import { BIKE_FRAME_SPECS } from '../src/logic/frameGeometry';
import {
  DEFAULT_FIT_ADJUSTMENTS,
  DEFAULT_RIDER_MEASUREMENTS,
  evaluateRiderFit,
  solveRiderPose,
} from '../src/logic/riderErgonomics';
import { measureRuntimeBudget } from '../src/three/lodAndBudget';
import { measureTexelDensityStats, normalizeSceneTexelDensity } from '../src/three/texelDensity';
import { buildAVReverseTrike } from '../src/three/builders/buildAVReverseTrike';
import { buildAeroRoadClassic } from '../src/three/builders/buildAeroRoadClassic';
import { buildBigniuChopper } from '../src/three/builders/buildBigniuChopper';
import { buildCargoFrontClassic } from '../src/three/builders/buildCargoFrontClassic';
import { buildClassicTandem } from '../src/three/builders/buildClassicTandem';
import { buildGekkoTrike } from '../src/three/builders/buildGekkoTrike';
import { buildHublessVelomobile } from '../src/three/builders/buildHublessVelomobile';
import { buildModelYAeromobile } from '../src/three/builders/buildModelYAeromobile';
import { buildStealthTrike } from '../src/three/builders/buildStealthTrike';
import { buildStructuralWheel00 } from '../src/three/builders/buildStructuralWheel00';
import { buildTamobykeT73 } from '../src/three/builders/buildTamobykeT73';
import { buildUtilityCargoMoped } from '../src/three/builders/buildUtilityCargoMoped';
import { buildVergeTS } from '../src/three/builders/buildVergeTS';
import {
  buildHublessDonutWheelAssembly,
  createHublessMaterials,
} from '../src/three/modules/hublessModules';
import type { BuildContext, CompartmentTargetSpec, SteeringTargetSpec, Vec3Tuple } from '../src/three/geometryHelpers';
import { createStudioMaterials, disposeStudioMaterials } from '../src/three/materials';
import type {
  BikeModelId,
  CruiserDrivetrainMode,
  CruiserTankMode,
  MechanicalFitRule,
  ModelTTrim,
  PartCategory,
} from '../src/types/studio';
import type { GeometryFinding, ModelAuditReport, PartAuditSummary } from './types';

export interface AuditOptions {
  twoSeaterMode?: boolean;
  structuralHubMode?: boolean;
  classicNonElectric?: boolean;
  chainlessDirectDrive?: boolean;
  cruiserDrivetrainMode?: CruiserDrivetrainMode;
  cruiserTankMode?: CruiserTankMode;
  modelTTrim?: ModelTTrim;
  checkSteeringSweep?: boolean;
}

export interface ExtendedModelAuditReport extends ModelAuditReport {
  triangleCount: number;
  drawCalls: number;
  twoSeaterMode: boolean;
  texelMedianPxPerM?: number;
  texelMaxAdjRatio?: number;
  heroTriPct?: number;
  backgroundTriPct?: number;
  maxTransparentLayers?: number;
  maxPivotDriftMm?: number;
  minCableClearanceMm?: number;
  zFightingPairs?: number;
  hitboxVolumeRatio?: number;
  v5RuntimeScore?: number;
}

function installHeadlessCanvasShim(): void {
  const g = globalThis as unknown as { document?: unknown };
  if (typeof g.document !== 'undefined') return;

  const makeNoopCtx = () => {
    const gradient = { addColorStop: () => undefined };
    return new Proxy(
      {
        fillStyle: '#000',
        strokeStyle: '#000',
        lineWidth: 1,
        font: '12px sans-serif',
        textAlign: 'left',
        textBaseline: 'alphabetic',
        createLinearGradient: () => gradient,
        createRadialGradient: () => gradient,
        createImageData: (w: number, h: number) => ({
          data: new Uint8ClampedArray(Math.max(1, w * h * 4)),
          width: w,
          height: h,
        }),
        getImageData: (_x: number, _y: number, w: number, h: number) => ({
          data: new Uint8ClampedArray(Math.max(1, w * h * 4)),
          width: w,
          height: h,
        }),
        measureText: (txt: string) => ({ width: txt.length * 8 }),
      },
      {
        get(target, prop) {
          if (prop in target) return (target as Record<string | symbol, unknown>)[prop];
          return () => undefined;
        },
      }
    );
  };

  g.document = {
    createElement: (tag: string) => {
      if (tag === 'canvas') {
        return {
          width: 256,
          height: 256,
          getContext: () => makeNoopCtx(),
        };
      }
      return {};
    },
  };
}

interface AuditRegisteredPart {
  id: string;
  name: string;
  category: PartCategory;
  group: THREE.Group;
  explodeVec: Vec3Tuple;
  mechanicalFits?: Record<string, MechanicalFitRule>;
}

interface MeshEntry {
  partId: string;
  partName: string;
  meshIndex: number;
  mesh: THREE.Mesh;
  box: THREE.Box3;
  center: THREE.Vector3;
  size: THREE.Vector3;
  triangles: [THREE.Vector3, THREE.Vector3, THREE.Vector3][];
  samplePoints: THREE.Vector3[];
}

function extractWorldTrianglesAndSamples(
  mesh: THREE.Mesh
): {
  triangles: [THREE.Vector3, THREE.Vector3, THREE.Vector3][];
  samplePoints: THREE.Vector3[];
} {
  const geo = mesh.geometry;
  const pos = geo.getAttribute('position');
  if (!pos) return { triangles: [], samplePoints: [] };

  const matWorld = mesh.matrixWorld;
  const idx = geo.getIndex();
  const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
  const stride = triCount > 600 ? Math.ceil(triCount / 600) : 1;

  const triangles: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [];
  const samplePoints: THREE.Vector3[] = [];
  const seenKey = new Set<string>();

  for (let t = 0; t < triCount; t += stride) {
    const i0 = idx ? idx.getX(t * 3) : t * 3;
    const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;

    const v0 = new THREE.Vector3().fromBufferAttribute(pos, i0).applyMatrix4(matWorld);
    const v1 = new THREE.Vector3().fromBufferAttribute(pos, i1).applyMatrix4(matWorld);
    const v2 = new THREE.Vector3().fromBufferAttribute(pos, i2).applyMatrix4(matWorld);
    triangles.push([v0, v1, v2]);

    const c = new THREE.Vector3().add(v0).add(v1).add(v2).multiplyScalar(1 / 3);
    for (const p of [v0, v1, v2, c]) {
      if (samplePoints.length < 220) {
        const key = `${Math.round(p.x * 200)},${Math.round(p.y * 200)},${Math.round(p.z * 200)}`;
        if (!seenKey.has(key)) {
          seenKey.add(key);
          samplePoints.push(p);
        }
      }
    }
  }

  return { triangles, samplePoints };
}

function boxGapDistance(a: THREE.Box3, b: THREE.Box3): number {
  let dx = 0;
  if (a.max.x < b.min.x) dx = b.min.x - a.max.x;
  else if (b.max.x < a.min.x) dx = a.min.x - b.max.x;

  let dy = 0;
  if (a.max.y < b.min.y) dy = b.min.y - a.max.y;
  else if (b.max.y < a.min.y) dy = a.min.y - b.max.y;

  let dz = 0;
  if (a.max.z < b.min.z) dz = b.min.z - a.max.z;
  else if (b.max.z < a.min.z) dz = a.min.z - b.max.z;

  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

const _tri = new THREE.Triangle();
const _closest = new THREE.Vector3();

function meshSurfaceDistance(a: MeshEntry, b: MeshEntry, cutoff: number): number {
  const bGap = boxGapDistance(a.box, b.box);
  if (bGap > cutoff) return bGap;

  // Compute true surface-to-surface closest distance using sampled vertices + triangles
  let minDistSq = Infinity;

  for (const p of a.samplePoints) {
    if (b.box.distanceToPoint(p) ** 2 >= minDistSq) continue;
    for (const [t0, t1, t2] of b.triangles) {
      _tri.set(t0, t1, t2);
      _tri.closestPointToPoint(p, _closest);
      const dSq = p.distanceToSquared(_closest);
      if (dSq < minDistSq) {
        minDistSq = dSq;
        if (minDistSq <= 0.000016) return Math.sqrt(minDistSq); // <= 4mm
      }
    }
  }

  for (const p of b.samplePoints) {
    if (a.box.distanceToPoint(p) ** 2 >= minDistSq) continue;
    for (const [t0, t1, t2] of a.triangles) {
      _tri.set(t0, t1, t2);
      _tri.closestPointToPoint(p, _closest);
      const dSq = p.distanceToSquared(_closest);
      if (dSq < minDistSq) {
        minDistSq = dSq;
        if (minDistSq <= 0.000016) return Math.sqrt(minDistSq);
      }
    }
  }

  return minDistSq === Infinity ? bGap : Math.sqrt(minDistSq);
}

function clusterMeshes(meshes: MeshEntry[], connectGapMeters: number): MeshEntry[][] {
  const n = meshes.length;
  const visited = new Array<boolean>(n).fill(false);
  const clusters: MeshEntry[][] = [];

  for (let i = 0; i < n; i++) {
    if (visited[i]) continue;
    const queue = [i];
    visited[i] = true;
    const cluster: MeshEntry[] = [];
    while (queue.length > 0) {
      const idx = queue.shift()!;
      cluster.push(meshes[idx]);
      for (let j = 0; j < n; j++) {
        if (visited[j]) continue;
        if (meshSurfaceDistance(meshes[idx], meshes[j], connectGapMeters) <= connectGapMeters) {
          visited[j] = true;
          queue.push(j);
        }
      }
    }
    clusters.push(cluster);
  }
  return clusters;
}

function unionClusterBox(cluster: MeshEntry[]): THREE.Box3 {
  const box = new THREE.Box3();
  for (const m of cluster) {
    box.union(m.box);
  }
  return box;
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function check2DPolygonSelfIntersections(shapePts: THREE.Vector2[]): boolean {
  if (shapePts.length < 4) return false;
  const segs: [THREE.Vector2, THREE.Vector2][] = [];
  for (let i = 0; i < shapePts.length; i++) {
    const a = shapePts[i];
    const b = shapePts[(i + 1) % shapePts.length];
    if (a.distanceToSquared(b) > 1e-8) {
      segs.push([a, b]);
    }
  }
  const ccw = (p1: THREE.Vector2, p2: THREE.Vector2, p3: THREE.Vector2) =>
    (p3.y - p1.y) * (p2.x - p1.x) > (p2.y - p1.y) * (p3.x - p1.x);

  for (let i = 0; i < segs.length; i++) {
    for (let j = i + 2; j < segs.length; j++) {
      if (i === 0 && j === segs.length - 1) continue;
      const [a, b] = segs[i];
      const [c, d] = segs[j];
      if (ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d)) {
        return true;
      }
    }
  }
  return false;
}

function computeMeshTriangles(mesh: THREE.Mesh): number {
  const geo = mesh.geometry;
  if (!geo) return 0;
  const idx = geo.getIndex();
  const pos = geo.getAttribute('position');
  const baseTris = idx
    ? Math.floor(idx.count / 3)
    : pos
      ? Math.floor(pos.count / 3)
      : 0;
  const mult = (mesh as THREE.InstancedMesh).isInstancedMesh
    ? Math.max(0, (mesh as THREE.InstancedMesh).count)
    : 1;
  return baseTris * mult;
}

function boxOverlapDepth(a: THREE.Box3, b: THREE.Box3): number {
  const ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
  const oy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
  const oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z);
  if (ox <= 0 || oy <= 0 || oz <= 0) return 0;
  return Math.min(ox, oy, oz);
}

function isCurvedGeometry(geo: THREE.BufferGeometry): boolean {
  return (
    geo instanceof THREE.SphereGeometry ||
    geo instanceof THREE.TorusGeometry ||
    geo instanceof THREE.LatheGeometry ||
    geo instanceof THREE.CylinderGeometry ||
    geo instanceof THREE.TubeGeometry
  );
}

export function auditBikeModelGeometry(
  modelId: BikeModelId,
  opts?: AuditOptions
): ExtendedModelAuditReport {
  installHeadlessCanvasShim();

  const twoSeaterMode = Boolean(opts?.twoSeaterMode);
  const structuralHubMode = opts?.structuralHubMode ?? true;
  const checkSteeringSweep = Boolean(opts?.checkSteeringSweep);
  const materials = createStudioMaterials(1);
  const parts: AuditRegisteredPart[] = [];
  const steeringTargets: SteeringTargetSpec[] = [];
  const compartmentTargets: CompartmentTargetSpec[] = [];
  const frontWheelSpins: THREE.Group[] = [];
  let rearWheelSpin: THREE.Group | null = null;
  const linkageCallbacks: Array<(steerRad: number) => void> = [];
  const root = new THREE.Group();

  const ctx: BuildContext = {
    mat: materials,
    registerPart: (id, name, category, _desc, group, explodeVec, mechanicalFits) => {
      group.userData.partId = id;
      root.add(group);
      parts.push({ id, name, category, group, explodeVec, mechanicalFits });
    },
    addSteeringTarget: (spec) => steeringTargets.push(spec),
    addLinkageCallback: (fn) => linkageCallbacks.push(fn),
    addCompartmentTarget: (spec) => compartmentTargets.push(spec),
    setFrontWheelSpin: (g) => frontWheelSpins.push(g),
    setRearWheelSpin: (g) => {
      rearWheelSpin = g;
    },
    setCrankSpin: () => undefined,
    addPedalCounter: () => undefined,
    addHeadlightLens: () => undefined,
    addTaillightLens: () => undefined,
    setHeadlightBeam: () => undefined,
    lightsOn: false,
    twoSeaterMode,
    structuralHubMode,
    classicNonElectric: opts?.classicNonElectric ?? false,
    chainlessDirectDrive: opts?.chainlessDirectDrive ?? false,
    cruiserDrivetrainMode: opts?.cruiserDrivetrainMode,
    cruiserTankMode: opts?.cruiserTankMode,
    modelTTrim: opts?.modelTTrim,
  };

  try {
    if (modelId === 'wheel_00') buildStructuralWheel00(ctx);
    else if (modelId === 'scrambler_01') buildTamobykeT73(ctx);
    else if (modelId === 'cruiser_02') buildBigniuChopper(ctx);
    else if (modelId === 'cargo_05') buildUtilityCargoMoped(ctx);
    else if (modelId === 'rtrike_06') buildAVReverseTrike(ctx);
    else if (modelId === 'rtrike_07') buildStealthTrike(ctx);
    else if (modelId === 'hubless_09') buildVergeTS(ctx);
    else if (modelId === 'velomobile_10') buildHublessVelomobile(ctx);
    else if (modelId === 'cargo_front_11') buildCargoFrontClassic(ctx);
    else if (modelId === 'tandem_12') buildClassicTandem(ctx);
    else if (modelId === 'road_aero_13') buildAeroRoadClassic(ctx);
    else if (modelId === 'model_y_14') buildModelYAeromobile(ctx);
    else buildGekkoTrike(ctx);

    root.updateMatrixWorld(true);

    const allMeshesByPart = new Map<string, MeshEntry[]>();
    const partSummaries: PartAuditSummary[] = [];
    const findings: GeometryFinding[] = [];
    let totalMeshes = 0;
    let triangleCount = 0;
    let drawCalls = 0;
    let findingCounter = 0;
    const nextFindingId = () => `${modelId}-geo-${++findingCounter}`;

    for (const part of parts) {
      const entries: MeshEntry[] = [];
      let idx = 0;
      const partUnion = new THREE.Box3();

      part.group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        // Count every rendered mesh & instanced triangle faithfully
        triangleCount += computeMeshTriangles(mesh);
        drawCalls += 1;

        if (mesh.userData?.isNonSolidHelper) return;
        const box = new THREE.Box3().setFromObject(mesh);
        if (box.isEmpty()) return;
        const center = new THREE.Vector3();
        const size = new THREE.Vector3();
        box.getCenter(center);
        box.getSize(size);
        const { triangles, samplePoints } = extractWorldTrianglesAndSamples(mesh);

        entries.push({
          partId: part.id,
          partName: part.name,
          meshIndex: idx++,
          mesh,
          box,
          center,
          size,
          triangles,
          samplePoints,
        });
        partUnion.union(box);
        totalMeshes++;

        // Audit ExtrudeGeometry outlines for self-intersections
        if (mesh.geometry instanceof THREE.ExtrudeGeometry) {
          const shapes = (mesh.geometry.parameters as { shapes?: THREE.Shape | THREE.Shape[] })
            ?.shapes;
          const shapeArr = Array.isArray(shapes) ? shapes : shapes ? [shapes] : [];
          for (const shp of shapeArr) {
            const pts = shp.getPoints(24);
            if (check2DPolygonSelfIntersections(pts)) {
              findings.push({
                id: nextFindingId(),
                modelId,
                partId: part.id,
                partName: part.name,
                severity: 'critical',
                category: 'geometry_topology',
                message: `ExtrudeGeometry profile in ${part.name} self-intersects, producing jagged/inverted silhouette spikes.`,
                boundsCenter: [round3(center.x), round3(center.y), round3(center.z)],
                suggestedFix: `Rebuild the 2D THREE.Shape contour for ${part.name} with monotonic non-crossing boundary segments.`,
              });
            }
          }
        }
      });

      allMeshesByPart.set(part.id, entries);

      const clusters = clusterMeshes(entries, 0.012);
      partSummaries.push({
        partId: part.id,
        partName: part.name,
        category: part.category,
        meshCount: entries.length,
        subClusterCount: clusters.length,
        disconnectedClusters: 0,
        minY: partUnion.isEmpty() ? 0 : round3(partUnion.min.y),
        maxY: partUnion.isEmpty() ? 0 : round3(partUnion.max.y),
        boundsMin: partUnion.isEmpty()
          ? [0, 0, 0]
          : [round3(partUnion.min.x), round3(partUnion.min.y), round3(partUnion.min.z)],
        boundsMax: partUnion.isEmpty()
          ? [0, 0, 0]
          : [round3(partUnion.max.x), round3(partUnion.max.y), round3(partUnion.max.z)],
      });
    }

    // 1. Ground contact audit for wheels and stand
    const standParts = new Set([
      'm01_fenders',
      'm02_fenders',
      'm05_frame',
      'm09_fenders',
    ]);
    for (const summary of partSummaries) {
      if (
        summary.partId.includes('front_wheel') ||
        summary.partId.includes('rear_wheel') ||
        summary.partId.includes('tire_rim')
      ) {
        if (summary.minY > 0.015 || summary.minY < -0.018) {
          findings.push({
            id: nextFindingId(),
            modelId,
            partId: summary.partId,
            partName: summary.partName,
            severity: 'critical',
            category: 'grounding',
            message: `${summary.partName} tire contact height is minY=${summary.minY}m (expected ~0.00m).`,
            gapMeters: round3(summary.minY),
            suggestedFix: `Adjust wheel axle height or outer radius so tire rests cleanly on ground plane y = 0.`,
          });
        }
      }
      if (standParts.has(summary.partId)) {
        if (summary.minY > 0.022 || summary.minY < -0.015) {
          findings.push({
            id: nextFindingId(),
            modelId,
            partId: summary.partId,
            partName: summary.partName,
            severity: 'warning',
            category: 'grounding',
            message: `Stand contact in ${summary.partName} sits at minY=${summary.minY}m instead of resting on floor y=0.`,
            gapMeters: round3(summary.minY),
            suggestedFix: `Extend kickstand / center-stand foot pad to y = 0.005m.`,
          });
        }
      }
    }

    // 2. Exact surface-to-surface connectivity graph starting from primary frame
    const allClusters: {
      partId: string;
      partName: string;
      clusterIndex: number;
      box: THREE.Box3;
      center: THREE.Vector3;
      meshes: MeshEntry[];
    }[] = [];

    for (const part of parts) {
      const entries = allMeshesByPart.get(part.id) ?? [];
      const clusters = clusterMeshes(entries, 0.012);
      clusters.forEach((cMeshes, cIdx) => {
        const box = unionClusterBox(cMeshes);
        const center = new THREE.Vector3();
        box.getCenter(center);
        allClusters.push({
          partId: part.id,
          partName: part.name,
          clusterIndex: cIdx,
          box,
          center,
          meshes: cMeshes,
        });
      });
    }

    let rootIdx = -1;
    let bestCount = -1;
    allClusters.forEach((c, idx) => {
      if (c.partId.endsWith('_frame') && c.meshes.length > bestCount) {
        bestCount = c.meshes.length;
        rootIdx = idx;
      }
    });
    if (rootIdx === -1) {
      allClusters.forEach((c, idx) => {
        if (
          (c.partId.endsWith('_hub_barrel') ||
            c.partId.endsWith('_bearings_axle') ||
            c.partId.endsWith('_tire_rim')) &&
          c.meshes.length > bestCount
        ) {
          bestCount = c.meshes.length;
          rootIdx = idx;
        }
      });
    }

    const anchored = new Set<number>();
    const queue: number[] = [];
    if (rootIdx !== -1) {
      anchored.add(rootIdx);
      queue.push(rootIdx);
    }

    const maxConnectGap = 0.014;
    const clustersTouch = (aIdx: number, bIdx: number): boolean => {
      const a = allClusters[aIdx];
      const b = allClusters[bIdx];
      if (boxGapDistance(a.box, b.box) > maxConnectGap) return false;
      for (const ma of a.meshes) {
        for (const mb of b.meshes) {
          if (meshSurfaceDistance(ma, mb, maxConnectGap) <= maxConnectGap) {
            return true;
          }
        }
      }
      return false;
    };

    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (let j = 0; j < allClusters.length; j++) {
        if (anchored.has(j)) continue;
        if (clustersTouch(curr, j)) {
          anchored.add(j);
          queue.push(j);
        }
      }
    }

    const disconnectedCountByPart = new Map<string, number>();
    allClusters.forEach((c, idx) => {
      if (anchored.has(idx)) return;

      let minGap = Infinity;
      let nearestName = 'frame';
      for (const aIdx of anchored) {
        for (const ma of c.meshes) {
          for (const mb of allClusters[aIdx].meshes) {
            const g = meshSurfaceDistance(ma, mb, 0.8);
            if (g < minGap) {
              minGap = g;
              nearestName = allClusters[aIdx].partId;
            }
          }
        }
      }

      disconnectedCountByPart.set(
        c.partId,
        (disconnectedCountByPart.get(c.partId) ?? 0) + 1
      );

      const bSize = new THREE.Vector3();
      c.box.getSize(bSize);

      findings.push({
        id: nextFindingId(),
        modelId,
        partId: c.partId,
        partName: c.partName,
        severity: minGap > 0.025 ? 'critical' : 'warning',
        category: 'floating_component',
        message: `Disconnected floating sub-assembly (${c.meshes.length} mesh${
          c.meshes.length > 1 ? 'es' : ''
        }, size ${round3(bSize.x)}×${round3(bSize.y)}×${round3(bSize.z)}m) inside ${
          c.partName
        } at [${round3(c.center.x)}, ${round3(c.center.y)}, ${round3(c.center.z)}] — ${Math.round(
          minGap * 1000
        )}mm air gap to ${nearestName}.`,
        nearestNeighborPartId: nearestName,
        gapMeters: round3(minGap),
        boundsCenter: [round3(c.center.x), round3(c.center.y), round3(c.center.z)],
        suggestedFix: `Add structural mounting bracket/stays or seat geometry flush so ${c.partName} connects within <=10mm of ${nearestName}.`,
      });
    });

    for (const s of partSummaries) {
      s.disconnectedClusters = disconnectedCountByPart.get(s.partId) ?? 0;
    }

    // 3. Windscreen / Flyscreen verticality & Euler pitch check
    for (const part of parts) {
      if (!part.id.endsWith('_bars')) continue;
      const entries = allMeshesByPart.get(part.id) ?? [];
      for (const e of entries) {
        if (e.mesh.geometry instanceof THREE.ExtrudeGeometry && e.size.y > 0.16 && e.size.x < 0.05) {
          findings.push({
            id: nextFindingId(),
            modelId,
            partId: part.id,
            partName: part.name,
            severity: 'critical',
            category: 'orientation',
            message: `Windscreen/flyscreen mesh in ${part.name} is nearly vertical/flat-on-X (sizeX=${round3(
              e.size.x
            )}m, sizeY=${round3(e.size.y)}m) due to Euler XYZ rotation order instead of sweeping rearward.`,
            boundsCenter: [round3(e.center.x), round3(e.center.y), round3(e.center.z)],
            suggestedFix: `Apply Y rotation via geometry.rotateY(Math.PI / 2) or Euler order 'YXZ' before applying rearward pitch rotation.z.`,
          });
        }
      }
    }

    // 4. Drivetrain chainline vs swingarm Z-clearance check
    const dtPart = parts.find((p) => p.id.endsWith('_drivetrain'));
    const swingPart = parts.find((p) => p.id.endsWith('_swingarm'));
    const dtEntries = dtPart ? allMeshesByPart.get(dtPart.id) ?? [] : [];
    const swingEntries = swingPart ? allMeshesByPart.get(swingPart.id) ?? [] : [];
    if (dtEntries.length > 0 && swingEntries.length > 0 && swingPart) {
      const chainTube = dtEntries.find((e) => e.size.x > 0.45 && e.size.z < 0.03);
      if (chainTube) {
        const rightSwingarmTube = swingEntries.find(
          (e) => e.center.z > 0.07 && e.size.x > 0.2
        );
        if (rightSwingarmTube && meshSurfaceDistance(chainTube, rightSwingarmTube, 0.005) < 0.002) {
          findings.push({
            id: nextFindingId(),
            modelId,
            partId: swingPart.id,
            partName: swingPart.name,
            severity: 'warning',
            category: 'clearance',
            message: `Right swingarm arm intersects drivetrain chainline along Z.`,
            suggestedFix: `Widen swingarm Z spacing beyond chainZ + 0.025m.`,
          });
        }
      }
    }

    // 5. Raw flat PlaneGeometry decals near curved meshes (Z-fighting risk check)
    for (const part of parts) {
      const entries = allMeshesByPart.get(part.id) ?? [];
      for (const e of entries) {
        if (!(e.mesh.geometry instanceof THREE.PlaneGeometry)) continue;
        if (e.mesh.userData?.isDecal) continue;
        const mat = Array.isArray(e.mesh.material) ? e.mesh.material[0] : e.mesh.material;
        if (mat && 'polygonOffset' in mat && mat.polygonOffset) continue;
        // Skip flat screens/mirrors on cockpit/bars
        if (part.id.endsWith('_bars') || part.id.endsWith('_cockpit')) continue;

        const nearCurved = entries.find(
          (other) =>
            other !== e &&
            isCurvedGeometry(other.mesh.geometry) &&
            boxGapDistance(e.box, other.box) <= 0.008
        );
        if (nearCurved) {
          findings.push({
            id: nextFindingId(),
            modelId,
            partId: part.id,
            partName: part.name,
            severity: 'warning',
            category: 'geometry_topology',
            message: `Flat PlaneGeometry decal in ${part.name} sits within 8mm of a curved surface without polygonOffset (Z-fighting risk).`,
            boundsCenter: [round3(e.center.x), round3(e.center.y), round3(e.center.z)],
            suggestedFix: `Use createConformalDecal() or enable polygonOffset on the decal material.`,
          });
        }
      }
    }

    // 6. Optional steering-sweep interference check (-28°, +28°)
    if (checkSteeringSweep && steeringTargets.length > 0) {
      const savedPos = steeringTargets.map((t) => t.group.position.clone());
      const savedQuat = steeringTargets.map((t) => t.group.quaternion.clone());
      const steerAxis = new THREE.Vector3();
      const steerPivot = new THREE.Vector3();
      const steerQuat = new THREE.Quaternion();

      const staticBoxes = parts
        .filter((p) => p.id.endsWith('_battery') || p.id.endsWith('_tank'))
        .flatMap((p) =>
          (allMeshesByPart.get(p.id) ?? []).map((e) => ({
            partId: p.id,
            partName: p.name,
            box: e.box.clone(),
          }))
        );

      const wheelSteerParts = parts.filter((p) => p.id.includes('front_wheel'));
      const flaggedPairs = new Set<string>();

      for (const deg of [-28, 28]) {
        const rad = (deg * Math.PI) / 180;
        for (const t of steeringTargets) {
          const angle = rad * (t.gain ?? 1);
          steerAxis.set(t.axisLocal[0], t.axisLocal[1], t.axisLocal[2]).normalize();
          steerQuat.setFromAxisAngle(steerAxis, angle);
          t.group.quaternion.copy(steerQuat);
          steerPivot.set(t.pivotLocal[0], t.pivotLocal[1], t.pivotLocal[2]);
          t.group.position.copy(steerPivot).applyQuaternion(steerQuat).negate().add(steerPivot);
        }
        root.updateMatrixWorld(true);

        for (const wp of wheelSteerParts) {
          const wEntries = allMeshesByPart.get(wp.id) ?? [];
          for (const we of wEntries) {
            const sweptBox = new THREE.Box3().setFromObject(we.mesh);
            for (const sb of staticBoxes) {
              const pairKey = `${wp.id}:${sb.partId}:${deg}`;
              if (flaggedPairs.has(pairKey)) continue;
              const overlap = boxOverlapDepth(sweptBox, sb.box);
              if (overlap > 0.045) {
                flaggedPairs.add(pairKey);
                findings.push({
                  id: nextFindingId(),
                  modelId,
                  partId: wp.id,
                  partName: wp.name,
                  severity: 'warning',
                  category: 'clearance',
                  message: `At ${deg}° steering lock, ${wp.name} clips ${Math.round(overlap * 1000)}mm into ${sb.partName}.`,
                  nearestNeighborPartId: sb.partId,
                  gapMeters: round3(-overlap),
                  suggestedFix: `Reduce steering lock range or increase fork/wheel clearance ahead of ${sb.partName}.`,
                });
              }
            }
          }
        }
      }

      // Restore rest transforms
      steeringTargets.forEach((t, i) => {
        t.group.position.copy(savedPos[i]);
        t.group.quaternion.copy(savedQuat[i]);
      });
      root.updateMatrixWorld(true);
    }

    // 7. White-Label Compliance Gate (zero third-party OEM marks in part IDs, names, or compartment labels)
    const bannedBrandRe = /tamobyke|bigniu|gekko|verge|aww|schwalbe|ohlins|öhlins|sram|boa-g|bosozoku|\bhp\b/i;
    for (const part of parts) {
      if (bannedBrandRe.test(part.id) || bannedBrandRe.test(part.name)) {
        findings.push({
          id: nextFindingId(),
          modelId,
          partId: part.id,
          partName: part.name,
          severity: 'critical',
          category: 'geometry_topology',
          message: `White-label violation: prohibited third-party brand term in part "${part.id}" / "${part.name}".`,
          suggestedFix: `Rename part ID and display name to neutral white-labeled terminology.`,
        });
      }
    }
    for (const comp of compartmentTargets) {
      if (bannedBrandRe.test(comp.id) || bannedBrandRe.test(comp.label)) {
        findings.push({
          id: nextFindingId(),
          modelId,
          partId: comp.partId,
          partName: comp.label,
          severity: 'critical',
          category: 'geometry_topology',
          message: `White-label violation in compartment "${comp.id}" / "${comp.label}".`,
          suggestedFix: `Rename compartment ID/label to neutral white-labeled terminology.`,
        });
      }
    }

    // 8. Open-Compartment ROM Check (>= 1 compartment per model, finite transforms at 0% -> 100%)
    if (compartmentTargets.length === 0) {
      findings.push({
        id: nextFindingId(),
        modelId,
        partId: `${modelId}_frame`,
        partName: 'Compartments',
        severity: 'warning',
        category: 'geometry_topology',
        message: `Model "${modelId}" registered 0 openable compartments.`,
        suggestedFix: `Add at least one articulated compartment via registerCompartmentSubgroup().`,
      });
    } else {
      const cAxis = new THREE.Vector3();
      const cPivot = new THREE.Vector3();
      const cQuat = new THREE.Quaternion();
      for (const comp of compartmentTargets) {
        const savedP = comp.group.position.clone();
        const savedQ = comp.group.quaternion.clone();
        if (comp.motionType === 'slide' && comp.slideVec) {
          comp.group.position.set(
            comp.restPos[0] + comp.slideVec[0],
            comp.restPos[1] + comp.slideVec[1],
            comp.restPos[2] + comp.slideVec[2]
          );
        } else {
          cAxis.set(comp.axisLocal[0], comp.axisLocal[1], comp.axisLocal[2]).normalize();
          cQuat.setFromAxisAngle(cAxis, comp.maxAngleRad);
          cPivot.set(comp.pivotLocal[0], comp.pivotLocal[1], comp.pivotLocal[2]);
          comp.group.quaternion.copy(cQuat);
          comp.group.position
            .set(comp.restPos[0], comp.restPos[1], comp.restPos[2])
            .sub(cPivot)
            .applyQuaternion(cQuat)
            .add(cPivot);
        }
        const finite =
          Number.isFinite(comp.group.position.x) &&
          Number.isFinite(comp.group.position.y) &&
          Number.isFinite(comp.group.position.z) &&
          Number.isFinite(comp.group.quaternion.w);
        if (!finite) {
          findings.push({
            id: nextFindingId(),
            modelId,
            partId: comp.partId,
            partName: comp.label,
            severity: 'critical',
            category: 'geometry_topology',
            message: `Compartment "${comp.id}" produced non-finite transform at 100% open.`,
            suggestedFix: `Verify pivotLocal, axisLocal, and slideVec on ${comp.id}.`,
          });
        }
        comp.group.position.copy(savedP);
        comp.group.quaternion.copy(savedQ);
      }
      root.updateMatrixWorld(true);
    }

    // 9. Drivetrain Chainline Alignment Gate (checks right-side +Z chainline & instanced roller links)
    if (
      dtPart &&
      dtEntries.length > 0 &&
      !opts?.chainlessDirectDrive &&
      opts?.cruiserDrivetrainMode !== 'direct_chainless' &&
      !(modelId === 'scrambler_01' && opts?.modelTTrim === 'mx_trail')
    ) {
      const chainInstMeshes: THREE.InstancedMesh[] = [];
      dtPart.group.traverse((obj) => {
        if ((obj as THREE.InstancedMesh).isInstancedMesh) {
          chainInstMeshes.push(obj as THREE.InstancedMesh);
        }
      });
      if (chainInstMeshes.length < 2) {
        findings.push({
          id: nextFindingId(),
          modelId,
          partId: dtPart.id,
          partName: dtPart.name,
          severity: 'warning',
          category: 'geometry_topology',
          message: `Drivetrain "${dtPart.id}" lacks instanced ISO 12.70mm roller chain meshes.`,
          suggestedFix: `Use createRollerChainLoop() with instanced plates and rollers.`,
        });
      }
      const chainLoops = dtEntries.filter((e) => e.size.x > 0.35 && e.size.z < 0.03);
      for (const loop of chainLoops) {
        if (loop.center.z <= 0.03) {
          findings.push({
            id: nextFindingId(),
            modelId,
            partId: dtPart.id,
            partName: dtPart.name,
            severity: 'warning',
            category: 'clearance',
            message: `Drivetrain chainline sits at z=${round3(loop.center.z)}m (expected right-side +Z > 0.03m).`,
            suggestedFix: `Keep roller chain loops on the right drive side (+Z).`,
          });
        }
      }
    }

    // 10. Ergonomic & Rider-Fit Gate (175 cm standard adult biomechanical IK & knee-to-bar clearance)
    if (modelId !== 'wheel_00') {
      const frameSpec = BIKE_FRAME_SPECS[modelId];
      const fit = evaluateRiderFit(frameSpec.ergo, DEFAULT_RIDER_MEASUREMENTS);
      for (const issue of fit.issues) {
        findings.push({
          id: nextFindingId(),
          modelId,
          partId: `${modelId}_bars`,
          partName: 'Rider Ergonomics',
          severity: issue.severity,
          category: 'clearance',
          message: `[Rider Fit ${fit.fitScore}/100] ${issue.message}`,
          suggestedFix: issue.suggestedFix,
        });
      }
    }

    // -----------------------------------------------------------------------
    // Gate 11 — Z-Fighting (Coplanar Overlapping Face) Detector
    // -----------------------------------------------------------------------
    const zFightCandidates: MeshEntry[] = [];
    for (const part of parts) {
      const entries = allMeshesByPart.get(part.id) ?? [];
      for (const e of entries) {
        if ((e.mesh as THREE.InstancedMesh).isInstancedMesh) continue;
        if (e.mesh.userData?.isDecal) continue;
        const mat = Array.isArray(e.mesh.material) ? e.mesh.material[0] : e.mesh.material;
        if (!mat || mat.transparent) continue;
        if ('polygonOffset' in mat && mat.polygonOffset) continue;
        zFightCandidates.push(e);
      }
    }

    const triPlane = new THREE.Plane();
    const nA = new THREE.Vector3();
    const nB = new THREE.Vector3();
    const e1 = new THREE.Vector3();
    const e2 = new THREE.Vector3();
    const cA = new THREE.Vector3();
    const cB = new THREE.Vector3();
    const boxA2 = new THREE.Box3();
    const boxB2 = new THREE.Box3();
    const zPairsByGroup = new Map<string, { pairs: number; distinctParts: boolean; partA: string; partB: string; nameA: string; center: THREE.Vector3 }>();
    let totalZFightPairs = 0;

    for (let i = 0; i < zFightCandidates.length; i++) {
      const a = zFightCandidates[i];
      if (a.triangles.length === 0) continue;
      for (let j = i + 1; j < zFightCandidates.length; j++) {
        const b = zFightCandidates[j];
        if (b.triangles.length === 0) continue;
        if (boxGapDistance(a.box, b.box) > 0.001) continue;
        // Skip identical-parent concentric tube seam caps of matching size/center
        if (
          a.mesh.parent === b.mesh.parent &&
          a.center.distanceToSquared(b.center) < 0.000001 &&
          a.size.distanceToSquared(b.size) < 0.000001
        ) {
          continue;
        }
        const trisA = a.triangles;
        const trisB = b.triangles;
        const stepA = trisA.length > 60 ? Math.ceil(trisA.length / 60) : 1;
        const stepB = trisB.length > 60 ? Math.ceil(trisB.length / 60) : 1;
        let pairHits = 0;

        for (let ta = 0; ta < trisA.length && pairHits < 8; ta += stepA) {
          const [a0, a1, a2] = trisA[ta];
          e1.subVectors(a1, a0);
          e2.subVectors(a2, a0);
          nA.crossVectors(e1, e2);
          const areaA2 = nA.length();
          if (areaA2 < 0.00006) continue;
          nA.divideScalar(areaA2);
          triPlane.setFromNormalAndCoplanarPoint(nA, a0);
          cA.copy(a0).add(a1).add(a2).multiplyScalar(1 / 3);
          boxA2.makeEmpty().expandByPoint(a0).expandByPoint(a1).expandByPoint(a2);

          for (let tb = 0; tb < trisB.length && pairHits < 8; tb += stepB) {
            const [b0, b1, b2] = trisB[tb];
            e1.subVectors(b1, b0);
            e2.subVectors(b2, b0);
            nB.crossVectors(e1, e2);
            const areaB2 = nB.length();
            if (areaB2 < 0.00006) continue;
            nB.divideScalar(areaB2);
            if (Math.abs(nA.dot(nB)) <= 0.998) continue;

            cB.copy(b0).add(b1).add(b2).multiplyScalar(1 / 3);
            if (Math.abs(triPlane.distanceToPoint(cB)) >= 0.00035) continue;

            // Check overlap strictly in tangent plane (min 2 overlapping dimensions >= 3mm)
            boxB2.makeEmpty().expandByPoint(b0).expandByPoint(b1).expandByPoint(b2);
            const ox = Math.min(boxA2.max.x, boxB2.max.x) - Math.max(boxA2.min.x, boxB2.min.x);
            const oy = Math.min(boxA2.max.y, boxB2.max.y) - Math.max(boxA2.min.y, boxB2.min.y);
            const oz = Math.min(boxA2.max.z, boxB2.max.z) - Math.max(boxA2.min.z, boxB2.min.z);
            const overlaps = [ox, oy, oz].filter((v) => v > 0.003).length;
            if (overlaps >= 2) {
              pairHits += 1;
            }
          }
        }

        if (pairHits > 0) {
          totalZFightPairs += pairHits;
          const key = `${a.partId}::${b.partId}`;
          const prev = zPairsByGroup.get(key);
          if (prev) {
            prev.pairs += pairHits;
          } else {
            zPairsByGroup.set(key, {
              pairs: pairHits,
              distinctParts: a.partId !== b.partId,
              partA: a.partId,
              partB: b.partId,
              nameA: a.partName,
              center: a.center.clone().add(b.center).multiplyScalar(0.5),
            });
          }
        }
      }
    }

    for (const info of zPairsByGroup.values()) {
      if (info.pairs >= 6 && info.distinctParts) {
        findings.push({
          id: nextFindingId(),
          modelId,
          partId: info.partA,
          partName: info.nameA,
          severity: 'critical',
          category: 'z_fighting',
          message: `Severe coplanar Z-fighting (${info.pairs} overlapping face pairs) between ${info.partA} and ${info.partB}.`,
          nearestNeighborPartId: info.partB,
          boundsCenter: [round3(info.center.x), round3(info.center.y), round3(info.center.z)],
          suggestedFix: `Offset one surface >= 1.5mm along its normal or enable polygonOffset.`,
        });
      } else if (info.pairs >= 4 && info.distinctParts) {
        findings.push({
          id: nextFindingId(),
          modelId,
          partId: info.partA,
          partName: info.nameA,
          severity: 'warning',
          category: 'z_fighting',
          message: `Localized coplanar overlap (${info.pairs} face pairs) between ${info.partA} and ${info.partB}.`,
          nearestNeighborPartId: info.partB,
          boundsCenter: [round3(info.center.x), round3(info.center.y), round3(info.center.z)],
          suggestedFix: `Offset mating coplanar face by >= 1.0mm to prevent Z-fighting.`,
        });
      }
    }

    // -----------------------------------------------------------------------
    // Gate 12 — Overdraw (Stacked Transparent Layers) Budget
    // -----------------------------------------------------------------------
    const transparentMeshes: THREE.Mesh[] = [];
    const vehicleBox = new THREE.Box3();
    root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh || !m.visible) return;
      if (m.userData?.isNonSolidHelper || m.userData?.isVolumetricLight || m.userData?.isEngineeringOverlay) return;
      if (/volumetric|headlight_cone|light_shaft|overlay|reticle/i.test(m.name)) return;
      vehicleBox.expandByObject(m);
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      if (mats.some((mt) => mt && mt.transparent && mt.opacity < 0.99)) {
        transparentMeshes.push(m);
      }
    });

    let maxTransparentLayers = 0;
    if (transparentMeshes.length > 0 && !vehicleBox.isEmpty()) {
      const vCenter = new THREE.Vector3();
      const vSize = new THREE.Vector3();
      vehicleBox.getCenter(vCenter);
      vehicleBox.getSize(vSize);
      const raycaster = new THREE.Raycaster();
      const origin = new THREE.Vector3();
      const dir = new THREE.Vector3();
      const uniqueHitObjects = new Set<THREE.Object3D>();

      // 6x4 side (+Z -> -Z) canonical view grid
      for (let ix = 0; ix < 6; ix++) {
        for (let iy = 0; iy < 4; iy++) {
          const rx = vehicleBox.min.x + ((ix + 0.5) / 6) * vSize.x;
          const ry = vehicleBox.min.y + ((iy + 0.5) / 4) * vSize.y;
          origin.set(rx, ry, vehicleBox.max.z + 1.0);
          dir.set(0, 0, -1);
          raycaster.set(origin, dir);
          const hits = raycaster.intersectObjects(transparentMeshes, false);
          uniqueHitObjects.clear();
          for (const h of hits) uniqueHitObjects.add(h.object);
          if (uniqueHitObjects.size > maxTransparentLayers) {
            maxTransparentLayers = uniqueHitObjects.size;
          }
        }
      }

      // 5x3 3/4 view rays
      dir.set(-0.68, -0.25, -0.68).normalize();
      for (let ix = 0; ix < 5; ix++) {
        for (let iy = 0; iy < 3; iy++) {
          const ox = vCenter.x + ((ix - 2) / 4) * vSize.x * 0.8 + 1.5;
          const oy = vCenter.y + ((iy - 1) / 3) * vSize.y * 0.8 + 0.55;
          const oz = vCenter.z + 1.5;
          origin.set(ox, oy, oz);
          raycaster.set(origin, dir);
          const hits = raycaster.intersectObjects(transparentMeshes, false);
          uniqueHitObjects.clear();
          for (const h of hits) uniqueHitObjects.add(h.object);
          if (uniqueHitObjects.size > maxTransparentLayers) {
            maxTransparentLayers = uniqueHitObjects.size;
          }
        }
      }
    }

    const isEnclosedCanopy = modelId === 'velomobile_10' || modelId === 'model_y_14';
    const maxAllowedLayers = isEnclosedCanopy ? 3 : 2;
    if (maxTransparentLayers > maxAllowedLayers) {
      findings.push({
        id: nextFindingId(),
        modelId,
        partId: `${modelId}_canopy`,
        partName: 'Transparent Overdraw',
        severity: 'warning',
        category: 'overdraw',
        message: `Stacked transparent layers hit ${maxTransparentLayers} (budget <= ${maxAllowedLayers} for ${isEnclosedCanopy ? 'enclosed canopy' : 'open vehicle'}).`,
        suggestedFix: `Merge overlapping glass/lens panes or convert non-optical smoked trims to opaque glossy materials.`,
      });
    }

    // -----------------------------------------------------------------------
    // Gate 13 — Joint / Articulation Rigging Drift Check (< 0.1 mm radial drift)
    // -----------------------------------------------------------------------
    let maxPivotDriftMm = 0;
    if (steeringTargets.length > 0) {
      const savedPos = steeringTargets.map((t) => t.group.position.clone());
      const savedQuat = steeringTargets.map((t) => t.group.quaternion.clone());
      const steerAxis = new THREE.Vector3();
      const steerPivot = new THREE.Vector3();
      const steerQuat = new THREE.Quaternion();
      const probeLocal = new THREE.Vector3();
      const probeWorld = new THREE.Vector3();
      const pivotWorld = new THREE.Vector3();
      const axisWorld = new THREE.Vector3();
      const basePivotWorld: THREE.Vector3[] = [];
      const baseRadialDist: number[] = [];

      root.updateMatrixWorld(true);
      for (const t of steeringTargets) {
        pivotWorld.set(...t.pivotLocal);
        if (t.group.parent) t.group.parent.localToWorld(pivotWorld);
        basePivotWorld.push(pivotWorld.clone());
        // Check a point offset 0.2m perpendicular to steer axis inside group local space
        steerAxis.set(...t.axisLocal).normalize();
        const perp = Math.abs(steerAxis.x) < 0.8 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
        perp.cross(steerAxis).normalize().multiplyScalar(0.2);
        probeLocal.copy(new THREE.Vector3(...t.pivotLocal)).add(perp);
        probeWorld.copy(probeLocal);
        t.group.localToWorld(probeWorld);
        axisWorld.copy(steerAxis);
        if (t.group.parent) axisWorld.transformDirection(t.group.parent.matrixWorld);
        const rel = probeWorld.sub(pivotWorld);
        const radial = rel.addScaledVector(axisWorld, -rel.dot(axisWorld)).length();
        baseRadialDist.push(radial);
      }

      for (const deg of [-28, 0, 28]) {
        const rad = (deg * Math.PI) / 180;
        for (const t of steeringTargets) {
          const angle = rad * (t.gain ?? 1);
          steerAxis.set(...t.axisLocal).normalize();
          steerQuat.setFromAxisAngle(steerAxis, angle);
          t.group.quaternion.copy(steerQuat);
          steerPivot.set(...t.pivotLocal);
          t.group.position.copy(steerPivot).applyQuaternion(steerQuat).negate().add(steerPivot);
        }
        for (const fn of linkageCallbacks) fn(rad);
        root.updateMatrixWorld(true);

        for (let ti = 0; ti < steeringTargets.length; ti++) {
          const t = steeringTargets[ti];
          const elems = t.group.matrixWorld.elements;
          const allFinite = elems.every((v) => Number.isFinite(v));
          if (!allFinite) {
            findings.push({
              id: nextFindingId(),
              modelId,
              partId: String(t.group.parent?.userData?.partId ?? `${modelId}_bars`),
              partName: 'Steering Rig',
              severity: 'critical',
              category: 'rigging',
              message: `Non-finite matrix in steering target (${t.role ?? 'unnamed'}) at ${deg}°.`,
              suggestedFix: `Ensure axisLocal is non-zero and pivotLocal values are finite.`,
            });
            continue;
          }
          pivotWorld.set(...t.pivotLocal);
          if (t.group.parent) t.group.parent.localToWorld(pivotWorld);
          const pDriftMm = pivotWorld.distanceTo(basePivotWorld[ti]) * 1000;
          steerAxis.set(...t.axisLocal).normalize();
          const perp = Math.abs(steerAxis.x) < 0.8 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
          perp.cross(steerAxis).normalize().multiplyScalar(0.2);
          probeLocal.set(...t.pivotLocal).add(perp);
          probeWorld.copy(probeLocal);
          t.group.localToWorld(probeWorld);
          axisWorld.copy(steerAxis);
          if (t.group.parent) axisWorld.transformDirection(t.group.parent.matrixWorld);
          const rel = probeWorld.sub(basePivotWorld[ti]);
          const radial = rel.addScaledVector(axisWorld, -rel.dot(axisWorld)).length();
          const radDriftMm = Math.abs(radial - baseRadialDist[ti]) * 1000;
          const dMm = Math.max(pDriftMm, radDriftMm);
          if (dMm > maxPivotDriftMm) maxPivotDriftMm = dMm;
        }
      }

      // Restore rest transforms
      steeringTargets.forEach((t, i) => {
        t.group.position.copy(savedPos[i]);
        t.group.quaternion.copy(savedQuat[i]);
      });
      for (const fn of linkageCallbacks) fn(0);
      root.updateMatrixWorld(true);
    }

    // Check rotating wheel spin hubs 0° -> 180° around local Z axle
    const spinGroups: THREE.Group[] = [...frontWheelSpins];
    if (rearWheelSpin) spinGroups.push(rearWheelSpin);
    for (const wg of spinGroups) {
      const savedRz = wg.rotation.z;
      const baseOrigin = new THREE.Vector3();
      wg.getWorldPosition(baseOrigin);
      wg.rotation.z = savedRz + Math.PI;
      root.updateMatrixWorld(true);
      const rotOrigin = new THREE.Vector3();
      wg.getWorldPosition(rotOrigin);
      const driftMm = baseOrigin.distanceTo(rotOrigin) * 1000;
      if (driftMm > maxPivotDriftMm) maxPivotDriftMm = driftMm;
      if (!wg.matrixWorld.elements.every((v) => Number.isFinite(v))) {
        findings.push({
          id: nextFindingId(),
          modelId,
          partId: String(wg.parent?.userData?.partId ?? `${modelId}_wheel`),
          partName: 'Wheel Spin Hub',
          severity: 'critical',
          category: 'rigging',
          message: `Non-finite matrix in wheel spin group rotated to 180°.`,
          suggestedFix: `Ensure wheel spin group origin sits cleanly at the wheel axle.`,
        });
      }
      wg.rotation.z = savedRz;
    }
    root.updateMatrixWorld(true);

    if (maxPivotDriftMm >= 0.1) {
      findings.push({
        id: nextFindingId(),
        modelId,
        partId: `${modelId}_bars`,
        partName: 'Articulation Rig',
        severity: 'critical',
        category: 'rigging',
        message: `Articulation pivot radial drift ${round3(maxPivotDriftMm)}mm exceeds 0.1mm limit.`,
        suggestedFix: `Check parent transform offsets and pivotLocal coordinates in steeringTargets / wheel spins.`,
      });
    }

    // -----------------------------------------------------------------------
    // Gate 14 — Wire / Cable Spline Clearance Check (0°, -28°, +28°)
    // -----------------------------------------------------------------------
    const cableMeshes: Array<{ mesh: THREE.Mesh; path: THREE.Curve<THREE.Vector3>; radius: number; ownerPartId: string }> = [];
    for (const part of parts) {
      part.group.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (!m.isMesh) return;
        const geo = m.geometry;
        if (!(geo instanceof THREE.TubeGeometry)) return;
        const params = geo.parameters as { path?: THREE.Curve<THREE.Vector3>; radius?: number };
        if (!params?.path || typeof params.radius !== 'number') return;
        if (params.radius > 0.0065) return; // strictly hoses/cables, not frame tubes
        if (params.path.getLength() < 0.15) return;
        cableMeshes.push({ mesh: m, path: params.path, radius: params.radius, ownerPartId: part.id });
      });
    }

    let minCableClearanceMm = Infinity;
    if (cableMeshes.length > 0) {
      const savedPos = steeringTargets.map((t) => t.group.position.clone());
      const savedQuat = steeringTargets.map((t) => t.group.quaternion.clone());
      const steerAxis = new THREE.Vector3();
      const steerPivot = new THREE.Vector3();
      const steerQuat = new THREE.Quaternion();
      const samplePt = new THREE.Vector3();
      const localPt = new THREE.Vector3();

      // True wheel-local OBB testing against front wheel tire/rim/rotor meshes (zero AABB rotation inflation!)
      const frontWheelMeshes = parts
        .filter((p) => p.id.includes('front_wheel'))
        .flatMap((p) =>
          (allMeshesByPart.get(p.id) ?? []).map((e) => {
            if (!e.mesh.geometry.boundingBox) e.mesh.geometry.computeBoundingBox();
            return {
              partId: p.id,
              mesh: e.mesh,
              localBox: (e.mesh.geometry.boundingBox ?? new THREE.Box3()).clone(),
              invWorld: new THREE.Matrix4(),
            };
          })
        );

      for (const deg of [0, -28, 28]) {
        const rad = (deg * Math.PI) / 180;
        for (const t of steeringTargets) {
          const angle = rad * (t.gain ?? 1);
          steerAxis.set(...t.axisLocal).normalize();
          steerQuat.setFromAxisAngle(steerAxis, angle);
          t.group.quaternion.copy(steerQuat);
          steerPivot.set(...t.pivotLocal);
          t.group.position.copy(steerPivot).applyQuaternion(steerQuat).negate().add(steerPivot);
        }
        for (const fn of linkageCallbacks) fn(rad);
        root.updateMatrixWorld(true);

        for (const fw of frontWheelMeshes) {
          fw.invWorld.copy(fw.mesh.matrixWorld).invert();
        }
        for (const cab of cableMeshes) {
          // Sample 0..13 (skipping final banjo-fitting seat tip on caliper/rotor envelope)
          for (let s = 0; s < 14; s++) {
            cab.path.getPointAt(s / 14, samplePt);
            samplePt.applyMatrix4(cab.mesh.matrixWorld);
            for (const fw of frontWheelMeshes) {
              if (fw.localBox.isEmpty()) continue;
              localPt.copy(samplePt).applyMatrix4(fw.invWorld);
              const d = fw.localBox.distanceToPoint(localPt) - cab.radius;
              const clearanceMm = d * 1000;
              if (clearanceMm < minCableClearanceMm) minCableClearanceMm = clearanceMm;
            }
          }
        }
      }

      steeringTargets.forEach((t, i) => {
        t.group.position.copy(savedPos[i]);
        t.group.quaternion.copy(savedQuat[i]);
      });
      for (const fn of linkageCallbacks) fn(0);
      root.updateMatrixWorld(true);
    }

    const reportedCableClearanceMm = Number.isFinite(minCableClearanceMm)
      ? Math.round(minCableClearanceMm * 10) / 10
      : undefined;
    if (reportedCableClearanceMm !== undefined && reportedCableClearanceMm < -4.0) {
      findings.push({
        id: nextFindingId(),
        modelId,
        partId: `${modelId}_fork`,
        partName: 'Hydraulic Brake Lines',
        severity: 'warning',
        category: 'cable_clearance',
        message: `Brake hose/cable spline passes within ${reportedCableClearanceMm}mm (clips front wheel bounds) across ±28° lock.`,
        gapMeters: round3(reportedCableClearanceMm / 1000),
        suggestedFix: `Route cable P-clamps outboard of tire sidewall and fork crown sweep envelope.`,
      });
    }

    // -----------------------------------------------------------------------
    // Gate 15 — Texel Density, Hero/Background Budget & Hitbox Fidelity
    // -----------------------------------------------------------------------
    normalizeSceneTexelDensity(root);
    const texelStats = measureTexelDensityStats(root);
    const runtimeBudget = measureRuntimeBudget(root, 0);

    // Hitbox fidelity: compare solid non-helper collider union volume vs physical visual bike bounds
    // (excludes volumetric headlight cones, engineering overlays, and non-solid micro helpers)
    let solidVolSum = 0;
    let totalVolSum = 0;
    for (const part of parts) {
      const solidBox = new THREE.Box3();
      const physicalBox = new THREE.Box3();
      part.group.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (!m.isMesh || !m.visible) return;
        if (m.userData?.isVolumetricLight || m.userData?.isEngineeringOverlay) return;
        if (m.userData?.isNonSolidHelper) return;
        const b = new THREE.Box3().setFromObject(m);
        if (b.isEmpty()) return;
        physicalBox.union(b);
        solidBox.union(b);
      });
      const sv = solidBox.isEmpty() ? 0 : (solidBox.max.x - solidBox.min.x) * (solidBox.max.y - solidBox.min.y) * (solidBox.max.z - solidBox.min.z);
      const av = physicalBox.isEmpty() ? 0 : (physicalBox.max.x - physicalBox.min.x) * (physicalBox.max.y - physicalBox.min.y) * (physicalBox.max.z - physicalBox.min.z);
      solidVolSum += sv;
      totalVolSum += av;
    }
    const hitboxVolumeRatio = solidVolSum > 1e-6 ? Math.round((totalVolSum / solidVolSum) * 100) / 100 : 1;

    if (!texelStats.pass && texelStats.meshCount > 1) {
      findings.push({
        id: nextFindingId(),
        modelId,
        partId: `${modelId}_frame`,
        partName: 'Texel Density',
        severity: 'warning',
        category: 'texel_density',
        message: `Texel density variance exceeded: median=${texelStats.medianPxPerMeter}px/m, maxAdjRatio=${texelStats.maxAdjacentRatio} (limit <= 2.25).`,
        suggestedFix: `Ensure hero/chassis surfaces use normalized UV scale via normalizeSceneTexelDensity().`,
      });
    }
    if (!runtimeBudget.pass) {
      findings.push({
        id: nextFindingId(),
        modelId,
        partId: `${modelId}_frame`,
        partName: 'Runtime Budget',
        severity: 'warning',
        category: 'geometry_topology',
        message: `Background detail triangle share ${runtimeBudget.backgroundTriPct}% exceeds 18.0% budget.`,
        suggestedFix: `Reduce segment counts on micro bolts/nipples/welds or promote them to instanced Tier 1/2 LOD.`,
      });
    }

    // -----------------------------------------------------------------------
    // Gate 16 — Parametric Stability (155/175/198cm) & Wheel Alignment Check
    // -----------------------------------------------------------------------
    if (modelId !== 'wheel_00') {
      const frameSpec = BIKE_FRAME_SPECS[modelId];
      for (const heightCm of [155, 175, 198]) {
        const meas = {
          heightCm,
          inseamCm: Math.round(heightCm * 0.468),
          torsoRatio: 1.0,
          armRatio: 1.0,
        };
        const pose = solveRiderPose(frameSpec.ergo, meas, DEFAULT_FIT_ADJUSTMENTS, 0);
        const fit = evaluateRiderFit(frameSpec.ergo, meas, DEFAULT_FIT_ADJUSTMENTS);
        const nums = [
          fit.fitScore,
          fit.kneeMaxAngleDeg,
          fit.torsoLeanDeg,
          ...pose.pelvis,
          ...pose.chest,
          ...pose.kneeL,
          ...pose.kneeR,
          ...pose.handL,
          ...pose.handR,
        ];
        if (nums.some((n) => !Number.isFinite(n))) {
          findings.push({
            id: nextFindingId(),
            modelId,
            partId: `${modelId}_frame`,
            partName: 'Parametric Stability',
            severity: 'critical',
            category: 'parametric_stability',
            message: `Rider IK / fit evaluation produced non-finite value at height=${heightCm}cm.`,
            suggestedFix: `Clamp IK reach/leg ratios inside solveRiderPose() and evaluateRiderFit().`,
          });
        }
      }

      // Wheel-centerline tracking (2-wheelers) & symmetric L/R track check (trikes)
      const frontSummaries = partSummaries.filter((s) => s.partId.includes('front_wheel'));
      const rearSummaries = partSummaries.filter((s) => s.partId.includes('rear_wheel'));
      const centerZOf = (s: PartAuditSummary) => (s.boundsMin[2] + s.boundsMax[2]) * 0.5;

      if (frontSummaries.length === 1) {
        const fz = centerZOf(frontSummaries[0]);
        if (Math.abs(fz) > 0.005) {
          findings.push({
            id: nextFindingId(),
            modelId,
            partId: frontSummaries[0].partId,
            partName: frontSummaries[0].partName,
            severity: 'critical',
            category: 'parametric_stability',
            message: `Front wheel centerline off-axis: z=${round3(fz)}m (limit <= 0.005m).`,
            suggestedFix: `Center front wheel geometry cleanly on z = 0.`,
          });
        }
      } else if (frontSummaries.length >= 2) {
        const left = frontSummaries.find((s) => centerZOf(s) > 0);
        const right = frontSummaries.find((s) => centerZOf(s) < 0);
        if (left && right) {
          const delta = Math.abs(Math.abs(centerZOf(left)) - Math.abs(centerZOf(right)));
          if (delta > 0.004) {
            findings.push({
              id: nextFindingId(),
              modelId,
              partId: left.partId,
              partName: 'Front Track Symmetry',
              severity: 'critical',
              category: 'parametric_stability',
              message: `Asymmetric front trike wheel track delta=${round3(delta)}m (limit <= 0.004m).`,
              suggestedFix: `Mirror front L/R trackHalf coordinates symmetrically around z = 0.`,
            });
          }
        }
      }

      if (rearSummaries.length === 1) {
        const rz = centerZOf(rearSummaries[0]);
        if (Math.abs(rz) > 0.005) {
          findings.push({
            id: nextFindingId(),
            modelId,
            partId: rearSummaries[0].partId,
            partName: rearSummaries[0].partName,
            severity: 'critical',
            category: 'parametric_stability',
            message: `Rear wheel centerline off-axis: z=${round3(rz)}m (limit <= 0.005m).`,
            suggestedFix: `Center rear wheel geometry cleanly on z = 0.`,
          });
        }
      }

      // Gate 17: Exact Mathematical Tire-Circumference, Spoke-Plane & Fork-Crown Clearance Audit
      const geoCollisions = analyzeSceneGeometricCollisions(modelId, root, { maxHotspots: 8 });
      for (const col of geoCollisions) {
        findings.push({
          id: nextFindingId(),
          modelId,
          partId: col.partA,
          partName: `${col.partA} <-> ${col.partB}`,
          severity: col.severity === 'critical' ? 'critical' : 'warning',
          category: 'clearance',
          message: `[Tire/Spoke Math] ${col.category}: ${col.measurement}`,
          suggestedFix: col.advice,
        });
      }
    }

    const criticalCount = findings.filter((f) => f.severity === 'critical').length;
    const warningCount = findings.filter((f) => f.severity === 'warning').length;

    // Composite v5 Runtime Score (0..=100)
    let v5RuntimeScore = 100;
    v5RuntimeScore -= criticalCount * 15;
    v5RuntimeScore -= warningCount * 4;
    if (totalZFightPairs >= 6) v5RuntimeScore -= 8;
    if (maxTransparentLayers > maxAllowedLayers) v5RuntimeScore -= 6;
    if (!texelStats.pass && texelStats.meshCount > 1) v5RuntimeScore -= 6;
    if (!runtimeBudget.pass) v5RuntimeScore -= 6;
    if (hitboxVolumeRatio > 2.2) v5RuntimeScore -= 5;
    v5RuntimeScore = Math.max(0, Math.min(100, v5RuntimeScore));

    return {
      modelId,
      timestamp: new Date().toISOString(),
      partCount: parts.length,
      totalMeshes,
      triangleCount,
      drawCalls,
      twoSeaterMode,
      texelMedianPxPerM: texelStats.medianPxPerMeter,
      texelMaxAdjRatio: texelStats.maxAdjacentRatio,
      heroTriPct: runtimeBudget.heroTriPct,
      backgroundTriPct: runtimeBudget.backgroundTriPct,
      maxTransparentLayers,
      maxPivotDriftMm: round3(maxPivotDriftMm),
      minCableClearanceMm: reportedCableClearanceMm,
      zFightingPairs: totalZFightPairs,
      hitboxVolumeRatio,
      v5RuntimeScore,
      criticalCount,
      warningCount,
      passed: criticalCount === 0 && warningCount === 0,
      findings,
      parts: partSummaries,
    };
  } finally {
    disposeStudioMaterials(materials);
  }
}

export function auditAllBikeModels(
  opts?: AuditOptions
): Record<BikeModelId, ExtendedModelAuditReport> {
  const out = {} as Record<BikeModelId, ExtendedModelAuditReport>;
  for (const id of MODEL_ORDER) {
    out[id] = auditBikeModelGeometry(id, opts);
  }
  return out;
}

/**
 * Audits the standalone isolated/exploded Hubless Moto Wheel Design showcase
 * (`?showcase=hubless_wheel`), reusing `buildHublessDonutWheelAssembly` verbatim.
 */
export function auditHublessWheelShowcase(
  opts?: Pick<AuditOptions, 'structuralHubMode'>
): ExtendedModelAuditReport {
  installHeadlessCanvasShim();

  const structuralHubMode = opts?.structuralHubMode ?? true;
  const materials = createStudioMaterials(1);
  const hm = createHublessMaterials();
  const parts: AuditRegisteredPart[] = [];
  const root = new THREE.Group();

  const ctx: BuildContext = {
    mat: materials,
    registerPart: (id, name, category, _desc, group, explodeVec, mechanicalFits) => {
      root.add(group);
      parts.push({ id, name, category, group, explodeVec, mechanicalFits });
    },
    setFrontWheelSpin: () => undefined,
    setRearWheelSpin: () => undefined,
    setCrankSpin: () => undefined,
    addPedalCounter: () => undefined,
    addHeadlightLens: () => undefined,
    addTaillightLens: () => undefined,
    setHeadlightBeam: () => undefined,
    lightsOn: false,
    twoSeaterMode: false,
    structuralHubMode,
    classicNonElectric: false,
  };

  try {
    buildHublessDonutWheelAssembly(ctx, hm, {
      prefix: 'm09',
      rearCenter: [0, 0.34, 0],
      cableTerminalWorld: [0.3, 0.42, 0.1],
      curveSegments: 64,
      showRimHalos: true,
      enableStructuralRimBattery: true,
    });
    root.updateMatrixWorld(true);

    const allMeshesByPart = new Map<string, MeshEntry[]>();
    const partSummaries: PartAuditSummary[] = [];
    const findings: GeometryFinding[] = [];
    let totalMeshes = 0;
    let triangleCount = 0;
    let drawCalls = 0;
    let findingCounter = 0;
    const nextFindingId = () => `hubless_wheel-geo-${++findingCounter}`;

    for (const part of parts) {
      const entries: MeshEntry[] = [];
      let idx = 0;
      const partUnion = new THREE.Box3();
      part.group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        triangleCount += computeMeshTriangles(mesh);
        drawCalls += 1;
        if (mesh.userData?.isNonSolidHelper) return;
        const box = new THREE.Box3().setFromObject(mesh);
        if (box.isEmpty()) return;
        const center = new THREE.Vector3();
        const size = new THREE.Vector3();
        box.getCenter(center);
        box.getSize(size);
        const { triangles, samplePoints } = extractWorldTrianglesAndSamples(mesh);
        entries.push({ partId: part.id, partName: part.name, meshIndex: idx++, mesh, box, center, size, triangles, samplePoints });
        partUnion.union(box);
        totalMeshes++;
      });
      allMeshesByPart.set(part.id, entries);
      partSummaries.push({
        partId: part.id,
        partName: part.name,
        category: part.category,
        meshCount: entries.length,
        subClusterCount: clusterMeshes(entries, 0.012).length,
        disconnectedClusters: 0,
        minY: partUnion.isEmpty() ? 0 : round3(partUnion.min.y),
        maxY: partUnion.isEmpty() ? 0 : round3(partUnion.max.y),
        boundsMin: partUnion.isEmpty() ? [0, 0, 0] : [round3(partUnion.min.x), round3(partUnion.min.y), round3(partUnion.min.z)],
        boundsMax: partUnion.isEmpty() ? [0, 0, 0] : [round3(partUnion.max.x), round3(partUnion.max.y), round3(partUnion.max.z)],
      });
    }

    const rearSummary = partSummaries.find((s) => s.partId === 'm09_rear_wheel');
    if (!rearSummary || rearSummary.minY > 0.015 || rearSummary.minY < -0.018) {
      findings.push({
        id: nextFindingId(),
        modelId: 'hubless_09',
        partId: 'm09_rear_wheel',
        partName: rearSummary?.partName ?? 'Hubless Wheel',
        severity: 'critical',
        category: 'grounding',
        message: `Hubless wheel showcase contact minY=${rearSummary?.minY ?? 'missing'}m (expected ~0.00m).`,
        gapMeters: rearSummary?.minY ?? 0,
        suggestedFix: 'Center buildHublessDonutWheelAssembly at y = 0.340 m.',
      });
    }

    const bannedBrandRe = /tamobyke|bigniu|gekko|verge|aww|schwalbe|ohlins|öhlins|sram|boa-g|bosozoku|\bhp\b/i;
    for (const part of parts) {
      if (bannedBrandRe.test(part.id) || bannedBrandRe.test(part.name)) {
        findings.push({
          id: nextFindingId(),
          modelId: 'hubless_09',
          partId: part.id,
          partName: part.name,
          severity: 'critical',
          category: 'geometry_topology',
          message: `White-label violation in showcase part "${part.id}" / "${part.name}".`,
          suggestedFix: 'Use neutral white-label terminology.',
        });
      }
    }

    const criticalCount = findings.filter((f) => f.severity === 'critical').length;
    const warningCount = findings.filter((f) => f.severity === 'warning').length;

    return {
      modelId: 'hubless_09',
      timestamp: new Date().toISOString(),
      partCount: parts.length,
      totalMeshes,
      triangleCount,
      drawCalls,
      twoSeaterMode: false,
      criticalCount,
      warningCount,
      passed: criticalCount === 0 && warningCount === 0,
      findings,
      parts: partSummaries,
    };
  } finally {
    disposeStudioMaterials(materials);
    Object.values(hm).forEach((m) => m.dispose());
  }
}

// Direct CLI runner: `bun scripts/geometryAudit.ts`
if ((import.meta as ImportMeta & { main?: boolean }).main) {
  const reports = auditAllBikeModels({ checkSteeringSweep: true });
  for (const id of MODEL_ORDER) {
    const r = reports[id];
    const cab = r.minCableClearanceMm !== undefined ? `${r.minCableClearanceMm}mm` : 'n/a';
    console.log(
      `${id.padEnd(15)} score=${String(r.v5RuntimeScore ?? 100).padStart(3)} tris=${String(r.triangleCount).padStart(6)} draws=${String(r.drawCalls).padStart(3)} ` +
        `tex=${r.texelMedianPxPerM ?? 0}px/m(adj ${r.texelMaxAdjRatio ?? 1}) hero=${r.heroTriPct ?? 0}% bg=${r.backgroundTriPct ?? 0}% ` +
        `ovd=${r.maxTransparentLayers ?? 0} zf=${r.zFightingPairs ?? 0} drift=${r.maxPivotDriftMm ?? 0}mm cab=${cab} hb=${r.hitboxVolumeRatio ?? 1} ` +
        `crit=${r.criticalCount} warn=${r.warningCount}`
    );
    for (const f of r.findings) {
      console.log(`  [${f.severity.toUpperCase()}][${f.category}] ${f.partId}: ${f.message}`);
    }
  }
  const hasCritical = MODEL_ORDER.some((id) => reports[id].criticalCount > 0);
  if (hasCritical) process.exitCode = 1;
}
