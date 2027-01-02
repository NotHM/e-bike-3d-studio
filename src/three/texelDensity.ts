import * as THREE from 'three';

export interface TexelDensityStats {
  meshCount: number;
  minPxPerMeter: number;
  medianPxPerMeter: number;
  maxPxPerMeter: number;
  maxAdjacentRatio: number;
  seamHiddenCount: number;
  pass: boolean;
}

export interface TexelDensityOptions {
  /** Target world-space texel density for primary hero surfaces (default 512 px/m) */
  heroPxPerMeter?: number;
  /** Target world-space texel density for secondary chassis / rack surfaces (default 256 px/m) */
  chassisPxPerMeter?: number;
  /** Maximum allowed density ratio between spatially adjacent meshes (default 2.25) */
  maxAllowedAdjacentRatio?: number;
}

const SKIP_NAME_RE =
  /volumetric|headlight_cone|light_shaft|overlay|studio_floor|reflector|contact_shadow|grid|reticle|cad_dim/i;
const HERO_NAME_RE =
  /tank|fairing|shell|canopy|aero|body|seat|saddle|fender|cowl|wheel|rim|tire|rotor|disc|caliper|fork|bar|handlebar|cockpit|light|headlamp|door|pannier|hub/i;
const CHASSIS_NAME_RE =
  /frame|rack|stand|swingarm|subframe|bracket|tray|keel|skid|shock|mount|cradle|stay|strut|brace|peg|floorboard/i;

const _v0 = new THREE.Vector3();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _e1 = new THREE.Vector3();
const _e2 = new THREE.Vector3();
const _cross = new THREE.Vector3();
const _box = new THREE.Box3();
const _size = new THREE.Vector3();

function getPrimaryMaterial(mesh: THREE.Mesh): THREE.Material | null {
  const mat = mesh.material;
  if (Array.isArray(mat)) return mat[0] ?? null;
  return mat ?? null;
}

function getPrimaryPbrTexture(mat: THREE.Material): THREE.Texture | null {
  const std = mat as THREE.MeshStandardMaterial;
  return std.map ?? std.normalMap ?? std.roughnessMap ?? std.bumpMap ?? std.aoMap ?? null;
}

function hasSkipAncestorOrFlag(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (
      cur.userData?.skipTexelNormalization === true ||
      cur.userData?.isEngineeringOverlay === true ||
      cur.userData?.isVolumetricLight === true ||
      SKIP_NAME_RE.test(cur.name)
    ) {
      return true;
    }
    cur = cur.parent;
  }
  return false;
}

function shouldEvaluateMesh(mesh: THREE.Mesh): boolean {
  if (!mesh.visible) return false;
  if ((mesh as THREE.InstancedMesh).isInstancedMesh === true) return false;
  if (mesh.userData?.isNonSolidHelper === true) return false;
  if (hasSkipAncestorOrFlag(mesh)) return false;

  const geo = mesh.geometry;
  if (!geo || !geo.getAttribute('position') || !geo.getAttribute('uv')) return false;

  const mat = getPrimaryMaterial(mesh);
  if (!mat) return false;
  if (mat instanceof THREE.ShaderMaterial || mat instanceof THREE.MeshBasicMaterial) return false;
  if (mat.transparent && mat.opacity < 0.85) return false;

  // Skip sub-30 mm micro hardware (tiny pins, end-caps, washers) that shouldn't skew macro surface density
  _box.setFromObject(mesh);
  if (_box.isEmpty()) return false;
  _box.getSize(_size);
  if (Math.max(_size.x, _size.y, _size.z) < 0.03) return false;

  const hasPbrTag = Boolean(mat.userData?.sparkyPbrKind);
  const tex = getPrimaryPbrTexture(mat);
  return hasPbrTag || tex !== null;
}

function resolveTextureResolutionPx(mat: THREE.Material, tex: THREE.Texture | null): number {
  const img = tex?.image as { width?: number; height?: number } | undefined;
  if (img && typeof img.width === 'number' && img.width > 0) {
    return img.width;
  }
  const udSize = Number(tex?.userData?.sizePx ?? mat.userData?.sparkyPbrSizePx);
  if (Number.isFinite(udSize) && udSize > 0) {
    return udSize;
  }
  return 256;
}

function isHeroTexelSurface(mesh: THREE.Mesh, mat: THREE.Material): boolean {
  if (mesh.userData?.budgetTier === 'hero' || mesh.userData?.isEnrichedHero === true) return true;
  if (mesh.userData?.budgetTier === 'background') return false;

  const pbrKind = String(mat.userData?.sparkyPbrKind ?? '');
  if (pbrKind === 'carbon_twill' || pbrKind === 'carbon_ud' || pbrKind === 'leather_stitch') {
    return true;
  }

  let cur: THREE.Object3D | null = mesh;
  let sawChassis = false;
  while (cur) {
    const label = `${cur.name} ${String(cur.userData?.partId ?? '')}`;
    if (HERO_NAME_RE.test(label)) return true;
    if (CHASSIS_NAME_RE.test(label)) sawChassis = true;
    cur = cur.parent;
  }
  return !sawChassis;
}

function isCylindricalRevolutionGeometry(geo: THREE.BufferGeometry): boolean {
  return (
    geo instanceof THREE.CylinderGeometry ||
    geo instanceof THREE.LatheGeometry ||
    geo instanceof THREE.TubeGeometry ||
    geo.type === 'CylinderGeometry' ||
    geo.type === 'LatheGeometry' ||
    geo.type === 'TubeGeometry'
  );
}

/**
 * Computes exact world-space texel density (pixels per meter) from sampled triangle
 * UV-to-world area ratio: `texPx * sqrt((uvArea * repeatU * repeatV) / worldArea)`.
 */
function measureMeshPxPerMeter(mesh: THREE.Mesh, mat: THREE.Material): number {
  const geo = mesh.geometry;
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  if (!pos || !uv) return 0;

  const tex = getPrimaryPbrTexture(mat);
  const texPx = resolveTextureResolutionPx(mat, tex);
  const repeatU = Math.max(1e-3, Math.abs(tex?.repeat?.x ?? 1));
  const repeatV = Math.max(1e-3, Math.abs(tex?.repeat?.y ?? 1));
  const repeatArea = repeatU * repeatV;

  const idx = geo.getIndex();
  const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
  const stride = triCount > 256 ? Math.ceil(triCount / 256) : 1;

  let worldArea = 0;
  let uvArea = 0;
  const mw = mesh.matrixWorld;

  for (let t = 0; t < triCount; t += stride) {
    const i0 = idx ? idx.getX(t * 3) : t * 3;
    const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;

    _v0.fromBufferAttribute(pos, i0).applyMatrix4(mw);
    _v1.fromBufferAttribute(pos, i1).applyMatrix4(mw);
    _v2.fromBufferAttribute(pos, i2).applyMatrix4(mw);
    _e1.subVectors(_v1, _v0);
    _e2.subVectors(_v2, _v0);
    _cross.crossVectors(_e1, _e2);
    const triWorld = 0.5 * _cross.length();
    if (triWorld <= 1e-10) continue;

    const u0 = uv.getX(i0);
    const v0 = uv.getY(i0);
    const du1 = uv.getX(i1) - u0;
    const dv1 = uv.getY(i1) - v0;
    const du2 = uv.getX(i2) - u0;
    const dv2 = uv.getY(i2) - v0;
    const triUv = 0.5 * Math.abs(du1 * dv2 - du2 * dv1) * repeatArea;

    worldArea += triWorld;
    uvArea += triUv;
  }

  if (worldArea > 1e-8 && uvArea > 1e-10) {
    return texPx * Math.sqrt(uvArea / worldArea);
  }

  // Fallback for degenerate UVs using mesh bounding-box surface area
  _box.setFromObject(mesh);
  if (_box.isEmpty()) return texPx;
  _box.getSize(_size);
  const surfArea = Math.max(
    1e-5,
    2 * (_size.x * _size.y + _size.y * _size.z + _size.z * _size.x)
  );
  return texPx * Math.sqrt(repeatArea / surfArea);
}

/**
 * Aligns cylindrical/lathe/tube UV seam (`u = 0 / 1`) toward the hidden underside (`-Y`)
 * or inboard centerline (`z = 0`) by shifting U coordinates by +0.5 when the seam faces outward.
 */
function alignCylindricalUvSeam(mesh: THREE.Mesh): boolean {
  const geo = mesh.geometry;
  if (!isCylindricalRevolutionGeometry(geo)) return false;

  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  if (!pos || !uv) return false;

  // Locate a vertex on the u ≈ 0 seam and evaluate its world-space normal direction relative to center
  _box.setFromObject(mesh);
  const center = new THREE.Vector3();
  _box.getCenter(center);

  let seamSumY = 0;
  let seamCount = 0;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    if (Math.abs(u) < 0.02 || Math.abs(u - 1) < 0.02) {
      _v0.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      seamSumY += _v0.y - center.y;
      seamCount++;
    }
  }

  // If the seam sits on the visible upper hemisphere (+Y), rotate UV U by +0.5 onto -Y underside
  if (seamCount > 0 && seamSumY / seamCount > 0) {
    for (let i = 0; i < uv.count; i++) {
      uv.setX(i, uv.getX(i) + 0.5);
    }
    uv.needsUpdate = true;
  }

  mesh.userData.uvSeamHidden = true;
  geo.userData.__sparkySeamHidden = true;
  return true;
}

function boxGapMeters(a: THREE.Box3, b: THREE.Box3): number {
  let dx = 0;
  if (a.max.x < b.min.x) dx = b.min.x - a.max.x;
  else if (b.max.x < a.min.x) dx = a.min.x - b.max.x;

  let dy = 0;
  if (a.max.y < b.min.y) dy = b.min.y - a.max.y;
  else if (b.max.y < a.min.y) dy = a.min.y - b.max.y;

  let dz = 0;
  if (a.max.z < b.min.z) dz = b.min.z - a.max.z;
  else if (b.max.z < a.min.z) dz = a.min.z - b.max.z;

  return Math.hypot(dx, dy, dz);
}

interface MeasuredEntry {
  pxPerMeter: number;
  box: THREE.Box3;
}

function summarizeEntries(
  entries: MeasuredEntry[],
  seamHiddenCount: number,
  maxAllowedAdjacentRatio: number
): TexelDensityStats {
  if (entries.length === 0) {
    return {
      meshCount: 0,
      minPxPerMeter: 0,
      medianPxPerMeter: 0,
      maxPxPerMeter: 0,
      maxAdjacentRatio: 1,
      seamHiddenCount,
      pass: true,
    };
  }

  const values = entries.map((e) => e.pxPerMeter).sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  const median =
    values.length % 2 === 0 ? (values[mid - 1] + values[mid]) * 0.5 : values[mid];
  const minVal = values[0];
  const maxVal = values[values.length - 1];

  let maxAdj = 1;
  let foundAdjacent = false;
  const maxPairsCheck = Math.min(entries.length, 250);
  for (let i = 0; i < maxPairsCheck; i++) {
    for (let j = i + 1; j < maxPairsCheck; j++) {
      if (boxGapMeters(entries[i].box, entries[j].box) <= 0.16) {
        foundAdjacent = true;
        const hi = Math.max(entries[i].pxPerMeter, entries[j].pxPerMeter);
        const lo = Math.max(1e-3, Math.min(entries[i].pxPerMeter, entries[j].pxPerMeter));
        const r = hi / lo;
        if (r > maxAdj) maxAdj = r;
      }
    }
  }
  if (!foundAdjacent && entries.length > 1) {
    maxAdj = maxVal / Math.max(1e-3, minVal);
  }

  const round1 = (n: number) => Math.round(n * 10) / 10;
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const roundedAdj = round2(maxAdj);

  return {
    meshCount: entries.length,
    minPxPerMeter: round1(minVal),
    medianPxPerMeter: round1(median),
    maxPxPerMeter: round1(maxVal),
    maxAdjacentRatio: roundedAdj,
    seamHiddenCount,
    pass: roundedAdj <= maxAllowedAdjacentRatio && minVal >= 64 && maxVal <= 2048,
  };
}

/**
 * Normalizes per-mesh world-space texel density (`heroPxPerMeter = 512`, `chassisPxPerMeter = 256`)
 * via idempotent per-mesh UV scaling (cloning shared geometries before editing and NEVER mutating
 * cached shared `THREE.Texture.repeat` values!) and aligns cylindrical UV seams inboard/downward.
 */
export function normalizeSceneTexelDensity(
  root: THREE.Object3D,
  opts?: TexelDensityOptions
): TexelDensityStats {
  const heroTarget = opts?.heroPxPerMeter ?? 512;
  const chassisTarget = opts?.chassisPxPerMeter ?? 256;
  const maxAllowedAdjacentRatio = opts?.maxAllowedAdjacentRatio ?? 2.25;

  root.updateMatrixWorld(true);

  // Pass 1: count BufferGeometry references so shared cached geometries are cloned before UV scaling
  const geoUseCount = new Map<THREE.BufferGeometry, number>();
  const eligibleMeshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry) {
      geoUseCount.set(mesh.geometry, (geoUseCount.get(mesh.geometry) ?? 0) + 1);
    }
    if (shouldEvaluateMesh(mesh)) {
      eligibleMeshes.push(mesh);
    }
  });

  const entries: MeasuredEntry[] = [];
  let seamHiddenCount = 0;

  for (const mesh of eligibleMeshes) {
    const mat = getPrimaryMaterial(mesh);
    if (!mat) continue;

    const isInstanced = (mesh as THREE.InstancedMesh).isInstancedMesh === true;
    const target = isHeroTexelSurface(mesh, mat) ? heroTarget : chassisTarget;
    let currentDensity = measureMeshPxPerMeter(mesh, mat);

    if (!isInstanced && currentDensity > 1e-3 && !mesh.geometry.userData.__sparkyTexelNormalized) {
      // Clone shared geometry with a fresh userData object so sibling meshes remain independent
      if ((geoUseCount.get(mesh.geometry) ?? 1) > 1) {
        const cloned = mesh.geometry.clone();
        cloned.userData = { ...mesh.geometry.userData, __sparkyClonedForTexel: true };
        mesh.geometry = cloned;
      }

      const uv = mesh.geometry.getAttribute('uv');
      const scale = Math.max(0.005, Math.min(16.0, target / currentDensity));
      if (Math.abs(scale - 1) > 0.015) {
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(i, uv.getX(i) * scale, uv.getY(i) * scale);
        }
        uv.needsUpdate = true;
        currentDensity = measureMeshPxPerMeter(mesh, mat);
      }

      if (alignCylindricalUvSeam(mesh)) {
        seamHiddenCount++;
      }

      mesh.geometry.userData.__sparkyTexelNormalized = true;
    } else if (
      mesh.userData.uvSeamHidden === true ||
      mesh.geometry.userData.__sparkySeamHidden === true
    ) {
      seamHiddenCount++;
    }

    mesh.userData.texelPxPerMeter = Math.round(currentDensity * 10) / 10;
    mesh.userData.texelTargetPxPerMeter = target;

    const worldBox = new THREE.Box3().setFromObject(mesh);
    entries.push({ pxPerMeter: currentDensity, box: worldBox });
  }

  return summarizeEntries(entries, seamHiddenCount, maxAllowedAdjacentRatio);
}

/**
 * Read-only audit helper measuring scene-wide world-space texel density consistency
 * without mutating any geometries, materials, or textures.
 */
export function measureTexelDensityStats(
  root: THREE.Object3D,
  maxAllowedAdjacentRatio = 2.25
): TexelDensityStats {
  root.updateMatrixWorld(true);

  const entries: MeasuredEntry[] = [];
  let seamHiddenCount = 0;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !shouldEvaluateMesh(mesh)) return;
    const mat = getPrimaryMaterial(mesh);
    if (!mat) return;

    const density = measureMeshPxPerMeter(mesh, mat);
    if (mesh.userData?.uvSeamHidden === true || mesh.geometry?.userData?.__sparkySeamHidden === true) {
      seamHiddenCount++;
    }
    const worldBox = new THREE.Box3().setFromObject(mesh);
    entries.push({ pxPerMeter: density, box: worldBox });
  });

  return summarizeEntries(entries, seamHiddenCount, maxAllowedAdjacentRatio);
}
