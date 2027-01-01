import {
  FRAME_SHELL_PRESETS,
  FRAME_SHELL_PRESET_ORDER,
  type FrameShellPresetId,
} from '../logic/frameShellPresets';
import {
  HANDLEBAR_CATALOG,
  HANDLEBAR_TYPE_ORDER,
  type CockpitMountType,
  type HandlebarCustomStyleId,
} from '../logic/handlebarCatalog';
import { RECUMBENT_SHARED_PART_DESCRIPTORS } from '../logic/recumbentPlatformSpecs';
import type { BikeModelId } from '../types/studio';
import type { ModelPowerClass } from './models';

export type PartLibraryCategory =
  | 'frames'
  | 'handlebars'
  | 'wheels'
  | 'forks'
  | 'seats'
  | 'drivetrains'
  | 'frame_shells'
  | 'fixtures'
  | 'lights'
  | 'power_batteries'
  | 'brakes_hardware';

export const PART_LIBRARY_CATEGORY_ORDER: PartLibraryCategory[] = [
  'frames',
  'handlebars',
  'wheels',
  'forks',
  'seats',
  'drivetrains',
  'frame_shells',
  'fixtures',
  'lights',
  'power_batteries',
  'brakes_hardware',
];

export const PART_LIBRARY_CATEGORY_META: Record<
  PartLibraryCategory,
  { label: string; shortLabel: string; description: string }
> = {
  frames: {
    label: 'Frames',
    shortLabel: 'Frames',
    description: 'Structural tube-to-tube, aero beam, cargo, shared 1P/2P recumbent & tandem chassis.',
  },
  handlebars: {
    label: 'Handlebars',
    shortLabel: 'Bars',
    description: 'All 15 ergonomic bar geometries incl. Aero TT, Moto Fatbar, Clip-On, USS & Tiller.',
  },
  wheels: {
    label: 'Wheels',
    shortLabel: 'Wheels',
    description: 'Fat-tire, 16" cargo, 700c aero disc, CF/Si structural hub & 17" hubless donut wheels.',
  },
  forks: {
    label: 'Forks',
    shortLabel: 'Forks',
    description: 'USD moto, bayonet aero, dual-crown, raked chopper & tadpole suspension kits.',
  },
  seats: {
    label: 'Seats',
    shortLabel: 'Seats',
    description: 'Bench, road, split-nose TT, tractor, MX, shared 1P/2P bucket & PALS backrest.',
  },
  drivetrains: {
    label: 'Gears & Drivetrains',
    shortLabel: 'Drivetrain',
    description: 'ISO 606 chains, 2×11 aero, cassettes, jackshaft, mid-drive, boom & pedal pods.',
  },
  frame_shells: {
    label: 'Pre-Made Framebuilding Shells',
    shortLabel: 'Shells',
    description: 'Reusable monocoque clamshell, Aero Beam, Recumbent/Model Y & CNC hardware kits.',
  },
  fixtures: {
    label: 'Fixtures & Molds',
    shortLabel: 'Fixtures',
    description: '80/20 jigs, 220 mm dovetail frame/fork/A-arm/wheel & Recumbent/Model Y molds.',
  },
  lights: {
    label: 'Lights',
    shortLabel: 'Lights',
    description: '0V dynamo/USB, 12V LED, 48V Y-DRL, COB halos & Kammback tail bars.',
  },
  power_batteries: {
    label: 'Power & Batteries',
    shortLabel: 'Power',
    description: '48V/400V packs, keel 960Wh, rim-wall stacks, BMS, CCS ports & Julet harnesses.',
  },
  brakes_hardware: {
    label: 'Brakes & Hardware',
    shortLabel: 'Brakes/HW',
    description: 'Rotors, hydraulic calipers, dropouts, torque arms, bearings & ISO fasteners.',
  },
};

export type FabricationMethod =
  | 'fdm_220mm'
  | 'cnc_6061'
  | 'tube_to_tube_cf'
  | 'brazed_4130'
  | 'cots_standard'
  | 'hybrid_mold';

export type HeadtubeStandard =
  | 'zs44_56_tapered'
  | 'ec44_straight'
  | 'is42_52_tapered'
  | 'moto_triple_55'
  | 'trike_kingpin_12mm'
  | 'threaded_1_1_8'
  | 'none';

export type SteererOdMm = 25.4 | 28.6 | 38.1 | 40 | 55 | null;

export type BbShellStandard =
  | 'bsa_68'
  | 'bsa_73'
  | 't47_86'
  | 'pf30_68'
  | 'eccentric_tandem_54'
  | 'direct_drive_spine'
  | 'none';

export type AxleStandard =
  | 'qr_9x100'
  | 'qr_10x130'
  | 'qr_10x135'
  | 'hub_m14x135_torque'
  | 'hub_m14x175_torque'
  | 'thru_15x110'
  | 'thru_12x148'
  | 'stub_12mm_trike'
  | 'hubless_slewing_300';

export type ClampOdMm = 22.2 | 25.4 | 28.6 | 31.8 | 35.0 | 46.0;

export type RotorMount = 'iso_6bolt_44' | 'centerlock' | 'perimeter_bobbins_12' | 'none';

export type MountPattern =
  | 'clamp_22_2'
  | 'clamp_25_4'
  | 'clamp_28_6'
  | 'clamp_31_8'
  | 'clamp_35_0'
  | 'clamp_46_0'
  | 'post_mount_160'
  | 'post_mount_180'
  | 'radial_100'
  | 'direct_mount_aero'
  | 'pals_molle'
  | 'rack_m5_grid'
  | 'fork_crown_m6'
  | 'seat_rail_7mm'
  | 'frame_cavity'
  | 'bench_8020'
  | 'hub_internal'
  | 'trike_under_seat'
  | 'frame_triangle_tube';

export interface ScadModuleRef {
  file: string;
  moduleName: string;
  exampleFile?: string;
  defaultParams?: Record<string, string | number | boolean>;
  printBedMm?: [number, number];
  tileCount?: number;
}

export interface PartInterfaceSpecs {
  headtubeStandard?: HeadtubeStandard;
  steererOdMm?: SteererOdMm;
  bbShell?: BbShellStandard;
  dropoutSpacingMm?: number;
  axleStandard?: AxleStandard;
  wheelDiameterIn?: 12 | 14 | 16 | 17 | 20 | 24 | 26 | 27.5 | 28;
  maxTireWidthIn?: number;
  rotorSizeMm?: 150 | 160 | 175 | 180 | 190 | 220 | 320;
  rotorMount?: RotorMount;
  seatpostOdMm?: 27.2 | 30.9 | 31.6 | 34.9 | null;
  clampOdMm?: ClampOdMm;
  cockpitMountType?: CockpitMountType;
  barWidthMm?: { min: number; default: number; max: number };
  recommendedModels?: BikeModelId[];
  avoidModels?: BikeModelId[];
  voltageClassV?: 0 | 6 | 12 | 36 | 48 | 52 | 72 | 400;
  powerWatts?: number;
  energyWh?: number;
  mountPattern?: MountPattern[];
  isElectricControl?: boolean;
  isTrikeComponent?: boolean;
  isHublessComponent?: boolean;
  isRecumbentSeat?: boolean;
  isAeroBeamComponent?: boolean;
  isStandaloneHubInternal?: boolean;
  isSingleSpeedOrTandemCapable?: boolean;
  isPedalPod?: boolean;
  wheelAxlePosition?: 'front' | 'rear' | 'either';
  /** Target handlebar style ID when previewing via HandlebarSwapRig */
  handlebarStyleId?: HandlebarCustomStyleId;
  /** Target shell preset ID when previewing via FrameShellRig */
  frameShellPresetId?: Exclude<FrameShellPresetId, 'off'>;
  /** Target mold mode when previewing via MoldToolingRig */
  moldMode?: 'frame' | 'fork' | 'both' | 'wheel_00' | 'hubless_wheel';
}

export interface PartPreviewDescriptor {
  mode: 'mount_existing_rig' | 'pedestal_builder' | 'pedestal_placeholder';
  rigId?: 'handlebar' | 'frame_shell' | 'fixture' | 'mold' | 'bag';
  builderKey?: string;
  partIdRef?: string;
}

export interface PartLibraryItem {
  id: string;
  sku: string;
  category: PartLibraryCategory;
  name: string;
  shortLabel: string;
  summary: string;
  openStandard?: string;
  specs: PartInterfaceSpecs;
  fabrication: FabricationMethod[];
  scad?: ScadModuleRef;
  preview: PartPreviewDescriptor;
  costUsd: number;
  massG: number;
  license: 'OSHW-CERN-OHL-P' | 'CC-BY-SA-4.0' | 'COTS-STD';
  tags: string[];
  /** Optional cross-vehicle sharing metadata (e.g. Recumbent ↔ Model Y 1P/2P) */
  sharedAcross?: BikeModelId[];
  supports1PAnd2P?: boolean;
  /** Optional preserved archive SCAD/STL manifest paths (e.g. Model T harvest) */
  harvestedRefs?: string[];
}

export interface VehicleInterfaceProfile {
  modelId: BikeModelId;
  displayName: string;
  powerClass: ModelPowerClass;
  nominalVoltageV: 0 | 48 | 400;
  dualModeElectric?: boolean;
  isTrike: boolean;
  isTandem: boolean;
  isHubless: boolean;
  isEnclosed: boolean;
  isCargoFront: boolean;
  isAeroBeam: boolean;
  isStandaloneHub: boolean;
  hasUnderSeatSteering: boolean;
  hasIndirectSteeringMast: boolean;
  hasSissybar: boolean;
  maxBarWidthMm?: number;
  headtubeStandard: HeadtubeStandard;
  steererOdMm: SteererOdMm;
  stemClampOdMm: ClampOdMm | null;
  bbShell: BbShellStandard;
  seatpostOdMm: 27.2 | 30.9 | 31.6 | 34.9 | null;
  frontAxleStandard: AxleStandard;
  frontDropoutSpacingMm: number;
  rearAxleStandard: AxleStandard;
  rearDropoutSpacingMm: number;
  frontWheelDiameterIn: 12 | 14 | 16 | 17 | 20 | 24 | 26 | 27.5 | 28;
  rearWheelDiameterIn: 12 | 14 | 16 | 17 | 20 | 24 | 26 | 27.5 | 28;
  frontMaxTireWidthIn: number;
  rearMaxTireWidthIn: number;
  frontRotorMm: 150 | 160 | 175 | 180 | 190 | 220 | 320;
  rearRotorMm: 150 | 160 | 175 | 180 | 190 | 220 | 320;
  maxRotorMm: 160 | 180 | 190 | 203 | 220 | 320;
  rotorMount: RotorMount;
  supportedShellFamilies: Array<Exclude<FrameShellPresetId, 'off'>>;
}

export const VEHICLE_INTERFACE_PROFILES: Record<BikeModelId, VehicleInterfaceProfile> = {
  wheel_00: {
    modelId: 'wheel_00',
    displayName: 'The Wheel — CF/Si Structural Hub',
    powerClass: 'standalone_hub',
    nominalVoltageV: 48,
    isTrike: false,
    isTandem: false,
    isHubless: false,
    isEnclosed: false,
    isCargoFront: false,
    isAeroBeam: false,
    isStandaloneHub: true,
    hasUnderSeatSteering: false,
    hasIndirectSteeringMast: false,
    hasSissybar: false,
    headtubeStandard: 'none',
    steererOdMm: null,
    stemClampOdMm: null,
    bbShell: 'none',
    seatpostOdMm: null,
    frontAxleStandard: 'hub_m14x175_torque',
    frontDropoutSpacingMm: 175,
    rearAxleStandard: 'hub_m14x175_torque',
    rearDropoutSpacingMm: 175,
    frontWheelDiameterIn: 20,
    rearWheelDiameterIn: 20,
    frontMaxTireWidthIn: 4.0,
    rearMaxTireWidthIn: 4.0,
    frontRotorMm: 180,
    rearRotorMm: 180,
    maxRotorMm: 203,
    rotorMount: 'iso_6bolt_44',
    supportedShellFamilies: ['hardware_shell_kit'],
  },
  scrambler_01: {
    modelId: 'scrambler_01',
    displayName: 'Model T — Trail Scrambler',
    powerClass: 'ebike_48v',
    nominalVoltageV: 48,
    isTrike: false,
    isTandem: false,
    isHubless: false,
    isEnclosed: false,
    isCargoFront: false,
    isAeroBeam: false,
    isStandaloneHub: false,
    hasUnderSeatSteering: false,
    hasIndirectSteeringMast: false,
    hasSissybar: false,
    headtubeStandard: 'moto_triple_55',
    steererOdMm: 28.6,
    stemClampOdMm: 31.8,
    bbShell: 'bsa_73',
    seatpostOdMm: 31.6,
    frontAxleStandard: 'thru_15x110',
    frontDropoutSpacingMm: 110,
    rearAxleStandard: 'hub_m14x175_torque',
    rearDropoutSpacingMm: 175,
    frontWheelDiameterIn: 20,
    rearWheelDiameterIn: 20,
    frontMaxTireWidthIn: 4.2,
    rearMaxTireWidthIn: 4.2,
    frontRotorMm: 180,
    rearRotorMm: 180,
    maxRotorMm: 220,
    rotorMount: 'iso_6bolt_44',
    supportedShellFamilies: ['scrambler_moto', 'hardware_shell_kit'],
  },
  cruiser_02: {
    modelId: 'cruiser_02',
    displayName: 'Model H — Fat-Tire Chopper',
    powerClass: 'ebike_48v',
    nominalVoltageV: 48,
    dualModeElectric: true,
    isTrike: false,
    isTandem: false,
    isHubless: false,
    isEnclosed: false,
    isCargoFront: false,
    isAeroBeam: false,
    isStandaloneHub: false,
    hasUnderSeatSteering: false,
    hasIndirectSteeringMast: false,
    hasSissybar: true,
    headtubeStandard: 'zs44_56_tapered',
    steererOdMm: 28.6,
    stemClampOdMm: 31.8,
    bbShell: 'bsa_68',
    seatpostOdMm: 31.6,
    frontAxleStandard: 'hub_m14x135_torque',
    frontDropoutSpacingMm: 135,
    rearAxleStandard: 'hub_m14x175_torque',
    rearDropoutSpacingMm: 175,
    frontWheelDiameterIn: 20,
    rearWheelDiameterIn: 20,
    frontMaxTireWidthIn: 4.25,
    rearMaxTireWidthIn: 4.25,
    frontRotorMm: 220,
    rearRotorMm: 180,
    maxRotorMm: 220,
    rotorMount: 'iso_6bolt_44',
    supportedShellFamilies: ['cruiser_swept', 'scrambler_moto', 'hardware_shell_kit'],
  },
  cargo_05: {
    modelId: 'cargo_05',
    displayName: 'Utility Cargo — Step-Through Moped',
    powerClass: 'ebike_48v',
    nominalVoltageV: 48,
    isTrike: false,
    isTandem: false,
    isHubless: false,
    isEnclosed: false,
    isCargoFront: false,
    isAeroBeam: false,
    isStandaloneHub: false,
    hasUnderSeatSteering: false,
    hasIndirectSteeringMast: false,
    hasSissybar: false,
    headtubeStandard: 'zs44_56_tapered',
    steererOdMm: 28.6,
    stemClampOdMm: 31.8,
    bbShell: 't47_86',
    seatpostOdMm: 31.6,
    frontAxleStandard: 'thru_15x110',
    frontDropoutSpacingMm: 110,
    rearAxleStandard: 'hub_m14x175_torque',
    rearDropoutSpacingMm: 175,
    frontWheelDiameterIn: 16,
    rearWheelDiameterIn: 16,
    frontMaxTireWidthIn: 3.5,
    rearMaxTireWidthIn: 3.5,
    frontRotorMm: 180,
    rearRotorMm: 180,
    maxRotorMm: 203,
    rotorMount: 'iso_6bolt_44',
    supportedShellFamilies: ['cargo_spine', 'hardware_shell_kit'],
  },
  rtrike_06: {
    modelId: 'rtrike_06',
    displayName: 'Model O — Electric Tadpole Trike',
    powerClass: 'ebike_48v',
    nominalVoltageV: 48,
    isTrike: true,
    isTandem: false,
    isHubless: false,
    isEnclosed: false,
    isCargoFront: false,
    isAeroBeam: false,
    isStandaloneHub: false,
    hasUnderSeatSteering: false,
    hasIndirectSteeringMast: false,
    hasSissybar: false,
    headtubeStandard: 'trike_kingpin_12mm',
    steererOdMm: 28.6,
    stemClampOdMm: 31.8,
    bbShell: 'bsa_68',
    seatpostOdMm: 31.6,
    frontAxleStandard: 'stub_12mm_trike',
    frontDropoutSpacingMm: 100,
    rearAxleStandard: 'hub_m14x175_torque',
    rearDropoutSpacingMm: 175,
    frontWheelDiameterIn: 20,
    rearWheelDiameterIn: 26,
    frontMaxTireWidthIn: 2.5,
    rearMaxTireWidthIn: 3.5,
    frontRotorMm: 175,
    rearRotorMm: 190,
    maxRotorMm: 203,
    rotorMount: 'iso_6bolt_44',
    supportedShellFamilies: ['cruiser_swept', 'trike_keel', 'hardware_shell_kit'],
  },
  rtrike_07: {
    modelId: 'rtrike_07',
    displayName: 'Trail Trike — Classic Reverse Trike',
    powerClass: 'non_electric',
    nominalVoltageV: 0,
    isTrike: true,
    isTandem: false,
    isHubless: false,
    isEnclosed: false,
    isCargoFront: false,
    isAeroBeam: false,
    isStandaloneHub: false,
    hasUnderSeatSteering: false,
    hasIndirectSteeringMast: false,
    hasSissybar: false,
    headtubeStandard: 'trike_kingpin_12mm',
    steererOdMm: 28.6,
    stemClampOdMm: 31.8,
    bbShell: 'bsa_68',
    seatpostOdMm: 30.9,
    frontAxleStandard: 'stub_12mm_trike',
    frontDropoutSpacingMm: 100,
    rearAxleStandard: 'thru_12x148',
    rearDropoutSpacingMm: 148,
    frontWheelDiameterIn: 24,
    rearWheelDiameterIn: 24,
    frontMaxTireWidthIn: 2.8,
    rearMaxTireWidthIn: 2.8,
    frontRotorMm: 180,
    rearRotorMm: 180,
    maxRotorMm: 203,
    rotorMount: 'iso_6bolt_44',
    supportedShellFamilies: ['trike_keel', 'hardware_shell_kit'],
  },
  rtrike_08: {
    modelId: 'rtrike_08',
    displayName: 'Recumbent — Classic Folding Tadpole Trike',
    powerClass: 'non_electric',
    nominalVoltageV: 0,
    isTrike: true,
    isTandem: false,
    isHubless: false,
    isEnclosed: false,
    isCargoFront: false,
    isAeroBeam: false,
    isStandaloneHub: false,
    hasUnderSeatSteering: true,
    hasIndirectSteeringMast: false,
    hasSissybar: false,
    headtubeStandard: 'trike_kingpin_12mm',
    steererOdMm: null,
    stemClampOdMm: 22.2,
    bbShell: 'bsa_68',
    seatpostOdMm: null,
    frontAxleStandard: 'stub_12mm_trike',
    frontDropoutSpacingMm: 100,
    rearAxleStandard: 'qr_10x135',
    rearDropoutSpacingMm: 135,
    frontWheelDiameterIn: 20,
    rearWheelDiameterIn: 26,
    frontMaxTireWidthIn: 2.0,
    rearMaxTireWidthIn: 2.2,
    frontRotorMm: 160,
    rearRotorMm: 180,
    maxRotorMm: 180,
    rotorMount: 'iso_6bolt_44',
    supportedShellFamilies: ['recumbent_aero_shell', 'trike_keel', 'hardware_shell_kit'],
  },
  hubless_09: {
    modelId: 'hubless_09',
    displayName: 'Hubless Moto — Direct-Drive Donut',
    powerClass: 'emoto_400v',
    nominalVoltageV: 400,
    isTrike: false,
    isTandem: false,
    isHubless: true,
    isEnclosed: false,
    isCargoFront: false,
    isAeroBeam: false,
    isStandaloneHub: false,
    hasUnderSeatSteering: false,
    hasIndirectSteeringMast: false,
    hasSissybar: false,
    headtubeStandard: 'moto_triple_55',
    steererOdMm: 55,
    stemClampOdMm: 31.8,
    bbShell: 'direct_drive_spine',
    seatpostOdMm: null,
    frontAxleStandard: 'thru_15x110',
    frontDropoutSpacingMm: 110,
    rearAxleStandard: 'hubless_slewing_300',
    rearDropoutSpacingMm: 260,
    frontWheelDiameterIn: 17,
    rearWheelDiameterIn: 17,
    frontMaxTireWidthIn: 5.0,
    rearMaxTireWidthIn: 8.0,
    frontRotorMm: 320,
    rearRotorMm: 320,
    maxRotorMm: 320,
    rotorMount: 'perimeter_bobbins_12',
    supportedShellFamilies: ['hubless_mono', 'hardware_shell_kit'],
  },
  velomobile_10: {
    modelId: 'velomobile_10',
    displayName: 'Hubless Velomobile — Recumbent Aero',
    powerClass: 'emoto_400v',
    nominalVoltageV: 400,
    isTrike: true,
    isTandem: false,
    isHubless: true,
    isEnclosed: true,
    isCargoFront: false,
    isAeroBeam: false,
    isStandaloneHub: false,
    hasUnderSeatSteering: true,
    hasIndirectSteeringMast: false,
    hasSissybar: false,
    maxBarWidthMm: 500,
    headtubeStandard: 'trike_kingpin_12mm',
    steererOdMm: null,
    stemClampOdMm: 25.4,
    bbShell: 'direct_drive_spine',
    seatpostOdMm: null,
    frontAxleStandard: 'stub_12mm_trike',
    frontDropoutSpacingMm: 100,
    rearAxleStandard: 'hubless_slewing_300',
    rearDropoutSpacingMm: 260,
    frontWheelDiameterIn: 20,
    rearWheelDiameterIn: 17,
    frontMaxTireWidthIn: 2.2,
    rearMaxTireWidthIn: 8.0,
    frontRotorMm: 160,
    rearRotorMm: 320,
    maxRotorMm: 320,
    rotorMount: 'perimeter_bobbins_12',
    supportedShellFamilies: ['hubless_mono', 'hardware_shell_kit'],
  },
  cargo_front_11: {
    modelId: 'cargo_front_11',
    displayName: 'Long-John Cargo — Front-Loader Pedal',
    powerClass: 'non_electric',
    nominalVoltageV: 0,
    isTrike: false,
    isTandem: false,
    isHubless: false,
    isEnclosed: false,
    isCargoFront: true,
    isAeroBeam: false,
    isStandaloneHub: false,
    hasUnderSeatSteering: false,
    hasIndirectSteeringMast: true,
    hasSissybar: false,
    headtubeStandard: 'ec44_straight',
    steererOdMm: 28.6,
    stemClampOdMm: 31.8,
    bbShell: 'bsa_68',
    seatpostOdMm: 27.2,
    frontAxleStandard: 'qr_9x100',
    frontDropoutSpacingMm: 100,
    rearAxleStandard: 'qr_10x135',
    rearDropoutSpacingMm: 135,
    frontWheelDiameterIn: 20,
    rearWheelDiameterIn: 28,
    frontMaxTireWidthIn: 2.1,
    rearMaxTireWidthIn: 1.5,
    frontRotorMm: 150,
    rearRotorMm: 160,
    maxRotorMm: 180,
    rotorMount: 'iso_6bolt_44',
    supportedShellFamilies: ['cargo_spine', 'hardware_shell_kit'],
  },
  tandem_12: {
    modelId: 'tandem_12',
    displayName: 'Classic Tandem — Twin-Rider Pedal',
    powerClass: 'non_electric',
    nominalVoltageV: 0,
    isTrike: false,
    isTandem: true,
    isHubless: false,
    isEnclosed: false,
    isCargoFront: false,
    isAeroBeam: false,
    isStandaloneHub: false,
    hasUnderSeatSteering: false,
    hasIndirectSteeringMast: false,
    hasSissybar: false,
    headtubeStandard: 'is42_52_tapered',
    steererOdMm: 28.6,
    stemClampOdMm: 31.8,
    bbShell: 'eccentric_tandem_54',
    seatpostOdMm: 27.2,
    frontAxleStandard: 'qr_9x100',
    frontDropoutSpacingMm: 100,
    rearAxleStandard: 'qr_10x135',
    rearDropoutSpacingMm: 135,
    frontWheelDiameterIn: 28,
    rearWheelDiameterIn: 28,
    frontMaxTireWidthIn: 1.35,
    rearMaxTireWidthIn: 1.35,
    frontRotorMm: 160,
    rearRotorMm: 160,
    maxRotorMm: 180,
    rotorMount: 'iso_6bolt_44',
    supportedShellFamilies: ['aero_beam_mono', 'hardware_shell_kit'],
  },
  road_aero_13: {
    modelId: 'road_aero_13',
    displayName: 'Road Bike — Aero Beam TT',
    powerClass: 'non_electric',
    nominalVoltageV: 0,
    isTrike: false,
    isTandem: false,
    isHubless: false,
    isEnclosed: false,
    isCargoFront: false,
    isAeroBeam: true,
    isStandaloneHub: false,
    hasUnderSeatSteering: false,
    hasIndirectSteeringMast: false,
    hasSissybar: false,
    headtubeStandard: 'zs44_56_tapered',
    steererOdMm: 28.6,
    stemClampOdMm: 31.8,
    bbShell: 'bsa_68',
    seatpostOdMm: 31.6,
    frontAxleStandard: 'qr_9x100',
    frontDropoutSpacingMm: 100,
    rearAxleStandard: 'qr_10x130',
    rearDropoutSpacingMm: 130,
    frontWheelDiameterIn: 28,
    rearWheelDiameterIn: 28,
    frontMaxTireWidthIn: 1.1,
    rearMaxTireWidthIn: 1.1,
    frontRotorMm: 160,
    rearRotorMm: 160,
    maxRotorMm: 160,
    rotorMount: 'none',
    supportedShellFamilies: ['aero_beam_mono', 'hardware_shell_kit'],
  },
  model_y_14: {
    modelId: 'model_y_14',
    displayName: 'Model Y — Electric Aeromobile',
    powerClass: 'ebike_48v',
    nominalVoltageV: 48,
    isTrike: true,
    isTandem: false,
    isHubless: false,
    isEnclosed: true,
    isCargoFront: false,
    isAeroBeam: false,
    isStandaloneHub: false,
    hasUnderSeatSteering: true,
    hasIndirectSteeringMast: false,
    hasSissybar: false,
    maxBarWidthMm: 540,
    headtubeStandard: 'trike_kingpin_12mm',
    steererOdMm: null,
    stemClampOdMm: 22.2,
    bbShell: 'bsa_68',
    seatpostOdMm: null,
    frontAxleStandard: 'stub_12mm_trike',
    frontDropoutSpacingMm: 100,
    rearAxleStandard: 'hub_m14x135_torque',
    rearDropoutSpacingMm: 135,
    frontWheelDiameterIn: 20,
    rearWheelDiameterIn: 26,
    frontMaxTireWidthIn: 2.0,
    rearMaxTireWidthIn: 2.2,
    frontRotorMm: 160,
    rearRotorMm: 180,
    maxRotorMm: 180,
    rotorMount: 'iso_6bolt_44',
    supportedShellFamilies: ['recumbent_aero_shell', 'trike_keel', 'hardware_shell_kit'],
  },
};

// Wrap ALL 15 handlebars directly from HANDLEBAR_CATALOG (zero duplication!)
const HANDLEBAR_LIBRARY_ITEMS: PartLibraryItem[] = HANDLEBAR_TYPE_ORDER.map(
  (styleId: HandlebarCustomStyleId): PartLibraryItem => {
    const spec = HANDLEBAR_CATALOG[styleId];
    const clampOd = (
      spec.clampOdMm === 22.2 ||
      spec.clampOdMm === 25.4 ||
      spec.clampOdMm === 28.6 ||
      spec.clampOdMm === 35.0 ||
      spec.clampOdMm === 46.0
        ? spec.clampOdMm
        : 31.8
    ) as ClampOdMm;
    const mountTag: MountPattern =
      clampOd === 22.2
        ? 'clamp_22_2'
        : clampOd === 25.4
          ? 'clamp_25_4'
          : clampOd === 28.6
            ? 'clamp_28_6'
            : clampOd === 35.0
              ? 'clamp_35_0'
              : clampOd === 46.0
                ? 'clamp_46_0'
                : 'clamp_31_8';
    const costUsd =
      styleId === 'aero_tt_basebar'
        ? 310
        : styleId === 'clip_on_sport'
          ? 165
          : styleId === 'moto_fatbar'
            ? 118
            : styleId === 'velo_tiller'
              ? 145
              : styleId === 'uss_twinstick'
                ? 132
                : spec.finishStyle === 'espresso_tape'
                  ? 88
                  : spec.finishStyle === 'brushed_silver'
                    ? 76
                    : 64;
    return {
      id: `bar_${styleId}`,
      sku: `OS-BAR-${styleId.toUpperCase()}`,
      category: 'handlebars',
      name: spec.name,
      shortLabel: spec.shortLabel,
      summary: spec.description,
      openStandard: `Ø${spec.clampOdMm} mm ${spec.cockpitMountType} / Ø${spec.tubeDiameterMm} mm grip`,
      specs: {
        clampOdMm: clampOd,
        cockpitMountType: spec.cockpitMountType,
        barWidthMm: {
          min: spec.minWidthMm,
          default: spec.defaultWidthMm,
          max: spec.maxWidthMm,
        },
        recommendedModels: [...spec.recommendedModels],
        avoidModels: [...spec.avoidModels],
        voltageClassV: 0,
        mountPattern: [mountTag],
        handlebarStyleId: styleId,
      },
      fabrication: ['cnc_6061', 'cots_standard'],
      scad: {
        file: 'hardware/scad/ebike_scad/body/cockpit_lighting.scad',
        moduleName: 'eb_handlebar_9types',
        exampleFile: 'hardware/scad/ebike_scad/examples/customizer_handlebars.scad',
        defaultParams: { style: styleId, width_mm: spec.defaultWidthMm },
      },
      preview: {
        mode: 'mount_existing_rig',
        rigId: 'handlebar',
        builderKey: `handlebar:${styleId}`,
      },
      costUsd,
      massG: spec.weightGrams,
      license: 'OSHW-CERN-OHL-P',
      tags: ['handlebar', spec.category, spec.cockpitMountType, spec.finishStyle],
    };
  }
);

// Wrap ALL 8 pre-made framebuilding shell families from FRAME_SHELL_PRESETS
const FRAME_SHELL_LIBRARY_ITEMS: PartLibraryItem[] = FRAME_SHELL_PRESET_ORDER.map(
  (presetId: Exclude<FrameShellPresetId, 'off'>): PartLibraryItem => {
    const p = FRAME_SHELL_PRESETS[presetId];
    const htMap: Record<typeof p.hardwareShells.headtube, HeadtubeStandard> = {
      tapered_zs44_56: 'zs44_56_tapered',
      straight_ec44: 'ec44_straight',
      moto_triple: 'moto_triple_55',
    };
    const bbMap: Record<typeof p.hardwareShells.bbOrSpine, BbShellStandard> = {
      direct_drive_spine: 'direct_drive_spine',
      bsa_68: 'bsa_68',
      bsa_73: 'bsa_73',
      t47_86: 't47_86',
      pf30: 'pf30_68',
      eccentric_tandem_54: 'eccentric_tandem_54',
    };
    const dropoutMap: Record<typeof p.hardwareShells.dropout, AxleStandard> = {
      hub_14mm_torque: 'hub_m14x175_torque',
      thru_148: 'thru_12x148',
      vertical_qr: 'qr_10x135',
    };
    return {
      id: `shell_${presetId}`,
      sku: `OS-SHL-${presetId.toUpperCase()}`,
      category: 'frame_shells',
      name: p.name,
      shortLabel: p.shortLabel,
      summary: p.tagline,
      openStandard: `${p.wallZonesMm.jointMm}/${p.wallZonesMm.tubeMm}/${p.wallZonesMm.fairingMm} mm · ${p.bondlineMm} mm bondline`,
      specs: {
        headtubeStandard: htMap[p.hardwareShells.headtube],
        bbShell: bbMap[p.hardwareShells.bbOrSpine],
        seatpostOdMm: p.hardwareShells.seatClusterOdMm === 34.9 ? 34.9 : 31.6,
        axleStandard: dropoutMap[p.hardwareShells.dropout],
        voltageClassV: 0,
        frameShellPresetId: presetId,
      },
      fabrication:
        p.category === 'hardware_kit'
          ? ['cnc_6061', 'tube_to_tube_cf', 'fdm_220mm']
          : ['hybrid_mold', 'fdm_220mm', 'tube_to_tube_cf'],
      scad: {
        file:
          presetId === 'recumbent_aero_shell'
            ? 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad'
            : 'hardware/scad/ebike_scad/molds/frame_shells.scad',
        moduleName:
          presetId === 'recumbent_aero_shell'
            ? 'eb_recumbent_spine_mold'
            : 'eb_premade_frame_shell',
        exampleFile: 'hardware/scad/ebike_scad/examples/customizer_frame_shells.scad',
        defaultParams:
          presetId === 'recumbent_aero_shell'
            ? { tandem: false }
            : { archetype: p.scadArchetype, wall_mm: p.wallThicknessMm },
        printBedMm: [220, 220],
        tileCount: p.fdmTilesPerHalf * 2,
      },
      preview: {
        mode: 'mount_existing_rig',
        rigId: 'frame_shell',
        builderKey: `shell:${presetId}`,
      },
      costUsd: p.category === 'hardware_kit' ? 210 : Math.round(p.estimatedMassKg * 260),
      massG: Math.round(p.estimatedMassKg * 1000),
      license: 'OSHW-CERN-OHL-P',
      sharedAcross: [...p.compatibleModels],
      supports1PAnd2P: presetId === 'recumbent_aero_shell' || presetId === 'scrambler_moto',
      tags: ['shell', p.category, p.scadArchetype],
    };
  }
);

// Wrap shared 1P/2P Recumbent ↔ Model Y parts directly from recumbentPlatformSpecs.ts
const RECUMBENT_SHARED_LIBRARY_ITEMS: PartLibraryItem[] = RECUMBENT_SHARED_PART_DESCRIPTORS.map(
  (desc): PartLibraryItem => ({
    id: desc.id,
    sku: desc.sku,
    category: desc.category,
    name: desc.name,
    shortLabel: desc.shortLabel,
    summary: desc.summary,
    openStandard: desc.interfaceNotes,
    specs: {
      voltageClassV: desc.id === 'my14_keel_battery_960wh' ? 48 : 0,
      energyWh: desc.id === 'my14_keel_battery_960wh' ? 960 : undefined,
      isElectricControl: desc.id === 'my14_keel_battery_960wh' ? true : undefined,
      isTrikeComponent:
        desc.category === 'frames' || desc.category === 'forks' ? true : undefined,
      isRecumbentSeat: desc.category === 'seats' ? true : undefined,
      bbShell: desc.category === 'drivetrains' || desc.category === 'frames' ? 'bsa_68' : undefined,
      axleStandard:
        desc.category === 'forks' ? 'stub_12mm_trike' : undefined,
      frameShellPresetId:
        desc.id === 'my14_bolt_on_aero_fairing' || desc.id === 'my14_canopy_kit_1p_2p'
          ? 'recumbent_aero_shell'
          : undefined,
    },
    fabrication: [...desc.fabrication],
    scad: {
      file: desc.scad.file,
      moduleName: desc.scad.moduleName,
      defaultParams: desc.scad.defaultParams,
      printBedMm: [220, 220],
      tileCount: desc.scad.tileCount,
    },
    preview:
      desc.id === 'my14_bolt_on_aero_fairing' || desc.id === 'my14_canopy_kit_1p_2p'
        ? { mode: 'mount_existing_rig', rigId: 'frame_shell', builderKey: 'shell:recumbent_aero_shell' }
        : {
            mode: 'pedestal_placeholder',
            builderKey:
              desc.category === 'power_batteries'
                ? 'placeholder:battery_48v'
                : desc.category === 'seats'
                  ? 'placeholder:seat_recumbent'
                  : 'placeholder:frame_trike',
          },
    costUsd: desc.costUsd,
    massG: desc.massG,
    license: 'OSHW-CERN-OHL-P',
    sharedAcross: [...desc.sharedAcross],
    supports1PAnd2P: desc.supports1PAnd2P,
    tags: [...desc.tags],
  })
);

const CORE_LIBRARY_ITEMS: PartLibraryItem[] = [
  // =========================================================================
  // 1. FRAMES
  // =========================================================================
  {
    id: 'frame_model_t_cradle',
    sku: 'OS-FRM-MDLT-4130',
    category: 'frames',
    name: 'Model T Double-Cradle & Slotted Truss Frame',
    shortLabel: 'Model T Cradle',
    summary:
      '4130 chromoly cradle with harvested slotted rear truss subframe, grab loop, bash plate & hinged side utility pod.',
    openStandard: '55 mm Moto Neck · BSA 73 mm · 175 mm Hub Dropout',
    specs: {
      headtubeStandard: 'moto_triple_55',
      bbShell: 'bsa_73',
      dropoutSpacingMm: 175,
      axleStandard: 'hub_m14x175_torque',
      wheelDiameterIn: 20,
      maxTireWidthIn: 4.2,
      seatpostOdMm: 31.6,
      voltageClassV: 0,
    },
    fabrication: ['brazed_4130', 'tube_to_tube_cf'],
    scad: {
      file: 'hardware/scad/ebike_scad/chassis/frames.scad',
      moduleName: 'eb_frame_tube',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:frame_cradle', partIdRef: 'm01_frame' },
    costUsd: 420,
    massG: 6450,
    license: 'OSHW-CERN-OHL-P',
    harvestedRefs: [
      'hardware/scad/bikes/01_scrambler/manifest.json',
      'hardware/scad/bikes/03_cafe_moped/',
      'hardware/scad/bikes/04_pit_bike/',
      'hardware/fea/mt1_truss_c3d10.inp',
    ],
    tags: ['frame', 'steel', 'model_t', 'harvested'],
  },
  {
    id: 'frame_cruiser_swept',
    sku: 'OS-FRM-MDLH-HYD',
    category: 'frames',
    name: 'Model H Sweeping Hydroformed Cruiser Frame',
    shortLabel: 'Model H Spine',
    summary: 'Stretched low-slung chopper spine with open triangle bay and forward BSA 68 mm BB shell.',
    openStandard: 'ZS44/56 Tapered · BSA 68 mm · 175 mm Hub Dropout',
    specs: {
      headtubeStandard: 'zs44_56_tapered',
      bbShell: 'bsa_68',
      dropoutSpacingMm: 175,
      axleStandard: 'hub_m14x175_torque',
      wheelDiameterIn: 20,
      maxTireWidthIn: 4.25,
      seatpostOdMm: 31.6,
      voltageClassV: 0,
    },
    fabrication: ['brazed_4130', 'hybrid_mold'],
    scad: {
      file: 'hardware/scad/ebike_scad/chassis/frames.scad',
      moduleName: 'eb_headtube',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:frame_cruiser', partIdRef: 'm02_frame' },
    costUsd: 378,
    massG: 7100,
    license: 'OSHW-CERN-OHL-P',
    tags: ['frame', 'model_h', 'cruiser'],
  },
  {
    id: 'frame_aero_beam_carbon',
    sku: 'OS-FRM-R13-BEAM',
    category: 'frames',
    name: 'Cantilever UD Carbon Aero Beam Chassis',
    shortLabel: 'Aero Beam Frame',
    summary:
      'Zero-downtube cantilever carbon beam with matte-orange top bento pod & vertical seat-tower tool bay.',
    openStandard: 'ZS44/56 Bayonet · BSA 68 mm · 130 mm QR Rear',
    specs: {
      headtubeStandard: 'zs44_56_tapered',
      bbShell: 'bsa_68',
      dropoutSpacingMm: 130,
      axleStandard: 'qr_10x130',
      wheelDiameterIn: 28,
      maxTireWidthIn: 1.1,
      seatpostOdMm: 31.6,
      voltageClassV: 0,
      isAeroBeamComponent: true,
    },
    fabrication: ['hybrid_mold', 'tube_to_tube_cf'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/frame_mold.scad',
      moduleName: 'eb_frame_clamshell_mold',
      defaultParams: { preset: 'aero_beam' },
      printBedMm: [220, 220],
      tileCount: 20,
    },
    preview: { mode: 'mount_existing_rig', rigId: 'frame_shell', builderKey: 'shell:aero_beam_mono', partIdRef: 'r13_frame' },
    costUsd: 1990,
    massG: 1450,
    license: 'OSHW-CERN-OHL-P',
    tags: ['frame', 'aero_beam', 'carbon', 'road', 'classic'],
  },
  {
    id: 'frame_utility_keel_16',
    sku: 'OS-FRM-M05-KEEL',
    category: 'frames',
    name: 'Utility Cargo Hydroformed Step-Through Keel',
    shortLabel: 'Utility Keel',
    summary:
      'Step-through keel frame for dual 48V 15Ah slide-out packs, frame-fixed front rack yoke & double-leg center stand.',
    openStandard: 'ZS44/56 Tapered · T47 86.5 mm · 175 mm Hub',
    specs: {
      headtubeStandard: 'zs44_56_tapered',
      bbShell: 't47_86',
      dropoutSpacingMm: 175,
      axleStandard: 'hub_m14x175_torque',
      wheelDiameterIn: 16,
      maxTireWidthIn: 3.5,
      seatpostOdMm: 31.6,
      voltageClassV: 0,
    },
    fabrication: ['brazed_4130', 'hybrid_mold'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/frame_mold.scad',
      moduleName: 'eb_frame_clamshell_mold',
      defaultParams: { preset: 'utility_cargo' },
    },
    preview: { mode: 'mount_existing_rig', rigId: 'frame_shell', builderKey: 'shell:cargo_spine', partIdRef: 'm05_frame' },
    costUsd: 495,
    massG: 8200,
    license: 'OSHW-CERN-OHL-P',
    tags: ['frame', 'utility_cargo', '16in', 'step_through'],
  },
  {
    id: 'frame_longjohn_cargo',
    sku: 'OS-FRM-LGJN-CRGO',
    category: 'frames',
    name: 'Lugged Front-Loader Cargo Chassis',
    shortLabel: 'Long-John Deck',
    summary: 'Raw-alloy front-loader with 20-slat forward cargo platform and indirect steering linkage.',
    openStandard: 'EC44 Straight · BSA 68 mm · 135 mm QR Rear',
    specs: {
      headtubeStandard: 'ec44_straight',
      bbShell: 'bsa_68',
      dropoutSpacingMm: 135,
      axleStandard: 'qr_10x135',
      wheelDiameterIn: 28,
      maxTireWidthIn: 1.5,
      seatpostOdMm: 27.2,
      voltageClassV: 0,
    },
    fabrication: ['brazed_4130', 'cnc_6061'],
    scad: {
      file: 'hardware/scad/ebike_scad/chassis/frames.scad',
      moduleName: 'eb_swingarm',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:frame_cargo', partIdRef: 'c11_frame' },
    costUsd: 1215,
    massG: 9800,
    license: 'OSHW-CERN-OHL-P',
    tags: ['frame', 'cargo', 'classic', 'pedal'],
  },
  {
    id: 'frame_tadpole_trike',
    sku: 'OS-FRM-TDP-TRK',
    category: 'frames',
    name: 'Dual-A-Arm Tadpole Reverse Trike Spine',
    shortLabel: 'Tadpole Spine',
    summary: 'Low-CG tubular reverse-trike cross-frame supporting twin front kingpin hubs.',
    openStandard: '12 mm Kingpin · BSA 68 mm · 148×12 Boost Rear',
    specs: {
      headtubeStandard: 'trike_kingpin_12mm',
      bbShell: 'bsa_68',
      dropoutSpacingMm: 148,
      axleStandard: 'thru_12x148',
      wheelDiameterIn: 24,
      maxTireWidthIn: 2.8,
      seatpostOdMm: 30.9,
      voltageClassV: 0,
      isTrikeComponent: true,
    },
    fabrication: ['brazed_4130', 'cnc_6061'],
    scad: {
      file: 'hardware/scad/ebike_scad/chassis/frames.scad',
      moduleName: 'eb_kickstand',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:frame_trike', partIdRef: 'm07_frame' },
    costUsd: 690,
    massG: 8600,
    license: 'OSHW-CERN-OHL-P',
    tags: ['frame', 'trike', 'tadpole'],
  },
  {
    id: 'frame_tandem_double',
    sku: 'OS-FRM-TNDM-700C',
    category: 'frames',
    name: 'Inline Two-Rider Double-Diamond Frame',
    shortLabel: 'Tandem Frame',
    summary: 'Brushed-alloy inline tandem with 44 mm bottom boom tube and twin 74° seat masts.',
    openStandard: 'IS42/52 Tapered · Eccentric 54 mm Boom · 135 mm QR',
    specs: {
      headtubeStandard: 'is42_52_tapered',
      bbShell: 'eccentric_tandem_54',
      dropoutSpacingMm: 135,
      axleStandard: 'qr_10x135',
      wheelDiameterIn: 28,
      maxTireWidthIn: 1.35,
      seatpostOdMm: 27.2,
      voltageClassV: 0,
    },
    fabrication: ['brazed_4130', 'tube_to_tube_cf'],
    scad: {
      file: 'hardware/scad/ebike_scad/chassis/frames.scad',
      moduleName: 'eb_frame_tube',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:frame_tandem', partIdRef: 't12_frame' },
    costUsd: 1630,
    massG: 7900,
    license: 'OSHW-CERN-OHL-P',
    tags: ['frame', 'tandem', 'classic'],
  },
  {
    id: 'frame_hubless_monocoque',
    sku: 'OS-FRM-HBL-400V',
    category: 'frames',
    name: 'Hubless Perimeter Chassis & Battery Core',
    shortLabel: 'Hubless Chassis',
    summary: 'Cast aluminum structural chassis carrying a 400V battery pack and 300 mm slewing yoke.',
    openStandard: '55 mm Moto Neck · Direct-Drive · 300 mm Slewing Bore',
    specs: {
      headtubeStandard: 'moto_triple_55',
      bbShell: 'direct_drive_spine',
      dropoutSpacingMm: 260,
      axleStandard: 'hubless_slewing_300',
      wheelDiameterIn: 17,
      maxTireWidthIn: 8.0,
      voltageClassV: 400,
      isHublessComponent: true,
    },
    fabrication: ['cnc_6061', 'hybrid_mold'],
    scad: {
      file: 'hardware/scad/ebike_scad/wheels/hubless_donut_motor.scad',
      moduleName: 'eb_hubless_stator',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:frame_hubless', partIdRef: 'm09_frame' },
    costUsd: 5300,
    massG: 18500,
    license: 'OSHW-CERN-OHL-P',
    tags: ['frame', 'hubless', 'emoto', '400v'],
  },

  // =========================================================================
  // 2. HANDLEBARS (All 15 wrapped from HANDLEBAR_CATALOG + 35mm DH bar)
  // =========================================================================
  ...HANDLEBAR_LIBRARY_ITEMS,
  {
    id: 'bar_oversize_35mm_dh',
    sku: 'OS-BAR-DH-35MM',
    category: 'handlebars',
    name: '35 mm Oversize DH Carbon Riser',
    shortLabel: '35mm DH Bar',
    summary: 'Stiff 800 mm gravity bar with 35.0 mm center bulge for downhill racing stems.',
    openStandard: 'Ø35.0 mm oversize clamp / 800 mm width',
    specs: {
      clampOdMm: 35.0,
      cockpitMountType: 'steerer_stem',
      barWidthMm: { min: 740, default: 800, max: 820 },
      voltageClassV: 0,
      mountPattern: ['clamp_35_0'],
    },
    fabrication: ['hybrid_mold', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/body/cockpit_lighting.scad',
      moduleName: 'eb_handlebars',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:bar_35' },
    costUsd: 145,
    massG: 245,
    license: 'COTS-STD',
    tags: ['handlebar', 'oversize', '35mm'],
  },

  // =========================================================================
  // 3. WHEELS
  // =========================================================================
  {
    id: 'wheel_20x4_structural_hub',
    sku: 'OS-WHL-20X4-SBH',
    category: 'wheels',
    name: '20×4.0" CF/Si Structural Battery Hub Wheel',
    shortLabel: '20" Struct Hub',
    summary: '6-spoke carbon rim housing laminated solid-state cells, 18-slot stator & 24-pole Halbach rotor.',
    openStandard: 'M14×175 mm Torque Axle · ISO 6-Bolt · 48V / 1500W',
    specs: {
      wheelDiameterIn: 20,
      maxTireWidthIn: 4.0,
      dropoutSpacingMm: 175,
      axleStandard: 'hub_m14x175_torque',
      rotorSizeMm: 180,
      rotorMount: 'iso_6bolt_44',
      voltageClassV: 48,
      powerWatts: 1500,
      energyWh: 680,
      isStandaloneHubInternal: true,
      wheelAxlePosition: 'rear',
    },
    fabrication: ['hybrid_mold', 'cnc_6061'],
    scad: {
      file: 'hardware/scad/ebike_scad/wheels/structural_battery_hub.scad',
      moduleName: 'eb_structural_hub_wheel',
      exampleFile: 'hardware/scad/ebike_scad/examples/customizer_wheel.scad',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'wheel:structural_hub', partIdRef: 'w00_spokes_busbars' },
    costUsd: 1785,
    massG: 9400,
    license: 'OSHW-CERN-OHL-P',
    tags: ['wheel', 'hub-motor', 'structural-battery', '48v'],
  },
  {
    id: 'wheel_20x4_front_battery_only',
    sku: 'OS-WHL-20X4-BAT',
    category: 'wheels',
    name: '20×4.0" Motorless All-Battery Front Wheel',
    shortLabel: '20" Battery Whl',
    summary: 'Thickened 3-layer rim-wall pack plus 28-cell hub core (zero stator/magnets) for 48V range.',
    openStandard: 'M14×135 mm Torque Axle · 220 mm 6-Bolt · 48V',
    specs: {
      wheelDiameterIn: 20,
      maxTireWidthIn: 4.0,
      dropoutSpacingMm: 135,
      axleStandard: 'hub_m14x135_torque',
      rotorSizeMm: 220,
      rotorMount: 'iso_6bolt_44',
      voltageClassV: 48,
      energyWh: 520,
      isStandaloneHubInternal: true,
      wheelAxlePosition: 'front',
    },
    fabrication: ['hybrid_mold', 'cnc_6061'],
    scad: {
      file: 'hardware/scad/ebike_scad/wheels/structural_battery_hub.scad',
      moduleName: 'eb_sbh_battery_21700_core',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'wheel:battery_only', partIdRef: 'm02_front_wheel' },
    costUsd: 785,
    massG: 6200,
    license: 'OSHW-CERN-OHL-P',
    tags: ['wheel', 'battery', 'front', '48v'],
  },
  {
    id: 'wheel_16x35_utility_cast',
    sku: 'OS-WHL-16X35-CRG',
    category: 'wheels',
    name: '16 × 3.5" Cast Split-5 Utility Cargo Wheel',
    shortLabel: '16" Utility Whl',
    summary: 'Low-CG reinforced cast alloy street wheel with 180 mm 6-bolt rotor flange for cargo loads.',
    openStandard: '15×110 mm Thru-Axle · ISO 6-Bolt 180 mm',
    specs: {
      wheelDiameterIn: 16,
      maxTireWidthIn: 3.5,
      dropoutSpacingMm: 110,
      axleStandard: 'thru_15x110',
      rotorSizeMm: 180,
      rotorMount: 'iso_6bolt_44',
      voltageClassV: 0,
      wheelAxlePosition: 'front',
    },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/wheels/tires_rims.scad',
      moduleName: 'eb_spokes_split5',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'wheel:aero_14', partIdRef: 'm05_front_wheel' },
    costUsd: 218,
    massG: 2680,
    license: 'OSHW-CERN-OHL-P',
    tags: ['wheel', '16in', 'utility_cargo', 'cast'],
  },
  {
    id: 'wheel_20x4_fat_passive',
    sku: 'OS-WHL-20X4-FAT',
    category: 'wheels',
    name: '20×4.0" Split-5 Cast Alloy Fat Wheel',
    shortLabel: '20×4" Alloy Whl',
    summary: 'Passive front fat-tire cast wheel with 180 mm 6-bolt rotor flange and sealed cartridge hubs.',
    openStandard: '15×110 mm Thru-Axle · ISO 6-Bolt 180 mm',
    specs: {
      wheelDiameterIn: 20,
      maxTireWidthIn: 4.0,
      dropoutSpacingMm: 110,
      axleStandard: 'thru_15x110',
      rotorSizeMm: 180,
      rotorMount: 'iso_6bolt_44',
      voltageClassV: 0,
      wheelAxlePosition: 'front',
    },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/wheels/tires_rims.scad',
      moduleName: 'eb_fat_wheel',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'wheel:fat_split5', partIdRef: 'm01_front_wheel' },
    costUsd: 220,
    massG: 2950,
    license: 'COTS-STD',
    tags: ['wheel', 'fat-tire', 'passive'],
  },
  {
    id: 'wheel_20_deepv_qr',
    sku: 'OS-WHL-20-QR',
    category: 'wheels',
    name: '20" Deep-V Aero Cargo Front Wheel',
    shortLabel: '20" Aero QR',
    summary: 'Slender 42 mm deep-section 20" alloy rim laced 3-cross onto a 100 mm QR disc hub.',
    openStandard: '9×100 mm QR · ISO 6-Bolt 150/160 mm',
    specs: {
      wheelDiameterIn: 20,
      maxTireWidthIn: 2.0,
      dropoutSpacingMm: 100,
      axleStandard: 'qr_9x100',
      rotorSizeMm: 160,
      rotorMount: 'iso_6bolt_44',
      voltageClassV: 0,
      wheelAxlePosition: 'front',
    },
    fabrication: ['cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/wheels/tires_rims.scad',
      moduleName: 'eb_spokes_wire_3cross',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'wheel:classic_20', partIdRef: 'c11_front_wheel' },
    costUsd: 255,
    massG: 1420,
    license: 'COTS-STD',
    tags: ['wheel', 'cargo', '20in', 'qr'],
  },
  {
    id: 'wheel_700c_deepv_rear',
    sku: 'OS-WHL-700C-RR',
    category: 'wheels',
    name: '700c × 28 mm Deep-V Road Rear Wheel',
    shortLabel: '700c Aero Rear',
    summary: 'High-flange sealed rear wheel with 44 mm aero rim and 16T single-speed cog mount.',
    openStandard: '10×135 mm QR · ISO 6-Bolt 160 mm',
    specs: {
      wheelDiameterIn: 28,
      maxTireWidthIn: 1.25,
      dropoutSpacingMm: 135,
      axleStandard: 'qr_10x135',
      rotorSizeMm: 160,
      rotorMount: 'iso_6bolt_44',
      voltageClassV: 0,
      wheelAxlePosition: 'rear',
    },
    fabrication: ['cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/wheels/tires_rims.scad',
      moduleName: 'eb_rim_double_wall',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'wheel:classic_700c', partIdRef: 't12_rear_wheel' },
    costUsd: 310,
    massG: 1680,
    license: 'COTS-STD',
    tags: ['wheel', '700c', 'road', 'classic'],
  },
  {
    id: 'wheel_700c_carbon_disc_rear',
    sku: 'OS-WHL-700C-DISC',
    category: 'wheels',
    name: '700c Solid Lenticular UD Carbon Rear Disc Wheel',
    shortLabel: '700c Carbon Disc',
    summary: 'Full-face carbon rear disc with recessed 11-speed 11–28T cassette well (130 mm road QR).',
    openStandard: '10×130 mm Road QR · 11sp Recessed Cassette',
    specs: {
      wheelDiameterIn: 28,
      maxTireWidthIn: 1.1,
      dropoutSpacingMm: 130,
      axleStandard: 'qr_10x130',
      rotorMount: 'none',
      voltageClassV: 0,
      isAeroBeamComponent: true,
      wheelAxlePosition: 'rear',
    },
    fabrication: ['hybrid_mold', 'cnc_6061'],
    scad: {
      file: 'hardware/scad/ebike_scad/wheels/tires_rims.scad',
      moduleName: 'eb_spokes_aero_disc',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'wheel:classic_700c', partIdRef: 'r13_rear_wheel' },
    costUsd: 1105,
    massG: 1180,
    license: 'OSHW-CERN-OHL-P',
    tags: ['wheel', '700c', 'carbon_disc', 'aero_beam', 'classic'],
  },
  {
    id: 'wheel_24_trail_boost',
    sku: 'OS-WHL-24-BST',
    category: 'wheels',
    name: '24" Trail Knobby Boost Rear Wheel',
    shortLabel: '24" Boost Whl',
    summary: '32-spoke 24" off-road wheelset built for 12×148 mm Boost thru-axle reverse trikes.',
    openStandard: '12×148 mm Boost · ISO 6-Bolt 180 mm',
    specs: {
      wheelDiameterIn: 24,
      maxTireWidthIn: 2.6,
      dropoutSpacingMm: 148,
      axleStandard: 'thru_12x148',
      rotorSizeMm: 180,
      rotorMount: 'iso_6bolt_44',
      voltageClassV: 0,
      wheelAxlePosition: 'rear',
    },
    fabrication: ['cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/wheels/tires_rims.scad',
      moduleName: 'eb_fat_wheel',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'wheel:trail_24', partIdRef: 'm07_front_wheel_left' },
    costUsd: 240,
    massG: 2150,
    license: 'COTS-STD',
    tags: ['wheel', '24in', 'boost', 'trail'],
  },
  {
    id: 'wheel_hubless_17_donut',
    sku: 'OS-WHL-17-HBL',
    category: 'wheels',
    name: '17" Hubless Direct-Drive Donut Motor Wheel',
    shortLabel: 'Hubless Donut',
    summary: '36-pole stator, 48-magnet rotor, crossed-roller slewing bearing & 200/50R17 radial tire.',
    openStandard: '300 mm Slewing Bore · Perimeter Wave Disc · 400V',
    specs: {
      wheelDiameterIn: 17,
      maxTireWidthIn: 7.87,
      dropoutSpacingMm: 260,
      axleStandard: 'hubless_slewing_300',
      rotorSizeMm: 320,
      rotorMount: 'perimeter_bobbins_12',
      voltageClassV: 400,
      powerWatts: 3000,
      isHublessComponent: true,
      wheelAxlePosition: 'rear',
    },
    fabrication: ['cnc_6061', 'hybrid_mold'],
    scad: {
      file: 'hardware/scad/ebike_scad/wheels/hubless_donut_motor.scad',
      moduleName: 'eb_hubless_donut_motor',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'wheel:hubless_donut', partIdRef: 'm09_rear_wheel' },
    costUsd: 6250,
    massG: 24800,
    license: 'OSHW-CERN-OHL-P',
    tags: ['wheel', 'hubless', '400v', 'donut'],
  },
  {
    id: 'wheel_hub_m14x135_compact',
    sku: 'OS-WHL-20-M14C',
    category: 'wheels',
    name: '20" Compact M14×135 Geared Hub Wheel',
    shortLabel: '135mm Hub Whl',
    summary: 'Narrow-spacing rear direct hub motor adaptable to wider 148/175 mm dropouts with spacers.',
    openStandard: 'M14×135 mm Torque Axle · ISO 6-Bolt · 48V / 750W',
    specs: {
      wheelDiameterIn: 20,
      maxTireWidthIn: 4.0,
      dropoutSpacingMm: 135,
      axleStandard: 'hub_m14x135_torque',
      rotorSizeMm: 180,
      rotorMount: 'iso_6bolt_44',
      voltageClassV: 48,
      powerWatts: 750,
      wheelAxlePosition: 'rear',
    },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/wheels/structural_battery_hub.scad',
      moduleName: 'eb_sbh_stator_coils',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'wheel:fat_split5' },
    costUsd: 420,
    massG: 5400,
    license: 'COTS-STD',
    tags: ['wheel', 'hub-motor', '48v', '135mm'],
  },

  // =========================================================================
  // 4. FORKS
  // =========================================================================
  {
    id: 'fork_usd_model_t',
    sku: 'OS-FRK-USD-MDLT',
    category: 'forks',
    name: 'Inverted USD Fork & Roost Guards (Model T Harvest)',
    shortLabel: 'Model T USD Fork',
    summary: 'Harvested USD inverted fork with chamfered roost guards, hose guide clip & twin-strut radial caliper.',
    openStandard: '1-1/8" (28.6 mm) Steerer · 15×110 Thru · 180 mm',
    specs: {
      headtubeStandard: 'moto_triple_55',
      steererOdMm: 28.6,
      dropoutSpacingMm: 110,
      axleStandard: 'thru_15x110',
      wheelDiameterIn: 20,
      maxTireWidthIn: 4.2,
      rotorSizeMm: 180,
      mountPattern: ['radial_100'],
      voltageClassV: 0,
    },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/fork_mold.scad',
      moduleName: 'eb_fork_clamshell_mold',
      defaultParams: { style: 'usd_armor' },
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:fork_usd', partIdRef: 'm01_fork' },
    costUsd: 423,
    massG: 3920,
    license: 'OSHW-CERN-OHL-P',
    harvestedRefs: ['hardware/scad/bikes/04_pit_bike/'],
    tags: ['fork', 'usd', 'model_t', 'harvested'],
  },
  {
    id: 'fork_dual_crown_20',
    sku: 'OS-FRK-DC-20',
    category: 'forks',
    name: 'Dual-Crown Telescopic 20" Fat Fork',
    shortLabel: 'Dual-Crown 20"',
    summary: 'Stiff forged triple-clamp hydraulic fork with 15×110 mm axle and 180 mm post-mount tabs.',
    openStandard: '1-1/8" (28.6 mm) Steerer · 15×110 Thru · PM 180',
    specs: {
      headtubeStandard: 'ec44_straight',
      steererOdMm: 28.6,
      dropoutSpacingMm: 110,
      axleStandard: 'thru_15x110',
      wheelDiameterIn: 20,
      maxTireWidthIn: 4.2,
      rotorSizeMm: 180,
      mountPattern: ['post_mount_180'],
      voltageClassV: 0,
    },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/chassis/suspension.scad',
      moduleName: 'eb_fork_dual_crown',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:fork_dual', partIdRef: 'm05_fork' },
    costUsd: 305,
    massG: 3650,
    license: 'COTS-STD',
    tags: ['fork', 'dual-crown', 'fat'],
  },
  {
    id: 'fork_usd_moto_55',
    sku: 'OS-FRK-USD-55',
    category: 'forks',
    name: 'Inverted USD Moto Fork (55 mm Triple)',
    shortLabel: 'USD Moto Fork',
    summary: 'Rigid oversized upper stanchions for hubless supermoto radial dual-320 mm braking.',
    openStandard: '55 mm Moto Triple · 15×110 Thru · Radial 100 mm',
    specs: {
      headtubeStandard: 'moto_triple_55',
      steererOdMm: 55,
      dropoutSpacingMm: 110,
      axleStandard: 'thru_15x110',
      wheelDiameterIn: 17,
      maxTireWidthIn: 5.0,
      rotorSizeMm: 320,
      mountPattern: ['radial_100'],
      voltageClassV: 0,
    },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/fork_mold.scad',
      moduleName: 'eb_triple_clamp_mold',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:fork_usd', partIdRef: 'm09_fork' },
    costUsd: 1480,
    massG: 6200,
    license: 'COTS-STD',
    tags: ['fork', 'usd', 'moto'],
  },
  {
    id: 'fork_bayonet_aero_700c',
    sku: 'OS-FRK-BAY-700',
    category: 'forks',
    name: 'Bayonet NACA Bladed Carbon Aero Fork',
    shortLabel: 'Bayonet Aero',
    summary: 'Twin 68×24 mm airfoil blades with hidden behind-crown direct-mount aero caliper.',
    openStandard: 'ZS44/56 Bayonet · 9×100 QR · Hidden Direct-Mount',
    specs: {
      headtubeStandard: 'zs44_56_tapered',
      steererOdMm: 28.6,
      dropoutSpacingMm: 100,
      axleStandard: 'qr_9x100',
      wheelDiameterIn: 28,
      maxTireWidthIn: 1.1,
      mountPattern: ['direct_mount_aero'],
      voltageClassV: 0,
      isAeroBeamComponent: true,
    },
    fabrication: ['hybrid_mold', 'tube_to_tube_cf'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/fork_mold.scad',
      moduleName: 'eb_fork_clamshell_mold',
      defaultParams: { style: 'bayonet_aero' },
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:fork_aero', partIdRef: 'r13_fork' },
    costUsd: 515,
    massG: 465,
    license: 'OSHW-CERN-OHL-P',
    tags: ['fork', 'aero_beam', 'carbon', 'bayonet', '700c'],
  },
  {
    id: 'fork_chopper_raked',
    sku: 'OS-FRK-CHP-RK',
    category: 'forks',
    name: 'Extended-Rake Cruiser Chopper Fork',
    shortLabel: 'Chopper Fork',
    summary: 'Stretched 30° hydraulic telescopic fork matching low-slung teardrop cruisers.',
    openStandard: '1-1/8" (28.6 mm) Steerer · M14×135 · PM 220',
    specs: {
      headtubeStandard: 'zs44_56_tapered',
      steererOdMm: 28.6,
      dropoutSpacingMm: 135,
      axleStandard: 'hub_m14x135_torque',
      wheelDiameterIn: 20,
      maxTireWidthIn: 4.25,
      rotorSizeMm: 220,
      mountPattern: ['post_mount_180'],
      voltageClassV: 0,
    },
    fabrication: ['brazed_4130', 'cnc_6061'],
    scad: {
      file: 'hardware/scad/ebike_scad/chassis/suspension.scad',
      moduleName: 'eb_fork_dual_crown',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:fork_chopper', partIdRef: 'm02_fork' },
    costUsd: 255,
    massG: 4100,
    license: 'OSHW-CERN-OHL-P',
    tags: ['fork', 'model_h', 'raked'],
  },
  {
    id: 'fork_cargo_20_blade',
    sku: 'OS-FRK-CRG-20',
    category: 'forks',
    name: 'Curved-Blade 20" Chromoly Cargo Fork',
    shortLabel: '20" Cargo Fork',
    summary: 'Swept high-load 20" steel fork with 9×100 mm QR dropouts and dynamo headlamp boss.',
    openStandard: '1-1/8" (28.6 mm) Steerer · 9×100 QR · PM 160',
    specs: {
      headtubeStandard: 'ec44_straight',
      steererOdMm: 28.6,
      dropoutSpacingMm: 100,
      axleStandard: 'qr_9x100',
      wheelDiameterIn: 20,
      maxTireWidthIn: 2.1,
      rotorSizeMm: 160,
      mountPattern: ['post_mount_160', 'fork_crown_m6'],
      voltageClassV: 0,
    },
    fabrication: ['brazed_4130'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/fork_mold.scad',
      moduleName: 'eb_aero_fork_positive',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:fork_cargo', partIdRef: 'c11_fork' },
    costUsd: 195,
    massG: 1680,
    license: 'OSHW-CERN-OHL-P',
    tags: ['fork', 'cargo', 'steel', '20in'],
  },
  {
    id: 'fork_carbon_aero_700c',
    sku: 'OS-FRK-AER-700',
    category: 'forks',
    name: 'Unidirectional Carbon 700c Tandem Aero Fork',
    shortLabel: '700c Carbon Fork',
    summary: 'Tapered bladed road/tandem carbon fork tuned for twin-rider braking stiffness.',
    openStandard: 'IS42/52 Tapered · 1-1/8" Steerer · 9×100 QR',
    specs: {
      headtubeStandard: 'is42_52_tapered',
      steererOdMm: 28.6,
      dropoutSpacingMm: 100,
      axleStandard: 'qr_9x100',
      wheelDiameterIn: 28,
      maxTireWidthIn: 1.35,
      rotorSizeMm: 160,
      mountPattern: ['post_mount_160', 'fork_crown_m6'],
      voltageClassV: 0,
    },
    fabrication: ['hybrid_mold', 'tube_to_tube_cf'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/fork_mold.scad',
      moduleName: 'eb_fork_clamshell_mold',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:fork_aero', partIdRef: 't12_fork' },
    costUsd: 340,
    massG: 540,
    license: 'OSHW-CERN-OHL-P',
    tags: ['fork', 'carbon', '700c', 'tandem'],
  },
  {
    id: 'fork_trike_dual_a_arm',
    sku: 'OS-FRK-TRK-ARM',
    category: 'forks',
    name: 'Ackermann Dual-A-Arm Trike Front Suspension',
    shortLabel: 'Trike A-Arm Kit',
    summary: 'Independent upper/lower wishbones, CNC uprights, Heim joints & horizontal pushrod shocks.',
    openStandard: '12 mm Kingpin Stub · Twin Coil-Over',
    specs: {
      headtubeStandard: 'trike_kingpin_12mm',
      dropoutSpacingMm: 100,
      axleStandard: 'stub_12mm_trike',
      wheelDiameterIn: 20,
      maxTireWidthIn: 2.8,
      rotorSizeMm: 180,
      mountPattern: ['post_mount_180'],
      voltageClassV: 0,
      isTrikeComponent: true,
    },
    fabrication: ['cnc_6061', 'brazed_4130'],
    scad: {
      file: 'hardware/scad/ebike_scad/chassis/suspension.scad',
      moduleName: 'eb_trike_front_suspension',
      exampleFile: 'hardware/scad/ebike_scad/examples/customizer_trike_front.scad',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:fork_trike', partIdRef: 'm06_front_suspension' },
    costUsd: 580,
    massG: 6900,
    license: 'OSHW-CERN-OHL-P',
    tags: ['fork', 'trike', 'a-arm', 'ackermann'],
  },

  // =========================================================================
  // 5. SEATS
  // =========================================================================
  {
    id: 'seat_cafe_bench',
    sku: 'OS-SET-BENCH-01',
    category: 'seats',
    name: 'Ribbed Dual-Density Scrambler Bench Saddle',
    shortLabel: 'Ribbed Bench',
    summary: 'Extended stitched vinyl bench saddle supporting upright solo or 2-up scrambler riding.',
    openStandard: 'Direct Frame Rail Mount · 540 × 200 mm',
    specs: { seatpostOdMm: 31.6, voltageClassV: 0, mountPattern: ['rack_m5_grid'] },
    fabrication: ['fdm_220mm', 'cots_standard'],
    scad: { file: 'hardware/scad/ebike_scad/body/seats.scad', moduleName: 'eb_seat_bench' },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:seat_bench', partIdRef: 'm01_seat' },
    costUsd: 105,
    massG: 1480,
    license: 'COTS-STD',
    tags: ['seat', 'bench', 'model_t'],
  },
  {
    id: 'seat_aero_split_nose',
    sku: 'OS-SET-TT-SPLIT',
    category: 'seats',
    name: 'Split-Nose Aero TT Saddle (Ti Rails)',
    shortLabel: 'Split-Nose TT',
    summary: 'Kammback-paired aero racing saddle reducing soft-tissue load in flat-back TT tuck.',
    openStandard: '7 mm Titanium Twin Rail · 31.6 mm Wedge Ready',
    specs: { seatpostOdMm: 31.6, voltageClassV: 0, mountPattern: ['seat_rail_7mm'] },
    fabrication: ['hybrid_mold', 'cots_standard'],
    scad: { file: 'hardware/scad/ebike_scad/body/seats.scad', moduleName: 'eb_seat_mtb_perineal' },
    preview: { mode: 'pedestal_builder', builderKey: 'seat:classic_road', partIdRef: 'r13_seat' },
    costUsd: 165,
    massG: 215,
    license: 'COTS-STD',
    tags: ['seat', 'aero_beam', 'tt', 'road'],
  },
  {
    id: 'seat_classic_road',
    sku: 'OS-SET-ROAD-01',
    category: 'seats',
    name: 'Performance Road Saddle (7 mm Rails)',
    shortLabel: 'Road Saddle',
    summary: 'Slim contoured shell on chromoly 7 mm twin rails for cargo, road, and tandem masts.',
    openStandard: '7 mm Twin Rail · 27.2 mm Clamp Ready',
    specs: { seatpostOdMm: 27.2, voltageClassV: 0, mountPattern: ['seat_rail_7mm'] },
    fabrication: ['cots_standard', 'hybrid_mold'],
    scad: { file: 'hardware/scad/ebike_scad/body/seats.scad', moduleName: 'eb_seat_mtb_perineal' },
    preview: { mode: 'pedestal_builder', builderKey: 'seat:classic_road', partIdRef: 'c11_seat' },
    costUsd: 88,
    massG: 265,
    license: 'COTS-STD',
    tags: ['seat', 'road', 'classic'],
  },
  {
    id: 'seat_tractor_dished',
    sku: 'OS-SET-TRAC-01',
    category: 'seats',
    name: 'Brushed-Alloy Dished Tractor Saddle',
    shortLabel: 'Tractor Pan',
    summary: 'Low-slung sculpted metal cruiser pan with rear lip support and billet rail clamp.',
    openStandard: '31.6 mm Mast Clamp · 303 × 272 mm',
    specs: { seatpostOdMm: 31.6, voltageClassV: 0, mountPattern: ['seat_rail_7mm'] },
    fabrication: ['cnc_6061', 'hybrid_mold'],
    scad: { file: 'hardware/scad/ebike_scad/body/seats.scad', moduleName: 'eb_seat_tractor_dished' },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:seat_tractor', partIdRef: 'm06_seat' },
    costUsd: 147,
    massG: 1120,
    license: 'OSHW-CERN-OHL-P',
    tags: ['seat', 'model_o', 'alloy'],
  },
  {
    id: 'seat_sissybar_molle',
    sku: 'OS-SET-PALS-2P',
    category: 'seats',
    name: 'Fold-Down Sissy Bar & PALS/MOLLE Backrest',
    shortLabel: 'MOLLE Backrest',
    summary: 'Handlebar-height quick-release backrest folding 96° flat into a 32-loop cargo rack.',
    openStandard: 'PALS / MOLLE 25 mm Grid · CNC Hinge',
    specs: { seatpostOdMm: 31.6, voltageClassV: 0, mountPattern: ['pals_molle'] },
    fabrication: ['cnc_6061', 'brazed_4130'],
    scad: { file: 'hardware/scad/ebike_scad/body/fenders_racks.scad', moduleName: 'eb_folding_backrest' },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:seat_backrest', partIdRef: 'm02_sissybar' },
    costUsd: 217,
    massG: 2680,
    license: 'OSHW-CERN-OHL-P',
    tags: ['seat', 'sissybar', 'molle', 'cargo'],
  },
  {
    id: 'seat_tandem_pair',
    sku: 'OS-SET-TNDM-2P',
    category: 'seats',
    name: 'Matched Captain & Stoker Road Saddle Pair',
    shortLabel: 'Tandem Pair',
    summary: 'Dual 7 mm chromoly-rail performance saddles with seatpost-clamped stoker stem kit.',
    openStandard: '27.2 mm Twin Mast · 7 mm Rails',
    specs: { seatpostOdMm: 27.2, voltageClassV: 0, mountPattern: ['seat_rail_7mm'] },
    fabrication: ['cots_standard'],
    scad: { file: 'hardware/scad/ebike_scad/body/seats.scad', moduleName: 'eb_seat_tandem_2p' },
    preview: { mode: 'pedestal_builder', builderKey: 'seat:classic_road', partIdRef: 't12_seats' },
    costUsd: 294,
    massG: 940,
    license: 'COTS-STD',
    tags: ['seat', 'tandem', '2p'],
  },
  {
    id: 'seat_mx_tapered',
    sku: 'OS-SET-MX-01',
    category: 'seats',
    name: 'High-Rebound Ribbed MX Trail Saddle',
    shortLabel: 'MX Saddle',
    summary: 'Narrow non-slip trail saddle allowing rapid fore-aft weight shifts (Model T MX trim).',
    openStandard: 'Slotted Truss Subframe · 515 × 188 mm',
    specs: { seatpostOdMm: null, voltageClassV: 0, mountPattern: ['rack_m5_grid'] },
    fabrication: ['fdm_220mm', 'cots_standard'],
    scad: { file: 'hardware/scad/ebike_scad/body/seats.scad', moduleName: 'eb_seat_mx_tapered' },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:seat_mx', partIdRef: 'm01_seat' },
    costUsd: 88,
    massG: 960,
    license: 'COTS-STD',
    harvestedRefs: ['hardware/scad/bikes/04_pit_bike/'],
    tags: ['seat', 'mx', 'model_t', 'harvested'],
  },

  // =========================================================================
  // 6. GEARS & DRIVETRAINS
  // =========================================================================
  {
    id: 'dt_iso606_7sp',
    sku: 'OS-DRV-606-7SP',
    category: 'drivetrains',
    name: 'ISO 606 7-Speed Crank, Chain & Freewheel Kit',
    shortLabel: '7-Spd ISO 606',
    summary: '48T alloy chainring, bash guard, anti-rust 12.70 mm roller chain & 7-speed rear derailleur.',
    openStandard: 'ISO 606 (12.70 mm Pitch) · BSA 68 mm BB',
    specs: { bbShell: 'bsa_68', voltageClassV: 0 },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/drivetrain/cranks_derailleur.scad',
      moduleName: 'eb_bike_drivetrain_iso606',
      exampleFile: 'hardware/scad/ebike_scad/examples/customizer_drivetrain.scad',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'drivetrain:iso606', partIdRef: 'm01_drivetrain' },
    costUsd: 146,
    massG: 2180,
    license: 'OSHW-CERN-OHL-P',
    tags: ['drivetrain', 'chain', '7-speed', 'bsa'],
  },
  {
    id: 'dt_aero_2x11_hollow',
    sku: 'OS-DRV-AERO-2X11',
    category: 'drivetrains',
    name: 'Hollow 2×11 Aero Crankset (52/36T, 165 mm)',
    shortLabel: '2×11 Aero Drive',
    summary: 'Sculpted hollow crank arms, 4-arm spider guard, clipless pedals & carbon-cage 11sp RD.',
    openStandard: 'ISO 606 (12.70 mm) · BSA 68 mm · 11–28T',
    specs: { bbShell: 'bsa_68', voltageClassV: 0, isAeroBeamComponent: true },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/drivetrain/iso606_sprockets.scad',
      moduleName: 'eb_cassette',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'drivetrain:iso606', partIdRef: 'r13_drivetrain' },
    costUsd: 555,
    massG: 1620,
    license: 'OSHW-CERN-OHL-P',
    tags: ['drivetrain', 'aero_beam', '2x11', 'road'],
  },
  {
    id: 'dt_iso606_10sp_touring',
    sku: 'OS-DRV-606-10S',
    category: 'drivetrains',
    name: 'ISO 606 10-Speed Wide-Range Touring Kit',
    shortLabel: '10-Spd Touring',
    summary: 'Wide-ratio 10-speed cassette, enclosed PTFE chain tubes & long-cage derailleur.',
    openStandard: 'ISO 606 (12.70 mm) · BSA 68/73 mm',
    specs: { bbShell: 'bsa_68', voltageClassV: 0 },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/drivetrain/iso606_sprockets.scad',
      moduleName: 'eb_cassette',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'drivetrain:iso606', partIdRef: 'm08_drivetrain' },
    costUsd: 273,
    massG: 2340,
    license: 'COTS-STD',
    sharedAcross: ['rtrike_08', 'model_y_14'],
    supports1PAnd2P: true,
    tags: ['drivetrain', '10-speed', 'touring', 'recumbent'],
  },
  {
    id: 'dt_single_speed_gold',
    sku: 'OS-DRV-SS-GOLD',
    category: 'drivetrains',
    name: 'Single-Speed 46T/16T Gold Track Drivetrain',
    shortLabel: '1× Gold Track',
    summary: 'CNC cutout 46T alloy chainring, TiN gold ISO 606 chain & sealed BSA 68 mm spindle.',
    openStandard: 'ISO 606 (12.70 mm) · BSA 68 mm BB',
    specs: { bbShell: 'bsa_68', voltageClassV: 0, isSingleSpeedOrTandemCapable: true },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/drivetrain/iso606_chain.scad',
      moduleName: 'eb_chain_loop_2s',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'drivetrain:iso606', partIdRef: 'c11_drivetrain' },
    costUsd: 243,
    massG: 1420,
    license: 'OSHW-CERN-OHL-P',
    tags: ['drivetrain', 'single-speed', 'classic', 'gold'],
  },
  {
    id: 'dt_mid_drive_750w',
    sku: 'OS-DRV-MID-750',
    category: 'drivetrains',
    name: '48V 750W Mid-Drive Torque-Sensing Motor Kit',
    shortLabel: '48V Mid-Drive',
    summary: 'Drop-in bottom-bracket geared mid-drive unit with integrated torque sensor & 42T ring.',
    openStandard: 'BSA 68/73 mm Shell · 48V Nominal · 750W',
    specs: { bbShell: 'bsa_68', voltageClassV: 48, powerWatts: 750 },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/drivetrain/cranks_derailleur.scad',
      moduleName: 'eb_bb_shell',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:mid_drive' },
    costUsd: 645,
    massG: 3900,
    license: 'COTS-STD',
    tags: ['drivetrain', 'mid-drive', '48v', 'electric'],
  },
  {
    id: 'dt_chain_diff_jackshaft',
    sku: 'OS-DRV-DIFF-JS',
    category: 'drivetrains',
    name: 'CNC Chain Differential & Dual-Pulley Jackshaft',
    shortLabel: 'Chain Diff Unit',
    summary: 'Coaxial twin-sprocket jackshaft bridging stretched-wheelbase trike chainlines cleanly.',
    openStandard: 'ISO 606 Dual-Stage · BSA 68 mm Boom',
    specs: { bbShell: 'bsa_68', voltageClassV: 0, isTrikeComponent: true },
    fabrication: ['cnc_6061'],
    scad: {
      file: 'hardware/scad/ebike_scad/drivetrain/iso606_chain.scad',
      moduleName: 'eb_chain_loop_multipulley',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'drivetrain:iso606', partIdRef: 'm06_drivetrain' },
    costUsd: 219,
    massG: 1620,
    license: 'OSHW-CERN-OHL-P',
    tags: ['drivetrain', 'jackshaft', 'model_o', 'trike'],
  },
  {
    id: 'dt_tandem_timing_dual',
    sku: 'OS-DRV-TNDM-2C',
    category: 'drivetrains',
    name: 'In-Phase Tandem Timing & Rear Drive Kit',
    shortLabel: 'Tandem Dual-Chn',
    summary: 'Twin 36T timing rings, 48T cutout drive ring & dual gold ISO 606 chains.',
    openStandard: 'Eccentric 54 mm Tandem Boom · ISO 606',
    specs: { bbShell: 'eccentric_tandem_54', voltageClassV: 0, isSingleSpeedOrTandemCapable: true },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/drivetrain/iso606_sprockets.scad',
      moduleName: 'eb_sprocket',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'drivetrain:iso606', partIdRef: 't12_drivetrain' },
    costUsd: 422,
    massG: 2680,
    license: 'OSHW-CERN-OHL-P',
    tags: ['drivetrain', 'tandem', 'timing'],
  },
  {
    id: 'dt_velo_pedal_pod',
    sku: 'OS-DRV-VELO-POD',
    category: 'drivetrains',
    name: 'Optional Velomobile Nose Pedal-Generator Pod',
    shortLabel: 'Velo Pedal Pod',
    summary: 'Bolt-in front-keel chainless cadence generator feeding regen current into the 400V pack.',
    openStandard: 'Direct-Drive Spine · CAN / 400V Bus Adapter',
    specs: { bbShell: 'direct_drive_spine', voltageClassV: 0, isPedalPod: true, isHublessComponent: true },
    fabrication: ['cnc_6061', 'fdm_220mm'],
    scad: {
      file: 'hardware/scad/ebike_scad/drivetrain/cranks_derailleur.scad',
      moduleName: 'eb_crankset',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:pedal_pod' },
    costUsd: 480,
    massG: 2450,
    license: 'OSHW-CERN-OHL-P',
    tags: ['drivetrain', 'velomobile', 'pedal-pod', 'generator'],
  },

  // =========================================================================
  // 8. FIXTURES & MOLDS (Incl. wheel_00, hubless_wheel, A-arm & Recumbent/Model Y!)
  // =========================================================================
  {
    id: 'fixture_8020_alignment_jig',
    sku: 'OS-FIX-8020-JIG',
    category: 'fixtures',
    name: '80/20 Extruded Frame-Building Alignment Jig',
    shortLabel: '80/20 Jig',
    summary: 'Datum-locked fixture clamping axles, BB puck, headtube miter cone & laser trail line.',
    openStandard: '4040/8020 T-Slot Extrusion · All Wheelbases',
    specs: { voltageClassV: 0, mountPattern: ['bench_8020'] },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/mold_core.scad',
      moduleName: 'eb_mold_tile_220',
      printBedMm: [220, 220],
    },
    preview: { mode: 'mount_existing_rig', rigId: 'fixture' },
    costUsd: 495,
    massG: 14200,
    license: 'OSHW-CERN-OHL-P',
    tags: ['fixture', 'jig', 'alignment', 'universal'],
  },
  {
    id: 'fixture_frame_clamshell_mold',
    sku: 'OS-FIX-MLD-FRM',
    category: 'fixtures',
    name: '220 mm Dovetail Monocoque Frame Clamshell Mold',
    shortLabel: 'Frame Mold',
    summary: '58 mm 5-zone flange clamshell mold with 15° interlocking dovetail FDM tiles & bladder stems.',
    openStandard: '220×220 mm Dovetail Tiles · M8 Flange · 3.5° Draft',
    specs: { voltageClassV: 0, moldMode: 'frame', mountPattern: ['bench_8020'] },
    fabrication: ['fdm_220mm', 'hybrid_mold'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/frame_mold.scad',
      moduleName: 'eb_frame_clamshell_mold',
      exampleFile: 'hardware/scad/ebike_scad/examples/customizer_frame_fork_mold.scad',
      printBedMm: [220, 220],
      tileCount: 12,
    },
    preview: { mode: 'mount_existing_rig', rigId: 'mold' },
    costUsd: 340,
    massG: 11800,
    license: 'OSHW-CERN-OHL-P',
    tags: ['fixture', 'mold', 'frame', 'fdm', 'dovetail'],
  },
  {
    id: 'fixture_fork_clamshell_mold',
    sku: 'OS-FIX-MLD-FRK',
    category: 'fixtures',
    name: 'Aero / Bayonet / USD Fork Clamshell Mold',
    shortLabel: 'Fork Mold',
    summary: 'Parameterized composite fork mold (aero, bayonet, raked cruiser, USD armor, utility, tandem).',
    openStandard: '220×220 mm FDM Tiles · 15×110 Thru Mandrel',
    specs: { voltageClassV: 0, moldMode: 'fork', mountPattern: ['bench_8020'] },
    fabrication: ['fdm_220mm', 'hybrid_mold'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/fork_mold.scad',
      moduleName: 'eb_fork_clamshell_mold',
      exampleFile: 'hardware/scad/ebike_scad/examples/customizer_frame_fork_mold.scad',
      printBedMm: [220, 220],
      tileCount: 6,
    },
    preview: { mode: 'mount_existing_rig', rigId: 'mold' },
    costUsd: 185,
    massG: 5400,
    license: 'OSHW-CERN-OHL-P',
    tags: ['fixture', 'mold', 'fork', 'fdm'],
  },
  {
    id: 'fixture_trike_aarm_mold',
    sku: 'OS-FIX-MLD-ARM',
    category: 'fixtures',
    name: 'Trike Dual-Wishbone A-Arm Compression Die',
    shortLabel: 'A-Arm Mold',
    summary: 'Vertical matched-die composite wishbone compression mold (212×219×46 mm fits 220 mm bed).',
    openStandard: '220×220 mm Single-Tile Die · 4.0° Draft',
    specs: { voltageClassV: 0, isTrikeComponent: true, moldMode: 'both', mountPattern: ['bench_8020'] },
    fabrication: ['fdm_220mm', 'cnc_6061'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/fork_mold.scad',
      moduleName: 'eb_trike_aarm_mold',
      printBedMm: [220, 220],
      tileCount: 2,
    },
    preview: { mode: 'mount_existing_rig', rigId: 'mold' },
    costUsd: 165,
    massG: 3200,
    license: 'OSHW-CERN-OHL-P',
    tags: ['fixture', 'mold', 'trike', 'a-arm', '220mm'],
  },
  {
    id: 'fixture_wheel00_rim_mold',
    sku: 'OS-FIX-MLD-W00R',
    category: 'fixtures',
    name: '01 Wheel 6-Sector Collapsible Rim & Cavity Mold',
    shortLabel: '01 Rim Mold',
    summary: '6-sector bead-hook ring + twin cheek dies + annular solid-state battery bladder & valve bore.',
    openStandard: 'Ø500 mm CF Rim Bed · 6 Spoke-Root Stems',
    specs: { voltageClassV: 0, isStandaloneHubInternal: true, moldMode: 'wheel_00', mountPattern: ['bench_8020'] },
    fabrication: ['cnc_6061', 'hybrid_mold'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/wheel_mold.scad',
      moduleName: 'eb_wheel00_rim_mold',
      printBedMm: [220, 220],
      tileCount: 12,
    },
    preview: { mode: 'mount_existing_rig', rigId: 'mold' },
    costUsd: 640,
    massG: 14800,
    license: 'OSHW-CERN-OHL-P',
    tags: ['fixture', 'mold', 'wheel_00', 'rim'],
  },
  {
    id: 'fixture_wheel00_spider_mold',
    sku: 'OS-FIX-MLD-W00S',
    category: 'fixtures',
    name: '01 Wheel 6-Spoke CFRP Busbar Spider Die',
    shortLabel: '01 Spider Die',
    summary: 'Matched compression die embedding copper rim-to-hub power busbars inside twin-rib aero spokes.',
    openStandard: '6-Spoke Unified 60° Pitch · Copper Channel',
    specs: { voltageClassV: 0, isStandaloneHubInternal: true, moldMode: 'wheel_00', mountPattern: ['bench_8020'] },
    fabrication: ['cnc_6061', 'hybrid_mold'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/wheel_mold.scad',
      moduleName: 'eb_wheel00_spider_mold',
    },
    preview: { mode: 'mount_existing_rig', rigId: 'mold' },
    costUsd: 420,
    massG: 8600,
    license: 'OSHW-CERN-OHL-P',
    tags: ['fixture', 'mold', 'wheel_00', 'spider', 'busbar'],
  },
  {
    id: 'fixture_hubless_wheel_molds',
    sku: 'OS-FIX-MLD-HBLW',
    category: 'fixtures',
    name: 'Hubless Donut Wheel Tooling Set (Stator / Rim / 1 mm Airgap)',
    shortLabel: 'Hubless Wheel Dies',
    summary: 'A356 48-fin stator die, 3-sector 200 mm outer rim mold & Ø436/Ø438 mm exact 1.00 mm potting fixture.',
    openStandard: '300 mm Bore · 1.00 mm Airgap Gauge',
    specs: { voltageClassV: 0, isHublessComponent: true, moldMode: 'hubless_wheel', mountPattern: ['bench_8020'] },
    fabrication: ['cnc_6061', 'hybrid_mold'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/wheel_mold.scad',
      moduleName: 'eb_hubless_wheel_molds',
    },
    preview: { mode: 'mount_existing_rig', rigId: 'mold' },
    costUsd: 980,
    massG: 22400,
    license: 'OSHW-CERN-OHL-P',
    tags: ['fixture', 'mold', 'hubless_wheel', 'stator', 'airgap'],
  },
  {
    id: 'fixture_recumbent_spine_mold',
    sku: 'OS-FIX-MLD-RECS',
    category: 'fixtures',
    name: 'Shared 1P/2P Recumbent & Model Y Spine Clamshell',
    shortLabel: 'Recumbent Spine Die',
    summary: 'Master folding spine mold + bolted +620 mm inline tandem insert shared across Recumbent & Model Y.',
    openStandard: '58 mm 5-Zone Flange · 1,140/1,760 mm WB',
    specs: { voltageClassV: 0, isTrikeComponent: true, moldMode: 'frame', mountPattern: ['bench_8020'] },
    fabrication: ['fdm_220mm', 'hybrid_mold'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/recumbent_aeromobile_mold.scad',
      moduleName: 'eb_recumbent_spine_mold',
      printBedMm: [220, 220],
      tileCount: 20,
    },
    preview: { mode: 'mount_existing_rig', rigId: 'mold' },
    costUsd: 520,
    massG: 16400,
    license: 'OSHW-CERN-OHL-P',
    sharedAcross: ['rtrike_08', 'model_y_14'],
    supports1PAnd2P: true,
    tags: ['fixture', 'mold', 'recumbent', 'model_y', 'shared_platform'],
  },
  {
    id: 'fixture_triple_clamp_mold',
    sku: 'OS-FIX-MLD-TRP',
    category: 'fixtures',
    name: 'Billet / Composite Triple-Clamp Fixture',
    shortLabel: 'Triple Mold',
    summary: 'Dual-crown boring jig with 220 mm bed toggle & 160–208 mm CNC billet moto dies.',
    openStandard: '55 mm Stanchion Pitch · 220×220 mm Bed',
    specs: { headtubeStandard: 'moto_triple_55', voltageClassV: 0, moldMode: 'both' },
    fabrication: ['cnc_6061', 'fdm_220mm'],
    scad: {
      file: 'hardware/scad/ebike_scad/molds/fork_mold.scad',
      moduleName: 'eb_triple_clamp_mold',
      printBedMm: [220, 220],
      tileCount: 2,
    },
    preview: { mode: 'mount_existing_rig', rigId: 'mold' },
    costUsd: 120,
    massG: 1650,
    license: 'OSHW-CERN-OHL-P',
    tags: ['fixture', 'mold', 'triple-clamp'],
  },
  {
    id: 'fixture_bespoke_bag_pattern',
    sku: 'OS-FIX-BAG-TPL',
    category: 'fixtures',
    name: 'Bespoke Frame-Cavity Ripstop Bag Template',
    shortLabel: 'Bag Template',
    summary: 'Parametric waterproof zipper frame pack (incl. Road Bike bento pod & Utility step-through bag).',
    openStandard: 'Frame Cavity Polygon · Velcro M5 Anchor Grid',
    specs: { voltageClassV: 0, mountPattern: ['frame_cavity'] },
    fabrication: ['cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/body/compartments.scad',
      moduleName: 'eb_hollow_box_bay',
    },
    preview: { mode: 'mount_existing_rig', rigId: 'bag' },
    costUsd: 78,
    massG: 340,
    license: 'CC-BY-SA-4.0',
    tags: ['fixture', 'bag', 'pattern', 'custom'],
  },

  // =========================================================================
  // 9. LIGHTS
  // =========================================================================
  {
    id: 'light_dynamo_micro_0v',
    sku: 'OS-LGT-DYN-0V',
    category: 'lights',
    name: 'Self-Powered / Dynamo Micro Headlamp (0V Bus)',
    shortLabel: 'Dynamo Micro',
    summary: 'Fork-crown mechanical/USB-rechargeable LED headlamp safe for pure pedal Classics.',
    openStandard: 'M6 Crown Boss · 0V Bike Bus (USB / Dynamo)',
    specs: { voltageClassV: 0, mountPattern: ['fork_crown_m6'] },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: { file: 'hardware/scad/ebike_scad/body/cockpit_lighting.scad', moduleName: 'eb_headlamp' },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:lamp_round', partIdRef: 'c11_fork' },
    costUsd: 54,
    massG: 145,
    license: 'COTS-STD',
    tags: ['light', 'classic', 'dynamo', 'pedal'],
  },
  {
    id: 'light_round_caged_12v',
    sku: 'OS-LGT-RND-12V',
    category: 'lights',
    name: 'Retro Caged Round LED Projector (12V)',
    shortLabel: 'Caged 12V Lamp',
    summary: 'Classic moto projector with steel stone grill; runs off 12V aux rail or DC-DC buck.',
    openStandard: '12V DC · Fork-Clamp Stay Brackets',
    specs: { voltageClassV: 12, mountPattern: ['fork_crown_m6'] },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/body/cockpit_lighting.scad',
      moduleName: 'eb_headlamp',
      defaultParams: { style: 'round' },
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:lamp_round', partIdRef: 'm01_lights' },
    costUsd: 68,
    massG: 480,
    license: 'COTS-STD',
    tags: ['light', 'headlamp', '12v'],
  },
  {
    id: 'light_ydrl_48v',
    sku: 'OS-LGT-YDRL-48V',
    category: 'lights',
    name: 'Y-DRL Round LED Headlamp (Direct 48V)',
    shortLabel: 'Y-DRL 48V Lamp',
    summary: '3-spoke daytime running halo + high-output projector harvested onto Model T & Utility Cargo.',
    openStandard: '48V DC Direct · 3-Pin Waterproof Plug',
    specs: { voltageClassV: 48, mountPattern: ['fork_crown_m6'] },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: { file: 'hardware/scad/ebike_scad/body/cockpit_lighting.scad', moduleName: 'eb_headlamp' },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:lamp_round', partIdRef: 'm01_lights' },
    costUsd: 74,
    massG: 510,
    license: 'COTS-STD',
    harvestedRefs: ['hardware/scad/bikes/03_cafe_moped/'],
    tags: ['light', 'drl', '48v', 'harvested'],
  },
  {
    id: 'light_cob_rim_halos_12v',
    sku: 'OS-LGT-COB-12V',
    category: 'lights',
    name: 'Smoked-Ruby Inner-Rim COB LED Halo Kit',
    shortLabel: 'Rim COB Halos',
    summary: 'Dual anodized aluminum inner-rim diffuser rings giving 360° lateral night signature.',
    openStandard: '12V DC · Flush Inner-Rim U-Channel',
    specs: { voltageClassV: 12, mountPattern: ['hub_internal'] },
    fabrication: ['cnc_6061', 'fdm_220mm'],
    scad: {
      file: 'hardware/scad/ebike_scad/hardware/electrical_hardware.scad',
      moduleName: 'eb_led_halo_channel',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:halo_ring', partIdRef: 'w00_led_halos' },
    costUsd: 92,
    massG: 220,
    license: 'OSHW-CERN-OHL-P',
    tags: ['light', 'halo', 'cob', '12v'],
  },
  {
    id: 'light_tail_brake_bar_12v',
    sku: 'OS-LGT-TAIL-12V',
    category: 'lights',
    name: 'Flush Rear LED Tail & Brake Light Bar',
    shortLabel: 'Rear Tail Bar',
    summary: 'High-visibility linear brake strip tucking cleanly under rear racks or Kammback tails.',
    openStandard: '12V DC · Dual M5 Rear Mounting',
    specs: { voltageClassV: 12, mountPattern: ['rack_m5_grid'] },
    fabrication: ['fdm_220mm', 'cots_standard'],
    scad: { file: 'hardware/scad/ebike_scad/body/cockpit_lighting.scad', moduleName: 'eb_taillight' },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:tail_bar' },
    costUsd: 28,
    massG: 115,
    license: 'COTS-STD',
    tags: ['light', 'taillight', '12v'],
  },

  // =========================================================================
  // 10. POWER & BATTERIES
  // =========================================================================
  {
    id: 'pwr_48v_720wh_tank',
    sku: 'OS-PWR-48V-720',
    category: 'power_batteries',
    name: '48V 15Ah (720Wh) Removable Teardrop Tank Pack',
    shortLabel: '48V 720Wh Tank',
    summary: 'Right-sized 0.24 × 0.046 × 0.108 m removable lithium pack clearing closed Model H tank lids.',
    openStandard: '48V DC · 30A Smart BMS · XT60 / Julet',
    specs: {
      voltageClassV: 48,
      energyWh: 720,
      mountPattern: ['frame_cavity'],
      isElectricControl: true,
    },
    fabrication: ['fdm_220mm', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/body/compartments.scad',
      moduleName: 'eb_slide_battery_pack',
      exampleFile: 'hardware/scad/ebike_scad/examples/customizer_compartment.scad',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:battery_48v', partIdRef: 'm01_battery' },
    costUsd: 485,
    massG: 3650,
    license: 'OSHW-CERN-OHL-P',
    tags: ['battery', '48v', 'tank', 'removable'],
  },
  {
    id: 'pwr_48v_1440wh_dual_keel',
    sku: 'OS-PWR-48V-1440',
    category: 'power_batteries',
    name: 'Dual 48V 30Ah (1,440Wh) Slide-Out Utility Pack',
    shortLabel: '48V 1440Wh Dual',
    summary: 'Hot-swap twin keel packs inside IP66 EPDM slide drawer powering Utility Cargo deliveries.',
    openStandard: '48V DC · 2×15Ah · 260 mm Slide Rail',
    specs: {
      voltageClassV: 48,
      energyWh: 1440,
      mountPattern: ['frame_cavity'],
      isElectricControl: true,
    },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/body/compartments.scad',
      moduleName: 'eb_slide_battery_pack',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:battery_48v', partIdRef: 'm05_battery' },
    costUsd: 840,
    massG: 6850,
    license: 'OSHW-CERN-OHL-P',
    tags: ['battery', '48v', 'utility_cargo', 'dual_pack'],
  },
  {
    id: 'pwr_52v_1080wh_tower',
    sku: 'OS-PWR-52V-1080',
    category: 'power_batteries',
    name: '52V 20.8Ah (1080Wh) High-Discharge Tower Pack',
    shortLabel: '52V 1080Wh',
    summary: 'High-discharge 21700 pack engineered for 52V controllers (incompatible with 48V LVC/HVC buses).',
    openStandard: '52V DC · 50A BMS · Aluminum Tower Enclosure',
    specs: {
      voltageClassV: 52,
      energyWh: 1080,
      mountPattern: ['frame_cavity'],
      isElectricControl: true,
    },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/hardware/electrical_hardware.scad',
      moduleName: 'eb_battery_cell_array',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:battery_52v' },
    costUsd: 625,
    massG: 5100,
    license: 'COTS-STD',
    tags: ['battery', '52v', 'high-discharge'],
  },
  {
    id: 'pwr_400v_20kwh_monocoque',
    sku: 'OS-PWR-400V-20K',
    category: 'power_batteries',
    name: '400V 20.4 kWh Structural Floor Pack',
    shortLabel: '400V Floor Pack',
    summary: 'Finned high-voltage chassis enclosure powering hubless direct-drive moto and velomobile.',
    openStandard: '400V DC · CCS / Type-2 Fast Charge · IP67',
    specs: {
      voltageClassV: 400,
      energyWh: 20400,
      mountPattern: ['frame_cavity'],
      isHublessComponent: true,
      isElectricControl: true,
    },
    fabrication: ['cnc_6061', 'hybrid_mold'],
    scad: {
      file: 'hardware/scad/ebike_scad/hardware/electrical_hardware.scad',
      moduleName: 'eb_cooling_fin_ring',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:battery_400v', partIdRef: 'v10_battery' },
    costUsd: 4850,
    massG: 72000,
    license: 'OSHW-CERN-OHL-P',
    tags: ['battery', '400v', 'hubless', 'ccs'],
  },
  {
    id: 'pwr_annular_bms_52v',
    sku: 'OS-PWR-BMS-48A',
    category: 'power_batteries',
    name: '80A Annular Smart BMS PCB (12-IC)',
    shortLabel: 'Annular BMS',
    summary: '4-layer concentric FR4 PCB integrating Hall sensing, balancing & spoke busbar landings.',
    openStandard: '48V / 52V / 80A Peak · Julet 9-Pin Telemetry',
    specs: {
      voltageClassV: 48,
      mountPattern: ['hub_internal'],
      isStandaloneHubInternal: true,
      isElectricControl: true,
    },
    fabrication: ['cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/hardware/electrical_hardware.scad',
      moduleName: 'eb_pcb_annular',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:bms_pcb', partIdRef: 'w00_bms_pcb' },
    costUsd: 177,
    massG: 210,
    license: 'OSHW-CERN-OHL-P',
    tags: ['bms', 'pcb', 'hub', '48v'],
  },
  {
    id: 'pwr_ccs_charge_port',
    sku: 'OS-PWR-CCS-PRT',
    category: 'power_batteries',
    name: 'Flush CCS / Type-2 Fast-Charge Inlet',
    shortLabel: 'CCS Inlet',
    summary: 'Weather-sealed spring-flap charge inlet sized for 400V monocoque nose and spine cowls.',
    openStandard: 'CCS / Type-2 · IP67 Hinged Cover',
    specs: {
      voltageClassV: 400,
      mountPattern: ['frame_cavity'],
      isHublessComponent: true,
      isElectricControl: true,
    },
    fabrication: ['fdm_220mm', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/hardware/electrical_hardware.scad',
      moduleName: 'eb_charge_port',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:charge_port' },
    costUsd: 220,
    massG: 540,
    license: 'COTS-STD',
    tags: ['charge-port', 'ccs', '400v'],
  },
  {
    id: 'pwr_julet_9pin_harness',
    sku: 'OS-PWR-JLT-9P',
    category: 'power_batteries',
    name: 'IP67 Julet 9-Pin Phase + Hall Harness',
    shortLabel: 'Julet 9-Pin',
    summary: 'Coaxial molded 3-phase + 6-signal connector with 4-rib strain relief for hollow hub axles.',
    openStandard: 'IP67 9-Pin · 48V Hub Loom',
    specs: {
      voltageClassV: 48,
      mountPattern: ['hub_internal'],
      isStandaloneHubInternal: true,
      isElectricControl: true,
    },
    fabrication: ['cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/hardware/electrical_hardware.scad',
      moduleName: 'eb_julet_9pin',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:julet_plug', partIdRef: 'w00_cassette' },
    costUsd: 56,
    massG: 135,
    license: 'COTS-STD',
    tags: ['connector', 'harness', 'julet', 'hub'],
  },

  // =========================================================================
  // 11. BRAKES & HARDWARE
  // =========================================================================
  {
    id: 'brk_rotor_160_6bolt',
    sku: 'OS-BRK-ROT-160',
    category: 'brakes_hardware',
    name: '160 mm Cross-Drilled ISO 6-Bolt Rotor',
    shortLabel: '160mm Rotor',
    summary: 'Stainless ventilated disc rotor matching standard cargo, tandem & recumbent calipers.',
    openStandard: 'ISO 44 mm 6-Bolt · 160 mm OD · 1.8 mm',
    specs: { rotorSizeMm: 160, rotorMount: 'iso_6bolt_44', voltageClassV: 0 },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/wheels/brakes.scad',
      moduleName: 'eb_disc_rotor',
      exampleFile: 'hardware/scad/ebike_scad/examples/customizer_brake_set.scad',
      defaultParams: { diameter_mm: 160 },
    },
    preview: { mode: 'pedestal_builder', builderKey: 'brake:rotor_160' },
    costUsd: 29,
    massG: 122,
    license: 'COTS-STD',
    tags: ['brake', 'rotor', '160mm', '6-bolt'],
  },
  {
    id: 'brk_rotor_180_6bolt',
    sku: 'OS-BRK-ROT-180',
    category: 'brakes_hardware',
    name: '180 mm Cross-Drilled ISO 6-Bolt Rotor',
    shortLabel: '180mm Rotor',
    summary: 'All-terrain fat-tire, utility cargo & trail rotor dissipating steep-descent heat.',
    openStandard: 'ISO 44 mm 6-Bolt · 180 mm OD · 2.0 mm',
    specs: { rotorSizeMm: 180, rotorMount: 'iso_6bolt_44', voltageClassV: 0 },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/wheels/brakes.scad',
      moduleName: 'eb_disc_rotor',
      defaultParams: { diameter_mm: 180 },
    },
    preview: { mode: 'pedestal_builder', builderKey: 'brake:rotor_180' },
    costUsd: 35,
    massG: 158,
    license: 'COTS-STD',
    tags: ['brake', 'rotor', '180mm', '6-bolt'],
  },
  {
    id: 'brk_rotor_220_centerlock',
    sku: 'OS-BRK-ROT-220C',
    category: 'brakes_hardware',
    name: '220 mm Heavy-Duty Centerlock Rotor',
    shortLabel: '220mm CL Rotor',
    summary: 'Oversized downhill/cruiser rotor using splined Centerlock mounting (adapter ready).',
    openStandard: 'Centerlock Spline · 220 mm OD · 2.3 mm',
    specs: { rotorSizeMm: 220, rotorMount: 'centerlock', voltageClassV: 0 },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/wheels/brakes.scad',
      moduleName: 'eb_disc_rotor',
      defaultParams: { diameter_mm: 220 },
    },
    preview: { mode: 'pedestal_builder', builderKey: 'brake:rotor_220' },
    costUsd: 48,
    massG: 242,
    license: 'COTS-STD',
    tags: ['brake', 'rotor', '220mm', 'centerlock'],
  },
  {
    id: 'brk_rotor_320_perimeter',
    sku: 'OS-BRK-ROT-320W',
    category: 'brakes_hardware',
    name: '320 mm 24-Lobe Perimeter Wave Disc',
    shortLabel: '320mm Wave Disc',
    summary: 'Floating 12-bobbin outer-rim rotor engineered strictly for hubless donut wheels.',
    openStandard: '12-Bobbin Perimeter · 320 mm Wave',
    specs: {
      rotorSizeMm: 320,
      rotorMount: 'perimeter_bobbins_12',
      voltageClassV: 0,
      isHublessComponent: true,
    },
    fabrication: ['cnc_6061'],
    scad: {
      file: 'hardware/scad/ebike_scad/wheels/hubless_donut_motor.scad',
      moduleName: 'eb_hubless_wave_disc',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'brake:rotor_320', partIdRef: 'm09_brake_disc' },
    costUsd: 420,
    massG: 1480,
    license: 'OSHW-CERN-OHL-P',
    tags: ['brake', 'rotor', '320mm', 'hubless'],
  },
  {
    id: 'brk_caliper_hydraulic_2p',
    sku: 'OS-BRK-CAL-HYD2',
    category: 'brakes_hardware',
    name: 'Hydraulic 2/4-Piston Post-Mount Caliper',
    shortLabel: 'Hyd. Caliper',
    summary: 'Forged mineral-oil hydraulic caliper for crisp one-finger wet and loaded braking.',
    openStandard: '74 mm Post-Mount · 160–220 mm Rotors',
    specs: {
      rotorMount: 'iso_6bolt_44',
      mountPattern: ['post_mount_160', 'post_mount_180'],
      voltageClassV: 0,
    },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/wheels/brakes.scad',
      moduleName: 'eb_caliper_hydraulic',
      exampleFile: 'hardware/scad/ebike_scad/examples/customizer_brake_set.scad',
    },
    preview: { mode: 'pedestal_builder', builderKey: 'brake:caliper' },
    costUsd: 55,
    massG: 148,
    license: 'COTS-STD',
    tags: ['brake', 'caliper', 'hydraulic'],
  },
  {
    id: 'hw_coil_shock_piggyback',
    sku: 'OS-HW-SHK-PBK',
    category: 'brakes_hardware',
    name: 'Adjustable Piggyback Coil-Over Shock',
    shortLabel: 'Coil-Over Shock',
    summary: 'Progressive spring damper with anodized preload ring and external nitrogen chamber.',
    openStandard: '190–210 mm Eye-to-Eye · 8 mm Bushings',
    specs: { voltageClassV: 0 },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: { file: 'hardware/scad/ebike_scad/chassis/suspension.scad', moduleName: 'eb_coil_shock' },
    preview: { mode: 'pedestal_builder', builderKey: 'hardware:coil_shock', partIdRef: 'm01_shocks' },
    costUsd: 167,
    massG: 890,
    license: 'COTS-STD',
    tags: ['suspension', 'shock', 'hardware', 'model_t'],
  },
  {
    id: 'hw_torque_arm_cnc',
    sku: 'OS-HW-TRQ-M14',
    category: 'brakes_hardware',
    name: 'CNC 4140 M14 Anti-Rotation Torque Arm',
    shortLabel: 'Torque Arm',
    summary: 'Slotted 10×14 mm dropout clamp plate preventing hub motor axle spin-out under launch.',
    openStandard: '10×14 mm Slotted Axle Flat · 8 mm Plate',
    specs: {
      axleStandard: 'hub_m14x175_torque',
      voltageClassV: 0,
      isStandaloneHubInternal: true,
    },
    fabrication: ['cnc_6061'],
    scad: { file: 'hardware/scad/ebike_scad/hardware/billet_plates.scad', moduleName: 'eb_torque_arm' },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:torque_arm' },
    costUsd: 26,
    massG: 94,
    license: 'OSHW-CERN-OHL-P',
    tags: ['hardware', 'torque-arm', 'cnc'],
  },
  {
    id: 'hw_bearing_6004_ceramic',
    sku: 'OS-HW-BRG-6004',
    category: 'brakes_hardware',
    name: '6004-2RS Hybrid Ceramic Hub Bearing Pair',
    shortLabel: '6004 Ceramic',
    summary: 'Low-drag Si3N4 ceramic balls in 440C races with IP67 contact seals for high-torque hubs.',
    openStandard: '20 × 42 × 12 mm ISO 6004-2RS',
    specs: { voltageClassV: 0, isStandaloneHubInternal: true },
    fabrication: ['cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/hardware/bearings_joints.scad',
      moduleName: 'eb_bearing_ball',
      defaultParams: { spec: '6004-2RS', ceramic: true },
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:bearing', partIdRef: 'w00_brake_disc' },
    costUsd: 64,
    massG: 138,
    license: 'COTS-STD',
    tags: ['hardware', 'bearing', 'ceramic', 'hub'],
  },
  {
    id: 'hw_bearing_slewing_ru',
    sku: 'OS-HW-BRG-RU300',
    category: 'brakes_hardware',
    name: 'Crossed-Roller Slewing Ring (300 mm Bore)',
    shortLabel: 'RU Slewing Ring',
    summary: '44-roller thin-section slewing bearing holding the hubless motor 1.0 mm air gap.',
    openStandard: '300 mm Bore · Combined Radial/Axial Load',
    specs: {
      axleStandard: 'hubless_slewing_300',
      voltageClassV: 0,
      isHublessComponent: true,
    },
    fabrication: ['cnc_6061', 'cots_standard'],
    scad: {
      file: 'hardware/scad/ebike_scad/hardware/bearings_joints.scad',
      moduleName: 'eb_bearing_slewing_ru',
    },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:slewing', partIdRef: 'm09_bearing' },
    costUsd: 1180,
    massG: 5400,
    license: 'COTS-STD',
    tags: ['hardware', 'bearing', 'slewing', 'hubless'],
  },
  {
    id: 'hw_fork_tool_roll',
    sku: 'OS-HW-ROL-LTH',
    category: 'brakes_hardware',
    name: 'Stitched Leather Fork Tool Roll',
    shortLabel: 'Fork Tool Roll',
    summary: 'Strapped cylindrical everyday tool pouch sized beneath round cruiser headlamps.',
    openStandard: 'Universal Dual-Strap Fork Clamp',
    specs: { voltageClassV: 0, mountPattern: ['fork_crown_m6'] },
    fabrication: ['cots_standard'],
    scad: { file: 'hardware/scad/ebike_scad/body/cockpit_lighting.scad', moduleName: 'eb_tool_roll' },
    preview: { mode: 'pedestal_builder', builderKey: 'hardware:tool_roll' },
    costUsd: 42,
    massG: 310,
    license: 'COTS-STD',
    tags: ['hardware', 'bag', 'tool-roll'],
  },
  {
    id: 'hw_iso_fastener_kit',
    sku: 'OS-HW-FST-ISO',
    category: 'brakes_hardware',
    name: 'ISO 4762 Titanium & Heat-Set Fastener Kit',
    shortLabel: 'ISO Fastener Kit',
    summary: 'M3–M8 SHCS bolts, Nyloc nuts, washers & brass heat-set inserts for printed molds/panels.',
    openStandard: 'ISO 4762 / DIN 985 · M3/M4/M5/M6/M8',
    specs: { voltageClassV: 0, mountPattern: ['rack_m5_grid'] },
    fabrication: ['fdm_220mm', 'cots_standard'],
    scad: { file: 'hardware/scad/ebike_scad/hardware/fasteners.scad', moduleName: 'eb_bolt_shcs' },
    preview: { mode: 'pedestal_placeholder', builderKey: 'placeholder:fasteners' },
    costUsd: 38,
    massG: 280,
    license: 'COTS-STD',
    tags: ['hardware', 'fasteners', 'iso', 'fdm'],
  },
  ...FRAME_SHELL_LIBRARY_ITEMS,
  ...RECUMBENT_SHARED_LIBRARY_ITEMS,
];

export const PART_LIBRARY: PartLibraryItem[] = CORE_LIBRARY_ITEMS;

export const PART_LIBRARY_BY_ID: Record<string, PartLibraryItem> = Object.fromEntries(
  PART_LIBRARY.map((item) => [item.id, item])
);

export function getPartLibraryItem(id: string): PartLibraryItem | undefined {
  return PART_LIBRARY_BY_ID[id];
}

export function getPartLibraryByCategory(category: PartLibraryCategory): PartLibraryItem[] {
  return PART_LIBRARY.filter((item) => item.category === category);
}
