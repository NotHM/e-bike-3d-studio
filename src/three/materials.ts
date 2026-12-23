import * as THREE from 'three';
import {
  createAwwBadgeTexture,
  createBatteryLogoTexture,
  createBigniuTankTexture,
  createBrushedMetalBumpTexture,
  createBullEmblemTexture,
  createCarbonTwillBumpTexture,
  createCarbonTwillRoughnessTexture,
  createCarbonTwillTexture,
  createCargoFloorTexture,
  createDiamondKnurlBumpTexture,
  createGekkoDecalTexture,
  createGekkoMeshSeatTexture,
  createLCDTexture,
  createLeatherGrainBumpTexture,
  createMT1PlateTexture,
  createPerfMetalTexture,
  createPhoneScreenTexture,
  createPowderCoatBumpTexture,
  createPowderCoatRoughnessTexture,
  createRgbStripTexture,
  createT73PlateTexture,
  createTireRubberBumpTexture,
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
  knurledGrip: THREE.MeshStandardMaterial;
  satinFairingWhite: THREE.MeshPhysicalMaterial;
  smokedPolycarbonate: THREE.MeshPhysicalMaterial;
  ledDiffuser: THREE.MeshStandardMaterial;
  batteryLogo: THREE.MeshStandardMaterial;
  t73Plate: THREE.MeshStandardMaterial;
  mt1Plate: THREE.MeshStandardMaterial;
  rgbLightStrip: THREE.MeshStandardMaterial;
  awwPlate: THREE.MeshStandardMaterial;
  awwSideBadge: THREE.MeshStandardMaterial;
  perfRackMetal: THREE.MeshStandardMaterial;
  cargoFloorMat: THREE.MeshStandardMaterial;
  bigniuTankDecal: THREE.MeshStandardMaterial;
  bullEmblem: THREE.MeshStandardMaterial;
  phoneScreen: THREE.MeshStandardMaterial;
  lcdScreen: THREE.MeshStandardMaterial;
  yellowMotor: THREE.MeshStandardMaterial;
  gekkoLime: THREE.MeshPhysicalMaterial;
  gekkoDecal: THREE.MeshStandardMaterial;
  gekkoMeshSeat: THREE.MeshStandardMaterial;
}

export function createStudioMaterials(maxAnisotropy: number): StudioMaterialLibrary {
  const bump = createBrushedMetalBumpTexture();
  const tireBump = createTireRubberBumpTexture(6, 2);
  const carbonMap = createCarbonTwillTexture(maxAnisotropy, 4, 4);
  const carbonBump = createCarbonTwillBumpTexture(4, 4);
  const carbonRough = createCarbonTwillRoughnessTexture(4, 4);
  const leatherBump = createLeatherGrainBumpTexture(false, 3, 3);
  const stitchBump = createLeatherGrainBumpTexture(true, 3, 3);
  const knurlBump = createDiamondKnurlBumpTexture(4, 2);
  const powderBump = createPowderCoatBumpTexture(3, 3);
  const powderRough = createPowderCoatRoughnessTexture(3, 3);

  return {
    frameBlack: new THREE.MeshStandardMaterial({
      color: 0x16181d,
      metalness: 0.62,
      roughness: 0.38,
      bumpMap: powderBump,
      bumpScale: 0.0012,
      roughnessMap: powderRough,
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
      roughness: 0.9,
      bumpMap: tireBump,
      bumpScale: 0.0025,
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
      metalness: 0.85,
      roughness: 0.26,
      bumpMap: bump,
      bumpScale: 0.002,
    }),
    seatLeather: new THREE.MeshStandardMaterial({
      color: 0x18181b,
      metalness: 0.06,
      roughness: 0.74,
      bumpMap: leatherBump,
      bumpScale: 0.003,
    }),
    stitchLeather: new THREE.MeshStandardMaterial({
      color: 0x141518,
      metalness: 0.1,
      roughness: 0.58,
      bumpMap: stitchBump,
      bumpScale: 0.004,
    }),
    redAnodized: new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.8, roughness: 0.24 }),
    candyRed: new THREE.MeshPhysicalMaterial({
      color: 0xc81d18,
      metalness: 0.74,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      roughnessMap: powderRough,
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
      metalness: 0.86,
      roughness: 0.22,
      bumpMap: bump,
      bumpScale: 0.0015,
    }),
    sandanWhite: new THREE.MeshStandardMaterial({ color: 0xf4f5f7, metalness: 0.06, roughness: 0.46 }),
    pearlShellWhite: new THREE.MeshPhysicalMaterial({
      color: 0xe8eaef,
      metalness: 0.12,
      roughness: 0.32,
      clearcoat: 0.55,
      clearcoatRoughness: 0.2,
      bumpMap: powderBump,
      bumpScale: 0.0006,
    }),
    lightSeatGray: new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.04, roughness: 0.72 }),
    coralTray: new THREE.MeshStandardMaterial({ color: 0xf87171, metalness: 0.08, roughness: 0.45 }),
    darkGrayPod: new THREE.MeshStandardMaterial({ color: 0x3b4049, metalness: 0.22, roughness: 0.48 }),
    anodizedGunmetal: new THREE.MeshStandardMaterial({
      color: 0x333942,
      metalness: 0.88,
      roughness: 0.26,
      bumpMap: bump,
      bumpScale: 0.0012,
    }),
    cncBillet: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.92,
      roughness: 0.2,
      bumpMap: bump,
      bumpScale: 0.0018,
    }),
    carbonTwill: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: carbonMap,
      bumpMap: carbonBump,
      bumpScale: 0.0022,
      roughnessMap: carbonRough,
      metalness: 0.28,
      roughness: 0.38,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
    }),
    knurledGrip: new THREE.MeshStandardMaterial({
      color: 0x1a1c20,
      metalness: 0.12,
      roughness: 0.86,
      bumpMap: knurlBump,
      bumpScale: 0.0038,
    }),
    satinFairingWhite: new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      metalness: 0.08,
      roughness: 0.28,
      clearcoat: 0.42,
      clearcoatRoughness: 0.24,
      bumpMap: powderBump,
      bumpScale: 0.0005,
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
    ledDiffuser: new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xfffbeb,
      emissiveIntensity: 0.35,
      metalness: 0.0,
      roughness: 0.28,
    }),
    batteryLogo: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createBatteryLogoTexture(maxAnisotropy),
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      metalness: 0.25,
      roughness: 0.42,
    }),
    t73Plate: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createT73PlateTexture(maxAnisotropy),
      metalness: 0.35,
      roughness: 0.38,
    }),
    mt1Plate: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createMT1PlateTexture(maxAnisotropy),
      metalness: 0.32,
      roughness: 0.4,
    }),
    rgbLightStrip: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createRgbStripTexture(maxAnisotropy),
      emissiveMap: createRgbStripTexture(maxAnisotropy),
      emissive: 0xffffff,
      emissiveIntensity: 1.35,
      roughness: 0.16,
    }),
    awwPlate: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createAwwBadgeTexture('#111318', '#f8fafc', maxAnisotropy),
      metalness: 0.25,
      roughness: 0.38,
    }),
    awwSideBadge: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createAwwBadgeTexture('#e5e7eb', '#18181b', maxAnisotropy),
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      metalness: 0.18,
      roughness: 0.42,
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
    bigniuTankDecal: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createBigniuTankTexture(maxAnisotropy),
      transparent: true,
      alphaTest: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      metalness: 0.35,
      roughness: 0.28,
    }),
    bullEmblem: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createBullEmblemTexture(maxAnisotropy),
      transparent: true,
      alphaTest: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      metalness: 0.3,
      roughness: 0.32,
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
    gekkoLime: new THREE.MeshPhysicalMaterial({
      color: 0xb6e026,
      metalness: 0.25,
      roughness: 0.24,
      clearcoat: 0.75,
      clearcoatRoughness: 0.14,
    }),
    gekkoDecal: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createGekkoDecalTexture(maxAnisotropy),
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      metalness: 0.2,
      roughness: 0.3,
    }),
    gekkoMeshSeat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createGekkoMeshSeatTexture(maxAnisotropy),
      metalness: 0.05,
      roughness: 0.8,
    }),
  };
}

export function disposeStudioMaterials(lib: StudioMaterialLibrary): void {
  const textures = new Set<THREE.Texture>();
  Object.values(lib).forEach((mat) => {
    if (mat.map) textures.add(mat.map);
    if (mat.emissiveMap) textures.add(mat.emissiveMap);
    if (mat.bumpMap) textures.add(mat.bumpMap);
    if (mat.roughnessMap) textures.add(mat.roughnessMap);
    if (mat.normalMap) textures.add(mat.normalMap);
    if (mat.metalnessMap) textures.add(mat.metalnessMap);
    mat.dispose();
  });
  textures.forEach((tex) => tex.dispose());
}
