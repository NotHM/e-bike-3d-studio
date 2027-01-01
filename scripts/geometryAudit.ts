import * as THREE from 'three';
import { MODEL_ORDER } from '../src/data/models';
import { BIKE_FRAME_SPECS } from '../src/logic/frameGeometry';
import { DEFAULT_RIDER_MEASUREMENTS, evaluateRiderFit } from '../src/logic/riderErgonomics';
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
  const root = new THREE.Group();

  const ctx: BuildContext = {
    mat: materials,
    registerPart: (id, name, category, _desc, group, explodeVec, mechanicalFits) => {
      root.add(group);
      parts.push({ id, name, category, group, explodeVec, mechanicalFits });
    },
    addSteeringTarget: (spec) => steeringTargets.push(spec),
    addCompartmentTarget: (spec) => compartmentTargets.push(spec),
    setFrontWheelSpin: () => undefined,
    setRearWheelSpin: () => undefined,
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

    const criticalCount = findings.filter((f) => f.severity === 'critical').length;
    const warningCount = findings.filter((f) => f.severity === 'warning').length;

    return {
      modelId,
      timestamp: new Date().toISOString(),
      partCount: parts.length,
      totalMeshes,
      triangleCount,
      drawCalls,
      twoSeaterMode,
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
