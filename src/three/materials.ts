import * as THREE from 'three';
import { applyPbrTexturePipeline } from './pbrTexturePipeline';
import {
  createBatteryTrimTexture,
  createBmsPcbTexture,
  createCargoFloorTexture,
  createLCDTexture,
  createNeutralBadgeTexture,
  createPerfMetalTexture,
  createPhoneScreenTexture,
  createPowderCoatBumpTexture,
  createRecumbentMeshSeatTexture,
  createRgbStripTexture,
} from './textures';

export interface StudioMaterialLibrary {
  frameBlack: THREE.MeshStandardMaterial;
  matteBlack: THREE.MeshStandardMaterial;
  tankBlack: THREE.MeshStandardMaterial;
  tireRubber: THREE.MeshStandardMaterial;
  rimBlack: THREE.MeshStandardMaterial;
  chrome: THREE.MeshPhysicalMaterial;
  steel: THREE.MeshStandardMaterial;
  seatLeather: THREE.MeshStandardMaterial;
  stitchLeather: THREE.MeshStandardMaterial;
  redAnodized: THREE.MeshStandardMaterial;
  candyRed: THREE.MeshPhysicalMaterial;
  copperAnodized: THREE.MeshStandardMaterial;
  orangeAccent: THREE.MeshStandardMaterial;
  amberReflector: THREE.MeshStandardMaterial;
  redReflector: THREE.MeshStandardMaterial;
  smokedGlass: THREE.MeshStandardMaterial;
  clearWindscreen: THREE.MeshPhysicalMaterial;
  silverAluminum: THREE.MeshStandardMaterial;
  sandanWhite: THREE.MeshStandardMaterial;
  pearlShellWhite: THREE.MeshPhysicalMaterial;
  lightSeatGray: THREE.MeshStandardMaterial;
  coralTray: THREE.MeshStandardMaterial;
  darkGrayPod: THREE.MeshStandardMaterial;
  anodizedGunmetal: THREE.MeshStandardMaterial;
  cncBillet: THREE.MeshStandardMaterial;
  carbonTwill: THREE.MeshPhysicalMaterial;
  udCarbon: THREE.MeshPhysicalMaterial;
  knurledGrip: THREE.MeshStandardMaterial;
  satinFairingWhite: THREE.MeshPhysicalMaterial;
  smokedPolycarbonate: THREE.MeshPhysicalMaterial;
  ledDiffuser: THREE.MeshStandardMaterial;
  batteryTrim: THREE.MeshStandardMaterial;
  neutralPlateDark: THREE.MeshStandardMaterial;
  neutralPlateLight: THREE.MeshStandardMaterial;
  rgbLightStrip: THREE.MeshStandardMaterial;
  perfRackMetal: THREE.MeshStandardMaterial;
  cargoFloorMat: THREE.MeshStandardMaterial;
  phoneScreen: THREE.MeshStandardMaterial;
  lcdScreen: THREE.MeshStandardMaterial;
  yellowMotor: THREE.MeshStandardMaterial;
  limeAnodized: THREE.MeshPhysicalMaterial;
  recumbentMeshSeat: THREE.MeshStandardMaterial;
  bmsPcb: THREE.MeshStandardMaterial;
  halbachNorth: THREE.MeshStandardMaterial;
  halbachSouth: THREE.MeshStandardMaterial;
  statorSteel: THREE.MeshStandardMaterial;
  ceramicSeal: THREE.MeshStandardMaterial;
  copperBusbar: THREE.MeshStandardMaterial;
}

export function createStudioMaterials(maxAnisotropy: number): StudioMaterialLibrary {
  const powderBump = createPowderCoatBumpTexture(3, 3);
  const rgbTex = createRgbStripTexture(maxAnisotropy);

  const lib: StudioMaterialLibrary = {
    frameBlack: new THREE.MeshStandardMaterial({
      color: 0x16181d,
      metalness: 0.62,
      roughness: 0.72,
    }),
    matteBlack: new THREE.MeshStandardMaterial({
      color: 0x1e2026,
      metalness: 0.25,
      roughness: 0.68,
      bumpMap: powderBump,
      bumpScale: 0.001,
    }),
    tankBlack: new THREE.MeshStandardMaterial({ color: 0x1a1c22, metalness: 0.44, roughness: 0.3 }),
    tireRubber: new THREE.MeshStandardMaterial({
      color: 0x151619,
      metalness: 0.04,
      roughness: 0.96,
    }),
    rimBlack: new THREE.MeshStandardMaterial({ color: 0x17191e, metalness: 0.68, roughness: 0.26 }),
    chrome: new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      metalness: 0.96,
      roughness: 0.11,
      clearcoat: 0.3,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0xa1a8b3,
      metalness: 0.92,
      roughness: 0.68,
    }),
    seatLeather: new THREE.MeshStandardMaterial({
      color: 0x18181b,
      metalness: 0.06,
      roughness: 0.92,
    }),
    stitchLeather: new THREE.MeshStandardMaterial({
      color: 0x141518,
      metalness: 0.08,
      roughness: 0.82,
    }),
    redAnodized: new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.8, roughness: 0.24 }),
    candyRed: new THREE.MeshPhysicalMaterial({
      color: 0xc81d18,
      metalness: 0.74,
      roughness: 0.34,
      clearcoat: 1.0,
      clearcoatRoughness: 0.07,
    }),
    copperAnodized: new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.84, roughness: 0.22 }),
    orangeAccent: new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.38, roughness: 0.32 }),
    amberReflector: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
      metalness: 0.2,
      roughness: 0.18,
    }),
    redReflector: new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.35,
      metalness: 0.2,
      roughness: 0.18,
    }),
    smokedGlass: new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.22,
      roughness: 0.12,
      transparent: true,
      opacity: 0.76,
    }),
    clearWindscreen: new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      metalness: 0.08,
      roughness: 0.08,
      transparent: true,
      opacity: 0.44,
      clearcoat: 0.8,
      side: THREE.DoubleSide,
    }),
    silverAluminum: new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      metalness: 0.94,
      roughness: 0.62,
    }),
    // Strict zero emissive on all white bodywork so selective bloom (threshold 1.08) NEVER washes out fairings
    sandanWhite: new THREE.MeshStandardMaterial({
      color: 0xf4f5f7,
      emissive: 0x000000,
      emissiveIntensity: 0,
      metalness: 0.06,
      roughness: 0.46,
    }),
    pearlShellWhite: new THREE.MeshPhysicalMaterial({
      color: 0xe8eaef,
      emissive: 0x000000,
      emissiveIntensity: 0,
      metalness: 0.12,
      roughness: 0.56,
      clearcoat: 0.62,
      clearcoatRoughness: 0.18,
    }),
    lightSeatGray: new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.04, roughness: 0.72 }),
    coralTray: new THREE.MeshStandardMaterial({ color: 0xe04f46, metalness: 0.08, roughness: 0.54 }),
    darkGrayPod: new THREE.MeshStandardMaterial({ color: 0x3b4049, metalness: 0.22, roughness: 0.48 }),
    anodizedGunmetal: new THREE.MeshStandardMaterial({
      color: 0x333942,
      metalness: 0.92,
      roughness: 0.68,
    }),
    cncBillet: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.96,
      roughness: 0.58,
    }),
    carbonTwill: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.42,
      roughness: 0.78,
      clearcoat: 0.94,
      clearcoatRoughness: 0.1,
    }),
    udCarbon: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0x000000,
      emissiveIntensity: 0,
      metalness: 0.34,
      roughness: 0.84,
      clearcoat: 0.32,
      clearcoatRoughness: 0.3,
    }),
    knurledGrip: new THREE.MeshStandardMaterial({
      color: 0x1a1c20,
      metalness: 0.12,
      roughness: 0.94,
    }),
    satinFairingWhite: new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      emissive: 0x000000,
      emissiveIntensity: 0,
      metalness: 0.08,
      roughness: 0.54,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
    }),
    smokedPolycarbonate: new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      metalness: 0.1,
      roughness: 0.1,
      transparent: true,
      opacity: 0.62,
      clearcoat: 0.95,
      clearcoatRoughness: 0.06,
      side: THREE.DoubleSide,
    }),
    // Crisp white LED diffuser stays < 1.08 when Lights OFF; engine ramps active lamp lenses >= 2.6 when Lights ON
    ledDiffuser: new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xfffbeb,
      emissiveIntensity: 0.35,
      metalness: 0.0,
      roughness: 0.28,
    }),
    batteryTrim: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createBatteryTrimTexture(maxAnisotropy),
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      metalness: 0.25,
      roughness: 0.42,
    }),
    neutralPlateDark: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createNeutralBadgeTexture('#14171c', '#64748b', maxAnisotropy),
      metalness: 0.32,
      roughness: 0.4,
    }),
    neutralPlateLight: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createNeutralBadgeTexture('#e5e7eb', '#334155', maxAnisotropy),
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      metalness: 0.18,
      roughness: 0.42,
    }),
    // HDR selective-bloom accent strip (> 1.08 bloom threshold, toneMapped: false)
    rgbLightStrip: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: rgbTex,
      emissiveMap: rgbTex,
      emissive: 0xffffff,
      emissiveIntensity: 1.8,
      toneMapped: false,
      roughness: 0.16,
    }),
    perfRackMetal: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createPerfMetalTexture(maxAnisotropy),
      metalness: 0.48,
      roughness: 0.42,
    }),
    cargoFloorMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createCargoFloorTexture(maxAnisotropy),
      metalness: 0.06,
      roughness: 0.72,
    }),
    phoneScreen: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createPhoneScreenTexture(maxAnisotropy),
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.25,
      roughness: 0.14,
    }),
    lcdScreen: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createLCDTexture(maxAnisotropy),
      emissive: 0x0284c7,
      emissiveIntensity: 0.22,
      roughness: 0.18,
    }),
    yellowMotor: new THREE.MeshStandardMaterial({
      color: 0xeab308,
      metalness: 0.65,
      roughness: 0.28,
    }),
    limeAnodized: new THREE.MeshPhysicalMaterial({
      color: 0xb6e026,
      metalness: 0.28,
      roughness: 0.46,
      clearcoat: 0.78,
      clearcoatRoughness: 0.12,
    }),
    recumbentMeshSeat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createRecumbentMeshSeatTexture(maxAnisotropy),
      metalness: 0.05,
      roughness: 0.8,
    }),
    bmsPcb: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createBmsPcbTexture(maxAnisotropy),
      roughness: 0.35,
      metalness: 0.25,
    }),
    halbachNorth: new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      metalness: 0.55,
      roughness: 0.28,
    }),
    halbachSouth: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.55,
      roughness: 0.28,
    }),
    statorSteel: new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.82,
      roughness: 0.34,
    }),
    ceramicSeal: new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.45,
      metalness: 0.15,
    }),
    copperBusbar: new THREE.MeshStandardMaterial({
      color: 0xea7e38,
      metalness: 0.9,
      roughness: 0.18,
    }),
  };

  // Attach procedural multi-channel PBR Normal + ORM + Clearcoat maps immediately
  // (fast deterministic TS fallback on boot/headless; upgraded to 512px WASM via upgradeMaterialsWithWasmPbr)
  applyPbrTexturePipeline(lib, maxAnisotropy);

  return lib;
}

export function disposeStudioMaterials(lib: StudioMaterialLibrary): void {
  const textures = new Set<THREE.Texture>();
  const collect = (tex: THREE.Texture | null | undefined) => {
    if (tex) textures.add(tex);
  };
  Object.values(lib).forEach((mat) => {
    collect(mat.map);
    collect(mat.emissiveMap);
    collect(mat.bumpMap);
    collect(mat.roughnessMap);
    collect(mat.normalMap);
    collect(mat.metalnessMap);
    collect(mat.aoMap);
    if ('clearcoatMap' in mat) {
      const phys = mat as THREE.MeshPhysicalMaterial;
      collect(phys.clearcoatMap);
      collect(phys.clearcoatRoughnessMap);
      collect(phys.clearcoatNormalMap);
    }
    mat.dispose();
  });
  textures.forEach((tex) => tex.dispose());
}
