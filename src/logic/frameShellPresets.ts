import type { BikeModelId, ShellThicknessMode } from '../types/studio';
import { RECUMBENT_AERO_SHELL_SPEC } from './recumbentPlatformSpecs';

export type FrameShellPresetId =
  | 'off'
  | 'scrambler_moto'
  | 'cruiser_swept'
  | 'cargo_spine'
  | 'trike_keel'
  | 'hubless_mono'
  | 'aero_beam_mono'
  | 'recumbent_aero_shell'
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
  | 'pf30'
  | 'eccentric_tandem_54';
export type DropoutShellStandard = 'hub_14mm_torque' | 'thru_148' | 'vertical_qr';

export interface ForkShellSpec {
  label: string;
  style:
    | 'usd_shroud'
    | 'raked_sleeve'
    | 'utility_blade'
    | 'trike_upright'
    | 'bayonet_aero'
    | 'crown_kit';
  /** Outer shroud diameter / chord thickness (mm) */
  shroudChordMm: number;
  /** Lateral stance half-width between fork leg shells (mm) */
  legStanceHalfMm: number;
  /** Molded fork-crown cowl & hose routing channel included */
  hasCrownCowl: boolean;
}

export interface ShellWallZonesMm {
  jointMm: number;
  tubeMm: number;
  fairingMm: number;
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
  /** Graduated structural wall schedule across joints, primary tubes & aero skins (mm) */
  wallZonesMm: ShellWallZonesMm;
  /** Structural epoxy / methacrylate adhesive bondline clearance (mm) */
  bondlineMm: number;
  /** Lateral half-width of the clamshell main body in slim mode (mm); thick mode adds +36% */
  halfWidthMm: number;
  /** Estimated pair weight in 3K CFRP prepreg (kg) or machined 6061-T6 hardware kit */
  estimatedMassKg: number;
  /** Number of 220x220 mm FDM tiles required per half if printed directly */
  fdmTilesPerHalf: number;
  /** Galvanic barrier veil spec separating alloy inserts from CFRP laminate */
  galvanicIsolationVeil: string;
  /** Internal molded cable / brake / HV conduit spec */
  internalCableTunnels: string;
  /** Weatherseal specification on battery/hatch/canopy seams */
  batterySealSpec: string;
  /** Thermal cooling vent / ESC chill-plate specification */
  coolingVentSpec: string;
  /** Matching pre-made fork / front-suspension shell specification */
  forkShell: ForkShellSpec;
  /** Drop-in metal hardware shells included with this framebuilding shell */
  hardwareShells: {
    headtube: HeadtubeShellStandard;
    bbOrSpine: BbShellStandard;
    seatClusterOdMm: number;
    dropout: DropoutShellStandard;
    /** Optional BSA/T47 mandrel override when reused on non-electric Classic pedal bikes */
    classicPedalBbOverride?: BbShellStandard;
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
  eccentric_tandem_54: 'Eccentric 54mm Tandem Boom',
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
    name: 'Model T Frame & USD Fork Armor Shell',
    shortLabel: 'Model T',
    category: 'monocoque_clamshell',
    tagline:
      'Beefy twin-cradle tank-shroud, slotted truss side-plate clamshell, belly skid & USD fork armor sleeves.',
    compatibleModels: ['scrambler_01', 'cruiser_02'],
    sharedWithSummary: 'Primary: Model T (3 Trims) · Heavy-Duty Option: Model H',
    wallThicknessMm: 4.0,
    wallZonesMm: { jointMm: 6.0, tubeMm: 3.4, fairingMm: 2.2 },
    bondlineMm: 0.25,
    halfWidthMm: 56,
    estimatedMassKg: 2.55,
    fdmTilesPerHalf: 9,
    galvanicIsolationVeil: '0.15 mm 80 gsm E-glass veil + 18° alloy scarf sleeve',
    internalCableTunnels: 'Twin Ø14 mm PTFE brake/throttle/HV tunnels in top rail',
    batterySealSpec: '6×5 mm closed-cell EPDM D-seal around modular tank/battery bay',
    coolingVentSpec: '6× angled belly ESC louvers + 6061-T6 skid chill-plate',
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
      'Purpose-built thicker twin-cradle clamshell enclosing battery bay + controller skid & rear truss',
      'Matching left/right USD fork leg armor shrouds steer live with front wheel & shield brake lines',
      'Supports all 3 Model T trims (Standard / MX Trail / Cafe Cargo) with harvested pod clearances',
    ],
  },
  cruiser_swept: {
    id: 'cruiser_swept',
    name: 'Model H Swept Backbone & Fork Shell',
    shortLabel: 'Model H',
    category: 'monocoque_clamshell',
    tagline:
      'Thick hydroformed teardrop-shoulder cruiser clamshell & raked fork aero sleeves giving Model H/O muscular stance.',
    compatibleModels: ['cruiser_02', 'rtrike_06'],
    sharedWithSummary: 'Shared: Model H · Model O Tadpole Trike',
    wallThicknessMm: 3.8,
    wallZonesMm: { jointMm: 5.8, tubeMm: 3.2, fairingMm: 2.0 },
    bondlineMm: 0.25,
    halfWidthMm: 54,
    estimatedMassKg: 2.25,
    fdmTilesPerHalf: 8,
    galvanicIsolationVeil: '0.15 mm 80 gsm E-glass veil + 18° alloy scarf sleeve',
    internalCableTunnels: 'Ø16 mm backbone HV + Ø10 mm hydraulic rear-brake chase',
    batterySealSpec: '7×5 mm bulb EPDM lip around teardrop tank lid / 720Wh pack',
    coolingVentSpec: 'Recessed downtube ram intake + belly ESC vent slots',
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
      'Sweeping thick-walled cruiser spine widens silhouette while preserving mid-drive BB cradle',
      'Raked front fork fairing sleeves wrap dual-crown legs cleanly without limiting steering lock',
      'Reused seamlessly across Model H E-Bike & Model O Electric Tadpole Trike backbones',
    ],
  },
  cargo_spine: {
    id: 'cargo_spine',
    name: 'Cargo Utility Spine & Fork Blade Shell',
    shortLabel: 'Cargo Spine',
    category: 'monocoque_clamshell',
    tagline:
      'Deep low-CG box-section utility keel clamshell with dual steering bosses & reinforced 16"/20" fork blade shells.',
    compatibleModels: ['cargo_05', 'cargo_front_11'],
    sharedWithSummary: 'Shared: Utility Cargo · Long-John Cargo',
    wallThicknessMm: 4.2,
    wallZonesMm: { jointMm: 6.4, tubeMm: 3.6, fairingMm: 2.2 },
    bondlineMm: 0.25,
    halfWidthMm: 58,
    estimatedMassKg: 3.15,
    fdmTilesPerHalf: 10,
    galvanicIsolationVeil: '0.15 mm 80 gsm E-glass veil + 6-spline scarf inserts',
    internalCableTunnels: 'Dual Ø14 mm under-deck hydraulic & 48V phase channels',
    batterySealSpec: '8×6 mm IP66 EPDM D-seal on dual-pack slide-out keel tray',
    coolingVentSpec: 'Lower keel NACA ducts + dual 6061-T6 chill-plates (1,440Wh load)',
    forkShell: {
      label: 'Reinforced Utility Fork Blade Shells',
      style: 'utility_blade',
      shroudChordMm: 74,
      legStanceHalfMm: 98,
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
      'Continuous reinforced box keel absorbs heavy dual-battery utility & rack loads cleanly',
      'Matched aerodynamic front fork blade shrouds stiffen heavy-load braking tracks',
      'Oversized T47 86.5 mm shell routes dual-battery & lighting cables internally',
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
    sharedWithSummary: 'Shared: Trail Trike · Recumbent · Model O',
    wallThicknessMm: 3.8,
    wallZonesMm: { jointMm: 5.8, tubeMm: 3.0, fairingMm: 1.8 },
    bondlineMm: 0.25,
    halfWidthMm: 52,
    estimatedMassKg: 2.4,
    fdmTilesPerHalf: 8,
    galvanicIsolationVeil: '0.15 mm 80 gsm E-glass veil at kingpin & coupler cuffs',
    internalCableTunnels: 'Triple Ø12 mm internal hydraulic & shift tunnels',
    batterySealSpec: 'IP65 EPDM gasket on tool-bay / optional side-rail battery mount',
    coolingVentSpec: 'Passive open-air chassis airflow + optional ESC belly louver',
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
      classicPedalBbOverride: 'bsa_68',
    },
    scadArchetype: 'trike_keel',
    highlights: [
      'Forward nose bulkhead clamshell anchors dual-wishbone & pushrod suspension loads',
      'Twin left/right kingpin upright shrouds streamline exposed front hub carriers',
      'Auto-switches to BSA 68 mm mandrel on non-electric Classic Trail Trike & Recumbent',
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
    wallZonesMm: { jointMm: 6.2, tubeMm: 3.4, fairingMm: 2.0 },
    bondlineMm: 0.25,
    halfWidthMm: 64,
    estimatedMassKg: 2.85,
    fdmTilesPerHalf: 10,
    galvanicIsolationVeil: '0.15 mm 80 gsm E-glass veil isolating 7075 stator clamp yokes',
    internalCableTunnels: 'Shielded Ø22 mm HV 3-phase orange loom channel + brake duct',
    batterySealSpec: 'IP67 compressed EPDM ring around 400V pack & CCS fast-charge hatch',
    coolingVentSpec: 'Dual side scoop ram ducts feeding 48-fin hubless bore & inverter plate',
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
  aero_beam_mono: {
    id: 'aero_beam_mono',
    name: 'Aero Beam Cantilever & Bayonet Fork Shell',
    shortLabel: 'Aero Beam',
    category: 'monocoque_clamshell',
    tagline:
      'Zero-downtube cantilever carbon aero beam clamshell with orange top bento pod, vertical seat-tower bay & bayonet fork.',
    compatibleModels: ['road_aero_13', 'tandem_12'],
    sharedWithSummary: 'Primary: Road Bike (Aero Beam) · Aero Blade Option: Tandem',
    wallThicknessMm: 2.4,
    wallZonesMm: { jointMm: 5.2, tubeMm: 2.2, fairingMm: 1.4 },
    bondlineMm: 0.25,
    halfWidthMm: 28,
    estimatedMassKg: 1.45,
    fdmTilesPerHalf: 10,
    galvanicIsolationVeil: '0.15 mm 80 gsm E-glass veil isolating BSA 68 & scarf collars',
    internalCableTunnels: 'Full-internal stem-to-BB Ø10 mm mechanical/hydraulic routing',
    batterySealSpec: 'Non-electric pure pedal — silicone lip seal on bento pod & tool bay',
    coolingVentSpec: 'None required (human-powered); closed Kammback tail reduces drag',
    forkShell: {
      label: 'Bayonet NACA Bladed Aero Fork Shrouds',
      style: 'bayonet_aero',
      shroudChordMm: 68,
      legStanceHalfMm: 54,
      hasCrownCowl: true,
    },
    hardwareShells: {
      headtube: 'tapered_zs44_56',
      bbOrSpine: 'bsa_68',
      seatClusterOdMm: 31.6,
      dropout: 'vertical_qr',
    },
    scadArchetype: 'aero_beam',
    highlights: [
      'Graduated 5.2 / 2.2 / 1.4 mm cantilever beam laminate with internal I-beam shear web',
      'Flush matte-orange top aero bento nutrition pod & vertical Kammback tool-bay hatch',
      'Zero-downtube silhouette paired with NACA bladed bayonet fork shrouds',
    ],
  },
  recumbent_aero_shell: {
    id: 'recumbent_aero_shell',
    name: RECUMBENT_AERO_SHELL_SPEC.name,
    shortLabel: RECUMBENT_AERO_SHELL_SPEC.shortLabel,
    category: 'monocoque_clamshell',
    tagline: RECUMBENT_AERO_SHELL_SPEC.tagline,
    compatibleModels: [...RECUMBENT_AERO_SHELL_SPEC.sharedAcross],
    sharedWithSummary: 'Shared 1P/2P Platform: Recumbent · Model Y Electric Aeromobile',
    wallThicknessMm: RECUMBENT_AERO_SHELL_SPEC.wallZonesMm.tubeMm,
    wallZonesMm: { ...RECUMBENT_AERO_SHELL_SPEC.wallZonesMm },
    bondlineMm: RECUMBENT_AERO_SHELL_SPEC.bondlineMm,
    halfWidthMm: RECUMBENT_AERO_SHELL_SPEC.halfWidthSpineMm,
    estimatedMassKg: RECUMBENT_AERO_SHELL_SPEC.estimatedMassKg1P.chassisShellKg,
    fdmTilesPerHalf: 8,
    galvanicIsolationVeil: `${RECUMBENT_AERO_SHELL_SPEC.galvanicIsolation.eGlassVeilThicknessMm} mm ${RECUMBENT_AERO_SHELL_SPEC.galvanicIsolation.eGlassArealWeightGsm} gsm E-glass veil + ${RECUMBENT_AERO_SHELL_SPEC.galvanicIsolation.alloyScarfAngleDeg}° alloy scarf`,
    internalCableTunnels: 'Triple Ø12/Ø16 mm internal conduits crossing x=-220 mm 1P/2P coupler',
    batterySealSpec: RECUMBENT_AERO_SHELL_SPEC.weatherSeals[0].profileMm + ' (' + RECUMBENT_AERO_SHELL_SPEC.weatherSeals[0].ipRating + ')',
    coolingVentSpec: RECUMBENT_AERO_SHELL_SPEC.thermalManagement.intakeType + ' + ' + RECUMBENT_AERO_SHELL_SPEC.thermalManagement.exhaustType,
    forkShell: {
      label: 'Bow-Crossbeam Kingpin & Wheel-Pant Aero Shrouds',
      style: 'trike_upright',
      shroudChordMm: 64,
      legStanceHalfMm: 445,
      hasCrownCowl: false,
    },
    hardwareShells: {
      headtube: 'straight_ec44',
      bbOrSpine: 'bsa_68',
      seatClusterOdMm: 31.6,
      dropout: 'thru_148',
      classicPedalBbOverride: 'bsa_68',
    },
    scadArchetype: 'trike_keel',
    highlights: [...RECUMBENT_AERO_SHELL_SPEC.highlights],
  },
  hardware_shell_kit: {
    id: 'hardware_shell_kit',
    name: 'Billet Hardware Shell Kit Only',
    shortLabel: 'HW Shells',
    category: 'hardware_kit',
    tagline:
      'Precision drop-in CNC alloy/steel tube-builder shells (Headtube, Eccentric 54mm / BSA / T47 BB, Seat Cluster, Dropouts, Fork Crown).',
    compatibleModels: [
      'scrambler_01',
      'cruiser_02',
      'cargo_05',
      'rtrike_06',
      'rtrike_07',
      'rtrike_08',
      'hubless_09',
      'velomobile_10',
      'cargo_front_11',
      'tandem_12',
      'road_aero_13',
      'model_y_14',
    ],
    sharedWithSummary: 'Universal: All 12 Active Frame & Fork Platforms',
    wallThicknessMm: 4.2,
    wallZonesMm: { jointMm: 6.0, tubeMm: 4.2, fairingMm: 2.4 },
    bondlineMm: 0.25,
    halfWidthMm: 48,
    estimatedMassKg: 0.84,
    fdmTilesPerHalf: 4,
    galvanicIsolationVeil: '0.15 mm 80 gsm E-glass sleeve between CFRP tubes & 6061-T6 lugs',
    internalCableTunnels: 'Internal M10 routing ports machined in headtube & BB scarf shells',
    batterySealSpec: 'Optional O-ring port cap kit for sealed frame cavities',
    coolingVentSpec: 'Direct conduction across bonded alloy BB/spine insert',
    forkShell: {
      label: 'CNC Fork Crown Race & Axle Bosses',
      style: 'crown_kit',
      shroudChordMm: 54,
      legStanceHalfMm: 104,
      hasCrownCowl: false,
    },
    hardwareShells: {
      headtube: 'tapered_zs44_56',
      bbOrSpine: 'eccentric_tandem_54',
      seatClusterOdMm: 31.6,
      dropout: 'hub_14mm_torque',
    },
    scadArchetype: 'diamond_aero',
    highlights: [
      'Drop-in CNC 6061-T6 / 4130 shells ready for carbon tube-to-tube or lugged brazing',
      'Includes ZS44/56 scarf headtube, Eccentric 54mm tandem / BSA / T47 BB shell, seat collar & dropouts',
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
  'aero_beam_mono',
  'recumbent_aero_shell',
  'hardware_shell_kit',
];

/**
 * Recommend the best-fitting reusable Frame + Fork shell family for each Sparky v3 vehicle.
 */
export function getRecommendedShellForModel(
  modelId: BikeModelId
): Exclude<FrameShellPresetId, 'off'> {
  switch (modelId) {
    case 'scrambler_01':
      return 'scrambler_moto';
    case 'cruiser_02':
      return 'cruiser_swept';
    case 'cargo_05':
    case 'cargo_front_11':
      return 'cargo_spine';
    case 'rtrike_06':
    case 'rtrike_07':
      return 'trike_keel';
    case 'rtrike_08':
    case 'model_y_14':
      return 'recumbent_aero_shell';
    case 'road_aero_13':
      return 'aero_beam_mono';
    case 'hubless_09':
    case 'velomobile_10':
      return 'hubless_mono';
    case 'tandem_12':
    case 'wheel_00':
    default:
      return 'hardware_shell_kit';
  }
}

/**
 * Returns the effective BB/spine hardware shell standard for a preset on a specific model,
 * swapping `direct_drive_spine` to a threaded BSA mandrel for pedal Classic trikes.
 */
export function resolveEffectiveBbShell(
  presetId: Exclude<FrameShellPresetId, 'off'>,
  modelId: BikeModelId,
  cruiserPowerMode: 'pedal' | 'electric' = 'electric'
): BbShellStandard {
  const preset = FRAME_SHELL_PRESETS[presetId];
  const isClassicPedal =
    modelId === 'rtrike_07' ||
    modelId === 'rtrike_08' ||
    modelId === 'cargo_front_11' ||
    modelId === 'tandem_12' ||
    modelId === 'road_aero_13' ||
    (modelId === 'cruiser_02' && cruiserPowerMode === 'pedal');
  if (isClassicPedal && preset.hardwareShells.classicPedalBbOverride) {
    return preset.hardwareShells.classicPedalBbOverride;
  }
  return preset.hardwareShells.bbOrSpine;
}
