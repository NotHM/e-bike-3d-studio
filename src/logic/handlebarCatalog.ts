import type { BikeModelId } from '../types/studio';

export type HandlebarStyleId =
  | 'stock'
  | 'bmx_high_rise'
  | 'flat'
  | 'road_drop'
  | 'classic_drop'
  | 'riser'
  | 'v_high_rise'
  | 'goat_horn'
  | 'butterfly'
  | 'bullhorn'
  | 'aero_tt_basebar'
  | 'swept_cruiser_ape'
  | 'moto_fatbar'
  | 'clip_on_sport'
  | 'uss_twinstick'
  | 'velo_tiller';

export type HandlebarCustomStyleId = Exclude<HandlebarStyleId, 'stock'>;

export type CockpitMountType =
  | 'steerer_stem'
  | 'bayonet_aero'
  | 'moto_triple'
  | 'fork_clipon'
  | 'indirect_mast'
  | 'uss_underseat'
  | 'tiller_center';

export interface HandlebarSpec {
  id: HandlebarCustomStyleId;
  name: string;
  shortLabel: string;
  category: 'upright' | 'mtb' | 'road' | 'touring' | 'aero' | 'moto' | 'recumbent';
  description: string;
  defaultWidthMm: number;
  minWidthMm: number;
  maxWidthMm: number;
  riseMm: number;
  reachMm: number;
  dropMm: number;
  clampDiameterMm: number;
  /** Alias matching Part Library & compatibility clamp OD field (mm) */
  clampOdMm: number;
  tubeDiameterMm: number;
  /** Cockpit mechanical interface style */
  cockpitMountType: CockpitMountType;
  /** Primary bar finish style */
  finishStyle: 'matte_black' | 'espresso_tape' | 'brushed_silver';
  /** Anodized grip lock-on collar / trim accent hex */
  collarHex: number;
  /** Estimated alloy/carbon bar weight (g) */
  weightGrams: number;
  /** Hand grip position relative to stem clamp [forward_m, up_m, width_fraction] */
  gripAnchor: { forwardM: number; upM: number; widthFraction: number };
  /** Optional forearm armrest pad center relative to stem clamp (for Aero TT extensions) */
  armrestPadAnchor?: { forwardM: number; upM: number; halfSpanM: number };
  /** Vehicles where this bar is a default or approved ergonomic upgrade */
  recommendedModels: BikeModelId[];
  /** Vehicles where this bar is physically or ergonomically incompatible */
  avoidModels: BikeModelId[];
}

export const HANDLEBAR_CATALOG: Record<HandlebarCustomStyleId, HandlebarSpec> = {
  bmx_high_rise: {
    id: 'bmx_high_rise',
    name: 'BMX High-Rise Bar',
    shortLabel: 'BMX High-Rise',
    category: 'upright',
    description:
      'Tall upright handlebars with welded horizontal crossbar for maximum leverage, control, and retro scrambler stance.',
    defaultWidthMm: 680,
    minWidthMm: 580,
    maxWidthMm: 760,
    riseMm: 205,
    reachMm: -22,
    dropMm: 0,
    clampDiameterMm: 22.2,
    clampOdMm: 22.2,
    tubeDiameterMm: 22.2,
    cockpitMountType: 'steerer_stem',
    finishStyle: 'matte_black',
    collarHex: 0xdc2626,
    weightGrams: 790,
    gripAnchor: { forwardM: -0.022, upM: 0.205, widthFraction: 0.85 },
    recommendedModels: ['scrambler_01', 'cruiser_02', 'cargo_05'],
    avoidModels: ['road_aero_13', 'rtrike_08', 'model_y_14', 'velomobile_10', 'hubless_09', 'tandem_12'],
  },
  flat: {
    id: 'flat',
    name: 'Flat Bar',
    shortLabel: 'Flat Bar',
    category: 'mtb',
    description:
      'Straight, sleek low-profile design with minimal rise and 5° sweep—ideal for hybrid, cargo, trail, and urban bikes.',
    defaultWidthMm: 680,
    minWidthMm: 560,
    maxWidthMm: 780,
    riseMm: 4,
    reachMm: -24,
    dropMm: 0,
    clampDiameterMm: 31.8,
    clampOdMm: 31.8,
    tubeDiameterMm: 22.2,
    cockpitMountType: 'steerer_stem',
    finishStyle: 'matte_black',
    collarHex: 0x2563eb,
    weightGrams: 265,
    gripAnchor: { forwardM: -0.026, upM: 0.004, widthFraction: 0.85 },
    recommendedModels: ['cargo_front_11', 'rtrike_07', 'cargo_05', 'scrambler_01', 'hubless_09'],
    avoidModels: ['road_aero_13', 'rtrike_08', 'model_y_14', 'velomobile_10'],
  },
  road_drop: {
    id: 'road_drop',
    name: 'Road Drop Bar',
    shortLabel: 'Road Drop',
    category: 'road',
    description:
      'Compact curved racing drops wrapped in stitched bar tape with forward reach and aerodynamic lower hooks.',
    defaultWidthMm: 440,
    minWidthMm: 380,
    maxWidthMm: 500,
    riseMm: 4,
    reachMm: 82,
    dropMm: 125,
    clampDiameterMm: 31.8,
    clampOdMm: 31.8,
    tubeDiameterMm: 23.8,
    cockpitMountType: 'steerer_stem',
    finishStyle: 'espresso_tape',
    collarHex: 0x451a03,
    weightGrams: 255,
    gripAnchor: { forwardM: 0.072, upM: 0.008, widthFraction: 0.98 },
    recommendedModels: ['tandem_12', 'road_aero_13'],
    avoidModels: ['scrambler_01', 'cruiser_02', 'cargo_05', 'rtrike_06', 'rtrike_07', 'rtrike_08', 'model_y_14', 'hubless_09', 'velomobile_10'],
  },
  classic_drop: {
    id: 'classic_drop',
    name: 'Classic Drop Bar',
    shortLabel: 'Classic Drop',
    category: 'road',
    description:
      'Traditional brushed-alloy road bar with deep rounded lower bends offering multiple vintage hand positions.',
    defaultWidthMm: 420,
    minWidthMm: 380,
    maxWidthMm: 480,
    riseMm: 2,
    reachMm: 92,
    dropMm: 138,
    clampDiameterMm: 25.4,
    clampOdMm: 25.4,
    tubeDiameterMm: 23.8,
    cockpitMountType: 'steerer_stem',
    finishStyle: 'brushed_silver',
    collarHex: 0x94a3b8,
    weightGrams: 310,
    gripAnchor: { forwardM: 0.078, upM: 0.004, widthFraction: 0.98 },
    recommendedModels: ['tandem_12', 'road_aero_13'],
    avoidModels: ['scrambler_01', 'cruiser_02', 'cargo_05', 'rtrike_06', 'rtrike_07', 'rtrike_08', 'model_y_14', 'hubless_09', 'velomobile_10'],
  },
  riser: {
    id: 'riser',
    name: 'Riser Bar',
    shortLabel: 'Riser Bar',
    category: 'mtb',
    description:
      'Wide trail, cargo & e-MTB handlebar with 46 mm upward rise and ergonomic backsweep for commanding upright leverage.',
    defaultWidthMm: 720,
    minWidthMm: 620,
    maxWidthMm: 800,
    riseMm: 46,
    reachMm: -42,
    dropMm: 0,
    clampDiameterMm: 31.8,
    clampOdMm: 31.8,
    tubeDiameterMm: 22.2,
    cockpitMountType: 'steerer_stem',
    finishStyle: 'matte_black',
    collarHex: 0x2563eb,
    weightGrams: 315,
    gripAnchor: { forwardM: -0.044, upM: 0.045, widthFraction: 0.86 },
    recommendedModels: ['cargo_front_11', 'rtrike_07', 'cargo_05', 'scrambler_01', 'rtrike_06', 'cruiser_02', 'tandem_12', 'hubless_09'],
    avoidModels: ['road_aero_13', 'rtrike_08', 'model_y_14', 'velomobile_10'],
  },
  v_high_rise: {
    id: 'v_high_rise',
    name: 'V High-Rise Bar',
    shortLabel: 'V High-Rise',
    category: 'upright',
    description:
      'Distinctive tall V-shaped cruiser/moto bars with open center and bold upward-sloping outer risers.',
    defaultWidthMm: 680,
    minWidthMm: 580,
    maxWidthMm: 760,
    riseMm: 196,
    reachMm: -20,
    dropMm: 0,
    clampDiameterMm: 31.8,
    clampOdMm: 31.8,
    tubeDiameterMm: 22.2,
    cockpitMountType: 'steerer_stem',
    finishStyle: 'matte_black',
    collarHex: 0xdc2626,
    weightGrams: 640,
    gripAnchor: { forwardM: -0.02, upM: 0.197, widthFraction: 0.85 },
    recommendedModels: ['cruiser_02', 'rtrike_06', 'scrambler_01'],
    avoidModels: ['road_aero_13', 'rtrike_08', 'model_y_14', 'velomobile_10', 'hubless_09', 'tandem_12'],
  },
  goat_horn: {
    id: 'goat_horn',
    name: 'Goat-Horn Bar',
    shortLabel: 'Goat-Horn',
    category: 'touring',
    description:
      'Sculpted double-curve handlebar with sweeping upward-facing horn tips for natural wrist alignment.',
    defaultWidthMm: 560,
    minWidthMm: 480,
    maxWidthMm: 640,
    riseMm: 118,
    reachMm: 82,
    dropMm: 16,
    clampDiameterMm: 31.8,
    clampOdMm: 31.8,
    tubeDiameterMm: 22.2,
    cockpitMountType: 'steerer_stem',
    finishStyle: 'matte_black',
    collarHex: 0x334155,
    weightGrams: 380,
    gripAnchor: { forwardM: 0.078, upM: 0.088, widthFraction: 0.88 },
    recommendedModels: ['cargo_front_11', 'rtrike_07'],
    avoidModels: ['road_aero_13', 'rtrike_08', 'model_y_14', 'velomobile_10', 'hubless_09'],
  },
  butterfly: {
    id: 'butterfly',
    name: 'Butterfly Bar',
    shortLabel: 'Butterfly',
    category: 'touring',
    description:
      'Full figure-8 closed-loop touring handlebar wrapped in multi-zone grip foam for all-day distance comfort.',
    defaultWidthMm: 580,
    minWidthMm: 520,
    maxWidthMm: 660,
    riseMm: 92,
    reachMm: 145,
    dropMm: 0,
    clampDiameterMm: 31.8,
    clampOdMm: 31.8,
    tubeDiameterMm: 22.2,
    cockpitMountType: 'steerer_stem',
    finishStyle: 'matte_black',
    collarHex: 0x1e293b,
    weightGrams: 540,
    gripAnchor: { forwardM: 0.085, upM: 0.042, widthFraction: 0.96 },
    recommendedModels: ['cargo_front_11', 'tandem_12', 'rtrike_07', 'rtrike_06', 'cargo_05'],
    avoidModels: ['road_aero_13', 'scrambler_01', 'rtrike_08', 'model_y_14', 'velomobile_10', 'hubless_09'],
  },
  bullhorn: {
    id: 'bullhorn',
    name: 'Bullhorn Bar',
    shortLabel: 'Bullhorn',
    category: 'aero',
    description:
      'Forward-extending pursuit handlebar with sharply upturned tips for sporty sprints, tandem stokers, and fast road climbs.',
    defaultWidthMm: 460,
    minWidthMm: 400,
    maxWidthMm: 540,
    riseMm: 76,
    reachMm: 138,
    dropMm: 0,
    clampDiameterMm: 31.8,
    clampOdMm: 31.8,
    tubeDiameterMm: 22.2,
    cockpitMountType: 'steerer_stem',
    finishStyle: 'matte_black',
    collarHex: 0x334155,
    weightGrams: 275,
    gripAnchor: { forwardM: 0.125, upM: 0.052, widthFraction: 0.96 },
    recommendedModels: ['road_aero_13', 'tandem_12', 'hubless_09'],
    avoidModels: ['cruiser_02', 'rtrike_06', 'rtrike_07', 'rtrike_08', 'model_y_14', 'velomobile_10', 'cargo_05'],
  },

  // --- Sparky v3 Purpose-Built Handlebar Archetypes (10..15) ---
  aero_tt_basebar: {
    id: 'aero_tt_basebar',
    name: 'Aero TT Basebar & Extensions',
    shortLabel: 'Aero TT Bar',
    category: 'aero',
    description:
      'Airfoil carbon pursuit basebar with TT brake levers, dual aero riser pedestals, orange-piped forearm cups, and elevated S-bend carbon aero extensions.',
    defaultWidthMm: 420,
    minWidthMm: 380,
    maxWidthMm: 440,
    riseMm: 72,
    reachMm: 265,
    dropMm: 0,
    clampDiameterMm: 31.8,
    clampOdMm: 31.8,
    tubeDiameterMm: 22.2,
    cockpitMountType: 'bayonet_aero',
    finishStyle: 'matte_black',
    collarHex: 0xf97316,
    weightGrams: 610,
    // Primary hand anchor sits on forward S-bend aero extension tips (+245 mm forward, +72 mm up)
    gripAnchor: { forwardM: 0.245, upM: 0.072, widthFraction: 0.28 },
    armrestPadAnchor: { forwardM: 0.028, upM: 0.052, halfSpanM: 0.095 },
    recommendedModels: ['road_aero_13'],
    avoidModels: [
      'scrambler_01',
      'cruiser_02',
      'cargo_05',
      'rtrike_06',
      'rtrike_07',
      'rtrike_08',
      'model_y_14',
      'hubless_09',
      'velomobile_10',
      'cargo_front_11',
      'tandem_12',
    ],
  },
  swept_cruiser_ape: {
    id: 'swept_cruiser_ape',
    name: 'Swept Cruiser Mini-Ape Bar',
    shortLabel: 'Cruiser Ape',
    category: 'upright',
    description:
      'Muscular cruiser & chopper mini-ape handlebar with 165 mm rise and 155 mm ergonomic backsweep for relaxed neutral-wrist posture.',
    defaultWidthMm: 740,
    minWidthMm: 660,
    maxWidthMm: 800,
    riseMm: 165,
    reachMm: -155,
    dropMm: 0,
    clampDiameterMm: 31.8,
    clampOdMm: 31.8,
    tubeDiameterMm: 22.2,
    cockpitMountType: 'steerer_stem',
    finishStyle: 'matte_black',
    collarHex: 0xdc2626,
    weightGrams: 620,
    gripAnchor: { forwardM: -0.155, upM: 0.165, widthFraction: 0.86 },
    recommendedModels: ['cruiser_02', 'rtrike_06', 'cargo_05', 'cargo_front_11'],
    avoidModels: ['road_aero_13', 'rtrike_08', 'model_y_14', 'velomobile_10', 'hubless_09', 'tandem_12'],
  },
  moto_fatbar: {
    id: 'moto_fatbar',
    name: 'Moto 28.6mm Tapered Fatbar',
    shortLabel: 'Moto Fatbar',
    category: 'moto',
    description:
      'Oversize 28.6 mm (1-1/8") tapered moto fatbar thinning to 22.2 mm throttle/lever ends with CNC triple-clamp stiffness for e-motos & trail scramblers.',
    defaultWidthMm: 760,
    minWidthMm: 700,
    maxWidthMm: 800,
    riseMm: 62,
    reachMm: -48,
    dropMm: 0,
    clampDiameterMm: 28.6,
    clampOdMm: 28.6,
    tubeDiameterMm: 22.2,
    cockpitMountType: 'moto_triple',
    finishStyle: 'matte_black',
    collarHex: 0xf97316,
    weightGrams: 690,
    gripAnchor: { forwardM: -0.048, upM: 0.062, widthFraction: 0.86 },
    recommendedModels: ['scrambler_01', 'hubless_09', 'rtrike_07'],
    avoidModels: ['road_aero_13', 'rtrike_08', 'model_y_14', 'velomobile_10', 'tandem_12'],
  },
  clip_on_sport: {
    id: 'clip_on_sport',
    name: 'CNC Split Clip-On Sport Bars',
    shortLabel: 'Clip-On Sport',
    category: 'moto',
    description:
      'Machined billet Ø46 mm split fork-stanchion collars with 7° downward sport droop and 12° backsweep for aggressive superbike tuck.',
    defaultWidthMm: 640,
    minWidthMm: 580,
    maxWidthMm: 680,
    riseMm: -35,
    reachMm: -38,
    dropMm: 35,
    clampDiameterMm: 46.0,
    clampOdMm: 46.0,
    tubeDiameterMm: 22.2,
    cockpitMountType: 'fork_clipon',
    finishStyle: 'matte_black',
    collarHex: 0xf97316,
    weightGrams: 740,
    gripAnchor: { forwardM: -0.038, upM: -0.035, widthFraction: 0.88 },
    recommendedModels: ['hubless_09'],
    avoidModels: [
      'road_aero_13',
      'scrambler_01',
      'cruiser_02',
      'cargo_05',
      'rtrike_06',
      'rtrike_07',
      'rtrike_08',
      'model_y_14',
      'velomobile_10',
      'cargo_front_11',
      'tandem_12',
    ],
  },
  uss_twinstick: {
    id: 'uss_twinstick',
    name: 'Recumbent USS Twin-Stick',
    shortLabel: 'USS Twin-Stick',
    category: 'recumbent',
    description:
      'Under-seat side-stick steering assembly with neutral thumbs-up vertical grips for zero-shoulder-fatigue recumbent & aeromobile cruising.',
    defaultWidthMm: 536,
    minWidthMm: 330,
    maxWidthMm: 580,
    riseMm: 245,
    reachMm: -6,
    dropMm: 0,
    clampDiameterMm: 22.2,
    clampOdMm: 22.2,
    tubeDiameterMm: 22.2,
    cockpitMountType: 'uss_underseat',
    finishStyle: 'matte_black',
    collarHex: 0xa3e635,
    weightGrams: 495,
    gripAnchor: { forwardM: -0.006, upM: 0.245, widthFraction: 1.0 },
    recommendedModels: ['rtrike_08', 'model_y_14', 'velomobile_10'],
    avoidModels: ['road_aero_13', 'scrambler_01', 'cruiser_02', 'cargo_05', 'rtrike_06', 'rtrike_07', 'hubless_09', 'cargo_front_11', 'tandem_12'],
  },
  velo_tiller: {
    id: 'velo_tiller',
    name: 'Compact Aero Center Tiller',
    shortLabel: 'Aero Tiller',
    category: 'recumbent',
    description:
      'Folding U-joint central steering tiller (300–420 mm narrow span) keeping pilot forearms cleanly inside enclosed velomobile & Model Y shells.',
    defaultWidthMm: 340,
    minWidthMm: 300,
    maxWidthMm: 420,
    riseMm: 215,
    reachMm: -20,
    dropMm: 0,
    clampDiameterMm: 25.4,
    clampOdMm: 25.4,
    tubeDiameterMm: 22.2,
    cockpitMountType: 'tiller_center',
    finishStyle: 'matte_black',
    collarHex: 0xf97316,
    weightGrams: 410,
    gripAnchor: { forwardM: -0.02, upM: 0.215, widthFraction: 0.92 },
    recommendedModels: ['velomobile_10', 'model_y_14', 'rtrike_08'],
    avoidModels: ['road_aero_13', 'scrambler_01', 'cruiser_02', 'cargo_05', 'rtrike_06', 'rtrike_07', 'hubless_09', 'cargo_front_11', 'tandem_12'],
  },
};

export const HANDLEBAR_TYPE_ORDER: HandlebarCustomStyleId[] = [
  'bmx_high_rise',
  'flat',
  'road_drop',
  'classic_drop',
  'riser',
  'v_high_rise',
  'goat_horn',
  'butterfly',
  'bullhorn',
  'aero_tt_basebar',
  'swept_cruiser_ape',
  'moto_fatbar',
  'clip_on_sport',
  'uss_twinstick',
  'velo_tiller',
];

/**
 * Return the factory-recommended default handlebar archetype for any Sparky v3 vehicle.
 */
export function getRecommendedHandlebarForModel(
  modelId: BikeModelId
): HandlebarCustomStyleId {
  switch (modelId) {
    case 'road_aero_13':
      return 'aero_tt_basebar';
    case 'rtrike_08':
      return 'uss_twinstick';
    case 'model_y_14':
      return 'uss_twinstick';
    case 'velomobile_10':
      return 'velo_tiller';
    case 'cargo_front_11':
    case 'rtrike_07':
    case 'cargo_05':
      return 'riser';
    case 'tandem_12':
      return 'road_drop';
    case 'cruiser_02':
    case 'rtrike_06':
      return 'swept_cruiser_ape';
    case 'scrambler_01':
    case 'hubless_09':
    default:
      return 'moto_fatbar';
  }
}

/**
 * Compute left/right hand grip positions in Three.js meters relative to the stem clamp center
 * (+X forward, +Y up, -Z left, +Z right).
 */
export function computeHandlebarGripOffsets(
  styleId: HandlebarCustomStyleId,
  widthMm?: number
): { leftLocal: [number, number, number]; rightLocal: [number, number, number] } {
  const spec = HANDLEBAR_CATALOG[styleId];
  const clampedW =
    widthMm !== undefined
      ? Math.max(spec.minWidthMm, Math.min(spec.maxWidthMm, widthMm))
      : spec.defaultWidthMm;
  const halfW = (clampedW / 1000) * 0.5 * spec.gripAnchor.widthFraction;
  const dx = spec.gripAnchor.forwardM;
  const dy = spec.gripAnchor.upM;
  return {
    leftLocal: [dx, dy, -halfW],
    rightLocal: [dx, dy, halfW],
  };
}
