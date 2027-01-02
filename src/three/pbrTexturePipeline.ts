import * as THREE from 'three';
import {
  bakePbrTextureSet,
  isSparkyWasmReady,
  type PbrMaterialKind,
} from '../wasm/wasmBridge';
import type { StudioMaterialLibrary } from './materials';

export interface PbrThreeTextureSet {
  readonly kind: PbrMaterialKind;
  readonly size: number;
  readonly albedo: THREE.DataTexture;
  readonly normal: THREE.DataTexture;
  readonly orm: THREE.DataTexture;
  readonly clearcoatNormal: THREE.DataTexture;
  dispose(): void;
}

/**
 * Wraps an RGBA8 buffer (from Rust/WASM or TS fallback) into a configured Three.js DataTexture
 * with mipmaps, RepeatWrapping, anisotropic filtering, and explicit UV channel 0 so packed ORM
 * (`aoMap` + `roughnessMap` + `metalnessMap`) works reliably on single-UV procedural geometry.
 */
function createConfiguredDataTexture(
  source: Uint8Array,
  size: number,
  colorSpace: THREE.ColorSpace,
  maxAnisotropy: number,
  repeatX: number,
  repeatY: number
): THREE.DataTexture {
  // Copy into a fresh owned Uint8Array so subsequent WASM linear-memory growth cannot detach the buffer
  const data = new Uint8Array(source.length);
  data.set(source);

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.channel = 0;
  tex.flipY = false;
  tex.userData.isPbrPipelineTexture = true;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Bakes a 4-map procedural PBR DataTexture set (`albedo`, tangent-space `normal`,
 * packed `orm` [R=AO, G=Roughness, B=Metalness], and `clearcoatNormal`) via `wasmBridge`.
 */
export function buildPbrThreeTextureSet(
  kind: PbrMaterialKind,
  maxAnisotropy: number,
  sizePx = 256,
  repeatX = 3,
  repeatY = 3,
  seed = 42
): PbrThreeTextureSet {
  const buffers = bakePbrTextureSet(kind, sizePx, seed);
  const resolvedSize = Math.max(1, buffers.size || sizePx);

  const albedo = createConfiguredDataTexture(
    buffers.albedo,
    resolvedSize,
    THREE.SRGBColorSpace,
    maxAnisotropy,
    repeatX,
    repeatY
  );
  const normal = createConfiguredDataTexture(
    buffers.normal,
    resolvedSize,
    THREE.NoColorSpace,
    maxAnisotropy,
    repeatX,
    repeatY
  );
  const orm = createConfiguredDataTexture(
    buffers.orm,
    resolvedSize,
    THREE.NoColorSpace,
    maxAnisotropy,
    repeatX,
    repeatY
  );
  const clearcoatNormal = createConfiguredDataTexture(
    buffers.clearcoatNormal,
    resolvedSize,
    THREE.NoColorSpace,
    maxAnisotropy,
    repeatX,
    repeatY
  );

  return {
    kind,
    size: resolvedSize,
    albedo,
    normal,
    orm,
    clearcoatNormal,
    dispose(): void {
      albedo.dispose();
      normal.dispose();
      orm.dispose();
      clearcoatNormal.dispose();
    },
  };
}

interface MaterialPbrBinding {
  key: keyof StudioMaterialLibrary;
  setId: string;
  useAlbedo?: boolean;
  useMetalnessMap?: boolean;
  useClearcoatNormal?: boolean;
  normalScale: number;
  clearcoatNormalScale?: number;
  aoMapIntensity: number;
}

interface SharedSetRequest {
  id: string;
  kind: PbrMaterialKind;
  repeatX: number;
  repeatY: number;
  seed: number;
}

const SHARED_PBR_SET_SPECS: SharedSetRequest[] = [
  { id: 'carbon_twill_4x4', kind: 'carbon_twill', repeatX: 4, repeatY: 4, seed: 101 },
  { id: 'carbon_ud_3x3', kind: 'carbon_ud', repeatX: 3, repeatY: 3, seed: 102 },
  { id: 'cnc_billet_3x3', kind: 'cnc_billet', repeatX: 3, repeatY: 3, seed: 103 },
  { id: 'brushed_alloy_3x3', kind: 'brushed_alloy', repeatX: 3, repeatY: 3, seed: 104 },
  { id: 'brushed_alloy_4x4', kind: 'brushed_alloy', repeatX: 4, repeatY: 4, seed: 105 },
  { id: 'powder_coat_3x3', kind: 'powder_coat', repeatX: 3, repeatY: 3, seed: 106 },
  { id: 'tire_rubber_6x2', kind: 'tire_rubber', repeatX: 6, repeatY: 2, seed: 107 },
  { id: 'leather_stitch_3x3', kind: 'leather_stitch', repeatX: 3, repeatY: 3, seed: 108 },
  { id: 'diamond_knurl_4x2', kind: 'diamond_knurl', repeatX: 4, repeatY: 2, seed: 109 },
];

const MATERIAL_PBR_BINDINGS: MaterialPbrBinding[] = [
  {
    key: 'carbonTwill',
    setId: 'carbon_twill_4x4',
    useAlbedo: true,
    useMetalnessMap: true,
    useClearcoatNormal: true,
    normalScale: 0.22,
    clearcoatNormalScale: 0.04,
    aoMapIntensity: 0.28,
  },
  {
    key: 'udCarbon',
    setId: 'carbon_ud_3x3',
    useAlbedo: true,
    useMetalnessMap: true,
    useClearcoatNormal: true,
    normalScale: 0.1,
    clearcoatNormalScale: 0.03,
    aoMapIntensity: 0.22,
  },
  {
    key: 'cncBillet',
    setId: 'cnc_billet_3x3',
    useMetalnessMap: true,
    normalScale: 0.1,
    aoMapIntensity: 0.18,
  },
  {
    key: 'silverAluminum',
    setId: 'brushed_alloy_3x3',
    useMetalnessMap: true,
    normalScale: 0.12,
    aoMapIntensity: 0.18,
  },
  {
    key: 'anodizedGunmetal',
    setId: 'brushed_alloy_3x3',
    useMetalnessMap: true,
    normalScale: 0.12,
    aoMapIntensity: 0.2,
  },
  {
    key: 'steel',
    setId: 'brushed_alloy_4x4',
    useMetalnessMap: true,
    normalScale: 0.12,
    aoMapIntensity: 0.18,
  },
  {
    key: 'frameBlack',
    setId: 'powder_coat_3x3',
    normalScale: 0.08,
    aoMapIntensity: 0.2,
  },
  {
    key: 'candyRed',
    setId: 'powder_coat_3x3',
    useClearcoatNormal: true,
    normalScale: 0.05,
    clearcoatNormalScale: 0.03,
    aoMapIntensity: 0.12,
  },
  {
    key: 'pearlShellWhite',
    setId: 'powder_coat_3x3',
    useClearcoatNormal: true,
    normalScale: 0.06,
    clearcoatNormalScale: 0.03,
    aoMapIntensity: 0.12,
  },
  {
    key: 'satinFairingWhite',
    setId: 'powder_coat_3x3',
    useClearcoatNormal: true,
    normalScale: 0.07,
    clearcoatNormalScale: 0.03,
    aoMapIntensity: 0.14,
  },
  {
    key: 'limeAnodized',
    setId: 'powder_coat_3x3',
    useClearcoatNormal: true,
    normalScale: 0.06,
    clearcoatNormalScale: 0.03,
    aoMapIntensity: 0.14,
  },
  {
    key: 'tireRubber',
    setId: 'tire_rubber_6x2',
    normalScale: 0.3,
    aoMapIntensity: 0.32,
  },
  {
    key: 'seatLeather',
    setId: 'leather_stitch_3x3',
    normalScale: 0.14,
    aoMapIntensity: 0.22,
  },
  {
    key: 'stitchLeather',
    setId: 'leather_stitch_3x3',
    normalScale: 0.16,
    aoMapIntensity: 0.24,
  },
  {
    key: 'knurledGrip',
    setId: 'diamond_knurl_4x2',
    normalScale: 0.32,
    aoMapIntensity: 0.3,
  },
];

function collectPipelineTextures(materials: StudioMaterialLibrary): Set<THREE.Texture> {
  const prev = new Set<THREE.Texture>();
  const inspect = (tex: THREE.Texture | null | undefined) => {
    if (tex && tex.userData?.isPbrPipelineTexture) {
      prev.add(tex);
    }
  };
  for (const mat of Object.values(materials)) {
    inspect(mat.map);
    inspect(mat.normalMap);
    inspect(mat.roughnessMap);
    inspect(mat.metalnessMap);
    inspect(mat.aoMap);
    if ('clearcoatNormalMap' in mat) {
      inspect((mat as THREE.MeshPhysicalMaterial).clearcoatNormalMap);
    }
  }
  return prev;
}

/**
 * Attaches multi-channel procedural PBR DataTexture sets (`normalMap`, packed `ORM`,
 * `clearcoatNormalMap`, and carbon `albedo`) across the 15 hero studio materials.
 */
export function applyPbrTexturePipeline(
  materials: StudioMaterialLibrary,
  maxAnisotropy: number,
  sizePx?: number
): void {
  const resolvedSize = sizePx ?? (isSparkyWasmReady() ? 512 : 128);
  const previousTextures = collectPipelineTextures(materials);

  const sets = new Map<string, PbrThreeTextureSet>();
  for (const spec of SHARED_PBR_SET_SPECS) {
    sets.set(
      spec.id,
      buildPbrThreeTextureSet(
        spec.kind,
        maxAnisotropy,
        resolvedSize,
        spec.repeatX,
        spec.repeatY,
        spec.seed
      )
    );
  }

  // Track which newly minted DataTextures are actually referenced by a material so unused channels
  // (e.g., unused albedo on tinted metals) are disposed cleanly without leaking GPU textures.
  const boundTextures = new Set<THREE.Texture>();

  for (const binding of MATERIAL_PBR_BINDINGS) {
    const mat = materials[binding.key];
    const set = sets.get(binding.setId);
    if (!mat || !set) continue;

    if (binding.useAlbedo) {
      mat.map = set.albedo;
      boundTextures.add(set.albedo);
    }

    mat.normalMap = set.normal;
    mat.normalScale.set(binding.normalScale, binding.normalScale);
    boundTextures.add(set.normal);

    mat.roughnessMap = set.orm;
    mat.aoMap = set.orm;
    mat.aoMapIntensity = binding.aoMapIntensity;
    boundTextures.add(set.orm);

    if (binding.useMetalnessMap) {
      mat.metalnessMap = set.orm;
    }

    if (binding.useClearcoatNormal && 'clearcoatNormalMap' in mat) {
      const phys = mat as THREE.MeshPhysicalMaterial;
      phys.clearcoatNormalMap = set.clearcoatNormal;
      const ccScale = binding.clearcoatNormalScale ?? 0.12;
      phys.clearcoatNormalScale.set(ccScale, ccScale);
      boundTextures.add(set.clearcoatNormal);
    }

    // Clear legacy single-channel bumpMap when superseded by a real tangent-space normalMap
    mat.bumpMap = null;
    mat.userData.sparkyPbrKind = set.kind;
    mat.userData.sparkyPbrSizePx = set.size;
    mat.needsUpdate = true;
  }

  // Dispose any unreferenced channels from the freshly minted sets (e.g., tinted metal albedos)
  for (const set of sets.values()) {
    for (const tex of [set.albedo, set.normal, set.orm, set.clearcoatNormal]) {
      if (!boundTextures.has(tex)) {
        tex.dispose();
      }
    }
  }

  // Dispose all superseded previous pipeline DataTextures cleanly
  for (const oldTex of previousTextures) {
    if (!boundTextures.has(oldTex)) {
      oldTex.dispose();
    }
  }
}

/**
 * Re-bakes and hot-swaps high-resolution Rust/WASM multi-channel PBR maps onto an already-live
 * `StudioMaterialLibrary` once `initSparkyWasm()` resolves, cleanly disposing prior DataTextures.
 */
export function upgradeMaterialsWithWasmPbr(
  materials: StudioMaterialLibrary,
  maxAnisotropy: number,
  sizePx = 512
): void {
  applyPbrTexturePipeline(materials, maxAnisotropy, sizePx);
}
