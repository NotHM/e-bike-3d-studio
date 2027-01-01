import type {
  BikeModelId,
  BikeModelMeta,
  CameraPreset,
  StudioCollectionView,
} from '../types/studio';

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
    shortName: 'Cruiser Trike — Electric Tadpole',
    tabLabel: 'Cruiser Trike',
    mobileLabel: 'Trike',
    accentHex: '#eab308',
    subtitle: 'Electric-Only Pushrod Direct-Drive Tadpole Cruiser',
    hudLabel: 'Model 06 Telemetry',
    batPct: 87,
    mode: '3',
    maxSpeed: 32.0,
    fullTitle: 'Full Assembly (Model 06 — Electric Only)',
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
    tabLabel: 'Hubless Moto',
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
  velomobile_10: {
    id: 'velomobile_10',
    shortName: 'Hubless Velomobile — Recumbent Aero',
    tabLabel: 'Hubless Velomobile',
    mobileLabel: 'Velomobile',
    accentHex: '#f97316',
    subtitle: 'Enclosed Recumbent Tadpole with Rear Hubless Donut Motor',
    hudLabel: 'Model 10 Telemetry',
    batPct: 97,
    mode: '3',
    maxSpeed: 42.0,
    fullTitle: 'Full Assembly (Model 10 — Velomobile)',
    specs: {
      motorWatts: 3000,
      batteryWh: 2040,
      tireSpec: '20" Aero Front / 200mm Donut Rear',
      frameType: 'Carbon Teardrop Velomobile Monocoque',
    },
  },
  cargo_front_11: {
    id: 'cargo_front_11',
    shortName: 'Long-John Cargo — Front-Loader Pedal',
    tabLabel: 'Long-John Cargo',
    mobileLabel: 'Cargo',
    accentHex: '#8b5cf6',
    subtitle: 'Lugged Raw-Alloy Front-Loader with Slatted Cargo Deck & Indirect Steering',
    hudLabel: 'Model 11 Telemetry',
    batPct: 0,
    mode: 'PEDAL',
    maxSpeed: 18.0,
    fullTitle: 'Full Assembly (Model 11 — Long-John Cargo)',
    specs: {
      motorWatts: 0,
      batteryWh: 0,
      tireSpec: '20" Front / 700c Rear Aero Road',
      frameType: 'Lugged Chromoly Front-Loader',
    },
  },
  tandem_12: {
    id: 'tandem_12',
    shortName: 'Classic Tandem — Twin-Rider Pedal',
    tabLabel: 'Classic Tandem',
    mobileLabel: 'Tandem',
    accentHex: '#eab308',
    subtitle: 'Brushed-Alloy Inline Two-Rider Frame with Dual Gold Timing & Drive Chains',
    hudLabel: 'Model 12 Telemetry',
    batPct: 0,
    mode: 'PEDAL',
    maxSpeed: 24.0,
    fullTitle: 'Full Assembly (Model 12 — Classic Tandem)',
    specs: {
      motorWatts: 0,
      batteryWh: 0,
      tireSpec: '700c × 28mm Deep-V Road Pair',
      frameType: 'Double-Diamond Inline Tandem',
    },
  },
};

export interface CollectionViewEntry {
  modelId: BikeModelId;
  label: string;
  mobileLabel: string;
  badge?: string;
}

export interface CollectionViewConfig {
  id: StudioCollectionView;
  label: string;
  shortLabel: string;
  description: string;
  isNonElectric: boolean;
  items: CollectionViewEntry[];
  extraItems?: CollectionViewEntry[];
}

export const STUDIO_COLLECTION_VIEWS: Record<StudioCollectionView, CollectionViewConfig> = {
  classics: {
    id: 'classics',
    label: 'Classics',
    shortLabel: 'Classics',
    description: 'Non-electric pure human-powered pedal classics',
    isNonElectric: true,
    items: [
      { modelId: 'cruiser_02', label: 'The Cruiser', mobileLabel: 'Cruiser', badge: 'Pedal' },
      { modelId: 'rtrike_08', label: 'The Recumbent', mobileLabel: 'Recumbent', badge: 'Pedal' },
      { modelId: 'rtrike_07', label: 'The Trail Trike', mobileLabel: 'Trail Trike', badge: 'Pedal' },
      { modelId: 'cargo_front_11', label: 'Long-John Cargo', mobileLabel: 'Cargo', badge: 'Pedal' },
      { modelId: 'tandem_12', label: 'Classic Tandem', mobileLabel: 'Tandem', badge: '2P Pedal' },
    ],
  },
  ebikes: {
    id: 'ebikes',
    label: 'E-Bikes',
    shortLabel: 'E-Bikes',
    description: 'Electric cruisers, trikes, scramblers & utility builds',
    isNonElectric: false,
    items: [
      { modelId: 'cruiser_02', label: 'Cruiser E-Bike', mobileLabel: 'Cruiser E', badge: 'Chain / Direct' },
      { modelId: 'rtrike_06', label: 'Cruiser Trike', mobileLabel: 'E-Trike', badge: 'Electric Only' },
    ],
    extraItems: [
      { modelId: 'scrambler_01', label: 'Trail Scrambler', mobileLabel: 'Scram' },
      { modelId: 'moped_03', label: 'Cafe Moped', mobileLabel: 'Cafe' },
      { modelId: 'pitbike_04', label: 'Electric Pit Bike', mobileLabel: 'Pit Bike' },
      { modelId: 'cargo_05', label: 'Utility Cargo', mobileLabel: 'Cargo' },
      { modelId: 'wheel_00', label: '01 Structural Wheel', mobileLabel: 'Wheel' },
    ],
  },
  emotos_velomobiles: {
    id: 'emotos_velomobiles',
    label: 'E-Motos & Velomobiles',
    shortLabel: 'Motos & Velo',
    description: 'High-output direct-drive hubless motorcycles and aero recumbent velomobiles',
    isNonElectric: false,
    items: [
      { modelId: 'hubless_09', label: 'Hubless Moto', mobileLabel: 'Hubless Moto', badge: 'Donut' },
      { modelId: 'velomobile_10', label: 'Hubless Velomobile', mobileLabel: 'Velomobile', badge: 'Recumbent' },
    ],
  },
};

export const COLLECTION_VIEW_ORDER: StudioCollectionView[] = [
  'classics',
  'ebikes',
  'emotos_velomobiles',
];

export function resolveCollectionViewForModel(
  modelId: BikeModelId,
  preferNonElectric = false
): StudioCollectionView {
  if (modelId === 'hubless_09' || modelId === 'velomobile_10') {
    return 'emotos_velomobiles';
  }
  if (
    modelId === 'rtrike_08' ||
    modelId === 'rtrike_07' ||
    modelId === 'cargo_front_11' ||
    modelId === 'tandem_12'
  ) {
    return 'classics';
  }
  if (modelId === 'cruiser_02' && preferNonElectric) {
    return 'classics';
  }
  return 'ebikes';
}

/** Primary curated models. */
export const PRIMARY_MODEL_ORDER: BikeModelId[] = [
  'wheel_00',
  'cruiser_02',
  'rtrike_06',
  'hubless_09',
  'velomobile_10',
  'rtrike_08',
  'cargo_front_11',
  'tandem_12',
];

/** Additional studio models. */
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
  velo: 'velomobile_10',
  velomobile: 'velomobile_10',
  hubless_velo: 'velomobile_10',
  cargo_front: 'cargo_front_11',
  longjohn: 'cargo_front_11',
  tandem: 'tandem_12',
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
