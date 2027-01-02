import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { RenderQualityTier } from '../types/studio';

export interface StudioReflectiveFloorOptions {
  radius?: number;
  quality?: RenderQualityTier;
  isSoftwareGl?: boolean;
}

// Clean architectural neutral dark-slate studio cyclorama (high silhouette contrast for dark carbon bikes)
const DARK_BG_HEX = 0x0e1015;
const DARK_FLOOR_CENTER_HEX = 0x262b33;
const DARK_FLOOR_EDGE_HEX = 0x171a20;
const BRIGHT_BG_HEX = 0xe2e8f0;
const BRIGHT_FLOOR_CENTER_HEX = 0xdbe2ec;
const BRIGHT_FLOOR_EDGE_HEX = 0xcbd5e1;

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
      size * 0.04,
      size * 0.5,
      size * 0.5,
      size * 0.5
    );
    grad.addColorStop(0, 'rgba(0,0,0,0.78)');
    grad.addColorStop(0.42, 'rgba(0,0,0,0.36)');
    grad.addColorStop(0.76, 'rgba(0,0,0,0.10)');
    grad.addColorStop(1, 'rgba(0,0,0,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Refined matte-satin architectural wind-tunnel studio floor shader:
 *  - Neutral dark-slate `#262b33` center gently vignetting to `#171a20` and seamless cyclorama edge
 *  - 9-tap wide frosted blur simulating brushed matte concrete / wind-tunnel flooring (NOT a black mirror!)
 *  - Ultra-restrained Schlick Fresnel reflection (`~0.08–0.12` max) preserving dark-bike readability
 */
const EPOXY_REFLECTOR_SHADER = {
  name: 'SparkyEpoxyReflectorShader',
  uniforms: {
    color: { value: new THREE.Color(DARK_FLOOR_CENTER_HEX) },
    uEdgeColor: { value: new THREE.Color(DARK_FLOOR_EDGE_HEX) },
    tDiffuse: { value: null as THREE.Texture | null },
    textureMatrix: { value: new THREE.Matrix4() },
    uBgColor: { value: new THREE.Color(DARK_BG_HEX) },
    uReflectStrength: { value: 0.1 },
    uBlurStep: { value: 0.0082 },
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
    uniform vec3 uEdgeColor;
    uniform sampler2D tDiffuse;
    uniform vec3 uBgColor;
    uniform float uReflectStrength;
    uniform float uBlurStep;
    uniform float uRadius;
    uniform float uBright;

    varying vec4 vUv;
    varying vec3 vWorldPos;

    #include <logdepthbuf_pars_fragment>

    vec3 sampleSoftMatteReflection(vec4 projCoord, float blur) {
      vec2 uv = projCoord.xy / max(0.0001, projCoord.w);
      vec2 c0 = clamp(uv, 0.003, 0.997);
      float d = blur * 0.72;
      vec3 acc = texture2D(tDiffuse, c0).rgb * 0.20;
      acc += texture2D(tDiffuse, clamp(uv + vec2( blur,  0.0), 0.003, 0.997)).rgb * 0.11;
      acc += texture2D(tDiffuse, clamp(uv + vec2(-blur,  0.0), 0.003, 0.997)).rgb * 0.11;
      acc += texture2D(tDiffuse, clamp(uv + vec2( 0.0,  blur), 0.003, 0.997)).rgb * 0.11;
      acc += texture2D(tDiffuse, clamp(uv + vec2( 0.0, -blur), 0.003, 0.997)).rgb * 0.11;
      acc += texture2D(tDiffuse, clamp(uv + vec2( d,  d), 0.003, 0.997)).rgb * 0.09;
      acc += texture2D(tDiffuse, clamp(uv + vec2(-d,  d), 0.003, 0.997)).rgb * 0.09;
      acc += texture2D(tDiffuse, clamp(uv + vec2( d, -d), 0.003, 0.997)).rgb * 0.09;
      acc += texture2D(tDiffuse, clamp(uv + vec2(-d, -d), 0.003, 0.997)).rgb * 0.09;
      return acc;
    }

    void main() {
      #include <logdepthbuf_fragment>

      float dist = length(vWorldPos.xz);
      float vignette = smoothstep(0.0, uRadius * 0.68, dist);
      float radialFade = 1.0 - smoothstep(uRadius * 0.42, uRadius * 0.96, dist);

      // Gentle grazing Fresnel falloff capped tightly so floor stays matte-satin concrete
      vec3 viewDir = normalize(cameraPosition - vWorldPos);
      float ndotv = clamp(viewDir.y, 0.0, 1.0);
      float fresnel = mix(0.35, 1.0, pow(1.0 - ndotv, 3.0));

      float blur = uBlurStep * (1.0 + dist * 0.28);
      vec3 refl = sampleSoftMatteReflection(vUv, blur);

      // Clean architectural neutral slate studio floor vignette (#262b33 -> #171a20)
      vec3 floorBase = mix(color, uEdgeColor, vignette);

      // Subtle soft reflection only near the vehicle footprint (<= 13% max)
      float reflFade = 1.0 - smoothstep(uRadius * 0.16, uRadius * 0.58, dist);
      float mixAmt = clamp(uReflectStrength * fresnel * reflFade, 0.0, 0.13);
      vec3 surfaceCol = mix(floorBase, refl, mixAmt);

      // Seamless outer fade into studio cyclorama background
      vec3 finalCol = mix(uBgColor, surfaceCol, radialFade);

      gl_FragColor = vec4(finalCol, 1.0);

      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

/**
 * Architectural neutral dark-slate matte studio floor with subtle hairline CAD grid,
 * ultra-soft low-opacity frosted Fresnel bounce (`<= 0.12`), PCF shadow receiver,
 * grounded contact shadow disc, and zero-cost matte fallback in performance / software mode.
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

    // 1. Matte neutral dark-slate studio floor (y = -0.001 w/ polygonOffset so tires at y = 0 never Z-fight)
    const fallbackGeo = new THREE.CircleGeometry(this.radius, 64);
    this.matteMat = new THREE.MeshStandardMaterial({
      color: DARK_FLOOR_CENTER_HEX,
      roughness: 0.94,
      metalness: 0.04,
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

    // 2. Subtle frosted satin Reflector (hardware WebGL only; ultra-low reflection strength)
    if (!this.isSoftwareGl) {
      this.reflectorGeo = new THREE.CircleGeometry(this.radius, 72);
      const texW = this.computeReflectorTexSize(this.viewportW);
      const texH = this.computeReflectorTexSize(this.viewportH);
      this.reflector = new Reflector(this.reflectorGeo, {
        clipBias: 0.0025,
        textureWidth: texW,
        textureHeight: texH,
        color: DARK_FLOOR_CENTER_HEX,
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
      color: 0x05070c,
      opacity: 0.34,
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

    // 4. Crisp subtle hairline CAD studio grid (y = 0.0012, single draw call)
    this.gridMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uMajorColor: { value: new THREE.Color(0x475569) },
        uMinorColor: { value: new THREE.Color(0x334155) },
        uOpacity: { value: 0.22 },
        uFadeRadius: { value: Math.min(5.6, this.radius * 0.56) },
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
          float fade = 1.0 - smoothstep(uFadeRadius * 0.32, uFadeRadius, dist);
          if (fade <= 0.001) discard;

          float major = gridFactor(vWorldPos.xz, 0.5, 1.05);
          float minor = gridFactor(vWorldPos.xz, 0.1, 0.78) * 0.34;
          float g = max(major, minor);
          if (g <= 0.01) discard;

          vec3 col = mix(uMinorColor, uMajorColor, major);
          gl_FragColor = vec4(col, g * uOpacity * fade);
        }
      `,
    });
    this.gridMesh = new THREE.Mesh(
      new THREE.CircleGeometry(Math.min(5.8, this.radius * 0.58), 64),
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
      opacity: 0.46,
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
      obj.userData.skipZebra = true;
    });
  }

  private computeReflectorTexSize(dim: number): number {
    const scale = this.quality === 'ultra' ? 0.55 : 0.42;
    const minPx = this.quality === 'ultra' ? 384 : 320;
    const maxPx = this.quality === 'ultra' ? 1024 : 768;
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
      // Restrained wind-tunnel matte-satin reflection (0.08–0.12 max, never a glossy mirror)
      const baseStrength = this.quality === 'ultra' ? 0.115 : 0.085;
      rMat.uniforms.uReflectStrength.value = this.brightMode ? baseStrength * 0.65 : baseStrength;
      rMat.uniforms.uBlurStep.value = this.quality === 'ultra' ? 0.0076 : 0.0092;
      rMat.uniforms.color.value.setHex(
        this.brightMode ? BRIGHT_FLOOR_CENTER_HEX : DARK_FLOOR_CENTER_HEX
      );
      rMat.uniforms.uEdgeColor.value.setHex(
        this.brightMode ? BRIGHT_FLOOR_EDGE_HEX : DARK_FLOOR_EDGE_HEX
      );
      rMat.uniforms.uBgColor.value.setHex(this.brightMode ? BRIGHT_BG_HEX : DARK_BG_HEX);
      rMat.uniforms.uBright.value = this.brightMode ? 1.0 : 0.0;
    }

    this.matteMesh.visible = !useReflector;
    this.matteMat.color.setHex(this.brightMode ? BRIGHT_FLOOR_CENTER_HEX : DARK_FLOOR_CENTER_HEX);

    // Shadow receiver only needed when Reflector is active (matteMesh already receives shadows)
    this.shadowReceiverMesh.visible = useReflector;
    this.shadowReceiverMat.opacity = this.brightMode ? 0.22 : 0.34;

    // Crisp understated hairline grid & grounded contact shadow
    this.gridMat.uniforms.uMajorColor.value.setHex(this.brightMode ? 0x64748b : 0x475569);
    this.gridMat.uniforms.uMinorColor.value.setHex(this.brightMode ? 0x94a3b8 : 0x334155);
    this.gridMat.uniforms.uOpacity.value = this.brightMode ? 0.18 : 0.22;
    this.contactShadowMat.opacity = this.brightMode ? 0.3 : 0.46;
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
