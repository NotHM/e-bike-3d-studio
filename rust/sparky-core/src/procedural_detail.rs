use glam::{EulerRot, Mat4, Quat, Vec3};
use std::collections::HashMap;
use std::f32::consts::{FRAC_PI_2, TAU};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum InstanceGeneratorKind {
    FastenerRing,
    TireLugs,
    RotorBobbins,
    WeldBeads,
    RadialFins,
}

impl InstanceGeneratorKind {
    pub fn from_str_kind(s: &str) -> Self {
        match s {
            "fastener_ring" => Self::FastenerRing,
            "tire_lugs" => Self::TireLugs,
            "rotor_bobbins" => Self::RotorBobbins,
            "weld_beads" => Self::WeldBeads,
            "radial_fins" => Self::RadialFins,
            _ => Self::FastenerRing,
        }
    }
}

/// Column-major 4x4 transform matrices (16 f32/instance) + RGB linear tint colors (3 f32/instance).
#[derive(Debug, Clone)]
pub struct InstanceBatch {
    pub matrices: Vec<f32>,
    pub colors: Vec<f32>,
    pub count: usize,
}

#[inline]
fn param(params: &HashMap<String, f64>, key: &str, default: f32) -> f32 {
    params.get(key).map(|v| *v as f32).unwrap_or(default)
}

#[inline]
fn hash_tint(i: usize, seed: u32) -> f32 {
    let mut h = (i as u32).wrapping_mul(2_654_435_761) ^ seed.wrapping_mul(374_761_393);
    h ^= h >> 15;
    h = h.wrapping_mul(2_246_822_519);
    h ^= h >> 13;
    (h & 0xffff) as f32 / 65535.0
}

fn push_instance(
    matrices: &mut Vec<f32>,
    colors: &mut Vec<f32>,
    pos: Vec3,
    rot: Quat,
    scale: Vec3,
    rgb: [f32; 3],
) {
    let mat = Mat4::from_scale_rotation_translation(scale, rot, pos);
    matrices.extend_from_slice(&mat.to_cols_array());
    colors.extend_from_slice(&rgb);
}

pub fn generate_instance_matrices(
    kind: InstanceGeneratorKind,
    params: &HashMap<String, f64>,
) -> InstanceBatch {
    let mut matrices = Vec::new();
    let mut colors = Vec::new();
    let seed = param(params, "seed", 1337.0) as u32;

    match kind {
        InstanceGeneratorKind::FastenerRing => {
            let count = (param(params, "count", 6.0).round() as usize).clamp(1, 256);
            let radius = param(params, "radius", 0.044);
            let cx = param(params, "cx", 0.0);
            let cy = param(params, "cy", 0.0);
            let cz = param(params, "cz", 0.0);
            let sx = param(params, "scale", 1.0);
            let radial_out = param(params, "radial", 0.0) > 0.5;
            let axis_z = param(params, "axisZ", 1.0);

            for i in 0..count {
                let a = (i as f32 / count as f32) * TAU;
                let pos = Vec3::new(cx + a.cos() * radius, cy + a.sin() * radius, cz);
                let dir = if radial_out {
                    Vec3::new(a.cos(), a.sin(), 0.0).normalize_or_zero()
                } else {
                    Vec3::new(0.0, 0.0, if axis_z >= 0.0 { 1.0 } else { -1.0 })
                };
                let rot = Quat::from_rotation_arc(Vec3::Y, dir);
                let v = 0.90 + hash_tint(i, seed) * 0.10;
                push_instance(&mut matrices, &mut colors, pos, rot, Vec3::splat(sx), [v, v, v * 1.01]);
            }
        }
        InstanceGeneratorKind::TireLugs => {
            let rows = (param(params, "rows", 28.0).round() as usize).clamp(6, 96);
            let outer_r = param(params, "outerR", 0.33);
            let tube_r = param(params, "tubeR", 0.055);
            let is_mx = param(params, "isMx", 0.0) > 0.5;
            let lug_h = if is_mx { 0.009 } else { 0.0075 };
            let crown_r = outer_r - 0.005;
            let tire_half_w = tube_r * 0.96;
            let center_r = outer_r - lug_h * 0.5;
            let shoulder_r = crown_r - tube_r * 0.075;
            let shoulder_z = tire_half_w * 0.54;
            let a_off = (0.5 / rows as f32) * TAU;

            for i in 0..rows {
                let a = (i as f32 / rows as f32) * TAU;
                let c_lat = if i % 2 == 0 { 1.0 } else { -1.0 } * tire_half_w * 0.08;
                let c_pos = Vec3::new(a.cos() * center_r, a.sin() * center_r, c_lat);
                let c_rot = Quat::from_rotation_z(a);
                let c_scale = Vec3::new(1.0, if i % 2 == 0 { 1.08 } else { 0.94 }, 1.05);
                let tv = 0.88 + hash_tint(i * 3, seed) * 0.12;
                push_instance(&mut matrices, &mut colors, c_pos, c_rot, c_scale, [tv, tv, tv]);

                for side in [-1.0f32, 1.0f32] {
                    let a_s = a + side * a_off * 0.5;
                    let s_pos = Vec3::new(a_s.cos() * shoulder_r, a_s.sin() * shoulder_r, side * shoulder_z);
                    let s_rot = Quat::from_euler(EulerRot::ZYX, a_s, -side * 0.22, side * 0.14);
                    let s_scale = Vec3::new(0.95, 0.96, if is_mx { 0.92 } else { 0.85 });
                    let sv = 0.86 + hash_tint(i * 3 + if side > 0.0 { 1 } else { 2 }, seed) * 0.12;
                    push_instance(&mut matrices, &mut colors, s_pos, s_rot, s_scale, [sv, sv, sv]);
                }
            }
        }
        InstanceGeneratorKind::RotorBobbins => {
            let count = (param(params, "count", 6.0).round() as usize).clamp(3, 24);
            let radius = param(params, "radius", 0.068);
            let z_offset = param(params, "zOffset", 0.0);
            let scale = param(params, "scale", 1.0);
            for i in 0..count {
                let a = (i as f32 / count as f32) * TAU;
                let pos = Vec3::new(a.cos() * radius, a.sin() * radius, z_offset);
                let rot = Quat::from_rotation_x(FRAC_PI_2);
                let v = 0.92 + hash_tint(i, seed) * 0.08;
                push_instance(&mut matrices, &mut colors, pos, rot, Vec3::splat(scale), [v, v * 0.99, v * 0.97]);
            }
        }
        InstanceGeneratorKind::WeldBeads => {
            // Stacked TIG weld-bead dime ring encircling a tube junction from p0 -> p1
            let count = (param(params, "count", 18.0).round() as usize).clamp(6, 128);
            let p0 = Vec3::new(param(params, "x0", 0.0), param(params, "y0", 0.0), param(params, "z0", 0.0));
            let p1 = Vec3::new(param(params, "x1", 0.0), param(params, "y1", 0.1), param(params, "z1", 0.0));
            let tube_r = param(params, "tubeRadius", 0.018);
            let bead_scale = param(params, "beadScale", 1.0);

            let axis = (p1 - p0).normalize_or(Vec3::Y);
            let ref_up = if axis.y.abs() < 0.95 { Vec3::Y } else { Vec3::X };
            let tangent_u = axis.cross(ref_up).normalize();
            let tangent_v = axis.cross(tangent_u).normalize();

            for i in 0..count {
                let a = (i as f32 / count as f32) * TAU;
                let radial = tangent_u * a.cos() + tangent_v * a.sin();
                let ring_tan = (-tangent_u * a.sin() + tangent_v * a.cos()).normalize();
                // Slight axial wave mimics real hand-laid TIG dime overlap
                let axial_jig = ((i as f32 * 1.7).sin()) * 0.0005;
                let pos = p0 + radial * (tube_r * 1.02) + axis * axial_jig;
                let rot = Quat::from_rotation_arc(Vec3::Y, (ring_tan + axis * 0.35).normalize());
                let sc = Vec3::new(bead_scale * 1.15, bead_scale * 0.65, bead_scale * 0.95);
                // Subtle heat-affected straw/silver variation
                let t = hash_tint(i, seed);
                let rgb = [0.88 + t * 0.10, 0.86 + t * 0.09, 0.82 + t * 0.10];
                push_instance(&mut matrices, &mut colors, pos, rot, sc, rgb);
            }
        }
        InstanceGeneratorKind::RadialFins => {
            let count = (param(params, "count", 24.0).round() as usize).clamp(2, 180);
            let linear = param(params, "linear", 0.0) > 0.5;
            let z_offset = param(params, "zOffset", 0.0);
            let scale = param(params, "scale", 1.0);

            if linear {
                let span_x = param(params, "spanX", 0.42);
                let cx = param(params, "cx", 0.0);
                let cy = param(params, "cy", 0.0);
                for i in 0..count {
                    let frac = if count > 1 { i as f32 / (count - 1) as f32 } else { 0.5 };
                    let x = cx + (frac - 0.5) * span_x;
                    let pos = Vec3::new(x, cy, z_offset);
                    let v = 0.88 + hash_tint(i, seed) * 0.10;
                    push_instance(&mut matrices, &mut colors, pos, Quat::IDENTITY, Vec3::splat(scale), [v, v, v]);
                }
            } else {
                let inner_r = param(params, "innerR", 0.08);
                let outer_r = param(params, "outerR", 0.11);
                let mid_r = (inner_r + outer_r) * 0.5;
                let cx = param(params, "cx", 0.0);
                let cy = param(params, "cy", 0.0);
                for i in 0..count {
                    let a = (i as f32 / count as f32) * TAU;
                    let pos = Vec3::new(cx + a.cos() * mid_r, cy + a.sin() * mid_r, z_offset);
                    let rot = Quat::from_rotation_z(a);
                    let v = 0.88 + hash_tint(i, seed) * 0.10;
                    push_instance(&mut matrices, &mut colors, pos, rot, Vec3::splat(scale), [v, v, v]);
                }
            }
        }
    }

    let count = matrices.len() / 16;
    InstanceBatch {
        matrices,
        colors,
        count,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn generates_valid_packed_matrices_and_colors() {
        let mut p = HashMap::new();
        p.insert("count".into(), 12.0);
        p.insert("radius".into(), 0.05);
        let batch = generate_instance_matrices(InstanceGeneratorKind::FastenerRing, &p);
        assert_eq!(batch.count, 12);
        assert_eq!(batch.matrices.len(), 12 * 16);
        assert_eq!(batch.colors.len(), 12 * 3);
        assert!(batch.matrices.iter().all(|v| v.is_finite()));

        let weld = generate_instance_matrices(InstanceGeneratorKind::WeldBeads, &p);
        assert_eq!(weld.count, 12);
        assert!(weld.matrices.iter().all(|v| v.is_finite()));
    }
}
