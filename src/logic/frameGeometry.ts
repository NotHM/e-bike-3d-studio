import type { BikeModelId } from '../types/studio';
import {
  applyFitAdjustments,
  DEFAULT_FIT_ADJUSTMENTS,
  DEFAULT_RIDER_MEASUREMENTS,
  evaluateRiderFit,
  solveRiderPose,
  type BikeErgonomicSpec,
  type FitAdjustments,
  type RiderMeasurements,
  type Vec3,
} from './riderErgonomics';

export interface TubeSegmentSpec {
  id: string;
  label: string;
  category: 'main' | 'rear' | 'front' | 'cockpit' | 'cargo';
  a: Vec3;
  b: Vec3;
  /** True when mirrored left/right (displayed as "(each)" in cut-list) */
  pair?: boolean;
  /** Outer tube diameter in mm for blueprint cut-list */
  odMm?: number;
}

export interface BespokeBagSpec {
  label: string;
  mountStyle: 'frame_triangle' | 'rack_pannier' | 'step_through' | 'under_seat' | 'tank_saddle';
  /** Closed 2D XY polygon in world meters (side elevation profile inside open frame cavity) */
  polygonXY: Array<[number, number]>;
  /** Lateral thickness of bag in meters (centered on Z = 0, or offset via zCenter) */
  widthM: number;
  zCenterM?: number;
  /** Strap attachment points [x, y] in meters */
  strapAnchors: Array<[number, number]>;
}

export interface BikeFrameGeometrySpec {
  modelId: Exclude<BikeModelId, 'wheel_00'>;
  displayName: string;
  frontAxle: Vec3;
  rearAxle: Vec3;
  headTop: Vec3;
  headBot: Vec3;
  /** Primary bottom bracket or lower frame foot datum */
  bbDatum: Vec3;
  /** Seat-tube / post top anchor */
  seatTop: Vec3;
  /** Seat-tube lower junction */
  seatBot: Vec3;
  frontWheelR: number;
  rearWheelR: number;
  /** Half front track width in meters for reverse trikes (undefined for 2-wheelers) */
  frontTrackHalfM?: number;
  /** Lowest chassis/skid/BB ground clearance height in meters */
  groundClearanceM: number;
  /** Standover top-tube height in meters */
  standoverM: number;
  ergo: BikeErgonomicSpec;
  tubes: TubeSegmentSpec[];
  bespokeBag: BespokeBagSpec;
}

export interface ComputedTubeLength {
  id: string;
  label: string;
  category: TubeSegmentSpec['category'];
  lengthMm: number;
  pair: boolean;
  odMm?: number;
}

export interface FrameGeometryMetrics {
  modelId: Exclude<BikeModelId, 'wheel_00'>;
  wheelbaseMm: number;
  reachMm: number;
  stackMm: number;
  headTubeAngleDeg: number;
  headTubeLengthMm: number;
  seatHeightMm: number;
  seatTubeAngleDeg: number;
  bbHeightMm: number;
  bbDropMm: number;
  chainstayMm: number;
  trailMm: number;
  barWidthMm: number;
  frontTrackMm: number | null;
  standoverMm: number;
  groundClearanceMm: number;
  bespokeBagLiters: number;
  tubes: ComputedTubeLength[];
}

export interface MetricDelta {
  key: string;
  label: string;
  unit: string;
  baseline: number;
  current: number;
  delta: number;
}

export type PaintFinishId = 'matte' | 'satin' | 'gloss' | 'metallic';

export interface PaintShopConfig {
  presetId: string;
  frameHex: string;
  accentHex: string;
  saddleHex: string;
  finish: PaintFinishId;
}

export interface PaintShopPreset {
  id: string;
  name: string;
  config: PaintShopConfig;
}

export const PAINT_SHOP_PRESETS: PaintShopPreset[] = [
  {
    id: 'default',
    name: 'Factory OEM',
    config: {
      presetId: 'default',
      frameHex: '#16181d',
      accentHex: '#f97316',
      saddleHex: '#18181b',
      finish: 'satin',
    },
  },
  {
    id: 'raw_titanium',
    name: 'Raw Titanium',
    config: {
      presetId: 'raw_titanium',
      frameHex: '#8c96a4',
      accentHex: '#38bdf8',
      saddleHex: '#1c1917',
      finish: 'metallic',
    },
  },
  {
    id: 'racing_green',
    name: 'British Racing Green',
    config: {
      presetId: 'racing_green',
      frameHex: '#14452f',
      accentHex: '#d97706',
      saddleHex: '#5c3317',
      finish: 'gloss',
    },
  },
  {
    id: 'crimson_candy',
    name: 'Crimson Anodized',
    config: {
      presetId: 'crimson_candy',
      frameHex: '#b91c1c',
      accentHex: '#f59e0b',
      saddleHex: '#18181b',
      finish: 'gloss',
    },
  },
  {
    id: 'cobalt_ev',
    name: 'Cobalt Electric',
    config: {
      presetId: 'cobalt_ev',
      frameHex: '#1d4ed8',
      accentHex: '#22d3ee',
      saddleHex: '#1e293b',
      finish: 'metallic',
    },
  },
  {
    id: 'desert_sand',
    name: 'Desert Expedition',
    config: {
      presetId: 'desert_sand',
      frameHex: '#a68a64',
      accentHex: '#ea580c',
      saddleHex: '#451a03',
      finish: 'matte',
    },
  },
  {
    id: 'acid_lime',
    name: 'Acid Track Lime',
    config: {
      presetId: 'acid_lime',
      frameHex: '#65a30d',
      accentHex: '#facc15',
      saddleHex: '#18181b',
      finish: 'gloss',
    },
  },
];

export const DEFAULT_PAINT_CONFIG: PaintShopConfig = { ...PAINT_SHOP_PRESETS[0].config };

/**
 * Authoritative parametric frame, ergonomics, tube cut-list, and bespoke bag specs
 * synchronized directly with the 9 Three.js bike & reverse-trike builders.
 */
export const BIKE_FRAME_SPECS: Record<Exclude<BikeModelId, 'wheel_00'>, BikeFrameGeometrySpec> = {
  scrambler_01: {
    modelId: 'scrambler_01',
    displayName: 'Model T — Trail Scrambler',
    frontAxle: [0.62, 0.33, 0],
    rearAxle: [-0.62, 0.33, 0],
    headTop: [0.36, 0.96, 0],
    headBot: [0.43, 0.74, 0],
    bbDatum: [-0.18, 0.33, 0],
    seatTop: [-0.26, 0.81, 0],
    seatBot: [-0.26, 0.33, 0],
    frontWheelR: 0.33,
    rearWheelR: 0.33,
    groundClearanceM: 0.28,
    standoverM: 0.83,
    ergo: {
      modelId: 'scrambler_01',
      postureStyle: 'upright',
      seatAnchor: [-0.36, 0.94, 0],
      barGripLeft: [0.27, 1.24, -0.29],
      barGripRight: [0.27, 1.24, 0.29],
      barClamp: [0.35, 1.01, 0],
      footMode: 'pedals',
      bbPos: [-0.18, 0.33, 0],
      crankRadius: 0.153,
      pedalHalfZ: 0.168,
      passengerSeatAnchor: [-0.72, 0.96, 0],
      passengerPegLeft: [-0.54, 0.34, -0.15],
      passengerPegRight: [-0.54, 0.34, 0.15],
    },
    tubes: [
      { id: 'head', label: 'Head tube', category: 'main', a: [0.36, 0.96, 0], b: [0.43, 0.74, 0], odMm: 54 },
      { id: 'top_rail', label: 'Top cradle rail', category: 'main', a: [0.24, 0.82, 0.096], b: [-0.74, 0.81, 0.096], pair: true, odMm: 32 },
      { id: 'down_tube', label: 'Front downtube', category: 'main', a: [0.41, 0.77, 0.035], b: [0.22, 0.34, 0.096], pair: true, odMm: 32 },
      { id: 'lower_cradle', label: 'Lower cradle rail', category: 'main', a: [0.22, 0.34, 0.096], b: [-0.26, 0.33, 0.096], pair: true, odMm: 32 },
      { id: 'seat_post', label: 'Vertical cradle mast', category: 'main', a: [-0.26, 0.33, 0.096], b: [-0.26, 0.81, 0.096], pair: true, odMm: 32 },
      { id: 'mid_brace', label: 'Battery tray rail', category: 'main', a: [0.29, 0.56, 0.096], b: [-0.26, 0.56, 0.096], pair: true, odMm: 28 },
      { id: 'swingarm', label: 'Swingarm chainstay', category: 'rear', a: [-0.26, 0.34, 0.1], b: [-0.62, 0.33, 0.114], pair: true, odMm: 30 },
      { id: 'fork_leg', label: 'Fork stanchion + slider', category: 'front', a: [0.38, 1.0, 0.104], b: [0.62, 0.33, 0.104], pair: true, odMm: 38 },
      { id: 'handlebar', label: 'Handlebar span', category: 'cockpit', a: [0.27, 1.24, -0.36], b: [0.27, 1.24, 0.36], odMm: 28 },
    ],
    bespokeBag: {
      label: 'Scrambler Under-Bench Frame Pack',
      mountStyle: 'frame_triangle',
      polygonXY: [
        [-0.24, 0.58],
        [-0.24, 0.79],
        [-0.56, 0.79],
        [-0.52, 0.62],
      ],
      widthM: 0.145,
      strapAnchors: [
        [-0.25, 0.79],
        [-0.45, 0.79],
        [-0.25, 0.65],
      ],
    },
  },

  cruiser_02: {
    modelId: 'cruiser_02',
    displayName: 'Model H — Fat-Tire Chopper',
    frontAxle: [0.76, 0.33, 0],
    rearAxle: [-0.66, 0.32, 0],
    headTop: [0.34, 0.97, 0],
    headBot: [0.43, 0.77, 0],
    bbDatum: [-0.01, 0.26, 0],
    seatTop: [-0.24, 0.68, 0],
    seatBot: [-0.24, 0.25, 0],
    frontWheelR: 0.33,
    rearWheelR: 0.32,
    groundClearanceM: 0.21,
    standoverM: 0.72,
    ergo: {
      modelId: 'cruiser_02',
      postureStyle: 'cruiser',
      seatAnchor: [-0.45, 0.735, 0],
      backrestTop: [-1.06, 1.32, 0],
      barGripLeft: [0.08, 1.24, -0.32],
      barGripRight: [0.08, 1.24, 0.32],
      barClamp: [0.35, 1.0, 0],
      footMode: 'pedals',
      bbPos: [-0.01, 0.26, 0],
      crankRadius: 0.1395,
      pedalHalfZ: 0.168,
      passengerSeatAnchor: [-0.84, 0.78, 0],
      passengerPegLeft: [-0.65, 0.34, -0.15],
      passengerPegRight: [-0.65, 0.34, 0.15],
    },
    tubes: [
      { id: 'head', label: 'Raked head tube', category: 'main', a: [0.34, 0.97, 0], b: [0.43, 0.77, 0], odMm: 60 },
      { id: 'down_tube', label: 'Curved downtube spine', category: 'main', a: [0.41, 0.82, 0], b: [0.24, 0.24, 0], odMm: 60 },
      { id: 'lower_keel', label: 'Lower keel tube', category: 'main', a: [0.24, 0.24, 0], b: [-0.28, 0.24, 0], odMm: 60 },
      { id: 'backbone', label: 'Sweeping backbone rail', category: 'main', a: [0.37, 0.86, 0.03], b: [-0.64, 0.692, 0.088], pair: true, odMm: 34 },
      { id: 'seat_mast', label: 'Seat mast vertical', category: 'main', a: [-0.24, 0.25, 0.088], b: [-0.24, 0.68, 0.088], pair: true, odMm: 30 },
      { id: 'swingarm', label: 'Curved swingarm', category: 'rear', a: [-0.26, 0.25, 0.1], b: [-0.66, 0.32, 0.114], pair: true, odMm: 32 },
      { id: 'fork_leg', label: 'Long-rake chopper fork', category: 'front', a: [0.36, 0.99, 0.104], b: [0.76, 0.33, 0.104], pair: true, odMm: 38 },
      { id: 'handlebar', label: 'Ape-hanger bar span', category: 'cockpit', a: [0.08, 1.24, -0.38], b: [0.08, 1.24, 0.38], odMm: 28 },
    ],
    bespokeBag: {
      label: 'Open-Cradle Cruiser Frame Bag',
      mountStyle: 'frame_triangle',
      polygonXY: [
        [0.31, 0.68],
        [0.24, 0.3],
        [-0.21, 0.29],
        [-0.21, 0.64],
        [0.08, 0.7],
      ],
      widthM: 0.135,
      strapAnchors: [
        [0.18, 0.72],
        [-0.08, 0.69],
        [0.26, 0.44],
        [-0.22, 0.46],
        [0.02, 0.26],
      ],
    },
  },

  cargo_05: {
    modelId: 'cargo_05',
    displayName: 'Utility Cargo — Step-Through Keel',
    frontAxle: [0.68, 0.305, 0],
    rearAxle: [-0.68, 0.305, 0],
    headTop: [0.415, 0.92, 0],
    headBot: [0.505, 0.68, 0],
    bbDatum: [0.06, 0.265, 0],
    seatTop: [-0.31, 0.72, 0],
    seatBot: [-0.25, 0.31, 0],
    frontWheelR: 0.305,
    rearWheelR: 0.305,
    groundClearanceM: 0.195,
    standoverM: 0.455,
    ergo: {
      modelId: 'cargo_05',
      postureStyle: 'upright',
      seatAnchor: [-0.31, 0.775, 0],
      barGripLeft: [0.255, 1.055, -0.32],
      barGripRight: [0.255, 1.055, 0.32],
      barClamp: [0.395, 0.965, 0],
      footMode: 'pegs',
      pegLeft: [0.06, 0.265, -0.165],
      pegRight: [0.06, 0.265, 0.165],
      passengerSeatAnchor: [-0.68, 0.765, 0],
      passengerPegLeft: [-0.44, 0.315, -0.168],
      passengerPegRight: [-0.44, 0.315, 0.168],
    },
    tubes: [
      { id: 'head', label: 'Head tube', category: 'main', a: [0.415, 0.92, 0], b: [0.505, 0.68, 0], odMm: 56 },
      { id: 'keel_pan', label: 'Hydroformed keel spine', category: 'cargo', a: [0.34, 0.3, 0], b: [-0.26, 0.3, 0], odMm: 78 },
      { id: 'step_down', label: 'Step-through downtube', category: 'main', a: [0.48, 0.72, 0], b: [0.32, 0.31, 0], odMm: 58 },
      { id: 'seat_mast', label: 'Seat mast tower', category: 'main', a: [-0.25, 0.31, 0], b: [-0.31, 0.72, 0], odMm: 52 },
      { id: 'swingarm', label: 'Rear dual swingarm', category: 'rear', a: [-0.26, 0.305, 0.1], b: [-0.68, 0.305, 0.114], pair: true, odMm: 32 },
      { id: 'fork_leg', label: 'Dual-crown fork leg', category: 'front', a: [0.425, 0.91, 0.098], b: [0.68, 0.305, 0.098], pair: true, odMm: 38 },
      { id: 'handlebar', label: 'Swept cargo bar span', category: 'cockpit', a: [0.255, 1.055, -0.36], b: [0.255, 1.055, 0.36], odMm: 28 },
    ],
    bespokeBag: {
      label: 'Step-Through Waterproof Keel Tote',
      mountStyle: 'step_through',
      polygonXY: [
        [0.24, 0.43],
        [0.24, 0.66],
        [-0.1, 0.66],
        [-0.1, 0.43],
      ],
      widthM: 0.21,
      strapAnchors: [
        [0.19, 0.43],
        [-0.145, 0.43],
        [0.02, 0.43],
      ],
    },
  },

  rtrike_06: {
    modelId: 'rtrike_06',
    displayName: 'Model O — Electric Tadpole Trike',
    frontAxle: [0.84, 0.27, 0],
    rearAxle: [-0.8, 0.34, 0],
    headTop: [0.3, 0.77, 0],
    headBot: [0.33, 0.6, 0],
    bbDatum: [0.08, 0.23, 0],
    seatTop: [-0.4, 0.66, 0],
    seatBot: [-0.24, 0.27, 0],
    frontWheelR: 0.27,
    rearWheelR: 0.34,
    frontTrackHalfM: 0.455,
    groundClearanceM: 0.2,
    standoverM: 0.69,
    ergo: {
      modelId: 'rtrike_06',
      postureStyle: 'cruiser',
      seatAnchor: [-0.41, 0.69, 0],
      barGripLeft: [0.02, 0.98, -0.305],
      barGripRight: [0.02, 0.98, 0.305],
      barClamp: [0.275, 0.955, 0],
      footMode: 'pegs',
      pegLeft: [0.08, 0.23, -0.165],
      pegRight: [0.08, 0.23, 0.165],
      passengerSeatAnchor: [-0.82, 0.79, 0],
      passengerPegLeft: [-0.569, 0.302, -0.15],
      passengerPegRight: [-0.569, 0.302, 0.15],
    },
    tubes: [
      { id: 'head', label: 'Steering column tower', category: 'main', a: [0.3, 0.77, 0], b: [0.33, 0.6, 0], odMm: 50 },
      { id: 'fwd_upper_boom', label: 'Forward upper boom', category: 'front', a: [0.3, 0.73, 0.032], b: [0.82, 0.33, 0.055], pair: true, odMm: 32 },
      { id: 'fwd_lower_boom', label: 'Forward lower boom', category: 'front', a: [0.32, 0.62, 0.032], b: [0.82, 0.24, 0.055], pair: true, odMm: 30 },
      { id: 'top_arch', label: 'Sweeping cruiser arch', category: 'main', a: [0.3, 0.74, 0.032], b: [-0.8, 0.34, 0.114], pair: true, odMm: 32 },
      { id: 'lower_cradle', label: 'BB cradle chainstay', category: 'rear', a: [0.08, 0.23, 0.06], b: [-0.8, 0.34, 0.114], pair: true, odMm: 32 },
      { id: 'a_arm', label: 'Front wishbone A-arm', category: 'front', a: [0.84, 0.27, 0.06], b: [0.84, 0.27, 0.35], pair: true, odMm: 22 },
      { id: 'handlebar', label: 'Swept cruiser bar span', category: 'cockpit', a: [0.02, 0.98, -0.35], b: [0.02, 0.98, 0.35], odMm: 27 },
    ],
    bespokeBag: {
      label: 'Tadpole Forward Boom Frame Pack',
      mountStyle: 'frame_triangle',
      polygonXY: [
        [0.34, 0.66],
        [0.72, 0.36],
        [0.72, 0.28],
        [0.34, 0.56],
      ],
      widthM: 0.095,
      strapAnchors: [
        [0.44, 0.6],
        [0.64, 0.44],
        [0.52, 0.44],
      ],
    },
  },

  rtrike_07: {
    modelId: 'rtrike_07',
    displayName: 'Model 07 — Trail Reverse Trike',
    frontAxle: [0.64, 0.32, 0],
    rearAxle: [-0.68, 0.32, 0],
    headTop: [0.42, 0.94, 0],
    headBot: [0.48, 0.24, 0],
    bbDatum: [-0.18, 0.33, 0],
    seatTop: [-0.28, 0.76, 0],
    seatBot: [-0.18, 0.33, 0],
    frontWheelR: 0.32,
    rearWheelR: 0.32,
    frontTrackHalfM: 0.49,
    groundClearanceM: 0.24,
    standoverM: 0.72,
    ergo: {
      modelId: 'rtrike_07',
      postureStyle: 'upright',
      seatAnchor: [-0.34, 0.81, 0],
      barGripLeft: [0.24, 1.06, -0.31],
      barGripRight: [0.24, 1.06, 0.31],
      barClamp: [0.42, 0.95, 0],
      footMode: 'pedals',
      bbPos: [-0.18, 0.33, 0],
      crankRadius: 0.153,
      pedalHalfZ: 0.168,
      passengerSeatAnchor: [-0.68, 0.84, 0],
      passengerPegLeft: [-0.46, 0.34, -0.15],
      passengerPegRight: [-0.46, 0.34, 0.15],
    },
    tubes: [
      { id: 'head', label: 'Vertical headstock tower', category: 'main', a: [0.42, 0.94, 0], b: [0.48, 0.24, 0], odMm: 52 },
      { id: 'top_backbone', label: 'Upper trail backbone', category: 'main', a: [0.44, 0.72, 0.034], b: [-0.24, 0.64, 0.055], pair: true, odMm: 32 },
      { id: 'lower_backbone', label: 'Lower trail backbone', category: 'main', a: [0.46, 0.5, 0.034], b: [-0.18, 0.33, 0.055], pair: true, odMm: 32 },
      { id: 'seat_tube', label: 'Seatpost mast', category: 'main', a: [-0.18, 0.33, 0], b: [-0.28, 0.76, 0], odMm: 42 },
      { id: 'swingarm', label: 'Rear trail swingarm', category: 'rear', a: [-0.18, 0.33, 0.08], b: [-0.68, 0.32, 0.104], pair: true, odMm: 30 },
      { id: 'a_arm', label: 'Front dual A-arm', category: 'front', a: [0.58, 0.32, 0.064], b: [0.64, 0.32, 0.385], pair: true, odMm: 22 },
      { id: 'handlebar', label: 'MTB riser bar span', category: 'cockpit', a: [0.24, 1.06, -0.373], b: [0.24, 1.06, 0.373], odMm: 28 },
    ],
    bespokeBag: {
      label: 'Trail Backbone Triangle Pack',
      mountStyle: 'frame_triangle',
      polygonXY: [
        [0.4, 0.69],
        [0.41, 0.53],
        [-0.14, 0.38],
        [-0.2, 0.62],
      ],
      widthM: 0.1,
      strapAnchors: [
        [0.24, 0.68],
        [-0.08, 0.65],
        [0.14, 0.44],
      ],
    },
  },

  rtrike_08: {
    modelId: 'rtrike_08',
    displayName: '05 Chill Ride — Folding Recumbent',
    frontAxle: [0.36, 0.26, 0],
    rearAxle: [-0.78, 0.33, 0],
    headTop: [0.36, 0.32, 0.345],
    headBot: [0.38, 0.2, 0.345],
    bbDatum: [0.56, 0.38, 0],
    seatTop: [-0.48, 0.78, 0],
    seatBot: [-0.14, 0.29, 0],
    frontWheelR: 0.26,
    rearWheelR: 0.33,
    frontTrackHalfM: 0.445,
    groundClearanceM: 0.18,
    standoverM: 0.34,
    ergo: {
      modelId: 'rtrike_08',
      postureStyle: 'recumbent',
      seatAnchor: [-0.17, 0.365, 0],
      backrestTop: [-0.45, 0.775, 0],
      barGripLeft: [0.015, 0.55, -0.268],
      barGripRight: [0.015, 0.55, 0.268],
      barClamp: [0.02, 0.3, 0],
      footMode: 'pedals',
      bbPos: [0.56, 0.38, 0],
      crankRadius: 0.1395,
      pedalHalfZ: 0.145,
      boomSlope: 0.375,
      passengerSeatAnchor: [-0.78, 0.395, 0],
      passengerBackrestTop: [-1.06, 0.805, 0],
      passengerGripLeft: [-0.71, 0.52, -0.21],
      passengerGripRight: [-0.71, 0.52, 0.21],
      passengerPegLeft: [-0.16, 0.33, -0.175],
      passengerPegRight: [-0.16, 0.33, 0.175],
    },
    tubes: [
      { id: 'main_spine', label: 'Hydroformed main spine', category: 'main', a: [0.48, 0.345, 0], b: [-0.32, 0.34, 0], odMm: 54 },
      { id: 'front_boom', label: 'Telescoping crank boom', category: 'front', a: [0.44, 0.335, 0], b: [0.56, 0.38, 0], odMm: 48 },
      { id: 'crossbeam', label: 'Front axle crossbeam', category: 'front', a: [0.36, 0.29, -0.345], b: [0.36, 0.29, 0.345], odMm: 46 },
      { id: 'seat_frame', label: 'Reclined seat rail', category: 'main', a: [-0.14, 0.29, 0.135], b: [-0.48, 0.78, 0.118], pair: true, odMm: 22 },
      { id: 'rear_stay_low', label: 'Rear lower stay', category: 'rear', a: [-0.32, 0.34, 0.072], b: [-0.78, 0.33, 0.108], pair: true, odMm: 32 },
      { id: 'rear_stay_up', label: 'Rear seatstay', category: 'rear', a: [-0.42, 0.56, 0.055], b: [-0.78, 0.33, 0.108], pair: true, odMm: 26 },
      { id: 'steering_stick', label: 'Side-stick steering span', category: 'cockpit', a: [0.026, 0.56, -0.268], b: [0.026, 0.56, 0.268], odMm: 24 },
    ],
    bespokeBag: {
      label: 'Recumbent Behind-Seat Touring Pack',
      mountStyle: 'under_seat',
      polygonXY: [
        [-0.36, 0.42],
        [-0.5, 0.68],
        [-0.64, 0.62],
        [-0.52, 0.38],
      ],
      widthM: 0.22,
      strapAnchors: [
        [-0.44, 0.66],
        [-0.4, 0.48],
        [-0.52, 0.4],
      ],
    },
  },

  hubless_09: {
    modelId: 'hubless_09',
    displayName: '04 Hubless Moto — Direct-Drive Donut',
    frontAxle: [0.79, 0.31, 0],
    rearAxle: [-0.74, 0.34, 0],
    headTop: [0.515, 0.855, 0],
    headBot: [0.605, 0.655, 0],
    bbDatum: [-0.21, 0.275, 0],
    seatTop: [-0.25, 0.8, 0],
    seatBot: [-0.21, 0.275, 0],
    frontWheelR: 0.31,
    rearWheelR: 0.34,
    groundClearanceM: 0.18,
    standoverM: 0.79,
    ergo: {
      modelId: 'hubless_09',
      postureStyle: 'sport',
      seatAnchor: [-0.25, 0.815, 0],
      barGripLeft: [0.405, 0.965, -0.32],
      barGripRight: [0.405, 0.965, 0.32],
      barClamp: [0.44, 0.95, 0],
      footMode: 'pegs',
      pegLeft: [-0.21, 0.275, -0.205],
      pegRight: [-0.21, 0.275, 0.205],
      batteryRearX: -0.2,
      batteryMaxY: 0.369,
      batteryHalfZ: 0.128,
      passengerSeatAnchor: [-0.56, 0.89, 0],
      passengerPegLeft: [-0.46, 0.34, -0.17],
      passengerPegRight: [-0.46, 0.34, 0.17],
    },
    tubes: [
      { id: 'head', label: 'Steering head tube', category: 'main', a: [0.515, 0.855, 0], b: [0.605, 0.655, 0], odMm: 64 },
      { id: 'neck_upper', label: 'Upper neck gusset', category: 'main', a: [0.34, 0.78, 0], b: [0.535, 0.81, 0], odMm: 52 },
      { id: 'neck_lower', label: 'Lower neck brace', category: 'main', a: [0.4, 0.6, 0], b: [0.58, 0.69, 0], odMm: 56 },
      { id: 'monocoque', label: 'Battery monocoque spine', category: 'main', a: [0.42, 0.56, 0], b: [-0.34, 0.46, 0], odMm: 280 },
      { id: 'swingarm', label: 'Billet hubless swingarm', category: 'rear', a: [-0.36, 0.35, 0.12], b: [-0.74, 0.34, 0.13], pair: true, odMm: 46 },
      { id: 'usd_fork', label: 'Inverted sport fork leg', category: 'front', a: [0.53, 0.88, 0.1], b: [0.79, 0.31, 0.1], pair: true, odMm: 46 },
      { id: 'handlebar', label: 'Streetfighter bar span', category: 'cockpit', a: [0.405, 0.965, -0.385], b: [0.405, 0.965, 0.385], odMm: 28 },
    ],
    bespokeBag: {
      label: 'Aero Magnetic Tank Saddle Pack',
      mountStyle: 'tank_saddle',
      polygonXY: [
        [0.02, 0.82],
        [0.34, 0.84],
        [0.3, 0.96],
        [0.06, 0.94],
      ],
      widthM: 0.21,
      strapAnchors: [
        [0.08, 0.82],
        [0.28, 0.84],
      ],
    },
  },

  velomobile_10: {
    modelId: 'velomobile_10',
    displayName: 'Hubless Velomobile — Recumbent Aero',
    frontAxle: [0.66, 0.26, 0],
    rearAxle: [-0.74, 0.3, 0],
    headTop: [0.66, 0.34, 0],
    headBot: [0.66, 0.2, 0],
    bbDatum: [0.62, 0.26, 0],
    seatTop: [-0.28, 0.68, 0],
    seatBot: [-0.14, 0.21, 0],
    frontWheelR: 0.26,
    rearWheelR: 0.3,
    frontTrackHalfM: 0.41,
    groundClearanceM: 0.15,
    standoverM: 0.44,
    ergo: {
      modelId: 'velomobile_10',
      postureStyle: 'recumbent',
      seatAnchor: [-0.04, 0.34, 0],
      backrestTop: [-0.42, 0.58, 0],
      barGripLeft: [0.06, 0.455, -0.165],
      barGripRight: [0.06, 0.455, 0.165],
      barClamp: [0.08, 0.23, 0],
      footMode: 'pegs',
      pegLeft: [0.62, 0.26, -0.14],
      pegRight: [0.62, 0.26, 0.14],
      passengerSeatAnchor: [-0.52, 0.385, 0],
      passengerBackrestTop: [-0.9, 0.625, 0],
      passengerGripLeft: [-0.38, 0.44, -0.155],
      passengerGripRight: [-0.38, 0.44, 0.155],
      passengerPegLeft: [-0.24, 0.28, -0.14],
      passengerPegRight: [-0.24, 0.28, 0.14],
      canopyCrownY: 0.996,
      passengerCanopyCrownY: 1.045,
    },
    tubes: [
      { id: 'keel_spine', label: 'Carbon-alloy floor keel', category: 'main', a: [0.88, 0.18, 0], b: [-0.4, 0.2, 0], odMm: 140 },
      { id: 'a_arm_upper', label: 'Front upper A-arm', category: 'front', a: [0.66, 0.34, 0.16], b: [0.66, 0.33, 0.355], pair: true, odMm: 20 },
      { id: 'a_arm_lower', label: 'Front lower A-arm', category: 'front', a: [0.66, 0.2, 0.16], b: [0.66, 0.21, 0.355], pair: true, odMm: 22 },
      { id: 'roll_hoop', label: 'Cockpit roll hoop', category: 'main', a: [-0.26, 0.21, 0.18], b: [-0.28, 0.68, 0.14], pair: true, odMm: 28 },
      { id: 'swingarm', label: 'Hubless billet swingarm', category: 'rear', a: [-0.36, 0.26, 0.125], b: [-0.56, 0.3, 0.132], pair: true, odMm: 40 },
      { id: 'uss_bars', label: 'USS cockpit handles', category: 'cockpit', a: [0.06, 0.5, -0.21], b: [0.06, 0.5, 0.21], odMm: 24 },
    ],
    bespokeBag: {
      label: 'Tail Aero Storage Pod',
      mountStyle: 'under_seat',
      polygonXY: [
        [-0.34, 0.44],
        [-0.34, 0.68],
        [-0.66, 0.64],
        [-0.62, 0.46],
      ],
      widthM: 0.22,
      strapAnchors: [
        [-0.38, 0.66],
        [-0.6, 0.62],
      ],
    },
  },

  cargo_front_11: {
    modelId: 'cargo_front_11',
    displayName: 'Long-John Cargo — Front-Loader Pedal',
    frontAxle: [0.805, 0.255, 0],
    rearAxle: [-1.055, 0.345, 0],
    headTop: [-0.228, 0.828, 0],
    headBot: [-0.149, 0.57, 0],
    bbDatum: [-0.635, 0.285, 0],
    seatTop: [-0.802, 0.867, 0],
    seatBot: [-0.635, 0.285, 0],
    frontWheelR: 0.255,
    rearWheelR: 0.345,
    groundClearanceM: 0.26,
    standoverM: 0.76,
    ergo: {
      modelId: 'cargo_front_11',
      postureStyle: 'upright',
      seatAnchor: [-0.805, 0.895, 0],
      barGripLeft: [-0.265, 0.959, -0.265],
      barGripRight: [-0.265, 0.959, 0.265],
      barClamp: [-0.242, 0.885, 0],
      footMode: 'pedals',
      bbPos: [-0.635, 0.285, 0],
      crankRadius: 0.153,
      pedalHalfZ: 0.148,
    },
    tubes: [
      { id: 'top_tube', label: 'Top tube', category: 'main', a: [-0.769, 0.751, 0], b: [-0.21, 0.768, 0], odMm: 34 },
      { id: 'head', label: 'Head tube (steering mast)', category: 'main', a: [-0.228, 0.828, 0], b: [-0.149, 0.57, 0], odMm: 46 },
      { id: 'down_tube', label: 'Down tube', category: 'main', a: [-0.162, 0.612, 0], b: [-0.635, 0.285, 0], odMm: 40 },
      { id: 'seat_tube', label: 'Seat tube + mast', category: 'main', a: [-0.635, 0.285, 0], b: [-0.802, 0.867, 0], odMm: 34 },
      { id: 'chainstay', label: 'Chainstay', category: 'rear', a: [-0.635, 0.285, 0.032], b: [-1.055, 0.345, 0.068], pair: true, odMm: 22 },
      { id: 'seatstay', label: 'Seat stay', category: 'rear', a: [-0.769, 0.751, 0.018], b: [-1.055, 0.345, 0.068], pair: true, odMm: 18 },
      { id: 'cargo_root', label: 'Cargo rail root', category: 'cargo', a: [-0.635, 0.285, 0.03], b: [-0.115, 0.375, 0.195], pair: true, odMm: 28 },
      { id: 'cargo_lower', label: 'Cargo lower rail', category: 'cargo', a: [-0.115, 0.375, 0.195], b: [0.508, 0.365, 0.195], pair: true, odMm: 28 },
      { id: 'steer_brace', label: 'Steering column brace', category: 'cargo', a: [-0.175, 0.648, 0.024], b: [0.005, 0.374, 0.195], pair: true, odMm: 22 },
      { id: 'front_ht_support', label: 'Front head tube support', category: 'front', a: [0.508, 0.365, 0.195], b: [0.695, 0.5, 0.022], pair: true, odMm: 24 },
      { id: 'front_head', label: 'Front head tube', category: 'front', a: [0.68, 0.548, 0], b: [0.71, 0.45, 0], odMm: 44 },
      { id: 'handlebar', label: 'Riser bar span', category: 'cockpit', a: [-0.265, 0.96, -0.32], b: [-0.265, 0.96, 0.32], odMm: 25 },
    ],
    bespokeBag: {
      label: 'Long-John Slatted Deck Roll-Top Cargo Bag',
      mountStyle: 'step_through',
      polygonXY: [
        [-0.08, 0.39],
        [0.475, 0.38],
        [0.445, 0.68],
        [-0.06, 0.68],
      ],
      widthM: 0.36,
      strapAnchors: [
        [-0.04, 0.39],
        [0.21, 0.385],
        [0.45, 0.38],
      ],
    },
  },

  tandem_12: {
    modelId: 'tandem_12',
    displayName: 'Classic Tandem — Twin-Rider Pedal',
    frontAxle: [0.905, 0.345, 0],
    rearAxle: [-0.905, 0.345, 0],
    headTop: [0.654, 0.806, 0],
    headBot: [0.692, 0.681, 0],
    bbDatum: [0.265, 0.29, 0],
    seatTop: [0.097, 0.874, 0],
    seatBot: [0.265, 0.29, 0],
    frontWheelR: 0.345,
    rearWheelR: 0.345,
    groundClearanceM: 0.27,
    standoverM: 0.77,
    ergo: {
      modelId: 'tandem_12',
      postureStyle: 'sport',
      seatAnchor: [0.092, 0.895, 0],
      barGripLeft: [0.576, 0.912, -0.28],
      barGripRight: [0.576, 0.912, 0.28],
      barClamp: [0.628, 0.892, 0],
      footMode: 'pedals',
      bbPos: [0.265, 0.29, 0],
      crankRadius: 0.1305,
      pedalHalfZ: 0.155,
      passengerSeatAnchor: [-0.658, 0.895, 0],
      passengerPegLeft: [-0.485, 0.29, -0.155],
      passengerPegRight: [-0.485, 0.29, 0.155],
    },
    tubes: [
      { id: 'head', label: 'Head tube (73°)', category: 'main', a: [0.654, 0.806, 0], b: [0.692, 0.681, 0], odMm: 46 },
      { id: 'top_tube_fwd', label: 'Captain top tube', category: 'main', a: [0.665, 0.77, 0], b: [0.128, 0.769, 0], odMm: 34 },
      { id: 'top_tube_rear', label: 'Stoker top tube', category: 'main', a: [0.128, 0.769, 0], b: [-0.622, 0.768, 0], odMm: 34 },
      { id: 'down_tube', label: 'Captain down tube', category: 'main', a: [0.684, 0.706, 0], b: [0.265, 0.29, 0], odMm: 40 },
      { id: 'boom_tube', label: 'Tandem bottom boom tube', category: 'main', a: [0.265, 0.29, 0], b: [-0.485, 0.29, 0], odMm: 44 },
      { id: 'captain_seat', label: 'Captain seat tube + mast', category: 'main', a: [0.265, 0.29, 0], b: [0.097, 0.874, 0], odMm: 34 },
      { id: 'stoker_seat', label: 'Stoker seat tube + mast', category: 'main', a: [-0.485, 0.29, 0], b: [-0.653, 0.874, 0], odMm: 34 },
      { id: 'chainstay', label: 'Rear chainstay', category: 'rear', a: [-0.485, 0.29, 0.032], b: [-0.905, 0.345, 0.068], pair: true, odMm: 22 },
      { id: 'seatstay', label: 'Rear seat stay', category: 'rear', a: [-0.622, 0.768, 0.018], b: [-0.905, 0.345, 0.068], pair: true, odMm: 18 },
      { id: 'fork_blade', label: 'Carbon aero fork blade', category: 'front', a: [0.692, 0.681, 0.05], b: [0.905, 0.345, 0.05], pair: true, odMm: 32 },
      { id: 'handlebar', label: 'Captain bar span', category: 'cockpit', a: [0.576, 0.912, -0.28], b: [0.576, 0.912, 0.28], odMm: 26 },
    ],
    bespokeBag: {
      label: 'Tandem Mid-Bay Long-Distance Frame Bag',
      mountStyle: 'frame_triangle',
      polygonXY: [
        [0.09, 0.73],
        [-0.58, 0.73],
        [-0.46, 0.33],
        [0.21, 0.33],
      ],
      widthM: 0.09,
      strapAnchors: [
        [-0.08, 0.75],
        [-0.44, 0.75],
        [-0.14, 0.31],
        [0.14, 0.52],
        [-0.52, 0.52],
      ],
    },
  },

  road_aero_13: {
    modelId: 'road_aero_13',
    displayName: 'Road Bike — Aero Carbon Beam TT',
    frontAxle: [0.505, 0.345, 0],
    rearAxle: [-0.505, 0.345, 0],
    headTop: [0.315, 0.798, 0],
    headBot: [0.344, 0.706, 0],
    bbDatum: [-0.095, 0.275, 0],
    seatTop: [-0.215, 0.838, 0],
    seatBot: [-0.095, 0.275, 0],
    frontWheelR: 0.345,
    rearWheelR: 0.345,
    groundClearanceM: 0.255,
    standoverM: 0.72,
    ergo: {
      modelId: 'road_aero_13',
      postureStyle: 'aero_tt',
      seatAnchor: [-0.223, 0.875, 0],
      padAnchorLeft: [0.37, 0.822, -0.104],
      padAnchorRight: [0.37, 0.822, 0.104],
      barGripLeft: [0.605, 0.876, -0.055],
      barGripRight: [0.605, 0.876, 0.055],
      barClamp: [0.415, 0.782, 0],
      footMode: 'pedals',
      bbPos: [-0.095, 0.275, 0],
      crankRadius: 0.165,
      pedalHalfZ: 0.148,
    },
    tubes: [
      { id: 'head', label: 'Bayonet head tube', category: 'main', a: [0.315, 0.798, 0], b: [0.344, 0.706, 0], odMm: 52 },
      { id: 'mono_beam', label: 'Cantilever monocoque beam', category: 'main', a: [0.325, 0.755, 0], b: [-0.215, 0.68, 0], odMm: 86 },
      { id: 'seat_tower', label: 'Kammback seat tower', category: 'main', a: [-0.095, 0.275, 0], b: [-0.215, 0.838, 0], odMm: 78 },
      { id: 'mono_stay', label: 'Dropped rear monostay', category: 'rear', a: [-0.095, 0.275, 0.032], b: [-0.505, 0.345, 0.065], pair: true, odMm: 28 },
      { id: 'fork_blade', label: 'Bladed carbon aero fork', category: 'front', a: [0.344, 0.706, 0.048], b: [0.505, 0.345, 0.048], pair: true, odMm: 36 },
      { id: 'handlebar', label: 'Aero basebar wing span', category: 'cockpit', a: [0.415, 0.782, -0.205], b: [0.415, 0.782, 0.205], odMm: 30 },
    ],
    bespokeBag: {
      label: 'Top-Tube Orange Aero Bento Pod',
      mountStyle: 'tank_saddle',
      polygonXY: [
        [0.02, 0.722],
        [0.295, 0.722],
        [0.285, 0.798],
        [0.06, 0.798],
      ],
      widthM: 0.072,
      strapAnchors: [
        [0.08, 0.722],
        [0.25, 0.722],
      ],
    },
  },

  model_y_14: {
    modelId: 'model_y_14',
    displayName: 'Model Y — Electric Aeromobile',
    frontAxle: [0.36, 0.26, 0],
    rearAxle: [-0.78, 0.33, 0],
    headTop: [0.36, 0.32, 0.345],
    headBot: [0.38, 0.2, 0.345],
    bbDatum: [0.56, 0.38, 0],
    seatTop: [-0.54, 0.615, 0],
    seatBot: [-0.15, 0.335, 0],
    frontWheelR: 0.26,
    rearWheelR: 0.33,
    frontTrackHalfM: 0.445,
    groundClearanceM: 0.145,
    standoverM: 0.34,
    ergo: {
      modelId: 'model_y_14',
      postureStyle: 'recumbent',
      seatAnchor: [-0.15, 0.335, 0],
      backrestTop: [-0.54, 0.615, 0],
      barGripLeft: [-0.045, 0.5, -0.215],
      barGripRight: [-0.045, 0.5, 0.215],
      barClamp: [-0.05, 0.285, 0],
      footMode: 'pedals',
      bbPos: [0.56, 0.38, 0],
      crankRadius: 0.1395,
      pedalHalfZ: 0.145,
      boomSlope: 0.375,
      passengerSeatAnchor: [-0.76, 0.365, 0],
      passengerBackrestTop: [-1.15, 0.645, 0],
      passengerGripLeft: [-0.71, 0.52, -0.195],
      passengerGripRight: [-0.71, 0.52, 0.195],
      passengerPegLeft: [-0.16, 0.33, -0.175],
      passengerPegRight: [-0.16, 0.33, 0.175],
      canopyCrownY: 1.03,
      passengerCanopyCrownY: 1.06,
    },
    tubes: [
      { id: 'main_spine', label: 'Shared hydroformed spine', category: 'main', a: [0.48, 0.345, 0], b: [-0.22, 0.285, 0], odMm: 54 },
      { id: 'front_boom', label: 'Telescoping crank boom', category: 'front', a: [0.44, 0.335, 0], b: [0.56, 0.38, 0], odMm: 48 },
      { id: 'crossbeam', label: 'Front axle crossbeam', category: 'front', a: [0.36, 0.29, -0.345], b: [0.36, 0.29, 0.345], odMm: 46 },
      { id: 'seat_frame', label: 'Aero-reclined seat rail', category: 'main', a: [-0.15, 0.335, 0.135], b: [-0.54, 0.615, 0.118], pair: true, odMm: 22 },
      { id: 'rear_stay_low', label: 'Rear lower stay', category: 'rear', a: [-0.22, 0.285, 0.072], b: [-0.78, 0.33, 0.108], pair: true, odMm: 32 },
      { id: 'steering_stick', label: 'Narrow USS steering span', category: 'cockpit', a: [-0.045, 0.5, -0.215], b: [-0.045, 0.5, 0.215], odMm: 24 },
    ],
    bespokeBag: {
      label: 'Model Y Kammback Aero Trunk Pack',
      mountStyle: 'under_seat',
      polygonXY: [
        [-0.56, 0.42],
        [-0.58, 0.69],
        [-0.96, 0.66],
        [-0.92, 0.42],
      ],
      widthM: 0.26,
      strapAnchors: [
        [-0.6, 0.66],
        [-0.88, 0.64],
      ],
    },
  },
};

function dist3Mm(a: Vec3, b: Vec3): number {
  return Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 10000) / 10;
}

function polygonAreaM2(pts: Array<[number, number]>): number {
  let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    acc += x0 * y1 - x1 * y0;
  }
  return Math.abs(acc) * 0.5;
}

export function computeBespokeBagLiters(bag: BespokeBagSpec): number {
  const volM3 = polygonAreaM2(bag.polygonXY) * bag.widthM;
  return Math.round(volM3 * 1000 * 10) / 10;
}

export function computeFrameMetrics(
  modelId: Exclude<BikeModelId, 'wheel_00'>,
  adjustments: FitAdjustments = DEFAULT_FIT_ADJUSTMENTS
): FrameGeometryMetrics {
  const spec = BIKE_FRAME_SPECS[modelId];
  const ergo = applyFitAdjustments(spec.ergo, adjustments);

  const wheelbaseMm = Math.round((spec.frontAxle[0] - spec.rearAxle[0]) * 1000);
  const reachMm = Math.round((spec.headTop[0] - spec.bbDatum[0]) * 1000 + adjustments.barReachMm);
  const stackMm = Math.round((spec.headTop[1] - spec.bbDatum[1]) * 1000 + adjustments.barRiseMm);

  const hdx = spec.headBot[0] - spec.headTop[0];
  const hdy = spec.headTop[1] - spec.headBot[1];
  const headTubeAngleDeg = Math.round(((Math.atan2(hdy, Math.max(0.001, hdx)) * 180) / Math.PI) * 10) / 10;
  const headTubeLengthMm = dist3Mm(spec.headTop, spec.headBot);

  const seatHeightMm = Math.round(ergo.seatAnchor[1] * 1000);
  const sdx = spec.seatBot[0] - spec.seatTop[0];
  const sdy = Math.max(0.01, spec.seatTop[1] - spec.seatBot[1]);
  const seatTubeAngleDeg = Math.round(((Math.atan2(sdy, Math.abs(sdx) + 1e-4) * 180) / Math.PI) * 10) / 10;

  const bbHeightMm = Math.round(spec.bbDatum[1] * 1000);
  const avgAxleY = (spec.frontAxle[1] + spec.rearAxle[1]) * 0.5;
  const bbDropMm = Math.round((avgAxleY - spec.bbDatum[1]) * 1000);
  const chainstayMm = Math.round(
    Math.hypot(spec.bbDatum[0] - spec.rearAxle[0], spec.bbDatum[1] - spec.rearAxle[1]) * 1000
  );

  // Mechanical trail along ground plane y = 0 from headtube axis intersection to front axle contact X
  const tGround = spec.headTop[1] / Math.max(0.001, spec.headTop[1] - spec.headBot[1]);
  const steerAxisGroundX = spec.headTop[0] + tGround * (spec.headBot[0] - spec.headTop[0]);
  const trailMm = Math.round((steerAxisGroundX - spec.frontAxle[0]) * 1000);

  const barWidthMm = Math.round((ergo.barGripRight[2] - ergo.barGripLeft[2]) * 1000 + 130);
  const frontTrackMm = spec.frontTrackHalfM ? Math.round(spec.frontTrackHalfM * 2000) : null;
  const standoverMm = Math.round(spec.standoverM * 1000);
  const groundClearanceMm = Math.round(spec.groundClearanceM * 1000);
  const bespokeBagLiters = computeBespokeBagLiters(spec.bespokeBag);

  const tubes: ComputedTubeLength[] = spec.tubes.map((t) => {
    let a = t.a;
    let b = t.b;
    if (t.id === 'handlebar') {
      const halfDelta = adjustments.barWidthMm / 2000;
      const dx = adjustments.barReachMm / 1000;
      const dy = adjustments.barRiseMm / 1000;
      a = [a[0] + dx, a[1] + dy, a[2] - halfDelta];
      b = [b[0] + dx, b[1] + dy, b[2] + halfDelta];
    }
    return {
      id: t.id,
      label: t.label,
      category: t.category,
      lengthMm: dist3Mm(a, b),
      pair: Boolean(t.pair),
      odMm: t.odMm,
    };
  });

  return {
    modelId,
    wheelbaseMm,
    reachMm,
    stackMm,
    headTubeAngleDeg,
    headTubeLengthMm,
    seatHeightMm,
    seatTubeAngleDeg,
    bbHeightMm,
    bbDropMm,
    chainstayMm,
    trailMm,
    barWidthMm,
    frontTrackMm,
    standoverMm,
    groundClearanceMm,
    bespokeBagLiters,
    tubes,
  };
}

export function diffFrameMetrics(
  baseline: FrameGeometryMetrics,
  current: FrameGeometryMetrics
): MetricDelta[] {
  const fields: Array<{ key: keyof FrameGeometryMetrics; label: string; unit: string }> = [
    { key: 'reachMm', label: 'Reach', unit: 'mm' },
    { key: 'stackMm', label: 'Stack', unit: 'mm' },
    { key: 'seatHeightMm', label: 'Seat height', unit: 'mm' },
    { key: 'barWidthMm', label: 'Bar width', unit: 'mm' },
    { key: 'wheelbaseMm', label: 'Wheelbase', unit: 'mm' },
    { key: 'headTubeAngleDeg', label: 'Head angle', unit: '°' },
    { key: 'trailMm', label: 'Trail', unit: 'mm' },
  ];
  return fields
    .map(({ key, label, unit }) => {
      const b = Number(baseline[key]);
      const c = Number(current[key]);
      const delta = Math.round((c - b) * 10) / 10;
      return { key: String(key), label, unit, baseline: b, current: c, delta };
    })
    .filter((d) => Math.abs(d.delta) > 0.05);
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates a downloadable, dimensioned 2D orthographic Workshop Blueprint SVG
 * with side elevation, wheels, frame tubes, rider skeleton overlay, CAD dimension arrows,
 * and a complete Tube Centerline Cut-List + Rider Fit specification table.
 */
export function generateWorkshopBlueprintSvg(
  modelId: Exclude<BikeModelId, 'wheel_00'>,
  measurements: RiderMeasurements = DEFAULT_RIDER_MEASUREMENTS,
  adjustments: FitAdjustments = DEFAULT_FIT_ADJUSTMENTS,
  includeRider = true,
  includeBag = false
): string {
  const spec = BIKE_FRAME_SPECS[modelId];
  const metrics = computeFrameMetrics(modelId, adjustments);
  const fit = evaluateRiderFit(spec.ergo, measurements, adjustments);
  const pose = solveRiderPose(spec.ergo, measurements, adjustments, Math.PI * 0.25);
  const ergo = applyFitAdjustments(spec.ergo, adjustments);

  const W = 1280;
  const H = 820;
  const scale = 340; // px per meter
  const originX = 430;
  const originY = 580;

  const px = (x: number) => Math.round((originX + x * scale) * 10) / 10;
  const py = (y: number) => Math.round((originY - y * scale) * 10) / 10;

  const tubeLines = spec.tubes
    .filter((t) => t.id !== 'handlebar')
    .map(
      (t) =>
        `<line x1="${px(t.a[0])}" y1="${py(t.a[1])}" x2="${px(t.b[0])}" y2="${py(t.b[1])}" stroke="#e2e8f0" stroke-width="${Math.max(2.5, (t.odMm ?? 30) * 0.14)}" stroke-linecap="round" />`
    )
    .join('\n    ');

  const bagPoly = includeBag
    ? `<polygon points="${spec.bespokeBag.polygonXY.map(([x, y]) => `${px(x)},${py(y)}`).join(' ')}" fill="#f97316" fill-opacity="0.22" stroke="#f97316" stroke-width="2" stroke-dasharray="6 4" />`
    : '';

  const riderSvg = includeRider
    ? `
    <g stroke="#38bdf8" stroke-width="4" stroke-linecap="round" fill="none" opacity="0.9">
      <line x1="${px(pose.pelvis[0])}" y1="${py(pose.pelvis[1])}" x2="${px(pose.shoulderR[0])}" y2="${py(pose.shoulderR[1])}" />
      <line x1="${px(pose.shoulderR[0])}" y1="${py(pose.shoulderR[1])}" x2="${px(pose.elbowR[0])}" y2="${py(pose.elbowR[1])}" />
      <line x1="${px(pose.elbowR[0])}" y1="${py(pose.elbowR[1])}" x2="${px(pose.handR[0])}" y2="${py(pose.handR[1])}" />
      <line x1="${px(pose.hipR[0])}" y1="${py(pose.hipR[1])}" x2="${px(pose.kneeR[0])}" y2="${py(pose.kneeR[1])}" />
      <line x1="${px(pose.kneeR[0])}" y1="${py(pose.kneeR[1])}" x2="${px(pose.ankleR[0])}" y2="${py(pose.ankleR[1])}" />
      <circle cx="${px(pose.head[0])}" cy="${py(pose.head[1])}" r="22" fill="#0f172a" stroke="#38bdf8" stroke-width="3" />
    </g>`
    : '';

  const cutListRows = metrics.tubes
    .map(
      (t, i) => `
    <text x="900" y="${150 + i * 24}" fill="#cbd5e1" font-size="12" font-family="monospace">${escapeXml(t.label)}${t.pair ? ' (×2)' : ''}</text>
    <text x="1240" y="${150 + i * 24}" fill="#38bdf8" font-size="12" font-family="monospace" text-anchor="end">${t.lengthMm.toFixed(1)} mm</text>`
    )
    .join('');

  const fwX = px(spec.frontAxle[0]);
  const fwY = py(spec.frontAxle[1]);
  const rwX = px(spec.rearAxle[0]);
  const rwY = py(spec.rearAxle[1]);
  const seatX = px(ergo.seatAnchor[0]);
  const seatY = py(ergo.seatAnchor[1]);
  const barX = px(ergo.barGripRight[0]);
  const barY = py(ergo.barGripRight[1]);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <rect width="${W}" height="${H}" fill="#0b1220" />
  <defs>
    <pattern id="bpGrid" width="34" height="34" patternUnits="userSpaceOnUse">
      <path d="M 34 0 L 0 0 0 34" fill="none" stroke="#1e293b" stroke-width="0.8" />
    </pattern>
  </defs>
  <rect x="20" y="20" width="845" height="780" fill="url(#bpGrid)" stroke="#334155" stroke-width="1.5" />
  <rect x="880" y="20" width="380" height="780" fill="#0f172a" stroke="#334155" stroke-width="1.5" />

  <!-- Header -->
  <text x="42" y="54" fill="#f8fafc" font-size="20" font-weight="700" font-family="system-ui, sans-serif">${escapeXml(spec.displayName)} — Workshop Blueprint</text>
  <text x="42" y="76" fill="#94a3b8" font-size="12" font-family="monospace">ORTHOGRAPHIC SIDE ELEVATION · UNITS: MM · RIDER: ${measurements.heightCm} CM / ${measurements.inseamCm} CM INSEAM</text>

  <!-- Ground Datum Line -->
  <line x1="40" y1="${originY}" x2="845" y2="${originY}" stroke="#475569" stroke-width="2" />
  <text x="50" y="${originY - 6}" fill="#64748b" font-size="10" font-family="monospace">GROUND DATUM Y = 0 mm</text>

  <!-- Wheels -->
  <g fill="none" stroke="#64748b" stroke-width="3">
    <circle cx="${rwX}" cy="${rwY}" r="${Math.round(spec.rearWheelR * scale)}" />
    <circle cx="${rwX}" cy="${rwY}" r="${Math.round((spec.rearWheelR - 0.068) * scale)}" stroke-dasharray="4 4" stroke-width="1.5" />
    <circle cx="${fwX}" cy="${fwY}" r="${Math.round(spec.frontWheelR * scale)}" />
    <circle cx="${fwX}" cy="${fwY}" r="${Math.round((spec.frontWheelR - 0.068) * scale)}" stroke-dasharray="4 4" stroke-width="1.5" />
  </g>

  <!-- Frame Centerlines & Bag -->
  <g>
    ${bagPoly}
    ${tubeLines}
  </g>

  <!-- Seat & Grip Markers -->
  <circle cx="${seatX}" cy="${seatY}" r="6" fill="#f97316" />
  <circle cx="${barX}" cy="${barY}" r="6" fill="#a855f7" />
  <circle cx="${px(spec.bbDatum[0])}" cy="${py(spec.bbDatum[1])}" r="7" fill="none" stroke="#eab308" stroke-width="2.5" />

  ${riderSvg}

  <!-- CAD Dimension Callouts -->
  <g stroke="#f59e0b" stroke-width="1.5" fill="#f59e0b" font-family="monospace" font-size="12">
    <!-- Wheelbase -->
    <line x1="${rwX}" y1="${originY + 34}" x2="${fwX}" y2="${originY + 34}" />
    <line x1="${rwX}" y1="${rwY}" x2="${rwX}" y2="${originY + 42}" stroke-dasharray="3 3" opacity="0.5" />
    <line x1="${fwX}" y1="${fwY}" x2="${fwX}" y2="${originY + 42}" stroke-dasharray="3 3" opacity="0.5" />
    <text x="${(rwX + fwX) * 0.5}" y="${originY + 52}" text-anchor="middle">WHEELBASE: ${metrics.wheelbaseMm} mm</text>

    <!-- Seat Height -->
    <line x1="${seatX - 75}" y1="${originY}" x2="${seatX - 75}" y2="${seatY}" />
    <line x1="${seatX - 82}" y1="${seatY}" x2="${seatX}" y2="${seatY}" stroke-dasharray="3 3" opacity="0.5" />
    <text x="${seatX - 82}" y="${(originY + seatY) * 0.5}" text-anchor="end">SEAT ${metrics.seatHeightMm} mm</text>

    <!-- Reach & Stack -->
    <text x="42" y="756" fill="#e2e8f0" stroke="none">REACH: ${metrics.reachMm} mm · STACK: ${metrics.stackMm} mm · HTA: ${metrics.headTubeAngleDeg}° · TRAIL: ${metrics.trailMm} mm · BAR: ${metrics.barWidthMm} mm</text>
    <text x="42" y="778" fill="#38bdf8" stroke="none">RIDER FIT (${fit.fitScore}/100): TORSO ${fit.torsoLeanDeg}° · ELBOW ${fit.elbowAngleDeg}° · KNEE ${fit.kneeMinAngleDeg}°–${fit.kneeMaxAngleDeg}° · KNEE-BAR CLEAR: ${fit.kneeToBarClearanceMm} mm</text>
  </g>

  <!-- Right Spec & Tube Cut-List Panel -->
  <text x="900" y="54" fill="#f8fafc" font-size="16" font-weight="700" font-family="system-ui, sans-serif">Tube Centerline Cut-List</text>
  <line x1="900" y1="68" x2="1240" y2="68" stroke="#334155" stroke-width="1" />
  <text x="900" y="94" fill="#94a3b8" font-size="11" font-family="monospace">WHEELBASE: ${metrics.wheelbaseMm} mm | BB: ${metrics.bbHeightMm} mm</text>
  <text x="900" y="114" fill="#94a3b8" font-size="11" font-family="monospace">CHAINSTAY: ${metrics.chainstayMm} mm | HTA: ${metrics.headTubeAngleDeg}°</text>
  ${cutListRows}

  <line x1="900" y1="540" x2="1240" y2="540" stroke="#334155" stroke-width="1" />
  <text x="900" y="568" fill="#f8fafc" font-size="15" font-weight="700" font-family="system-ui, sans-serif">Ergonomic Verification</text>
  <text x="900" y="596" fill="#cbd5e1" font-size="12" font-family="monospace">Fit Score:      ${fit.fitScore} / 100 (${fit.status.toUpperCase()})</text>
  <text x="900" y="618" fill="#cbd5e1" font-size="12" font-family="monospace">Arm Reach:      ${Math.round(fit.armReachRatio * 100)}% (${fit.elbowAngleDeg}° elbow)</text>
  <text x="900" y="640" fill="#cbd5e1" font-size="12" font-family="monospace">Leg Extension:  ${Math.round(fit.legMaxReachRatio * 100)}% (${fit.kneeMinAngleDeg}°–${fit.kneeMaxAngleDeg}°)</text>
  <text x="900" y="662" fill="#cbd5e1" font-size="12" font-family="monospace">Torso Lean:     ${fit.torsoLeanDeg}° (${fit.postureStyle})</text>
  <text x="900" y="684" fill="#cbd5e1" font-size="12" font-family="monospace">Knee-Bar Clear: ${fit.kneeToBarClearanceMm} mm</text>
  <text x="900" y="706" fill="#cbd5e1" font-size="12" font-family="monospace">Bespoke Bag:    ${metrics.bespokeBagLiters} L (${escapeXml(spec.bespokeBag.mountStyle)})</text>
  <text x="900" y="778" fill="#64748b" font-size="10" font-family="monospace">Generated by Sparky · White-Labeled Open CAD</text>
</svg>
`;
}
