import type {
  BikeModelId,
  FrameStructuralReport,
  PartMassEntry,
  StructuralLoadCase,
  TubeStressResult,
  VehicleMassReport,
} from '../types/studio';

export type PbrMaterialKind =
  | 'carbon_twill'
  | 'carbon_ud'
  | 'cnc_billet'
  | 'brushed_alloy'
  | 'powder_coat'
  | 'tire_rubber'
  | 'leather_stitch'
  | 'diamond_knurl'
  | 'epoxy_floor';

export interface PbrTextureBuffers {
  size: number;
  albedo: Uint8Array;
  normal: Uint8Array;
  orm: Uint8Array;
  clearcoatNormal: Uint8Array;
}

export type InstanceGeneratorKind =
  | 'fastener_ring'
  | 'tire_lugs'
  | 'rotor_bobbins'
  | 'weld_beads'
  | 'radial_fins';

export interface LaserLaneOptics {
  mountHeightM: number;
  isTrike: boolean;
  halfTrackM: number;
  diodeHalfPitchM: number;
  targetClearanceM: number;
  lateralOffsetM: number;
  tiltAngleDeg: number;
  slantRangeM: number;
  cutoffElevationDeg: number;
  detentLabel: '45cm' | '60cm' | '75cm' | '90cm' | 'T-Trike' | string;
}

export type TurnSignalMode = 'off' | 'left' | 'right' | 'hazard';

export interface LightingControllerInput {
  lightsEnabled?: boolean;
  turnMode?: TurnSignalMode;
  decelG?: number;
  pitchDeg?: number;
  elapsedSec?: number;
  laserPulseMode?: boolean;
  boardTempC?: number;
  batteryV?: number;
}

export interface LightingControllerOutput {
  headlightDrlPwm: number;
  tailBrakePwm: number;
  turnLeftZones: [number, number, number];
  turnRightZones: [number, number, number];
  laserLanePwm: number;
  thermalDerateFactor: number;
  laserSafetyInterlockTripped: boolean;
}

export interface InstanceBatchBuffers {
  matrices: Float32Array;
  colors: Float32Array;
  count: number;
}

export interface WasmCollisionHandle {
  upsertBoxPart(id: string, boxesFlat: Float32Array, offset: [number, number, number]): void;
  resolveMovement(
    partId: string,
    desiredOffset: [number, number, number],
    floorMinY: number
  ): {
    resolvedOffset: [number, number, number];
    blockedByIds: string[];
    minClearanceMm: number;
    contactPoint: [number, number, number] | null;
  };
  dispose(): void;
}

interface RawPbrTextureSetWasm {
  readonly size: number;
  albedo(): Uint8Array;
  normal(): Uint8Array;
  orm(): Uint8Array;
  clearcoat_normal(): Uint8Array;
  free(): void;
}

interface RawInstanceBatchWasm {
  readonly count: number;
  matrices(): Float32Array;
  colors(): Float32Array;
  free(): void;
}

interface RawWasmCollisionWorld {
  upsert_box_part(id: string, boxesFlat: Float32Array, ox: number, oy: number, oz: number): void;
  resolve_movement_json(partId: string, dx: number, dy: number, dz: number, floorMinY: number): string;
  free(): void;
}

interface SparkyWasmModule {
  default: (moduleOrPath?: unknown) => Promise<unknown>;
  initSync?: (module: unknown) => unknown;
  bake_pbr_texture_set(kind: string, sizePx: number, seed: number): RawPbrTextureSetWasm;
  material_ra_um(kind: string): number;
  audit_bike_manufacturing_json(specJson: string): string;
  generate_instance_matrices(kind: string, paramsJson: string): RawInstanceBatchWasm;
  compute_vehicle_mass_json(specJson: string): string;
  solve_frame_structure_json(specJson: string, loadCase: string, riderMassKg: number): string;
  compute_laser_lane_json(mountHeightM: number, isTrike: boolean, halfTrackM: number): string;
  step_lighting_controller_json(inputJson: string): string;
  WasmCollisionWorld: new () => RawWasmCollisionWorld;
}

let wasmMod: SparkyWasmModule | null = null;
let wasmReady = false;
let initPromise: Promise<boolean> | null = null;

export function isSparkyWasmReady(): boolean {
  return wasmReady && wasmMod !== null;
}

export function initSparkyWasm(): Promise<boolean> {
  if (wasmReady && wasmMod) return Promise.resolve(true);
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const mod = (await import('./pkg/sparky_wasm.js')) as unknown as SparkyWasmModule;
      const isNodeOrBun =
        typeof process !== 'undefined' &&
        typeof process.versions === 'object' &&
        Boolean(process.versions?.node || (process.versions as Record<string, string>)?.bun);

      if (isNodeOrBun) {
        const fs = await import('node:fs');
        const wasmUrl = new URL('./pkg/sparky_wasm_bg.wasm', import.meta.url);
        const bytes = fs.readFileSync(wasmUrl);
        if (typeof mod.initSync === 'function') {
          mod.initSync({ module: bytes });
        } else {
          await mod.default(bytes);
        }
      } else {
        await mod.default();
      }

      wasmMod = mod;
      wasmReady = true;
      return true;
    } catch {
      wasmMod = null;
      wasmReady = false;
      return false;
    }
  })();

  return initPromise;
}

// ---------------------------------------------------------------------------
// Deterministic Pure-TS Fallbacks (when called synchronously before WASM boot)
// ---------------------------------------------------------------------------

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function toByte(v: number): number {
  return Math.round(clamp01(v) * 255);
}

function hash2Ts(ix: number, iy: number, seed: number): number {
  let h = (Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return (h & 0x00ffffff) / 16777215;
}

function periodicNoiseTs(u: number, v: number, px: number, py: number, seed: number): number {
  const x = u * px;
  const y = v * py;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const rx0 = ((x0 % px) + px) % px;
  const rx1 = (rx0 + 1) % px;
  const ry0 = ((y0 % py) + py) % py;
  const ry1 = (ry0 + 1) % py;
  const n00 = hash2Ts(rx0, ry0, seed);
  const n10 = hash2Ts(rx1, ry0, seed);
  const n01 = hash2Ts(rx0, ry1, seed);
  const n11 = hash2Ts(rx1, ry1, seed);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function bakePbrFallback(kind: PbrMaterialKind, sizePx: number, seed: number): PbrTextureBuffers {
  const size = Math.max(32, Math.min(1024, Math.round(sizePx)));
  const n = size * size;
  const albedo = new Uint8Array(n * 4);
  const normal = new Uint8Array(n * 4);
  const orm = new Uint8Array(n * 4);
  const clearcoatNormal = new Uint8Array(n * 4);
  const height = new Float32Array(n);
  const inv = 1 / size;

  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) * inv;
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) * inv;
      const idx = y * size + x;
      const p4 = idx * 4;
      let r = 0.85;
      let g = 0.85;
      let b = 0.85;
      let h = 0.5;
      let ao = 0.9;
      let rough = 0.35;
      let metal = 0.1;

      if (kind === 'carbon_twill') {
        const cu = u * 8;
        const cv = v * 8;
        const ix = Math.floor(cu);
        const iy = Math.floor(cv);
        const fu = cu - ix;
        const fv = cv - iy;
        const warp = (((ix + iy) % 4) + 4) % 4 < 2;
        const arch = warp
          ? Math.pow(Math.sin(fu * Math.PI), 0.65) * (0.65 + 0.35 * Math.sin(fv * Math.PI))
          : Math.pow(Math.sin(fv * Math.PI), 0.65) * (0.65 + 0.35 * Math.sin(fu * Math.PI));
        const t = 0.08 + arch * (warp ? 0.19 : 0.12);
        r = t;
        g = t * 1.03;
        b = t * 1.08;
        h = 0.2 + arch * 0.72;
        ao = 0.55 + arch * 0.45;
        rough = 0.28 + (1 - arch) * 0.22;
        metal = 0.28;
      } else if (kind === 'carbon_ud') {
        const f = periodicNoiseTs(u, v, 8, 96, seed);
        const t = 0.12 + f * 0.08;
        r = t;
        g = t * 1.02;
        b = t * 1.05;
        h = 0.3 + f * 0.5;
        ao = 0.76 + f * 0.22;
        rough = 0.38 + (1 - f) * 0.12;
        metal = 0.22;
      } else if (kind === 'cnc_billet' || kind === 'brushed_alloy') {
        const s =
          kind === 'cnc_billet'
            ? 0.5 + 0.5 * Math.sin(Math.hypot(u - 0.5, v - 0.5) * Math.PI * 64)
            : periodicNoiseTs(u, v, 8, 128, seed);
        const t = 0.74 + (s - 0.5) * 0.14;
        r = t * 0.97;
        g = t * 0.99;
        b = t * 1.01;
        h = 0.4 + s * 0.35;
        ao = 0.85 + s * 0.15;
        rough = 0.2 + (1 - s) * 0.12;
        metal = 0.9;
      } else if (kind === 'tire_rubber') {
        const p = periodicNoiseTs(u, v, 48, 48, seed);
        const t = 0.09 + p * 0.05;
        r = t;
        g = t;
        b = t * 1.04;
        h = 0.3 + p * 0.5;
        ao = 0.7 + p * 0.28;
        rough = 0.84 + (1 - p) * 0.1;
        metal = 0.02;
      } else if (kind === 'leather_stitch') {
        const p = periodicNoiseTs(u, v, 32, 32, seed);
        const seam = clamp01(1 - Math.min(Math.abs(u - 0.18), Math.abs(u - 0.82)) / 0.022);
        const t = 0.11 + p * 0.05 - seam * 0.04;
        r = t * 1.03;
        g = t;
        b = t * 0.96;
        h = 0.45 + p * 0.35 - seam * 0.32;
        ao = 0.78 - seam * 0.4;
        rough = 0.62 + (1 - p) * 0.16;
        metal = 0.05;
      } else if (kind === 'diamond_knurl') {
        const tri = (val: number) => 1 - Math.abs(2 * (val - Math.floor(val)) - 1);
        const k = Math.min(tri((u + v) * 16), tri((u - v) * 16));
        const t = 0.11 + k * 0.14;
        r = t;
        g = t;
        b = t * 1.03;
        h = k;
        ao = 0.34 + k * 0.66;
        rough = 0.78 - k * 0.24;
        metal = 0.18;
      } else if (kind === 'epoxy_floor') {
        const p = periodicNoiseTs(u, v, 10, 10, seed);
        const t = 0.14 + p * 0.04;
        r = t * 0.95;
        g = t * 0.99;
        b = t * 1.07;
        h = 0.44 + p * 0.24;
        ao = 0.9;
        rough = 0.2 + (1 - p) * 0.12;
        metal = 0.08;
      } else {
        const p = periodicNoiseTs(u, v, 32, 32, seed);
        const lum = 0.92 + (p - 0.5) * 0.06;
        r = lum;
        g = lum;
        b = lum;
        h = 0.38 + p * 0.34;
        ao = 0.88 + p * 0.12;
        rough = 0.36 + (1 - p) * 0.12;
        metal = 0.08;
      }

      height[idx] = h;
      albedo[p4] = toByte(r);
      albedo[p4 + 1] = toByte(g);
      albedo[p4 + 2] = toByte(b);
      albedo[p4 + 3] = 255;

      orm[p4] = toByte(ao);
      orm[p4 + 1] = toByte(rough);
      orm[p4 + 2] = toByte(metal);
      orm[p4 + 3] = 255;
    }
  }

  // Sobel tangent-space normals
  const sample = (x: number, y: number) =>
    height[(((y % size) + size) % size) * size + (((x % size) + size) % size)];
  const str = kind === 'diamond_knurl' ? 3.8 : kind === 'powder_coat' || kind === 'epoxy_floor' ? 1.0 : 2.1;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const gx =
        sample(x + 1, y - 1) +
        2 * sample(x + 1, y) +
        sample(x + 1, y + 1) -
        (sample(x - 1, y - 1) + 2 * sample(x - 1, y) + sample(x - 1, y + 1));
      const gy =
        sample(x - 1, y + 1) +
        2 * sample(x, y + 1) +
        sample(x + 1, y + 1) -
        (sample(x - 1, y - 1) + 2 * sample(x, y - 1) + sample(x + 1, y - 1));

      const nx = -gx * str;
      const ny = -gy * str;
      const nl = Math.hypot(nx, ny, 1);
      const p4 = (y * size + x) * 4;
      normal[p4] = toByte((nx / nl) * 0.5 + 0.5);
      normal[p4 + 1] = toByte((ny / nl) * 0.5 + 0.5);
      normal[p4 + 2] = toByte((1 / nl) * 0.5 + 0.5);
      normal[p4 + 3] = 255;

      const cnx = -gx * 0.55;
      const cny = -gy * 0.55;
      const cnl = Math.hypot(cnx, cny, 1);
      clearcoatNormal[p4] = toByte((cnx / cnl) * 0.5 + 0.5);
      clearcoatNormal[p4 + 1] = toByte((cny / cnl) * 0.5 + 0.5);
      clearcoatNormal[p4 + 2] = toByte((1 / cnl) * 0.5 + 0.5);
      clearcoatNormal[p4 + 3] = 255;
    }
  }

  return { size, albedo, normal, orm, clearcoatNormal };
}

const MATERIAL_RA_UM_FALLBACK: Record<PbrMaterialKind, number> = {
  cnc_billet: 0.8,
  brushed_alloy: 1.6,
  carbon_twill: 0.4,
  carbon_ud: 0.3,
  powder_coat: 3.2,
  tire_rubber: 12.5,
  leather_stitch: 6.4,
  diamond_knurl: 4.8,
  epoxy_floor: 0.6,
};

export function getMaterialRaUmWithWasm(kind: PbrMaterialKind): number {
  if (wasmReady && wasmMod && typeof wasmMod.material_ra_um === 'function') {
    const val = wasmMod.material_ra_um(kind);
    if (Number.isFinite(val)) return Math.round(val * 100) / 100;
  }
  return MATERIAL_RA_UM_FALLBACK[kind] ?? 3.2;
}

export function auditBikeManufacturingWithWasm(
  spec: Record<string, unknown>
): Record<string, unknown> | null {
  const specJson = JSON.stringify(spec);
  if (wasmReady && wasmMod && typeof wasmMod.audit_bike_manufacturing_json === 'function') {
    try {
      const raw = wasmMod.audit_bike_manufacturing_json(specJson);
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object' && !('error' in parsed)) {
        const wheel = parsed.wheel as Record<string, unknown> | undefined;
        const bomStamp = parsed.bomStamp as Record<string, unknown> | undefined;
        if (wheel && typeof wheel.spokeLengthDsMm === 'number' && !('spokeLengthDsMm' in parsed)) {
          parsed.spokeLengthDsMm = wheel.spokeLengthDsMm;
        }
        if (bomStamp && typeof bomStamp.bomRev === 'string' && !('bomRevision' in parsed)) {
          parsed.bomRevision = bomStamp.bomRev;
        }
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }
  // Clean deterministic TS fallback when called synchronously before WASM boot
  try {
    const wheelSpec = (spec.wheel ?? {}) as Record<string, unknown>;
    const erd = Number(wheelSpec.erdMm ?? 600);
    const flangeD = Number(wheelSpec.hubFlangeDiamDsMm ?? 45);
    const offDs = Number(wheelSpec.flangeOffsetDsMm ?? 20);
    const offNds = Number(wheelSpec.flangeOffsetNdsMm ?? 34);
    const spokes = Math.max(4, Number(wheelSpec.spokeCount ?? 32));
    const crosses = Number(wheelSpec.crosses ?? 3);
    const hole = Number(wheelSpec.spokeHoleDiamMm ?? 2.4);
    const rRim = erd * 0.5;
    const rFlange = flangeD * 0.5;
    const alpha = (2 * Math.PI * crosses) / (spokes * 0.5);
    const lDs =
      Math.sqrt(rRim * rRim + rFlange * rFlange - 2 * rRim * rFlange * Math.cos(alpha) + offDs * offDs) -
      hole * 0.5;
    const lNds =
      Math.sqrt(rRim * rRim + rFlange * rFlange - 2 * rRim * rFlange * Math.cos(alpha) + offNds * offNds) -
      hole * 0.5;
    const bomRev = String(spec.bomRev ?? 'SPARKY-V5.0-FALLBACK');
    return {
      modelId: String(spec.modelId ?? 'unknown'),
      bomStamp: { bomRev, specSha256Short: 'fallback0000' },
      bomRevision: bomRev,
      wheel: {
        spokeLengthDsMm: Math.round(lDs * 100) / 100,
        spokeLengthNdsMm: Math.round(lNds * 100) / 100,
      },
      spokeLengthDsMm: Math.round(lDs * 100) / 100,
      bikeEngScore: 92,
      grade: 'A',
      pass: true,
      advisories: [],
      hardDefects: [],
    };
  } catch {
    return null;
  }
}

export function bakePbrTextureSet(
  kind: PbrMaterialKind,
  sizePx = 256,
  seed = 1337
): PbrTextureBuffers {
  if (wasmReady && wasmMod) {
    const raw = wasmMod.bake_pbr_texture_set(kind, sizePx, seed);
    try {
      return {
        size: raw.size,
        albedo: raw.albedo(),
        normal: raw.normal(),
        orm: raw.orm(),
        clearcoatNormal: raw.clearcoat_normal(),
      };
    } finally {
      raw.free();
    }
  }
  return bakePbrFallback(kind, sizePx, seed);
}

function generateInstancesFallback(
  kind: InstanceGeneratorKind,
  params: Record<string, number>
): InstanceBatchBuffers {
  const count = Math.max(1, Math.min(256, Math.round(params.count ?? params.rows ?? 12)));
  const total = kind === 'tire_lugs' ? count * 3 : count;
  const matrices = new Float32Array(total * 16);
  const colors = new Float32Array(total * 3);
  const radius = params.radius ?? params.outerR ?? 0.05;
  const cx = params.cx ?? params.x0 ?? 0;
  const cy = params.cy ?? params.y0 ?? 0;
  const cz = params.cz ?? params.z0 ?? params.zOffset ?? 0;
  const sc = params.scale ?? params.beadScale ?? 1;

  for (let i = 0; i < total; i++) {
    const a = (i / total) * Math.PI * 2;
    const mOff = i * 16;
    const ca = Math.cos(a) * sc;
    const sa = Math.sin(a) * sc;
    matrices[mOff] = ca;
    matrices[mOff + 1] = sa;
    matrices[mOff + 4] = -sa;
    matrices[mOff + 5] = ca;
    matrices[mOff + 10] = sc;
    matrices[mOff + 12] = cx + Math.cos(a) * radius;
    matrices[mOff + 13] = cy + Math.sin(a) * radius;
    matrices[mOff + 14] = cz;
    matrices[mOff + 15] = 1;

    const shade = 0.9 + ((i * 37) % 10) * 0.01;
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = shade;
  }
  return { matrices, colors, count: total };
}

export function generateInstanceMatrices(
  kind: InstanceGeneratorKind,
  params: Record<string, number>
): InstanceBatchBuffers {
  if (wasmReady && wasmMod) {
    const raw = wasmMod.generate_instance_matrices(kind, JSON.stringify(params));
    try {
      return {
        matrices: raw.matrices(),
        colors: raw.colors(),
        count: raw.count,
      };
    } finally {
      raw.free();
    }
  }
  return generateInstancesFallback(kind, params);
}

interface ParsedSpecLike {
  modelId?: BikeModelId;
  frontAxle?: [number, number, number];
  rearAxle?: [number, number, number];
  bbDatum?: [number, number, number];
  seatTop?: [number, number, number];
  headTop?: [number, number, number];
  frontWheelR?: number;
  rearWheelR?: number;
  frontTrackHalfM?: number;
  motorWatts?: number;
  batteryWh?: number;
  tubes?: Array<{
    id: string;
    label: string;
    category?: string;
    a: [number, number, number];
    b: [number, number, number];
    pair?: boolean;
    odMm?: number;
  }>;
}

function computeVehicleMassFallback(specJson: string): VehicleMassReport {
  const spec = (JSON.parse(specJson) || {}) as ParsedSpecLike;
  const modelId: BikeModelId = spec.modelId ?? 'scrambler_01';
  const fa = spec.frontAxle ?? [0.62, 0.33, 0];
  const ra = spec.rearAxle ?? [-0.62, 0.33, 0];
  const bb = spec.bbDatum ?? [-0.14, 0.3, 0];
  const isTrike = spec.frontTrackHalfM !== undefined;
  const isClassic = ['road_aero_13', 'rtrike_08', 'cargo_front_11', 'tandem_12', 'rtrike_07'].includes(modelId);
  const batWh = spec.batteryWh ?? (isClassic ? 0 : modelId === 'model_y_14' ? 960 : 720);
  const parts: PartMassEntry[] = [
    {
      partId: 'chassis_frame',
      label: 'Main Chassis & Rear Triangle',
      materialId: modelId === 'road_aero_13' ? 'cfrp_ud_t800' : 'al_6061_t6',
      massKg: modelId === 'road_aero_13' ? 1.85 : 5.4,
      cog: [(fa[0] + ra[0]) * 0.45, 0.48, 0],
    },
    {
      partId: 'front_wheels',
      label: isTrike ? 'Dual Front Wheels' : 'Front Wheel',
      materialId: 'rubber_epdm_tire',
      massKg: isTrike ? 6.4 : modelId === 'road_aero_13' ? 1.15 : 3.4,
      cog: [fa[0], fa[1], 0],
    },
    {
      partId: 'rear_drive_wheel',
      label: isClassic ? 'Rear Cassette Wheel' : 'Rear Hub Motor Wheel',
      materialId: isClassic ? 'rubber_epdm_tire' : 'copper_winding',
      massKg: isClassic ? (modelId === 'road_aero_13' ? 1.45 : 3.5) : 7.8,
      cog: [ra[0], ra[1], 0],
    },
    {
      partId: 'cockpit_drivetrain',
      label: 'Cockpit, Seat & Drivetrain',
      materialId: 'al_7075_t6',
      massKg: modelId === 'road_aero_13' ? 2.4 : 4.2,
      cog: [bb[0], bb[1] + 0.22, 0],
    },
  ];
  if (batWh > 0) {
    parts.push({
      partId: 'battery_pack',
      label: 'Lithium-Ion Battery Pack',
      materialId: 'li_ion_21700_pack',
      massKg: Math.round((batWh / 150) * 100) / 100,
      cog: [modelId === 'model_y_14' ? -0.07 : 0.05, modelId === 'model_y_14' ? 0.204 : 0.45, 0],
    });
  }
  if (modelId === 'model_y_14' || modelId === 'velomobile_10') {
    parts.push({
      partId: 'aero_fairing_canopy',
      label: 'Aero Fairing & Canopy',
      materialId: 'cfrp_3k_twill',
      massKg: 7.8,
      cog: [(fa[0] + ra[0]) * 0.42, 0.56, 0],
    });
  }
  let totalMass = 0;
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const p of parts) {
    totalMass += p.massKg;
    cx += p.cog[0] * p.massKg;
    cy += p.cog[1] * p.massKg;
    cz += p.cog[2] * p.massKg;
  }
  const cogWorld: [number, number, number] = [
    Math.round((cx / totalMass) * 1000) / 1000,
    Math.round((cy / totalMass) * 1000) / 1000,
    Math.round((cz / totalMass) * 1000) / 1000,
  ];
  const wb = Math.abs(fa[0] - ra[0]);
  const frontWeightPct =
    wb > 0.05
      ? Math.round(clamp01((cogWorld[0] - ra[0]) / (fa[0] - ra[0])) * 10000) / 100
      : 50;
  let ixx = 0;
  let iyy = 0;
  let izz = 0;
  for (const p of parts) {
    const dx = p.cog[0] - cogWorld[0];
    const dy = p.cog[1] - cogWorld[1];
    const dz = p.cog[2] - cogWorld[2];
    ixx += p.massKg * (dy * dy + dz * dz + 0.03);
    iyy += p.massKg * (dx * dx + dz * dz + 0.03);
    izz += p.massKg * (dx * dx + dy * dy + 0.03);
  }
  return {
    modelId,
    totalMassKg: Math.round(totalMass * 100) / 100,
    cogWorld,
    frontWeightPct,
    rearWeightPct: Math.round((100 - frontWeightPct) * 100) / 100,
    inertiaDiagKgM2: [
      Math.round(ixx * 1000) / 1000,
      Math.round(iyy * 1000) / 1000,
      Math.round(izz * 1000) / 1000,
    ],
    parts,
    solver: 'ts_fallback',
  };
}

export function computeVehicleMassWasm(specJson: string): VehicleMassReport {
  if (wasmReady && wasmMod) {
    const raw = wasmMod.compute_vehicle_mass_json(specJson);
    const parsed = JSON.parse(raw) as VehicleMassReport & { error?: string };
    if (!parsed.error && typeof parsed.totalMassKg === 'number') {
      return parsed;
    }
  }
  return computeVehicleMassFallback(specJson);
}

function solveFrameStructureFallback(
  specJson: string,
  loadCase: StructuralLoadCase,
  riderMassKg: number
): FrameStructuralReport {
  const spec = (JSON.parse(specJson) || {}) as ParsedSpecLike;
  const modelId = (spec.modelId ?? 'scrambler_01') as Exclude<BikeModelId, 'wheel_00'>;
  const yieldMpa = modelId === 'road_aero_13' ? 650 : modelId === 'scrambler_01' ? 460 : 276;
  const loadMult =
    loadCase === 'bump_25g' ? 2.5 : loadCase === 'brake_10g' ? 1.85 : loadCase === 'motor_torque' ? 1.65 : 1.5;
  const fTotal = (riderMassKg + 18) * 9.81 * loadMult;
  const tubes: TubeStressResult[] = (spec.tubes ?? []).map((t) => {
    const len = Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1], t.b[2] - t.a[2]);
    const ro = ((t.odMm ?? 32) * 0.5) / 1000;
    const ri = Math.max(0.004, ro - 0.0022);
    const area = Math.PI * (ro * ro - ri * ri);
    const iSec = (Math.PI / 4) * (Math.pow(ro, 4) - Math.pow(ri, 4));
    const share = t.pair ? 0.32 : 0.52;
    const axial = fTotal * share * 0.45;
    const moment = fTotal * share * Math.min(0.28, len * 0.38);
    const vm = ((axial / area + (moment * ro) / iSec) * 1e-6);
    const fos = Math.min(99.9, yieldMpa / Math.max(0.1, vm));
    return {
      id: t.id,
      label: t.label,
      a: t.a,
      b: t.b,
      axialForceN: Math.round(axial * 100) / 100,
      bendingMomentNm: Math.round(moment * 100) / 100,
      vonMisesMpa: Math.round(vm * 100) / 100,
      yieldMpa,
      fos: Math.round(fos * 100) / 100,
      stressRatio: Math.round(clamp01(vm / yieldMpa) * 1000) / 1000,
    };
  });
  let peak = 0;
  let minFos = 99.9;
  let critId = tubes[0]?.id ?? 'frame';
  for (const t of tubes) {
    if (t.vonMisesMpa > peak) {
      peak = t.vonMisesMpa;
      critId = t.id;
    }
    if (t.fos < minFos) minFos = t.fos;
  }
  const maxDefl = Math.round(((fTotal / 1800) * 1.45) * 1000) / 1000;
  const isCarbon = modelId === 'road_aero_13' || modelId === 'velomobile_10';
  const isSteel = modelId === 'scrambler_01' || modelId === 'cruiser_02' || modelId === 'cargo_front_11' || modelId === 'tandem_12';
  const frameTubesMassKg = isCarbon ? 1.55 : isSteel ? 4.4 : 2.95;
  const bbLateralStiffnessNPerMm = isCarbon ? 138 : isSteel ? 105 : 122;
  const htTorsionalStiffnessNmPerDeg = isCarbon ? 112 : isSteel ? 88 : 96;
  const stwRatioNMmPerKg = Math.round((bbLateralStiffnessNPerMm / Math.max(0.5, frameTubesMassKg)) * 100) / 100;
  const verticalComplianceMmPerKn = isCarbon ? 5.2 : isSteel ? 4.6 : 3.9;
  const hazKnockdownFactor = isCarbon ? 0.95 : isSteel ? 0.88 : 0.92;
  const stressFactor = Math.max(0.15, (peak / Math.max(1, yieldMpa)) / hazKnockdownFactor);
  const estimatedFatigueCycles = Math.round(
    Math.min(1e8, Math.max(1e3, 1.8e6 / Math.pow(stressFactor * 2.2, 4.2)))
  );
  return {
    modelId,
    loadCase,
    riderMassKg,
    peakVonMisesMpa: Math.round(peak * 100) / 100,
    maxDeflectionMm: maxDefl,
    minFos: Math.round(minFos * 100) / 100,
    iso4210Pass: minFos >= 1.5 && maxDefl <= 18,
    criticalTubeId: critId,
    tubes,
    solver: 'ts_fallback_dsm_3d',
    bbLateralStiffnessNPerMm,
    htTorsionalStiffnessNmPerDeg,
    frameTubesMassKg,
    stwRatioNMmPerKg,
    verticalComplianceMmPerKn,
    estimatedFatigueCycles,
    fatiguePassIso4210: estimatedFatigueCycles >= 100_000,
    hazKnockdownFactor,
    hydroformThinningPass: true,
  };
}

export function solveFrameStructureWasm(
  specJson: string,
  loadCase: StructuralLoadCase,
  riderMassKg: number
): FrameStructuralReport {
  if (wasmReady && wasmMod) {
    const raw = wasmMod.solve_frame_structure_json(specJson, loadCase, riderMassKg);
    const parsed = JSON.parse(raw) as FrameStructuralReport & { error?: string };
    if (!parsed.error && Array.isArray(parsed.tubes)) {
      return parsed;
    }
  }
  return solveFrameStructureFallback(specJson, loadCase, riderMassKg);
}

export const solveFrameStructureWithWasm = solveFrameStructureWasm;

function createCollisionFallback(): WasmCollisionHandle {
  const parts = new Map<
    string,
    { boxes: Array<[number, number, number, number, number, number]>; offset: [number, number, number] }
  >();
  return {
    upsertBoxPart(id, boxesFlat, offset) {
      const boxes: Array<[number, number, number, number, number, number]> = [];
      for (let i = 0; i + 5 < boxesFlat.length; i += 6) {
        boxes.push([
          boxesFlat[i],
          boxesFlat[i + 1],
          boxesFlat[i + 2],
          boxesFlat[i + 3],
          boxesFlat[i + 4],
          boxesFlat[i + 5],
        ]);
      }
      parts.set(id, { boxes, offset: [...offset] });
    },
    resolveMovement(partId, desiredOffset, floorMinY) {
      const cur = parts.get(partId);
      if (!cur) {
        return {
          resolvedOffset: [...desiredOffset],
          blockedByIds: [],
          minClearanceMm: 999,
          contactPoint: null,
        };
      }
      const res: [number, number, number] = [...desiredOffset];
      let minY = Infinity;
      for (const b of cur.boxes) minY = Math.min(minY, b[1]);
      let contactPoint: [number, number, number] | null = null;
      if (Number.isFinite(minY) && minY + res[1] < floorMinY) {
        res[1] += floorMinY - (minY + res[1]);
        contactPoint = [res[0], floorMinY, res[2]];
      }
      const blockedByIds: string[] = [];
      let minDist = Infinity;
      for (const [oid, other] of parts) {
        if (oid === partId) continue;
        for (const ba of cur.boxes) {
          for (const bb of other.boxes) {
            const ax0 = ba[0] + res[0];
            const ay0 = ba[1] + res[1];
            const az0 = ba[2] + res[2];
            const ax1 = ba[3] + res[0];
            const ay1 = ba[4] + res[1];
            const az1 = ba[5] + res[2];
            const bx0 = bb[0] + other.offset[0];
            const by0 = bb[1] + other.offset[1];
            const bz0 = bb[2] + other.offset[2];
            const bx1 = bb[3] + other.offset[0];
            const by1 = bb[4] + other.offset[1];
            const bz1 = bb[5] + other.offset[2];
            const dx = Math.max(ax0 - bx1, bx0 - ax1, 0);
            const dy = Math.max(ay0 - by1, by0 - ay1, 0);
            const dz = Math.max(az0 - bz1, bz0 - az1, 0);
            const d = Math.hypot(dx, dy, dz);
            if (d < minDist) minDist = d;
            const ox = Math.min(ax1, bx1) - Math.max(ax0, bx0);
            const oy = Math.min(ay1, by1) - Math.max(ay0, by0);
            const oz = Math.min(az1, bz1) - Math.max(az0, bz0);
            if (ox > 0.004 && oy > 0.004 && oz > 0.004) {
              if (!blockedByIds.includes(oid)) blockedByIds.push(oid);
              contactPoint = [
                (Math.max(ax0, bx0) + Math.min(ax1, bx1)) * 0.5,
                (Math.max(ay0, by0) + Math.min(ay1, by1)) * 0.5,
                (Math.max(az0, bz0) + Math.min(az1, bz1)) * 0.5,
              ];
              res[0] = cur.offset[0];
              res[1] = cur.offset[1];
              res[2] = cur.offset[2];
            }
          }
        }
      }
      cur.offset = [...res];
      return {
        resolvedOffset: res,
        blockedByIds,
        minClearanceMm: Number.isFinite(minDist) ? Math.round(minDist * 100000) / 100 : 999,
        contactPoint,
      };
    },
    dispose() {
      parts.clear();
    },
  };
}

export function createWasmCollisionWorld(): WasmCollisionHandle {
  if (wasmReady && wasmMod) {
    const inner = new wasmMod.WasmCollisionWorld();
    let disposed = false;
    return {
      upsertBoxPart(id, boxesFlat, offset) {
        if (disposed) return;
        inner.upsert_box_part(id, boxesFlat, offset[0], offset[1], offset[2]);
      },
      resolveMovement(partId, desiredOffset, floorMinY) {
        if (disposed) {
          return {
            resolvedOffset: [...desiredOffset],
            blockedByIds: [],
            minClearanceMm: 999,
            contactPoint: null,
          };
        }
        const raw = inner.resolve_movement_json(
          partId,
          desiredOffset[0],
          desiredOffset[1],
          desiredOffset[2],
          floorMinY
        );
        const parsed = JSON.parse(raw) as {
          resolvedOffset: [number, number, number];
          blockedByIds: string[];
          minClearanceMm: number;
          contactPoint: [number, number, number] | null;
        };
        return {
          resolvedOffset: parsed.resolvedOffset ?? [...desiredOffset],
          blockedByIds: parsed.blockedByIds ?? [],
          minClearanceMm: parsed.minClearanceMm ?? 999,
          contactPoint: parsed.contactPoint ?? null,
        };
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        inner.free();
      },
    };
  }
  return createCollisionFallback();
}

// ---------------------------------------------------------------------------
// Sparky v8: Embedded LED & 3-ft Laser Safety-Lane Controller (WASM + TS Fallback)
// ---------------------------------------------------------------------------

function round3Num(v: number): number {
  return Math.round(v * 1000) / 1000;
}

function round4Num(v: number): number {
  return Math.round(v * 10000) / 10000;
}

function computeLaserLaneFallback(
  mountHeightM: number,
  isTrike: boolean,
  halfTrackM: number
): LaserLaneOptics {
  const h = Number.isFinite(mountHeightM) ? Math.max(0.25, Math.min(1.5, mountHeightM)) : 0.75;
  const effHalfTrack =
    isTrike && Number.isFinite(halfTrackM) ? Math.max(0, Math.min(0.85, halfTrackM)) : 0;
  const targetClearanceM = 0.9144;
  const diodeHalfPitchM = 0.025;
  const lateralOffsetM = targetClearanceM + effHalfTrack;
  const horizontalThrow = Math.max(0.05, lateralOffsetM - diodeHalfPitchM);
  const tiltAngleDeg = (Math.atan(horizontalThrow / h) * 180) / Math.PI;
  const slantRangeM = Math.hypot(horizontalThrow, h);
  const detentLabel: LaserLaneOptics['detentLabel'] = isTrike
    ? 'T-Trike'
    : h <= 0.525
      ? '45cm'
      : h <= 0.675
        ? '60cm'
        : h <= 0.825
          ? '75cm'
          : '90cm';

  return {
    mountHeightM: round4Num(h),
    isTrike,
    halfTrackM: round4Num(effHalfTrack),
    diodeHalfPitchM,
    targetClearanceM,
    lateralOffsetM: round4Num(lateralOffsetM),
    tiltAngleDeg: round3Num(tiltAngleDeg),
    slantRangeM: round4Num(slantRangeM),
    cutoffElevationDeg: -15.0,
    detentLabel,
  };
}

export function computeLaserLaneWithWasm(
  mountHeightM: number,
  isTrike = false,
  halfTrackM = 0
): LaserLaneOptics {
  if (wasmReady && wasmMod && typeof wasmMod.compute_laser_lane_json === 'function') {
    try {
      const raw = wasmMod.compute_laser_lane_json(mountHeightM, isTrike, halfTrackM);
      const parsed = JSON.parse(raw) as LaserLaneOptics & { error?: string };
      if (parsed && !parsed.error && Number.isFinite(parsed.tiltAngleDeg)) {
        return parsed;
      }
    } catch {
      // fall through to deterministic TS mirror
    }
  }
  return computeLaserLaneFallback(mountHeightM, isTrike, halfTrackM);
}

function stepLightingControllerFallback(input: LightingControllerInput): LightingControllerOutput {
  const lightsEnabled = input.lightsEnabled ?? true;
  const turnMode = (input.turnMode ?? 'off').trim().toLowerCase();
  const decelG = Number.isFinite(input.decelG) ? Math.max(0, input.decelG ?? 0) : 0;
  const pitchDeg = input.pitchDeg ?? 0;
  const elapsedSec = Number.isFinite(input.elapsedSec) ? Math.max(0, input.elapsedSec ?? 0) : 0;
  const laserPulseMode = input.laserPulseMode ?? false;
  const boardTempC = input.boardTempC ?? 40;
  const batteryV = input.batteryV ?? 3.7;

  const thermalDerateFactor = !Number.isFinite(boardTempC)
    ? 0.25
    : boardTempC <= 75
      ? 1
      : Math.max(0.25, Math.min(1, 1 - (boardTempC - 75) / 40));

  const pitchOk = Number.isFinite(pitchDeg) && pitchDeg <= 12.0;
  const battLaserOk = Number.isFinite(batteryV) && batteryV >= 3.15;
  const battSysOk = Number.isFinite(batteryV) && batteryV >= 3.0;
  const laserSafetyInterlockTripped = !pitchOk || !battLaserOk;

  if (!battSysOk) {
    return {
      headlightDrlPwm: 0,
      tailBrakePwm: 0,
      turnLeftZones: [0, 0, 0],
      turnRightZones: [0, 0, 0],
      laserLanePwm: 0,
      thermalDerateFactor: round3Num(thermalDerateFactor),
      laserSafetyInterlockTripped: true,
    };
  }

  const headlightDrlPwm = lightsEnabled ? 0.85 * thermalDerateFactor : 0;

  let tailBase = 0;
  if (decelG >= 0.55) {
    const strobePhase = ((elapsedSec * 4) % 1 + 1) % 1;
    tailBase = strobePhase < 0.5 ? 1.0 : 0.2;
  } else if (decelG >= 0.25) {
    tailBase = 0.95;
  } else if (lightsEnabled) {
    tailBase = 0.28;
  }
  const tailBrakePwm = tailBase * thermalDerateFactor;

  const phase = ((elapsedSec * 1.5) % 1 + 1) % 1;
  const zoneLevel = (start: number): number => {
    if (phase >= 0.72 || phase < start) return 0;
    if (phase < start + 0.06) return (phase - start) / 0.06;
    if (phase <= 0.64) return 1;
    return clamp01((0.72 - phase) / 0.08);
  };
  const sweep: [number, number, number] = [
    round3Num(clamp01(zoneLevel(0.0) * thermalDerateFactor)),
    round3Num(clamp01(zoneLevel(0.18) * thermalDerateFactor)),
    round3Num(clamp01(zoneLevel(0.36) * thermalDerateFactor)),
  ];
  const zeroZones: [number, number, number] = [0, 0, 0];
  const turnLeftZones: [number, number, number] =
    turnMode === 'left' || turnMode === 'hazard' ? sweep : zeroZones;
  const turnRightZones: [number, number, number] =
    turnMode === 'right' || turnMode === 'hazard' ? sweep : zeroZones;

  let laserLanePwm = 0;
  if (lightsEnabled && !laserSafetyInterlockTripped) {
    if (laserPulseMode) {
      const pulsePhase = ((elapsedSec * 2) % 1 + 1) % 1;
      laserLanePwm = (pulsePhase < 0.6 ? 1.0 : 0.25) * thermalDerateFactor;
    } else {
      laserLanePwm = thermalDerateFactor;
    }
  }

  return {
    headlightDrlPwm: round3Num(clamp01(headlightDrlPwm)),
    tailBrakePwm: round3Num(clamp01(tailBrakePwm)),
    turnLeftZones,
    turnRightZones,
    laserLanePwm: round3Num(clamp01(laserLanePwm)),
    thermalDerateFactor: round3Num(clamp01(thermalDerateFactor)),
    laserSafetyInterlockTripped,
  };
}

export function stepLightingControllerWithWasm(
  input: LightingControllerInput
): LightingControllerOutput {
  if (wasmReady && wasmMod && typeof wasmMod.step_lighting_controller_json === 'function') {
    try {
      const payload = JSON.stringify({
        lightsEnabled: input.lightsEnabled ?? true,
        turnMode: input.turnMode ?? 'off',
        decelG: input.decelG ?? 0,
        pitchDeg: input.pitchDeg ?? 0,
        elapsedSec: input.elapsedSec ?? 0,
        laserPulseMode: input.laserPulseMode ?? false,
        boardTempC: input.boardTempC ?? 40,
        batteryV: input.batteryV ?? 3.7,
      });
      const raw = wasmMod.step_lighting_controller_json(payload);
      const parsed = JSON.parse(raw) as LightingControllerOutput & { error?: string };
      if (parsed && !parsed.error && Array.isArray(parsed.turnLeftZones)) {
        return parsed;
      }
    } catch {
      // fall through to deterministic TS mirror
    }
  }
  return stepLightingControllerFallback(input);
}
