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
  | 'bullhorn';

export type HandlebarCustomStyleId = Exclude<HandlebarStyleId, 'stock'>;

export interface HandlebarSpec {
  id: HandlebarCustomStyleId;
  name: string;
  shortLabel: string;
  category: 'upright' | 'mtb' | 'road' | 'touring' | 'aero';
  description: string;
  defaultWidthMm: number;
  minWidthMm: number;
  maxWidthMm: number;
  riseMm: number;
  reachMm: number;
  dropMm: number;
  clampDiameterMm: number;
  tubeDiameterMm: number;
  /** Primary bar finish style matching the 9-type visual guide */
  finishStyle: 'matte_black' | 'espresso_tape' | 'brushed_silver';
  /** Anodized grip lock-on collar accent hex */
  collarHex: number;
  /** Estimated alloy/carbon bar weight (g) */
  weightGrams: number;
  /** Hand grip position relative to stem clamp [forward_m, up_m, width_fraction] */
  gripAnchor: { forwardM: number; upM: number; widthFraction: number };
}

export const HANDLEBAR_CATALOG: Record<HandlebarCustomStyleId, HandlebarSpec> = {
  bmx_high_rise: {
    id: 'bmx_high_rise',
    name: 'BMX High-Rise Bar',
    shortLabel: 'BMX High-Rise',
    category: 'upright',
    description:
      'Tall upright handlebars with welded horizontal crossbar for maximum leverage, control, and tricks.',
    defaultWidthMm: 680,
    minWidthMm: 580,
    maxWidthMm: 760,
    riseMm: 205,
    reachMm: -22,
    dropMm: 0,
    clampDiameterMm: 22.2,
    tubeDiameterMm: 22.2,
    finishStyle: 'matte_black',
    collarHex: 0xdc2626,
    weightGrams: 790,
    gripAnchor: { forwardM: -0.022, upM: 0.205, widthFraction: 0.85 },
  },
  flat: {
    id: 'flat',
    name: 'Flat Bar',
    shortLabel: 'Flat Bar',
    category: 'mtb',
    description:
      'Straight, sleek low-profile design with minimal rise and 5° sweep—ideal for hybrid, mountain, and city bikes.',
    defaultWidthMm: 680,
    minWidthMm: 560,
    maxWidthMm: 780,
    riseMm: 4,
    reachMm: -24,
    dropMm: 0,
    clampDiameterMm: 31.8,
    tubeDiameterMm: 22.2,
    finishStyle: 'matte_black',
    collarHex: 0x2563eb,
    weightGrams: 265,
    gripAnchor: { forwardM: -0.026, upM: 0.004, widthFraction: 0.85 },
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
    tubeDiameterMm: 23.8,
    finishStyle: 'espresso_tape',
    collarHex: 0x451a03,
    weightGrams: 255,
    gripAnchor: { forwardM: 0.072, upM: 0.008, widthFraction: 0.98 },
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
    tubeDiameterMm: 23.8,
    finishStyle: 'brushed_silver',
    collarHex: 0x94a3b8,
    weightGrams: 310,
    gripAnchor: { forwardM: 0.078, upM: 0.004, widthFraction: 0.98 },
  },
  riser: {
    id: 'riser',
    name: 'Riser Bar',
    shortLabel: 'Riser Bar',
    category: 'mtb',
    description:
      'Wide trail/e-MTB handlebar with 46 mm upward rise and ergonomic backsweep for a commanding upright posture.',
    defaultWidthMm: 720,
    minWidthMm: 620,
    maxWidthMm: 800,
    riseMm: 46,
    reachMm: -42,
    dropMm: 0,
    clampDiameterMm: 31.8,
    tubeDiameterMm: 22.2,
    finishStyle: 'matte_black',
    collarHex: 0x2563eb,
    weightGrams: 315,
    gripAnchor: { forwardM: -0.044, upM: 0.045, widthFraction: 0.86 },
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
    tubeDiameterMm: 22.2,
    finishStyle: 'matte_black',
    collarHex: 0xdc2626,
    weightGrams: 640,
    gripAnchor: { forwardM: -0.02, upM: 0.197, widthFraction: 0.85 },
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
    tubeDiameterMm: 22.2,
    finishStyle: 'matte_black',
    collarHex: 0x334155,
    weightGrams: 380,
    gripAnchor: { forwardM: 0.078, upM: 0.088, widthFraction: 0.88 },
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
    tubeDiameterMm: 22.2,
    finishStyle: 'matte_black',
    collarHex: 0x1e293b,
    weightGrams: 540,
    gripAnchor: { forwardM: 0.085, upM: 0.042, widthFraction: 0.96 },
  },
  bullhorn: {
    id: 'bullhorn',
    name: 'Bullhorn Bar',
    shortLabel: 'Bullhorn',
    category: 'aero',
    description:
      'Forward-extending pursuit handlebar with sharply upturned tips for sporty urban sprints and climbing.',
    defaultWidthMm: 460,
    minWidthMm: 400,
    maxWidthMm: 540,
    riseMm: 76,
    reachMm: 138,
    dropMm: 0,
    clampDiameterMm: 31.8,
    tubeDiameterMm: 22.2,
    finishStyle: 'matte_black',
    collarHex: 0x334155,
    weightGrams: 275,
    gripAnchor: { forwardM: 0.125, upM: 0.052, widthFraction: 0.96 },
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
];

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
