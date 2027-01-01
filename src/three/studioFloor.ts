import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { RenderQualityTier } from '../types/studio';

export interface StudioReflectiveFloorOptions {
  radius?: number;
  quality?: RenderQualityTier;
  isSoftwareGl?: boolean;
}

const DARK_BG_HEX = 0x0e1015;
const DARK_FLOOR_HEX = 0x13161c;
const BRIGHT_BG_HEX = 0xe2e8f0;
const BRIGHT_FLOOR_HEX = 0xcbd5e1;

function createContactShadowTexture(): THREE.CanvasTexture | THREE.DataTexture {
  if (typeof document === 'undefined') {
    const data = new Uint8Array([0, 0, 0, 0]);
    const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    tex.needsUpdate = true;
    return tex;
  }
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      size * 0.05,
      size * 0.5,
      size * 0.5,
      size * 0.5
    );
    grad.addColorStop(0, 'rgba(0,0,0,0.88)');
    grad.addColorStop(0.45, 'rgba(0,0,0,0.44)');
    grad.addColorStop(0.78, 'rgba(0,0,0,0.12)');
    grad.addColorStop(1, 'rgba(0,0,0,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Custom GLSL shader for Reflector combining:
 *  - 5-tap micro-roughness blur simulating satin architectural epoxy showroom concrete
 *  - Schlick Fresnel grazing angle reflection falloff
 *  - Center showroom spotlight sheen
 *  - Smooth radial fade into studio cyclorama background (zero hard disc boundary)
 */
const EPOXY_REFLECTOR_SHADER = {
  name: 'SparkyEpoxyReflectorShader',
  uniforms: {
    color: { value: new THREE.Color(DARK_FLOOR_HEX) },
    tDiffuse: { value: null as THREE.Texture | null },
    textureMatrix: { value: new THREE.Matrix4() },
    uBgColor: { value: new THREE.Color(DARK_BG_HEX) },
    uReflectStrength: { value: 0.42 },
    uBlurStep: { value: 0.0034 },
    uRadius: { value: 10.0 },
    uBright: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vWorldPos;

    #include <common>
    #include <logdepthbuf_pars_vertex>

    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPos = worldPosition.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
      #include <logdepthbuf_vertex>
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform vec3 uBgColor;
    uniform float uReflectStrength;
    uniform float uBlurStep;
    uniform float uRadius;
    uniform float uBright;

    varying vec4 vUv;
    varying vec3 vWorldPos;

    #include <logdepthbuf_pars_fragment>

    vec3 sampleBlurredReflection(vec4 projCoord, float blur) {
      vec2 uv = projCoord.xy / max(0.0001, projCoord.w);
      vec2 c0 = clamp(uv, 0.002, 0.998);
      vec2 o1 = clamp(uv + vec2( blur,  blur), 0.002, 0.998);
      vec2 o2 = clamp(uv + vec2(-blur,  blur), 0.002, 0.998);
      vec2 o3 = clamp(uv + vec2( blur, -blur), 0.002, 0.998);
      vec2 o4 = clamp(uv + vec2(-blur, -blur), 0.002, 0.998);

      vec3 acc = texture2D(tDiffuse, c0).rgb * 0.36;
      acc += texture2D(tDiffuse, o1).rgb * 0.16;
      acc += texture2D(tDiffuse, o2).rgb * 0.16;
      acc += texture2D(tDiffuse, o3).rgb * 0.16;
      acc += texture2D(tDiffuse, o4).rgb * 0.16;
      return acc;
    }

    void main() {
      #include <logdepthbuf_fragment>

      float dist = length(vWorldPos.xz);
      float radialFade = 1.0 - smoothstep(uRadius * 0.34, uRadius * 0.94, dist);

      // View-dependent Schlick Fresnel curve for realistic grazing epoxy reflection
      vec3 viewDir = normalize(cameraPosition - vWorldPos);
      float ndotv = clamp(viewDir.y, 0.0, 1.0);
      float fresnel = mix(0.22, 1.0, pow(1.0 - ndotv, 2.8));

      // Slight radial blur growth further from bike centerline
      float blur = uBlurStep * (1.0 + dist * 0.18);
      vec3 refl = sampleBlurredReflection(vUv, blur);

      // Subtle architectural showroom pool highlight directly beneath the vehicle
      float pool = exp(-dist * dist * 0.18);
      vec3 epoxyBase = color * mix(0.92, 1.16, pool * (1.0 - uBright * 0.55));

      float mixAmt = clamp(uReflectStrength * fresnel * radialFade, 0.0, 0.72);
      vec3 surfaceCol = mix(epoxyBase, refl, mixAmt);

      // Seamless cyclorama edge blend into scene background/fog
      vec3 finalCol = mix(uBgColor, surfaceCol, radialFade);

      gl_FragColor = vec4(finalCol, 1.0);

      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

/**
 * Architectural reflective epoxy studio floor with 5-tap micro-roughness planar reflection,
 * Schlick Fresnel falloff, PCF shadow receiver, anti-aliased fading CAD grid, soft contact
 * shadow disc, and zero-cost matte fallback in performance / software-WebGL mode.
 */
export class StudioReflectiveFloor {
  public readonly group = new THREE.Group();

  private readonly radius: number;
  private readonly isSoftwareGl: boolean;
  private quality: RenderQualityTier;
  private reflectionsEnabled: boolean;
  private brightMode = false;
  private viewportW = 1280;
  private viewportH = 720;

  private reflector: Reflector | null = null;
  private reflectorGeo: THREE.CircleGeometry | null = null;
  private matteMesh: THREE.Mesh;
  private matteMat: THREE.MeshStandardMaterial;
  private shadowReceiverMesh: THREE.Mesh;
  private shadowReceiverMat: THREE.ShadowMaterial;
  private gridMesh: THREE.Mesh;
  private gridMat: THREE.ShaderMaterial;
  private contactDisc: THREE.Mesh;
  private contactShadowTex: THREE.Texture;
  private contactShadowMat: THREE.MeshBasicMaterial;

  constructor(opts: StudioReflectiveFloorOptions = {}) {
    this.radius = opts.radius ?? 10;
    this.quality = opts.quality ?? 'balanced';
    this.isSoftwareGl = Boolean(opts.isSoftwareGl);
    this.reflectionsEnabled = !this.isSoftwareGl && this.quality !== 'performance';

    this.group.name = 'studio_reflective_floor';

    // 1. Matte fallback floor (y = -0.001 with polygonOffset so tires at y = 0.000 never Z-fight)
    const fallbackGeo = new THREE.CircleGeometry(this.radius, 64);
    this.matteMat = new THREE.MeshStandardMaterial({
      color: DARK_FLOOR_HEX,
      roughness: 0.84,
      metalness: 0.14,
      polygonOffset: true,
      polygonOffsetFactor: 2,
      polygonOffsetUnits: 2,
    });
    this.matteMesh = new THREE.Mesh(fallbackGeo, this.matteMat);
    this.matteMesh.rotation.x = -Math.PI / 2;
    this.matteMesh.position.y = -0.001;
    this.matteMesh.receiveShadow = true;
    this.matteMesh.name = 'studio_floor_matte';
    this.group.add(this.matteMesh);

    // 2. Planar Reflector (created only when hardware WebGL is available)
    if (!this.isSoftwareGl) {
      this.reflectorGeo = new THREE.CircleGeometry(this.radius, 72);
      const texW = this.computeReflectorTexSize(this.viewportW);
      const texH = this.computeReflectorTexSize(this.viewportH);
      this.reflector = new Reflector(this.reflectorGeo, {
        clipBias: 0.0025,
        textureWidth: texW,
        textureHeight: texH,
        color: DARK_FLOOR_HEX,
        shader: EPOXY_REFLECTOR_SHADER,
        multisample: this.quality === 'ultra' ? 4 : 2,
      });
      this.reflector.rotation.x = -Math.PI / 2;
      this.reflector.position.y = -0.001;
      this.reflector.name = 'studio_floor_reflector';
      const rMat = this.reflector.material as THREE.ShaderMaterial;
      rMat.polygonOffset = true;
      rMat.polygonOffsetFactor = 2;
      rMat.polygonOffsetUnits = 2;
      if (rMat.uniforms.uRadius) rMat.uniforms.uRadius.value = this.radius;
      this.group.add(this.reflector);
    }

    // 3. Dedicated transparent PCF shadow receiver layered cleanly atop reflector (y = 0.0002)
    this.shadowReceiverMat = new THREE.ShadowMaterial({
      color: 0x020617,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.shadowReceiverMesh = new THREE.Mesh(
      new THREE.CircleGeometry(this.radius * 0.72, 48),
      this.shadowReceiverMat
    );
    this.shadowReceiverMesh.rotation.x = -Math.PI / 2;
    this.shadowReceiverMesh.position.y = 0.0002;
    this.shadowReceiverMesh.receiveShadow = true;
    this.shadowReceiverMesh.name = 'studio_floor_shadow_receiver';
    this.group.add(this.shadowReceiverMesh);

    // 4. Anti-aliased radial-fading CAD epoxy studio grid (y = 0.0012, single draw call)
    this.gridMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uMajorColor: { value: new THREE.Color(0x334155) },
        uMinorColor: { value: new THREE.Color(0x1e293b) },
        uOpacity: { value: 0.28 },
        uFadeRadius: { value: Math.min(5.2, this.radius * 0.52) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uMajorColor;
        uniform vec3 uMinorColor;
        uniform float uOpacity;
        uniform float uFadeRadius;
        varying vec3 vWorldPos;

        float gridFactor(vec2 coord, float stepSize, float lineWidth) {
          vec2 p = coord / stepSize;
          vec2 grid = abs(fract(p - 0.5) - 0.5) / max(fwidth(p), vec2(0.0005));
          float line = min(grid.x, grid.y);
          return 1.0 - clamp(line / lineWidth, 0.0, 1.0);
        }

        void main() {
          float dist = length(vWorldPos.xz);
          float fade = 1.0 - smoothstep(uFadeRadius * 0.35, uFadeRadius, dist);
          if (fade <= 0.001) discard;

          float major = gridFactor(vWorldPos.xz, 0.5, 1.15);
          float minor = gridFactor(vWorldPos.xz, 0.1, 0.85) * 0.42;
          float g = max(major, minor);
          if (g <= 0.01) discard;

          vec3 col = mix(uMinorColor, uMajorColor, major);
          gl_FragColor = vec4(col, g * uOpacity * fade);
        }
      `,
    });
    this.gridMesh = new THREE.Mesh(
      new THREE.CircleGeometry(Math.min(5.6, this.radius * 0.56), 64),
      this.gridMat
    );
    this.gridMesh.rotation.x = -Math.PI / 2;
    this.gridMesh.position.y = 0.0012;
    this.gridMesh.name = 'studio_floor_grid';
    this.group.add(this.gridMesh);

    // 5. Soft radial contact shadow disc directly under vehicle wheelbase (y = 0.0022)
    this.contactShadowTex = createContactShadowTexture();
    this.contactShadowMat = new THREE.MeshBasicMaterial({
      map: this.contactShadowTex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    this.contactDisc = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), this.contactShadowMat);
    this.contactDisc.rotation.x = -Math.PI / 2;
    this.contactDisc.position.y = 0.0022;
    this.contactDisc.name = 'studio_floor_contact_shadow';
    this.group.add(this.contactDisc);

    this.tagNonSolid(this.group);
    this.syncVisualState();
  }

  private tagNonSolid(root: THREE.Object3D): void {
    root.traverse((obj) => {
      obj.userData.isNonSolidHelper = true;
    });
  }

  private computeReflectorTexSize(dim: number): number {
    const scale = this.quality === 'ultra' ? 0.72 : 0.48;
    const minPx = this.quality === 'ultra' ? 512 : 384;
    const maxPx = this.quality === 'ultra' ? 1440 : 960;
    return Math.max(minPx, Math.min(maxPx, Math.round(dim * scale)));
  }

  private syncVisualState(): void {
    const useReflector =
      Boolean(this.reflector) &&
      !this.isSoftwareGl &&
      this.reflectionsEnabled &&
      this.quality !== 'performance';

    if (this.reflector) {
      this.reflector.visible = useReflector;
      const rMat = this.reflector.material as THREE.ShaderMaterial;
      const baseStrength = this.quality === 'ultra' ? 0.52 : 0.4;
      rMat.uniforms.uReflectStrength.value = this.brightMode ? baseStrength * 0.62 : baseStrength;
      rMat.uniforms.uBlurStep.value = this.quality === 'ultra' ? 0.0028 : 0.0038;
      rMat.uniforms.color.value.setHex(this.brightMode ? BRIGHT_FLOOR_HEX : DARK_FLOOR_HEX);
      rMat.uniforms.uBgColor.value.setHex(this.brightMode ? BRIGHT_BG_HEX : DARK_BG_HEX);
      rMat.uniforms.uBright.value = this.brightMode ? 1.0 : 0.0;
    }

    this.matteMesh.visible = !useReflector;
    this.matteMat.color.setHex(this.brightMode ? BRIGHT_FLOOR_HEX : DARK_FLOOR_HEX);

    // Shadow receiver only needed when Reflector is active (matteMesh already receives shadows)
    this.shadowReceiverMesh.visible = useReflector;
    this.shadowReceiverMat.opacity = this.brightMode ? 0.24 : 0.42;

    // Tune CAD grid & contact shadow for bright/dark modes
    this.gridMat.uniforms.uMajorColor.value.setHex(this.brightMode ? 0x64748b : 0x334155);
    this.gridMat.uniforms.uMinorColor.value.setHex(this.brightMode ? 0x94a3b8 : 0x1e293b);
    this.gridMat.uniforms.uOpacity.value = this.brightMode ? 0.2 : 0.28;
    this.contactShadowMat.opacity = this.brightMode ? 0.34 : 0.52;
  }

  public setQuality(quality: RenderQualityTier, reflectionsEnabled: boolean): void {
    this.quality = quality;
    this.reflectionsEnabled = reflectionsEnabled;
    if (this.reflector && !this.isSoftwareGl) {
      this.reflector
        .getRenderTarget()
        .setSize(
          this.computeReflectorTexSize(this.viewportW),
          this.computeReflectorTexSize(this.viewportH)
        );
    }
    this.syncVisualState();
  }

  public setBrightMode(bright: boolean): void {
    if (this.brightMode === bright) return;
    this.brightMode = bright;
    this.syncVisualState();
  }

  public setSize(width: number, height: number): void {
    this.viewportW = Math.max(1, width);
    this.viewportH = Math.max(1, height);
    if (this.reflector && !this.isSoftwareGl) {
      this.reflector
        .getRenderTarget()
        .setSize(
          this.computeReflectorTexSize(this.viewportW),
          this.computeReflectorTexSize(this.viewportH)
        );
    }
  }

  public setContactShadowPosition(x: number, z: number, scaleX = 1, scaleZ = 1): void {
    this.contactDisc.position.set(x, 0.0022, z);
    this.contactDisc.scale.set(Math.max(0.25, scaleX), Math.max(0.25, scaleZ), 1);
  }

  public dispose(): void {
    if (this.reflector) {
      this.reflector.dispose();
      this.reflector = null;
    }
    this.reflectorGeo?.dispose();
    this.matteMesh.geometry.dispose();
    this.matteMat.dispose();
    this.shadowReceiverMesh.geometry.dispose();
    this.shadowReceiverMat.dispose();
    this.gridMesh.geometry.dispose();
    this.gridMat.dispose();
    this.contactDisc.geometry.dispose();
    this.contactShadowMat.dispose();
    this.contactShadowTex.dispose();
  }
}
