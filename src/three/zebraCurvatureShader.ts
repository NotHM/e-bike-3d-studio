import * as THREE from 'three';

export interface ZebraCurvatureOptions {
  /** Number of zebra reflection bands across the hemisphere (default 14.0) */
  stripeFrequency?: number;
  /** Subtle diagonal stripe tilt along world +X (default 0.35) */
  tiltX?: number;
  /** Stripe contrast 0..1 (default 0.94) */
  contrast?: number;
  /** Render double-sided for thin open shells & fairings (default true) */
  doubleSided?: boolean;
}

const ZEBRA_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vec4 localPos = vec4(position, 1.0);
    vec3 localNormal = normal;
    #ifdef USE_INSTANCING
      localPos = instanceMatrix * localPos;
      localNormal = mat3(instanceMatrix) * localNormal;
    #endif
    vec4 wp = modelMatrix * localPos;
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * localNormal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const ZEBRA_FRAGMENT_SHADER = /* glsl */ `
  uniform float uStripeFreq;
  uniform float uTiltX;
  uniform float uContrast;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vec3 N = normalize(vWorldNormal);
    if (!gl_FrontFacing) N = -N;

    vec3 V = normalize(vWorldPos - cameraPosition);
    vec3 R = reflect(V, N);

    // Project reflected ray onto tilted elevation axis so horizontal & vertical G1/G2 seams pop
    float band = (R.y + R.x * uTiltX) * uStripeFreq;
    float fw = max(fwidth(band), 0.0015);
    float wave = sin(band * 3.14159265);
    float stripe = smoothstep(-fw * 1.35, fw * 1.35, wave);

    // Fresnel grazing boost accentuates inflection lines and tangent-continuity kinks
    float fresnel = pow(1.0 - clamp(abs(dot(-V, N)), 0.0, 1.0), 2.4);

    vec3 darkBand = vec3(0.055, 0.068, 0.088);
    vec3 lightBand = vec3(0.93, 0.95, 0.98);
    vec3 col = mix(darkBand, lightBand, mix(0.5, stripe, uContrast));
    col += vec3(0.09, 0.13, 0.17) * fresnel;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const SKIP_HELPER_NAME_RE =
  /volumetric|headlight_cone|light_shaft|engineering_overlays|studio_floor|studio_reflective_floor|contact_shadow|grid|reflector|cad_dim|reticle/i;

function isTransparentGlassOrHelperMaterial(mat: THREE.Material | THREE.Material[]): boolean {
  const checkOne = (m: THREE.Material): boolean => {
    if (m instanceof THREE.ShaderMaterial && m.blending === THREE.AdditiveBlending) return true;
    if (m.transparent && m.opacity < 0.55) return true;
    return false;
  };
  if (Array.isArray(mat)) {
    return mat.length > 0 && mat.every(checkOne);
  }
  return checkOne(mat);
}

function shouldSkipZebra(mesh: THREE.Mesh): boolean {
  let cur: THREE.Object3D | null = mesh;
  while (cur) {
    if (
      cur.userData?.skipZebra === true ||
      cur.userData?.isEngineeringOverlay === true ||
      cur.userData?.isVolumetricLight === true ||
      SKIP_HELPER_NAME_RE.test(cur.name)
    ) {
      return true;
    }
    cur = cur.parent;
  }

  if (mesh.material && isTransparentGlassOrHelperMaterial(mesh.material)) {
    return true;
  }
  return false;
}

/**
 * Automotive / Class-A CAD Zebra reflection stripe shader overlay for inspecting
 * G0 / G1 / G2 / G3 surface continuity and inflection seams across bikes and shells.
 * Losslessly caches and restores original per-mesh materials via a WeakMap.
 */
export class ZebraCurvatureRig {
  public readonly material: THREE.ShaderMaterial;

  private readonly originalMaterials = new WeakMap<
    THREE.Mesh,
    THREE.Material | THREE.Material[]
  >();
  private readonly trackedMeshes = new Set<THREE.Mesh>();
  private enabled = false;

  constructor(opts?: ZebraCurvatureOptions) {
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uStripeFreq: { value: opts?.stripeFrequency ?? 14.0 },
        uTiltX: { value: opts?.tiltX ?? 0.35 },
        uContrast: { value: opts?.contrast ?? 0.94 },
      },
      vertexShader: ZEBRA_VERTEX_SHADER,
      fragmentShader: ZEBRA_FRAGMENT_SHADER,
      side: opts?.doubleSided === false ? THREE.FrontSide : THREE.DoubleSide,
      toneMapped: false,
    });
    this.material.name = 'sparky_zebra_curvature_shader';
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setStripeFrequency(freq: number): void {
    this.material.uniforms.uStripeFreq.value = Math.max(2, Math.min(48, freq));
  }

  public setEnabled(root: THREE.Object3D, enabled: boolean): void {
    this.enabled = enabled;
    if (enabled) {
      this.applyToTree(root);
    } else {
      this.restoreTree(root);
    }
  }

  /**
   * Call after swapping bike models or toggling shells while Zebra mode is active so
   * newly built meshes immediately adopt the Zebra shader without losing material restoration.
   */
  public reapplyIfEnabled(root: THREE.Object3D): void {
    if (!this.enabled) return;
    // Prune detached meshes from prior builds cleanly before applying to the new root
    for (const mesh of Array.from(this.trackedMeshes)) {
      if (!isDescendantOf(mesh, root)) {
        const orig = this.originalMaterials.get(mesh);
        if (orig) {
          mesh.material = orig;
          this.originalMaterials.delete(mesh);
        }
        this.trackedMeshes.delete(mesh);
      }
    }
    this.applyToTree(root);
  }

  private applyToTree(root: THREE.Object3D): void {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      // Already Zebra-shaded — keep original cache intact (idempotent!)
      if (this.originalMaterials.has(mesh)) {
        mesh.material = this.material;
        this.trackedMeshes.add(mesh);
        return;
      }
      if (shouldSkipZebra(mesh)) return;

      this.originalMaterials.set(mesh, mesh.material);
      this.trackedMeshes.add(mesh);
      mesh.material = this.material;
    });
  }

  private restoreTree(root: THREE.Object3D): void {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const orig = this.originalMaterials.get(mesh);
      if (orig !== undefined) {
        mesh.material = orig;
        this.originalMaterials.delete(mesh);
        this.trackedMeshes.delete(mesh);
      }
    });
    // Also restore any remaining tracked meshes outside `root`
    for (const mesh of Array.from(this.trackedMeshes)) {
      const orig = this.originalMaterials.get(mesh);
      if (orig !== undefined) {
        mesh.material = orig;
        this.originalMaterials.delete(mesh);
      }
      this.trackedMeshes.delete(mesh);
    }
  }

  public dispose(): void {
    for (const mesh of Array.from(this.trackedMeshes)) {
      const orig = this.originalMaterials.get(mesh);
      if (orig !== undefined) {
        mesh.material = orig;
        this.originalMaterials.delete(mesh);
      }
    }
    this.trackedMeshes.clear();
    this.enabled = false;
    this.material.dispose();
  }
}

function isDescendantOf(node: THREE.Object3D, ancestor: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = node;
  while (cur) {
    if (cur === ancestor) return true;
    cur = cur.parent;
  }
  return false;
}
