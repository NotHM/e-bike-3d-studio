import type { LocalBoxBounds, MechanicalFitRule } from '../types/studio';
import type { WasmCollisionHandle } from '../wasm/wasmBridge';

export type Vec3 = [number, number, number];

export interface PhysicsPartSnapshot {
  id: string;
  name: string;
  visible: boolean;
  /** Nominal assembled position (group.basePos) */
  basePos: Vec3;
  /** Current world offset of the group relative to basePos (exploded + manual) */
  offset: Vec3;
  /** Tight local-space collider boxes relative to basePos (i.e. mesh bounds in group local space) */
  localColliders: LocalBoxBounds[];
  /** Union AABB in group local space for broadphase */
  localUnionBox: LocalBoxBounds;
  /** Mechanical fit tolerances with partner parts */
  mechanicalFits: Record<string, MechanicalFitRule>;
}

export interface ResolveMovementResult {
  resolvedOffset: Vec3;
  blockedByIds: string[];
  seatedWithIds: string[];
  hitFloor: boolean;
}

export interface WasmResolveMovementResult extends ResolveMovementResult {
  minClearanceMm: number;
  contactPoint: Vec3 | null;
}

const EPS = 1e-5;

export function translateBox(box: LocalBoxBounds, delta: Vec3): LocalBoxBounds {
  return {
    min: [box.min[0] + delta[0], box.min[1] + delta[1], box.min[2] + delta[2]],
    max: [box.max[0] + delta[0], box.max[1] + delta[1], box.max[2] + delta[2]],
  };
}

export function computeUnionBox(boxes: LocalBoxBounds[]): LocalBoxBounds {
  if (boxes.length === 0) {
    return { min: [-0.05, -0.05, -0.05], max: [0.05, 0.05, 0.05] };
  }
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const b of boxes) {
    for (let i = 0; i < 3; i++) {
      if (b.min[i] < min[i]) min[i] = b.min[i];
      if (b.max[i] > max[i]) max[i] = b.max[i];
    }
  }
  return { min, max };
}

/**
 * Returns positive overlap vector [ox, oy, oz] if two AABBs intersect, or null if separated.
 */
export function computeBoxOverlap(a: LocalBoxBounds, b: LocalBoxBounds): Vec3 | null {
  const ox = Math.min(a.max[0], b.max[0]) - Math.max(a.min[0], b.min[0]);
  if (ox <= EPS) return null;
  const oy = Math.min(a.max[1], b.max[1]) - Math.max(a.min[1], b.min[1]);
  if (oy <= EPS) return null;
  const oz = Math.min(a.max[2], b.max[2]) - Math.max(a.min[2], b.min[2]);
  if (oz <= EPS) return null;
  return [ox, oy, oz];
}

/**
 * Computes Minimum Translation Vector (push-out vector) to separate box A from static box B.
 * Returns delta to add to A, or null if overlap <= margin.
 */
export function computeSeparationMTV(
  a: LocalBoxBounds,
  b: LocalBoxBounds,
  allowedOverlap = 0
): Vec3 | null {
  const overlap = computeBoxOverlap(a, b);
  if (!overlap) return null;

  const [ox, oy, oz] = overlap;
  const maxO = Math.min(ox, oy, oz);
  if (maxO <= allowedOverlap + EPS) return null;

  const ca: Vec3 = [
    (a.min[0] + a.max[0]) * 0.5,
    (a.min[1] + a.max[1]) * 0.5,
    (a.min[2] + a.max[2]) * 0.5,
  ];
  const cb: Vec3 = [
    (b.min[0] + b.max[0]) * 0.5,
    (b.min[1] + b.max[1]) * 0.5,
    (b.min[2] + b.max[2]) * 0.5,
  ];

  // Push along axis of minimum penetration
  if (ox <= oy && ox <= oz) {
    const push = ox - allowedOverlap;
    return [ca[0] >= cb[0] ? push : -push, 0, 0];
  }
  if (oy <= ox && oy <= oz) {
    const push = oy - allowedOverlap;
    return [0, ca[1] >= cb[1] ? push : -push, 0];
  }
  const push = oz - allowedOverlap;
  return [0, 0, ca[2] >= cb[2] ? push : -push];
}

/**
 * Computes swept separation push-out using the part's previous substep AABB so fast drags
 * stop strictly on the entry face instead of tunneling to the far side of thin meshes.
 */
function computeSweptPushOut(
  prevA: LocalBoxBounds,
  currA: LocalBoxBounds,
  worldB: LocalBoxBounds,
  allowedOverlap: number
): { push: Vec3; penalizesMore: boolean } | null {
  const currOverlap = computeBoxOverlap(currA, worldB);
  if (!currOverlap) return null;
  const currDepth = Math.min(currOverlap[0], currOverlap[1], currOverlap[2]);
  if (currDepth <= allowedOverlap + EPS) return null;

  const prevOverlap = computeBoxOverlap(prevA, worldB);
  const prevDepth = prevOverlap ? Math.min(prevOverlap[0], prevOverlap[1], prevOverlap[2]) : 0;

  if (prevDepth <= allowedOverlap + 2e-4) {
    // Fresh contact: restrict push-out strictly to faces that were clear before this step
    let bestAxis = -1;
    let bestPush = 0;
    let bestAbs = Infinity;

    for (let k = 0; k < 3; k++) {
      if (prevA.min[k] >= worldB.max[k] - allowedOverlap - 2.5e-4) {
        const p = worldB.max[k] - allowedOverlap - currA.min[k];
        if (p > EPS && p < bestAbs) {
          bestAxis = k;
          bestPush = p;
          bestAbs = p;
        }
      }
      if (prevA.max[k] <= worldB.min[k] + allowedOverlap + 2.5e-4) {
        const p = worldB.min[k] + allowedOverlap - currA.max[k];
        if (p < -EPS && Math.abs(p) < bestAbs) {
          bestAxis = k;
          bestPush = p;
          bestAbs = Math.abs(p);
        }
      }
    }

    if (bestAxis !== -1) {
      const vec: Vec3 = [0, 0, 0];
      vec[bestAxis] = bestPush;
      return { push: vec, penalizesMore: true };
    }

    const fallback = computeSeparationMTV(currA, worldB, allowedOverlap);
    return fallback ? { push: fallback, penalizesMore: true } : null;
  }

  // Already slightly overlapping at rest/start: permit escaping, block deeper intrusion
  if (currDepth <= prevDepth + 1e-5) {
    return { push: [0, 0, 0], penalizesMore: false };
  }

  const pushBackTarget = Math.max(allowedOverlap, prevDepth);
  const push = computeSeparationMTV(currA, worldB, pushBackTarget);
  return push ? { push, penalizesMore: true } : { push: [0, 0, 0], penalizesMore: true };
}

/**
 * Greedily merges nearest adjacent AABB pairs until at most `maxBoxes` remain,
 * preserving concave cavities and open interior frame bays unlike single-hull merging.
 */
export function mergeClosestColliderBoxes(
  boxes: LocalBoxBounds[],
  maxBoxes = 44
): LocalBoxBounds[] {
  if (boxes.length <= maxBoxes) return boxes;
  const list = boxes.map((b) => ({
    min: [b.min[0], b.min[1], b.min[2]] as Vec3,
    max: [b.max[0], b.max[1], b.max[2]] as Vec3,
  }));

  const boxVol = (b: LocalBoxBounds) =>
    Math.max(0.0001, b.max[0] - b.min[0]) *
    Math.max(0.0001, b.max[1] - b.min[1]) *
    Math.max(0.0001, b.max[2] - b.min[2]);

  while (list.length > maxBoxes) {
    let bestI = 0;
    let bestJ = 1;
    let bestCost = Infinity;

    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      const va = boxVol(a);
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        const minX = Math.min(a.min[0], b.min[0]);
        const minY = Math.min(a.min[1], b.min[1]);
        const minZ = Math.min(a.min[2], b.min[2]);
        const maxX = Math.max(a.max[0], b.max[0]);
        const maxY = Math.max(a.max[1], b.max[1]);
        const maxZ = Math.max(a.max[2], b.max[2]);
        const mergedVol = (maxX - minX) * (maxY - minY) * (maxZ - minZ);
        const bloatCost = mergedVol - va - boxVol(b) + mergedVol * 0.15;
        if (bloatCost < bestCost) {
          bestCost = bloatCost;
          bestI = i;
          bestJ = j;
        }
      }
    }

    const a = list[bestI];
    const b = list[bestJ];
    list[bestI] = {
      min: [Math.min(a.min[0], b.min[0]), Math.min(a.min[1], b.min[1]), Math.min(a.min[2], b.min[2])],
      max: [Math.max(a.max[0], b.max[0]), Math.max(a.max[1], b.max[1]), Math.max(a.max[2], b.max[2])],
    };
    list.splice(bestJ, 1);
  }

  return list;
}

/**
 * Evaluates whether two parts are positioned within their designed mechanical fit socket.
 * Offset = part.offset (relative displacement from assembled home).
 * Relative offset between A and B is |offsetA - offsetB|.
 */
export function evaluateMechanicalFit(
  partA: PhysicsPartSnapshot,
  offsetA: Vec3,
  partB: PhysicsPartSnapshot,
  offsetB: Vec3
): { rule: MechanicalFitRule | null; withinSocket: boolean } {
  const rule =
    partA.mechanicalFits[partB.id] ?? partB.mechanicalFits[partA.id] ?? null;
  if (!rule) return { rule: null, withinSocket: false };

  const dx = offsetA[0] - offsetB[0];
  const dy = offsetA[1] - offsetB[1];
  const dz = offsetA[2] - offsetB[2];

  if (rule.slideAxis) {
    // Project relative offset onto slideAxis vs perpendicular plane
    const [ax, ay, az] = rule.slideAxis;
    const len = Math.hypot(ax, ay, az) || 1;
    const nx = ax / len;
    const ny = ay / len;
    const nz = az / len;
    const along = dx * nx + dy * ny + dz * nz;
    const perpX = dx - along * nx;
    const perpY = dy - along * ny;
    const perpZ = dz - along * nz;
    const perpDist = Math.hypot(perpX, perpY, perpZ);
    const maxSlide = Math.max(rule.alignmentTolerance * 6, 0.45);
    const withinSocket =
      perpDist <= rule.alignmentTolerance && Math.abs(along) <= maxSlide;
    return { rule, withinSocket };
  }

  const dist = Math.hypot(dx, dy, dz);
  return { rule, withinSocket: dist <= rule.alignmentTolerance };
}

/**
 * Swept, iterative rigid-body collision solver for dragging a part in 3D space.
 * Ensures parts never penetrate each other unless they mechanically fit at that interface,
 * and prevents any part's lowest geometry from passing below the studio floor (y = 0).
 */
export function resolvePartMovement(
  movingPartId: string,
  desiredOffset: Vec3,
  allParts: PhysicsPartSnapshot[],
  options?: {
    collisionEnabled?: boolean;
    floorY?: number;
    maxSubsteps?: number;
    magneticSnap?: boolean;
  }
): ResolveMovementResult {
  const collisionEnabled = options?.collisionEnabled ?? true;
  const floorY = options?.floorY ?? 0;
  const magneticSnap = options?.magneticSnap ?? true;

  const moving = allParts.find((p) => p.id === movingPartId);
  if (!moving) {
    return {
      resolvedOffset: desiredOffset,
      blockedByIds: [],
      seatedWithIds: [],
      hitFloor: false,
    };
  }

  const startOffset: Vec3 = [...moving.offset];
  const currentOffset: Vec3 = [...startOffset];
  const delta: Vec3 = [
    desiredOffset[0] - startOffset[0],
    desiredOffset[1] - startOffset[1],
    desiredOffset[2] - startOffset[2],
  ];

  const moveDist = Math.hypot(delta[0], delta[1], delta[2]);
  const maxSubsteps = options?.maxSubsteps ?? 160;
  const substeps = Math.max(1, Math.min(maxSubsteps, Math.ceil(moveDist / 0.008)));

  const blockedSet = new Set<string>();
  const seatedSet = new Set<string>();
  let hitFloor = false;

  const others = allParts.filter((p) => p.id !== movingPartId && p.visible);

  for (let s = 1; s <= substeps; s++) {
    const prevOffset: Vec3 = [currentOffset[0], currentOffset[1], currentOffset[2]];
    const frac = 1 / substeps;
    currentOffset[0] += delta[0] * frac;
    currentOffset[1] += delta[1] * frac;
    currentOffset[2] += delta[2] * frac;

    // 1. Floor constraint: lowest world Y of moving union box >= floorY
    const worldShiftY = moving.basePos[1] + currentOffset[1];
    const minWorldY = moving.localUnionBox.min[1] + worldShiftY;
    if (minWorldY < floorY) {
      currentOffset[1] += floorY - minWorldY;
      hitFloor = true;
    }

    if (!collisionEnabled) continue;

    // 2. Iterative swept narrow-phase compound collision resolution
    for (let iter = 0; iter < 5; iter++) {
      let movedInIter = false;
      const prevWorldPos: Vec3 = [
        moving.basePos[0] + prevOffset[0],
        moving.basePos[1] + prevOffset[1],
        moving.basePos[2] + prevOffset[2],
      ];

      for (const other of others) {
        const movingWorldPos: Vec3 = [
          moving.basePos[0] + currentOffset[0],
          moving.basePos[1] + currentOffset[1],
          moving.basePos[2] + currentOffset[2],
        ];
        const movingBroad = translateBox(moving.localUnionBox, movingWorldPos);

        const otherWorldPos: Vec3 = [
          other.basePos[0] + other.offset[0],
          other.basePos[1] + other.offset[1],
          other.basePos[2] + other.offset[2],
        ];
        const otherBroad = translateBox(other.localUnionBox, otherWorldPos);
        if (!computeBoxOverlap(movingBroad, otherBroad)) continue;

        const { rule, withinSocket } = evaluateMechanicalFit(
          moving,
          currentOffset,
          other,
          other.offset
        );

        const allowedOverlap =
          rule && withinSocket ? rule.maxSocketOverlap : 0.001;

        let partCollided = false;
        for (const boxA of moving.localColliders) {
          const prevA = translateBox(boxA, prevWorldPos);

          for (const boxB of other.localColliders) {
            // Recompute worldA freshly inside inner loop so multi-box pushouts never compound stale transforms
            const worldA = translateBox(boxA, [
              moving.basePos[0] + currentOffset[0],
              moving.basePos[1] + currentOffset[1],
              moving.basePos[2] + currentOffset[2],
            ]);
            const worldB = translateBox(boxB, otherWorldPos);
            const swept = computeSweptPushOut(prevA, worldA, worldB, allowedOverlap);
            if (swept) {
              partCollided = true;
              const [px, py, pz] = swept.push;
              if (Math.abs(px) > EPS || Math.abs(py) > EPS || Math.abs(pz) > EPS) {
                currentOffset[0] += px;
                currentOffset[1] += py;
                currentOffset[2] += pz;
                movedInIter = true;
              }
            }
          }
        }

        if (partCollided) {
          blockedSet.add(other.id);
        } else if (rule && withinSocket) {
          seatedSet.add(other.id);
        }
      }

      // Re-clamp floor after push-out
      const recheckMinY =
        moving.localUnionBox.min[1] + moving.basePos[1] + currentOffset[1];
      if (recheckMinY < floorY) {
        currentOffset[1] += floorY - recheckMinY;
        hitFloor = true;
      }

      if (!movedInIter) break;
    }
  }

  // Gentle magnetic seat detent when dragging very close to assembled home (offset ~ 0)
  if (magneticSnap) {
    const distHome = Math.hypot(currentOffset[0], currentOffset[1], currentOffset[2]);
    if (distHome > 0 && distHome < 0.014 && blockedSet.size === 0) {
      currentOffset[0] = 0;
      currentOffset[1] = 0;
      currentOffset[2] = 0;
    }
  }

  return {
    resolvedOffset: currentOffset,
    blockedByIds: Array.from(blockedSet),
    seatedWithIds: Array.from(seatedSet),
    hitFloor,
  };
}

/**
 * Synchronizes current compound AABB part colliders into a Rust/WASM BVH collision world.
 */
export function syncCollisionWorldWasm(
  handle: WasmCollisionHandle,
  parts: PhysicsPartSnapshot[]
): void {
  for (const part of parts) {
    if (!part.visible) continue;
    const flat = new Float32Array(part.localColliders.length * 6);
    for (let i = 0; i < part.localColliders.length; i++) {
      const b = part.localColliders[i];
      const o = i * 6;
      flat[o] = b.min[0] + part.basePos[0];
      flat[o + 1] = b.min[1] + part.basePos[1];
      flat[o + 2] = b.min[2] + part.basePos[2];
      flat[o + 3] = b.max[0] + part.basePos[0];
      flat[o + 4] = b.max[1] + part.basePos[1];
      flat[o + 5] = b.max[2] + part.basePos[2];
    }
    handle.upsertBoxPart(part.id, flat, part.offset);
  }
}

/**
 * Resolves interactive part dragging using the pure-TS swept mechanical-fit solver combined
 * with the Rust/WASM sub-millimeter BVH clearance & contact-point query.
 */
export function resolvePartMovementWithWasm(
  handle: WasmCollisionHandle | null,
  movingPartId: string,
  desiredOffset: Vec3,
  allParts: PhysicsPartSnapshot[],
  options?: {
    collisionEnabled?: boolean;
    floorY?: number;
    maxSubsteps?: number;
    magneticSnap?: boolean;
  }
): WasmResolveMovementResult {
  const tsRes = resolvePartMovement(movingPartId, desiredOffset, allParts, options);
  if (!handle || options?.collisionEnabled === false) {
    return {
      ...tsRes,
      minClearanceMm: 999,
      contactPoint: null,
    };
  }

  const floorY = options?.floorY ?? 0;
  const wasmProbe = handle.resolveMovement(movingPartId, tsRes.resolvedOffset, floorY);
  const blockedSet = new Set(tsRes.blockedByIds);
  for (const bid of wasmProbe.blockedByIds) {
    // Do not falsely flag mechanical socket partners that TS allowed within fit tolerance
    if (!tsRes.seatedWithIds.includes(bid)) {
      blockedSet.add(bid);
    }
  }

  return {
    resolvedOffset: tsRes.resolvedOffset,
    blockedByIds: Array.from(blockedSet),
    seatedWithIds: tsRes.seatedWithIds,
    hitFloor: tsRes.hitFloor,
    minClearanceMm: wasmProbe.minClearanceMm,
    contactPoint: wasmProbe.contactPoint,
  };
}
