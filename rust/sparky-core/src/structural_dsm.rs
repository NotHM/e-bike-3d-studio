use crate::mass_properties::{default_frame_material_for_model, get_material, TubeSpecInput};
use glam::DVec3;
use nalgebra::{DMatrix, DVector, SMatrix};
use serde::{Deserialize, Serialize};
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

/// General 3D 6-DOF/node Euler-Bernoulli Space-Frame Direct Stiffness Method solver.
pub fn solve_space_frame(
    nodes: &[[f64; 3]],
    elements: &[BeamElement],
    supports: &[NodeSupport],
    loads: &[NodeLoad],
) -> SpaceFrameSolution {
    let n_nodes = nodes.len();
    let ndof = n_nodes * 6;
    if ndof == 0 || elements.is_empty() {
        return SpaceFrameSolution {
            displacements: vec![[0.0; 6]; n_nodes],
            element_results: vec![],
            max_deflection_mm: 0.0,
        };
    }

    let mut k_global = DMatrix::<f64>::zeros(ndof, ndof);
    let mut f_global = DVector::<f64>::zeros(ndof);

    let mut cached_el: Vec<(SMatrix<f64, 12, 12>, SMatrix<f64, 12, 12>)> =
        Vec::with_capacity(elements.len());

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

    for ld in loads {
        if ld.node < n_nodes {
            for d in 0..6 {
                f_global[ld.node * 6 + d] += ld.load[d];
            }
        }
    }

    // Track restrained DOFs
    let mut is_fixed = vec![false; ndof];
    for sup in supports {
        if sup.node < n_nodes {
            for d in 0..6 {
                if sup.fixed[d] {
                    is_fixed[sup.node * 6 + d] = true;
                }
            }
        }
    }

    // Partition free DOFs for exact reduced system solve (zero penalty distortion!)
    let free_dofs: Vec<usize> = (0..ndof).filter(|&i| !is_fixed[i]).collect();
    let n_free = free_dofs.len();
    let mut u_global = DVector::<f64>::zeros(ndof);

    if n_free > 0 {
        let mut k_ff = DMatrix::<f64>::zeros(n_free, n_free);
        let mut f_f = DVector::<f64>::zeros(n_free);
        let mut diag_max = 1.0f64;

        for (ri, &gi) in free_dofs.iter().enumerate() {
            f_f[ri] = f_global[gi];
            diag_max = diag_max.max(k_global[(gi, gi)].abs());
            for (ci, &gj) in free_dofs.iter().enumerate() {
                k_ff[(ri, ci)] = k_global[(gi, gj)];
            }
        }

        // First attempt exact Cholesky on SPD K_ff; fall back to LU, and only add tiny Tikhonov if singular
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
            u_global[gi] = if solved[ri].is_finite() { solved[ri] } else { 0.0 };
        }
    }

    let mut displacements = Vec::with_capacity(n_nodes);
    let mut max_disp_m = 0.0f64;
    for i in 0..n_nodes {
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

    // Recover internal element forces & Von Mises stresses
    let mut element_results = Vec::with_capacity(elements.len());
    for (el, (k_loc, t_mat)) in elements.iter().zip(cached_el.iter()) {
        let mut u_el = nalgebra::SVector::<f64, 12>::zeros();
        for d in 0..6 {
            u_el[d] = u_global[el.n0 * 6 + d];
            u_el[6 + d] = u_global[el.n1 * 6 + d];
        }
        let u_loc = t_mat * u_el;
        let f_loc = k_loc * u_loc;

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

        let vm_mpa = (sigma_total * sigma_total + 3.0 * tau_torsion * tau_torsion).sqrt() * 1e-6;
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
    }
}

#[derive(Debug, Clone, Deserialize)]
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

/// Solves 3D space-frame structural response of any vehicle `BikeFrameGeometrySpec` under ISO 4210 / EN 15194 load cases.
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

    let front_axle = spec.front_axle.unwrap_or([0.62, 0.33, 0.0]);
    let rear_axle = spec.rear_axle.unwrap_or([-0.62, 0.33, 0.0]);
    let bb = spec.bb_datum.unwrap_or([-0.14, 0.30, 0.0]);
    let seat = spec.seat_top.unwrap_or([-0.30, 0.78, 0.0]);
    let head = spec.head_top.unwrap_or([0.38, 0.92, 0.0]);

    let mut nodes: Vec<[f64; 3]> = Vec::new();
    let mut elements: Vec<BeamElement> = Vec::new();
    // Map each reported tube spec back to its 1 (or 2 if paired) beam element indices
    let mut reported_tubes: Vec<(TubeSpecInput, Vec<usize>, f64)> = Vec::new();

    let weld_tol = 0.035; // 35 mm structural gusset weld cluster tolerance
    let make_beam = |n0: usize, n1: usize, od_mm: f64, wall_mm: Option<f64>, mat_id: Option<&str>| -> (BeamElement, f64) {
        let m = mat_id.map(get_material).unwrap_or(mat_default);
        let od = (od_mm * 1e-3).clamp(0.016, 0.16);
        let wall = (wall_mm.unwrap_or(m.default_wall_mm) * 1e-3).min(od * 0.42);
        let ro = od * 0.5;
        let ri = (ro - wall).max(0.0);
        let area = PI * (ro * ro - ri * ri);
        let i_sec = (PI / 4.0) * (ro.powi(4) - ri.powi(4));
        let j_sec = 2.0 * i_sec;
        let e_pa = m.youngs_modulus_gpa * 1e9;
        let g_pa = e_pa / (2.0 * (1.0 + m.poisson));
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
            m.yield_mpa,
        )
    };

    for t in &spec.tubes {
        if DVec3::from_array(t.a).distance(DVec3::from_array(t.b)) < 0.015 {
            continue;
        }
        let od_mm = t.od_mm.unwrap_or(32.0);
        let mut el_indices = Vec::new();
        let mut yield_mpa = mat_default.yield_mpa;

        if t.pair {
            for sign in [1.0, -1.0] {
                let pa = [t.a[0], t.a[1], t.a[2].abs() * sign];
                let pb = [t.b[0], t.b[1], t.b[2].abs() * sign];
                let n0 = add_or_weld_node(&mut nodes, pa, weld_tol);
                let n1 = add_or_weld_node(&mut nodes, pb, weld_tol);
                if n0 != n1 {
                    let (el, ym) = make_beam(n0, n1, od_mm, t.wall_mm, t.material_id.as_deref());
                    yield_mpa = ym;
                    el_indices.push(elements.len());
                    elements.push(el);
                }
            }
        } else {
            let n0 = add_or_weld_node(&mut nodes, t.a, weld_tol);
            let n1 = add_or_weld_node(&mut nodes, t.b, weld_tol);
            if n0 != n1 {
                let (el, ym) = make_beam(n0, n1, od_mm, t.wall_mm, t.material_id.as_deref());
                yield_mpa = ym;
                el_indices.push(elements.len());
                elements.push(el);
            }
        }
        if !el_indices.is_empty() {
            reported_tubes.push((t.clone(), el_indices, yield_mpa));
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
            let (el, _) = make_beam(a, b, 34.0, None, None);
            elements.push(el);
        }
    }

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
    // Bridge any disconnected components (e.g. symmetric left/right rails, crown bridge, BB shell, axle spindle)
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
            let (el, _) = make_beam(a, b, 42.0, Some(3.2), Some("al_7075_t6"));
            elements.push(el);
            let ra = find(&mut parent, a);
            let rb = find(&mut parent, b);
            parent[rb] = ra;
        } else {
            break;
        }
    }

    // Identify axle, seat, BB, and headtube/cockpit nodes
    let mut supports = Vec::new();
    let rear_node = nearest_node(&nodes, rear_axle);
    supports.push(NodeSupport {
        node: rear_node,
        fixed: [true, true, true, true, false, false],
    });

    if let Some(track_half) = spec.front_track_half_m {
        let fl = nearest_node(&nodes, [front_axle[0], front_axle[1], track_half]);
        let fr = nearest_node(&nodes, [front_axle[0], front_axle[1], -track_half]);
        supports.push(NodeSupport {
            node: fl,
            fixed: [load_case == StructuralLoadCase::Brake10g, true, true, false, false, false],
        });
        if fr != fl {
            supports.push(NodeSupport {
                node: fr,
                fixed: [load_case == StructuralLoadCase::Brake10g, true, true, false, false, false],
            });
        }
    } else {
        let fn_idx = nearest_node(&nodes, front_axle);
        supports.push(NodeSupport {
            node: fn_idx,
            fixed: [load_case == StructuralLoadCase::Brake10g, true, true, false, false, false],
        });
    }

    let seat_node = nearest_node(&nodes, seat);
    let bb_node = nearest_node(&nodes, bb);
    let head_node = nearest_node(&nodes, head);

    let w_n = (rider_mass_kg.clamp(40.0, 180.0) + 18.0) * 9.81;
    let loads = match load_case {
        StructuralLoadCase::IsoVertical => vec![
            NodeLoad { node: seat_node, load: [0.0, -0.65 * w_n * 1.5, 0.0, 0.0, 0.0, 0.0] },
            NodeLoad { node: bb_node, load: [0.0, -0.25 * w_n * 1.5, 0.0, 0.0, 0.0, 0.0] },
            NodeLoad { node: head_node, load: [0.0, -0.10 * w_n * 1.5, 0.0, 0.0, 0.0, 0.0] },
        ],
        StructuralLoadCase::Bump25g => vec![
            NodeLoad { node: seat_node, load: [-0.25 * w_n, -0.60 * w_n * 2.5, 0.0, 0.0, 0.0, 0.0] },
            NodeLoad { node: bb_node, load: [0.0, -0.35 * w_n * 2.5, 0.0, 0.0, 0.0, 0.0] },
            NodeLoad { node: head_node, load: [-0.45 * w_n, -0.20 * w_n * 2.5, 0.0, 0.0, 0.0, 0.0] },
        ],
        StructuralLoadCase::Brake10g => vec![
            NodeLoad { node: head_node, load: [0.72 * w_n, -0.55 * w_n, 0.0, 0.0, 0.0, 0.0] },
            NodeLoad { node: seat_node, load: [0.28 * w_n, -0.45 * w_n, 0.0, 0.0, 0.0, 0.0] },
        ],
        StructuralLoadCase::MotorTorque => vec![
            NodeLoad { node: bb_node, load: [0.15 * w_n, -0.85 * w_n * 1.35, 0.0, 0.0, 0.0, 95.0] },
            NodeLoad { node: seat_node, load: [-0.15 * w_n, -0.35 * w_n, 0.0, 0.0, 0.0, 0.0] },
            NodeLoad { node: rear_node, load: [0.0, 0.0, 0.0, 0.0, 0.0, -110.0] },
        ],
    };

    let sol = solve_space_frame(&nodes, &elements, &supports, &loads);

    let mut tube_results = Vec::with_capacity(reported_tubes.len());
    let mut peak_vm = 0.0f64;
    let mut min_fos = 99.9f64;
    let mut critical_id = String::new();

    for (t_spec, el_idxs, yield_mpa) in reported_tubes {
        let mut max_axial = 0.0f64;
        let mut max_bend = 0.0f64;
        let mut max_vm = 0.0f64;
        let mut worst_fos = 99.9f64;
        let mut max_ratio = 0.0f64;

        for idx in el_idxs {
            let res = &sol.element_results[idx];
            max_axial = max_axial.max(res.axial_force_n);
            max_bend = max_bend.max(res.bending_moment_nm);
            max_vm = max_vm.max(res.von_mises_mpa);
            worst_fos = worst_fos.min(res.fos);
            max_ratio = max_ratio.max(res.stress_ratio);
        }

        if max_vm > peak_vm {
            peak_vm = max_vm;
            critical_id = t_spec.id.clone();
        }
        if worst_fos < min_fos {
            min_fos = worst_fos;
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
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn analytical_cantilever_beam_deflection_and_stress_within_0_5_pct() {
        // 1.0 m hollow aluminum 6061-T6 cantilever beam along +X with F = -1000 N tip load along Y
        let len = 1.0f64;
        let ro = 0.020f64; // 40 mm OD
        let ri = 0.0175f64; // 2.5 mm wall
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

        // Exact Euler-Bernoulli cantilever tip deflection: delta = F * L^3 / (3 * E * I)
        let exact_delta_m = force * len.powi(3) / (3.0 * e_pa * i_sec);
        let got_delta_m = sol.displacements[1][1].abs();
        let rel_err = (got_delta_m - exact_delta_m).abs() / exact_delta_m;
        assert!(
            rel_err < 1e-4,
            "Cantilever tip deflection error {:.6}% (got {} m, exact {} m)",
            rel_err * 100.0,
            got_delta_m,
            exact_delta_m
        );

        // Exact root bending moment M = F * L, outer fiber stress sigma = M * ro / I
        let exact_sigma_mpa = (force * len * ro / i_sec) * 1e-6;
        let got_sigma_mpa = sol.element_results[0].von_mises_mpa;
        let stress_err = (got_sigma_mpa - exact_sigma_mpa).abs() / exact_sigma_mpa;
        assert!(
            stress_err < 1e-4,
            "Cantilever root stress error {:.6}% (got {} MPa, exact {} MPa)",
            stress_err * 100.0,
            got_sigma_mpa,
            exact_sigma_mpa
        );
    }
}
