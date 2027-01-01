import type { BikeModelId, MoldMaterialTier } from '../types/studio';

export type RecumbentPlatformModelId = Extract<BikeModelId, 'rtrike_08' | 'model_y_14'>;

export type Vec3M = readonly [number, number, number];

export interface RecumbentHardpointSpec {
  id:
    | 'hp_front_pylon_l'
    | 'hp_front_pylon_r'
    | 'hp_mid_coupler_l'
    | 'hp_mid_coupler_r'
    | 'hp_rear_stay_l'
    | 'hp_rear_stay_r';
  label: string;
  zone: 'forward_crossbeam_pylon' | 'mid_coupler_outrigger' | 'rear_seatstay_bracket';
  side: 'left' | 'right';
  /** 1P Solo world coordinate in Three.js meters (+X fwd, +Y up, +Z right) */
  pos1P: Vec3M;
  /** 2P Inline Tandem (+620 mm stretch) world coordinate in Three.js meters */
  pos2P: Vec3M;
  /** Welded/bonded chassis boss anchor on the shared Recumbent frame (1P) */
  frameAnchor1P: Vec3M;
  /** Welded/bonded chassis boss anchor on the shared Recumbent frame (2P) */
  frameAnchor2P: Vec3M;
  /** Metric ISO 4762 fastener callout */
  fastenerSpec: string;
  /** Chassis boss construction */
  insertType: string;
  /** Structural load path */
  loadRole: string;
}

export interface MoldFlangeZoneSpec {
  zoneIndex: 1 | 2 | 3 | 4 | 5;
  name: string;
  rangeFromCavityMm: readonly [number, number];
  featureSpec: string;
}

export interface MoldMaterialTierSpec {
  tier: MoldMaterialTier;
  shortLabel: string;
  name: string;
  cureTempLimitC: number;
  pullLifeRange: string;
  recommendedProcess: string;
  prepSummary: string;
  /** Primary & secondary shading palette for 3D Mold Tooling viewer */
  primaryHex: number;
  secondaryHex: number;
  metalness: number;
  roughness: number;
  clearcoat: number;
  opacity: number;
}

export interface RecumbentMoldDieSpec {
  id: string;
  name: string;
  shortLabel: string;
  /** Vehicles that directly share or reuse this mold die */
  sharedAcross: RecumbentPlatformModelId[];
  /** True if the die produces both 1P and 2P configurations (or inserts into 1P to form 2P) */
  supports1PAnd2P: boolean;
  /** 'shared_chassis' | 'tandem_2p_insert' | 'aeromobile_fairing' | 'canopy_thermoform' */
  dieGroup: 'shared_chassis' | 'tandem_2p_insert' | 'aeromobile_fairing' | 'canopy_thermoform';
  partingPlane: string;
  draftDeg: number;
  fdmDraftDeg: number;
  fdmTilesPerHalf1P: number;
  fdmTilesPerHalf2P: number;
  bladderPorts: string[];
  washoutPorts: string[];
  mandrels: string[];
  recommendedTier: MoldMaterialTier;
  scadFile: string;
  scadModule: string;
  notes: string;
}

export interface RecumbentShellWallZonesMm {
  /** High-load joint zones (crossbeam tee, coupler collar, dropouts, hardpoint bosses) */
  jointMm: number;
  /** Primary structural spine & crossbeam laminate tubes */
  tubeMm: number;
  /** Bolt-on 3-piece aeromobile sandwich fairing skin thickness per face */
  fairingMm: number;
}

export interface RecumbentSealLipSpec {
  id: 'keel_battery_drawer' | 'canopy_coaming_1p' | 'canopy_coaming_2p' | 'kammback_trunk_hatch';
  label: string;
  profileMm: string;
  material: string;
  ipRating: 'IP65' | 'IP66';
  appliesTo: RecumbentPlatformModelId[];
}

export interface RecumbentAeroShellSpec {
  id: 'recumbent_aero_shell';
  name: string;
  shortLabel: string;
  tagline: string;
  sharedAcross: RecumbentPlatformModelId[];
  supports1PAnd2P: true;
  wallZonesMm: RecumbentShellWallZonesMm;
  bondlineMm: number;
  halfWidthSpineMm: number;
  fairingWaistHalfMm: number;
  estimatedMassKg1P: {
    chassisShellKg: number;
    boltOnFairingKitKg: number;
    combinedModelYKg: number;
  };
  estimatedMassKg2P: {
    chassisShellKg: number;
    tandemStretchSleeveKg: number;
    boltOnFairingKitKg: number;
    combinedModelYKg: number;
  };
  galvanicIsolation: {
    alloyScarfAngleDeg: number;
    scarfOverlapMm: number;
    antiRotationSplines: number;
    eGlassVeilThicknessMm: number;
    eGlassArealWeightGsm: number;
    adhesiveSpec: string;
  };
  internalConduits: Array<{
    id: string;
    label: string;
    diameterMm: number;
    route: string;
    appliesTo: RecumbentPlatformModelId[];
  }>;
  weatherSeals: RecumbentSealLipSpec[];
  thermalManagement: {
    chillPlateDimensionsMm: readonly [number, number, number];
    chillPlateAlloy: string;
    intakeType: string;
    exhaustType: string;
    mountingBosses: string;
  };
  scadFile: string;
  scadModules: string[];
  highlights: string[];
}

export interface RecumbentSharedPartDescriptor {
  id:
    | 'rec_spine_1p'
    | 'rec_tandem_stretch_620'
    | 'rec_crossbeam_ackermann'
    | 'rec_mesh_bucket_seat'
    | 'rec_telescoping_boom'
    | 'my14_bolt_on_aero_fairing'
    | 'my14_canopy_kit_1p_2p'
    | 'my14_keel_battery_960wh';
  sku: string;
  category:
    | 'frames'
    | 'forks'
    | 'seats'
    | 'drivetrains'
    | 'frame_shells'
    | 'power_batteries';
  name: string;
  shortLabel: string;
  summary: string;
  sharedAcross: RecumbentPlatformModelId[];
  supports1PAnd2P: boolean;
  reuseMode: 'shared_verbatim' | 'modular_2p_insert' | 'bolt_on_conversion';
  costUsd: number;
  massG: number;
  fabrication: Array<'fdm_220mm' | 'cnc_6061' | 'tube_to_tube_cf' | 'hybrid_mold' | 'cots_standard'>;
  scad: {
    file: string;
    moduleName: string;
    defaultParams?: Record<string, string | number | boolean>;
    tileCount?: number;
  };
  interfaceNotes: string;
  tags: string[];
}

// =============================================================================
// 1. LOCKED SHARED PLATFORM DATUMS (1P SOLO & 2P INLINE TANDEM +620 MM)
// =============================================================================

export const RECUMBENT_PLATFORM_DATUMS = {
  /** Shared front axle & Ackermann steering geometry (meters, Three.js frame) */
  frontAxle: {
    frontX: 0.36,
    frontY: 0.26,
    trackHalf: 0.445,
    trackWidthMm: 890,
    kingpinHalf: 0.345,
    kingpinSpanMm: 690,
    kpiDeg: 12,
    casterDeg: 8,
    crossbeamCenterX: 0.305,
    crossbeamCenterY: 0.295,
    wheelDiameterIn: 20 as const,
    wheelOuterR: 0.26,
    tireTubeR: 0.03,
    discRotorR: 0.09,
  },
  /** Rear wheel & dropout datum */
  rearEnd: {
    axleY: 0.33,
    dropoutHalfZ: 0.108,
    wheelDiameterIn: 26 as const,
    wheelOuterR: 0.33,
    tireTubeR: 0.032,
    discRotorR: 0.095,
    classicRearAxleStandard: 'qr_10x135' as const,
    electricRearAxleStandard: 'hub_m14x135_torque' as const,
  },
  /** Mid-frame CNC folding / 2P tandem stretch coupler */
  coupler: {
    forwardX: -0.22,
    y: 0.285,
    tandemStretchM: 0.62,
    tandemStretchMm: 620,
    aftX2P: -0.84,
    collarOdMm: 74,
    collarLengthMm: 52,
  },
  /** Telescoping front crank boom & drivetrain plane */
  boom: {
    spineNose: [0.48, 0.345, 0] as Vec3M,
    bbNominal: [0.56, 0.38, 0] as Vec3M,
    slideTravelMm: 120,
    bbShell: 'bsa_68' as const,
    chainZ: 0.068,
    ussStickZOpen: 0.268,
    ussStickZModelY: 0.215,
  },
  /** 1P Solo configuration (stretch = 0) */
  oneSeater: {
    stretchM: 0,
    stretchMm: 0,
    rearAxle: [-0.78, 0.33, 0] as Vec3M,
    wheelbaseMm: 1140,
    overallFairingLengthMm: 1940,
    tailX: -1.08,
    pilotSeatAnchor: [-0.17, 0.365, 0] as Vec3M,
    pilotBackrestTop: [-0.45, 0.775, 0] as Vec3M,
    canopyCrownY: 1.03,
  },
  /** 2P Inline Tandem configuration (stretch = +0.62 m / 620 mm) */
  twoSeater: {
    stretchM: 0.62,
    stretchMm: 620,
    rearAxle: [-1.4, 0.33, 0] as Vec3M,
    wheelbaseMm: 1760,
    overallFairingLengthMm: 2560,
    tailX: -1.7,
    pilotSeatAnchor: [-0.17, 0.365, 0] as Vec3M,
    pilotBackrestTop: [-0.45, 0.775, 0] as Vec3M,
    stokerSeatAnchor: [-0.78, 0.395, 0] as Vec3M,
    stokerBackrestTop: [-1.06, 0.805, 0] as Vec3M,
    stokerElevationDeltaMm: 30,
    frontCanopyCrownY: 1.03,
    rearCanopyCrownY: 1.06,
    targaArchX: -0.46,
  },
  /** Model Y bolt-on 3-section aeromobile fairing envelope */
  fairingEnvelope: {
    noseTipX: 0.86,
    tailBaseX: -1.08,
    bellyY: 0.145,
    waistHalfZ: 0.295,
    waistWidthMm: 590,
    noseToCenterSplitX: 0.18,
    centerToTailSplitBaseX: -0.5,
    frontCanopyHinge: [0.34, 0.64, 0] as Vec3M,
    frontCanopyMaxAngleDeg: 62,
    rearCanopyMaxAngleDeg: 58,
    wheelWellCenterX: 0.36,
    wheelWellCenterY: 0.26,
    wheelWellArchRadiusM: 0.315,
    keelBattery: {
      voltageV: 48 as const,
      capacityAh: 20,
      energyWh: 960,
      xMin: -0.18,
      xMax: 0.26,
      yMin: 0.165,
      yMax: 0.238,
      halfZ: 0.088,
    },
  },
} as const;

// =============================================================================
// 2. SIX BOLT-ON FAIRING HARDPOINTS (ZERO-GAP CHASSIS TO SHELL INTERFACE)
// =============================================================================

export const RECUMBENT_BOLT_ON_HARDPOINTS: readonly RecumbentHardpointSpec[] = [
  {
    id: 'hp_front_pylon_l',
    label: 'Forward Crossbeam Pylon (-Z)',
    zone: 'forward_crossbeam_pylon',
    side: 'left',
    pos1P: [0.308, 0.245, -0.195],
    pos2P: [0.308, 0.245, -0.195],
    frameAnchor1P: [0.308, 0.285, -0.175],
    frameAnchor2P: [0.308, 0.285, -0.175],
    fastenerSpec: 'M8x25 ISO 4762 Stainless + Wedge-Lock Washer',
    insertType: 'CNC 6061-T6 bonded pylon boss + 0.15 mm E-glass isolator',
    loadRole: 'Nose cone aero downforce & wheel-well arch torsional lock',
  },
  {
    id: 'hp_front_pylon_r',
    label: 'Forward Crossbeam Pylon (+Z)',
    zone: 'forward_crossbeam_pylon',
    side: 'right',
    pos1P: [0.308, 0.245, 0.195],
    pos2P: [0.308, 0.245, 0.195],
    frameAnchor1P: [0.308, 0.285, 0.175],
    frameAnchor2P: [0.308, 0.285, 0.175],
    fastenerSpec: 'M8x25 ISO 4762 Stainless + Wedge-Lock Washer',
    insertType: 'CNC 6061-T6 bonded pylon boss + 0.15 mm E-glass isolator',
    loadRole: 'Nose cone aero downforce & wheel-well arch torsional lock',
  },
  {
    id: 'hp_mid_coupler_l',
    label: 'Mid-Coupler Outrigger (-Z)',
    zone: 'mid_coupler_outrigger',
    side: 'left',
    pos1P: [-0.22, 0.205, -0.245],
    pos2P: [-0.22, 0.205, -0.245],
    frameAnchor1P: [-0.22, 0.285, -0.032],
    frameAnchor2P: [-0.22, 0.285, -0.032],
    fastenerSpec: 'M8x30 ISO 4762 Stainless + Captive Billet Barrel Nut',
    insertType: 'Bolted outrigger lug integrated with CNC mid-coupler collar',
    loadRole: 'Primary cockpit tub lateral shear & canopy coaming anchor',
  },
  {
    id: 'hp_mid_coupler_r',
    label: 'Mid-Coupler Outrigger (+Z)',
    zone: 'mid_coupler_outrigger',
    side: 'right',
    pos1P: [-0.22, 0.205, 0.245],
    pos2P: [-0.22, 0.205, 0.245],
    frameAnchor1P: [-0.22, 0.285, 0.032],
    frameAnchor2P: [-0.22, 0.285, 0.032],
    fastenerSpec: 'M8x30 ISO 4762 Stainless + Captive Billet Barrel Nut',
    insertType: 'Bolted outrigger lug integrated with CNC mid-coupler collar',
    loadRole: 'Primary cockpit tub lateral shear & canopy coaming anchor',
  },
  {
    id: 'hp_rear_stay_l',
    label: 'Rear Seatstay Bracket (-Z)',
    zone: 'rear_seatstay_bracket',
    side: 'left',
    pos1P: [-0.46, 0.575, -0.175],
    pos2P: [-1.08, 0.575, -0.175],
    frameAnchor1P: [-0.42, 0.56, -0.055],
    frameAnchor2P: [-1.04, 0.56, -0.055],
    fastenerSpec: 'M8x22 ISO 4762 Stainless + Vibration Isolator Bush',
    insertType: 'Clamped billet clevis bracket on upper rear seatstay',
    loadRole: 'Kammback tail & trunk hatch vertical cantilever support',
  },
  {
    id: 'hp_rear_stay_r',
    label: 'Rear Seatstay Bracket (+Z)',
    zone: 'rear_seatstay_bracket',
    side: 'right',
    pos1P: [-0.46, 0.575, 0.175],
    pos2P: [-1.08, 0.575, 0.175],
    frameAnchor1P: [-0.42, 0.56, 0.055],
    frameAnchor2P: [-1.04, 0.56, 0.055],
    fastenerSpec: 'M8x22 ISO 4762 Stainless + Vibration Isolator Bush',
    insertType: 'Clamped billet clevis bracket on upper rear seatstay',
    loadRole: 'Kammback tail & trunk hatch vertical cantilever support',
  },
] as const;

/** Auxiliary aft coupler stabilizers active when the 620 mm 2P tandem insert is bolted in */
export const RECUMBENT_TANDEM_AUX_HARDPOINTS: readonly { id: string; side: 'left' | 'right'; pos: Vec3M }[] = [
  { id: 'hp_aft_coupler_l', side: 'left', pos: [-0.84, 0.205, -0.245] },
  { id: 'hp_aft_coupler_r', side: 'right', pos: [-0.84, 0.205, 0.245] },
];

export function getRecumbentBoltOnHardpoints(twoSeaterMode: boolean): Array<{
  spec: RecumbentHardpointSpec;
  position: Vec3M;
  frameAnchor: Vec3M;
}> {
  return RECUMBENT_BOLT_ON_HARDPOINTS.map((spec) => ({
    spec,
    position: twoSeaterMode ? spec.pos2P : spec.pos1P,
    frameAnchor: twoSeaterMode ? spec.frameAnchor2P : spec.frameAnchor1P,
  }));
}

export function getRecumbentPlatformConfig(twoSeaterMode: boolean) {
  const stretchM = twoSeaterMode
    ? RECUMBENT_PLATFORM_DATUMS.twoSeater.stretchM
    : RECUMBENT_PLATFORM_DATUMS.oneSeater.stretchM;
  return {
    twoSeaterMode,
    stretchM,
    stretchMm: Math.round(stretchM * 1000),
    rearAxle: twoSeaterMode
      ? RECUMBENT_PLATFORM_DATUMS.twoSeater.rearAxle
      : RECUMBENT_PLATFORM_DATUMS.oneSeater.rearAxle,
    wheelbaseMm: twoSeaterMode
      ? RECUMBENT_PLATFORM_DATUMS.twoSeater.wheelbaseMm
      : RECUMBENT_PLATFORM_DATUMS.oneSeater.wheelbaseMm,
    tailX: RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.tailBaseX - stretchM,
    centerToTailSplitX: RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.centerToTailSplitBaseX - stretchM,
    overallFairingLengthMm: twoSeaterMode
      ? RECUMBENT_PLATFORM_DATUMS.twoSeater.overallFairingLengthMm
      : RECUMBENT_PLATFORM_DATUMS.oneSeater.overallFairingLengthMm,
    hardpoints: getRecumbentBoltOnHardpoints(twoSeaterMode),
  };
}

// =============================================================================
// 3. SHOP-FLOOR MOLD DFM STANDARD & 4-TIER MATERIAL MATRIX
// =============================================================================

export const RECUMBENT_MOLD_DFM_STANDARD = {
  minDraftDeg: 3.5,
  fdmDraftDeg: 4.0,
  totalFlangeWidthMm: 58,
  dovetailTileMaxMm: 220,
  dovetailAngleDeg: 15,
  dovetailWidthMm: 14,
  dovetailDepthMm: 10,
  dovetailPrintSlipMm: 0.25,
  pinSlipMm: 0.2,
  bladderStemSpec: 'AN-4 (7/16"-20) platinum-silicone bladder inflation stem (6–8 bar)',
  washoutDrainRangeMm: [28, 36] as readonly [number, number],
  flangeZones: [
    {
      zoneIndex: 1,
      name: 'Pinch-Off / Flash Land',
      rangeFromCavityMm: [0, 6],
      featureSpec: '0.15 mm shear relief step on mating half for clean epoxy flash trim',
    },
    {
      zoneIndex: 2,
      name: 'Resin Catch Moat',
      rangeFromCavityMm: [6, 14],
      featureSpec: '3.0 x 2.5 mm continuous gutter trapping excess resin inboard of O-ring',
    },
    {
      zoneIndex: 3,
      name: 'Inboard Silicone O-Ring Seal',
      rangeFromCavityMm: [14, 22],
      featureSpec: '3.6 x 2.4 mm continuous vacuum groove strictly inboard of all clamp bolts',
    },
    {
      zoneIndex: 4,
      name: 'M8 Clamp Bolts + Asymmetric Dowels + Pry Notches',
      rangeFromCavityMm: [22, 44],
      featureSpec: 'M8 (8.6 mm) bolts on 85–105 mm pitch, Ø8 mm H7/g6 tapered dowels, 4x 18x12x5 mm pry slots',
    },
    {
      zoneIndex: 5,
      name: 'R6 Vacuum-Bag Runout Skirt',
      rangeFromCavityMm: [44, 58],
      featureSpec: '14 mm R6 radiused apron preventing nylon bag bridging under -0.95 bar pull',
    },
  ] as readonly MoldFlangeZoneSpec[],
} as const;

export const MOLD_MATERIAL_TIER_SPECS: Record<MoldMaterialTier, MoldMaterialTierSpec> = {
  petg_t1: {
    tier: 'petg_t1',
    shortLabel: 'T1 PETG',
    name: 'T1 PETG / ABS-GF Direct FDM Mold',
    cureTempLimitC: 50,
    pullLifeRange: '1–3 pulls',
    recommendedProcess: 'Room-temp wet layup / fit-check prototype / master plug',
    prepSummary: '2K filler primer -> 400–1200 wet sand -> 5x carnauba wax + PVA release',
    primaryHex: 0x38bdf8,
    secondaryHex: 0x0284c7,
    metalness: 0.18,
    roughness: 0.36,
    clearcoat: 0.45,
    opacity: 0.42,
  },
  pa12cf_t2: {
    tier: 'pa12cf_t2',
    shortLabel: 'T2 PA12-CF',
    name: 'T2 PA12-CF / PC-CF High-Temp FDM Mold',
    cureTempLimitC: 130,
    pullLifeRange: '5–20 pulls',
    recommendedProcess: 'VARTM resin infusion / OOA prepreg in 220 mm dovetail tiles',
    prepSummary: 'High-temp pore sealer -> 1500 wet sand -> semi-permanent release coat',
    primaryHex: 0x334155,
    secondaryHex: 0x475569,
    metalness: 0.34,
    roughness: 0.38,
    clearcoat: 0.55,
    opacity: 0.5,
  },
  cfrp_splash_t3: {
    tier: 'cfrp_splash_t3',
    shortLabel: 'T3 CFRP Splash',
    name: 'T3 CNC PU Tooling Board -> CFRP/Epoxy Splash Mold',
    cureTempLimitC: 160,
    pullLifeRange: '50–300 pulls',
    recommendedProcess: 'Production autoclave / oven prepreg (CTE-matched ~2 ppm/°C)',
    prepSummary: 'CNC high-density PU master -> tooling gelcoat + 8-ply carbon/epoxy splash',
    primaryHex: 0x0f766e,
    secondaryHex: 0x1e293b,
    metalness: 0.42,
    roughness: 0.22,
    clearcoat: 0.85,
    opacity: 0.48,
  },
  billet_7075_t4: {
    tier: 'billet_7075_t4',
    shortLabel: 'T4 7075 Billet',
    name: 'T4 CNC 7075-T6 Matched Billet Aluminum Die',
    cureTempLimitC: 200,
    pullLifeRange: '500–5,000+ pulls',
    recommendedProcess: 'High-pressure bladder/compression molding & heated thermoform bucks',
    prepSummary: 'Ra 0.8 um polish, Type III hard anodize, hardened steel H7 dowel bushings',
    primaryHex: 0xcbd5e1,
    secondaryHex: 0x94a3b8,
    metalness: 0.86,
    roughness: 0.22,
    clearcoat: 0.35,
    opacity: 0.52,
  },
};

// =============================================================================
// 4. SHARED 1P/2P RECUMBENT & MODEL Y MOLD DIE TABLE
// =============================================================================

export const RECUMBENT_SHARED_MOLD_DIES: readonly RecumbentMoldDieSpec[] = [
  {
    id: 'die_recumbent_spine_1p',
    name: 'Master Recumbent Folding Spine Clamshell',
    shortLabel: 'Spine Die (1P/2P)',
    sharedAcross: ['rtrike_08', 'model_y_14'],
    supports1PAnd2P: true,
    dieGroup: 'shared_chassis',
    partingPlane: 'Y=0 Stepped Clamshell (±14 mm rear stay step)',
    draftDeg: 3.5,
    fdmDraftDeg: 4.0,
    fdmTilesPerHalf1P: 8,
    fdmTilesPerHalf2P: 8,
    bladderPorts: ['AN-4 front crank-boom stem (x=+480)', 'AN-4 rear stay bleed tap (x=-780/-1400)'],
    washoutPorts: ['Ø32 mm flanged soluble-core drain at mid-coupler belly (x=-220, z=250)'],
    mandrels: [
      'Telescoping crank-boom bore mandrel (Ø48 mm)',
      'Mid-coupler CNC sleeve mandrel (x=-220)',
      'Rear dropout axle bar (135 QR / 10x14 torque) + left brake caliper pins',
    ],
    recommendedTier: 'pa12cf_t2',
    scadFile: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
    scadModule: 'eb_recumbent_spine_mold(tandem=false)',
    notes: 'Master chassis die shared verbatim between Classic Recumbent and Model Y Electric Aeromobile.',
  },
  {
    id: 'die_recumbent_tandem_stretch_620',
    name: '620 mm 2P Inline Tandem Spine Extension Insert Die',
    shortLabel: '2P 620mm Spine Insert',
    sharedAcross: ['rtrike_08', 'model_y_14'],
    supports1PAnd2P: true,
    dieGroup: 'tandem_2p_insert',
    partingPlane: 'Y=0 Bolted Center Insert (x=-220..-840 mm)',
    draftDeg: 3.5,
    fdmDraftDeg: 4.0,
    fdmTilesPerHalf1P: 0,
    fdmTilesPerHalf2P: 4,
    bladderPorts: ['Continuous pass-through bladder bridge linking 1P nose & rear stay'],
    washoutPorts: ['Ø32 mm secondary washout boss at aft coupler (x=-840, z=250)'],
    mandrels: [
      'Twin CNC billet coupler collar mandrels (x=-220 & x=-840)',
      'Stoker seat-rail & footrest boss locator pins',
      'Auxiliary 2P fairing outrigger bosses (y=±255)',
    ],
    recommendedTier: 'pa12cf_t2',
    scadFile: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
    scadModule: 'eb_recumbent_spine_mold(tandem=true, insert_only=true)',
    notes: 'Bolts directly into the x=-220 mm coupler face of the 1P master spine mold to stretch WB from 1,140 to 1,760 mm.',
  },
  {
    id: 'die_recumbent_crossbeam',
    name: 'Bowed Front Axle Crossbeam & Kingpin Matched Die',
    shortLabel: 'Crossbeam Die (Z=0)',
    sharedAcross: ['rtrike_08', 'model_y_14'],
    supports1PAnd2P: true,
    dieGroup: 'shared_chassis',
    partingPlane: 'Z=0 Top/Bottom Matched Die (zero undercut across ±445 mm track)',
    draftDeg: 3.5,
    fdmDraftDeg: 4.0,
    fdmTilesPerHalf1P: 5,
    fdmTilesPerHalf2P: 5,
    bladderPorts: ['AN-4 central T-junction inflation stem (x=+305, z=325)'],
    washoutPorts: ['Ø28 mm belly extraction drain at spine intersection (x=+305, z=240)'],
    mandrels: [
      'Left & Right CNC steel kingpin bore mandrels (12° KPI / 8° caster at y=±345)',
      'Forward crossbeam fairing hardpoint pylon pins (x=+308, y=±195)',
      'Central hydroformed spine socket plug',
    ],
    recommendedTier: 'cfrp_splash_t3',
    scadFile: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
    scadModule: 'eb_recumbent_crossbeam_mold()',
    notes: 'Eliminates vertical kingpin undercuts by splitting horizontally along Z=265 mm datum.',
  },
  {
    id: 'die_recumbent_bucket_seat',
    name: 'Contoured S-Curved Carbon Bucket Seat Matched Die',
    shortLabel: 'Bucket Seat Die (1P/2P)',
    sharedAcross: ['rtrike_08', 'model_y_14'],
    supports1PAnd2P: true,
    dieGroup: 'shared_chassis',
    partingPlane: 'Contoured Female Cavity + Male Vacuum Compaction Caul',
    draftDeg: 4.0,
    fdmDraftDeg: 4.5,
    fdmTilesPerHalf1P: 4,
    fdmTilesPerHalf2P: 4,
    bladderPorts: ['Vacuum-bag infusion tap at headrest crown & lumbar ridge'],
    washoutPorts: ['Open clamshell — no sacrificial washout core required'],
    mandrels: [
      '4x M6 stainless seat-rail mounting insert locator pins',
      'Curved headrest clamp bracket boss pins',
    ],
    recommendedTier: 'cfrp_splash_t3',
    scadFile: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
    scadModule: 'eb_recumbent_seat_mold()',
    notes: 'Single ergonomic S-curve die produces both the 1P pilot seat and the 2P stoker seat identically.',
  },
  {
    id: 'die_modely_fairing_nose',
    name: 'Model Y Section 1 — Bolt-On Nose Cone Clamshell Die',
    shortLabel: 'Fairing S1: Nose Cone',
    sharedAcross: ['model_y_14'],
    supports1PAnd2P: true,
    dieGroup: 'aeromobile_fairing',
    partingPlane: 'Y=0 Clamshell (x=+860..+180 mm) + ±Y Wheel-Well Arch Slide Plugs',
    draftDeg: 3.5,
    fdmDraftDeg: 4.0,
    fdmTilesPerHalf1P: 8,
    fdmTilesPerHalf2P: 8,
    bladderPorts: ['AN-4 resin feed manifold along belly keel (z=145)', 'High-point breather at x=+185'],
    washoutPorts: ['Ø30 mm nose duct washout port behind NACA splitter'],
    mandrels: [
      'Left & Right removable front wheel-well arch slide-core plugs (R=315 mm)',
      'Twin NACA nose cooling intake slide cores',
      'Forward pylon hardpoint locator pins (x=+308, y=±195)',
    ],
    recommendedTier: 'cfrp_splash_t3',
    scadFile: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
    scadModule: 'eb_modely_fairing_mold(tandem=false, section="nose")',
    notes: '100% reused across both 1P and 2P Model Y aeromobile builds via bolted x=+180 mm mating flange.',
  },
  {
    id: 'die_modely_fairing_center',
    name: 'Model Y Section 2 — Cockpit Tub Die + 620 mm 2P Stretch Insert',
    shortLabel: 'Fairing S2: Cockpit Tub',
    sharedAcross: ['model_y_14'],
    supports1PAnd2P: true,
    dieGroup: 'aeromobile_fairing',
    partingPlane: 'Y=0 Clamshell (x=+180..-500 mm; +620 mm bolted insert to -1120 mm)',
    draftDeg: 3.5,
    fdmDraftDeg: 4.0,
    fdmTilesPerHalf1P: 8,
    fdmTilesPerHalf2P: 14,
    bladderPorts: ['AN-4 keel vacuum line + stepped canopy coaming breather ports'],
    washoutPorts: ['Ø36 mm keel battery-bay & ESC chill-plate extraction port (z=145)'],
    mandrels: [
      'Stepped EPDM canopy coaming rebate bar',
      'Keel 960Wh battery drawer & 6061-T6 ESC chill-plate locator block',
      'Mid-coupler outrigger hardpoint pins (x=-220) + 2P targa roll-hoop arch core (x=-460)',
    ],
    recommendedTier: 'cfrp_splash_t3',
    scadFile: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
    scadModule: 'eb_modely_fairing_mold(tandem=true, section="center")',
    notes: 'Modular 620 mm cockpit stretch die bolts directly onto the aft flange to convert 1P tub into 2P tandem.',
  },
  {
    id: 'die_modely_fairing_tail',
    name: 'Model Y Section 3 — Kammback Tail & Trunk Hatch Die',
    shortLabel: 'Fairing S3: Kammback Tail',
    sharedAcross: ['model_y_14'],
    supports1PAnd2P: true,
    dieGroup: 'aeromobile_fairing',
    partingPlane: 'Y=0 Clamshell (580 mm span; x=-500..-1080 in 1P, -1120..-1700 in 2P)',
    draftDeg: 3.5,
    fdmDraftDeg: 4.0,
    fdmTilesPerHalf1P: 6,
    fdmTilesPerHalf2P: 6,
    bladderPorts: ['AN-4 Kammback tail-edge breather tap'],
    washoutPorts: ['Open rear trunk hatch window provides direct core & bag extraction'],
    mandrels: [
      'Hinged trunk hatch stepped EPDM joggle perimeter die',
      'Rear seatstay hardpoint bracket locator pins',
      'Full-width Kammback LED bar & rear diffuser strake inserts',
    ],
    recommendedTier: 'cfrp_splash_t3',
    scadFile: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
    scadModule: 'eb_modely_fairing_mold(tandem=false, section="tail")',
    notes: 'Identical Kammback tail mold bolts to either the 1P cockpit flange (-500) or the 2P stretch flange (-1120).',
  },
  {
    id: 'die_modely_canopy_buck',
    name: 'Model Y Canopy Thermoforming Buck & Wheel-Well Arch Plugs',
    shortLabel: 'Canopy Buck + Arch Plugs',
    sharedAcross: ['model_y_14'],
    supports1PAnd2P: true,
    dieGroup: 'canopy_thermoform',
    partingPlane: 'Male Heated Drape-Form Buck (crown y=1.03m / 1.06m) + ±Y Wheel Plugs',
    draftDeg: 5.0,
    fdmDraftDeg: 5.0,
    fdmTilesPerHalf1P: 6,
    fdmTilesPerHalf2P: 11,
    bladderPorts: ['Multi-zone Ø1.5 mm vacuum drape-form platen perforations'],
    washoutPorts: ['Solid temperature-controlled male thermoforming buck (no washout core)'],
    mandrels: [
      'Pilot bubble buck (x=+340..-480, crown z=1030 mm)',
      '2P modular stoker bubble buck (x=-460..-1100, crown z=1060 mm)',
      'Front hinge clevis & dual gas-strut trim-line scribe grooves',
    ],
    recommendedTier: 'billet_7075_t4',
    scadFile: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
    scadModule: 'eb_modely_fairing_mold(tandem=true, section="canopy_buck")',
    notes: 'CNC 7075-T6 or high-temp tooling-board male buck for optical-grade 3 mm smoked polycarbonate canopies.',
  },
] as const;

// =============================================================================
// 5. PRE-MADE SHELL SPECIFICATION (`recumbent_aero_shell`)
// =============================================================================

export const RECUMBENT_AERO_SHELL_SPEC: RecumbentAeroShellSpec = {
  id: 'recumbent_aero_shell',
  name: 'Recumbent & Model Y Aero Pre-Made Shell System',
  shortLabel: 'Recumbent / Aero',
  tagline:
    'Shared 1P/2P carbon spine, crossbeam & bucket-seat shells with bolt-on 3-piece sandwich aeromobile shell conversion.',
  sharedAcross: ['rtrike_08', 'model_y_14'],
  supports1PAnd2P: true,
  wallZonesMm: {
    jointMm: 5.8,
    tubeMm: 2.8,
    fairingMm: 1.5,
  },
  bondlineMm: 0.25,
  halfWidthSpineMm: 36,
  fairingWaistHalfMm: 295,
  estimatedMassKg1P: {
    chassisShellKg: 2.45,
    boltOnFairingKitKg: 5.85,
    combinedModelYKg: 8.3,
  },
  estimatedMassKg2P: {
    chassisShellKg: 2.45,
    tandemStretchSleeveKg: 0.92,
    boltOnFairingKitKg: 7.45,
    combinedModelYKg: 10.82,
  },
  galvanicIsolation: {
    alloyScarfAngleDeg: 18,
    scarfOverlapMm: 32,
    antiRotationSplines: 6,
    eGlassVeilThicknessMm: 0.15,
    eGlassArealWeightGsm: 80,
    adhesiveSpec: 'Toughened structural methacrylate/epoxy with 0.25 mm glass micro-bead bondline control',
  },
  internalConduits: [
    {
      id: 'conduit_front_brakes',
      label: 'Front L/R Hydraulic Brake Tunnels',
      diameterMm: 12,
      route: 'Cockpit USS master cylinders -> spine tee -> bowed crossbeam interior -> L/R kingpin calipers',
      appliesTo: ['rtrike_08', 'model_y_14'],
    },
    {
      id: 'conduit_rear_brake',
      label: 'Rear Left Hydraulic Brake Tunnel',
      diameterMm: 12,
      route: 'Left spine wall -> mid-coupler quick-disconnect bulkhead (+620 mm 2P jumper) -> rear left dropout',
      appliesTo: ['rtrike_08', 'model_y_14'],
    },
    {
      id: 'conduit_drivetrain_hv',
      label: 'Derailleur Shift & 48V Motor Phase Tunnel',
      diameterMm: 16,
      route: 'Right spine wall -> keel battery bay (Model Y) -> 2P coupler pass-through -> rear drive dropout',
      appliesTo: ['rtrike_08', 'model_y_14'],
    },
  ],
  weatherSeals: [
    {
      id: 'keel_battery_drawer',
      label: 'Keel 960Wh Battery Slide-Drawer Seal',
      profileMm: '8.0 x 6.0 mm hollow EPDM D-seal in stepped gland',
      material: 'Closed-cell EPDM 60 Shore A',
      ipRating: 'IP66',
      appliesTo: ['model_y_14'],
    },
    {
      id: 'canopy_coaming_1p',
      label: '1P Pilot Fighter Canopy Coaming Seal',
      profileMm: '7.0 x 5.0 mm bulb EPDM pinch-weld weatherstrip',
      material: 'UV-stabilized EPDM 55 Shore A',
      ipRating: 'IP65',
      appliesTo: ['model_y_14'],
    },
    {
      id: 'canopy_coaming_2p',
      label: '2P Stoker Canopy & Targa Arch Seal',
      profileMm: '7.0 x 5.0 mm bulb EPDM + central targa compression gasket',
      material: 'UV-stabilized EPDM 55 Shore A',
      ipRating: 'IP65',
      appliesTo: ['model_y_14'],
    },
    {
      id: 'kammback_trunk_hatch',
      label: 'Rear Kammback Trunk Hatch Seal',
      profileMm: '6.0 x 5.0 mm D-profile EPDM perimeter lip',
      material: 'Closed-cell EPDM 55 Shore A',
      ipRating: 'IP65',
      appliesTo: ['model_y_14'],
    },
  ],
  thermalManagement: {
    chillPlateDimensionsMm: [145, 76, 8],
    chillPlateAlloy: 'Anodized 6061-T6 bonded via 0.15 mm E-glass isolator & thermal pad',
    intakeType: 'Twin forward nose NACA ram-air ducts feeding keel plenum',
    exhaustType: '6x angled belly exhaust louver gills behind ESC chill-plate',
    mountingBosses: '4x M5 blind stainless inserts with 2.0 W/mK silicone thermal pad',
  },
  scadFile: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
  scadModules: [
    'eb_recumbent_spine_mold',
    'eb_recumbent_crossbeam_mold',
    'eb_recumbent_seat_mold',
    'eb_modely_fairing_mold',
  ],
  highlights: [
    '3-zone graduated carbon schedule: 5.8 mm joints / 2.8 mm spine tubes / 1.5 mm foam-cored sandwich fairing',
    '18° CNC alloy scarf sleeves isolated from CFRP by 0.15 mm E-glass veil prevent galvanic corrosion',
    'Molded internal brake & 48V phase-wire tunnels pass cleanly through the x=-220 mm 1P/2P coupler',
    'Bolt-on 3-piece Model Y fairing anchors directly onto all 6 Recumbent chassis hardpoints with EPDM seals',
  ],
};

// =============================================================================
// 6. SHARED 1P/2P PART LIBRARY REUSE DESCRIPTORS (FOR WAVE 2 PART LIBRARY)
// =============================================================================

export const RECUMBENT_SHARED_PART_DESCRIPTORS: readonly RecumbentSharedPartDescriptor[] = [
  {
    id: 'rec_spine_1p',
    sku: 'SPK-REC-SPINE-1P',
    category: 'frames',
    name: 'Shared 1P Recumbent Folding Spine Chassis',
    shortLabel: '1P Recumbent Spine',
    summary:
      'Hydroformed / CFRP monocoque main recumbent spine with CNC mid-frame folding coupler (x=-220) and 6 bolt-on fairing hardpoints; shared verbatim by Classic Recumbent & Model Y.',
    sharedAcross: ['rtrike_08', 'model_y_14'],
    supports1PAnd2P: true,
    reuseMode: 'shared_verbatim',
    costUsd: 540,
    massG: 2650,
    fabrication: ['hybrid_mold', 'cnc_6061', 'tube_to_tube_cf'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
      moduleName: 'eb_recumbent_spine_mold',
      defaultParams: { tandem: false },
      tileCount: 16,
    },
    interfaceNotes: '1,140 mm 1P WB; accepts 620 mm tandem stretch sleeve at x=-220 mm coupler.',
    tags: ['recumbent', 'model_y', 'shared_platform', '1p', '2p_ready', 'folding_coupler'],
  },
  {
    id: 'rec_tandem_stretch_620',
    sku: 'SPK-REC-STRETCH-620',
    category: 'frames',
    name: '620 mm 2P Inline Tandem Extension Spine & Collar Kit',
    shortLabel: '620mm 2P Stretch',
    summary:
      'Bolted 620 mm hydroformed/carbon tandem extension spine inserting at x=-220..-840 mm with twin CNC billet collar clamps, stoker seat rails, and quick-disconnect conduit couplers.',
    sharedAcross: ['rtrike_08', 'model_y_14'],
    supports1PAnd2P: true,
    reuseMode: 'modular_2p_insert',
    costUsd: 295,
    massG: 1180,
    fabrication: ['hybrid_mold', 'cnc_6061', 'fdm_220mm'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
      moduleName: 'eb_recumbent_spine_mold',
      defaultParams: { tandem: true, insert_only: true },
      tileCount: 8,
    },
    interfaceNotes: 'Stretches wheelbase cleanly from 1,140 mm (1P) to 1,760 mm (2P) on both Classic Recumbent & Model Y.',
    tags: ['tandem', '2p_upgrade', '620mm_stretch', 'shared_platform', 'billet_collar'],
  },
  {
    id: 'rec_crossbeam_ackermann',
    sku: 'SPK-REC-XBEAM-890',
    category: 'forks',
    name: 'Bowed Front Axle Crossbeam & Ackermann Kingpin Assembly',
    shortLabel: 'Ackermann Crossbeam',
    summary:
      'Rearward-bowed 890 mm track front crossbeam with CNC steel kingpin barrels (12° KPI / 8° caster), live Ackermann tie-rods, inward 180 mm disc caliper mounts, and 2 forward fairing pylons.',
    sharedAcross: ['rtrike_08', 'model_y_14'],
    supports1PAnd2P: true,
    reuseMode: 'shared_verbatim',
    costUsd: 380,
    massG: 2150,
    fabrication: ['hybrid_mold', 'cnc_6061'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
      moduleName: 'eb_recumbent_crossbeam_mold',
      tileCount: 10,
    },
    interfaceNotes: 'frontX=360 mm, trackHalf=445 mm, kingpinHalf=345 mm; 20" stub-axle wheels with zero scrub conflict.',
    tags: ['trike_front', 'ackermann', 'kingpin', 'shared_platform', '12deg_kpi'],
  },
  {
    id: 'rec_mesh_bucket_seat',
    sku: 'SPK-REC-SEAT-SCURVE',
    category: 'seats',
    name: 'Contoured S-Curved Recumbent Mesh / Carbon Bucket Seat',
    shortLabel: 'Recumbent Bucket Seat',
    summary:
      'Ergonomic S-curved carbon/breathable-mesh bucket seat with lumbar curve and adjustable headrest; single mold produces identical 1P pilot and 2P stoker seats (+30 mm stoker rail lift).',
    sharedAcross: ['rtrike_08', 'model_y_14'],
    supports1PAnd2P: true,
    reuseMode: 'shared_verbatim',
    costUsd: 215,
    massG: 1320,
    fabrication: ['hybrid_mold', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
      moduleName: 'eb_recumbent_seat_mold',
      tileCount: 8,
    },
    interfaceNotes: 'Pilot anchor [-170, 365, 0] mm; 2P stoker anchor [-780, 395, 0] mm (+30 mm sightline).',
    tags: ['bucket_seat', 'recumbent', '1p_and_2p', 'shared_mold', 'ergonomic'],
  },
  {
    id: 'rec_telescoping_boom',
    sku: 'SPK-REC-BOOM-BSA68',
    category: 'drivetrains',
    name: 'Telescoping Front Crank Boom & Dual-Idler Chain Drive',
    shortLabel: 'Telescoping Crank Boom',
    summary:
      '120 mm sliding BSA 68 mm telescoping front crank boom with 48T spider chainring and analytic dual-idler under-seat ISO 606 roller chain guide spanning both 1P and 2P lengths.',
    sharedAcross: ['rtrike_08', 'model_y_14'],
    supports1PAnd2P: true,
    reuseMode: 'shared_verbatim',
    costUsd: 245,
    massG: 1640,
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
      moduleName: 'eb_recumbent_spine_mold',
      defaultParams: { with_mandrels: true },
    },
    interfaceNotes: 'BSA 68 mm shell at nominal [560, 380, 0] mm; +68 mm drive-side chainline clears keel battery.',
    tags: ['crank_boom', 'bsa_68', 'iso606_chain', 'bike_fit', 'shared_platform'],
  },
  {
    id: 'my14_bolt_on_aero_fairing',
    sku: 'SPK-MY14-AERO-3PC',
    category: 'frame_shells',
    name: 'Model Y Bolt-On 3-Piece Sandwich Aeromobile Fairing',
    shortLabel: 'Model Y 3-Pc Fairing',
    summary:
      'Modular foam-cored 3K CFRP aerodynamic teardrop shell (Nose Cone + Center Cockpit Tub + optional 620 mm 2P stretch insert + Kammback Tail & Trunk Hatch) bolting onto the 6 Recumbent hardpoints.',
    sharedAcross: ['model_y_14'],
    supports1PAnd2P: true,
    reuseMode: 'bolt_on_conversion',
    costUsd: 1180,
    massG: 5850,
    fabrication: ['hybrid_mold', 'fdm_220mm'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
      moduleName: 'eb_modely_fairing_mold',
      defaultParams: { tandem: false, section: 'all' },
      tileCount: 44,
    },
    interfaceNotes: 'x=+860..-1080 mm (1P) / -1700 mm (2P), belly y=145 mm, waist 590 mm; EPDM sealed trunk & ESC chill-plate.',
    tags: ['aeromobile', 'bolt_on_fairing', 'sandwich_cfrp', 'kammback', '1p_and_2p'],
  },
  {
    id: 'my14_canopy_kit_1p_2p',
    sku: 'SPK-MY14-CANOPY-1P2P',
    category: 'frame_shells',
    name: 'Model Y Smoked Polycarbonate Fighter Canopy Kit (1P / 2P)',
    shortLabel: 'Fighter Canopy 1P/2P',
    summary:
      'Thermoformed 3 mm smoked polycarbonate front hinged canopy (crown y=1.03 m, 62° lift on dual gas struts) plus modular 2P carbon targa roll-hoop arch & rear stoker bubble (crown y=1.06 m).',
    sharedAcross: ['model_y_14'],
    supports1PAnd2P: true,
    reuseMode: 'bolt_on_conversion',
    costUsd: 460,
    massG: 2150,
    fabrication: ['hybrid_mold', 'cnc_6061'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
      moduleName: 'eb_modely_fairing_mold',
      defaultParams: { tandem: true, section: 'canopy_buck' },
      tileCount: 11,
    },
    interfaceNotes: 'Forward hinge [340, 640, 0] mm; >=65 mm helmet clearance; UV-stabilized EPDM coaming weatherstrip.',
    tags: ['canopy', 'thermoform', 'targa_hoop', 'epdm_seal', '1p_and_2p'],
  },
  {
    id: 'my14_keel_battery_960wh',
    sku: 'SPK-MY14-BATT-960WH',
    category: 'power_batteries',
    name: 'Model Y 48V 20Ah (960Wh) Low-CG Under-Spine Keel Battery',
    shortLabel: '960Wh Keel Battery',
    summary:
      'Slide-out IP66 EPDM-sealed 48V 960Wh under-spine lithium battery drawer clamping beneath the reused Recumbent spine (y=165..238 mm, clear of +Z chainline) with 6061-T6 ESC belly chill-plate.',
    sharedAcross: ['model_y_14'],
    supports1PAnd2P: true,
    reuseMode: 'bolt_on_conversion',
    costUsd: 620,
    massG: 4850,
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
      moduleName: 'eb_modely_fairing_mold',
      defaultParams: { section: 'center' },
    },
    interfaceNotes: '48V nominal; pairs with rear 26" structural-hub pedal-assist motor; clears +68 mm chainline.',
    tags: ['48v', '960wh', 'keel_battery', 'ip66_epdm', 'esc_chill_plate'],
  },
] as const;

// =============================================================================
// 7. HELPER METRICS FOR WAVE 2 BUILD TAB & TOOLING UI
// =============================================================================

export interface RecumbentMoldSummary {
  modelId: RecumbentPlatformModelId;
  twoSeaterMode: boolean;
  materialTier: MoldMaterialTier;
  activeDies: RecumbentMoldDieSpec[];
  sharedDieCount: number;
  totalFdmTilesBothHalves: number;
  wheelbaseMm: number;
  stretchMm: number;
}

export function getRecumbentMoldSummary(
  modelId: RecumbentPlatformModelId,
  twoSeaterMode: boolean,
  materialTier?: MoldMaterialTier
): RecumbentMoldSummary {
  const tier: MoldMaterialTier =
    materialTier ?? (modelId === 'model_y_14' ? 'cfrp_splash_t3' : 'pa12cf_t2');
  const activeDies = RECUMBENT_SHARED_MOLD_DIES.filter((die) => {
    if (!die.sharedAcross.includes(modelId)) return false;
    if (die.id === 'die_recumbent_tandem_stretch_620' && !twoSeaterMode) return false;
    return true;
  });
  const sharedDieCount = activeDies.filter(
    (d) => d.sharedAcross.includes('rtrike_08') && d.sharedAcross.includes('model_y_14')
  ).length;
  const totalFdmTilesBothHalves = activeDies.reduce((acc, die) => {
    const perHalf = twoSeaterMode ? die.fdmTilesPerHalf2P : die.fdmTilesPerHalf1P;
    // Canopy buck is a single male tool; clamshells & matched dies have 2 halves
    const halves = die.dieGroup === 'canopy_thermoform' ? 1 : 2;
    return acc + perHalf * halves;
  }, 0);
  const cfg = getRecumbentPlatformConfig(twoSeaterMode);
  return {
    modelId,
    twoSeaterMode,
    materialTier: tier,
    activeDies,
    sharedDieCount,
    totalFdmTilesBothHalves,
    wheelbaseMm: cfg.wheelbaseMm,
    stretchMm: cfg.stretchMm,
  };
}
