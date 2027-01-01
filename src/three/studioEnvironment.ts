import * as THREE from 'three';

/**
 * Generates a calibrated automotive photography studio IBL environment map via PMREMGenerator.
 *
 * Features overhead longitudinal linear LED softboxes (creating crisp clearcoat highlight
 * ribbons across aero frames, candy-red tanks, and canopies), flank rim strips, cool cyan
 * (#38bdf8) back-edge kick, warm amber (#f97316) metallic bounce card, and soft studio
 * horizon / epoxy ground bounce. Disposes all intermediate geometries, materials, and
 * PMREMGenerator cleanly before returning the GPU cubemap texture.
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

  // 1. Seamless cyclorama gradient dome (BackSide)
  const domeMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color(bright ? 0xdbe5f2 : 0x070a10) },
        uHorizon: { value: new THREE.Color(bright ? 0xf4f7fb : 0x1a2232) },
        uGround: { value: new THREE.Color(bright ? 0xcad4e0 : 0x0d1118) },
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
            ? mix(uHorizon, uZenith, pow(clamp(y, 0.0, 1.0), 0.72))
            : mix(uHorizon, uGround, pow(clamp(-y, 0.0, 1.0), 0.55));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  const domeMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(14, 32, 20)), domeMat);
  envScene.add(domeMesh);

  // Helper to place calibrated HDR emissive studio lightboxes (RGB > 1.0 bakes crisp speculars)
  const addLightPanel = (
    w: number,
    h: number,
    pos: [number, number, number],
    lookAt: [number, number, number],
    r: number,
    g: number,
    b: number
  ) => {
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color().setRGB(r, g, b),
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
  };

  const gain = bright ? 1.18 : 1.0;

  // 2. Primary overhead longitudinal white LED softbox ribbon (clearcoat flow highlight)
  addLightPanel(11.5, 2.35, [0, 6.4, 0.25], [0, 0, 0], 3.8 * gain, 3.74 * gain, 3.64 * gain);

  // 3. Twin angled overhead flank lightbars (sculpt crisp shoulders on forks, rims & canopies)
  addLightPanel(9.8, 0.9, [0.2, 5.1, 4.4], [0, 0.5, 0], 2.55 * gain, 2.6 * gain, 2.72 * gain);
  addLightPanel(9.8, 0.9, [-0.2, 5.1, -4.4], [0, 0.5, 0], 2.25 * gain, 2.38 * gain, 2.6 * gain);

  // 4. Cool cyan automotive rim strip (#38bdf8) for crisp edge separation on dark carbon
  const cyanScale = bright ? 0.85 : 1.15;
  addLightPanel(
    6.4,
    1.15,
    [-6.0, 2.65, -4.2],
    [0, 0.6, 0],
    0.52 * cyanScale,
    2.25 * cyanScale,
    3.15 * cyanScale
  );

  // 5. Warm amber studio bounce card (#f97316) for metallic warmth on CNC billet & hubs
  const amberScale = bright ? 0.72 : 1.0;
  addLightPanel(
    5.2,
    1.35,
    [5.2, 1.75, 4.8],
    [0, 0.5, 0],
    2.55 * amberScale,
    1.12 * amberScale,
    0.34 * amberScale
  );

  // 6. Soft neutral side fill cards & subtle floor bounce disc (eliminates black underside voids)
  addLightPanel(8.5, 1.8, [0, 1.65, 7.6], [0, 0.6, 0], 1.15 * gain, 1.2 * gain, 1.28 * gain);
  addLightPanel(8.5, 1.8, [0, 1.65, -7.6], [0, 0.6, 0], 0.95 * gain, 1.05 * gain, 1.2 * gain);

  const floorBounceMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: bright ? 0xbec9d6 : 0x181f2c,
      side: THREE.DoubleSide,
      toneMapped: false,
    })
  );
  const floorBounce = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(10, 32)), floorBounceMat);
  floorBounce.rotation.x = -Math.PI / 2;
  floorBounce.position.y = -1.35;
  envScene.add(floorBounce);

  // Bake HDR PMREM cubemap
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envTarget = pmrem.fromScene(envScene, 0.032);
  const envTexture = envTarget.texture;

  // Dispose all intermediate build resources cleanly (preserving envTexture)
  pmrem.dispose();
  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();

  return envTexture;
}
