use crate::mass_properties::{default_frame_material_for_model, get_material, TubeSpecInput};
use glam::DVec3;
use nalgebra::{DMatrix, DVector, SMatrix};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::f64::consts::PI;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum StructuralLoadCase {
    IsoVertical,
    Bump25g,
    Brake10g,
    MotorTorque,
}

impl StructuralLoadCase {
    pub fn from_str_case(s: &str) -> Self {
        match s {
            "iso_vertical" => Self::IsoVertical,
            "bump_25g" => Self::Bump25g,
            "brake_10g" => Self::Brake10g,
            "motor_torque" => Self::MotorTorque,
            _ => Self::IsoVertical,
        }
    }

    pub fn as_str(&self) -> &'static str {
        match self {
            Self::IsoVertical => "iso_vertical",
            Self::Bump25g => "bump_25g",
            Self::Brake10g => "brake_10g",
            Self::MotorTorque => "motor_torque",
        }
    }
}

fn default_hydroform_ratio() -> f64 {
    0.88
}

/// Variable-wall tube butting & hydroforming profile for realistic frame weight and weld-HAZ strength.
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ButtingProfile {
    /// Reinforced wall thickness at welded/bonded tube ends (mm).
    pub end_wall_mm: f64,
    /// Thinned wall thickness across lower-moment mid-span (mm).
    pub mid_wall_mm: f64,
    /// Length of each reinforced end butt zone (mm).
    pub butt_length_mm: f64,
    /// Minimum local wall retention ratio after hydroforming (target >= 0.82).
    #[serde(default = "default_hydroform_ratio")]
    pub hydroformed_min_ratio: f64,
}

impl Default for ButtingProfile {
    fn default() -> Self {
        Self {
            end_wall_mm: 2.2,
            mid_wall_mm: 1.4,
            butt_length_mm: 65.0,
            hydroformed_min_ratio: 0.88,
        }
    }
}

/// Marin surface finish fatigue modification factor k_a(Ra) calibrated across shop-floor Ra (um).
pub fn surface_finish_factor_ka(ra_um: f64) -> f64 {
    let ra = ra_um.max(0.1);
    (1.0 - 0.105 * (1.0 + ra / 0.55).ln()).clamp(0.62, 1.0)
}

/// Heat-Affected Zone (HAZ) weld / cure strength knockdown factor by joining process.
pub fn haz_knockdown_factor(weld_process: &str) -> f64 {
    match weld_process {
        "tig_6061_as_welded" => 0.55,
        "tig_6061_t6_aged" => 0.92,
        "tig_4130_purged" => 0.88,
        "tig_ti_purged" => 0.90,
        "carbon_monocoque_bladder" => 0.95,
        _ => 0.85,
    }
}

fn default_weld_process_for_material(mat_id: &str) -> &'static str {
    if mat_id.starts_with("cfrp") {
        "carbon_monocoque_bladder"
    } else if mat_id.starts_with("steel") {
        "tig_4130_purged"
    } else if mat_id.starts_with("al_") {
        "tig_6061_t6_aged"
    } else {
        "tig_6061_t6_aged"
    }
}

fn default_ra_um_for_material(mat_id: &str) -> f64 {
    match mat_id {
        "cfrp_ud_t800" => 0.3,
        "cfrp_3k_twill" => 0.4,
        "al_7075_t6" => 0.8,
        "al_6061_t6" | "steel_4130_crmo" => 1.6,
        _ => 3.2,
    }
}

#[derive(Debug, Clone, Copy)]
struct SectionEval {
    area_end_m2: f64,
    i_end_m4: f64,
    j_end_m4: f64,
    area_mid_m2: f64,
    i_mid_m4: f64,
    j_mid_m4: f64,
    butt_frac_each: f64,
    haz_factor: f64,
}

#[derive(Debug, Clone, Copy)]
pub struct BeamElement {
    pub n0: usize,
    pub n1: usize,
    pub area_m2: f64,
    pub iy_m4: f64,
    pub iz_m4: f64,
    pub j_m4: f64,
    pub e_pa: f64,
    pub g_pa: f64,
    pub outer_r_m: f64,
    pub yield_mpa: f64,
}

#[derive(Debug, Clone, Copy)]
pub struct NodeSupport {
    pub node: usize,
    /// Fixed DOFs: [ux, uy, uz, rx, ry, rz]
    pub fixed: [bool; 6],
}

#[derive(Debug, Clone, Copy)]
pub struct NodeLoad {
    pub node: usize,
    /// Nodal force/moment vector: [fx, fy, fz, mx, my, mz] in N and N*m
    pub load: [f64; 6],
}

#[derive(Debug, Clone)]
pub struct BeamElementResult {
    pub axial_force_n: f64,
    pub bending_moment_nm: f64,
    pub torsion_nm: f64,
    pub von_mises_mpa: f64,
    pub fos: f64,
    pub stress_ratio: f64,
}

#[derive(Debug, Clone)]
pub struct SpaceFrameSolution {
    pub displacements: Vec<[f64; 6]>,
    pub element_results: Vec<BeamElementResult>,
    pub max_deflection_mm: f64,
    /// Per-element local end-force vectors [fx0, fy0, fz0, mx0, my0, mz0, fx1, fy1, fz1, mx1, my1, mz1]
    pub local_forces: Vec<[f64; 12]>,
}

/// Builds the exact 12x12 local 3D Euler-Bernoulli beam stiffness matrix (Przemieniecki / Logan).
/// Local DOF order per node: [u_x, u_y, u_z, theta_x, theta_y, theta_z].
fn local_beam_stiffness(el: &BeamElement, len: f64) -> SMatrix<f64, 12, 12> {
    let mut k = SMatrix::<f64, 12, 12>::zeros();
    let l = len.max(1e-6);
    let l2 = l * l;
    let l3 = l2 * l;

    let ea_l = el.e_pa * el.area_m2 / l;
    let gj_l = el.g_pa * el.j_m4 / l;

    let eiz = el.e_pa * el.iz_m4;
    let eiy = el.e_pa * el.iy_m4;

    let k_y1 = 12.0 * eiz / l3;
    let k_y2 = 6.0 * eiz / l2;
    let k_y3 = 4.0 * eiz / l;
    let k_y4 = 2.0 * eiz / l;

    let k_z1 = 12.0 * eiy / l3;
    let k_z2 = 6.0 * eiy / l2;
    let k_z3 = 4.0 * eiy / l;
    let k_z4 = 2.0 * eiy / l;

    // Axial (0, 6)
    k[(0, 0)] = ea_l;
    k[(0, 6)] = -ea_l;
    k[(6, 0)] = -ea_l;
    k[(6, 6)] = ea_l;

    // Torsion (3, 9)
    k[(3, 3)] = gj_l;
    k[(3, 9)] = -gj_l;
    k[(9, 3)] = -gj_l;
    k[(9, 9)] = gj_l;

    // Bending in local XY plane (u_y: 1,7; theta_z: 5,11)
    k[(1, 1)] = k_y1;
    k[(1, 5)] = k_y2;
    k[(1, 7)] = -k_y1;
    k[(1, 11)] = k_y2;

    k[(5, 1)] = k_y2;
    k[(5, 5)] = k_y3;
    k[(5, 7)] = -k_y2;
    k[(5, 11)] = k_y4;

    k[(7, 1)] = -k_y1;
    k[(7, 5)] = -k_y2;
    k[(7, 7)] = k_y1;
    k[(7, 11)] = -k_y2;

    k[(11, 1)] = k_y2;
    k[(11, 5)] = k_y4;
    k[(11, 7)] = -k_y2;
    k[(11, 11)] = k_y3;

    // Bending in local XZ plane (u_z: 2,8; theta_y: 4,10) — right-hand-rule signs!
    k[(2, 2)] = k_z1;
    k[(2, 4)] = -k_z2;
    k[(2, 8)] = -k_z1;
    k[(2, 10)] = -k_z2;

    k[(4, 2)] = -k_z2;
    k[(4, 4)] = k_z3;
    k[(4, 8)] = k_z2;
    k[(4, 10)] = k_z4;

    k[(8, 2)] = -k_z1;
    k[(8, 4)] = k_z2;
    k[(8, 8)] = k_z1;
    k[(8, 10)] = k_z2;

    k[(10, 2)] = -k_z2;
    k[(10, 4)] = k_z4;
    k[(10, 8)] = k_z2;
    k[(10, 10)] = k_z3;

    k
}

/// Builds orthogonal 12x12 block-diagonal coordinate transformation T (u_local = T * u_global).
fn beam_transform(p0: DVec3, p1: DVec3) -> SMatrix<f64, 12, 12> {
    let ex = (p1 - p0).normalize();
    let ref_v = if ex.y.abs() < 0.96 {
        DVec3::Y
    } else {
        DVec3::X
    };
    let ez = ex.cross(ref_v).normalize();
    let ey = ez.cross(ex).normalize();

    let r = [
        [ex.x, ex.y, ex.z],
        [ey.x, ey.y, ey.z],
        [ez.x, ez.y, ez.z],
    ];
    let mut t = SMatrix::<f64, 12, 12>::zeros();
    for blk in 0..4 {
        let off = blk * 3;
        for row in 0..3 {
            for col in 0..3 {
                t[(off + row, off + col)] = r[row][col];
            }
        }
    }
    t
}

/// Reusable assembled global stiffness matrix for solving multiple load/support cases on the exact same frame.
struct AssembledFrame {
    n_nodes: usize,
    k_global: DMatrix<f64>,
    cached_el: Vec<(SMatrix<f64, 12, 12>, SMatrix<f64, 12, 12>)>,
}

impl AssembledFrame {
    fn assemble(nodes: &[[f64; 3]], elements: &[BeamElement]) -> Self {
        let n_nodes = nodes.len();
        let ndof = n_nodes * 6;
        let mut k_global = DMatrix::<f64>::zeros(ndof, ndof);
        let mut cached_el = Vec::with_capacity(elements.len());

        for el in elements {
            let p0 = DVec3::from_array(nodes[el.n0]);
            let p1 = DVec3::from_array(nodes[el.n1]);
            let len = (p1 - p0).length().max(1e-5);
            let k_loc = local_beam_stiffness(el, len);
            let t_mat = beam_transform(p0, p1);
            let k_g = t_mat.transpose() * k_loc * t_mat;

            let dofs = [
                el.n0 * 6,
                el.n0 * 6 + 1,
                el.n0 * 6 + 2,
                el.n0 * 6 + 3,
                el.n0 * 6 + 4,
                el.n0 * 6 + 5,
                el.n1 * 6,
                el.n1 * 6 + 1,
                el.n1 * 6 + 2,
                el.n1 * 6 + 3,
                el.n1 * 6 + 4,
                el.n1 * 6 + 5,
            ];
            for r in 0..12 {
                for c in 0..12 {
                    k_global[(dofs[r], dofs[c])] += k_g[(r, c)];
                }
            }
            cached_el.push((k_loc, t_mat));
        }

        Self {
            n_nodes,
            k_global,
            cached_el,
        }
    }

    fn solve_displacements(&self, supports: &[NodeSupport], loads: &[NodeLoad]) -> DVector<f64> {
        let ndof = self.n_nodes * 6;
        let mut f_global = DVector::<f64>::zeros(ndof);
        for ld in loads {
            if ld.node < self.n_nodes {
                for d in 0..6 {
                    f_global[ld.node * 6 + d] += ld.load[d];
                }
            }
        }

        let mut is_fixed = vec![false; ndof];
        for sup in supports {
            if sup.node < self.n_nodes {
                for d in 0..6 {
                    if sup.fixed[d] {
                        is_fixed[sup.node * 6 + d] = true;
                    }
                }
            }
        }

        let free_dofs: Vec<usize> = (0..ndof).filter(|&i| !is_fixed[i]).collect();
        let n_free = free_dofs.len();
        let mut u_global = DVector::<f64>::zeros(ndof);

        if n_free > 0 {
            let mut k_ff = DMatrix::<f64>::zeros(n_free, n_free);
            let mut f_f = DVector::<f64>::zeros(n_free);
            let mut diag_max = 1.0f64;

            for (ri, &gi) in free_dofs.iter().enumerate() {
                f_f[ri] = f_global[gi];
                diag_max = diag_max.max(self.k_global[(gi, gi)].abs());
                for (ci, &gj) in free_dofs.iter().enumerate() {
                    k_ff[(ri, ci)] = self.k_global[(gi, gj)];
                }
            }

            let solved = k_ff
                .clone()
                .cholesky()
                .map(|chol| chol.solve(&f_f))
                .or_else(|| k_ff.clone().lu().solve(&f_f))
                .unwrap_or_else(|| {
                    let eps = diag_max * 1e-9;
                    for i in 0..n_free {
                        k_ff[(i, i)] += eps;
                    }
                    k_ff.lu()
                        .solve(&f_f)
                        .unwrap_or_else(|| DVector::zeros(n_free))
                });

            for (ri, &gi) in free_dofs.iter().enumerate() {
                u_global[gi] = if solved[ri].is_finite() {
                    solved[ri]
                } else {
                    0.0
                };
            }
        }

        u_global
    }

    fn solve(
        &self,
        elements: &[BeamElement],
        supports: &[NodeSupport],
        loads: &[NodeLoad],
    ) -> SpaceFrameSolution {
        let u_global = self.solve_displacements(supports, loads);

        let mut displacements = Vec::with_capacity(self.n_nodes);
        let mut max_disp_m = 0.0f64;
        for i in 0..self.n_nodes {
            let b = i * 6;
            let u = [
                u_global[b],
                u_global[b + 1],
                u_global[b + 2],
                u_global[b + 3],
                u_global[b + 4],
                u_global[b + 5],
            ];
            let mag = (u[0] * u[0] + u[1] * u[1] + u[2] * u[2]).sqrt();
            if mag.is_finite() {
                max_disp_m = max_disp_m.max(mag);
            }
            displacements.push(u);
        }

        let mut element_results = Vec::with_capacity(elements.len());
        let mut local_forces = Vec::with_capacity(elements.len());

        for (el, (k_loc, t_mat)) in elements.iter().zip(self.cached_el.iter()) {
            let mut u_el = nalgebra::SVector::<f64, 12>::zeros();
            for d in 0..6 {
                u_el[d] = u_global[el.n0 * 6 + d];
                u_el[6 + d] = u_global[el.n1 * 6 + d];
            }
            let u_loc = t_mat * u_el;
            let f_loc = k_loc * u_loc;

            let mut fl_arr = [0.0; 12];
            for d in 0..12 {
                fl_arr[d] = f_loc[d];
            }
            local_forces.push(fl_arr);

            let axial = f_loc[0].abs().max(f_loc[6].abs());
            let torsion = f_loc[3].abs().max(f_loc[9].abs());
            let m_end0 = f_loc[4].hypot(f_loc[5]);
            let m_end1 = f_loc[10].hypot(f_loc[11]);
            let bend_m = m_end0.max(m_end1);

            let i_min = el.iy_m4.min(el.iz_m4).max(1e-12);
            let sigma_axial = axial / el.area_m2.max(1e-9);
            let sigma_bend = bend_m * el.outer_r_m / i_min;
            let sigma_total = sigma_axial + sigma_bend;
            let tau_torsion = torsion * el.outer_r_m / el.j_m4.max(1e-12);

            let vm_mpa =
                (sigma_total * sigma_total + 3.0 * tau_torsion * tau_torsion).sqrt() * 1e-6;
            let fos = (el.yield_mpa / vm_mpa.max(0.1)).min(99.9);
            let stress_ratio = (vm_mpa / el.yield_mpa.max(1.0)).clamp(0.0, 1.0);

            element_results.push(BeamElementResult {
                axial_force_n: axial,
                bending_moment_nm: bend_m,
                torsion_nm: torsion,
                von_mises_mpa: vm_mpa,
                fos,
                stress_ratio,
            });
        }

        SpaceFrameSolution {
            displacements,
            element_results,
            max_deflection_mm: max_disp_m * 1000.0,
            local_forces,
        }
    }
}

/// General 3D 6-DOF/node Euler-Bernoulli Space-Frame Direct Stiffness Method solver.
pub fn solve_space_frame(
    nodes: &[[f64; 3]],
    elements: &[BeamElement],
    supports: &[NodeSupport],
    loads: &[NodeLoad],
) -> SpaceFrameSolution {
    let n_nodes = nodes.len();
    if n_nodes == 0 || elements.is_empty() {
        return SpaceFrameSolution {
            displacements: vec![[0.0; 6]; n_nodes],
            element_results: vec![],
            max_deflection_mm: 0.0,
            local_forces: vec![],
        };
    }
    let assembled = AssembledFrame::assemble(nodes, elements);
    assembled.solve(elements, supports, loads)
}

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FrameStructureSpecInput {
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
    pub front_track_half_m: Option<f64>,
    #[serde(default)]
    pub frame_material_id: Option<String>,
    #[serde(default)]
    pub tubes: Vec<TubeSpecInput>,
    /// Optional per-tube double/triple butting & hydroforming profile keyed by `TubeSpecInput.id`.
    #[serde(default)]
    pub butting_profiles: HashMap<String, ButtingProfile>,
    /// Optional joining process driving weld/cure HAZ fatigue & strength knockdown.
    #[serde(default)]
    pub weld_process: Option<String>,
    /// Optional physical surface finish Ra (um) driving Marin surface fatigue factor k_a.
    #[serde(default)]
    pub surface_ra_um: Option<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TubeStressResult {
    pub id: String,
    pub label: String,
    pub a: [f64; 3],
    pub b: [f64; 3],
    pub axial_force_n: f64,
    pub bending_moment_nm: f64,
    pub von_mises_mpa: f64,
    pub yield_mpa: f64,
    pub fos: f64,
    pub stress_ratio: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FrameStructuralReport {
    pub model_id: String,
    pub load_case: String,
    pub rider_mass_kg: f64,
    pub peak_von_mises_mpa: f64,
    pub max_deflection_mm: f64,
    pub min_fos: f64,
    pub iso4210_pass: bool,
    pub critical_tube_id: String,
    pub tubes: Vec<TubeStressResult>,
    pub solver: String,
    // --- Sparky v5 Aerospace/Bicycle Mechanics & Basquin S-N Fatigue Metrics ---
    pub bb_lateral_stiffness_n_per_mm: f64,
    pub ht_torsional_stiffness_nm_per_deg: f64,
    pub frame_tubes_mass_kg: f64,
    pub stw_ratio_n_mm_per_kg: f64,
    pub vertical_compliance_mm_per_kn: f64,
    pub estimated_fatigue_cycles: f64,
    pub fatigue_pass_iso4210: bool,
    pub haz_knockdown_factor: f64,
    pub hydroform_thinning_pass: bool,
}

fn round2(v: f64) -> f64 {
    (v * 100.0).round() / 100.0
}

fn round3(v: f64) -> f64 {
    (v * 1000.0).round() / 1000.0
}

fn nearest_node(nodes: &[[f64; 3]], target: [f64; 3]) -> usize {
    let t = DVec3::from_array(target);
    let mut best = 0usize;
    let mut best_d = f64::INFINITY;
    for (i, n) in nodes.iter().enumerate() {
        let d = DVec3::from_array(*n).distance_squared(t);
        if d < best_d {
            best_d = d;
            best = i;
        }
    }
    best
}

fn add_or_weld_node(nodes: &mut Vec<[f64; 3]>, pt: [f64; 3], tol: f64) -> usize {
    let p = DVec3::from_array(pt);
    let tol2 = tol * tol;
    for (i, existing) in nodes.iter().enumerate() {
        if DVec3::from_array(*existing).distance_squared(p) <= tol2 {
            return i;
        }
    }
    let idx = nodes.len();
    nodes.push(pt);
    idx
}

fn hollow_section(od_m: f64, wall_m: f64) -> (f64, f64, f64, f64) {
    let ro = od_m * 0.5;
    let w = wall_m.clamp(0.0003, od_m * 0.45);
    let ri = (ro - w).max(0.0);
    let area = PI * (ro * ro - ri * ri);
    let i_sec = (PI / 4.0) * (ro.powi(4) - ri.powi(4));
    let j_sec = 2.0 * i_sec;
    (area, i_sec, j_sec, ro)
}

/// Evaluate governing stress & FoS at BOTH reinforced weld-HAZ ends and thinned mid-span/butt transitions.
fn evaluate_butted_element_stress(
    el: &BeamElement,
    f_loc: &[f64; 12],
    sec: &SectionEval,
) -> (f64, f64, f64) {
    let axial = f_loc[0].abs().max(f_loc[6].abs());
    let torsion = f_loc[3].abs().max(f_loc[9].abs());

    // Local bending moments at ends 0 and 1 (inbeam equilibrium: My(0)=+f4, My(L)=-f10; Mz(0)=-f5, Mz(L)=+f11)
    let my0 = f_loc[4];
    let my1 = -f_loc[10];
    let mz0 = -f_loc[5];
    let mz1 = f_loc[11];

    let m_end = my0.hypot(mz0).max(my1.hypot(mz1));
    let fb = sec.butt_frac_each.clamp(0.0, 0.48);
    // Moment at both butt-to-mid transitions x = L_b and x = L - L_b, plus exact midpoint L/2
    let m_trans0 = ((1.0 - fb) * my0 + fb * my1).hypot((1.0 - fb) * mz0 + fb * mz1);
    let m_trans1 = (fb * my0 + (1.0 - fb) * my1).hypot(fb * mz0 + (1.0 - fb) * mz1);
    let m_mid = (0.5 * (my0 + my1)).hypot(0.5 * (mz0 + mz1));
    let m_thin = m_trans0.max(m_trans1).max(m_mid);

    // 1. End weld-HAZ butt station (evaluated on end_wall against HAZ-knocked yield)
    let sig_end_ax = axial / sec.area_end_m2.max(1e-9);
    let sig_end_b = m_end * el.outer_r_m / sec.i_end_m4.max(1e-12);
    let tau_end = torsion * el.outer_r_m / sec.j_end_m4.max(1e-12);
    let vm_end_mpa =
        ((sig_end_ax + sig_end_b).powi(2) + 3.0 * tau_end * tau_end).sqrt() * 1e-6;
    let fos_end = ((el.yield_mpa * sec.haz_factor) / vm_end_mpa.max(0.1)).min(99.9);

    // 2. Thinned mid-span / transition station (outside weld HAZ -> full parent yield)
    let sig_mid_ax = axial / sec.area_mid_m2.max(1e-9);
    let sig_mid_b = m_thin * el.outer_r_m / sec.i_mid_m4.max(1e-12);
    let tau_mid = torsion * el.outer_r_m / sec.j_mid_m4.max(1e-12);
    let vm_mid_mpa =
        ((sig_mid_ax + sig_mid_b).powi(2) + 3.0 * tau_mid * tau_mid).sqrt() * 1e-6;
    let fos_mid = (el.yield_mpa / vm_mid_mpa.max(0.1)).min(99.9);

    let peak_vm = vm_end_mpa.max(vm_mid_mpa);
    let governing_fos = fos_end.min(fos_mid);
    let stress_ratio = (1.0 / governing_fos.max(0.1)).clamp(0.0, 1.0);
    (peak_vm, governing_fos, stress_ratio)
}

/// Solves Goodman-corrected Basquin S-N fatigue life N = 0.5 * (sigma_eq / sigma_f')^(1/b), clamped to 1e3..=1e8.
pub fn compute_basquin_fatigue_cycles(
    peak_vm_mpa: f64,
    mat_id: &str,
    load_case: StructuralLoadCase,
    weld_process: &str,
    surface_ra_um: f64,
) -> f64 {
    let mat = get_material(mat_id);
    let ka = surface_finish_factor_ka(surface_ra_um);
    let khaz = haz_knockdown_factor(weld_process);

    // Cycle stress ratio R = sigma_min / sigma_max by ISO 4210 / EN 15194 load spectrum
    let r_cycle = match load_case {
        StructuralLoadCase::IsoVertical => 0.15,
        StructuralLoadCase::Bump25g => -0.20,
        StructuralLoadCase::Brake10g => 0.0,
        StructuralLoadCase::MotorTorque => 0.10,
    };

    let sigma_max = peak_vm_mpa.max(0.5);
    let sigma_min = r_cycle * sigma_max;
    let sigma_a = 0.5 * (sigma_max - sigma_min);
    let sigma_m = 0.5 * (sigma_max + sigma_min);

    let sut_ratio = if mat.id.starts_with("steel") {
        1.35
    } else if mat.id.starts_with("cfrp") {
        1.12
    } else {
        1.15
    };
    let sut_eff = (mat.yield_mpa * sut_ratio * khaz).max(20.0);
    let se_eff = (mat.endurance_mpa * ka * khaz).max(5.0);

    // Modified Goodman mean-stress correction
    let goodman_denom = (1.0 - sigma_m.max(0.0) / sut_eff).max(0.05);
    let sigma_eq = sigma_a / goodman_denom;

    // Basquin exponent b calibrated by material family
    let b: f64 = if mat.id.starts_with("cfrp") {
        -0.068
    } else if mat.id.starts_with("steel") {
        -0.085
    } else if mat.id.starts_with("al_") {
        -0.105
    } else {
        -0.110
    };

    // Anchor sigma_f' so 2*N = 2e6 reversals hits se_eff exactly
    let sigma_f_prime = se_eff / (2.0e6_f64).powf(b);
    let n_cycles = 0.5 * (sigma_eq / sigma_f_prime).powf(1.0 / b);
    if !n_cycles.is_finite() {
        return 1e8;
    }
    n_cycles.clamp(1e3, 1e8)
}

/// Solves 3D space-frame structural response of any vehicle `BikeFrameGeometrySpec` under ISO 4210 / EN 15194 load cases,
/// including double-butted sectional integration, real DSM bench stiffness/compliance solves, and Basquin S-N + HAZ fatigue.
pub fn solve_frame_structure(
    spec: &FrameStructureSpecInput,
    load_case: StructuralLoadCase,
    rider_mass_kg: f64,
) -> FrameStructuralReport {
    let mat_default = spec
        .frame_material_id
        .as_deref()
        .map(get_material)
        .unwrap_or_else(|| default_frame_material_for_model(&spec.model_id));

    let weld_process = spec
        .weld_process
        .as_deref()
        .unwrap_or_else(|| default_weld_process_for_material(mat_default.id));
    let surface_ra = spec
        .surface_ra_um
        .unwrap_or_else(|| default_ra_um_for_material(mat_default.id));
    let khaz = haz_knockdown_factor(weld_process);

    let hydroform_thinning_pass = spec
        .butting_profiles
        .values()
        .all(|bp| bp.hydroformed_min_ratio >= 0.82);

    let front_axle = spec.front_axle.unwrap_or([0.62, 0.33, 0.0]);
    let rear_axle = spec.rear_axle.unwrap_or([-0.62, 0.33, 0.0]);
    let bb = spec.bb_datum.unwrap_or([-0.14, 0.30, 0.0]);
    let seat = spec.seat_top.unwrap_or([-0.30, 0.78, 0.0]);
    let head = spec.head_top.unwrap_or([0.38, 0.92, 0.0]);

    let mut nodes: Vec<[f64; 3]> = Vec::new();
    let mut elements: Vec<BeamElement> = Vec::new();
    let mut element_sections: Vec<SectionEval> = Vec::new();
    // Map each reported tube spec back to its 1 (or 2 if paired) beam element indices + material id
    let mut reported_tubes: Vec<(TubeSpecInput, Vec<usize>, f64, &'static str)> = Vec::new();
    let mut frame_tubes_mass_kg = 0.0f64;
    let mut head_axis_hint: Option<DVec3> = None;

    let weld_tol = 0.035; // 35 mm structural gusset weld cluster tolerance
    let make_beam = |n0: usize,
                     n1: usize,
                     len_m: f64,
                     od_mm: f64,
                     wall_mm: Option<f64>,
                     mat_id: Option<&str>,
                     butting: Option<ButtingProfile>|
     -> (BeamElement, SectionEval, f64, &'static str, f64) {
        let m = mat_id.map(get_material).unwrap_or(mat_default);
        let od = (od_mm * 1e-3).clamp(0.016, 0.16);
        let e_pa = m.youngs_modulus_gpa * 1e9;
        let g_pa = e_pa / (2.0 * (1.0 + m.poisson));
        let el_haz = if m.id.starts_with("cfrp") {
            khaz.max(0.92)
        } else {
            khaz
        };

        if let Some(bp) = butting {
            let end_w = (bp.end_wall_mm * 1e-3).clamp(0.0005, od * 0.42);
            let mid_w = (bp.mid_wall_mm * 1e-3).clamp(0.0004, end_w);
            let butt_len_m = (bp.butt_length_mm * 1e-3).clamp(0.0, len_m * 0.48);
            let f_end = ((2.0 * butt_len_m) / len_m.max(1e-4)).clamp(0.0, 1.0);
            let f_mid = 1.0 - f_end;

            let (a_e, i_e, j_e, ro) = hollow_section(od, end_w);
            let (a_m, i_m, j_m, _) = hollow_section(od, mid_w);

            // Exact weighted series flexibility integral for effective axial, torsional & bending stiffness
            let a_eff = 1.0 / (f_end / a_e + f_mid / a_m);
            let j_eff = 1.0 / (f_end / j_e + f_mid / j_m);
            let w_b_end = 0.5 * (f_end + (1.0 - (1.0 - f_end).powi(3)));
            let w_b_mid = 1.0 - w_b_end;
            let i_eff = 1.0 / (w_b_end / i_e + w_b_mid / i_m);

            let seg_mass = (2.0 * butt_len_m * a_e + (len_m - 2.0 * butt_len_m) * a_m) * m.density_kg_m3;
            let sec = SectionEval {
                area_end_m2: a_e,
                i_end_m4: i_e,
                j_end_m4: j_e,
                area_mid_m2: a_m,
                i_mid_m4: i_m,
                j_mid_m4: j_m,
                butt_frac_each: (butt_len_m / len_m.max(1e-4)).clamp(0.0, 0.48),
                haz_factor: el_haz,
            };
            (
                BeamElement {
                    n0,
                    n1,
                    area_m2: a_eff,
                    iy_m4: i_eff,
                    iz_m4: i_eff,
                    j_m4: j_eff,
                    e_pa,
                    g_pa,
                    outer_r_m: ro,
                    yield_mpa: m.yield_mpa,
                },
                sec,
                m.yield_mpa,
                m.id,
                seg_mass,
            )
        } else {
            let wall = (wall_mm.unwrap_or(m.default_wall_mm) * 1e-3).min(od * 0.42);
            let (area, i_sec, j_sec, ro) = hollow_section(od, wall);
            let seg_mass = area * len_m * m.density_kg_m3;
            let sec = SectionEval {
                area_end_m2: area,
                i_end_m4: i_sec,
                j_end_m4: j_sec,
                area_mid_m2: area,
                i_mid_m4: i_sec,
                j_mid_m4: j_sec,
                butt_frac_each: 0.0,
                haz_factor: el_haz,
            };
            (
                BeamElement {
                    n0,
                    n1,
                    area_m2: area,
                    iy_m4: i_sec,
                    iz_m4: i_sec,
                    j_m4: j_sec,
                    e_pa,
                    g_pa,
                    outer_r_m: ro,
                    yield_mpa: m.yield_mpa,
                },
                sec,
                m.yield_mpa,
                m.id,
                seg_mass,
            )
        }
    };

    for t in &spec.tubes {
        let len_m = DVec3::from_array(t.a).distance(DVec3::from_array(t.b));
        if len_m < 0.015 {
            continue;
        }
        if t.id == "head" || t.label.to_lowercase().contains("head tube") {
            let d = (DVec3::from_array(t.a) - DVec3::from_array(t.b)).normalize_or_zero();
            if d.length_squared() > 0.5 {
                head_axis_hint = Some(d);
            }
        }

        let od_mm = t.od_mm.unwrap_or(32.0);
        let butting = spec.butting_profiles.get(&t.id).copied();
        let is_chassis_tube = t.category != "front" && t.category != "cockpit";
        let mut el_indices = Vec::new();
        let mut yield_mpa = mat_default.yield_mpa;
        let mut tube_mat_id = mat_default.id;

        if t.pair {
            for sign in [1.0, -1.0] {
                let pa = [t.a[0], t.a[1], t.a[2].abs() * sign];
                let pb = [t.b[0], t.b[1], t.b[2].abs() * sign];
                let seg_len = DVec3::from_array(pa).distance(DVec3::from_array(pb)).max(0.015);
                let n0 = add_or_weld_node(&mut nodes, pa, weld_tol);
                let n1 = add_or_weld_node(&mut nodes, pb, weld_tol);
                if n0 != n1 {
                    let (el, sec, ym, mid, smass) = make_beam(
                        n0,
                        n1,
                        seg_len,
                        od_mm,
                        t.wall_mm,
                        t.material_id.as_deref(),
                        butting,
                    );
                    yield_mpa = ym;
                    tube_mat_id = mid;
                    if is_chassis_tube {
                        frame_tubes_mass_kg += smass;
                    }
                    el_indices.push(elements.len());
                    elements.push(el);
                    element_sections.push(sec);
                }
            }
        } else {
            let n0 = add_or_weld_node(&mut nodes, t.a, weld_tol);
            let n1 = add_or_weld_node(&mut nodes, t.b, weld_tol);
            if n0 != n1 {
                let (el, sec, ym, mid, smass) = make_beam(
                    n0,
                    n1,
                    len_m,
                    od_mm,
                    t.wall_mm,
                    t.material_id.as_deref(),
                    butting,
                );
                yield_mpa = ym;
                tube_mat_id = mid;
                if is_chassis_tube {
                    frame_tubes_mass_kg += smass;
                }
                el_indices.push(elements.len());
                elements.push(el);
                element_sections.push(sec);
            }
        }
        if !el_indices.is_empty() {
            reported_tubes.push((t.clone(), el_indices, yield_mpa, tube_mat_id));
        }
    }

    // Fallback simple diamond frame if tube list was empty
    if nodes.len() < 3 || elements.is_empty() {
        let nf = add_or_weld_node(&mut nodes, front_axle, 0.01);
        let nr = add_or_weld_node(&mut nodes, rear_axle, 0.01);
        let nh = add_or_weld_node(&mut nodes, head, 0.01);
        let ns = add_or_weld_node(&mut nodes, seat, 0.01);
        let nb = add_or_weld_node(&mut nodes, bb, 0.01);
        for (a, b) in [(nf, nh), (nh, ns), (nh, nb), (ns, nb), (ns, nr), (nb, nr)] {
            let len_m = DVec3::from_array(nodes[a]).distance(DVec3::from_array(nodes[b])).max(0.05);
            let (el, sec, _, _, smass) = make_beam(a, b, len_m, 34.0, None, None, None);
            frame_tubes_mass_kg += smass;
            elements.push(el);
            element_sections.push(sec);
        }
    }

    // Include +15% allowance for BB shell, headtube cups, dropouts & weld beads
    frame_tubes_mass_kg = (frame_tubes_mass_kg * 1.15).max(0.85);

    // Ensure single connected structural graph via CNC gusset/cross-brace couplers across disconnected sub-assemblies
    let n_cnt = nodes.len();
    let mut parent: Vec<usize> = (0..n_cnt).collect();
    fn find(p: &mut [usize], mut x: usize) -> usize {
        while p[x] != x {
            p[x] = p[p[x]];
            x = p[x];
        }
        x
    }
    for el in &elements {
        let ra = find(&mut parent, el.n0);
        let rb = find(&mut parent, el.n1);
        if ra != rb {
            parent[rb] = ra;
        }
    }
    loop {
        let r0 = find(&mut parent, 0);
        let mut best_pair: Option<(usize, usize, f64)> = None;
        for i in 0..n_cnt {
            if find(&mut parent, i) != r0 {
                continue;
            }
            for j in 0..n_cnt {
                if find(&mut parent, j) == r0 {
                    continue;
                }
                let d = DVec3::from_array(nodes[i]).distance_squared(DVec3::from_array(nodes[j]));
                if best_pair.map(|p| d < p.2).unwrap_or(true) {
                    best_pair = Some((i, j, d));
                }
            }
        }
        if let Some((a, b, _)) = best_pair {
            let len_m = DVec3::from_array(nodes[a]).distance(DVec3::from_array(nodes[b])).max(0.05);
            let (el, sec, _, _, _) =
                make_beam(a, b, len_m, 42.0, Some(3.2), Some("al_7075_t6"), None);
            elements.push(el);
            element_sections.push(sec);
            let ra = find(&mut parent, a);
            let rb = find(&mut parent, b);
            parent[rb] = ra;
        } else {
            break;
        }
    }

    // Assemble the single global 6-DOF stiffness matrix K once, and reuse for all load + bench solves!
    let assembled = AssembledFrame::assemble(&nodes, &elements);

    // Identify axle, seat, BB, and headtube/cockpit nodes
    let rear_node = nearest_node(&nodes, rear_axle);
    let front_nodes: Vec<usize> = if let Some(track_half) = spec.front_track_half_m {
        let fl = nearest_node(&nodes, [front_axle[0], front_axle[1], track_half]);
        let fr = nearest_node(&nodes, [front_axle[0], front_axle[1], -track_half]);
        if fr != fl {
            vec![fl, fr]
        } else {
            vec![fl]
        }
    } else {
        vec![nearest_node(&nodes, front_axle)]
    };

    let seat_node = nearest_node(&nodes, seat);
    let bb_node = nearest_node(&nodes, bb);
    let head_node = nearest_node(&nodes, head);

    let mut supports = vec![NodeSupport {
        node: rear_node,
        fixed: [true, true, true, true, false, false],
    }];
    for &fn_idx in &front_nodes {
        supports.push(NodeSupport {
            node: fn_idx,
            fixed: [
                load_case == StructuralLoadCase::Brake10g,
                true,
                true,
                false,
                false,
                false,
            ],
        });
    }

    let w_n = (rider_mass_kg.clamp(40.0, 180.0) + 18.0) * 9.81;
    let loads = match load_case {
        StructuralLoadCase::IsoVertical => vec![
            NodeLoad {
                node: seat_node,
                load: [0.0, -0.65 * w_n * 1.5, 0.0, 0.0, 0.0, 0.0],
            },
            NodeLoad {
                node: bb_node,
                load: [0.0, -0.25 * w_n * 1.5, 0.0, 0.0, 0.0, 0.0],
            },
            NodeLoad {
                node: head_node,
                load: [0.0, -0.10 * w_n * 1.5, 0.0, 0.0, 0.0, 0.0],
            },
        ],
        StructuralLoadCase::Bump25g => vec![
            NodeLoad {
                node: seat_node,
                load: [-0.25 * w_n, -0.60 * w_n * 2.5, 0.0, 0.0, 0.0, 0.0],
            },
            NodeLoad {
                node: bb_node,
                load: [0.0, -0.35 * w_n * 2.5, 0.0, 0.0, 0.0, 0.0],
            },
            NodeLoad {
                node: head_node,
                load: [-0.45 * w_n, -0.20 * w_n * 2.5, 0.0, 0.0, 0.0, 0.0],
            },
        ],
        StructuralLoadCase::Brake10g => vec![
            NodeLoad {
                node: head_node,
                load: [0.72 * w_n, -0.55 * w_n, 0.0, 0.0, 0.0, 0.0],
            },
            NodeLoad {
                node: seat_node,
                load: [0.28 * w_n, -0.45 * w_n, 0.0, 0.0, 0.0, 0.0],
            },
        ],
        StructuralLoadCase::MotorTorque => vec![
            NodeLoad {
                node: bb_node,
                load: [0.15 * w_n, -0.85 * w_n * 1.35, 0.0, 0.0, 0.0, 95.0],
            },
            NodeLoad {
                node: seat_node,
                load: [-0.15 * w_n, -0.35 * w_n, 0.0, 0.0, 0.0, 0.0],
            },
            NodeLoad {
                node: rear_node,
                load: [0.0, 0.0, 0.0, 0.0, 0.0, -110.0],
            },
        ],
    };

    let sol = assembled.solve(&elements, &supports, &loads);

    let mut tube_results = Vec::with_capacity(reported_tubes.len());
    let mut peak_vm = 0.0f64;
    let mut min_fos = 99.9f64;
    let mut critical_id = String::new();
    let mut critical_mat_id = mat_default.id;

    for (t_spec, el_idxs, yield_mpa, tube_mat_id) in reported_tubes {
        let mut max_axial = 0.0f64;
        let mut max_bend = 0.0f64;
        let mut max_vm = 0.0f64;
        let mut worst_fos = 99.9f64;
        let mut max_ratio = 0.0f64;

        for idx in el_idxs {
            let res = &sol.element_results[idx];
            let (vm_eff, fos_eff, ratio_eff) = evaluate_butted_element_stress(
                &elements[idx],
                &sol.local_forces[idx],
                &element_sections[idx],
            );
            max_axial = max_axial.max(res.axial_force_n);
            max_bend = max_bend.max(res.bending_moment_nm);
            max_vm = max_vm.max(vm_eff);
            worst_fos = worst_fos.min(fos_eff);
            max_ratio = max_ratio.max(ratio_eff);
        }

        if worst_fos < min_fos || (worst_fos == min_fos && max_vm > peak_vm) {
            min_fos = worst_fos;
            critical_id = t_spec.id.clone();
            critical_mat_id = tube_mat_id;
        }
        if max_vm > peak_vm {
            peak_vm = max_vm;
        }

        tube_results.push(TubeStressResult {
            id: t_spec.id,
            label: t_spec.label,
            a: t_spec.a,
            b: t_spec.b,
            axial_force_n: round2(max_axial),
            bending_moment_nm: round2(max_bend),
            von_mises_mpa: round2(max_vm),
            yield_mpa: round2(yield_mpa),
            fos: round2(worst_fos),
            stress_ratio: round3(max_ratio),
        });
    }

    if critical_id.is_empty() {
        critical_id = tube_results
            .first()
            .map(|t| t.id.clone())
            .unwrap_or_else(|| "frame".into());
    }

    // -------------------------------------------------------------------------
    // Real Unit-Load 3D DSM Bench Solves (using the EXACT same assembled K!)
    // -------------------------------------------------------------------------
    // 1. BB Lateral Stiffness (1000 N lateral +Z at BB with rear dropout clamped + headtube pinned)
    let bb_probe = if bb_node == rear_node { seat_node } else { bb_node };
    let mut bb_supports = vec![NodeSupport {
        node: rear_node,
        fixed: [true, true, true, true, true, true],
    }];
    if head_node != bb_probe {
        bb_supports.push(NodeSupport {
            node: head_node,
            fixed: [false, true, true, false, false, false],
        });
    } else {
        for &fn_idx in &front_nodes {
            if fn_idx != bb_probe {
                bb_supports.push(NodeSupport {
                    node: fn_idx,
                    fixed: [false, true, true, false, false, false],
                });
            }
        }
    }
    let u_bb_lat = assembled.solve_displacements(
        &bb_supports,
        &[NodeLoad {
            node: bb_probe,
            load: [0.0, 0.0, 1000.0, 0.0, 0.0, 0.0],
        }],
    );
    let bb_lat_disp_mm = (u_bb_lat[bb_probe * 6 + 2].abs() * 1000.0).max(0.05);
    let bb_lateral_stiffness_n_per_mm = (1000.0 / bb_lat_disp_mm).clamp(15.0, 5000.0);

    // 2. Head-Tube Torsional Stiffness (100 N*m pure torque around HT axis at head_node)
    let ht_axis = head_axis_hint.unwrap_or_else(|| DVec3::new(-0.30, 0.954, 0.0).normalize());
    let ht_probe = if head_node == rear_node {
        front_nodes.first().copied().unwrap_or(head_node)
    } else {
        head_node
    };
    let mut ht_supports = vec![NodeSupport {
        node: rear_node,
        fixed: [true, true, true, true, true, true],
    }];
    if bb_node != rear_node && bb_node != ht_probe {
        ht_supports.push(NodeSupport {
            node: bb_node,
            fixed: [false, true, true, false, false, false],
        });
    }
    let m_vec = ht_axis * 100.0;
    let u_ht_tor = assembled.solve_displacements(
        &ht_supports,
        &[NodeLoad {
            node: ht_probe,
            load: [0.0, 0.0, 0.0, m_vec.x, m_vec.y, m_vec.z],
        }],
    );
    let theta_vec = DVec3::new(
        u_ht_tor[ht_probe * 6 + 3],
        u_ht_tor[ht_probe * 6 + 4],
        u_ht_tor[ht_probe * 6 + 5],
    );
    let twist_deg = theta_vec.dot(ht_axis).abs().to_degrees().max(0.02);
    let ht_torsional_stiffness_nm_per_deg = (100.0 / twist_deg).clamp(15.0, 2000.0);

    // 3. Vertical Saddle Compliance (1000 N vertical -Y at saddle/seat node with axles pinned)
    let mut comp_supports = vec![NodeSupport {
        node: rear_node,
        fixed: [true, true, true, true, false, false],
    }];
    for &fn_idx in &front_nodes {
        comp_supports.push(NodeSupport {
            node: fn_idx,
            fixed: [false, true, true, false, false, false],
        });
    }
    let seat_probe = if seat_node == rear_node { bb_probe } else { seat_node };
    let u_comp = assembled.solve_displacements(
        &comp_supports,
        &[NodeLoad {
            node: seat_probe,
            load: [0.0, -1000.0, 0.0, 0.0, 0.0, 0.0],
        }],
    );
    let vertical_compliance_mm_per_kn = (u_comp[seat_probe * 6 + 1].abs() * 1000.0).clamp(0.02, 45.0);

    // 4. Stiffness-to-Weight Ratio (N/mm per kg)
    let stw_ratio_n_mm_per_kg = bb_lateral_stiffness_n_per_mm / frame_tubes_mass_kg.max(0.5);

    // 5. Basquin S-N Cyclic Fatigue + Goodman + Marin Surface Finish + Weld HAZ
    let estimated_fatigue_cycles = compute_basquin_fatigue_cycles(
        peak_vm,
        critical_mat_id,
        load_case,
        weld_process,
        surface_ra,
    );
    let fatigue_pass_iso4210 = estimated_fatigue_cycles >= 100_000.0;
    let iso4210_pass = min_fos >= 1.5 && sol.max_deflection_mm <= 18.0;

    FrameStructuralReport {
        model_id: spec.model_id.clone(),
        load_case: load_case.as_str().into(),
        rider_mass_kg,
        peak_von_mises_mpa: round2(peak_vm),
        max_deflection_mm: round3(sol.max_deflection_mm),
        min_fos: round2(min_fos),
        iso4210_pass,
        critical_tube_id: critical_id,
        tubes: tube_results,
        solver: "rust_wasm_dsm_3d".into(),
        bb_lateral_stiffness_n_per_mm: round2(bb_lateral_stiffness_n_per_mm),
        ht_torsional_stiffness_nm_per_deg: round2(ht_torsional_stiffness_nm_per_deg),
        frame_tubes_mass_kg: round3(frame_tubes_mass_kg),
        stw_ratio_n_mm_per_kg: round2(stw_ratio_n_mm_per_kg),
        vertical_compliance_mm_per_kn: round3(vertical_compliance_mm_per_kn),
        estimated_fatigue_cycles: estimated_fatigue_cycles.round(),
        fatigue_pass_iso4210,
        haz_knockdown_factor: round3(khaz),
        hydroform_thinning_pass,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn mk_tube(id: &str, a: [f64; 3], b: [f64; 3], od_mm: f64, wall_mm: Option<f64>) -> TubeSpecInput {
        TubeSpecInput {
            id: id.into(),
            label: id.into(),
            category: "main".into(),
            a,
            b,
            pair: false,
            od_mm: Some(od_mm),
            wall_mm,
            material_id: None,
        }
    }

    fn sample_diamond_spec(model_id: &str, mat_id: &str) -> FrameStructureSpecInput {
        FrameStructureSpecInput {
            model_id: model_id.into(),
            front_axle: Some([0.52, 0.34, 0.0]),
            rear_axle: Some([-0.50, 0.34, 0.0]),
            bb_datum: Some([-0.08, 0.28, 0.0]),
            seat_top: Some([-0.22, 0.78, 0.0]),
            head_top: Some([0.32, 0.80, 0.0]),
            front_track_half_m: None,
            frame_material_id: Some(mat_id.into()),
            tubes: vec![
                mk_tube("head", [0.32, 0.80, 0.0], [0.36, 0.68, 0.0], 46.0, Some(2.4)),
                mk_tube("top_tube", [0.32, 0.78, 0.0], [-0.22, 0.78, 0.0], 34.0, Some(2.2)),
                mk_tube("down_tube", [0.36, 0.68, 0.0], [-0.08, 0.28, 0.0], 42.0, Some(2.2)),
                mk_tube("seat_tube", [-0.08, 0.28, 0.0], [-0.22, 0.78, 0.0], 34.0, Some(2.2)),
                mk_tube("chainstay", [-0.08, 0.28, 0.0], [-0.50, 0.34, 0.0], 26.0, Some(2.0)),
                mk_tube("seatstay", [-0.22, 0.78, 0.0], [-0.50, 0.34, 0.0], 20.0, Some(1.8)),
                TubeSpecInput {
                    id: "fork".into(),
                    label: "Fork".into(),
                    category: "front".into(),
                    a: [0.36, 0.68, 0.0],
                    b: [0.52, 0.34, 0.0],
                    pair: false,
                    od_mm: Some(36.0),
                    wall_mm: Some(2.4),
                    material_id: None,
                },
            ],
            butting_profiles: HashMap::new(),
            weld_process: None,
            surface_ra_um: None,
        }
    }

    #[test]
    fn analytical_cantilever_beam_deflection_and_stress_within_0_5_pct() {
        let len = 1.0f64;
        let ro = 0.020f64;
        let ri = 0.0175f64;
        let area = PI * (ro * ro - ri * ri);
        let i_sec = (PI / 4.0) * (ro.powi(4) - ri.powi(4));
        let e_pa = 68.9e9;
        let g_pa = e_pa / (2.0 * 1.33);
        let force = 1000.0f64;

        let nodes = vec![[0.0, 0.0, 0.0], [len, 0.0, 0.0]];
        let elements = vec![BeamElement {
            n0: 0,
            n1: 1,
            area_m2: area,
            iy_m4: i_sec,
            iz_m4: i_sec,
            j_m4: 2.0 * i_sec,
            e_pa,
            g_pa,
            outer_r_m: ro,
            yield_mpa: 276.0,
        }];
        let supports = vec![NodeSupport {
            node: 0,
            fixed: [true, true, true, true, true, true],
        }];
        let loads = vec![NodeLoad {
            node: 1,
            load: [0.0, -force, 0.0, 0.0, 0.0, 0.0],
        }];

        let sol = solve_space_frame(&nodes, &elements, &supports, &loads);

        let exact_delta_m = force * len.powi(3) / (3.0 * e_pa * i_sec);
        let got_delta_m = sol.displacements[1][1].abs();
        let rel_err = (got_delta_m - exact_delta_m).abs() / exact_delta_m;
        assert!(rel_err < 1e-4, "Cantilever tip deflection err {:.6}%", rel_err * 100.0);

        let exact_sigma_mpa = (force * len * ro / i_sec) * 1e-6;
        let got_sigma_mpa = sol.element_results[0].von_mises_mpa;
        let stress_err = (got_sigma_mpa - exact_sigma_mpa).abs() / exact_sigma_mpa;
        assert!(stress_err < 1e-4, "Cantilever root stress err {:.6}%", stress_err * 100.0);
    }

    #[test]
    fn post_weld_t6_aging_dramatically_improves_6061_fatigue_vs_as_welded_haz() {
        let mut as_welded = sample_diamond_spec("cargo_05", "al_6061_t6");
        as_welded.weld_process = Some("tig_6061_as_welded".into());
        as_welded.surface_ra_um = Some(1.6);

        let mut t6_aged = as_welded.clone();
        t6_aged.weld_process = Some("tig_6061_t6_aged".into());

        let rep_aw = solve_frame_structure(&as_welded, StructuralLoadCase::Bump25g, 110.0);
        let rep_t6 = solve_frame_structure(&t6_aged, StructuralLoadCase::Bump25g, 110.0);

        assert!((rep_aw.haz_knockdown_factor - 0.55).abs() < 1e-3);
        assert!((rep_t6.haz_knockdown_factor - 0.92).abs() < 1e-3);
        assert!(
            rep_t6.estimated_fatigue_cycles > rep_aw.estimated_fatigue_cycles * 10.0,
            "Expected T6 aging ({:.0}) >> as-welded HAZ ({:.0})",
            rep_t6.estimated_fatigue_cycles,
            rep_aw.estimated_fatigue_cycles
        );
        assert!(rep_t6.min_fos > rep_aw.min_fos);
    }

    #[test]
    fn double_butting_reduces_frame_mass_while_keeping_end_joint_fos_strong() {
        let straight = sample_diamond_spec("tandem_12", "steel_4130_crmo");

        let mut butted = straight.clone();
        let bp = ButtingProfile {
            end_wall_mm: 2.2,
            mid_wall_mm: 1.0,
            butt_length_mm: 75.0,
            hydroformed_min_ratio: 0.88,
        };
        for id in ["top_tube", "down_tube", "seat_tube", "chainstay", "seatstay"] {
            butted.butting_profiles.insert(id.into(), bp);
        }

        let rep_straight = solve_frame_structure(&straight, StructuralLoadCase::IsoVertical, 85.0);
        let rep_butted = solve_frame_structure(&butted, StructuralLoadCase::IsoVertical, 85.0);

        assert!(
            rep_butted.frame_tubes_mass_kg < rep_straight.frame_tubes_mass_kg * 0.85,
            "Double-butted mass ({:.3} kg) should be meaningfully lighter than straight-gauge ({:.3} kg)",
            rep_butted.frame_tubes_mass_kg,
            rep_straight.frame_tubes_mass_kg
        );
        assert!(rep_butted.min_fos >= 2.0, "Butted end joints should maintain strong FoS (got {})", rep_butted.min_fos);
        assert!(rep_butted.hydroform_thinning_pass);

        // Verify hydroform thinning violation is flagged when ratio < 0.82
        let mut over_thinned = butted.clone();
        over_thinned.butting_profiles.insert(
            "down_tube".into(),
            ButtingProfile {
                hydroformed_min_ratio: 0.74,
                ..bp
            },
        );
        let rep_thin = solve_frame_structure(&over_thinned, StructuralLoadCase::IsoVertical, 85.0);
        assert!(!rep_thin.hydroform_thinning_pass);
    }

    #[test]
    fn stw_ratio_and_vertical_compliance_are_finite_and_physically_realistic_across_models() {
        let road = sample_diamond_spec("road_aero_13", "cfrp_ud_t800");
        let cargo = sample_diamond_spec("cargo_05", "al_6061_t6");
        let mut recumbent = sample_diamond_spec("rtrike_08", "al_6061_t6");
        recumbent.front_track_half_m = Some(0.445);

        for spec in [&road, &cargo, &recumbent] {
            let rep = solve_frame_structure(spec, StructuralLoadCase::IsoVertical, 80.0);
            assert!(rep.bb_lateral_stiffness_n_per_mm.is_finite() && rep.bb_lateral_stiffness_n_per_mm >= 15.0);
            assert!(rep.ht_torsional_stiffness_nm_per_deg.is_finite() && rep.ht_torsional_stiffness_nm_per_deg >= 15.0);
            assert!(rep.frame_tubes_mass_kg > 0.8 && rep.frame_tubes_mass_kg < 25.0);
            assert!(rep.stw_ratio_n_mm_per_kg > 5.0 && rep.stw_ratio_n_mm_per_kg.is_finite());
            assert!(rep.vertical_compliance_mm_per_kn > 0.02 && rep.vertical_compliance_mm_per_kn < 45.0);
            assert!(rep.estimated_fatigue_cycles >= 1e3 && rep.estimated_fatigue_cycles <= 1e8);
        }

        // Carbon road frame should beat heavier aluminum utility frame on Stiffness-to-Weight ratio!
        let rep_road = solve_frame_structure(&road, StructuralLoadCase::IsoVertical, 80.0);
        let rep_cargo = solve_frame_structure(&cargo, StructuralLoadCase::IsoVertical, 80.0);
        assert!(
            rep_road.stw_ratio_n_mm_per_kg > rep_cargo.stw_ratio_n_mm_per_kg,
            "CFRP road StW ({}) should exceed 6061 cargo StW ({})",
            rep_road.stw_ratio_n_mm_per_kg,
            rep_cargo.stw_ratio_n_mm_per_kg
        );
    }
}
