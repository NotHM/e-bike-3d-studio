import type { BikeModelId, BikeModelMeta, CameraPreset } from '../types/studio';

export const MODEL_META: Record<BikeModelId, BikeModelMeta> = {
  wheel_00: {
    id: 'wheel_00',
    shortName: 'The Wheel — CF/Si Structural Hub',
    tabLabel: '01 Wheel',
    mobileLabel: 'Wheel',
    accentHex: '#f59e0b',
    subtitle: 'Rim-Wall Solid-State Battery & 18-Slot Direct-Drive Hub',
    hudLabel: 'Hub Wheel Telemetry',
    batPct: 98,
    mode: '3',
    maxSpeed: 34.0,
    fullTitle: 'Full Hub Assembly (14 Sub-Assemblies)',
    specs: {
      motorWatts: 1500,
      batteryWh: 680,
      tireSpec: '20 x 4.0" Structural',
      frameType: '6-Spoke Twin-Rib CFRP',
    },
  },
  scrambler_01: {
    id: 'scrambler_01',
    shortName: 'Model 01 — Trail Scrambler',
    tabLabel: 'Scrambler',
    mobileLabel: 'Scram',
    accentHex: '#f97316',
    subtitle: 'Dual-Suspension Fat-Tire Scrambler',
    hudLabel: 'Model 01 Telemetry',
    batPct: 86,
    mode: '1',
    maxSpeed: 28.4,
    fullTitle: 'Full Assembly (Model 01)',
    specs: {
      motorWatts: 1000,
      batteryWh: 748,
      tireSpec: '20 x 4.0" Knobby',
      frameType: 'Double-Cradle Steel',
    },
  },
  cruiser_02: {
    id: 'cruiser_02',
    shortName: 'The Cruiser — Fat-Tire Chopper',
    tabLabel: '02 Cruiser',
    mobileLabel: 'Cruiser',
    accentHex: '#ef4444',
    subtitle: 'Long-Rake Red Fat-Tire Cruiser',
    hudLabel: 'Model 02 Telemetry',
    batPct: 84,
    mode: '3',
    maxSpeed: 31.0,
    fullTitle: 'Full Assembly (Model 02)',
    specs: {
      motorWatts: 1200,
      batteryWh: 960,
      tireSpec: '20 x 4.0" Street Wire',
      frameType: 'Hydroformed Cruiser',
    },
  },
  moped_03: {
    id: 'moped_03',
    shortName: 'Model 03 — Cafe Cargo Moped',
    tabLabel: 'Cafe Moped',
    mobileLabel: 'Moped',
    accentHex: '#38bdf8',
    subtitle: 'Sloped Frame + Smart Storage Pod',
    hudLabel: 'Model 03 Telemetry',
    batPct: 92,
    mode: '2',
    maxSpeed: 25.0,
    fullTitle: 'Full Assembly (Model 03)',
    specs: {
      motorWatts: 750,
      batteryWh: 720,
      tireSpec: '20 x 4.0" Split-Spoke',
      frameType: 'Sloped Cafe-Moped',
    },
  },
  pitbike_04: {
    id: 'pitbike_04',
    shortName: 'Model 04 — Electric Pit Bike',
    tabLabel: 'Pit Bike',
    mobileLabel: 'Pit',
    accentHex: '#22c55e',
    subtitle: 'USD Fork U-Loop Electric Pit Bike',
    hudLabel: 'Model 04 Telemetry',
    batPct: 89,
    mode: '3',
    maxSpeed: 33.5,
    fullTitle: 'Full Assembly (Model 04)',
    specs: {
      motorWatts: 1500,
      batteryWh: 1080,
      tireSpec: '16" / 12" Off-Road Knobby',
      frameType: 'U-Loop Perimeter Truss',
    },
  },
  cargo_05: {
    id: 'cargo_05',
    shortName: 'Model 05 — Modular Utility Moped',
    tabLabel: 'Utility Cargo',
    mobileLabel: 'Cargo',
    accentHex: '#eab308',
    subtitle: 'Step-Through Monocoque Cargo Moped',
    hudLabel: 'Model 05 Telemetry',
    batPct: 96,
    mode: '2',
    maxSpeed: 26.0,
    fullTitle: 'Full Assembly (Model 05)',
    specs: {
      motorWatts: 1000,
      batteryWh: 1152,
      tireSpec: '14" Aero-Disc Street',
      frameType: 'Composite Monocoque',
    },
  },
  rtrike_06: {
    id: 'rtrike_06',
    shortName: 'Cruiser Trike — Pushrod Tadpole',
    tabLabel: '03 Cruiser Trike',
    mobileLabel: 'Trike',
    accentHex: '#eab308',
    subtitle: 'Pushrod Double-Wishbone Tadpole Cruiser',
    hudLabel: 'Model 06 Telemetry',
    batPct: 87,
    mode: '3',
    maxSpeed: 32.0,
    fullTitle: 'Full Assembly (Model 06)',
    specs: {
      motorWatts: 1500,
      batteryWh: 960,
      tireSpec: '20" / 26" Wide Cruiser',
      frameType: 'Stretched Double-Curve Steel',
    },
  },
  rtrike_07: {
    id: 'rtrike_07',
    shortName: 'Model 07 — Trail Reverse Trike',
    tabLabel: 'Trail Trike',
    mobileLabel: 'Trail',
    accentHex: '#dc2626',
    subtitle: 'Independent Dual-A-Arm Knobby Reverse Trike',
    hudLabel: 'Model 07 Telemetry',
    batPct: 91,
    mode: '3',
    maxSpeed: 30.0,
    fullTitle: 'Full Assembly (Model 07)',
    specs: {
      motorWatts: 1200,
      batteryWh: 840,
      tireSpec: '24" Trail Knobby Wire',
      frameType: 'Dual-A-Arm Tubular Steel',
    },
  },
  rtrike_08: {
    id: 'rtrike_08',
    shortName: 'Chill Ride — Folding Recumbent',
    tabLabel: '05 Chill Ride',
    mobileLabel: 'Chill',
    accentHex: '#a3e635',
    subtitle: 'Hydroformed Lime Folding Tadpole Trike',
    hudLabel: 'Model 08 Telemetry',
    batPct: 94,
    mode: '2',
    maxSpeed: 25.0,
    fullTitle: 'Full Assembly (Model 08)',
    specs: {
      motorWatts: 750,
      batteryWh: 720,
      tireSpec: '20" / 26" Reflective Street',
      frameType: 'Hydroformed Aluminum Cross',
    },
  },
  hubless_09: {
    id: 'hubless_09',
    shortName: 'Hubless Moto — Direct-Drive Donut',
    tabLabel: '04 Hubless Moto',
    mobileLabel: 'Hubless',
    accentHex: '#f97316',
    subtitle: 'Direct-Drive Donut Motor & Hubless Architecture',
    hudLabel: 'Model 09 Telemetry',
    batPct: 95,
    mode: '3',
    maxSpeed: 38.0,
    fullTitle: 'Full Assembly (Model 09)',
    specs: {
      motorWatts: 3000,
      batteryWh: 2040,
      tireSpec: '200/50R17 Donut Hubless',
      frameType: 'Angular Monocoque Chassis',
    },
  },
};

/** Primary 5 curated hero views shown directly in the top bar. */
export const PRIMARY_MODEL_ORDER: BikeModelId[] = [
  'wheel_00',
  'cruiser_02',
  'rtrike_06',
  'hubless_09',
  'rtrike_08',
];

/** Additional studio models accessible from the compact "More" menu. */
export const SECONDARY_MODEL_ORDER: BikeModelId[] = [
  'scrambler_01',
  'moped_03',
  'pitbike_04',
  'cargo_05',
  'rtrike_07',
];

export const MODEL_ORDER: BikeModelId[] = [...PRIMARY_MODEL_ORDER, ...SECONDARY_MODEL_ORDER];

/** Maps legacy URL query slugs to white-labeled model IDs. */
export const LEGACY_MODEL_ALIASES: Record<string, BikeModelId> = {
  wheel: 'wheel_00',
  hub: 'wheel_00',
  t73: 'scrambler_01',
  bigniu: 'cruiser_02',
  cruiser: 'cruiser_02',
  s7: 'moped_03',
  mt1: 'pitbike_04',
  aww: 'cargo_05',
  av_trike: 'rtrike_06',
  stealth_trike: 'rtrike_07',
  gekko: 'rtrike_08',
  chill: 'rtrike_08',
  verge_ts: 'hubless_09',
  hubless: 'hubless_09',
};

export function resolveModelId(raw: string | null | undefined): BikeModelId | null {
  if (!raw) return null;
  if ((MODEL_ORDER as string[]).includes(raw)) return raw as BikeModelId;
  return LEGACY_MODEL_ALIASES[raw] ?? null;
}

export interface CameraPresetConfig {
  id: CameraPreset;
  label: string;
  theta: number;
  phi: number;
  radius: number;
  target: [number, number, number];
}

export const CAMERA_PRESETS: CameraPresetConfig[] = [
  { id: 'hero', label: '3/4', theta: 0.68, phi: 1.34, radius: 2.95, target: [0, 0.58, 0] },
  { id: 'side', label: 'Side', theta: 0.0, phi: 1.48, radius: 2.85, target: [0, 0.58, 0] },
  { id: 'top', label: 'Top', theta: 0.25, phi: 0.25, radius: 3.15, target: [0, 0.58, 0] },
  { id: 'front', label: 'Front', theta: Math.PI / 2, phi: 1.38, radius: 2.7, target: [0, 0.58, 0] },
  { id: 'rear', label: 'Rear', theta: -Math.PI / 2, phi: 1.35, radius: 2.85, target: [0, 0.58, 0] },
  { id: 'seat', label: 'Rear Seat', theta: 0.45, phi: 1.36, radius: 1.95, target: [-0.48, 0.68, 0] },
];
