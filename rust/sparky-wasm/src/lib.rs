use js_sys::{Float32Array, Uint8Array};
use sparky_core::bike_manufacturing_qa::{audit_bike_manufacturing, BikeManufacturingSpec};
use sparky_core::bvh_collision::CollisionWorld;
use sparky_core::led_laser_ctrl::{
    compute_laser_lane_optics, step_lighting_controller, LightingControllerInput,
};
use sparky_core::mass_properties::{compute_vehicle_mass_from_spec, VehicleMassSpecInput};
use sparky_core::pbr_texture_gen::{
    bake_pbr_texture_set as core_bake_pbr, material_ra_um as core_material_ra_um, PbrMaterialKind,
    PbrTextureSet,
};
use sparky_core::procedural_detail::{
    generate_instance_matrices as core_generate_instances, InstanceBatch, InstanceGeneratorKind,
};
use sparky_core::structural_dsm::{
    solve_frame_structure, FrameStructureSpecInput, StructuralLoadCase,
};
use std::collections::HashMap;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub struct PbrTextureSetWasm {
    inner: PbrTextureSet,
}

#[wasm_bindgen]
impl PbrTextureSetWasm {
    #[wasm_bindgen(getter)]
    pub fn size(&self) -> u32 {
        self.inner.size
    }

    pub fn albedo(&self) -> Uint8Array {
        Uint8Array::from(self.inner.albedo.as_slice())
    }

    pub fn normal(&self) -> Uint8Array {
        Uint8Array::from(self.inner.normal.as_slice())
    }

    pub fn orm(&self) -> Uint8Array {
        Uint8Array::from(self.inner.orm.as_slice())
    }

    pub fn clearcoat_normal(&self) -> Uint8Array {
        Uint8Array::from(self.inner.clearcoat_normal.as_slice())
    }
}

#[wasm_bindgen]
pub fn bake_pbr_texture_set(kind: &str, size_px: u32, seed: u32) -> PbrTextureSetWasm {
    let parsed = PbrMaterialKind::from_str_kind(kind);
    PbrTextureSetWasm {
        inner: core_bake_pbr(parsed, size_px, seed),
    }
}

#[wasm_bindgen]
pub fn material_ra_um(kind: &str) -> f32 {
    core_material_ra_um(PbrMaterialKind::from_str_kind(kind))
}

#[wasm_bindgen]
pub fn audit_bike_manufacturing_json(spec_json: &str) -> String {
    match serde_json::from_str::<BikeManufacturingSpec>(spec_json) {
        Ok(spec) => {
            let report = audit_bike_manufacturing(&spec);
            serde_json::to_string(&report).unwrap_or_else(|_| "{}".into())
        }
        Err(err) => serde_json::json!({ "error": err.to_string() }).to_string(),
    }
}

#[wasm_bindgen]
pub struct InstanceBatchWasm {
    inner: InstanceBatch,
}

#[wasm_bindgen]
impl InstanceBatchWasm {
    #[wasm_bindgen(getter)]
    pub fn count(&self) -> u32 {
        self.inner.count as u32
    }

    pub fn matrices(&self) -> Float32Array {
        Float32Array::from(self.inner.matrices.as_slice())
    }

    pub fn colors(&self) -> Float32Array {
        Float32Array::from(self.inner.colors.as_slice())
    }
}

#[wasm_bindgen]
pub fn generate_instance_matrices(kind: &str, params_json: &str) -> InstanceBatchWasm {
    let parsed = InstanceGeneratorKind::from_str_kind(kind);
    let params: HashMap<String, f64> = serde_json::from_str(params_json).unwrap_or_default();
    InstanceBatchWasm {
        inner: core_generate_instances(parsed, &params),
    }
}

#[wasm_bindgen]
pub fn compute_vehicle_mass_json(spec_json: &str) -> String {
    match serde_json::from_str::<VehicleMassSpecInput>(spec_json) {
        Ok(spec) => {
            let report = compute_vehicle_mass_from_spec(&spec);
            serde_json::to_string(&report).unwrap_or_else(|_| "{}".into())
        }
        Err(err) => serde_json::json!({ "error": err.to_string() }).to_string(),
    }
}

#[wasm_bindgen]
pub fn solve_frame_structure_json(spec_json: &str, load_case: &str, rider_mass_kg: f64) -> String {
    match serde_json::from_str::<FrameStructureSpecInput>(spec_json) {
        Ok(spec) => {
            let lc = StructuralLoadCase::from_str_case(load_case);
            let report = solve_frame_structure(&spec, lc, rider_mass_kg);
            serde_json::to_string(&report).unwrap_or_else(|_| "{}".into())
        }
        Err(err) => serde_json::json!({ "error": err.to_string() }).to_string(),
    }
}

#[wasm_bindgen]
pub fn compute_laser_lane_json(mount_height_m: f64, is_trike: bool, half_track_m: f64) -> String {
    let optics = compute_laser_lane_optics(mount_height_m, is_trike, half_track_m);
    serde_json::to_string(&optics).unwrap_or_else(|_| "{}".into())
}

#[wasm_bindgen]
pub fn step_lighting_controller_json(input_json: &str) -> String {
    match serde_json::from_str::<LightingControllerInput>(input_json) {
        Ok(input) => {
            let output = step_lighting_controller(&input);
            serde_json::to_string(&output).unwrap_or_else(|_| "{}".into())
        }
        Err(err) => serde_json::json!({ "error": err.to_string() }).to_string(),
    }
}

#[wasm_bindgen]
pub struct WasmCollisionWorld {
    inner: CollisionWorld,
}

#[wasm_bindgen]
impl WasmCollisionWorld {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
            inner: CollisionWorld::new(),
        }
    }

    pub fn upsert_box_part(&mut self, id: &str, boxes_flat: &[f32], ox: f32, oy: f32, oz: f32) {
        self.inner.upsert_box_part(id.to_string(), boxes_flat, [ox, oy, oz]);
    }

    pub fn resolve_movement_json(
        &mut self,
        part_id: &str,
        dx: f32,
        dy: f32,
        dz: f32,
        floor_min_y: f32,
    ) -> String {
        let res = self.inner.resolve_movement(part_id, [dx, dy, dz], floor_min_y);
        serde_json::to_string(&res).unwrap_or_else(|_| "{}".into())
    }
}

impl Default for WasmCollisionWorld {
    fn default() -> Self {
        Self::new()
    }
}
