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
    shortName: 'Model T — Trail Scrambler',
    tabLabel: 'Model T',
    mobileLabel: 'Model T',
    accentHex: '#f97316',
    subtitle: 'USD-Fork Dual-Suspension Scrambler (Standard / MX Trail / Cafe Cargo)',
    hudLabel: 'Model T Telemetry',
    batPct: 86,
    mode: '1',
    maxSpeed: 28.4,
    fullTitle: 'Full Assembly (Model T — 3 Trims)',
    specs: {
      motorWatts: 1000,
      batteryWh: 748,
      tireSpec: '20 x 4.0" Knobby',
      frameType: 'Double-Cradle + Slotted Truss',
    },
  },
  cruiser_02: {
    id: 'cruiser_02',
    shortName: 'Model H — Fat-Tire Chopper',
    tabLabel: 'Model H',
    mobileLabel: 'Model H',
    accentHex: '#ef4444',
    subtitle: 'Long-Rake Red Fat-Tire Electric Cruiser',
    hudLabel: 'Model H Telemetry',
    batPct: 84,
    mode: '3',
    maxSpeed: 31.0,
    fullTitle: 'Full Assembly (Model H)',
    specs: {
      motorWatts: 1200,
      batteryWh: 960,
      tireSpec: '20 x 4.0" Street Wire',
      frameType: 'Hydroformed Cruiser',
    },
  },
  cargo_05: {
    id: 'cargo_05',
    shortName: 'Utility Cargo — Step-Through Moped',
    tabLabel: 'Utility Cargo',
    mobileLabel: 'Utility',
    accentHex: '#eab308',
    subtitle: 'Low-CG Dual-Battery Hydroformed Utility Cargo Moped',
    hudLabel: 'Utility Cargo Telemetry',
    batPct: 96,
    mode: '2',
    maxSpeed: 28.0,
    fullTitle: 'Full Assembly (Utility Cargo)',
    specs: {
      motorWatts: 1000,
      batteryWh: 1440,
      tireSpec: '16 × 3.5" Cast Street',
      frameType: 'Hydroformed Step-Through Keel',
    },
  },
  rtrike_06: {
    id: 'rtrike_06',
    shortName: 'Model O — Electric Tadpole Trike',
    tabLabel: 'Model O',
    mobileLabel: 'Model O',
    accentHex: '#eab308',
    subtitle: 'Electric-Only Pushrod Direct-Drive Tadpole Cruiser',
    hudLabel: 'Model O Telemetry',
    batPct: 87,
    mode: '3',
    maxSpeed: 32.0,
    fullTitle: 'Full Assembly (Model O — Electric Only)',
    specs: {
      motorWatts: 1500,
      batteryWh: 960,
      tireSpec: '20" / 26" Wide Cruiser',
      frameType: 'Stretched Double-Curve Steel',
    },
  },
  rtrike_07: {
    id: 'rtrike_07',
    shortName: 'Trail Trike — Classic Reverse Trike',
    tabLabel: 'Trail Trike',
    mobileLabel: 'Trail Trike',
    accentHex: '#dc2626',
    subtitle: 'Independent Dual-A-Arm Human-Powered Trail Reverse Trike',
    hudLabel: 'Trail Trike Telemetry',
    batPct: 0,
    mode: 'PEDAL',
    maxSpeed: 19.0,
    fullTitle: 'Full Assembly (Trail Trike — Classic Pedal)',
    specs: {
      motorWatts: 0,
      batteryWh: 0,
      tireSpec: '24" Trail Knobby Wire',
      frameType: 'Dual-A-Arm Tubular Steel',
    },
  },
  rtrike_08: {
    id: 'rtrike_08',
    shortName: 'Recumbent — Folding Tadpole Trike',
    tabLabel: 'Recumbent',
    mobileLabel: 'Recumbent',
    accentHex: '#a3e635',
    subtitle: 'Hydroformed Lime Human-Powered Folding 1P/2P Tadpole Trike',
    hudLabel: 'Recumbent Telemetry',
    batPct: 0,
    mode: 'PEDAL',
    maxSpeed: 22.0,
    fullTitle: 'Full Assembly (Recumbent — Classic Pedal)',
    specs: {
      motorWatts: 0,
      batteryWh: 0,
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
    hudLabel: 'Hubless Moto Telemetry',
    batPct: 95,
    mode: '3',
    maxSpeed: 38.0,
    fullTitle: 'Full Assembly (Hubless Moto)',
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
    hudLabel: 'Velomobile Telemetry',
    batPct: 97,
    mode: '3',
    maxSpeed: 42.0,
    fullTitle: 'Full Assembly (Velomobile)',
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
    tabLabel: 'Long-John',
    mobileLabel: 'Long-John',
    accentHex: '#8b5cf6',
    subtitle: 'Lugged Raw-Alloy Front-Loader with Slatted Cargo Deck & Indirect Steering',
    hudLabel: 'Long-John Telemetry',
    batPct: 0,
    mode: 'PEDAL',
    maxSpeed: 18.0,
    fullTitle: 'Full Assembly (Long-John Cargo — Pedal)',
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
    tabLabel: 'Tandem',
    mobileLabel: 'Tandem',
    accentHex: '#eab308',
    subtitle: 'Brushed-Alloy Inline Two-Rider Frame with Dual Gold Timing & Drive Chains',
    hudLabel: 'Tandem Telemetry',
    batPct: 0,
    mode: 'PEDAL',
    maxSpeed: 24.0,
    fullTitle: 'Full Assembly (Classic Tandem — 2P Pedal)',
    specs: {
      motorWatts: 0,
      batteryWh: 0,
      tireSpec: '700c × 28mm Deep-V Road Pair',
      frameType: 'Double-Diamond Inline Tandem',
    },
  },
  road_aero_13: {
    id: 'road_aero_13',
    shortName: 'Road Bike — Aero Beam TT',
    tabLabel: 'Road Bike',
    mobileLabel: 'Road',
    accentHex: '#f97316',
    subtitle: 'Cantilever UD Carbon Beam with Bayonet Aero Fork & Rear Disc Wheel',
    hudLabel: 'Road Bike Telemetry',
    batPct: 0,
    mode: 'PEDAL',
    maxSpeed: 31.0,
    fullTitle: 'Full Assembly (Aero Beam Road — Pedal)',
    specs: {
      motorWatts: 0,
      batteryWh: 0,
      tireSpec: '700c 80mm Front / Solid Carbon Disc Rear',
      frameType: 'Cantilever UD Carbon Aero Beam',
    },
  },
  model_y_14: {
    id: 'model_y_14',
    shortName: 'Model Y — Electric Aeromobile',
    tabLabel: 'Model Y',
    mobileLabel: 'Model Y',
    accentHex: '#a3e635',
    subtitle: 'Shared 1P/2P Recumbent Spine with Bolt-On Sandwich Aero Fairing & Canopy',
    hudLabel: 'Model Y Telemetry',
    batPct: 95,
    mode: '3',
    maxSpeed: 36.0,
    fullTitle: 'Full Assembly (Model Y — 1P/2P Electric Aeromobile)',
    specs: {
      motorWatts: 1000,
      batteryWh: 960,
      tireSpec: '20" Aero Front / 26" Structural Hub Rear',
      frameType: 'Shared Recumbent Spine + 3-Pc Fairing',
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
      { modelId: 'road_aero_13', label: 'Road Bike', mobileLabel: 'Road', badge: 'Pedal' },
      { modelId: 'rtrike_08', label: 'Recumbent', mobileLabel: 'Recumbent', badge: 'Pedal' },
      { modelId: 'cargo_front_11', label: 'Long-John', mobileLabel: 'Long-John', badge: 'Pedal' },
      { modelId: 'tandem_12', label: 'Tandem', mobileLabel: 'Tandem', badge: '2P Pedal' },
      { modelId: 'rtrike_07', label: 'Trail Trike', mobileLabel: 'Trail Trike', badge: 'Pedal' },
    ],
  },
  ebikes: {
    id: 'ebikes',
    label: 'E-Bikes',
    shortLabel: 'E-Bikes',
    description: 'Electric cruisers, trikes, multi-trim scramblers, cargo & aeromobile builds',
    isNonElectric: false,
    items: [
      { modelId: 'cruiser_02', label: 'Model H', mobileLabel: 'Model H', badge: 'Chain / Direct' },
      { modelId: 'rtrike_06', label: 'Model O', mobileLabel: 'Model O', badge: 'Electric Only' },
      { modelId: 'scrambler_01', label: 'Model T', mobileLabel: 'Model T', badge: '3 Trims' },
      { modelId: 'cargo_05', label: 'Utility Cargo', mobileLabel: 'Utility', badge: '16" Cargo' },
      { modelId: 'model_y_14', label: 'Model Y', mobileLabel: 'Model Y', badge: '1P / 2P Aero' },
    ],
    extraItems: [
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
  _preferNonElectric = false
): StudioCollectionView {
  if (modelId === 'hubless_09' || modelId === 'velomobile_10') {
    return 'emotos_velomobiles';
  }
  if (
    modelId === 'road_aero_13' ||
    modelId === 'rtrike_08' ||
    modelId === 'cargo_front_11' ||
    modelId === 'tandem_12' ||
    modelId === 'rtrike_07'
  ) {
    return 'classics';
  }
  return 'ebikes';
}

/** Primary curated models. */
export const PRIMARY_MODEL_ORDER: BikeModelId[] = [
  'wheel_00',
  'cruiser_02',
  'rtrike_06',
  'scrambler_01',
  'cargo_05',
  'model_y_14',
  'hubless_09',
  'velomobile_10',
  'road_aero_13',
  'rtrike_08',
  'cargo_front_11',
  'tandem_12',
];

/** Additional studio models. */
export const SECONDARY_MODEL_ORDER: BikeModelId[] = ['rtrike_07'];

export const MODEL_ORDER: BikeModelId[] = [...PRIMARY_MODEL_ORDER, ...SECONDARY_MODEL_ORDER];

/** Maps legacy URL query slugs to white-labeled active model IDs. */
export const LEGACY_MODEL_ALIASES: Record<string, BikeModelId> = {
  wheel: 'wheel_00',
  hub: 'wheel_00',
  t73: 'scrambler_01',
  model_t: 'scrambler_01',
  s7: 'scrambler_01',
  moped_03: 'scrambler_01',
  mt1: 'scrambler_01',
  pitbike_04: 'scrambler_01',
  bigniu: 'cruiser_02',
  cruiser: 'cruiser_02',
  model_h: 'cruiser_02',
  aww: 'cargo_05',
  utility: 'cargo_05',
  av_trike: 'rtrike_06',
  model_o: 'rtrike_06',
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
  aero_beam: 'road_aero_13',
  road_aero: 'road_aero_13',
  tt_beam: 'road_aero_13',
  model_y: 'model_y_14',
  aeromobile: 'model_y_14',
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

export type ModelPowerClass =
  | 'non_electric'
  | 'ebike_48v'
  | 'emoto_400v'
  | 'standalone_hub';

export const MODEL_POWER_CLASS: Record<BikeModelId, ModelPowerClass> = {
  wheel_00: 'standalone_hub',
  scrambler_01: 'ebike_48v',
  cruiser_02: 'ebike_48v',
  cargo_05: 'ebike_48v',
  rtrike_06: 'ebike_48v',
  rtrike_07: 'non_electric',
  rtrike_08: 'non_electric',
  hubless_09: 'emoto_400v',
  velomobile_10: 'emoto_400v',
  cargo_front_11: 'non_electric',
  tandem_12: 'non_electric',
  road_aero_13: 'non_electric',
  model_y_14: 'ebike_48v',
};

const CLASSIC_MODEL_META_OVERRIDES: Partial<Record<BikeModelId, Partial<BikeModelMeta>>> = {
  cruiser_02: {
    shortName: 'Model H — Classic Pedal Chopper',
    subtitle: 'Long-Rake Red Fat-Tire Human-Powered Cruiser',
    batPct: 0,
    mode: 'PEDAL',
    maxSpeed: 20.0,
    fullTitle: 'Full Assembly (Model H — Classic Pedal)',
    specs: {
      motorWatts: 0,
      batteryWh: 0,
      tireSpec: '20 x 4.0" Street Wire',
      frameType: 'Hydroformed Cruiser',
    },
  },
};

export function isClassicNonElectricModel(
  modelId: BikeModelId,
  collectionView?: StudioCollectionView
): boolean {
  if (collectionView === 'classics') {
    return (
      modelId === 'road_aero_13' ||
      modelId === 'rtrike_08' ||
      modelId === 'cargo_front_11' ||
      modelId === 'tandem_12' ||
      modelId === 'rtrike_07' ||
      modelId === 'cruiser_02'
    );
  }
  return MODEL_POWER_CLASS[modelId] === 'non_electric';
}

export function getEffectiveModelMeta(
  modelId: BikeModelId,
  collectionView?: StudioCollectionView
): BikeModelMeta {
  const base = MODEL_META[modelId];
  const classic = isClassicNonElectricModel(modelId, collectionView);
  if (!classic) return base;
  const override = CLASSIC_MODEL_META_OVERRIDES[modelId];
  if (!override) return base;
  return {
    ...base,
    ...override,
    specs: override.specs ? { ...override.specs } : { ...base.specs },
  };
}

export function getEffectivePowerClass(
  modelId: BikeModelId,
  cruiserPowerMode: 'pedal' | 'electric' = 'electric'
): ModelPowerClass {
  if (modelId === 'cruiser_02' && cruiserPowerMode === 'pedal') {
    return 'non_electric';
  }
  return MODEL_POWER_CLASS[modelId];
}
