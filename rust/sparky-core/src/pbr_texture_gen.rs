use std::f32::consts::TAU;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PbrMaterialKind {
    CarbonTwill,
    CarbonUd,
    CncBillet,
    BrushedAlloy,
    PowderCoat,
    TireRubber,
    LeatherStitch,
    DiamondKnurl,
    EpoxyFloor,
}

impl PbrMaterialKind {
    pub fn from_str_kind(s: &str) -> Self {
        match s {
            "carbon_twill" => Self::CarbonTwill,
            "carbon_ud" => Self::CarbonUd,
            "cnc_billet" => Self::CncBillet,
            "brushed_alloy" => Self::BrushedAlloy,
            "powder_coat" => Self::PowderCoat,
            "tire_rubber" => Self::TireRubber,
            "leather_stitch" => Self::LeatherStitch,
            "diamond_knurl" => Self::DiamondKnurl,
            "epoxy_floor" => Self::EpoxyFloor,
            _ => Self::PowderCoat,
        }
    }
}

/// Complete 4-map RGBA8 PBR texture set baked deterministically in Rust.
#[derive(Debug, Clone)]
pub struct PbrTextureSet {
    pub size: u32,
    pub albedo: Vec<u8>,
    pub normal: Vec<u8>,
    pub orm: Vec<u8>,
    pub clearcoat_normal: Vec<u8>,
}

#[inline]
fn hash2(ix: i32, iy: i32, seed: u32) -> f32 {
    let mut h = (ix as u32).wrapping_mul(374_761_393)
        ^ (iy as u32).wrapping_mul(668_265_263)
        ^ seed.wrapping_mul(1_442_695_041);
    h = (h ^ (h >> 13)).wrapping_mul(1_274_126_177);
    h ^= h >> 16;
    (h & 0x00ff_ffff) as f32 / 16_777_215.0
}

/// Periodic seamless value noise on [0, period) × [0, period).
#[inline]
fn periodic_noise(u: f32, v: f32, period_x: i32, period_y: i32, seed: u32) -> f32 {
    let px = period_x.max(1);
    let py = period_y.max(1);
    let x = u * px as f32;
    let y = v * py as f32;
    let x0 = x.floor() as i32;
    let y0 = y.floor() as i32;
    let fx = x - x0 as f32;
    let fy = y - y0 as f32;
    let sx = fx * fx * (3.0 - 2.0 * fx);
    let sy = fy * fy * (3.0 - 2.0 * fy);

    let rx0 = x0.rem_euclid(px);
    let rx1 = (x0 + 1).rem_euclid(px);
    let ry0 = y0.rem_euclid(py);
    let ry1 = (y0 + 1).rem_euclid(py);

    let n00 = hash2(rx0, ry0, seed);
    let n10 = hash2(rx1, ry0, seed);
    let n01 = hash2(rx0, ry1, seed);
    let n11 = hash2(rx1, ry1, seed);

    let nx0 = n00 + (n10 - n00) * sx;
    let nx1 = n01 + (n11 - n01) * sx;
    nx0 + (nx1 - nx0) * sy
}

#[inline]
fn periodic_fbm(u: f32, v: f32, base_px: i32, base_py: i32, octaves: u32, seed: u32) -> f32 {
    let mut sum = 0.0f32;
    let mut amp = 0.5f32;
    let mut norm = 0.0f32;
    let mut px = base_px;
    let mut py = base_py;
    for oct in 0..octaves {
        sum += amp * periodic_noise(u, v, px, py, seed.wrapping_add(oct * 97));
        norm += amp;
        amp *= 0.5;
        px = (px * 2).min(256);
        py = (py * 2).min(256);
    }
    if norm > 0.0 {
        sum / norm
    } else {
        0.5
    }
}

#[inline]
fn clamp01(v: f32) -> f32 {
    v.clamp(0.0, 1.0)
}

#[inline]
fn to_u8(v: f32) -> u8 {
    (clamp01(v) * 255.0 + 0.5) as u8
}

#[inline]
fn tri_wave(t: f32) -> f32 {
    let f = t - t.floor();
    1.0 - (2.0 * f - 1.0).abs()
}

pub fn bake_pbr_texture_set(kind: PbrMaterialKind, size_px: u32, seed: u32) -> PbrTextureSet {
    let size = size_px.clamp(32, 1024);
    let n = (size as usize) * (size as usize);
    let mut albedo = vec![255u8; n * 4];
    let mut normal = vec![255u8; n * 4];
    let mut orm = vec![255u8; n * 4];
    let mut clearcoat_normal = vec![255u8; n * 4];
    let mut height = vec![0.5f32; n];
    let mut cc_height = vec![0.5f32; n];

    let inv_s = 1.0 / size as f32;

    for y in 0..size {
        let v = (y as f32 + 0.5) * inv_s;
        for x in 0..size {
            let u = (x as f32 + 0.5) * inv_s;
            let idx = (y as usize) * (size as usize) + (x as usize);
            let p4 = idx * 4;

            let (r, g, b, h, cch, ao, rough, metal) = match kind {
                PbrMaterialKind::CarbonTwill => {
                    // 2x2 diagonal twill weave (8 cells per tile)
                    let cells = 8.0f32;
                    let cu = u * cells;
                    let cv = v * cells;
                    let ix = cu.floor() as i32;
                    let iy = cv.floor() as i32;
                    let fu = cu - ix as f32;
                    let fv = cv - iy as f32;
                    let phase = (ix + iy).rem_euclid(4);
                    let warp_over = phase < 2;

                    // Cross-fiber bundle arch + micro-filament striations
                    let arch = if warp_over {
                        (fu * std::f32::consts::PI).sin().powf(0.65)
                            * (0.65 + 0.35 * (fv * std::f32::consts::PI).sin())
                    } else {
                        (fv * std::f32::consts::PI).sin().powf(0.65)
                            * (0.65 + 0.35 * (fu * std::f32::consts::PI).sin())
                    };
                    let strand = if warp_over {
                        0.5 + 0.5 * (fu * TAU * 6.0).sin()
                    } else {
                        0.5 + 0.5 * (fv * TAU * 6.0).sin()
                    };
                    let sheen = if warp_over { 0.19 } else { 0.12 };
                    let tone = 0.08 + arch * sheen + strand * 0.025;
                    let h_val = clamp01(0.18 + arch * 0.72 + strand * 0.06);
                    let ao_val = clamp01(0.55 + arch * 0.45);
                    let rough_val = clamp01(0.28 + (1.0 - arch) * 0.24 + if warp_over { -0.04 } else { 0.04 });
                    let cc_h = 0.5 + (arch - 0.5) * 0.25 + (periodic_noise(u, v, 24, 24, seed) - 0.5) * 0.06;
                    (tone, tone * 1.03, tone * 1.08, h_val, cc_h, ao_val, rough_val, 0.28)
                }
                PbrMaterialKind::CarbonUd => {
                    // Unidirectional matte T800 carbon fibers running along U
                    let fiber = periodic_fbm(u, v, 6, 96, 3, seed);
                    let micro = periodic_noise(u, v, 12, 160, seed ^ 0x51a3);
                    let band = 0.5 + 0.5 * (v * TAU * 10.0 + fiber * 1.6).sin();
                    let tone = 0.11 + fiber * 0.075 + micro * 0.03 + band * 0.015;
                    let h_val = clamp01(0.3 + fiber * 0.45 + micro * 0.22);
                    let ao_val = clamp01(0.74 + fiber * 0.24);
                    let rough_val = clamp01(0.36 + (1.0 - fiber) * 0.14);
                    let cc_h = 0.5 + (fiber - 0.5) * 0.18;
                    (tone, tone * 1.02, tone * 1.05, h_val, cc_h, ao_val, rough_val, 0.22)
                }
                PbrMaterialKind::CncBillet => {
                    // Machined billet aluminum with fine concentric/swept end-mill toolpath passes
                    let du = u - 0.5;
                    let dv = v - 0.5;
                    let rad = (du * du + dv * dv).sqrt();
                    let stepover = 0.5 + 0.5 * (rad * TAU * 42.0).sin();
                    let pass_ripple = 0.5 + 0.5 * ((u * 18.0 + v * 4.0) * TAU).sin();
                    let grain = periodic_noise(u, v, 64, 16, seed);
                    let h_val = clamp01(0.42 + stepover * 0.26 + pass_ripple * 0.16 + grain * 0.14);
                    let base = 0.76 + (h_val - 0.5) * 0.14;
                    let ao_val = clamp01(0.84 + h_val * 0.16);
                    let rough_val = clamp01(0.18 + (1.0 - stepover) * 0.1 + grain * 0.05);
                    let cc_h = 0.5 + (stepover - 0.5) * 0.14;
                    (base * 0.97, base * 0.99, base * 1.02, h_val, cc_h, ao_val, rough_val, 0.93)
                }
                PbrMaterialKind::BrushedAlloy => {
                    // Anisotropic linear brushed aluminum / satin stainless
                    let streak = periodic_fbm(u, v, 6, 128, 3, seed);
                    let fine = periodic_noise(u, v, 10, 192, seed ^ 0x2b71);
                    let h_val = clamp01(0.32 + streak * 0.44 + fine * 0.22);
                    let base = 0.72 + (h_val - 0.5) * 0.16;
                    let ao_val = clamp01(0.82 + streak * 0.18);
                    let rough_val = clamp01(0.22 + (1.0 - streak) * 0.14);
                    let cc_h = 0.5 + (fine - 0.5) * 0.16;
                    (base * 0.96, base * 0.98, base, h_val, cc_h, ao_val, rough_val, 0.88)
                }
                PbrMaterialKind::PowderCoat => {
                    // Subtle automotive orange-peel powder coat stipple (neutral mid-white tint so base color multiplies cleanly)
                    let peel = periodic_fbm(u, v, 24, 24, 4, seed);
                    let stipple = periodic_noise(u, v, 96, 96, seed ^ 0x91e7);
                    let h_val = clamp01(0.35 + peel * 0.45 + stipple * 0.2);
                    let lum = 0.92 + (peel - 0.5) * 0.08;
                    let ao_val = clamp01(0.86 + peel * 0.14);
                    let rough_val = clamp01(0.34 + (1.0 - peel) * 0.14 + stipple * 0.05);
                    let cc_h = clamp01(0.3 + peel * 0.55 + stipple * 0.15);
                    (lum, lum, lum, h_val, cc_h, ao_val, rough_val, 0.08)
                }
                PbrMaterialKind::TireRubber => {
                    // Vulcanized EPDM tire sidewall & tread rubber micro-pebble + molding rib
                    let pebble = periodic_fbm(u, v, 36, 36, 4, seed);
                    let grit = periodic_noise(u, v, 128, 128, seed ^ 0x44f1);
                    let rib = 0.5 + 0.5 * (v * TAU * 16.0).sin();
                    let h_val = clamp01(0.28 + pebble * 0.4 + grit * 0.2 + rib * 0.12);
                    let tone = 0.09 + pebble * 0.04 + grit * 0.02;
                    let ao_val = clamp01(0.68 + pebble * 0.3);
                    let rough_val = clamp01(0.82 + (1.0 - pebble) * 0.12);
                    let cc_h = 0.5 + (pebble - 0.5) * 0.1;
                    (tone, tone, tone * 1.04, h_val, cc_h, ao_val, rough_val, 0.02)
                }
                PbrMaterialKind::LeatherStitch => {
                    // Natural pebble-grain saddle leather + parallel double-stitch welt channels
                    let grain = periodic_fbm(u, v, 28, 28, 4, seed);
                    let pore = periodic_noise(u, v, 112, 112, seed ^ 0x77b3);
                    // Two recessed stitch channels near u = 0.18 and u = 0.82
                    let d_seam = (u - 0.18).abs().min((u - 0.82).abs());
                    let seam_groove = clamp01(1.0 - d_seam / 0.022);
                    let stitch_dash = (0.5 + 0.5 * (v * TAU * 20.0).sin()).powf(4.0);
                    let is_thread = seam_groove > 0.55 && stitch_dash > 0.42;

                    let base_h = clamp01(0.45 + grain * 0.38 - pore * 0.12 - seam_groove * 0.36);
                    let h_val = if is_thread { clamp01(base_h + 0.28) } else { base_h };
                    let (cr, cg, cb) = if is_thread {
                        (0.36, 0.34, 0.32)
                    } else {
                        let t = 0.10 + grain * 0.055 - seam_groove * 0.04;
                        (t * 1.04, t, t * 0.96)
                    };
                    let ao_val = clamp01(0.76 + grain * 0.2 - seam_groove * 0.42);
                    let rough_val = clamp01(0.56 + (1.0 - grain) * 0.2 + seam_groove * 0.15);
                    let cc_h = 0.5 + (grain - 0.5) * 0.22;
                    (cr, cg, cb, h_val, cc_h, ao_val, rough_val, 0.06)
                }
                PbrMaterialKind::DiamondKnurl => {
                    // 45-degree crossed CNC diamond pyramid knurling (16 diamonds per tile)
                    let freq = 16.0f32;
                    let d1 = tri_wave((u + v) * freq);
                    let d2 = tri_wave((u - v) * freq);
                    let pyramid = d1.min(d2).min(0.86) / 0.86;
                    let micro = periodic_noise(u, v, 96, 96, seed) * 0.06;
                    let h_val = clamp01(pyramid * 0.92 + micro);
                    let tone = 0.11 + pyramid * 0.14 + micro;
                    let ao_val = clamp01(0.32 + pyramid * 0.68);
                    let rough_val = clamp01(0.78 - pyramid * 0.24);
                    let cc_h = 0.5 + (pyramid - 0.5) * 0.18;
                    (tone, tone, tone * 1.03, h_val, cc_h, ao_val, rough_val, 0.18)
                }
                PbrMaterialKind::EpoxyFloor => {
                    // Architectural studio poured epoxy floor with subtle mineral trowel variation
                    let trowel = periodic_fbm(u, v, 8, 8, 4, seed);
                    let fleck = periodic_noise(u, v, 64, 64, seed ^ 0x33c9);
                    let h_val = clamp01(0.42 + trowel * 0.36 + fleck * 0.14);
                    let base = 0.14 + trowel * 0.045 + if fleck > 0.92 { 0.04 } else { 0.0 };
                    let ao_val = clamp01(0.88 + trowel * 0.12);
                    let rough_val = clamp01(0.18 + (1.0 - trowel) * 0.14 + fleck * 0.04);
                    let cc_h = clamp01(0.4 + trowel * 0.3);
                    (base * 0.95, base * 0.99, base * 1.08, h_val, cc_h, ao_val, rough_val, 0.08)
                }
            };

            height[idx] = h;
            cc_height[idx] = cch;

            albedo[p4] = to_u8(r);
            albedo[p4 + 1] = to_u8(g);
            albedo[p4 + 2] = to_u8(b);
            albedo[p4 + 3] = 255;

            orm[p4] = to_u8(ao);
            orm[p4 + 1] = to_u8(rough);
            orm[p4 + 2] = to_u8(metal);
            orm[p4 + 3] = 255;
        }
    }

    // Bake exact tangent-space Sobel normals (unit Z-up) for primary & clearcoat micro-normal layers
    let (n_strength, cc_strength) = match kind {
        PbrMaterialKind::DiamondKnurl => (4.2f32, 0.9f32),
        PbrMaterialKind::CarbonTwill => (2.6, 0.7),
        PbrMaterialKind::LeatherStitch => (2.8, 0.8),
        PbrMaterialKind::TireRubber => (2.4, 0.5),
        PbrMaterialKind::CncBillet | PbrMaterialKind::BrushedAlloy => (1.7, 0.55),
        PbrMaterialKind::CarbonUd => (1.6, 0.5),
        PbrMaterialKind::PowderCoat => (1.1, 0.85),
        PbrMaterialKind::EpoxyFloor => (0.9, 0.45),
    };

    bake_sobel_normal(&height, size, n_strength, &mut normal);
    bake_sobel_normal(&cc_height, size, cc_strength, &mut clearcoat_normal);

    PbrTextureSet {
        size,
        albedo,
        normal,
        orm,
        clearcoat_normal,
    }
}

fn bake_sobel_normal(h: &[f32], size: u32, strength: f32, out: &mut [u8]) {
    let s = size as i32;
    let sample = |x: i32, y: i32| -> f32 {
        let rx = x.rem_euclid(s) as usize;
        let ry = y.rem_euclid(s) as usize;
        h[ry * (size as usize) + rx]
    };

    for y in 0..s {
        for x in 0..s {
            let tl = sample(x - 1, y - 1);
            let t = sample(x, y - 1);
            let tr = sample(x + 1, y - 1);
            let l = sample(x - 1, y);
            let r = sample(x + 1, y);
            let bl = sample(x - 1, y + 1);
            let b = sample(x, y + 1);
            let br = sample(x + 1, y + 1);

            let gx = (tr + 2.0 * r + br) - (tl + 2.0 * l + bl);
            let gy = (bl + 2.0 * b + br) - (tl + 2.0 * t + tr);

            let mut nx = -gx * strength;
            let mut ny = -gy * strength;
            let mut nz = 1.0f32;
            let len = (nx * nx + ny * ny + nz * nz).sqrt().max(1e-6);
            nx /= len;
            ny /= len;
            nz /= len;

            let p4 = ((y as usize) * (size as usize) + (x as usize)) * 4;
            out[p4] = to_u8(nx * 0.5 + 0.5);
            out[p4 + 1] = to_u8(ny * 0.5 + 0.5);
            out[p4 + 2] = to_u8(nz * 0.5 + 0.5);
            out[p4 + 3] = 255;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn all_9_pbr_kinds_produce_valid_unit_z_up_normals() {
        let kinds = [
            "carbon_twill",
            "carbon_ud",
            "cnc_billet",
            "brushed_alloy",
            "powder_coat",
            "tire_rubber",
            "leather_stitch",
            "diamond_knurl",
            "epoxy_floor",
        ];
        for k in kinds {
            let tex = bake_pbr_texture_set(PbrMaterialKind::from_str_kind(k), 64, 42);
            assert_eq!(tex.albedo.len(), 64 * 64 * 4);
            assert_eq!(tex.normal.len(), 64 * 64 * 4);
            assert_eq!(tex.orm.len(), 64 * 64 * 4);
            assert_eq!(tex.clearcoat_normal.len(), 64 * 64 * 4);
            for px in tex.normal.chunks_exact(4) {
                let nx = px[0] as f32 / 255.0 * 2.0 - 1.0;
                let ny = px[1] as f32 / 255.0 * 2.0 - 1.0;
                let nz = px[2] as f32 / 255.0 * 2.0 - 1.0;
                let len = (nx * nx + ny * ny + nz * nz).sqrt();
                assert!(nz > 0.05, "{k} normal Z must point +Z, got {nz}");
                assert!((len - 1.0).abs() < 0.04, "{k} normal not unit length: {len}");
            }
        }
    }
}
