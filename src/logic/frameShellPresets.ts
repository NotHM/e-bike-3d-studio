import type { BikeModelId } from '../types/studio';

export type FrameShellPresetId =
  | 'off'
  | 'diamond_aero'
  | 'step_through'
  | 'moto_cradle'
  | 'cargo_spine'
  | 'trike_keel'
  | 'hardware_shell_kit';

export type ShellMaterialFinishId =
  | 'carbon_3k'
  | 'forged_carbon'
  | 'alloy_6061'
  | 'translucent_inspect';

export type HeadtubeShellStandard = 'tapered_zs44_56' | 'straight_ec44' | 'moto_triple';
export type BbShellStandard =
  | 'direct_drive_spine'
  | 'bsa_68'
  | 'bsa_73'
  | 't47_86'
  | 'pf30';
export type DropoutShellStandard = 'hub_14mm_torque' | 'thru_148' | 'vertical_qr';

export interface FrameShellPresetSpec {
  id: Exclude<FrameShellPresetId, 'off'>;
  name: string;
  shortLabel: string;
  category: 'monocoque_clamshell' | 'hardware_kit';
  tagline: string;
  /** Default wall thickness for composite / printed monocoque skins (mm) */
  wallThicknessMm: number;
  /** Structural epoxy / methacrylate adhesive bondline clearance (mm) */
  bondlineMm: number;
  /** Lateral half-width of the clamshell main body (mm) */
  halfWidthMm: number;
  /** Estimated pair weight in 3K CFRP prepreg (kg) or machined 6061-T6 hardware kit */
  estimatedMassKg: number;
  /** Number of 220x220 mm FDM tiles required per half if printed directly */
  fdmTilesPerHalf: number;
  /** Drop-in metal hardware shells included with this framebuilding shell */
  hardwareShells: {
    headtube: HeadtubeShellStandard;
    bbOrSpine: BbShellStandard;
    seatClusterOdMm: number;
    dropout: DropoutShellStandard;
  };
  /** Corresponding OpenSCAD module call in ebike_scad/molds/frame_shells.scad */
  scadArchetype: string;
  /** Engineering highlights surfaced in the Sparky Frame Studio drawer */
  highlights: string[];
}

export const SHELL_MATERIAL_FINISHES: Record<
  ShellMaterialFinishId,
  {
    label: string;
    colorHex: number;
    metalness: number;
    roughness: number;
    opacity: number;
    clearcoat: number;
  }
> = {
  carbon_3k: {
    label: '3K Carbon',
    colorHex: 0x1e2430,
    metalness: 0.28,
    roughness: 0.34,
    opacity: 0.92,
    clearcoat: 0.72,
  },
  forged_carbon: {
    label: 'Forged CF',
    colorHex: 0x141820,
    metalness: 0.22,
    roughness: 0.48,
    opacity: 0.94,
    clearcoat: 0.45,
  },
  alloy_6061: {
    label: '6061 Alloy',
    colorHex: 0x94a3b8,
    metalness: 0.86,
    roughness: 0.26,
    opacity: 0.92,
    clearcoat: 0.35,
  },
  translucent_inspect: {
    label: 'X-Ray',
    colorHex: 0x38bdf8,
    metalness: 0.25,
    roughness: 0.2,
    opacity: 0.42,
    clearcoat: 0.8,
  },
};

export const HEADTUBE_SHELL_LABELS: Record<HeadtubeShellStandard, string> = {
  tapered_zs44_56: 'ZS44/56 Tapered Scarf',
  straight_ec44: 'EC44 Straight Cup',
  moto_triple: '55mm Moto Triple Neck',
};

export const BB_SHELL_LABELS: Record<BbShellStandard, string> = {
  direct_drive_spine: 'Direct-Drive ESC Spine (No BB)',
  bsa_68: 'BSA 68mm Threaded',
  bsa_73: 'BSA 73mm MTB',
  t47_86: 'T47 86.5mm Internal Route',
  pf30: 'PF30 68mm Press-Fit',
};

export const DROPOUT_SHELL_LABELS: Record<DropoutShellStandard, string> = {
  hub_14mm_torque: '10×14mm Hub Torque Slot',
  thru_148: '148×12mm Boost Thru-Axle',
  vertical_qr: '10mm Vertical QR',
};

export const FRAME_SHELL_PRESETS: Record<
  Exclude<FrameShellPresetId, 'off'>,
  FrameShellPresetSpec
> = {
  diamond_aero: {
    id: 'diamond_aero',
    name: 'Aero Diamond Monocoque Shell',
    shortLabel: 'Diamond',
    category: 'monocoque_clamshell',
    tagline: 'Two-piece bonded CFRP main triangle with internal downtube battery tunnel & joggle lap seam.',
    wallThicknessMm: 3.2,
    bondlineMm: 0.25,
    halfWidthMm: 44,
    estimatedMassKg: 1.85,
    fdmTilesPerHalf: 8,
    hardwareShells: {
      headtube: 'tapered_zs44_56',
      bbOrSpine: 'bsa_68',
      seatClusterOdMm: 31.6,
      dropout: 'thru_148',
    },
    scadArchetype: 'diamond_aero',
    highlights: [
      '3.2 mm drafted hollow skin with 0.25 mm structural epoxy bondline',
      'Stepped internal joggle flange self-aligns Left & Right halves',
      'Transverse bulkhead ribs stiffen torsional steer-to-rear-axle path',
    ],
  },
  step_through: {
    id: 'step_through',
    name: 'Urban Step-Through Spine Shell',
    shortLabel: 'Step-Thru',
    category: 'monocoque_clamshell',
    tagline: 'Low-entry swept downtube monocoque shell with sealed drop-in battery bay & rear rack mounts.',
    wallThicknessMm: 3.6,
    bondlineMm: 0.25,
    halfWidthMm: 48,
    estimatedMassKg: 2.05,
    fdmTilesPerHalf: 7,
    hardwareShells: {
      headtube: 'tapered_zs44_56',
      bbOrSpine: 'direct_drive_spine',
      seatClusterOdMm: 31.6,
      dropout: 'hub_14mm_torque',
    },
    scadArchetype: 'step_through',
    highlights: [
      'Open front step-through geometry eliminates top tube without flex',
      'Deep reinforced downtube box shell resists bending under 120 kg load',
      'Accepts either Direct-Drive ESC spine or BSA 68 mm pedal BB insert',
    ],
  },
  moto_cradle: {
    id: 'moto_cradle',
    name: 'Moto Perimeter Cradle Shell',
    shortLabel: 'Moto Cradle',
    category: 'monocoque_clamshell',
    tagline: 'Twin-spar e-moto perimeter clamshell with upper tank battery bay, skid keel & 55 mm steering neck.',
    wallThicknessMm: 4.0,
    bondlineMm: 0.25,
    halfWidthMm: 52,
    estimatedMassKg: 2.65,
    fdmTilesPerHalf: 9,
    hardwareShells: {
      headtube: 'moto_triple',
      bbOrSpine: 'direct_drive_spine',
      seatClusterOdMm: 34.9,
      dropout: 'hub_14mm_torque',
    },
    scadArchetype: 'moto_cradle',
    highlights: [
      'Heavy-wall 4.0 mm twin-spar monocoque replaces multi-tube trellis + tank plastics',
      '55 mm tapered-roller triple-clamp steering neck with integrated steering stop',
      'Underslung 6061-T6 ESC heatsink chill-plate doubles as bash guard',
    ],
  },
  cargo_spine: {
    id: 'cargo_spine',
    name: 'Cargo Front-Loader Spine Shell',
    shortLabel: 'Cargo Spine',
    category: 'monocoque_clamshell',
    tagline: 'Low-CG box-section cargo keel clamshell with dual steering-column sockets & utility rail bosses.',
    wallThicknessMm: 4.2,
    bondlineMm: 0.25,
    halfWidthMm: 54,
    estimatedMassKg: 3.1,
    fdmTilesPerHalf: 10,
    hardwareShells: {
      headtube: 'tapered_zs44_56',
      bbOrSpine: 't47_86',
      seatClusterOdMm: 31.6,
      dropout: 'hub_14mm_torque',
    },
    scadArchetype: 'cargo_spine',
    highlights: [
      'Continuous box keel handles heavy front-deck utility cargo torque',
      'Dual headtube bosses support steerer linkage + front utility fork',
      'Oversized T47 86.5 mm shell routes dual-battery cables internally',
    ],
  },
  trike_keel: {
    id: 'trike_keel',
    name: 'Tadpole Trike Keel Shell',
    shortLabel: 'Trike Keel',
    category: 'monocoque_clamshell',
    tagline: 'Low-slung reverse-trike nose bulkhead & backbone shell with front wishbone pickup pockets.',
    wallThicknessMm: 3.8,
    bondlineMm: 0.25,
    halfWidthMm: 50,
    estimatedMassKg: 2.35,
    fdmTilesPerHalf: 8,
    hardwareShells: {
      headtube: 'straight_ec44',
      bbOrSpine: 'direct_drive_spine',
      seatClusterOdMm: 31.6,
      dropout: 'thru_148',
    },
    scadArchetype: 'trike_keel',
    highlights: [
      'Forward nose bulkhead anchors dual-wishbone / pushrod suspension loads',
      'Low center-of-gravity battery spine keeps recumbent/tadpole roll minimal',
      'Rear triangular stay shell integrates cleanly with 148 mm thru-axle dropouts',
    ],
  },
  hardware_shell_kit: {
    id: 'hardware_shell_kit',
    name: 'Billet Hardware Shell Kit Only',
    shortLabel: 'HW Shells',
    category: 'hardware_kit',
    tagline: 'Precision drop-in alloy/steel tube-builder shells (Headtube, BB/Spine, Seat Cluster, Dropouts).',
    wallThicknessMm: 4.2,
    bondlineMm: 0.25,
    halfWidthMm: 44,
    estimatedMassKg: 0.78,
    fdmTilesPerHalf: 4,
    hardwareShells: {
      headtube: 'tapered_zs44_56',
      bbOrSpine: 't47_86',
      seatClusterOdMm: 31.6,
      dropout: 'hub_14mm_torque',
    },
    scadArchetype: 'diamond_aero',
    highlights: [
      'Drop-in CNC 6061-T6 / 4130 shells ready for carbon tube-to-tube or lugged brazing',
      'Includes ZS44/56 scarf headtube, T47/BSA/ESC spine shell, 31.6 mm seat collar & dropouts',
      'All 4 hardware shells fit individually on a standard 220×220 mm bed for dry-fit prototyping',
    ],
  },
};

export const FRAME_SHELL_PRESET_ORDER: Array<Exclude<FrameShellPresetId, 'off'>> = [
  'diamond_aero',
  'step_through',
  'moto_cradle',
  'cargo_spine',
  'trike_keel',
  'hardware_shell_kit',
];

/**
 * Recommend the best-fitting pre-made framebuilding shell archetype for each Sparky model.
 */
export function getRecommendedShellForModel(
  modelId: BikeModelId
): Exclude<FrameShellPresetId, 'off'> {
  switch (modelId) {
    case 'scrambler_01':
    case 'pitbike_04':
    case 'hubless_09':
      return 'moto_cradle';
    case 'cruiser_02':
    case 'moped_03':
      return 'step_through';
    case 'cargo_05':
      return 'cargo_spine';
    case 'rtrike_06':
    case 'rtrike_07':
    case 'rtrike_08':
      return 'trike_keel';
    case 'wheel_00':
    default:
      return 'diamond_aero';
  }
}
