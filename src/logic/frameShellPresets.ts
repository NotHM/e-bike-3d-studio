import type { BikeModelId, ShellThicknessMode } from '../types/studio';

export type FrameShellPresetId =
  | 'off'
  | 'scrambler_moto'
  | 'cruiser_swept'
  | 'cargo_spine'
  | 'trike_keel'
  | 'hubless_mono'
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

export interface ForkShellSpec {
  label: string;
  style: 'usd_shroud' | 'raked_sleeve' | 'utility_blade' | 'trike_upright' | 'crown_kit';
  /** Outer shroud diameter / chord thickness (mm) */
  shroudChordMm: number;
  /** Lateral stance half-width between fork leg shells (mm) */
  legStanceHalfMm: number;
  /** Molded fork-crown cowl & hose routing channel included */
  hasCrownCowl: boolean;
}

export interface FrameShellPresetSpec {
  id: Exclude<FrameShellPresetId, 'off'>;
  name: string;
  shortLabel: string;
  category: 'monocoque_clamshell' | 'hardware_kit';
  tagline: string;
  /** Vehicles that directly share/reuse this Frame + Fork shell family */
  compatibleModels: BikeModelId[];
  /** Human-readable reuse badge for the Studio drawer */
  sharedWithSummary: string;
  /** Default wall thickness for composite / printed monocoque skins (mm) */
  wallThicknessMm: number;
  /** Structural epoxy / methacrylate adhesive bondline clearance (mm) */
  bondlineMm: number;
  /** Lateral half-width of the clamshell main body in slim mode (mm); thick mode adds +34% */
  halfWidthMm: number;
  /** Estimated pair weight in 3K CFRP prepreg (kg) or machined 6061-T6 hardware kit */
  estimatedMassKg: number;
  /** Number of 220x220 mm FDM tiles required per half if printed directly */
  fdmTilesPerHalf: number;
  /** Matching pre-made fork / front-suspension shell specification */
  forkShell: ForkShellSpec;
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

export const SHELL_THICKNESS_SCALE: Record<ShellThicknessMode, number> = {
  slim: 1.0,
  thick: 1.36,
};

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
  scrambler_moto: {
    id: 'scrambler_moto',
    name: 'Scrambler Frame & Fork Armor Shell',
    shortLabel: 'Scrambler',
    category: 'monocoque_clamshell',
    tagline:
      'Dedicated beefy scrambler tank-shroud, side number-plate clamshell, belly skid & USD fork armor sleeves.',
    compatibleModels: ['scrambler_01', 'pitbike_04', 'moped_03'],
    sharedWithSummary: 'Shared: Scrambler · Pit Bike · Cafe Moped',
    wallThicknessMm: 4.0,
    bondlineMm: 0.25,
    halfWidthMm: 56,
    estimatedMassKg: 2.55,
    fdmTilesPerHalf: 9,
    forkShell: {
      label: 'USD Fork Armor Shrouds + Crown Cowl',
      style: 'usd_shroud',
      shroudChordMm: 78,
      legStanceHalfMm: 106,
      hasCrownCowl: true,
    },
    hardwareShells: {
      headtube: 'moto_triple',
      bbOrSpine: 'bsa_73',
      seatClusterOdMm: 34.9,
      dropout: 'hub_14mm_torque',
    },
    scadArchetype: 'moto_cradle',
    highlights: [
      'Purpose-built thicker scrambler twin-cradle clamshell enclosing battery bay + controller skid',
      'Matching left/right USD fork leg armor shrouds steer live with front wheel & shield brake lines',
      'Direct shell reuse across Scrambler, Electric Pit Bike & Cafe Moped via parametric datum scaling',
    ],
  },
  cruiser_swept: {
    id: 'cruiser_swept',
    name: 'Cruiser Swept Backbone & Fork Shell',
    shortLabel: 'Cruiser',
    category: 'monocoque_clamshell',
    tagline:
      'Thick hydroformed teardrop-shoulder cruiser clamshell & raked fork aero sleeves giving e-cruisers muscular stance.',
    compatibleModels: ['cruiser_02', 'rtrike_06'],
    sharedWithSummary: 'Shared: Cruiser E-Bike · Cruiser Trike',
    wallThicknessMm: 3.8,
    bondlineMm: 0.25,
    halfWidthMm: 54,
    estimatedMassKg: 2.25,
    fdmTilesPerHalf: 8,
    forkShell: {
      label: 'Raked Chopper Fork Aero Sleeves',
      style: 'raked_sleeve',
      shroudChordMm: 68,
      legStanceHalfMm: 108,
      hasCrownCowl: true,
    },
    hardwareShells: {
      headtube: 'tapered_zs44_56',
      bbOrSpine: 'bsa_68',
      seatClusterOdMm: 31.6,
      dropout: 'hub_14mm_torque',
    },
    scadArchetype: 'step_through',
    highlights: [
      'Sweeping thick-walled cruiser spine widens e-bike silhouette while preserving mid-drive BB cradle',
      'Raked front fork fairing sleeves wrap dual-crown legs cleanly without limiting steering lock',
      'Reused seamlessly across Cruiser E-Bike & Electric Cruiser Trike backbones',
    ],
  },
  cargo_spine: {
    id: 'cargo_spine',
    name: 'Cargo Utility Spine & Fork Blade Shell',
    shortLabel: 'Cargo Spine',
    category: 'monocoque_clamshell',
    tagline:
      'Deep low-CG box-section utility keel clamshell with dual steering bosses & reinforced front fork blade shells.',
    compatibleModels: ['cargo_05', 'moped_03', 'cargo_front_11'],
    sharedWithSummary: 'Shared: Utility Cargo · Cafe Moped · Long-John Cargo',
    wallThicknessMm: 4.2,
    bondlineMm: 0.25,
    halfWidthMm: 58,
    estimatedMassKg: 3.15,
    fdmTilesPerHalf: 10,
    forkShell: {
      label: 'Reinforced Utility Fork Blade Shells',
      style: 'utility_blade',
      shroudChordMm: 74,
      legStanceHalfMm: 104,
      hasCrownCowl: true,
    },
    hardwareShells: {
      headtube: 'tapered_zs44_56',
      bbOrSpine: 't47_86',
      seatClusterOdMm: 31.6,
      dropout: 'hub_14mm_torque',
    },
    scadArchetype: 'cargo_spine',
    highlights: [
      'Continuous reinforced box keel absorbs heavy utility cargo & rack loads cleanly',
      'Matched aerodynamic front fork blade shrouds stiffen heavy-load braking tracks',
      'Oversized T47 86.5 mm shell routes dual-battery cables completely internally',
    ],
  },
  trike_keel: {
    id: 'trike_keel',
    name: 'Tadpole Trike Keel & Upright Shell',
    shortLabel: 'Trike Keel',
    category: 'monocoque_clamshell',
    tagline:
      'Low-slung tadpole backbone clamshell & front kingpin/A-arm aero shrouds for reverse trikes.',
    compatibleModels: ['rtrike_07', 'rtrike_08', 'rtrike_06'],
    sharedWithSummary: 'Shared: Trail Trike · Recumbent · Cruiser Trike',
    wallThicknessMm: 3.8,
    bondlineMm: 0.25,
    halfWidthMm: 52,
    estimatedMassKg: 2.4,
    fdmTilesPerHalf: 8,
    forkShell: {
      label: 'Dual Kingpin Upright & A-Arm Shrouds',
      style: 'trike_upright',
      shroudChordMm: 64,
      legStanceHalfMm: 420,
      hasCrownCowl: false,
    },
    hardwareShells: {
      headtube: 'straight_ec44',
      bbOrSpine: 'direct_drive_spine',
      seatClusterOdMm: 31.6,
      dropout: 'thru_148',
    },
    scadArchetype: 'trike_keel',
    highlights: [
      'Forward nose bulkhead clamshell anchors dual-wishbone & pushrod suspension loads',
      'Twin left/right kingpin upright shrouds streamline exposed front hub carriers',
      'Reused across Trail Trike, Recumbent & Electric Cruiser Trike platforms',
    ],
  },
  hubless_mono: {
    id: 'hubless_mono',
    name: 'Hubless Perimeter & Fork Aero Shell',
    shortLabel: 'Hubless Shell',
    category: 'monocoque_clamshell',
    tagline:
      'Standalone angular carbon fairing shell framing the hollow cargo core + sculpted USD fork blade shrouds.',
    compatibleModels: ['hubless_09', 'velomobile_10'],
    sharedWithSummary: 'Shared: Hubless Moto · Hubless Velomobile',
    wallThicknessMm: 4.0,
    bondlineMm: 0.25,
    halfWidthMm: 64,
    estimatedMassKg: 2.85,
    fdmTilesPerHalf: 10,
    forkShell: {
      label: 'Superbike USD Aero Fork Blade Shrouds',
      style: 'usd_shroud',
      shroudChordMm: 82,
      legStanceHalfMm: 102,
      hasCrownCowl: true,
    },
    hardwareShells: {
      headtube: 'moto_triple',
      bbOrSpine: 'direct_drive_spine',
      seatClusterOdMm: 34.9,
      dropout: 'hub_14mm_torque',
    },
    scadArchetype: 'moto_cradle',
    highlights: [
      'Standalone angular outer shells clip over the Hubless perimeter trellis leaving the cargo core hollow',
      'Matching superbike USD aero fork blades shroud gold stanchions and radial caliper lines',
      'Shared fairing cross-section language ties Hubless Moto & Hubless Velomobile together',
    ],
  },
  hardware_shell_kit: {
    id: 'hardware_shell_kit',
    name: 'Billet Hardware Shell Kit Only',
    shortLabel: 'HW Shells',
    category: 'hardware_kit',
    tagline:
      'Precision drop-in CNC alloy/steel tube-builder shells (Headtube, BB/Spine, Seat Cluster, Dropouts, Fork Crown).',
    compatibleModels: [
      'scrambler_01',
      'cruiser_02',
      'moped_03',
      'pitbike_04',
      'cargo_05',
      'rtrike_06',
      'rtrike_07',
      'rtrike_08',
      'hubless_09',
      'velomobile_10',
      'cargo_front_11',
      'tandem_12',
    ],
    sharedWithSummary: 'Universal: All 12 Frame & Fork Platforms',
    wallThicknessMm: 4.2,
    bondlineMm: 0.25,
    halfWidthMm: 48,
    estimatedMassKg: 0.84,
    fdmTilesPerHalf: 4,
    forkShell: {
      label: 'CNC Fork Crown Race & Axle Bosses',
      style: 'crown_kit',
      shroudChordMm: 54,
      legStanceHalfMm: 104,
      hasCrownCowl: false,
    },
    hardwareShells: {
      headtube: 'tapered_zs44_56',
      bbOrSpine: 't47_86',
      seatClusterOdMm: 31.6,
      dropout: 'hub_14mm_torque',
    },
    scadArchetype: 'diamond_aero',
    highlights: [
      'Drop-in CNC 6061-T6 / 4130 shells ready for carbon tube-to-tube or lugged brazing',
      'Includes ZS44/56 scarf headtube, T47/BSA/ESC spine shell, seat collar, dropouts & fork bosses',
      'Every hardware shell prints individually on a standard 220×220 mm bed for dry-fit checks',
    ],
  },
};

export const FRAME_SHELL_PRESET_ORDER: Array<Exclude<FrameShellPresetId, 'off'>> = [
  'scrambler_moto',
  'cruiser_swept',
  'cargo_spine',
  'trike_keel',
  'hubless_mono',
  'hardware_shell_kit',
];

/**
 * Recommend the best-fitting reusable Frame + Fork shell family for each Sparky vehicle.
 */
export function getRecommendedShellForModel(
  modelId: BikeModelId
): Exclude<FrameShellPresetId, 'off'> {
  switch (modelId) {
    case 'scrambler_01':
    case 'pitbike_04':
    case 'moped_03':
      return 'scrambler_moto';
    case 'cruiser_02':
      return 'cruiser_swept';
    case 'cargo_05':
    case 'cargo_front_11':
      return 'cargo_spine';
    case 'rtrike_06':
    case 'rtrike_07':
    case 'rtrike_08':
      return 'trike_keel';
    case 'hubless_09':
    case 'velomobile_10':
      return 'hubless_mono';
    case 'tandem_12':
    case 'wheel_00':
    default:
      return 'hardware_shell_kit';
  }
}
