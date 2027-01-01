import * as THREE from 'three';

export interface VolumetricHeadlightOptions {
  radius?: number;
  length?: number;
  colorHex?: number;
  intensity?: number;
}

export interface VolumetricHeadlightResult {
  mesh: THREE.Mesh;
  update: (elapsedSec: number) => void;
  setIntensity: (v: number) => void;
  dispose: () => void;
}

const VOLUMETRIC_CONE_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vLocalY;

  void main() {
    vLocalY = position.y;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const VOLUMETRIC_CONE_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uLength;
  uniform float uTime;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vLocalY;

  // Lightweight deterministic 3D value noise for organic Tyndall dust-mote shimmer
  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);
    float nxy0 = mix(nx00, nx10, f.y);
    float nxy1 = mix(nx01, nx11, f.y);
    return mix(nxy0, nxy1, f.z);
  }

  void main() {
    // Normalized axial distance from apex (0.0 at lamp lens -> 1.0 at far cone lip)
    float t = clamp(-vLocalY / max(0.001, uLength), 0.0, 1.0);

    // Smooth Fresnel edge falloff eliminating hard geometric cone silhouettes
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(abs(dot(normalize(vWorldNormal), viewDir)), 2.15);

    // Axial inverse-square falloff + soft entrance ramp near projector lens
    float nearRamp = smoothstep(0.0, 0.065, t);
    float invSq = pow(1.0 - t, 2.05) / (1.0 + 3.0 * t * t);

    // Soft y = 0 studio floor fade preventing harsh ground clipping seams
    float groundFade = smoothstep(-0.02, 0.16, vWorldPos.y);

    // Subtle animated Tyndall dust-mote haze drifting through the beam
    vec3 sampleP = vWorldPos * 3.4 + vec3(uTime * 0.18, -uTime * 0.09, uTime * 0.11);
    float dust = mix(0.84, 1.18, noise3(sampleP));

    float alpha = clamp(fresnel * nearRamp * invSq * groundFade * dust * uIntensity * 0.42, 0.0, 0.85);
    if (alpha <= 0.002) discard;

    gl_FragColor = vec4(uColor * alpha, alpha);
  }
`;

/**
 * Builds a physically styled GLSL volumetric headlight cone (apex at local [0, 0, 0],
 * projecting along local -Y to match `attachHeadlightBeam` orientation) with smooth
 * Fresnel edge falloff, axial inverse-square attenuation, subtle 3D dust-mote Tyndall
 * haze, and soft y = 0 ground smoothstep feathering.
 */
export function createVolumetricHeadlightCone(
  opts: VolumetricHeadlightOptions = {}
): VolumetricHeadlightResult {
  const radius = opts.radius ?? 0.48;
  const length = opts.length ?? 1.95;
  const colorHex = opts.colorHex ?? 0xfff3d1;
  const intensity = opts.intensity ?? 0.85;

  const geo = new THREE.ConeGeometry(radius, length, 32, 16, true);
  // Place apex at local origin [0, 0, 0], extending along -Y (matching legacy attachHeadlightBeam)
  geo.translate(0, -length * 0.5, 0);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity },
      uLength: { value: length },
      uTime: { value: 0 },
    },
    vertexShader: VOLUMETRIC_CONE_VERTEX,
    fragmentShader: VOLUMETRIC_CONE_FRAGMENT,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'volumetric_headlight_cone';
  mesh.userData.isNonSolidHelper = true;
  mesh.renderOrder = 4;

  return {
    mesh,
    update: (elapsedSec: number) => {
      mat.uniforms.uTime.value = elapsedSec;
    },
    setIntensity: (v: number) => {
      mat.uniforms.uIntensity.value = Math.max(0, v);
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

const STUDIO_SHAFT_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const STUDIO_SHAFT_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uTime;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec2 vUv;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash31(i);
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
    return mix(
      mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
      mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
      f.z
    );
  }

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(abs(dot(normalize(vWorldNormal), viewDir)), 2.4);

    // Top-down vertical fade + smooth ground feather at y = 0
    float topFade = smoothstep(1.0, 0.72, vUv.y);
    float bottomFade = smoothstep(0.0, 0.24, vUv.y) * smoothstep(0.0, 0.35, vWorldPos.y);

    // Gentle showroom Tyndall haze motion
    float haze = mix(0.82, 1.18, noise3(vWorldPos * 1.45 + vec3(uTime * 0.06, -uTime * 0.04, uTime * 0.05)));

    float alpha = clamp(fresnel * topFade * bottomFade * haze * uIntensity, 0.0, 0.45);
    if (alpha <= 0.001) discard;

    gl_FragColor = vec4(uColor * alpha, alpha);
  }
`;

/**
 * Overhead automotive showroom volumetric spotlight shafts framing the hero vehicle
 * with Fresnel-soft edges, animated Tyndall dust haze, and dark/bright mode calibration.
 */
export class VolumetricStudioShaft {
  public readonly group = new THREE.Group();

  private brightMode = false;
  private keyMat: THREE.ShaderMaterial;
  private rimMat: THREE.ShaderMaterial;
  private keyGeo: THREE.CylinderGeometry;
  private rimGeo: THREE.CylinderGeometry;

  constructor() {
    this.group.name = 'volumetric_studio_shaft';

    // Primary overhead softbox volumetric key shaft streaming down onto vehicle center
    this.keyGeo = new THREE.CylinderGeometry(1.15, 2.55, 5.4, 36, 12, true);
    this.keyMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(0xeef6ff) },
        uIntensity: { value: 0.14 },
        uTime: { value: 0 },
      },
      vertexShader: STUDIO_SHAFT_VERTEX,
      fragmentShader: STUDIO_SHAFT_FRAGMENT,
    });
    const keyMesh = new THREE.Mesh(this.keyGeo, this.keyMat);
    keyMesh.position.set(0.35, 2.75, 0.35);
    keyMesh.rotation.set(0.08, 0, -0.1);
    keyMesh.name = 'volumetric_key_shaft';
    keyMesh.renderOrder = 3;
    this.group.add(keyMesh);

    // Subtle cool-cyan rim haze shaft accenting the rear-left silhouette
    this.rimGeo = new THREE.CylinderGeometry(0.68, 1.85, 4.6, 28, 10, true);
    this.rimMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(0x38bdf8) },
        uIntensity: { value: 0.085 },
        uTime: { value: 0 },
      },
      vertexShader: STUDIO_SHAFT_VERTEX,
      fragmentShader: STUDIO_SHAFT_FRAGMENT,
    });
    const rimMesh = new THREE.Mesh(this.rimGeo, this.rimMat);
    rimMesh.position.set(-0.95, 2.35, -0.85);
    rimMesh.rotation.set(-0.14, 0, 0.18);
    rimMesh.name = 'volumetric_rim_shaft';
    rimMesh.renderOrder = 3;
    this.group.add(rimMesh);

    this.group.traverse((obj) => {
      obj.userData.isNonSolidHelper = true;
    });
  }

  public setVisible(v: boolean): void {
    this.group.visible = v;
  }

  public setBrightMode(bright: boolean): void {
    this.brightMode = bright;
    // Keep bright studio crisp and airy without muddy additive white washout
    this.keyMat.uniforms.uIntensity.value = bright ? 0.032 : 0.14;
    this.rimMat.uniforms.uIntensity.value = bright ? 0.02 : 0.085;
  }

  public update(elapsedSec: number): void {
    if (!this.group.visible) return;
    this.keyMat.uniforms.uTime.value = elapsedSec;
    this.rimMat.uniforms.uTime.value = elapsedSec * 1.15 + 2.3;
  }

  public dispose(): void {
    this.keyGeo.dispose();
    this.rimGeo.dispose();
    this.keyMat.dispose();
    this.rimMat.dispose();
  }
}
