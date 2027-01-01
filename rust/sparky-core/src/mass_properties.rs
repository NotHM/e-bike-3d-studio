use glam::{DMat3, DVec3};
use serde::{Deserialize, Serialize};
use std::f64::consts::PI;

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct EngineeringMaterial {
    pub id: &'static str,
    pub label: &'static str,
    pub density_kg_m3: f64,
    pub youngs_modulus_gpa: f64,
    pub poisson: f64,
    pub yield_mpa: f64,
    pub endurance_mpa: f64,
    pub default_wall_mm: f64,
}

pub const MATERIAL_CATALOG: &[EngineeringMaterial] = &[
    EngineeringMaterial {
        id: "al_6061_t6",
        label: "6061-T6 Hydroformed Aluminum",
        density_kg_m3: 2700.0,
        youngs_modulus_gpa: 68.9,
        poisson: 0.33,
        yield_mpa: 276.0,
        endurance_mpa: 96.0,
        default_wall_mm: 2.2,
    },
    EngineeringMaterial {
        id: "al_7075_t6",
        label: "7075-T6 CNC Billet Aluminum",
        density_kg_m3: 2810.0,
        youngs_modulus_gpa: 71.7,
        poisson: 0.33,
        yield_mpa: 503.0,
        endurance_mpa: 159.0,
        default_wall_mm: 2.5,
    },
    EngineeringMaterial {
        id: "steel_4130_crmo",
        label: "4130 Chromoly Steel",
        density_kg_m3: 7850.0,
        youngs_modulus_gpa: 205.0,
        poisson: 0.29,
        yield_mpa: 460.0,
        endurance_mpa: 230.0,
        default_wall_mm: 1.5,
    },
    EngineeringMaterial {
        id: "cfrp_ud_t800",
        label: "T800 Unidirectional Carbon Fiber",
        density_kg_m3: 1580.0,
        youngs_modulus_gpa: 135.0,
        poisson: 0.28,
        yield_mpa: 650.0,
        endurance_mpa: 360.0,
        default_wall_mm: 2.0,
    },
    EngineeringMaterial {
        id: "cfrp_3k_twill",
        label: "3K 2x2 Twill Carbon Composite",
        density_kg_m3: 1550.0,
        youngs_modulus_gpa: 70.0,
        poisson: 0.30,
        yield_mpa: 480.0,
        endurance_mpa: 260.0,
        default_wall_mm: 1.8,
    },
    EngineeringMaterial {
        id: "li_ion_21700_pack",
        label: "21700 Lithium-Ion Structural Pack",
        density_kg_m3: 2150.0,
        youngs_modulus_gpa: 12.0,
        poisson: 0.32,
        yield_mpa: 45.0,
        endurance_mpa: 25.0,
        default_wall_mm: 3.0,
    },
    EngineeringMaterial {
        id: "rubber_epdm_tire",
        label: "Vulcanized EPDM Pneumatic Tire",
        density_kg_m3: 1150.0,
        youngs_modulus_gpa: 0.05,
        poisson: 0.48,
        yield_mpa: 14.0,
        endurance_mpa: 7.0,
        default_wall_mm: 5.0,
    },
    EngineeringMaterial {
        id: "copper_winding",
        label: "Electrolytic Copper Motor Winding",
        density_kg_m3: 8960.0,
        youngs_modulus_gpa: 117.0,
        poisson: 0.34,
        yield_mpa: 210.0,
        endurance_mpa: 85.0,
        default_wall_mm: 2.0,
    },
    EngineeringMaterial {
        id: "neodymium_n52",
        label: "N52 Sintered Neodymium Magnet",
        density_kg_m3: 7500.0,
        youngs_modulus_gpa: 160.0,
        poisson: 0.24,
        yield_mpa: 80.0,
        endurance_mpa: 50.0,
        default_wall_mm: 4.0,
    },
    EngineeringMaterial {
        id: "polycarbonate",
        label: "Optical Smoked Polycarbonate",
        density_kg_m3: 1200.0,
        youngs_modulus_gpa: 2.4,
        poisson: 0.37,
        yield_mpa: 62.0,
        endurance_mpa: 28.0,
        default_wall_mm: 3.2,
    },
    EngineeringMaterial {
        id: "petg_fdm",
        label: "PETG-GF FDM Tooling Polymer",
        density_kg_m3: 1270.0,
        youngs_modulus_gpa: 2.1,
        poisson: 0.38,
        yield_mpa: 46.0,
        endurance_mpa: 18.0,
        default_wall_mm: 3.5,
    },
    EngineeringMaterial {
        id: "pa12_cf",
        label: "PA12-CF15 Carbon Nylon",
        density_kg_m3: 1220.0,
        youngs_modulus_gpa: 6.8,
        poisson: 0.34,
        yield_mpa: 85.0,
        endurance_mpa: 42.0,
        default_wall_mm: 2.8,
    },
];

pub fn get_material(id: &str) -> &'static EngineeringMaterial {
    MATERIAL_CATALOG
        .iter()
        .find(|m| m.id == id)
        .unwrap_or(&MATERIAL_CATALOG[0])
}

pub fn default_frame_material_for_model(model_id: &str) -> &'static EngineeringMaterial {
    match model_id {
        "road_aero_13" | "velomobile_10" => get_material("cfrp_ud_t800"),
        "scrambler_01" | "cruiser_02" | "cargo_front_11" | "tandem_12" => get_material("steel_4130_crmo"),
        "hubless_09" => get_material("al_7075_t6"),
        _ => get_material("al_6061_t6"),
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MeshMassProperties {
    pub volume_m3: f64,
    pub surface_area_m2: f64,
    pub mass_kg: f64,
    pub centroid: [f64; 3],
    /// Symmetric 3x3 inertia tensor about centroid [Ixx, Iyy, Izz, Ixy, Ixz, Iyz] in kg*m^2
    pub inertia_centroid: [f64; 6],
}

/// Exact signed-tetrahedron solid integration (or hollow thin-wall surface-shell integration)
/// computing volume, surface area, mass, centroid, and 3x3 inertia tensor via the parallel-axis theorem.
pub fn compute_mesh_mass_properties(
    vertices: &[[f32; 3]],
    indices: &[[u32; 3]],
    density_kg_m3: f64,
    thin_wall_m: Option<f64>,
) -> MeshMassProperties {
    let mut signed_vol6 = 0.0f64;
    let mut moment1 = DVec3::ZERO;
    let mut diag_int = DVec3::ZERO;
    let mut off_int = DVec3::ZERO; // (xy, xz, yz)
    let mut surface_area = 0.0f64;

    let mut shell_m1 = DVec3::ZERO;
    let mut shell_cov_diag = DVec3::ZERO;
    let mut shell_cov_off = DVec3::ZERO;

    for tri in indices {
        let (i0, i1, i2) = (tri[0] as usize, tri[1] as usize, tri[2] as usize);
        if i0 >= vertices.len() || i1 >= vertices.len() || i2 >= vertices.len() {
            continue;
        }
        let a = DVec3::new(vertices[i0][0] as f64, vertices[i0][1] as f64, vertices[i0][2] as f64);
        let b = DVec3::new(vertices[i1][0] as f64, vertices[i1][1] as f64, vertices[i1][2] as f64);
        let c = DVec3::new(vertices[i2][0] as f64, vertices[i2][1] as f64, vertices[i2][2] as f64);

        let cross = (b - a).cross(c - a);
        let tri_area = 0.5 * cross.length();
        surface_area += tri_area;

        // Exact triangle surface moments for hollow thin-wall shell mode
        let tri_c = (a + b + c) / 3.0;
        shell_m1 += tri_c * tri_area;
        // Exact integral of x_i * x_j over triangle area = (A / 12) * (sum_v v_i v_j + 9 c_i c_j)
        // Equivalently (A / 12) * (a_i a_j + b_i b_j + c_i c_j + (a_i+b_i+c_i)(a_j+b_j+c_j))
        let s_abc = a + b + c;
        let k_a = tri_area / 12.0;
        shell_cov_diag.x += k_a * (a.x * a.x + b.x * b.x + c.x * c.x + s_abc.x * s_abc.x);
        shell_cov_diag.y += k_a * (a.y * a.y + b.y * b.y + c.y * c.y + s_abc.y * s_abc.y);
        shell_cov_diag.z += k_a * (a.z * a.z + b.z * b.z + c.z * c.z + s_abc.z * s_abc.z);
        shell_cov_off.x += k_a * (a.x * a.y + b.x * b.y + c.x * c.y + s_abc.x * s_abc.y);
        shell_cov_off.y += k_a * (a.x * a.z + b.x * b.z + c.x * c.z + s_abc.x * s_abc.z);
        shell_cov_off.z += k_a * (a.y * a.z + b.y * b.z + c.y * c.z + s_abc.y * s_abc.z);

        // Signed tetrahedron (0, a, b, c) volume * 6 = a . (b x c)
        let det = a.dot(b.cross(c));
        signed_vol6 += det;
        moment1 += (a + b + c) * (det / 24.0);

        // Canonical symmetric second-moment integrals over tetrahedron:
        // int_T x^2 dV = (det / 60) * (a.x^2 + b.x^2 + c.x^2 + a.x*b.x + b.x*c.x + c.x*a.x)
        // int_T xy dV = (det / 120) * (2(ax*ay + bx*by + cx*cy) + ax*by + ay*bx + bx*cy + by*cx + cx*ay + cy*ax)
        let k_diag = det / 60.0;
        diag_int.x += k_diag * (a.x * a.x + b.x * b.x + c.x * c.x + a.x * b.x + b.x * c.x + c.x * a.x);
        diag_int.y += k_diag * (a.y * a.y + b.y * b.y + c.y * c.y + a.y * b.y + b.y * c.y + c.y * a.y);
        diag_int.z += k_diag * (a.z * a.z + b.z * b.z + c.z * c.z + a.z * b.z + b.z * c.z + c.z * a.z);

        let k_off = det / 120.0;
        off_int.x += k_off
            * (2.0 * (a.x * a.y + b.x * b.y + c.x * c.y)
                + a.x * b.y
                + a.y * b.x
                + b.x * c.y
                + b.y * c.x
                + c.x * a.y
                + c.y * a.x);
        off_int.y += k_off
            * (2.0 * (a.x * a.z + b.x * b.z + c.x * c.z)
                + a.x * b.z
                + a.z * b.x
                + b.x * c.z
                + b.z * c.x
                + c.x * a.z
                + c.z * a.x);
        off_int.z += k_off
            * (2.0 * (a.y * a.z + b.y * b.z + c.y * c.z)
                + a.y * b.z
                + a.z * b.y
                + b.y * c.z
                + b.z * c.y
                + c.y * a.z
                + c.z * a.y);
    }

    let solid_vol = (signed_vol6 / 6.0).abs();
    let sign = if signed_vol6 >= 0.0 { 1.0 } else { -1.0 };

    if let Some(wall_t) = thin_wall_m {
        if wall_t > 0.0 && surface_area > 1e-12 {
            let eff_vol = (surface_area * wall_t).min(if solid_vol > 1e-12 { solid_vol } else { f64::INFINITY });
            let mass = eff_vol * density_kg_m3;
            let c = shell_m1 / surface_area;
            let scale = mass / surface_area;
            let cxx = shell_cov_diag.x * scale - mass * c.x * c.x;
            let cyy = shell_cov_diag.y * scale - mass * c.y * c.y;
            let czz = shell_cov_diag.z * scale - mass * c.z * c.z;
            let cxy = shell_cov_off.x * scale - mass * c.x * c.y;
            let cxz = shell_cov_off.y * scale - mass * c.x * c.z;
            let cyz = shell_cov_off.z * scale - mass * c.y * c.z;
            return MeshMassProperties {
                volume_m3: eff_vol,
                surface_area_m2: surface_area,
                mass_kg: mass,
                centroid: [c.x, c.y, c.z],
                inertia_centroid: [
                    (cyy + czz).max(0.0),
                    (cxx + czz).max(0.0),
                    (cxx + cyy).max(0.0),
                    -cxy,
                    -cxz,
                    -cyz,
                ],
            };
        }
    }

    if solid_vol < 1e-15 {
        return MeshMassProperties {
            volume_m3: 0.0,
            surface_area_m2: surface_area,
            mass_kg: 0.0,
            centroid: [0.0, 0.0, 0.0],
            inertia_centroid: [0.0; 6],
        };
    }

    let c = (moment1 * sign) / solid_vol;
    let mass = solid_vol * density_kg_m3;
    // Covariance integral shifted to centroid via parallel-axis theorem
    let cxx = diag_int.x * sign * density_kg_m3 - mass * c.x * c.x;
    let cyy = diag_int.y * sign * density_kg_m3 - mass * c.y * c.y;
    let czz = diag_int.z * sign * density_kg_m3 - mass * c.z * c.z;
    let cxy = off_int.x * sign * density_kg_m3 - mass * c.x * c.y;
    let cxz = off_int.y * sign * density_kg_m3 - mass * c.x * c.z;
    let cyz = off_int.z * sign * density_kg_m3 - mass * c.y * c.z;

    MeshMassProperties {
        volume_m3: solid_vol,
        surface_area_m2: surface_area,
        mass_kg: mass,
        centroid: [c.x, c.y, c.z],
        inertia_centroid: [
            (cyy + czz).max(0.0),
            (cxx + czz).max(0.0),
            (cxx + cyy).max(0.0),
            -cxy,
            -cxz,
            -cyz,
        ],
    }
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TubeSpecInput {
    pub id: String,
    pub label: String,
    #[serde(default)]
    pub category: String,
    pub a: [f64; 3],
    pub b: [f64; 3],
    #[serde(default)]
    pub pair: bool,
    #[serde(default)]
    pub od_mm: Option<f64>,
    #[serde(default)]
    pub wall_mm: Option<f64>,
    #[serde(default)]
    pub material_id: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExplicitPartMassInput {
    pub part_id: String,
    pub label: String,
    pub material_id: String,
    pub mass_kg: f64,
    pub cog: [f64; 3],
    #[serde(default)]
    pub radius_gyration_m: Option<f64>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VehicleMassSpecInput {
    pub model_id: String,
    #[serde(default)]
    pub front_axle: Option<[f64; 3]>,
    #[serde(default)]
    pub rear_axle: Option<[f64; 3]>,
    #[serde(default)]
    pub bb_datum: Option<[f64; 3]>,
    #[serde(default)]
    pub seat_top: Option<[f64; 3]>,
    #[serde(default)]
    pub head_top: Option<[f64; 3]>,
    #[serde(default)]
    pub front_wheel_r: Option<f64>,
    #[serde(default)]
    pub rear_wheel_r: Option<f64>,
    #[serde(default)]
    pub front_track_half_m: Option<f64>,
    #[serde(default)]
    pub motor_watts: Option<f64>,
    #[serde(default)]
    pub battery_wh: Option<f64>,
    #[serde(default)]
    pub two_seater_mode: Option<bool>,
    #[serde(default)]
    pub frame_material_id: Option<String>,
    #[serde(default)]
    pub tubes: Vec<TubeSpecInput>,
    #[serde(default)]
    pub parts: Vec<ExplicitPartMassInput>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PartMassEntry {
    pub part_id: String,
    pub label: String,
    pub material_id: String,
    pub mass_kg: f64,
    pub cog: [f64; 3],
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VehicleMassReport {
    pub model_id: String,
    pub total_mass_kg: f64,
    pub cog_world: [f64; 3],
    pub front_weight_pct: f64,
    pub rear_weight_pct: f64,
    pub inertia_diag_kg_m2: [f64; 3],
    pub parts: Vec<PartMassEntry>,
    pub solver: String,
}

fn round3(v: f64) -> f64 {
    (v * 1000.0).round() / 1000.0
}

fn round2(v: f64) -> f64 {
    (v * 100.0).round() / 100.0
}

/// Computes complete SI vehicle mass, world CoG, front/rear axle weight split, and parallel-axis
/// principal diagonal inertia tensor directly from `BikeFrameGeometrySpec` (or explicit part list).
pub fn compute_vehicle_mass_from_spec(spec: &VehicleMassSpecInput) -> VehicleMassReport {
    let mut part_entries: Vec<(PartMassEntry, DVec3)> = Vec::new(); // (entry, local_I_diag)

    let front_axle = spec.front_axle.unwrap_or([0.62, 0.33, 0.0]);
    let rear_axle = spec.rear_axle.unwrap_or([-0.62, 0.33, 0.0]);
    let bb = spec.bb_datum.unwrap_or([-0.14, 0.30, 0.0]);
    let seat = spec.seat_top.unwrap_or([-0.32, 0.78, 0.0]);
    let head = spec.head_top.unwrap_or([0.38, 0.92, 0.0]);
    let f_r = spec.front_wheel_r.unwrap_or(0.32);
    let r_r = spec.rear_wheel_r.unwrap_or(0.32);
    let is_trike = spec.front_track_half_m.is_some();
    let is_2p = spec.two_seater_mode.unwrap_or(false);

    if !spec.parts.is_empty() {
        for p in &spec.parts {
            let rg = p.radius_gyration_m.unwrap_or(0.14);
            let i_loc = DVec3::splat(p.mass_kg * rg * rg);
            part_entries.push((
                PartMassEntry {
                    part_id: p.part_id.clone(),
                    label: p.label.clone(),
                    material_id: p.material_id.clone(),
                    mass_kg: round3(p.mass_kg),
                    cog: [round3(p.cog[0]), round3(p.cog[1]), round3(p.cog[2])],
                },
                i_loc,
            ));
        }
    } else {
        let frame_mat = spec
            .frame_material_id
            .as_deref()
            .map(get_material)
            .unwrap_or_else(|| default_frame_material_for_model(&spec.model_id));

        // 1. Structural frame & fork tubes from exact hollow circular cross-section integration
        let mut frame_mass = 0.0f64;
        let mut frame_m1 = DVec3::ZERO;
        let mut fork_mass = 0.0f64;
        let mut fork_m1 = DVec3::ZERO;
        let mut cockpit_mass = 0.0f64;
        let mut cockpit_m1 = DVec3::ZERO;

        for t in &spec.tubes {
            let a = DVec3::from_array(t.a);
            let b = DVec3::from_array(t.b);
            let len = (b - a).length();
            if len < 1e-4 {
                continue;
            }
            let mat = t
                .material_id
                .as_deref()
                .map(get_material)
                .unwrap_or(frame_mat);
            let od = (t.od_mm.unwrap_or(32.0) * 1e-3).clamp(0.012, 0.24);
            let wall = (t.wall_mm.unwrap_or(mat.default_wall_mm) * 1e-3).min(od * 0.42);
            let r_out = od * 0.5;
            let r_in = (r_out - wall).max(0.0);
            let area = PI * (r_out * r_out - r_in * r_in);
            // Include +18% for CNC gussets, dropouts, BB shell, and weld collars
            let mult = if t.pair { 2.0 } else { 1.0 };
            let m_seg = area * len * mat.density_kg_m3 * mult * 1.18;
            let mid = DVec3::new((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, if t.pair { 0.0 } else { (a.z + b.z) * 0.5 });

            if t.category == "front" {
                fork_mass += m_seg;
                fork_m1 += mid * m_seg;
            } else if t.category == "cockpit" {
                cockpit_mass += m_seg;
                cockpit_m1 += mid * m_seg;
            } else {
                frame_mass += m_seg;
                frame_m1 += mid * m_seg;
            }
        }

        if frame_mass < 1.2 {
            frame_mass = if spec.model_id == "road_aero_13" { 1.45 } else { 3.8 };
            frame_m1 = DVec3::new((front_axle[0] + rear_axle[0]) * 0.45, 0.48, 0.0) * frame_mass;
        }
        if is_2p && (spec.model_id == "rtrike_08" || spec.model_id == "model_y_14" || spec.model_id == "velomobile_10") {
            let stretch_m = 1.45;
            frame_mass += stretch_m;
            frame_m1 += DVec3::new(-0.52, 0.30, 0.0) * stretch_m;
        }

        let frame_cog = frame_m1 / frame_mass;
        part_entries.push((
            PartMassEntry {
                part_id: "chassis_frame".into(),
                label: "Main Chassis & Rear Triangle".into(),
                material_id: frame_mat.id.into(),
                mass_kg: round3(frame_mass),
                cog: [round3(frame_cog.x), round3(frame_cog.y), round3(frame_cog.z)],
            },
            DVec3::new(frame_mass * 0.04, frame_mass * 0.16, frame_mass * 0.18),
        ));

        let fork_final_m = (fork_mass + 0.95).max(1.3);
        let fork_cog = if fork_mass > 0.1 {
            fork_m1 / fork_mass
        } else {
            DVec3::new((front_axle[0] + head[0]) * 0.5, (front_axle[1] + head[1]) * 0.5, 0.0)
        };
        part_entries.push((
            PartMassEntry {
                part_id: "front_suspension_steering".into(),
                label: if is_trike { "Front Crossbeam & Kingpins".into() } else { "Front Fork & Triple Clamps".into() },
                material_id: "al_7075_t6".into(),
                mass_kg: round3(fork_final_m),
                cog: [round3(fork_cog.x), round3(fork_cog.y), round3(fork_cog.z)],
            },
            DVec3::splat(fork_final_m * 0.04),
        ));

        // 2. Front wheel(s)
        let is_road = spec.model_id == "road_aero_13" || spec.model_id == "tandem_12";
        let single_fw_m = if is_road {
            1.15
        } else if spec.model_id == "wheel_00" {
            9.2
        } else {
            2.1 + f_r * 3.8
        };
        let fw_total = if is_trike { single_fw_m * 2.0 } else { single_fw_m };
        part_entries.push((
            PartMassEntry {
                part_id: "front_wheels".into(),
                label: if is_trike { "Dual Front Wheels & Brakes".into() } else { "Front Wheel, Tire & Rotor".into() },
                material_id: "rubber_epdm_tire".into(),
                mass_kg: round3(fw_total),
                cog: [round3(front_axle[0]), round3(front_axle[1]), 0.0],
            },
            DVec3::new(fw_total * f_r * f_r * 0.5, fw_total * f_r * f_r * 0.5, fw_total * f_r * f_r),
        ));

        // 3. Rear wheel + optional hub motor
        let default_motor_w = match spec.model_id.as_str() {
            "road_aero_13" | "rtrike_08" | "cargo_front_11" | "tandem_12" | "rtrike_07" => 0.0,
            "hubless_09" | "velomobile_10" => 80000.0,
            "model_y_14" => 1000.0,
            _ => 750.0,
        };
        let motor_w = spec.motor_watts.unwrap_or(default_motor_w);
        let motor_mass = if motor_w <= 0.0 {
            0.0
        } else if motor_w >= 10000.0 {
            14.5
        } else {
            3.2 + (motor_w / 1000.0) * 1.4
        };
        let rw_mass = (if is_road { 1.45 } else { 2.3 + r_r * 4.0 }) + motor_mass;
        part_entries.push((
            PartMassEntry {
                part_id: "rear_drive_wheel".into(),
                label: if motor_w > 0.0 { "Rear Wheel & Electric Hub Motor".into() } else { "Rear Cassette Drive Wheel".into() },
                material_id: if motor_w > 0.0 { "copper_winding".into() } else { "rubber_epdm_tire".into() },
                mass_kg: round3(rw_mass),
                cog: [round3(rear_axle[0]), round3(rear_axle[1]), 0.0],
            },
            DVec3::new(rw_mass * r_r * r_r * 0.5, rw_mass * r_r * r_r * 0.5, rw_mass * r_r * r_r),
        ));

        // 4. Lithium battery pack (if electric)
        let default_wh = match spec.model_id.as_str() {
            "road_aero_13" | "rtrike_08" | "cargo_front_11" | "tandem_12" | "rtrike_07" => 0.0,
            "hubless_09" => 20200.0,
            "velomobile_10" => 20400.0,
            "model_y_14" => 960.0,
            "cargo_05" => 1200.0,
            _ => 720.0,
        };
        let bat_wh = spec.battery_wh.unwrap_or(default_wh);
        if bat_wh > 0.0 {
            // 21700 pack energy density ~150 Wh/kg incl. enclosure & BMS (~6.67 g/Wh)
            let bat_mass = (bat_wh / 150.0).clamp(2.8, 128.0);
            let bat_cog = match spec.model_id.as_str() {
                "model_y_14" => [-0.07, 0.204, -0.05],
                "velomobile_10" => [0.14, 0.24, 0.0],
                "hubless_09" => [0.08, 0.42, 0.0],
                _ => [(bb[0] + head[0]) * 0.48, (bb[1] + head[1]) * 0.46, 0.0],
            };
            part_entries.push((
                PartMassEntry {
                    part_id: "battery_pack".into(),
                    label: "Lithium-Ion Battery Pack".into(),
                    material_id: "li_ion_21700_pack".into(),
                    mass_kg: round3(bat_mass),
                    cog: [round3(bat_cog[0]), round3(bat_cog[1]), round3(bat_cog[2])],
                },
                DVec3::new(bat_mass * 0.012, bat_mass * 0.025, bat_mass * 0.028),
            ));
        }

        // 5. Cockpit, saddle & drivetrain
        let cock_m = (cockpit_mass + 0.85).max(1.0);
        let cock_cog = if cockpit_mass > 0.1 {
            cockpit_m1 / cockpit_mass
        } else {
            DVec3::from_array(head) + DVec3::new(-0.08, 0.12, 0.0)
        };
        part_entries.push((
            PartMassEntry {
                part_id: "cockpit_controls".into(),
                label: "Handlebars, Stem & Hydraulic Controls".into(),
                material_id: "al_6061_t6".into(),
                mass_kg: round3(cock_m),
                cog: [round3(cock_cog.x), round3(cock_cog.y), round3(cock_cog.z)],
            },
            DVec3::splat(cock_m * 0.02),
        ));

        let seat_m = if is_2p { 2.65 } else if is_road { 0.42 } else { 1.45 };
        part_entries.push((
            PartMassEntry {
                part_id: "saddle_seating".into(),
                label: if is_2p { "2P Tandem Seating Assembly".into() } else { "Seat & Mounting Hardware".into() },
                material_id: "cfrp_3k_twill".into(),
                mass_kg: round3(seat_m),
                cog: [round3(seat[0]), round3(seat[1]), 0.0],
            },
            DVec3::splat(seat_m * 0.025),
        ));

        let dt_m = if is_road { 1.25 } else { 1.85 };
        part_entries.push((
            PartMassEntry {
                part_id: "drivetrain".into(),
                label: "Crankset, Chain & Transmission".into(),
                material_id: "al_7075_t6".into(),
                mass_kg: round3(dt_m),
                cog: [round3((bb[0] + rear_axle[0]) * 0.45), round3(bb[1]), 0.04],
            },
            DVec3::splat(dt_m * 0.02),
        ));

        // 6. Aeromobile / Velomobile composite fairing & polycarbonate canopy
        if spec.model_id == "model_y_14" || spec.model_id == "velomobile_10" {
            let shell_m = if is_2p { 10.6 } else { 7.8 };
            part_entries.push((
                PartMassEntry {
                    part_id: "aero_fairing_canopy".into(),
                    label: "Composite Aero Fairing & Polycarbonate Canopy".into(),
                    material_id: "cfrp_3k_twill".into(),
                    mass_kg: round3(shell_m),
                    cog: [round3((front_axle[0] + rear_axle[0]) * 0.42), 0.56, 0.0],
                },
                DVec3::new(shell_m * 0.09, shell_m * 0.34, shell_m * 0.38),
            ));
        }
    }

    // Aggregate total mass, CoG, axle weight split, and parallel-axis inertia tensor
    let mut total_mass = 0.0f64;
    let mut m_cog = DVec3::ZERO;
    for (p, _) in &part_entries {
        total_mass += p.mass_kg;
        m_cog += DVec3::from_array(p.cog) * p.mass_kg;
    }
    let cog = if total_mass > 1e-6 { m_cog / total_mass } else { DVec3::ZERO };

    // Parallel-axis theorem: I_total = sum( I_local + m * (|r|^2 * I - r r^T) )
    let mut i_total = DMat3::ZERO;
    for (p, i_loc) in &part_entries {
        let r = DVec3::from_array(p.cog) - cog;
        let r2 = r.length_squared();
        let m = p.mass_kg;
        i_total.x_axis.x += i_loc.x + m * (r2 - r.x * r.x);
        i_total.y_axis.y += i_loc.y + m * (r2 - r.y * r.y);
        i_total.z_axis.z += i_loc.z + m * (r2 - r.z * r.z);
    }

    // Static wheelbase weight split: W_front / W_total = (x_cog - x_rear) / (x_front - x_rear)
    let wb = (front_axle[0] - rear_axle[0]).abs();
    let front_pct = if wb > 0.05 {
        ((cog.x - rear_axle[0]) / (front_axle[0] - rear_axle[0])).clamp(0.05, 0.95) * 100.0
    } else {
        50.0
    };
    let rear_pct = 100.0 - front_pct;

    VehicleMassReport {
        model_id: spec.model_id.clone(),
        total_mass_kg: round2(total_mass),
        cog_world: [round3(cog.x), round3(cog.y), round3(cog.z)],
        front_weight_pct: round2(front_pct),
        rear_weight_pct: round2(rear_pct),
        inertia_diag_kg_m2: [
            round3(i_total.x_axis.x),
            round3(i_total.y_axis.y),
            round3(i_total.z_axis.z),
        ],
        parts: part_entries.into_iter().map(|(p, _)| p).collect(),
        solver: "rust_wasm".into(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn box_mesh(lx: f32, ly: f32, lz: f32, offset: [f32; 3]) -> (Vec<[f32; 3]>, Vec<[u32; 3]>) {
        let hx = lx * 0.5;
        let hy = ly * 0.5;
        let hz = lz * 0.5;
        let [ox, oy, oz] = offset;
        let v = vec![
            [ox - hx, oy - hy, oz - hz],
            [ox + hx, oy - hy, oz - hz],
            [ox + hx, oy + hy, oz - hz],
            [ox - hx, oy + hy, oz - hz],
            [ox - hx, oy - hy, oz + hz],
            [ox + hx, oy - hy, oz + hz],
            [ox + hx, oy + hy, oz + hz],
            [ox - hx, oy + hy, oz + hz],
        ];
        // Outward-facing CCW triangles
        let idx = vec![
            [0, 3, 2], [0, 2, 1], // -Z
            [4, 5, 6], [4, 6, 7], // +Z
            [0, 1, 5], [0, 5, 4], // -Y
            [2, 3, 7], [2, 7, 6], // +Y
            [0, 4, 7], [0, 7, 3], // -X
            [1, 2, 6], [1, 6, 5], // +X
        ];
        (v, idx)
    }

    #[test]
    fn exact_cube_and_box_mass_centroid_and_inertia_within_1e5() {
        let (v, idx) = box_mesh(0.2, 0.4, 0.6, [0.5, -0.3, 0.25]);
        let rho = 2700.0;
        let props = compute_mesh_mass_properties(&v, &idx, rho, None);
        let expected_vol = 0.2 * 0.4 * 0.6;
        let expected_mass = expected_vol * rho;
        let expected_ixx = expected_mass * (0.4 * 0.4 + 0.6 * 0.6) / 12.0;
        let expected_iyy = expected_mass * (0.2 * 0.2 + 0.6 * 0.6) / 12.0;
        let expected_izz = expected_mass * (0.2 * 0.2 + 0.4 * 0.4) / 12.0;

        assert!((props.volume_m3 - expected_vol).abs() / expected_vol < 1e-5);
        assert!((props.mass_kg - expected_mass).abs() / expected_mass < 1e-5);
        assert!((props.centroid[0] - 0.5).abs() < 1e-5);
        assert!((props.centroid[1] + 0.3).abs() < 1e-5);
        assert!((props.centroid[2] - 0.25).abs() < 1e-5);
        assert!((props.inertia_centroid[0] - expected_ixx).abs() / expected_ixx < 1e-5);
        assert!((props.inertia_centroid[1] - expected_iyy).abs() / expected_iyy < 1e-5);
        assert!((props.inertia_centroid[2] - expected_izz).abs() / expected_izz < 1e-5);
    }

    #[test]
    fn exact_cylinder_mass_and_inertia_within_precision() {
        let segs = 256usize;
        let r = 0.05f64;
        let h = 0.30f64;
        let mut v: Vec<[f32; 3]> = Vec::new();
        let mut idx: Vec<[u32; 3]> = Vec::new();
        // Bottom center 0, Top center 1
        v.push([0.0, (-h * 0.5) as f32, 0.0]);
        v.push([0.0, (h * 0.5) as f32, 0.0]);
        for i in 0..segs {
            let a = (i as f64 / segs as f64) * 2.0 * PI;
            let x = (r * a.cos()) as f32;
            let z = (r * a.sin()) as f32;
            v.push([x, (-h * 0.5) as f32, z]);
            v.push([x, (h * 0.5) as f32, z]);
        }
        for i in 0..segs {
            let j = (i + 1) % segs;
            let b0 = (2 + i * 2) as u32;
            let t0 = (3 + i * 2) as u32;
            let b1 = (2 + j * 2) as u32;
            let t1 = (3 + j * 2) as u32;
            idx.push([0, b0, b1]);
            idx.push([1, t1, t0]);
            idx.push([b0, t0, t1]);
            idx.push([b0, t1, b1]);
        }
        let rho = 7850.0;
        let props = compute_mesh_mass_properties(&v, &idx, rho, None);
        // Polygon approximation of 256-gon cylinder has exact area (segs/2)*r^2*sin(2pi/segs)
        let poly_r2_ratio = (segs as f64 / (2.0 * PI)) * (2.0 * PI / segs as f64).sin();
        let exact_vol = PI * r * r * h * poly_r2_ratio;
        let exact_m = exact_vol * rho;
        let exact_iyy = 0.5 * exact_m * r * r;
        assert!((props.mass_kg - exact_m).abs() / exact_m < 1e-5);
        assert!((props.inertia_centroid[1] - exact_iyy).abs() / exact_iyy < 5e-4);
    }
}
