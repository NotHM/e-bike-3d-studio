import * as THREE from 'three';

export type PartBudgetTier = 'hero' | 'standard' | 'background';

export interface RuntimeBudgetReport {
  totalTriangles: number;
  heroTriangles: number;
  standardTriangles: number;
  backgroundTriangles: number;
  heroTriPct: number;
  backgroundTriPct: number;
  drawCalls: number;
  instancedBatches: number;
  uniqueMaterials: number;
  transparentMeshes: number;
  maxStackedTransparentLayers: number;
  activeLodTier: 0 | 1 | 2;
  pass: boolean;
}

const BACKGROUND_NAME_RE =
  /(?:^|[\s_-])(nipple|washer|bolt|fastener|bobbin|weld|fin|lug|rivet|spacer|clip|screw|valve_cap|dust_cap)s?(?:$|[\s_-])/i;
const SUB_MICRO_NAME_RE =
  /(?:^|[\s_-])(nipple|washer|weld|bolt_micro|bolt|fastener|rivet|bobbin|spacer|clip|screw)s?(?:$|[\s_-])/i;
const HERO_NAME_RE =
  /frame|tube|aero|shell|tank|fairing|canopy|fork|handlebar|bar|rim|tire|wheel|rotor|disc|caliper|hub|seat|saddle|body|door|pannier|swingarm|keel|cowl|fender/i;

const _box = new THREE.Box3();
const _size = new THREE.Vector3();

function collectHierarchyLabels(obj: THREE.Object3D): { own: string; ancestry: string } {
  const own = `${obj.name} ${String(obj.userData?.partId ?? '')}`;
  const parts: string[] = [];
  let cur: THREE.Object3D | null = obj.parent;
  while (cur) {
    if (cur.name) parts.push(cur.name);
    if (cur.userData?.partId) parts.push(String(cur.userData.partId));
    cur = cur.parent;
  }
  return { own, ancestry: parts.join(' ') };
}

function getGeometryMaxExtent(mesh: THREE.Mesh): number {
  const geo = mesh.geometry;
  if (!geo) return 0;
  if (!geo.boundingBox) geo.computeBoundingBox();
  if (!geo.boundingBox || geo.boundingBox.isEmpty()) return 0;
  geo.boundingBox.getSize(_size);
  return Math.max(_size.x, _size.y, _size.z);
}

/**
 * Classifies a 3D mesh into `'hero'`, `'standard'`, or `'background'` triangle-budget tier.
 */
export function classifyMeshBudgetTier(obj: THREE.Object3D): PartBudgetTier {
  const explicit = obj.userData?.budgetTier as PartBudgetTier | undefined;
  if (explicit === 'hero' || explicit === 'standard' || explicit === 'background') {
    return explicit;
  }

  if (obj.userData?.sparkyProceduralMicro === true) {
    return 'background';
  }

  const { own, ancestry } = collectHierarchyLabels(obj);

  // Micro hardware & procedural surface detailing always classify as background
  if (BACKGROUND_NAME_RE.test(own)) {
    return 'background';
  }

  const mesh = obj as THREE.Mesh;
  if (mesh.isMesh) {
    const isInst = (mesh as THREE.InstancedMesh).isInstancedMesh === true;
    const maxExt = getGeometryMaxExtent(mesh);
    if (isInst && mesh.userData?.isNonSolidHelper === true && maxExt > 0 && maxExt <= 0.032) {
      return 'background';
    }
  }

  if (obj.userData?.isEnrichedHero === true) {
    return 'hero';
  }

  if (HERO_NAME_RE.test(own) || HERO_NAME_RE.test(ancestry)) {
    return 'hero';
  }

  if (BACKGROUND_NAME_RE.test(ancestry)) {
    return 'background';
  }

  return 'standard';
}

function isSubMicroBackground(obj: THREE.Object3D, tier: PartBudgetTier): boolean {
  if (tier !== 'background') return false;
  if (obj.userData?.sparkyProceduralMicro === true) return true;
  if (SUB_MICRO_NAME_RE.test(obj.name)) return true;

  const mesh = obj as THREE.Mesh;
  if (mesh.isMesh) {
    const maxExt = getGeometryMaxExtent(mesh);
    if (maxExt > 0 && maxExt <= 0.025) return true;
  }
  return false;
}

interface TrackedLodNode {
  obj: THREE.Object3D;
  tier: PartBudgetTier;
  isSubMicro: boolean;
  baseVisible: boolean;
}

export interface SceneLodControllerOptions {
  /** Threshold between Tier 0 (close) and Tier 1 (studio orbit), default 5.0 m */
  nearDistanceM?: number;
  /** Threshold between Tier 1 (studio orbit) and Tier 2 (far overview), default 12.0 m */
  farDistanceM?: number;
  /** Hysteresis deadband around tier thresholds to prevent orbit flicker, default 0.35 m */
  hysteresisM?: number;
}

/**
 * Distance-based runtime LOD controller with hysteresis (`±0.35 m`):
 * - Tier 0 (`< 5.0 m`): 100% full detail including sub-3 mm micro-instancing.
 * - Tier 1 (`5.0 – 12.0 m`): hides sub-micro background details (nipples, washers, welds, micro bolts)
 *   while preserving 100% of hero silhouette, rims, rotors, spokes, and lighting.
 * - Tier 2 (`> 12.0 m`): hides all `'background'` tier meshes to slash far-field draw calls.
 */
export class SceneLodController {
  private readonly nearDistanceM: number;
  private readonly farDistanceM: number;
  private readonly hysteresisM: number;

  private tracked: TrackedLodNode[] = [];
  private activeTier: 0 | 1 | 2 = 0;
  private hasInitialized = false;

  constructor(opts?: SceneLodControllerOptions) {
    this.nearDistanceM = opts?.nearDistanceM ?? 5.0;
    this.farDistanceM = Math.max(this.nearDistanceM + 1.0, opts?.farDistanceM ?? 12.0);
    this.hysteresisM = Math.max(0, opts?.hysteresisM ?? 0.35);
  }

  public attach(root: THREE.Object3D): void {
    this.reset();
    this.tracked = [];
    this.activeTier = 0;
    this.hasInitialized = false;

    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const tier = classifyMeshBudgetTier(mesh);
      if (tier !== 'background') return;
      this.tracked.push({
        obj: mesh,
        tier,
        isSubMicro: isSubMicroBackground(mesh, tier),
        baseVisible: mesh.visible,
      });
    });
  }

  public getActiveTier(): 0 | 1 | 2 {
    return this.activeTier;
  }

  public update(cameraDistanceM: number): 0 | 1 | 2 {
    const dist = Number.isFinite(cameraDistanceM) ? Math.max(0, cameraDistanceM) : 0;
    const h = this.hysteresisM;
    let nextTier: 0 | 1 | 2 = this.activeTier;

    if (!this.hasInitialized) {
      nextTier = dist < this.nearDistanceM ? 0 : dist <= this.farDistanceM ? 1 : 2;
      this.hasInitialized = true;
    } else if (this.activeTier === 0) {
      if (dist > this.farDistanceM + h) nextTier = 2;
      else if (dist > this.nearDistanceM + h) nextTier = 1;
    } else if (this.activeTier === 1) {
      if (dist < this.nearDistanceM - h) nextTier = 0;
      else if (dist > this.farDistanceM + h) nextTier = 2;
    } else {
      // activeTier === 2
      if (dist < this.nearDistanceM - h) nextTier = 0;
      else if (dist < this.farDistanceM - h) nextTier = 1;
    }

    this.activeTier = nextTier;
    this.applyVisibility(nextTier);
    return nextTier;
  }

  private applyVisibility(tier: 0 | 1 | 2): void {
    for (const node of this.tracked) {
      if (!node.baseVisible) {
        node.obj.visible = false;
        continue;
      }
      if (tier === 0) {
        node.obj.visible = true;
      } else if (tier === 1) {
        node.obj.visible = !node.isSubMicro;
      } else {
        // Tier 2 hides all background tier meshes cleanly
        node.obj.visible = false;
      }
    }
  }

  public reset(): void {
    for (const node of this.tracked) {
      node.obj.visible = node.baseVisible;
    }
    this.activeTier = 0;
    this.hasInitialized = false;
  }

  public dispose(): void {
    this.reset();
    this.tracked = [];
  }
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
  const isInst = (mesh as THREE.InstancedMesh).isInstancedMesh === true;
  return isInst ? baseTris * Math.max(0, (mesh as THREE.InstancedMesh).count) : baseTris;
}

function isMaterialTransparent(mat: THREE.Material | THREE.Material[]): boolean {
  if (Array.isArray(mat)) {
    return mat.some((m) => m.transparent && m.opacity < 0.99);
  }
  return mat.transparent && mat.opacity < 0.99;
}

function isEffectivelyVisible(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

/**
 * Computes exact scene runtime geometry & rendering budget metrics across visible meshes,
 * including instanced triangle counts, hero/background triangle allocation, unique materials,
 * transparent overdraw stacking depth, and `backgroundTriPct <= 18%` pass check.
 */
export function measureRuntimeBudget(
  root: THREE.Object3D,
  activeLodTier: 0 | 1 | 2 = 0
): RuntimeBudgetReport {
  root.updateMatrixWorld(true);

  let totalTriangles = 0;
  let heroTriangles = 0;
  let standardTriangles = 0;
  let backgroundTriangles = 0;
  let drawCalls = 0;
  let instancedBatches = 0;
  let transparentMeshes = 0;

  const uniqueMaterials = new Set<THREE.Material>();
  const transparentBoxes: THREE.Box3[] = [];

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !isEffectivelyVisible(mesh)) return;

    const tris = computeMeshTriangles(mesh);
    const tier = classifyMeshBudgetTier(mesh);

    totalTriangles += tris;
    if (tier === 'hero') heroTriangles += tris;
    else if (tier === 'background') backgroundTriangles += tris;
    else standardTriangles += tris;

    drawCalls += 1;
    if ((mesh as THREE.InstancedMesh).isInstancedMesh === true) {
      instancedBatches += 1;
    }

    const mat = mesh.material;
    if (Array.isArray(mat)) {
      for (const m of mat) uniqueMaterials.add(m);
    } else if (mat) {
      uniqueMaterials.add(mat);
    }

    if (mat && isMaterialTransparent(mat)) {
      transparentMeshes += 1;
      _box.setFromObject(mesh);
      if (!_box.isEmpty()) {
        transparentBoxes.push(_box.clone());
      }
    }
  });

  // Measure worst-case transparent overdraw stack depth from overlapping 3D bounds
  let maxStackedTransparentLayers = transparentBoxes.length > 0 ? 1 : 0;
  for (let i = 0; i < transparentBoxes.length; i++) {
    let stack = 1;
    for (let j = 0; j < transparentBoxes.length; j++) {
      if (i !== j && transparentBoxes[i].intersectsBox(transparentBoxes[j])) {
        stack++;
      }
    }
    if (stack > maxStackedTransparentLayers) {
      maxStackedTransparentLayers = stack;
    }
  }

  const heroTriPct =
    totalTriangles > 0 ? Math.round((heroTriangles / totalTriangles) * 1000) / 10 : 0;
  const backgroundTriPct =
    totalTriangles > 0 ? Math.round((backgroundTriangles / totalTriangles) * 1000) / 10 : 0;

  return {
    totalTriangles,
    heroTriangles,
    standardTriangles,
    backgroundTriangles,
    heroTriPct,
    backgroundTriPct,
    drawCalls,
    instancedBatches,
    uniqueMaterials: uniqueMaterials.size,
    transparentMeshes,
    maxStackedTransparentLayers,
    activeLodTier,
    pass: backgroundTriPct <= 18.0,
  };
}
