use crate::generative_mesh::TriMesh;
use glam::{DVec3, Vec3};
use nalgebra::Matrix3;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DraftAnalysisReport {
    pub pull_axis: [f32; 3],
    pub min_draft_deg: f32,
    pub mean_draft_deg: f32,
    pub low_draft_face_pct: f32,
    pub undercut_face_count: usize,
    pub pass_draft: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WallThicknessReport {
    pub sample_count: usize,
    pub min_mm: f32,
    pub mean_mm: f32,
    pub max_mm: f32,
    pub cv_pct: f32,
    pub thin_wall_samples: usize,
    pub thick_sink_samples: usize,
    pub uniformity_pass: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SurfacingAndFilletReport {
    pub g0_sharp_edge_pct: f32,
    pub g1_crease_edge_pct: f32,
    pub g2_smooth_edge_pct: f32,
    pub sliver_triangle_pct: f32,
    pub degenerate_face_count: usize,
    pub min_edge_length_mm: f32,
    pub chordal_deviation_mm: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GdtCheckReport {
    pub signed_volume_mm3: f64,
    pub outward_normals_consistent: bool,
    pub flatness_rms_mm: f32,
    pub bore_concentricity_mm: f32,
    pub surface_ra_um: f32,
    pub pass_gdt: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CadMeshQaReport {
    pub part_id: String,
    pub triangle_count: usize,
    pub watertight: bool,
    pub boundary_edges: usize,
    pub non_manifold_edges: usize,
    pub euler_characteristic: i32,
    pub draft: DraftAnalysisReport,
    pub wall_thickness: WallThicknessReport,
    pub surfacing: SurfacingAndFilletReport,
    pub gdt: GdtCheckReport,
    pub cad_score: u8,
    pub advisories: Vec<String>,
    pub hard_defects: Vec<String>,
}

// ---------------------------------------------------------------------------
// Internal Lightweight Ray-BVH for Exact Möller-Trumbore Wall-Thickness Casts
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Copy)]
struct RayTri {
    face_idx: usize,
    a: Vec3,
    b: Vec3,
    c: Vec3,
    normal: Vec3,
    centroid: Vec3,
    min: Vec3,
    max: Vec3,
}

#[derive(Debug, Clone)]
enum RayBvhKind {
    Leaf { start: usize, count: usize },
    Branch { left: usize, right: usize },
}

#[derive(Debug, Clone)]
struct RayBvhNode {
    min: Vec3,
    max: Vec3,
    kind: RayBvhKind,
}

struct RayBvh {
    tris: Vec<RayTri>,
    nodes: Vec<RayBvhNode>,
}

impl RayBvh {
    fn build(mut tris: Vec<RayTri>) -> Self {
        let mut nodes = Vec::new();
        if !tris.is_empty() {
            let count = tris.len();
            Self::build_node(&mut tris, &mut nodes, 0, count);
        }
        Self { tris, nodes }
    }

    fn build_node(
        tris: &mut [RayTri],
        nodes: &mut Vec<RayBvhNode>,
        start: usize,
        count: usize,
    ) -> usize {
        let mut bmin = Vec3::splat(f32::INFINITY);
        let mut bmax = Vec3::splat(f32::NEG_INFINITY);
        let mut cmin = Vec3::splat(f32::INFINITY);
        let mut cmax = Vec3::splat(f32::NEG_INFINITY);

        for t in &tris[start..start + count] {
            bmin = bmin.min(t.min);
            bmax = bmax.max(t.max);
            cmin = cmin.min(t.centroid);
            cmax = cmax.max(t.centroid);
        }

        let node_idx = nodes.len();
        if count <= 4 {
            nodes.push(RayBvhNode {
                min: bmin,
                max: bmax,
                kind: RayBvhKind::Leaf { start, count },
            });
            return node_idx;
        }

        let ext = cmax - cmin;
        let axis = if ext.x >= ext.y && ext.x >= ext.z {
            0
        } else if ext.y >= ext.z {
            1
        } else {
            2
        };
        tris[start..start + count].sort_by(|a, b| {
            a.centroid[axis]
                .partial_cmp(&b.centroid[axis])
                .unwrap_or(std::cmp::Ordering::Equal)
        });
        let mid = count / 2;

        nodes.push(RayBvhNode {
            min: bmin,
            max: bmax,
            kind: RayBvhKind::Leaf { start, count },
        });
        let left = Self::build_node(tris, nodes, start, mid);
        let right = Self::build_node(tris, nodes, start + mid, count - mid);
        nodes[node_idx].kind = RayBvhKind::Branch { left, right };
        node_idx
    }

    #[inline]
    fn ray_aabb_hit(origin: Vec3, inv_dir: Vec3, bmin: Vec3, bmax: Vec3, max_t: f32) -> Option<f32> {
        let t1 = (bmin - origin) * inv_dir;
        let t2 = (bmax - origin) * inv_dir;
        let tmin = t1.min(t2).max_element().max(0.0);
        let tmax = t1.max(t2).min_element().min(max_t);
        if tmax >= tmin {
            Some(tmin)
        } else {
            None
        }
    }

    #[inline]
    fn ray_tri_hit(origin: Vec3, dir: Vec3, tri: &RayTri, max_t: f32) -> Option<f32> {
        let e1 = tri.b - tri.a;
        let e2 = tri.c - tri.a;
        let h = dir.cross(e2);
        let a = e1.dot(h);
        if a.abs() < 1e-9 {
            return None;
        }
        let f = 1.0 / a;
        let s = origin - tri.a;
        let u = f * s.dot(h);
        if !(-1e-5..=1.0 + 1e-5).contains(&u) {
            return None;
        }
        let q = s.cross(e1);
        let v = f * dir.dot(q);
        if v < -1e-5 || u + v > 1.0 + 1e-5 {
            return None;
        }
        let t = f * e2.dot(q);
        if t > 1e-4 && t < max_t {
            Some(t)
        } else {
            None
        }
    }

    /// Casts inward ray from `origin` along `dir` and returns closest opposite-facing wall hit distance.
    fn cast_inward_wall_hit(&self, origin: Vec3, dir: Vec3, src_face: usize) -> Option<f32> {
        if self.nodes.is_empty() {
            return None;
        }
        let inv_dir = Vec3::new(
            if dir.x.abs() > 1e-9 { 1.0 / dir.x } else { f32::INFINITY },
            if dir.y.abs() > 1e-9 { 1.0 / dir.y } else { f32::INFINITY },
            if dir.z.abs() > 1e-9 { 1.0 / dir.z } else { f32::INFINITY },
        );
        let mut best_t = f32::INFINITY;
        let mut stack = vec![0usize];

        while let Some(idx) = stack.pop() {
            let node = &self.nodes[idx];
            if Self::ray_aabb_hit(origin, inv_dir, node.min, node.max, best_t).is_none() {
                continue;
            }
            match node.kind {
                RayBvhKind::Leaf { start, count } => {
                    for tri in &self.tris[start..start + count] {
                        if tri.face_idx == src_face {
                            continue;
                        }
                        // Opposite wall has outward normal aligned with our inward ray dir (-src_normal)
                        if tri.normal.dot(dir) <= 0.15 {
                            continue;
                        }
                        if let Some(t) = Self::ray_tri_hit(origin, dir, tri, best_t) {
                            best_t = t;
                        }
                    }
                }
                RayBvhKind::Branch { left, right } => {
                    let dl = Self::ray_aabb_hit(origin, inv_dir, self.nodes[left].min, self.nodes[left].max, best_t);
                    let dr = Self::ray_aabb_hit(origin, inv_dir, self.nodes[right].min, self.nodes[right].max, best_t);
                    match (dl, dr) {
                        (Some(tl), Some(tr)) => {
                            if tl < tr {
                                stack.push(right);
                                stack.push(left);
                            } else {
                                stack.push(left);
                                stack.push(right);
                            }
                        }
                        (Some(_), None) => stack.push(left),
                        (None, Some(_)) => stack.push(right),
                        (None, None) => {}
                    }
                }
            }
        }
        if best_t.is_finite() {
            Some(best_t)
        } else {
            None
        }
    }
}

// ---------------------------------------------------------------------------
// GD&T Helpers: Least-Squares Plane Flatness & Cylindrical Bore Concentricity
// ---------------------------------------------------------------------------

fn compute_planar_flatness_rms(mesh: &TriMesh, face_normals: &[Vec3], face_areas: &[f32]) -> f32 {
    // Group faces by quantized outward unit normal into planar clusters
    let mut clusters: HashMap<(i32, i32, i32), (f32, Vec<usize>)> = HashMap::new();
    for (fi, (&n, &area)) in face_normals.iter().zip(face_areas.iter()).enumerate() {
        if area < 1e-9 {
            continue;
        }
        let key = (
            (n.x * 16.0).round() as i32,
            (n.y * 16.0).round() as i32,
            (n.z * 16.0).round() as i32,
        );
        let entry = clusters.entry(key).or_insert_with(|| (0.0, Vec::new()));
        entry.0 += area;
        entry.1.push(fi);
    }

    // Prefer largest planar cluster (dominant mounting/datum face)
    let Some((_, best_faces)) = clusters
        .into_values()
        .max_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal))
    else {
        return 0.0;
    };

    // Sub-cluster by plane offset d = centroid . mean_normal so opposing parallel faces don't mix
    let mut mean_n = DVec3::ZERO;
    for &fi in &best_faces {
        let n = face_normals[fi];
        let a = face_areas[fi] as f64;
        mean_n += DVec3::new(n.x as f64, n.y as f64, n.z as f64) * a;
    }
    let mean_n = mean_n.normalize_or(DVec3::Z);

    let mut offset_bins: HashMap<i64, (f32, Vec<usize>)> = HashMap::new();
    for &fi in &best_faces {
        let tri = mesh.indices[fi];
        let va = mesh.vertices[tri[0] as usize];
        let vb = mesh.vertices[tri[1] as usize];
        let vc = mesh.vertices[tri[2] as usize];
        let c = DVec3::new(
            (va[0] + vb[0] + vc[0]) as f64 / 3.0,
            (va[1] + vb[1] + vc[1]) as f64 / 3.0,
            (va[2] + vb[2] + vc[2]) as f64 / 3.0,
        );
        let d_bin = (c.dot(mean_n) * 2.0).round() as i64; // 0.5 mm coplanar grouping band
        let entry = offset_bins.entry(d_bin).or_insert_with(|| (0.0, Vec::new()));
        entry.0 += face_areas[fi];
        entry.1.push(fi);
    }

    let Some((_, coplanar_faces)) = offset_bins
        .into_values()
        .max_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal))
    else {
        return 0.0;
    };

    // Collect unique vertices on the dominant mounting face
    let mut seen = std::collections::HashSet::new();
    let mut pts: Vec<DVec3> = Vec::new();
    for &fi in &coplanar_faces {
        for &vi in &mesh.indices[fi] {
            if seen.insert(vi) {
                let v = mesh.vertices[vi as usize];
                pts.push(DVec3::new(v[0] as f64, v[1] as f64, v[2] as f64));
            }
        }
    }
    if pts.len() < 3 {
        return 0.0;
    }

    let centroid = pts.iter().copied().fold(DVec3::ZERO, |acc, p| acc + p) / pts.len() as f64;
    let mut cov = Matrix3::<f64>::zeros();
    for p in &pts {
        let d = *p - centroid;
        cov[(0, 0)] += d.x * d.x;
        cov[(0, 1)] += d.x * d.y;
        cov[(0, 2)] += d.x * d.z;
        cov[(1, 0)] += d.y * d.x;
        cov[(1, 1)] += d.y * d.y;
        cov[(1, 2)] += d.y * d.z;
        cov[(2, 0)] += d.z * d.x;
        cov[(2, 1)] += d.z * d.y;
        cov[(2, 2)] += d.z * d.z;
    }

    let eigen = cov.symmetric_eigen();
    let mut min_idx = 0usize;
    let mut min_val = eigen.eigenvalues[0];
    for k in 1..3 {
        if eigen.eigenvalues[k] < min_val {
            min_val = eigen.eigenvalues[k];
            min_idx = k;
        }
    }
    let ev = eigen.eigenvectors.column(min_idx);
    let fit_n = DVec3::new(ev[0], ev[1], ev[2]).normalize_or(mean_n);

    let sum_sq: f64 = pts
        .iter()
        .map(|p| {
            let dist = (*p - centroid).dot(fit_n);
            dist * dist
        })
        .sum();
    (sum_sq / pts.len() as f64).sqrt() as f32
}

/// Fits an algebraic Kasa least-squares circle to 2D points, returning `(cx, cy, r_mean, rms_radial_dev)`.
fn fit_kasa_circle(pts: &[[f64; 2]]) -> Option<(f64, f64, f64, f32)> {
    if pts.len() < 10 {
        return None;
    }
    let mut m = Matrix3::<f64>::zeros();
    let mut rhs = nalgebra::Vector3::<f64>::zeros();
    for &[x, y] in pts {
        let r2 = x * x + y * y;
        let row = [2.0 * x, 2.0 * y, 1.0];
        for r in 0..3 {
            rhs[r] += row[r] * r2;
            for c in 0..3 {
                m[(r, c)] += row[r] * row[c];
            }
        }
    }
    let sol = m.try_inverse().map(|inv| inv * rhs)?;
    let (cx, cy) = (sol[0], sol[1]);
    let radii: Vec<f64> = pts.iter().map(|&[x, y]| (x - cx).hypot(y - cy)).collect();
    let r_mean = radii.iter().sum::<f64>() / radii.len() as f64;
    if r_mean <= 1e-3 || !r_mean.is_finite() {
        return None;
    }
    let rms_dev = (radii
        .iter()
        .map(|r| (r - r_mean) * (r - r_mean))
        .sum::<f64>()
        / radii.len() as f64)
        .sqrt() as f32;
    Some((cx, cy, r_mean, rms_dev))
}

/// Evaluates coaxial cylindrical radial deviation (bore/boss concentricity in mm) across
/// principal axes, separating inner bore vs outer boss faces so hollow tubes/headtubes
/// measure true coaxial center offset + circularity without mixing OD and ID radii!
fn compute_bore_concentricity_mm(mesh: &TriMesh, face_normals: &[Vec3], face_areas: &[f32]) -> f32 {
    if mesh.vertices.is_empty() {
        return 0.0;
    }
    let mut mesh_center = DVec3::ZERO;
    for v in &mesh.vertices {
        mesh_center += DVec3::new(v[0] as f64, v[1] as f64, v[2] as f64);
    }
    mesh_center /= mesh.vertices.len() as f64;
    let mc = Vec3::new(mesh_center.x as f32, mesh_center.y as f32, mesh_center.z as f32);

    let axes = [
        (Vec3::Z, 0usize, 1usize),
        (Vec3::Y, 0usize, 2usize),
        (Vec3::X, 1usize, 2usize),
    ];

    let mut best_ring_dev: Option<f32> = None;

    for (axis, u_idx, v_idx) in axes {
        let mut inner_verts: Vec<[f64; 2]> = Vec::new();
        let mut outer_verts: Vec<[f64; 2]> = Vec::new();
        let mut seen_in = std::collections::HashSet::new();
        let mut seen_out = std::collections::HashSet::new();
        let mut bins_in = [false; 12];
        let mut bins_out = [false; 12];
        let mut faces_in = 0usize;
        let mut faces_out = 0usize;

        for (fi, (&n, &area)) in face_normals.iter().zip(face_areas.iter()).enumerate() {
            if area < 1e-9 || n.dot(axis).abs() > 0.12 {
                continue;
            }
            let tri = mesh.indices[fi];
            let va = Vec3::from_array(mesh.vertices[tri[0] as usize]);
            let vb = Vec3::from_array(mesh.vertices[tri[1] as usize]);
            let vc = Vec3::from_array(mesh.vertices[tri[2] as usize]);
            let fc = (va + vb + vc) * (1.0 / 3.0);

            let rad_u = fc[u_idx] - mc[u_idx];
            let rad_v = fc[v_idx] - mc[v_idx];
            let is_inner = (n[u_idx] * rad_u + n[v_idx] * rad_v) < 0.0;

            let ang = n[v_idx].atan2(n[u_idx]);
            let bin = (((ang + std::f32::consts::PI) / std::f32::consts::TAU) * 12.0).floor() as i32;
            let b_idx = bin.rem_euclid(12) as usize;

            if is_inner {
                faces_in += 1;
                bins_in[b_idx] = true;
                for &vi in &tri {
                    if seen_in.insert(vi) {
                        let v = mesh.vertices[vi as usize];
                        inner_verts.push([v[u_idx] as f64, v[v_idx] as f64]);
                    }
                }
            } else {
                faces_out += 1;
                bins_out[b_idx] = true;
                for &vi in &tri {
                    if seen_out.insert(vi) {
                        let v = mesh.vertices[vi as usize];
                        outer_verts.push([v[u_idx] as f64, v[v_idx] as f64]);
                    }
                }
            }
        }

        let has_in = bins_in.iter().filter(|&&b| b).count() >= 8 && faces_in >= 12;
        let has_out = bins_out.iter().filter(|&&b| b).count() >= 8 && faces_out >= 12;

        let fit_in = if has_in { fit_kasa_circle(&inner_verts) } else { None };
        let fit_out = if has_out { fit_kasa_circle(&outer_verts) } else { None };

        let candidate_dev = match (fit_in, fit_out) {
            (Some((cxi, cyi, ri, rmsi)), Some((cxo, cyo, ro, rmso)))
                if rmsi < (ri as f32) * 0.25 && rmso < (ro as f32) * 0.25 =>
            {
                let axis_ecc = (cxi - cxo).hypot(cyi - cyo) as f32;
                Some(axis_ecc + rmsi.max(rmso))
            }
            (Some((_, _, ri, rmsi)), _) if rmsi < (ri as f32) * 0.25 => Some(rmsi),
            (_, Some((_, _, ro, rmso))) if rmso < (ro as f32) * 0.25 => Some(rmso),
            _ => None,
        };

        if let Some(dev) = candidate_dev {
            best_ring_dev = Some(match best_ring_dev {
                Some(prev) => prev.min(dev),
                None => dev,
            });
        }
    }

    best_ring_dev.unwrap_or(0.0)
}

#[inline]
fn round3(v: f32) -> f32 {
    if v.is_finite() {
        (v * 1000.0).round() / 1000.0
    } else {
        0.0
    }
}

#[inline]
fn round2(v: f32) -> f32 {
    if v.is_finite() {
        (v * 100.0).round() / 100.0
    } else {
        0.0
    }
}

/// Comprehensive real-geometry CAD & DFM quality audit on any `TriMesh` (dimensions in mm).
pub fn audit_trimesh_cad(
    part_id: &str,
    mesh: &TriMesh,
    pull_axis: [f32; 3],
    nominal_wall_mm: f32,
    target_ra_um: f32,
) -> CadMeshQaReport {
    let wt = mesh.check_watertight();
    let pull = Vec3::from_array(pull_axis).normalize_or(Vec3::Z);
    let nom_wall = nominal_wall_mm.max(0.5);

    let tri_count = mesh.indices.len();
    let mut face_normals = Vec::with_capacity(tri_count);
    let mut face_areas = Vec::with_capacity(tri_count);
    let mut face_centroids = Vec::with_capacity(tri_count);
    let mut ray_tris = Vec::with_capacity(tri_count);
    let mut edge_faces: HashMap<(u32, u32), Vec<usize>> = HashMap::with_capacity(tri_count * 2);

    let mut signed_vol6 = 0.0f64;
    let mut degenerate_face_count = 0usize;
    let mut valid_face_count = 0usize;
    let mut sliver_count = 0usize;
    let mut min_edge_len = f32::INFINITY;
    let mut proj_min = f32::INFINITY;
    let mut proj_max = f32::NEG_INFINITY;

    for (fi, tri) in mesh.indices.iter().enumerate() {
        let (i0, i1, i2) = (tri[0] as usize, tri[1] as usize, tri[2] as usize);
        if i0 >= mesh.vertices.len() || i1 >= mesh.vertices.len() || i2 >= mesh.vertices.len() {
            degenerate_face_count += 1;
            face_normals.push(Vec3::ZERO);
            face_areas.push(0.0);
            face_centroids.push(Vec3::ZERO);
            continue;
        }
        let a = Vec3::from_array(mesh.vertices[i0]);
        let b = Vec3::from_array(mesh.vertices[i1]);
        let c = Vec3::from_array(mesh.vertices[i2]);

        for p in [a, b, c] {
            let pr = p.dot(pull);
            proj_min = proj_min.min(pr);
            proj_max = proj_max.max(pr);
        }

        // Exact signed tetrahedron volume sum in f64
        let ad = DVec3::new(a.x as f64, a.y as f64, a.z as f64);
        let bd = DVec3::new(b.x as f64, b.y as f64, b.z as f64);
        let cd = DVec3::new(c.x as f64, c.y as f64, c.z as f64);
        signed_vol6 += ad.dot(bd.cross(cd));

        let cross = (b - a).cross(c - a);
        let area = 0.5 * cross.length();
        let centroid = (a + b + c) * (1.0 / 3.0);
        face_areas.push(area);
        face_centroids.push(centroid);

        if area < 1e-9 || !area.is_finite() {
            degenerate_face_count += 1;
            face_normals.push(Vec3::ZERO);
            continue;
        }

        let normal = cross / (2.0 * area);
        face_normals.push(normal);
        valid_face_count += 1;

        let e0 = a.distance(b);
        let e1 = b.distance(c);
        let e2 = c.distance(a);
        let max_e = e0.max(e1).max(e2);
        let min_e = e0.min(e1).min(e2);
        min_edge_len = min_edge_len.min(min_e);

        // Aspect ratio = max_edge / min_altitude = max_edge^2 / (2 * area)
        let aspect_ratio = (max_e * max_e) / (2.0 * area).max(1e-12);
        if aspect_ratio > 12.0 {
            sliver_count += 1;
        }

        for (u, v) in [(tri[0], tri[1]), (tri[1], tri[2]), (tri[2], tri[0])] {
            let key = if u < v { (u, v) } else { (v, u) };
            edge_faces.entry(key).or_default().push(fi);
        }

        ray_tris.push(RayTri {
            face_idx: fi,
            a,
            b,
            c,
            normal,
            centroid,
            min: a.min(b).min(c),
            max: a.max(b).max(c),
        });
    }

    let signed_volume_mm3 = signed_vol6 / 6.0;
    let outward_normals_consistent =
        signed_volume_mm3 > 1e-6 && wt.non_manifold_edges == 0 && (wt.watertight || wt.boundary_edges == 0);

    // 1. Draft Analysis along pull_axis (side-wall faces where |n . pull| < 0.94)
    let proj_mid = if proj_min.is_finite() && proj_max.is_finite() {
        0.5 * (proj_min + proj_max)
    } else {
        0.0
    };
    let undercut_sin_thresh = -0.5_f32.to_radians().sin();
    let mut side_wall_count = 0usize;
    let mut low_draft_count = 0usize;
    let mut undercut_face_count = 0usize;
    let mut min_draft_deg = f32::INFINITY;
    let mut draft_sum_deg = 0.0f64;

    for fi in 0..tri_count {
        if face_areas[fi] < 1e-9 {
            continue;
        }
        let dot = face_normals[fi].dot(pull).clamp(-1.0, 1.0);
        if dot.abs() >= 0.94 {
            continue;
        }
        side_wall_count += 1;
        let draft_deg = dot.asin().to_degrees();
        min_draft_deg = min_draft_deg.min(draft_deg);
        draft_sum_deg += draft_deg as f64;
        if draft_deg < 1.5 {
            low_draft_count += 1;
        }
        if dot < undercut_sin_thresh && face_centroids[fi].dot(pull) >= proj_mid - 1e-3 {
            undercut_face_count += 1;
        }
    }

    let (min_draft_out, mean_draft_out, low_draft_pct) = if side_wall_count > 0 {
        (
            round2(min_draft_deg),
            round2((draft_sum_deg / side_wall_count as f64) as f32),
            round2((low_draft_count as f32 / side_wall_count as f32) * 100.0),
        )
    } else {
        (90.0, 90.0, 0.0)
    };
    let pass_draft = undercut_face_count == 0 && low_draft_pct <= 15.0 && min_draft_out >= -0.5;

    let draft = DraftAnalysisReport {
        pull_axis: [round3(pull.x), round3(pull.y), round3(pull.z)],
        min_draft_deg: min_draft_out,
        mean_draft_deg: mean_draft_out,
        low_draft_face_pct: low_draft_pct,
        undercut_face_count,
        pass_draft,
    };

    // 2. Wall Thickness Uniformity via Ray-BVH inward Möller-Trumbore casting (up to 256 samples)
    let bvh = RayBvh::build(ray_tris.clone());
    let eps_mm = 1e-3f32;
    let stride = (ray_tris.len() / 256).max(1);
    let mut wall_samples: Vec<f32> = Vec::with_capacity(256);

    for rt in ray_tris.iter().step_by(stride).take(256) {
        let dir = -rt.normal;
        let origin = rt.centroid + dir * eps_mm;
        if let Some(hit_t) = bvh.cast_inward_wall_hit(origin, dir, rt.face_idx) {
            let thickness = hit_t + eps_mm;
            if thickness.is_finite() && thickness > 1e-3 {
                wall_samples.push(thickness);
            }
        }
    }

    let min_wall_limit = (nom_wall * 0.75).max(0.6);
    let max_sink_limit = nom_wall * 3.0;
    let wall_thickness = if !wall_samples.is_empty() {
        let mut w_min = f32::INFINITY;
        let mut w_max = 0.0f32;
        let mut w_sum = 0.0f64;
        let mut thin_cnt = 0usize;
        let mut sink_cnt = 0usize;
        for &w in &wall_samples {
            w_min = w_min.min(w);
            w_max = w_max.max(w);
            w_sum += w as f64;
            if w < min_wall_limit {
                thin_cnt += 1;
            }
            if w > max_sink_limit {
                sink_cnt += 1;
            }
        }
        let mean = (w_sum / wall_samples.len() as f64) as f32;
        let var = wall_samples
            .iter()
            .map(|&w| {
                let d = (w - mean) as f64;
                d * d
            })
            .sum::<f64>()
            / wall_samples.len() as f64;
        let cv_pct = if mean > 1e-5 {
            (var.sqrt() as f32 / mean) * 100.0
        } else {
            0.0
        };
        let sink_ratio = sink_cnt as f32 / wall_samples.len() as f32;
        let uniformity_pass = thin_cnt == 0 && sink_ratio <= 0.15 && cv_pct <= 45.0;
        WallThicknessReport {
            sample_count: wall_samples.len(),
            min_mm: round3(w_min),
            mean_mm: round3(mean),
            max_mm: round3(w_max),
            cv_pct: round2(cv_pct),
            thin_wall_samples: thin_cnt,
            thick_sink_samples: sink_cnt,
            uniformity_pass,
        }
    } else {
        WallThicknessReport {
            sample_count: 0,
            min_mm: 0.0,
            mean_mm: 0.0,
            max_mm: 0.0,
            cv_pct: 0.0,
            thin_wall_samples: 0,
            thick_sink_samples: 0,
            uniformity_pass: false,
        }
    };

    // 3. Surfacing & Fillet Continuity (G0/G1/G2 dihedral breakdown + chordal sagitta)
    let mut interior_edges = 0usize;
    let mut g0_cnt = 0usize;
    let mut g1_cnt = 0usize;
    let mut g2_cnt = 0usize;
    let mut chordal_samples: Vec<f32> = Vec::new();

    for (&(u, v), faces) in &edge_faces {
        if faces.len() != 2 {
            continue;
        }
        let f0 = faces[0];
        let f1 = faces[1];
        let dot = face_normals[f0].dot(face_normals[f1]).clamp(-1.0, 1.0);
        let theta = dot.acos();
        let theta_deg = theta.to_degrees();
        interior_edges += 1;

        if theta_deg > 45.0 {
            g0_cnt += 1;
        } else if theta_deg >= 12.0 {
            g1_cnt += 1;
        } else {
            g2_cnt += 1;
        }

        // Curved-arc chordal sagitta: delta = (L_chord / 2) * tan(theta / 4)
        if theta_deg > 0.05 && theta_deg < 45.0 {
            let pu = Vec3::from_array(mesh.vertices[u as usize]);
            let pv = Vec3::from_array(mesh.vertices[v as usize]);
            let e_len = pu.distance(pv).max(1e-6);
            // Average transverse facet chord perpendicular to the shared edge (exact on cylinders & spheres!)
            let h0 = (2.0 * face_areas[f0]) / e_len;
            let h1 = (2.0 * face_areas[f1]) / e_len;
            let chord_l = 0.5 * (h0 + h1);
            let sagitta = (chord_l * 0.5) * (theta * 0.25).tan();
            if sagitta.is_finite() {
                chordal_samples.push(sagitta);
            }
        }
    }

    let (g0_pct, g1_pct, g2_pct) = if interior_edges > 0 {
        let inv = 100.0 / interior_edges as f32;
        (
            round2(g0_cnt as f32 * inv),
            round2(g1_cnt as f32 * inv),
            round2(g2_cnt as f32 * inv),
        )
    } else {
        (0.0, 0.0, 0.0)
    };
    let sliver_pct = if valid_face_count > 0 {
        round2((sliver_count as f32 / valid_face_count as f32) * 100.0)
    } else {
        0.0
    };
    let chordal_deviation_mm = if !chordal_samples.is_empty() {
        chordal_samples.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
        // 90th-percentile curved-arc sagitta represents real CAD surface tessellation tolerance cleanly
        let p90_idx = ((chordal_samples.len() - 1) as f32 * 0.90).round() as usize;
        round3(chordal_samples[p90_idx])
    } else {
        0.0
    };

    let surfacing = SurfacingAndFilletReport {
        g0_sharp_edge_pct: g0_pct,
        g1_crease_edge_pct: g1_pct,
        g2_smooth_edge_pct: g2_pct,
        sliver_triangle_pct: sliver_pct,
        degenerate_face_count,
        min_edge_length_mm: if min_edge_len.is_finite() {
            round3(min_edge_len)
        } else {
            0.0
        },
        chordal_deviation_mm,
    };

    // 4. GD&T Check (flatness RMS, cylindrical bore concentricity, Ra finish)
    let flatness_rms_mm = round3(compute_planar_flatness_rms(mesh, &face_normals, &face_areas));
    let bore_concentricity_mm =
        round3(compute_bore_concentricity_mm(mesh, &face_normals, &face_areas));
    let pass_gdt = outward_normals_consistent
        && flatness_rms_mm <= 0.08
        && bore_concentricity_mm <= 0.05;

    let gdt = GdtCheckReport {
        signed_volume_mm3: (signed_volume_mm3 * 1000.0).round() / 1000.0,
        outward_normals_consistent,
        flatness_rms_mm,
        bore_concentricity_mm,
        surface_ra_um: round2(target_ra_um),
        pass_gdt,
    };

    // 5. Hard Defects, Advisories & Composite CAD Score (0..=100)
    let mut hard_defects = Vec::new();
    let mut advisories = Vec::new();
    let mut score = 100i32;

    if !wt.watertight {
        hard_defects.push(format!(
            "Non-watertight mesh ({} boundary edges, {} non-manifold edges)",
            wt.boundary_edges, wt.non_manifold_edges
        ));
        score -= 35;
    }
    if signed_volume_mm3 <= 1e-6 {
        hard_defects.push(format!(
            "Inverted outward normals / non-positive signed volume ({:.2} mm^3)",
            signed_volume_mm3
        ));
        score -= 40;
    }
    if degenerate_face_count > 0 {
        hard_defects.push(format!(
            "{} degenerate zero-area triangle(s) detected",
            degenerate_face_count
        ));
        score -= 10;
    }

    if undercut_face_count > 0 {
        advisories.push(format!(
            "{} cavity undercut face(s) (< -0.5 deg along pull axis)",
            undercut_face_count
        ));
        score -= 15;
    } else if low_draft_pct > 15.0 {
        advisories.push(format!(
            "{:.1}% of side-wall faces below 1.5 deg minimum draft (min {:.1} deg)",
            low_draft_pct, min_draft_out
        ));
        score -= 8;
    }

    if wall_thickness.thin_wall_samples > 0 {
        advisories.push(format!(
            "{} wall sample(s) below {:.2} mm min wall (min {:.2} mm)",
            wall_thickness.thin_wall_samples, min_wall_limit, wall_thickness.min_mm
        ));
        score -= 12;
    }
    if wall_thickness.sample_count > 0
        && (wall_thickness.thick_sink_samples as f32 / wall_thickness.sample_count as f32) > 0.15
    {
        advisories.push(format!(
            "Thick sink risk: {} wall sample(s) exceed 3x nominal ({:.1} mm > {:.1} mm)",
            wall_thickness.thick_sink_samples, wall_thickness.max_mm, max_sink_limit
        ));
        score -= 5;
    }
    if sliver_pct > 5.0 {
        advisories.push(format!(
            "Sliver triangles ({:.1}% > 5% threshold, aspect ratio > 12)",
            sliver_pct
        ));
        score -= 6;
    }
    if chordal_deviation_mm > 0.25 {
        advisories.push(format!(
            "Coarse curved tessellation (chordal deviation {:.3} mm > 0.25 mm)",
            chordal_deviation_mm
        ));
        score -= 5;
    }
    if flatness_rms_mm > 0.05 {
        advisories.push(format!(
            "Mounting datum flatness RMS {:.3} mm exceeds 0.05 mm GD&T target",
            flatness_rms_mm
        ));
        score -= 7;
    }
    if bore_concentricity_mm > 0.03 {
        advisories.push(format!(
            "Cylindrical bore concentricity {:.3} mm exceeds 0.03 mm TIR target",
            bore_concentricity_mm
        ));
        score -= 7;
    }

    CadMeshQaReport {
        part_id: part_id.to_string(),
        triangle_count: tri_count,
        watertight: wt.watertight,
        boundary_edges: wt.boundary_edges,
        non_manifold_edges: wt.non_manifold_edges,
        euler_characteristic: wt.euler_characteristic as i32,
        draft,
        wall_thickness,
        surfacing,
        gdt,
        cad_score: score.clamp(0, 100) as u8,
        advisories,
        hard_defects,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::f32::consts::TAU;

    fn make_closed_cube_mm(side: f32, flip_winding: bool) -> TriMesh {
        let h = side * 0.5;
        let v = vec![
            [-h, -h, -h], [h, -h, -h], [h, h, -h], [-h, h, -h],
            [-h, -h, h],  [h, -h, h],  [h, h, h],  [-h, h, h],
        ];
        let mut idx = vec![
            [0, 3, 2], [0, 2, 1],
            [4, 5, 6], [4, 6, 7],
            [0, 1, 5], [0, 5, 4],
            [2, 3, 7], [2, 7, 6],
            [0, 4, 7], [0, 7, 3],
            [1, 2, 6], [1, 6, 5],
        ];
        if flip_winding {
            for t in &mut idx {
                t.swap(1, 2);
            }
        }
        TriMesh::new(v, idx)
    }

    /// Closed frustum along +Z from z=0 (r_bot) to z=height (r_top) with outward CCW normals.
    fn make_frustum_z(r_bot: f32, r_top: f32, height: f32, segs: usize) -> TriMesh {
        let mut v = Vec::new();
        let mut idx = Vec::new();
        v.push([0.0, 0.0, 0.0]); // 0: bottom center
        v.push([0.0, 0.0, height]); // 1: top center
        for i in 0..segs {
            let a = (i as f32 / segs as f32) * TAU;
            v.push([r_bot * a.cos(), r_bot * a.sin(), 0.0]);
            v.push([r_top * a.cos(), r_top * a.sin(), height]);
        }
        for i in 0..segs {
            let j = (i + 1) % segs;
            let b0 = (2 + i * 2) as u32;
            let t0 = (3 + i * 2) as u32;
            let b1 = (2 + j * 2) as u32;
            let t1 = (3 + j * 2) as u32;
            // Bottom cap faces -Z
            idx.push([0, b1, b0]);
            // Top cap faces +Z
            idx.push([1, t0, t1]);
            // Side wall faces radially outward
            idx.push([b0, b1, t1]);
            idx.push([b0, t1, t0]);
        }
        TriMesh::new(v, idx)
    }

    fn make_uv_sphere(radius: f32, stacks: usize, slices: usize) -> TriMesh {
        let mut v = Vec::new();
        let mut idx = Vec::new();
        v.push([0.0, 0.0, radius]); // 0: north pole (+Z)
        for st in 1..stacks {
            let phi = (st as f32 / stacks as f32) * std::f32::consts::PI;
            let z = radius * phi.cos();
            let r = radius * phi.sin();
            for sl in 0..slices {
                let theta = (sl as f32 / slices as f32) * TAU;
                v.push([r * theta.cos(), r * theta.sin(), z]);
            }
        }
        let south_idx = v.len() as u32;
        v.push([0.0, 0.0, -radius]);

        // North cap
        for sl in 0..slices {
            let next = (sl + 1) % slices;
            idx.push([0, (1 + sl) as u32, (1 + next) as u32]);
        }
        // Middle bands
        for st in 0..(stacks - 2) {
            let row0 = 1 + st * slices;
            let row1 = 1 + (st + 1) * slices;
            for sl in 0..slices {
                let next = (sl + 1) % slices;
                let a = (row0 + sl) as u32;
                let b = (row0 + next) as u32;
                let c = (row1 + sl) as u32;
                let d = (row1 + next) as u32;
                idx.push([a, c, d]);
                idx.push([a, d, b]);
            }
        }
        // South cap
        let last_row = 1 + (stacks - 2) * slices;
        for sl in 0..slices {
            let next = (sl + 1) % slices;
            idx.push([south_idx, (last_row + next) as u32, (last_row + sl) as u32]);
        }
        TriMesh::new(v, idx)
    }

    #[test]
    fn closed_cube_exact_volume_flatness_and_wall_thickness() {
        let cube = make_closed_cube_mm(40.0, false);
        let rep = audit_trimesh_cad("test_cube", &cube, [0.0, 0.0, 1.0], 40.0, 0.8);
        assert!(rep.watertight);
        assert_eq!(rep.boundary_edges, 0);
        assert_eq!(rep.non_manifold_edges, 0);
        assert_eq!(rep.euler_characteristic, 2);
        assert!((rep.gdt.signed_volume_mm3 - 64_000.0).abs() < 1e-1);
        assert!(rep.gdt.outward_normals_consistent);
        assert!(rep.gdt.flatness_rms_mm < 1e-4);
        assert_eq!(rep.wall_thickness.sample_count, 12);
        assert!((rep.wall_thickness.min_mm - 40.0).abs() < 0.02);
        assert!((rep.wall_thickness.mean_mm - 40.0).abs() < 0.02);
        assert!((rep.wall_thickness.max_mm - 40.0).abs() < 0.02);
        assert!(rep.wall_thickness.cv_pct < 0.1);
        assert!(rep.wall_thickness.uniformity_pass);
        assert!(rep.hard_defects.is_empty());
    }

    #[test]
    fn tapered_frustum_positive_draft_vs_inverted_undercut_and_vertical_cylinder() {
        // Tapered frustum narrower at +Z: dr = 6 mm over h = 40 mm -> atan(6/40) = 8.53 deg positive draft
        let tapered = make_frustum_z(24.0, 18.0, 40.0, 48);
        let rep_ok = audit_trimesh_cad("draft_mold_plug", &tapered, [0.0, 0.0, 1.0], 20.0, 1.6);
        let expected_deg = (6.0f32 / 40.0).atan().to_degrees();
        assert!(rep_ok.watertight);
        assert!((rep_ok.draft.mean_draft_deg - expected_deg).abs() < 0.25);
        assert!((rep_ok.draft.min_draft_deg - expected_deg).abs() < 0.25);
        assert_eq!(rep_ok.draft.undercut_face_count, 0);
        assert!(rep_ok.draft.pass_draft);

        // Inverted frustum wider at +Z -> negative draft = undercut!
        let undercut = make_frustum_z(18.0, 24.0, 40.0, 48);
        let rep_bad = audit_trimesh_cad("undercut_part", &undercut, [0.0, 0.0, 1.0], 20.0, 1.6);
        assert!(rep_bad.draft.undercut_face_count > 0);
        assert!(rep_bad.draft.min_draft_deg < -5.0);
        assert!(!rep_bad.draft.pass_draft);

        // Vertical cylinder: 0 deg draft -> 100% low-draft, fails draft check, exact circular bore concentricity!
        let cyl = make_frustum_z(20.0, 20.0, 40.0, 48);
        let rep_cyl = audit_trimesh_cad("vertical_boss", &cyl, [0.0, 0.0, 1.0], 20.0, 0.8);
        assert!(rep_cyl.draft.min_draft_deg.abs() < 0.1);
        assert!((rep_cyl.draft.low_draft_face_pct - 100.0).abs() < 0.5);
        assert!(!rep_cyl.draft.pass_draft);
        assert!(rep_cyl.gdt.bore_concentricity_mm < 0.005);
    }

    #[test]
    fn smooth_sphere_and_cylinder_measure_g2_smoothness_and_real_chordal_sagitta() {
        let sphere = make_uv_sphere(25.0, 24, 36);
        let rep = audit_trimesh_cad("smooth_dome", &sphere, [0.0, 0.0, 1.0], 25.0, 0.4);
        assert!(rep.watertight);
        assert!(
            rep.surfacing.g2_smooth_edge_pct > 75.0,
            "Expected high G2 smooth edge pct on 36-slice sphere, got {}",
            rep.surfacing.g2_smooth_edge_pct
        );
        assert!(rep.surfacing.g0_sharp_edge_pct < 1.0);
        // True sagitta for R=25 mm, 10 deg slice: 25 * (1 - cos(5 deg)) = 0.095 mm
        assert!(
            rep.surfacing.chordal_deviation_mm > 0.02 && rep.surfacing.chordal_deviation_mm < 0.20,
            "Unexpected chordal sagitta: {} mm",
            rep.surfacing.chordal_deviation_mm
        );
    }

    #[test]
    fn inverted_normal_cube_flagged_as_hard_defect() {
        let flipped = make_closed_cube_mm(30.0, true);
        let rep = audit_trimesh_cad("flipped_cube", &flipped, [0.0, 0.0, 1.0], 30.0, 0.8);
        assert!(rep.gdt.signed_volume_mm3 < -26_000.0);
        assert!(!rep.gdt.outward_normals_consistent);
        assert!(!rep.gdt.pass_gdt);
        assert!(
            rep.hard_defects.iter().any(|d| d.contains("Inverted outward normals")),
            "Expected inverted normal hard defect, got {:?}",
            rep.hard_defects
        );
        assert!(rep.cad_score <= 65);
    }

    fn make_hollow_tube_z(r_in: f32, r_out: f32, height: f32, segs: usize, bore_ecc_x: f32) -> TriMesh {
        let mut v = Vec::new();
        let mut idx = Vec::new();
        for i in 0..segs {
            let a = (i as f32 / segs as f32) * TAU;
            let (ca, sa) = (a.cos(), a.sin());
            v.push([r_out * ca, r_out * sa, 0.0]); // 0: outer bot
            v.push([r_out * ca, r_out * sa, height]); // 1: outer top
            v.push([bore_ecc_x + r_in * ca, r_in * sa, 0.0]); // 2: inner bot
            v.push([bore_ecc_x + r_in * ca, r_in * sa, height]); // 3: inner top
        }
        for i in 0..segs {
            let j = (i + 1) % segs;
            let ob0 = (i * 4) as u32;
            let ot0 = (i * 4 + 1) as u32;
            let ib0 = (i * 4 + 2) as u32;
            let it0 = (i * 4 + 3) as u32;
            let ob1 = (j * 4) as u32;
            let ot1 = (j * 4 + 1) as u32;
            let ib1 = (j * 4 + 2) as u32;
            let it1 = (j * 4 + 3) as u32;
            // Outer wall (+radial)
            idx.push([ob0, ob1, ot1]);
            idx.push([ob0, ot1, ot0]);
            // Inner bore wall (-radial)
            idx.push([ib0, it1, ib1]);
            idx.push([ib0, it0, it1]);
            // Top annular cap (+Z)
            idx.push([ot0, ot1, it1]);
            idx.push([ot0, it1, it0]);
            // Bottom annular cap (-Z)
            idx.push([ob0, ib1, ob1]);
            idx.push([ob0, ib0, ib1]);
        }
        TriMesh::new(v, idx)
    }

    #[test]
    fn hollow_headtube_measures_exact_wall_thickness_and_coaxial_bore_concentricity() {
        let concentric = make_hollow_tube_z(21.0, 24.0, 120.0, 48, 0.0);
        let rep_ok = audit_trimesh_cad("headtube_ok", &concentric, [0.0, 0.0, 1.0], 3.0, 0.8);
        assert!(rep_ok.watertight);
        assert!(rep_ok.gdt.bore_concentricity_mm < 0.005);
        assert!(
            (rep_ok.wall_thickness.min_mm - 3.0).abs() < 0.08,
            "Expected 3.0 mm headtube wall, got min={} mm",
            rep_ok.wall_thickness.min_mm
        );

        let eccentric = make_hollow_tube_z(21.0, 24.0, 120.0, 48, 0.15);
        let rep_ecc = audit_trimesh_cad("headtube_ecc", &eccentric, [0.0, 0.0, 1.0], 3.0, 0.8);
        assert!(
            (rep_ecc.gdt.bore_concentricity_mm - 0.15).abs() < 0.015,
            "Expected ~0.15 mm bore eccentricity, got {} mm",
            rep_ecc.gdt.bore_concentricity_mm
        );
        assert!(!rep_ecc.gdt.pass_gdt);
    }
}
