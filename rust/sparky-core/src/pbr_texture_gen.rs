use std::f32::consts::{FRAC_PI_2, TAU};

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

/// Shop-floor physical surface finish roughness average `Ra` in micrometers (um)
/// matching `hardware/specs/manufacturing_qa.json`.
pub fn material_ra_um(kind: PbrMaterialKind) -> f32 {
    match kind {
        PbrMaterialKind::CncBillet => 0.8,
        PbrMaterialKind::BrushedAlloy => 1.6,
        PbrMaterialKind::CarbonTwill => 0.4,
        PbrMaterialKind::CarbonUd => 0.3,
        PbrMaterialKind::PowderCoat => 3.2,
        PbrMaterialKind::TireRubber => 12.5,
        PbrMaterialKind::LeatherStitch => 6.4,
        PbrMaterialKind::DiamondKnurl => 4.8,
        PbrMaterialKind::EpoxyFloor => 0.6,
    }
}

/// Maps physical `Ra` (um) monotonically into a physically plausible GGX microfacet base roughness anchor.
#[inline]
fn ra_to_ggx_roughness(ra_um: f32) -> f32 {
    (0.14 + 0.19 * (1.0 + ra_um.max(0.05)).ln()).clamp(0.14, 0.90)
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

/// Periodic seamless value noise on [0, period) x [0, period).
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

    let mut base_rgb = vec![[0.5f32; 3]; n];
    let mut base_ao = vec![1.0f32; n];
    let mut base_rough = vec![0.4f32; n];
    let mut base_metal = vec![0.0f32; n];
    let mut height = vec![0.5f32; n];
    let mut cc_height = vec![0.5f32; n];

    let ra_anchor = ra_to_ggx_roughness(material_ra_um(kind));
    let inv_s = 1.0 / size as f32;

    // Pass 1: Synthesize periodic micro-geometry heightfield + Ra-anchored material fields
    for y in 0..size {
        let v = (y as f32 + 0.5) * inv_s;
        for x in 0..size {
            let u = (x as f32 + 0.5) * inv_s;
            let idx = (y as usize) * (size as usize) + (x as usize);

            let (r, g, b, h, cch, ao, rough_local, metal) = match kind {
                PbrMaterialKind::CarbonTwill => {
                    let cells = 8.0f32;
                    let cu = u * cells;
                    let cv = v * cells;
                    let ix = cu.floor() as i32;
                    let iy = cv.floor() as i32;
                    let fu = cu - ix as f32;
                    let fv = cv - iy as f32;
                    let phase = (ix + iy).rem_euclid(4);
                    let warp_over = phase < 2;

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
                    // Seamless periodic CNC swept end-mill toolpath passes (periodic across [0, 1))
                    let cx = (u - 0.5).abs().min(1.0 - (u - 0.5).abs());
                    let cy = (v - 0.5).abs().min(1.0 - (v - 0.5).abs());
                    let rad = (cx * cx + cy * cy).sqrt();
                    let stepover = 0.5 + 0.5 * (rad * TAU * 36.0).sin();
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
                    let grain = periodic_fbm(u, v, 28, 28, 4, seed);
                    let pore = periodic_noise(u, v, 112, 112, seed ^ 0x77b3);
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

            // Calibrate base roughness smoothly against physical surface finish Ra (um)
            let rough_cal = clamp01(rough_local * 0.72 + ra_anchor * 0.28);

            height[idx] = h;
            cc_height[idx] = cch;
            base_rgb[idx] = [r, g, b];
            base_ao[idx] = ao;
            base_rough[idx] = rough_cal;
            base_metal[idx] = metal;
        }
    }

    // Pass 2: Multi-directional horizon-occlusion cavity AO, bent-normal tilt & Laplacian edge-wear mask
    let (n_strength, cc_strength, horizon_scale, wear_gain) = match kind {
        PbrMaterialKind::DiamondKnurl => (4.0f32, 0.9f32, 3.8f32, 0.09f32),
        PbrMaterialKind::CarbonTwill => (2.5, 0.7, 3.0, 0.07),
        PbrMaterialKind::LeatherStitch => (2.6, 0.8, 3.2, 0.05),
        PbrMaterialKind::TireRubber => (2.3, 0.5, 2.8, 0.03),
        PbrMaterialKind::CncBillet | PbrMaterialKind::BrushedAlloy => (1.6, 0.55, 2.2, 0.08),
        PbrMaterialKind::CarbonUd => (1.5, 0.5, 2.0, 0.05),
        PbrMaterialKind::PowderCoat => (1.1, 0.85, 1.5, 0.03),
        PbrMaterialKind::EpoxyFloor => (0.9, 0.45, 1.2, 0.025),
    };

    const DIRS: [(i32, i32, f32, f32, f32); 8] = [
        (1, 0, 1.0, 0.0, 1.0),
        (-1, 0, -1.0, 0.0, 1.0),
        (0, 1, 0.0, 1.0, 1.0),
        (0, -1, 0.0, -1.0, 1.0),
        (1, 1, 0.70710677, 0.70710677, 1.4142135),
        (-1, 1, -0.70710677, 0.70710677, 1.4142135),
        (1, -1, 0.70710677, -0.70710677, 1.4142135),
        (-1, -1, -0.70710677, -0.70710677, 1.4142135),
    ];

    let s = size as i32;
    let sample_h = |x: i32, y: i32| -> f32 {
        let rx = x.rem_euclid(s) as usize;
        let ry = y.rem_euclid(s) as usize;
        height[ry * (size as usize) + rx]
    };

    for y in 0..s {
        for x in 0..s {
            let idx = (y as usize) * (size as usize) + (x as usize);
            let p4 = idx * 4;
            let hc = height[idx];

            // 8-direction horizon occlusion + bent normal + 1-ring Laplacian curvature
            let mut occ_sum = 0.0f32;
            let mut bent_x = 0.0f32;
            let mut bent_y = 0.0f32;
            let mut neighbor_sum = 0.0f32;

            for &(dx, dy, ux, uy, step_len) in &DIRS {
                let h1 = sample_h(x + dx, y + dy);
                let h2 = sample_h(x + dx * 2, y + dy * 2);
                neighbor_sum += h1;

                let s1 = ((h1 - hc).max(0.0)) / step_len;
                let s2 = ((h2 - hc).max(0.0)) / (step_len * 2.0);
                let max_slope = s1.max(s2);
                let dir_occ = (max_slope * horizon_scale).atan() / FRAC_PI_2;
                occ_sum += dir_occ;
                // Unoccluded sky escape tilts bent normal away from higher neighbor walls
                let escape = 1.0 - dir_occ;
                bent_x += ux * escape;
                bent_y += uy * escape;
            }

            let horizon_ao = clamp01(1.0 - (occ_sum / 8.0));
            let avg_neighbors = neighbor_sum / 8.0;
            // Local Laplacian curvature: >0 on convex micro-ridges, <0 in concave crevices/seams
            let curv = hc - avg_neighbors;
            let convex_wear = clamp01(curv * 5.0);
            let concave_crevice = clamp01(-curv * 5.0);

            // Modulate albedo (subtle edge-wear catchlights on ridges, deeper crevice darkening)
            let [br, bg, bb] = base_rgb[idx];
            let crevice_atten = 1.0 - concave_crevice * 0.24;
            let wear_boost = convex_wear * wear_gain;
            let fr = clamp01(br * crevice_atten + wear_boost);
            let fg = clamp01(bg * crevice_atten + wear_boost);
            let fb = clamp01(bb * crevice_atten + wear_boost);

            // Fold horizon cavity AO & crevice darkening into ORM Red (AO)
            let final_ao = clamp01(
                base_ao[idx] * (0.48 + 0.52 * horizon_ao) * (1.0 - concave_crevice * 0.34),
            );
            // Smooth convex ridges slightly lower roughness (crisp specular catchlight); crevices raise roughness
            let final_rough = clamp01(
                base_rough[idx] - convex_wear * 0.09 + concave_crevice * 0.11,
            );
            let final_metal = base_metal[idx];

            albedo[p4] = to_u8(fr);
            albedo[p4 + 1] = to_u8(fg);
            albedo[p4 + 2] = to_u8(fb);
            albedo[p4 + 3] = 255;

            orm[p4] = to_u8(final_ao);
            orm[p4 + 1] = to_u8(final_rough);
            orm[p4 + 2] = to_u8(final_metal);
            orm[p4 + 3] = 255;

            // Sobel tangent-space gradient + subtle bent-normal horizon tilt
            let tl = sample_h(x - 1, y - 1);
            let t = sample_h(x, y - 1);
            let tr = sample_h(x + 1, y - 1);
            let l = sample_h(x - 1, y);
            let r = sample_h(x + 1, y);
            let bl = sample_h(x - 1, y + 1);
            let b = sample_h(x, y + 1);
            let br_h = sample_h(x + 1, y + 1);

            let gx = (tr + 2.0 * r + br_h) - (tl + 2.0 * l + bl);
            let gy = (bl + 2.0 * b + br_h) - (tl + 2.0 * t + tr);

            let mut nx = -gx * n_strength + bent_x * 0.14;
            let mut ny = -gy * n_strength + bent_y * 0.14;
            let mut nz = 1.0f32;
            let len = (nx * nx + ny * ny + nz * nz).sqrt().max(1e-6);
            nx /= len;
            ny /= len;
            nz /= len;

            normal[p4] = to_u8(nx * 0.5 + 0.5);
            normal[p4 + 1] = to_u8(ny * 0.5 + 0.5);
            normal[p4 + 2] = to_u8(nz * 0.5 + 0.5);
            normal[p4 + 3] = 255;
        }
    }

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

    #[test]
    fn material_ra_um_matches_shop_floor_calibration() {
        assert_eq!(material_ra_um(PbrMaterialKind::CncBillet), 0.8);
        assert_eq!(material_ra_um(PbrMaterialKind::BrushedAlloy), 1.6);
        assert_eq!(material_ra_um(PbrMaterialKind::CarbonTwill), 0.4);
        assert_eq!(material_ra_um(PbrMaterialKind::CarbonUd), 0.3);
        assert_eq!(material_ra_um(PbrMaterialKind::PowderCoat), 3.2);
        assert_eq!(material_ra_um(PbrMaterialKind::TireRubber), 12.5);
        assert_eq!(material_ra_um(PbrMaterialKind::LeatherStitch), 6.4);
        assert_eq!(material_ra_um(PbrMaterialKind::DiamondKnurl), 4.8);
        assert_eq!(material_ra_um(PbrMaterialKind::EpoxyFloor), 0.6);
    }

    #[test]
    fn cavity_ao_and_edge_wear_produce_meaningful_micro_contrast() {
        for kind in [
            PbrMaterialKind::DiamondKnurl,
            PbrMaterialKind::CarbonTwill,
            PbrMaterialKind::LeatherStitch,
            PbrMaterialKind::CncBillet,
        ] {
            let tex = bake_pbr_texture_set(kind, 128, 77);
            let mut min_ao = 255u8;
            let mut max_ao = 0u8;
            let mut min_rough = 255u8;
            let mut max_rough = 0u8;
            for px in tex.orm.chunks_exact(4) {
                min_ao = min_ao.min(px[0]);
                max_ao = max_ao.max(px[0]);
                min_rough = min_rough.min(px[1]);
                max_rough = max_rough.max(px[1]);
            }
            assert!(
                max_ao.saturating_sub(min_ao) >= 35,
                "{kind:?} expected strong cavity AO contrast, got [{min_ao}, {max_ao}]"
            );
            assert!(
                max_rough.saturating_sub(min_rough) >= 20,
                "{kind:?} expected edge-wear vs crevice roughness contrast, got [{min_rough}, {max_rough}]"
            );
        }
    }

    #[test]
    fn textures_tile_seamlessly_across_periodic_boundaries() {
        let size = 64usize;
        for kind in [
            PbrMaterialKind::CarbonTwill,
            PbrMaterialKind::CncBillet,
            PbrMaterialKind::PowderCoat,
            PbrMaterialKind::DiamondKnurl,
            PbrMaterialKind::EpoxyFloor,
        ] {
            let tex = bake_pbr_texture_set(kind, size as u32, 99);
            // Measure average absolute albedo delta across wrap seam vs average interior neighbor delta
            let mut seam_diff = 0.0f32;
            let mut interior_diff = 0.0f32;
            for y in 0..size {
                let p_left = (y * size) * 4;
                let p_right = (y * size + (size - 1)) * 4;
                let p_mid0 = (y * size + size / 2) * 4;
                let p_mid1 = (y * size + size / 2 + 1) * 4;
                seam_diff += (tex.albedo[p_left] as f32 - tex.albedo[p_right] as f32).abs();
                interior_diff += (tex.albedo[p_mid0] as f32 - tex.albedo[p_mid1] as f32).abs();
            }
            let seam_mean = seam_diff / size as f32;
            let int_mean = (interior_diff / size as f32).max(2.0);
            assert!(
                seam_mean <= int_mean * 2.2 + 4.0,
                "{kind:?} horizontal wrap seam discontinuity: seam={seam_mean:.2}, interior={int_mean:.2}"
            );
        }
    }
}
