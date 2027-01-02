import * as THREE from 'three';
import type { BuildContext } from '../geometryHelpers';
import { createVolumetricHeadlightCone } from '../volumetricLighting';

/**
 * Isolated exploded showcase for Sparky's Integrated LED Lighting System:
 *  - Rear CNC 6061-T6 radial heatsink chassis with anodized fins & mounting bosses
 *  - Internal DC-DC 48V -> 12V buck driver PCB (toroidal choke, caps, MOSFETs, harness)
 *  - Copper MCPCB matrix LED array (3x high-bin projector dies + halo DRL emitters)
 *  - EPDM IP67 perimeter weatherseal gasket (matte elastomer, zero Z-fighting)
 *  - Precision 3-cell TIR optical collimator lenses + outer AR polycarbonate diffuser
 *  - Full-width rear edge-lit brake & sequential amber turn-signal lightbar module
 */
export function buildLedLightingShowcase(ctx: BuildContext): void {
  const { mat } = ctx;
  const cx = 0;
  const cy = 0.42;
  const cz = 0;

  // Dedicated calibrated materials (calm automotive roughness, restrained HDR emissives)
  const billetMat = new THREE.MeshStandardMaterial({
    color: 0x262b33,
    roughness: 0.34,
    metalness: 0.88,
  });
  const finAnodizedMat = new THREE.MeshStandardMaterial({
    color: 0x1b2028,
    roughness: 0.42,
    metalness: 0.78,
  });
  const copperMcpcbMat = new THREE.MeshStandardMaterial({
    color: 0xb87333,
    roughness: 0.32,
    metalness: 0.85,
  });
  const pcbMat = new THREE.MeshStandardMaterial({
    color: 0x0f3b2e,
    roughness: 0.52,
    metalness: 0.15,
  });
  const epdmMat = new THREE.MeshStandardMaterial({
    color: 0x181b20,
    roughness: 0.90,
    metalness: 0.02,
  });
  const lensGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef6ff,
    roughness: 0.08,
    metalness: 0.0,
    transparent: true,
    opacity: 0.32,
    clearcoat: 0.45,
    clearcoatRoughness: 0.12,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const tirAcrylicMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const emitterWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xf1f5f9,
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.0,
  });
  const drlRazorMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0xbae6fd,
    emissiveIntensity: 1.05,
    roughness: 0.25,
    metalness: 0.0,
  });
  const tailRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 1.15,
    roughness: 0.22,
    metalness: 0.0,
  });
  const turnAmberMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.0,
  });
  const chromeMat = mat.chrome ?? billetMat;
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4a442,
    roughness: 0.28,
    metalness: 0.92,
  });

  // ---------------------------------------------------------------------------
  // 1. CNC 6061-T6 Finned Heatsink Housing (anchor rear core)
  // ---------------------------------------------------------------------------
  const heatsinkG = new THREE.Group();
  heatsinkG.position.set(cx, cy, cz);

  const housingBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.095, 0.24),
    billetMat
  );
  housingBase.position.set(-0.08, 0, 0);
  housingBase.castShadow = true;
  housingBase.receiveShadow = true;
  heatsinkG.add(housingBase);

  // 11 machined radial cooling fins on the rear face
  for (let i = -5; i <= 5; i++) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.088, 0.006),
      finAnodizedMat
    );
    fin.position.set(-0.158, 0, i * 0.02);
    fin.castShadow = true;
    heatsinkG.add(fin);
  }

  // Stainless M6 triple-clamp / fork-crown mounting ears
  for (const side of [-1, 1]) {
    const boss = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.024, 18),
      chromeMat
    );
    boss.rotation.z = Math.PI / 2;
    boss.position.set(-0.075, -0.056, side * 0.088);
    heatsinkG.add(boss);

    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.007, 0.012, 6),
      goldMat
    );
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(-0.064, -0.056, side * 0.088);
    heatsinkG.add(bolt);
  }

  ctx.registerPart(
    'led_heatsink',
    '6061-T6 CNC Heatsink Housing',
    'Chassis',
    'Anodized finned aluminum body passively dissipating 36W LED waste heat.',
    heatsinkG,
    [-0.36, 0, 0],
    undefined,
    {
      priceUsd: 68,
      subcomponents: [
        { id: 'body', name: '6061-T6 Billet Finned Body', role: 'CNC thermal core with 11 passive cooling fins.', priceUsd: 48 },
        { id: 'mounts', name: 'Twin M6 Fork-Crown Bosses', role: 'Anti-rotation stainless clamps with gold fasteners.', priceUsd: 20 },
      ],
    }
  );

  // ---------------------------------------------------------------------------
  // 2. Internal 48V->12V DC-DC Buck Driver PCB & Waterproof Harness
  // ---------------------------------------------------------------------------
  const driverG = new THREE.Group();
  driverG.position.set(cx, cy, cz);

  const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.068, 0.19), pcbMat);
  pcb.position.set(-0.012, 0, 0);
  driverG.add(pcb);

  const toroid = new THREE.Mesh(
    new THREE.TorusGeometry(0.016, 0.007, 12, 24),
    copperMcpcbMat
  );
  toroid.rotation.y = Math.PI / 2;
  toroid.position.set(0.003, 0.006, -0.052);
  driverG.add(toroid);

  for (const zc of [0.008, 0.036]) {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.009, 0.022, 16),
      billetMat
    );
    cap.rotation.z = Math.PI / 2;
    cap.position.set(0.005, 0.01, zc);
    driverG.add(cap);
  }

  const mcu = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.022, 0.028), epdmMat);
  mcu.position.set(-0.004, -0.014, 0.062);
  driverG.add(mcu);

  const wireCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.014, -0.034, -0.075),
    new THREE.Vector3(-0.024, -0.088, -0.095),
    new THREE.Vector3(-0.048, -0.145, -0.125),
    new THREE.Vector3(-0.08, -0.185, -0.145),
  ]);
  driverG.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 20, 0.0048, 8, false), epdmMat));

  const plug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.011, 0.032, 12),
    billetMat
  );
  plug.position.set(-0.08, -0.19, -0.145);
  plug.rotation.set(0.25, 0, -0.5);
  driverG.add(plug);

  ctx.registerPart(
    'led_driver_pcb',
    '48V→12V DC-DC Driver & Harness',
    'Powertrain',
    'Constant-current PWM buck driver with sealed 3-pin power/CAN harness.',
    driverG,
    [-0.14, 0, 0],
    undefined,
    {
      priceUsd: 46,
      subcomponents: [
        { id: 'pcb', name: 'Conformal-Coated Buck PCB', role: 'Regulates 48V–72V battery bus to constant 12V LED current.', priceUsd: 28 },
        { id: 'harness', name: 'IP67 3-Pin Sealed Pigtail', role: 'High/low beam + DRL trigger loom.', priceUsd: 18 },
      ],
    }
  );

  // ---------------------------------------------------------------------------
  // 3. Copper MCPCB Matrix LED Array (3 Projector Cells + DRL Edge Bar)
  // ---------------------------------------------------------------------------
  const arrayG = new THREE.Group();
  arrayG.position.set(cx, cy, cz);

  const mcpcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.009, 0.074, 0.214),
    copperMcpcbMat
  );
  mcpcb.position.set(0.055, 0, 0);
  arrayG.add(mcpcb);

  for (const dz of [-0.064, 0, 0.064]) {
    const dieSubstrate = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.022, 0.022),
      billetMat
    );
    dieSubstrate.position.set(0.063, 0.006, dz);
    arrayG.add(dieSubstrate);

    const emitter = new THREE.Mesh(
      new THREE.BoxGeometry(0.005, 0.015, 0.015),
      emitterWhiteMat
    );
    emitter.position.set(0.067, 0.006, dz);
    arrayG.add(emitter);
    ctx.addHeadlightLens(emitter);
  }

  const drlBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.008, 0.009, 0.206),
    drlRazorMat
  );
  drlBar.position.set(0.065, -0.026, 0);
  arrayG.add(drlBar);
  ctx.addHeadlightLens(drlBar);

  ctx.registerPart(
    'led_matrix_array',
    'Copper MCPCB Matrix LED Array',
    'Lighting',
    'Direct-bonded copper thermal substrate carrying 3 matrix dies + razor DRL.',
    arrayG,
    [0.08, 0, 0],
    undefined,
    {
      priceUsd: 58,
      subcomponents: [
        { id: 'dies', name: '3× High-Bin Matrix Emitters', role: 'Independent low/high/cornering beam zones.', priceUsd: 40 },
        { id: 'drl', name: 'Horizontal Razor DRL Strip', role: 'Evenly diffused daylight-running blade.', priceUsd: 18 },
      ],
    }
  );

  // ---------------------------------------------------------------------------
  // 4. EPDM IP67 Perimeter Gasket & 3-Cell TIR Optical Lenses
  // ---------------------------------------------------------------------------
  const opticsG = new THREE.Group();
  opticsG.position.set(cx, cy, cz);

  const gTop = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.009, 0.232), epdmMat);
  gTop.position.set(0.115, 0.044, 0);
  const gBot = gTop.clone();
  gBot.position.set(0.115, -0.044, 0);
  const gLeft = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.08, 0.009), epdmMat);
  gLeft.position.set(0.115, 0, -0.112);
  const gRight = gLeft.clone();
  gRight.position.set(0.115, 0, 0.112);
  opticsG.add(gTop, gBot, gLeft, gRight);

  for (const dz of [-0.064, 0, 0.064]) {
    const tir = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.012, 0.036, 24),
      tirAcrylicMat
    );
    tir.rotation.z = -Math.PI / 2;
    tir.position.set(0.145, 0.006, dz);
    opticsG.add(tir);

    const bezelRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.026, 0.0032, 10, 24),
      chromeMat
    );
    bezelRing.rotation.y = Math.PI / 2;
    bezelRing.position.set(0.163, 0.006, dz);
    opticsG.add(bezelRing);
  }

  ctx.registerPart(
    'led_tir_optics',
    'TIR Collimators & IP67 Seal',
    'Lighting',
    'Cut-off total-internal-reflection optics + compression EPDM weatherseal.',
    opticsG,
    [0.29, 0, 0],
    undefined,
    {
      priceUsd: 42,
      subcomponents: [
        { id: 'tir', name: '3× Optical TIR Lenses', role: 'Sharp anti-glare horizontal horizon cutoff.', priceUsd: 30 },
        { id: 'gasket', name: 'EPDM Compression Gasket', role: 'IP67 dust & pressure-wash perimeter seal.', priceUsd: 12 },
      ],
    }
  );

  // ---------------------------------------------------------------------------
  // 5. Outer AR-Coated Polycarbonate Lens Cover + Subtle Beam Cone
  // ---------------------------------------------------------------------------
  const coverG = new THREE.Group();
  coverG.position.set(cx, cy, cz);

  const outerBezelTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.012, 0.244),
    billetMat
  );
  outerBezelTop.position.set(0.205, 0.046, 0);
  const outerBezelBot = outerBezelTop.clone();
  outerBezelBot.position.set(0.205, -0.046, 0);
  const outerBezelL = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.084, 0.012),
    billetMat
  );
  outerBezelL.position.set(0.205, 0, -0.118);
  const outerBezelR = outerBezelL.clone();
  outerBezelR.position.set(0.205, 0, 0.118);
  const frontLens = new THREE.Mesh(
    new THREE.BoxGeometry(0.006, 0.082, 0.226),
    lensGlassMat
  );
  frontLens.position.set(0.214, 0, 0);
  coverG.add(outerBezelTop, outerBezelBot, outerBezelL, outerBezelR, frontLens);

  const beam = createVolumetricHeadlightCone({
    length: 0.95,
    radius: 0.26,
    colorHex: 0xeef6ff,
    intensity: 0.06,
  }).mesh;
  beam.rotation.z = -Math.PI / 2;
  beam.position.set(0.22 + 0.475, 0.006, 0);
  coverG.add(beam);

  const ptLight = new THREE.PointLight(0xeef6ff, 0.85, 2.2);
  ptLight.position.set(0.32, 0.02, 0);
  coverG.add(ptLight);
  ctx.setHeadlightBeam(beam, ptLight);

  ctx.registerPart(
    'led_lens_cover',
    'AR Polycarbonate Outer Visor',
    'Bodywork',
    'Impact-resistant hard-coated outer lens with anodized retention frame.',
    coverG,
    [0.48, 0, 0],
    undefined,
    {
      priceUsd: 34,
      subcomponents: [
        { id: 'visor', name: 'UV/AR Hard-Coated Visor', role: 'Shatterproof lens resisting road grit.', priceUsd: 22 },
        { id: 'bezel', name: 'Anodized Trim Frame', role: 'Captures gasket evenly under bolt preload.', priceUsd: 12 },
      ],
    }
  );

  // ---------------------------------------------------------------------------
  // 6. Companion Rear Integrated Brake & Sequential Turn Lightbar
  // ---------------------------------------------------------------------------
  const tailG = new THREE.Group();
  tailG.position.set(cx - 0.12, cy - 0.18, cz);

  const tailBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.042, 0.026, 0.26),
    billetMat
  );
  tailBody.castShadow = true;
  tailG.add(tailBody);

  const tailPipe = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.011, 0.20),
    tailRedMat
  );
  tailPipe.position.set(0.024, 0.002, 0);
  tailG.add(tailPipe);
  ctx.addTaillightLens(tailPipe);

  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.011, 0.007),
        turnAmberMat
      );
      seg.position.set(0.024, 0.002, side * (0.106 + k * 0.011));
      tailG.add(seg);
      ctx.addTaillightLens(seg);
    }
  }

  ctx.registerPart(
    'led_tail_lightbar',
    'Rear Brake & Turn Lightbar',
    'Lighting',
    'Full-width edge-lit red brake bar with triple-segment amber turn signals.',
    tailG,
    [-0.12, -0.18, 0],
    undefined,
    {
      priceUsd: 48,
      subcomponents: [
        { id: 'brake', name: 'Edge-Lit Brake Pipe', role: 'High-visibility rear position & active brake strip.', priceUsd: 30 },
        { id: 'turn', name: 'Dual Sequential Turn Arrays', role: '3-segment amber indicators at each wingtip.', priceUsd: 18 },
      ],
    }
  );
}
