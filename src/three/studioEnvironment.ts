import * as THREE from 'three';

const SOFTBOX_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SOFTBOX_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uSoftness;
  varying vec2 vUv;
  void main() {
    // Smooth elliptical Gaussian/cosine feathering to zero at panel edges (ZERO hard stripe lines!)
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float falloff = 1.0 - smoothstep(uSoftness, 1.0, r);
    falloff = falloff * falloff;
    if (falloff <= 0.002) discard;
    gl_FragColor = vec4(uColor * falloff, falloff);
  }
`;

/**
 * Generates a calibrated, smoothly diffused automotive photography cyclorama IBL map via PMREMGenerator.
 *
 * Uses broad, radially feathered studio diffuser domes and gentle bounce cards (peak ~1.0–1.45,
 * ZERO harsh rectangular lightbar strips!) so glossy canopies, candy-red clearcoat tanks, and
 * dark carbon frames display smooth, museum-grade gradient roll-offs without zebra reflections.
 */
export function createAutomotiveStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  bright = false
): THREE.Texture {
  const envScene = new THREE.Scene();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Broad, smooth automotive cyclorama gradient dome (BackSide) with soft overhead sky-diffuser lobe
  const domeMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color(bright ? 0xf2f6fb : 0x3b4454) },
        uHorizon: { value: new THREE.Color(bright ? 0xe5ecf5 : 0x262d38) },
        uGround: { value: new THREE.Color(bright ? 0xcfd8e3 : 0x181c24) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform vec3 uGround;
        varying vec3 vDir;
        void main() {
          float y = vDir.y;
          vec3 col = y >= 0.0
            ? mix(uHorizon, uZenith, smoothstep(0.0, 0.92, y))
            : mix(uHorizon, uGround, smoothstep(0.0, 0.78, -y));
          // Broad overhead diffused silk canopy glow (smooth cosine lobe, zero hard band)
          float silk = pow(max(0.0, y), 2.2) * 0.42;
          col += vec3(silk * 0.98, silk * 0.99, silk * 1.02);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  const domeMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(14, 36, 24)), domeMat);
  envScene.add(domeMesh);

  // Helper placing broadly feathered, zero-hard-edge additive studio silk diffusers
  const addSoftDiffuser = (
    w: number,
    h: number,
    pos: [number, number, number],
    lookAt: [number, number, number],
    r: number,
    g: number,
    b: number,
    softness = 0.05
  ) => {
    const mat = trackMat(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uColor: { value: new THREE.Color().setRGB(r, g, b) },
          uSoftness: { value: softness },
        },
        vertexShader: SOFTBOX_VERTEX,
        fragmentShader: SOFTBOX_FRAGMENT,
      })
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
  };

  const gain = bright ? 1.08 : 1.0;

  // 2. Wide overhead automotive cloud softbox (broad diffused wrap — restrained ~1.35 peak!)
  addSoftDiffuser(18.0, 14.0, [0.4, 7.2, 0.4], [0, 0, 0], 1.38 * gain, 1.36 * gain, 1.33 * gain, 0.02);

  // 3. Broad front-right key cyclorama silk (sculpts gentle 3/4 curvature on tanks, shells & tires)
  addSoftDiffuser(14.0, 9.5, [5.8, 3.8, 6.2], [0, 0.5, 0], 1.05 * gain, 1.03 * gain, 1.0 * gain, 0.04);

  // 4. Broad left-side soft fill wall (eliminates harsh black contrast cliffs on dark frames)
  addSoftDiffuser(15.0, 9.0, [-1.5, 3.0, -7.8], [0, 0.5, 0], 0.72 * gain, 0.76 * gain, 0.84 * gain, 0.04);

  // 5. Subtle cool-slate rear rim wrap (gentle edge separation on matte carbon without neon glare)
  const rimGain = bright ? 0.65 : 0.82;
  addSoftDiffuser(12.0, 7.5, [-7.2, 3.2, -3.5], [0, 0.6, 0], 0.52 * rimGain, 0.78 * rimGain, 1.05 * rimGain, 0.05);

  // 6. Subtle warm studio bounce card on low front-right (soft metallic warmth on CNC billet & hubs)
  const warmGain = bright ? 0.45 : 0.62;
  addSoftDiffuser(10.5, 6.5, [6.4, 1.8, 5.4], [0, 0.45, 0], 0.92 * warmGain, 0.68 * warmGain, 0.46 * warmGain, 0.05);

  // 7. Neutral matte studio floor bounce disc (keeps lower chassis & wheel undersides legible)
  const floorBounceMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: bright ? 0xcad3de : 0x262b33,
      side: THREE.DoubleSide,
      toneMapped: false,
    })
  );
  const floorBounce = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(11, 32)), floorBounceMat);
  floorBounce.rotation.x = -Math.PI / 2;
  floorBounce.position.y = -1.6;
  envScene.add(floorBounce);

  // Bake smooth HDR PMREM cubemap (0.068 blur sigma ensures velvety clearcoat roll-off)
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envTarget = pmrem.fromScene(envScene, 0.068);
  const envTexture = envTarget.texture;

  // Dispose all intermediate build resources cleanly (preserving envTexture)
  pmrem.dispose();
  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();

  return envTexture;
}
