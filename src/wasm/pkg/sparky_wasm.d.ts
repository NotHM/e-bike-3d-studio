/* tslint:disable */
/* eslint-disable */

export class InstanceBatchWasm {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    colors(): Float32Array;
    matrices(): Float32Array;
    readonly count: number;
}

export class PbrTextureSetWasm {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    albedo(): Uint8Array;
    clearcoat_normal(): Uint8Array;
    normal(): Uint8Array;
    orm(): Uint8Array;
    readonly size: number;
}

export class WasmCollisionWorld {
    free(): void;
    [Symbol.dispose](): void;
    constructor();
    resolve_movement_json(part_id: string, dx: number, dy: number, dz: number, floor_min_y: number): string;
    upsert_box_part(id: string, boxes_flat: Float32Array | number[], ox: number, oy: number, oz: number): void;
}

export function audit_bike_manufacturing_json(spec_json: string): string;

export function bake_pbr_texture_set(kind: string, size_px: number, seed: number): PbrTextureSetWasm;

export function compute_laser_lane_json(mount_height_m: number, is_trike: boolean, half_track_m: number): string;

export function compute_vehicle_mass_json(spec_json: string): string;

export function generate_instance_matrices(kind: string, params_json: string): InstanceBatchWasm;

export function material_ra_um(kind: string): number;

export function solve_frame_structure_json(spec_json: string, load_case: string, rider_mass_kg: number): string;

export function step_lighting_controller_json(input_json: string): string;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_instancebatchwasm_free: (a: number, b: number) => void;
    readonly __wbg_pbrtexturesetwasm_free: (a: number, b: number) => void;
    readonly __wbg_wasmcollisionworld_free: (a: number, b: number) => void;
    readonly audit_bike_manufacturing_json: (a: number, b: number) => [number, number];
    readonly bake_pbr_texture_set: (a: number, b: number, c: number, d: number) => number;
    readonly compute_laser_lane_json: (a: number, b: number, c: number) => [number, number];
    readonly compute_vehicle_mass_json: (a: number, b: number) => [number, number];
    readonly generate_instance_matrices: (a: number, b: number, c: number, d: number) => number;
    readonly instancebatchwasm_colors: (a: number) => any;
    readonly instancebatchwasm_count: (a: number) => number;
    readonly instancebatchwasm_matrices: (a: number) => any;
    readonly material_ra_um: (a: number, b: number) => number;
    readonly pbrtexturesetwasm_albedo: (a: number) => any;
    readonly pbrtexturesetwasm_clearcoat_normal: (a: number) => any;
    readonly pbrtexturesetwasm_normal: (a: number) => any;
    readonly pbrtexturesetwasm_orm: (a: number) => any;
    readonly pbrtexturesetwasm_size: (a: number) => number;
    readonly solve_frame_structure_json: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly step_lighting_controller_json: (a: number, b: number) => [number, number];
    readonly wasmcollisionworld_new: () => number;
    readonly wasmcollisionworld_resolve_movement_json: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number];
    readonly wasmcollisionworld_upsert_box_part: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => void;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
