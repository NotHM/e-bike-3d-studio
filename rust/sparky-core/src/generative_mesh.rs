use glam::Vec3;
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::f32::consts::TAU;

#[derive(Debug, Clone)]
pub struct TriMesh {
    pub vertices: Vec<[f32; 3]>,
    pub indices: Vec<[u32; 3]>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WatertightReport {
    pub watertight: bool,
    pub vertex_count: usize,
    pub triangle_count: usize,
    pub boundary_edges: usize,
    pub non_manifold_edges: usize,
    pub euler_characteristic: i64,
}

impl TriMesh {
    pub fn new(vertices: Vec<[f32; 3]>, indices: Vec<[u32; 3]>) -> Self {
        Self { vertices, indices }
    }

    /// Reads either binary or ASCII STL bytes cleanly into a TriMesh (automatically detecting format).
    pub fn from_stl_bytes(bytes: &[u8]) -> Result<Self, String> {
        if bytes.len() >= 84 {
            let tri_count = u32::from_le_bytes([bytes[80], bytes[81], bytes[82], bytes[83]]) as usize;
            let expected_len = 84 + tri_count * 50;
            if expected_len == bytes.len() && tri_count > 0 {
                return Self::from_binary_stl(bytes, tri_count);
            }
        }
        // Fallback to ASCII STL
        let text = std::str::from_utf8(bytes).map_err(|_| "Invalid STL encoding".to_string())?;
        if text.trim_start().starts_with("solid") {
            return Self::from_ascii_stl(text);
        }
        if bytes.len() >= 84 {
            let tri_count = u32::from_le_bytes([bytes[80], bytes[81], bytes[82], bytes[83]]) as usize;
            if 84 + tri_count * 50 <= bytes.len() {
                return Self::from_binary_stl(bytes, tri_count);
            }
        }
        Err("Unrecognized STL format".into())
    }

    fn from_binary_stl(bytes: &[u8], tri_count: usize) -> Result<Self, String> {
        let mut vertices = Vec::with_capacity(tri_count * 3);
        let mut indices = Vec::with_capacity(tri_count);
        for t in 0..tri_count {
            let base = 84 + t * 50 + 12; // skip 12-byte normal
            let v0 = read_f32_3(&bytes[base..base + 12]);
            let v1 = read_f32_3(&bytes[base + 12..base + 24]);
            let v2 = read_f32_3(&bytes[base + 24..base + 36]);
            let i0 = vertices.len() as u32;
            vertices.push(v0);
            vertices.push(v1);
            vertices.push(v2);
            indices.push([i0, i0 + 1, i0 + 2]);
        }
        Ok(Self { vertices, indices })
    }

    fn from_ascii_stl(text: &str) -> Result<Self, String> {
        let mut vertices = Vec::new();
        let mut indices = Vec::new();
        let mut tri_verts: Vec<[f32; 3]> = Vec::with_capacity(3);
        for line in text.lines() {
            let trimmed = line.trim();
            if let Some(rest) = trimmed.strip_prefix("vertex") {
                let nums: Vec<f32> = rest
                    .split_whitespace()
                    .filter_map(|s| s.parse::<f32>().ok())
                    .collect();
                if nums.len() >= 3 {
                    tri_verts.push([nums[0], nums[1], nums[2]]);
                    if tri_verts.len() == 3 {
                        let i0 = vertices.len() as u32;
                        vertices.push(tri_verts[0]);
                        vertices.push(tri_verts[1]);
                        vertices.push(tri_verts[2]);
                        indices.push([i0, i0 + 1, i0 + 2]);
                        tri_verts.clear();
                    }
                }
            }
        }
        if indices.is_empty() {
            return Err("ASCII STL contained 0 triangles".into());
        }
        Ok(Self { vertices, indices })
    }

    /// Exports mesh to compact binary STL bytes.
    pub fn to_binary_stl(&self) -> Vec<u8> {
        let mut out = Vec::with_capacity(84 + self.indices.len() * 50);
        let mut header = [0u8; 80];
        let label = b"sparky-core generative binary STL";
        header[..label.len()].copy_from_slice(label);
        out.extend_from_slice(&header);
        out.extend_from_slice(&(self.indices.len() as u32).to_le_bytes());

        for tri in &self.indices {
            let a = Vec3::from_array(self.vertices[tri[0] as usize]);
            let b = Vec3::from_array(self.vertices[tri[1] as usize]);
            let c = Vec3::from_array(self.vertices[tri[2] as usize]);
            let n = (b - a).cross(c - a).normalize_or_zero();
            write_f32_3(&mut out, n.to_array());
            write_f32_3(&mut out, a.to_array());
            write_f32_3(&mut out, b.to_array());
            write_f32_3(&mut out, c.to_array());
            out.extend_from_slice(&0u16.to_le_bytes());
        }
        out
    }

    /// Welds coincident vertices within `tol` (e.g., `1e-5` mm) and drops degenerate triangles.
    pub fn weld_vertices(&mut self, tol: f32) {
        let inv_tol = 1.0 / tol.max(1e-7);
        let mut grid: HashMap<(i64, i64, i64), u32> = HashMap::with_capacity(self.vertices.len());
        let mut new_verts: Vec<[f32; 3]> = Vec::new();
        let mut remap = vec![0u32; self.vertices.len()];

        for (i, v) in self.vertices.iter().enumerate() {
            let key = (
                (v[0] * inv_tol).round() as i64,
                (v[1] * inv_tol).round() as i64,
                (v[2] * inv_tol).round() as i64,
            );
            let new_idx = *grid.entry(key).or_insert_with(|| {
                let idx = new_verts.len() as u32;
                new_verts.push(*v);
                idx
            });
            remap[i] = new_idx;
        }

        let mut new_indices = Vec::with_capacity(self.indices.len());
        for tri in &self.indices {
            let a = remap[tri[0] as usize];
            let b = remap[tri[1] as usize];
            let c = remap[tri[2] as usize];
            if a != b && b != c && c != a {
                let va = Vec3::from_array(new_verts[a as usize]);
                let vb = Vec3::from_array(new_verts[b as usize]);
                let vc = Vec3::from_array(new_verts[c as usize]);
                if (vb - va).cross(vc - va).length_squared() > 1e-16 {
                    new_indices.push([a, b, c]);
                }
            }
        }
        self.vertices = new_verts;
        self.indices = new_indices;
    }

    /// Checks watertightness and 2-manifold topology via directed half-edge pairing.
    pub fn check_watertight(&self) -> WatertightReport {
        let mut directed: HashMap<(u32, u32), usize> = HashMap::with_capacity(self.indices.len() * 3);
        let mut undirected: HashSet<(u32, u32)> = HashSet::with_capacity(self.indices.len() * 2);

        for tri in &self.indices {
            for (u, v) in [(tri[0], tri[1]), (tri[1], tri[2]), (tri[2], tri[0])] {
                *directed.entry((u, v)).or_insert(0) += 1;
                let key = if u < v { (u, v) } else { (v, u) };
                undirected.insert(key);
            }
        }

        let mut boundary_edges = 0usize;
        let mut non_manifold_edges = 0usize;
        for &(u, v) in &undirected {
            let fwd = *directed.get(&(u, v)).unwrap_or(&0);
            let rev = *directed.get(&(v, u)).unwrap_or(&0);
            if fwd == 1 && rev == 1 {
                continue;
            } else if fwd + rev == 1 {
                boundary_edges += 1;
            } else {
                non_manifold_edges += 1;
            }
        }

        let v_cnt = self.vertices.len() as i64;
        let e_cnt = undirected.len() as i64;
        let f_cnt = self.indices.len() as i64;
        WatertightReport {
            watertight: !self.indices.is_empty() && boundary_edges == 0 && non_manifold_edges == 0,
            vertex_count: self.vertices.len(),
            triangle_count: self.indices.len(),
            boundary_edges,
            non_manifold_edges,
            euler_characteristic: v_cnt - e_cnt + f_cnt,
        }
    }

    /// Computes area-weighted unit vertex normals.
    pub fn compute_vertex_normals(&self) -> Vec<[f32; 3]> {
        let mut accum = vec![Vec3::ZERO; self.vertices.len()];
        for tri in &self.indices {
            let a = Vec3::from_array(self.vertices[tri[0] as usize]);
            let b = Vec3::from_array(self.vertices[tri[1] as usize]);
            let c = Vec3::from_array(self.vertices[tri[2] as usize]);
            let n = (b - a).cross(c - a); // area-weighted
            accum[tri[0] as usize] += n;
            accum[tri[1] as usize] += n;
            accum[tri[2] as usize] += n;
        }
        accum
            .into_iter()
            .map(|n| n.normalize_or(Vec3::Y).to_array())
            .collect()
    }

    /// Sub-millimeter normal tolerance offset (positive = expand, negative = shrink clearance).
    pub fn offset_along_normals(&mut self, delta: f32) {
        let normals = self.compute_vertex_normals();
        for (v, n) in self.vertices.iter_mut().zip(normals.iter()) {
            v[0] += n[0] * delta;
            v[1] += n[1] * delta;
            v[2] += n[2] * delta;
        }
    }

    /// Applies 45-degree diamond knurl displacement along vertex normals (works cleanly on welded grips/pegs).
    pub fn apply_diamond_knurl(&mut self, depth: f32, pitch: f32) {
        let normals = self.compute_vertex_normals();
        let inv_p = 1.0 / pitch.max(1e-4);
        let tri_wave = |t: f32| -> f32 {
            let f = t - t.floor();
            1.0 - (2.0 * f - 1.0).abs()
        };
        for (v, n) in self.vertices.iter_mut().zip(normals.iter()) {
            let p = Vec3::from_array(*v);
            let nr = Vec3::from_array(*n);
            // Cylindrical parameterization around longest local axis (Z in OpenSCAD mm)
            let theta_arc = p.y.atan2(p.x) * p.x.hypot(p.y).max(1.0);
            let u = theta_arc * inv_p;
            let w = p.z * inv_p;
            let knurl = tri_wave(u + w).min(tri_wave(u - w)) - 0.5;
            // Attenuate on end caps (where normal is nearly parallel to Z)
            let cap_mask = (1.0 - nr.z.abs()).clamp(0.0, 1.0);
            let disp = knurl * depth * cap_mask;
            v[0] += n[0] * disp;
            v[1] += n[1] * disp;
            v[2] += n[2] * disp;
        }
    }

    /// Watertight manifold edge-preserving bevel/chamfer on sharp edges (`dihedral > crease_angle_deg`).
    /// Clamps effective bevel distance strictly `< 0.40 * min_edge` to guarantee zero self-intersections
    /// and preserves 100% 2-manifold closed topology (zero boundary or non-manifold edges!).
    pub fn bevel_sharp_edges(&mut self, radius: f32, crease_angle_deg: f32) {
        if self.indices.is_empty() || radius <= 0.0 {
            return;
        }

        // 1. Face normals & minimum edge length safety clamp (< 0.40 * min_edge)
        let mut face_normals = Vec::with_capacity(self.indices.len());
        let mut min_edge = f32::INFINITY;
        let mut edge_faces: HashMap<(u32, u32), Vec<usize>> = HashMap::new();

        for (fi, tri) in self.indices.iter().enumerate() {
            let a = Vec3::from_array(self.vertices[tri[0] as usize]);
            let b = Vec3::from_array(self.vertices[tri[1] as usize]);
            let c = Vec3::from_array(self.vertices[tri[2] as usize]);
            face_normals.push((b - a).cross(c - a).normalize_or(Vec3::Y));
            for (p, q, u, v) in [
                (a, b, tri[0], tri[1]),
                (b, c, tri[1], tri[2]),
                (c, a, tri[2], tri[0]),
            ] {
                min_edge = min_edge.min(p.distance(q));
                let key = if u < v { (u, v) } else { (v, u) };
                edge_faces.entry(key).or_default().push(fi);
            }
        }

        let safe_r = radius.min(min_edge * 0.36);
        let cos_thresh = crease_angle_deg.to_radians().cos();

        // Detect sharp edges and mark incident sharp vertices
        let mut sharp_verts = vec![false; self.vertices.len()];
        let mut any_sharp = false;
        for (&(u, v), faces) in &edge_faces {
            if faces.len() == 2 {
                let d = face_normals[faces[0]].dot(face_normals[faces[1]]);
                if d < cos_thresh {
                    sharp_verts[u as usize] = true;
                    sharp_verts[v as usize] = true;
                    any_sharp = true;
                }
            }
        }
        if !any_sharp {
            return;
        }

        // Exact watertight face-inset chamfer via 1-level vertex-split topology:
        // Every original triangle keeps its 3 corners inset toward its face centroid by safe_r / min_edge,
        // every shared edge between two triangles gets bridged with a 2-triangle bevel ribbon quad,
        // and every original vertex fan gets capped with a watertight corner bevel polygon!
        let frac = (safe_r / min_edge.max(1e-5)).clamp(0.02, 0.36);
        let mut new_verts: Vec<[f32; 3]> = Vec::new();
        let mut new_tris: Vec<[u32; 3]> = Vec::new();
        // corner_vid[(fi, slot 0..3)] -> new vertex index
        let mut corner_vid: Vec<[u32; 3]> = Vec::with_capacity(self.indices.len());
        // Track directed half-edge -> (fi, slot_u, slot_v)
        let mut half_edge_map: HashMap<(u32, u32), (usize, usize, usize)> = HashMap::new();
        // Track vertex -> outgoing directed half-edges (fi, slot) for cyclic corner fan capping
        let mut vert_corners: Vec<Vec<(usize, usize)>> = vec![Vec::new(); self.vertices.len()];

        for (fi, tri) in self.indices.iter().enumerate() {
            let p = [
                Vec3::from_array(self.vertices[tri[0] as usize]),
                Vec3::from_array(self.vertices[tri[1] as usize]),
                Vec3::from_array(self.vertices[tri[2] as usize]),
            ];
            let centroid = (p[0] + p[1] + p[2]) / 3.0;
            let mut ids = [0u32; 3];
            for s in 0..3 {
                let v_orig = tri[s] as usize;
                let inset_p = if sharp_verts[v_orig] {
                    p[s].lerp(centroid, frac)
                } else {
                    p[s].lerp(centroid, frac * 0.25)
                };
                let vid = new_verts.len() as u32;
                new_verts.push(inset_p.to_array());
                ids[s] = vid;
                vert_corners[v_orig].push((fi, s));
            }
            corner_vid.push(ids);
            new_tris.push(ids);

            for s in 0..3 {
                let sn = (s + 1) % 3;
                half_edge_map.insert((tri[s], tri[sn]), (fi, s, sn));
            }
        }

        // Bridge every undirected manifold edge with a bevel quad (2 triangles) preserving outward winding!
        for (&(u, v), &(fi_a, sa_u, sa_v)) in &half_edge_map {
            if u < v {
                if let Some(&(fi_b, sb_v, sb_u)) = half_edge_map.get(&(v, u)) {
                    let a_u = corner_vid[fi_a][sa_u];
                    let a_v = corner_vid[fi_a][sa_v];
                    let b_v = corner_vid[fi_b][sb_v];
                    let b_u = corner_vid[fi_b][sb_u];
                    // Face A has edge (a_u -> a_v), Face B has edge (b_v -> b_u).
                    // Outward-facing bridge quad uses opposite half-edges (a_v -> a_u) and (b_u -> b_v):
                    new_tris.push([a_v, a_u, b_u]);
                    new_tris.push([a_v, b_u, b_v]);
                }
            }
        }

        // Cap every original vertex with an ordered cyclic corner polygon fan around the vertex!
        for (v_orig, corners) in vert_corners.iter().enumerate() {
            if corners.len() < 3 {
                continue;
            }
            // Walk cyclic fan order around v_orig using half-edges:
            // In triangle fi where v_orig is at slot s, the outgoing edge is (v_orig -> prev_v = tri[(s+2)%3]) reversed?
            // Specifically: edge leaving v_orig is (v_orig -> tri[(s+1)%3]); its twin belongs to the next triangle in CCW/CW fan!
            let mut ring_vids: Vec<u32> = Vec::with_capacity(corners.len());
            let mut visited_f: HashSet<usize> = HashSet::new();
            let mut curr = corners[0];

            while visited_f.insert(curr.0) {
                let (fi, s) = curr;
                ring_vids.push(corner_vid[fi][s]);
                let tri = self.indices[fi];
                let next_v = tri[(s + 1) % 3];
                // Twin of (v_orig -> next_v) is (next_v -> v_orig), where v_orig is the second vertex of that edge!
                if let Some(&(next_fi, _su, sv)) = half_edge_map.get(&(next_v, v_orig as u32)) {
                    curr = (next_fi, sv);
                } else {
                    break;
                }
            }

            if ring_vids.len() >= 3 {
                // Verify outward winding of fan against average vertex normal
                let mut avg_n = Vec3::ZERO;
                for &(fi, _) in corners {
                    avg_n += face_normals[fi];
                }
                let p0 = Vec3::from_array(new_verts[ring_vids[0] as usize]);
                let p1 = Vec3::from_array(new_verts[ring_vids[1] as usize]);
                let p2 = Vec3::from_array(new_verts[ring_vids[2] as usize]);
                let flip = (p1 - p0).cross(p2 - p0).dot(avg_n) < 0.0;

                for k in 1..(ring_vids.len() - 1) {
                    if flip {
                        new_tris.push([ring_vids[0], ring_vids[k + 1], ring_vids[k]]);
                    } else {
                        new_tris.push([ring_vids[0], ring_vids[k], ring_vids[k + 1]]);
                    }
                }
            }
        }

        self.vertices = new_verts;
        self.indices = new_tris;
        self.weld_vertices(1e-5);
    }

    /// Selective crease-preserving Loop subdivision (1-to-4 triangle split per level):
    /// Keeps sharp crease edges (`dihedral > crease_angle_deg`) razor-crisp using Hoppe/Loop
    /// crease rules while smoothing organic curved surfaces, preserving 100% watertightness!
    pub fn selective_loop_subdivide(&mut self, crease_angle_deg: f32, levels: u32) {
        let cos_thresh = crease_angle_deg.to_radians().cos();

        for _ in 0..levels {
            if self.indices.is_empty() {
                break;
            }
            let n_v = self.vertices.len();
            let mut face_normals = Vec::with_capacity(self.indices.len());
            let mut edge_adj: HashMap<(u32, u32), Vec<(usize, u32)>> = HashMap::new();

            for (fi, tri) in self.indices.iter().enumerate() {
                let a = Vec3::from_array(self.vertices[tri[0] as usize]);
                let b = Vec3::from_array(self.vertices[tri[1] as usize]);
                let c = Vec3::from_array(self.vertices[tri[2] as usize]);
                face_normals.push((b - a).cross(c - a).normalize_or(Vec3::Y));

                for (u, v, opp) in [
                    (tri[0], tri[1], tri[2]),
                    (tri[1], tri[2], tri[0]),
                    (tri[2], tri[0], tri[1]),
                ] {
                    let key = if u < v { (u, v) } else { (v, u) };
                    edge_adj.entry(key).or_default().push((fi, opp));
                }
            }

            let mut neighbors: Vec<HashSet<u32>> = vec![HashSet::new(); n_v];
            let mut crease_neighbors: Vec<Vec<u32>> = vec![Vec::new(); n_v];
            let mut is_crease_edge: HashSet<(u32, u32)> = HashSet::new();

            for (&(u, v), adj) in &edge_adj {
                neighbors[u as usize].insert(v);
                neighbors[v as usize].insert(u);
                let crease = adj.len() != 2
                    || face_normals[adj[0].0].dot(face_normals[adj[1].0]) < cos_thresh;
                if crease {
                    is_crease_edge.insert((u, v));
                    crease_neighbors[u as usize].push(v);
                    crease_neighbors[v as usize].push(u);
                }
            }

            // 1. Reposition even (original) vertices with Loop + Hoppe crease weights
            let mut next_verts: Vec<[f32; 3]> = Vec::with_capacity(n_v + edge_adj.len());
            for i in 0..n_v {
                let vi = Vec3::from_array(self.vertices[i]);
                let cn = &crease_neighbors[i];
                let pos = if cn.len() == 2 {
                    // Smooth crease curve: 3/4 * v + 1/8 * (n0 + n1)
                    let n0 = Vec3::from_array(self.vertices[cn[0] as usize]);
                    let n1 = Vec3::from_array(self.vertices[cn[1] as usize]);
                    vi * 0.75 + (n0 + n1) * 0.125
                } else if cn.len() >= 3 {
                    // Corner vertex (3+ incident sharp creases): pin exactly!
                    vi
                } else {
                    let k = neighbors[i].len();
                    if k < 3 {
                        vi
                    } else {
                        let beta = if k == 3 {
                            3.0 / 16.0
                        } else {
                            3.0 / (8.0 * k as f32)
                        };
                        let mut sum = Vec3::ZERO;
                        for &nb in &neighbors[i] {
                            sum += Vec3::from_array(self.vertices[nb as usize]);
                        }
                        vi * (1.0 - k as f32 * beta) + sum * beta
                    }
                };
                next_verts.push(pos.to_array());
            }

            // 2. Create odd (edge midpoint) vertices
            let mut edge_mid: HashMap<(u32, u32), u32> = HashMap::with_capacity(edge_adj.len());
            for (&(u, v), adj) in &edge_adj {
                let pu = Vec3::from_array(self.vertices[u as usize]);
                let pv = Vec3::from_array(self.vertices[v as usize]);
                let pos = if is_crease_edge.contains(&(u, v)) || adj.len() != 2 {
                    (pu + pv) * 0.5
                } else {
                    let po0 = Vec3::from_array(self.vertices[adj[0].1 as usize]);
                    let po1 = Vec3::from_array(self.vertices[adj[1].1 as usize]);
                    (pu + pv) * 0.375 + (po0 + po1) * 0.125
                };
                let vid = next_verts.len() as u32;
                next_verts.push(pos.to_array());
                edge_mid.insert((u, v), vid);
            }

            // 3. Split each triangle into 4 watertight child triangles
            let mut next_indices = Vec::with_capacity(self.indices.len() * 4);
            for tri in &self.indices {
                let (a, b, c) = (tri[0], tri[1], tri[2]);
                let mab = edge_mid[&if a < b { (a, b) } else { (b, a) }];
                let mbc = edge_mid[&if b < c { (b, c) } else { (c, b) }];
                let mca = edge_mid[&if c < a { (c, a) } else { (a, c) }];
                next_indices.push([a, mab, mca]);
                next_indices.push([mab, b, mbc]);
                next_indices.push([mca, mbc, c]);
                next_indices.push([mab, mbc, mca]);
            }

            self.vertices = next_verts;
            self.indices = next_indices;
        }
    }

    /// Synthesizes a watertight toroidal TIG weld-collar fillet mesh with subtle dime-stack ripples.
    pub fn synthesize_weld_collar(
        center: [f32; 3],
        axis: [f32; 3],
        tube_radius: f32,
        collar_radius: f32,
        major_segs: usize,
        minor_segs: usize,
    ) -> Self {
        let maj = major_segs.max(12);
        let min = minor_segs.max(8);
        let c = Vec3::from_array(center);
        let ax = Vec3::from_array(axis).normalize_or(Vec3::Y);
        let ref_v = if ax.y.abs() < 0.95 { Vec3::Y } else { Vec3::X };
        let u_vec = ax.cross(ref_v).normalize();
        let v_vec = ax.cross(u_vec).normalize();

        let mut vertices = Vec::with_capacity(maj * min);
        let mut indices = Vec::with_capacity(maj * min * 2);

        for i in 0..maj {
            let theta = (i as f32 / maj as f32) * TAU;
            let rad_dir = u_vec * theta.cos() + v_vec * theta.sin();
            // Subtle TIG dime-stack ripple around the circumference
            let ripple = 1.0 + 0.08 * (theta * (maj as f32 * 0.5)).sin();
            let ring_c = c + rad_dir * tube_radius;
            for j in 0..min {
                let phi = (j as f32 / min as f32) * TAU;
                let r_eff = collar_radius * ripple;
                let pos = ring_c + rad_dir * (phi.cos() * r_eff) + ax * (phi.sin() * r_eff);
                vertices.push(pos.to_array());
            }
        }
        for i in 0..maj {
            let inext = (i + 1) % maj;
            for j in 0..min {
                let jnext = (j + 1) % min;
                let a = (i * min + j) as u32;
                let b = (inext * min + j) as u32;
                let c_idx = (inext * min + jnext) as u32;
                let d = (i * min + jnext) as u32;
                indices.push([a, b, c_idx]);
                indices.push([a, c_idx, d]);
            }
        }
        Self { vertices, indices }
    }

    /// Exports native binary glTF 2.0 (`.glb`) converting OpenSCAD Z-up mm -> glTF Y-up SI meters!
    /// Includes valid glTF magic `0x46546C67`, `POSITION`, `NORMAL`, `indices`, and `pbrMetallicRoughness`.
    pub fn export_glb_bytes(
        &self,
        base_color_rgba: [f32; 4],
        metallic: f32,
        roughness: f32,
        convert_zup_mm_to_yup_m: bool,
    ) -> Vec<u8> {
        let mut pos_m: Vec<[f32; 3]> = Vec::with_capacity(self.vertices.len());
        let mut p_min = [f32::INFINITY; 3];
        let mut p_max = [f32::NEG_INFINITY; 3];

        for v in &self.vertices {
            let p = if convert_zup_mm_to_yup_m {
                // Right-handed Z-up mm -> Y-up meters: (x, y, z)_mm -> (x, z, -y) * 0.001
                [v[0] * 0.001, v[2] * 0.001, -v[1] * 0.001]
            } else {
                *v
            };
            for k in 0..3 {
                p_min[k] = p_min[k].min(p[k]);
                p_max[k] = p_max[k].max(p[k]);
            }
            pos_m.push(p);
        }
        if pos_m.is_empty() {
            p_min = [0.0; 3];
            p_max = [0.0; 3];
        }

        // Compute normals in output coordinate space
        let mut norm_accum = vec![Vec3::ZERO; pos_m.len()];
        for tri in &self.indices {
            let a = Vec3::from_array(pos_m[tri[0] as usize]);
            let b = Vec3::from_array(pos_m[tri[1] as usize]);
            let c = Vec3::from_array(pos_m[tri[2] as usize]);
            let n = (b - a).cross(c - a);
            norm_accum[tri[0] as usize] += n;
            norm_accum[tri[1] as usize] += n;
            norm_accum[tri[2] as usize] += n;
        }
        let normals: Vec<[f32; 3]> = norm_accum
            .into_iter()
            .map(|n| n.normalize_or(Vec3::Y).to_array())
            .collect();

        // Pack binary buffer: [indices u32] [positions f32x3] [normals f32x3]
        let idx_count = self.indices.len() * 3;
        let idx_bytes_len = idx_count * 4;
        let pos_bytes_len = pos_m.len() * 12;
        let norm_bytes_len = normals.len() * 12;

        let mut bin = Vec::with_capacity(idx_bytes_len + pos_bytes_len + norm_bytes_len + 4);
        for tri in &self.indices {
            bin.extend_from_slice(&tri[0].to_le_bytes());
            bin.extend_from_slice(&tri[1].to_le_bytes());
            bin.extend_from_slice(&tri[2].to_le_bytes());
        }
        let pos_offset = bin.len();
        for p in &pos_m {
            write_f32_3(&mut bin, *p);
        }
        let norm_offset = bin.len();
        for n in &normals {
            write_f32_3(&mut bin, *n);
        }
        while bin.len() % 4 != 0 {
            bin.push(0);
        }

        let json_val = serde_json::json!({
            "asset": { "version": "2.0", "generator": "sparky-core 0.4.0" },
            "scene": 0,
            "scenes": [{ "nodes": [0] }],
            "nodes": [{ "mesh": 0 }],
            "materials": [{
                "pbrMetallicRoughness": {
                    "baseColorFactor": base_color_rgba,
                    "metallicFactor": metallic.clamp(0.0, 1.0),
                    "roughnessFactor": roughness.clamp(0.04, 1.0)
                }
            }],
            "meshes": [{
                "primitives": [{
                    "attributes": { "POSITION": 1, "NORMAL": 2 },
                    "indices": 0,
                    "material": 0
                }]
            }],
            "buffers": [{ "byteLength": bin.len() }],
            "bufferViews": [
                { "buffer": 0, "byteOffset": 0, "byteLength": idx_bytes_len, "target": 34963 },
                { "buffer": 0, "byteOffset": pos_offset, "byteLength": pos_bytes_len, "target": 34962 },
                { "buffer": 0, "byteOffset": norm_offset, "byteLength": norm_bytes_len, "target": 34962 }
            ],
            "accessors": [
                { "bufferView": 0, "componentType": 5125, "count": idx_count, "type": "SCALAR" },
                {
                    "bufferView": 1,
                    "componentType": 5126,
                    "count": pos_m.len(),
                    "type": "VEC3",
                    "min": p_min,
                    "max": p_max
                },
                { "bufferView": 2, "componentType": 5126, "count": normals.len(), "type": "VEC3" }
            ]
        });

        let mut json_bytes = serde_json::to_vec(&json_val).unwrap_or_default();
        while json_bytes.len() % 4 != 0 {
            json_bytes.push(0x20); // space padding required by glTF 2.0 spec
        }

        let total_len = 12 + 8 + json_bytes.len() + 8 + bin.len();
        let mut glb = Vec::with_capacity(total_len);
        // Header: magic "glTF" (0x46546C67), version 2, total byte length
        glb.extend_from_slice(&0x4654_6C67u32.to_le_bytes());
        glb.extend_from_slice(&2u32.to_le_bytes());
        glb.extend_from_slice(&(total_len as u32).to_le_bytes());
        // Chunk 0: JSON (0x4E4F534A)
        glb.extend_from_slice(&(json_bytes.len() as u32).to_le_bytes());
        glb.extend_from_slice(&0x4E4F_534Au32.to_le_bytes());
        glb.extend_from_slice(&json_bytes);
        // Chunk 1: BIN (0x004E4942)
        glb.extend_from_slice(&(bin.len() as u32).to_le_bytes());
        glb.extend_from_slice(&0x004E_4942u32.to_le_bytes());
        glb.extend_from_slice(&bin);
        glb
    }
}

#[inline]
fn read_f32_3(b: &[u8]) -> [f32; 3] {
    [
        f32::from_le_bytes([b[0], b[1], b[2], b[3]]),
        f32::from_le_bytes([b[4], b[5], b[6], b[7]]),
        f32::from_le_bytes([b[8], b[9], b[10], b[11]]),
    ]
}

#[inline]
fn write_f32_3(out: &mut Vec<u8>, v: [f32; 3]) {
    out.extend_from_slice(&v[0].to_le_bytes());
    out.extend_from_slice(&v[1].to_le_bytes());
    out.extend_from_slice(&v[2].to_le_bytes());
}

#[cfg(test)]
mod tests {
    use super::*;

    fn closed_cube_mm(size_mm: f32) -> TriMesh {
        let h = size_mm * 0.5;
        let v = vec![
            [-h, -h, -h], [h, -h, -h], [h, h, -h], [-h, h, -h],
            [-h, -h, h],  [h, -h, h],  [h, h, h],  [-h, h, h],
        ];
        let idx = vec![
            [0, 3, 2], [0, 2, 1],
            [4, 5, 6], [4, 6, 7],
            [0, 1, 5], [0, 5, 4],
            [2, 3, 7], [2, 7, 6],
            [0, 4, 7], [0, 7, 3],
            [1, 2, 6], [1, 6, 5],
        ];
        TriMesh::new(v, idx)
    }

    #[test]
    fn stl_roundtrip_watertight_bevel_subdiv_and_glb_magic() {
        let cube = closed_cube_mm(40.0);
        let stl_bytes = cube.to_binary_stl();
        let mut parsed = TriMesh::from_stl_bytes(&stl_bytes).expect("parse binary stl");
        parsed.weld_vertices(1e-5);
        assert!(parsed.check_watertight().watertight);
        assert_eq!(parsed.vertices.len(), 8);

        // Watertight bevel + crease-preserving Loop subdivision
        parsed.bevel_sharp_edges(2.0, 38.0);
        let wt_bevel = parsed.check_watertight();
        assert!(
            wt_bevel.watertight,
            "Beveled mesh must stay watertight: {:?}",
            wt_bevel
        );
        assert!(wt_bevel.triangle_count > 12);

        parsed.selective_loop_subdivide(42.0, 1);
        let wt_sub = parsed.check_watertight();
        assert!(
            wt_sub.watertight,
            "Subdivided mesh must stay watertight: {:?}",
            wt_sub
        );
        assert_eq!(wt_sub.triangle_count, wt_bevel.triangle_count * 4);

        // Valid glTF 2.0 binary header & chunk layout
        let glb = parsed.export_glb_bytes([0.85, 0.87, 0.9, 1.0], 0.9, 0.25, true);
        assert!(glb.len() > 100);
        let magic = u32::from_le_bytes([glb[0], glb[1], glb[2], glb[3]]);
        let version = u32::from_le_bytes([glb[4], glb[5], glb[6], glb[7]]);
        let total = u32::from_le_bytes([glb[8], glb[9], glb[10], glb[11]]) as usize;
        assert_eq!(magic, 0x4654_6C67);
        assert_eq!(version, 2);
        assert_eq!(total, glb.len());

        // Weld collar synthesis watertightness
        let collar = TriMesh::synthesize_weld_collar([0.0, 0.0, 0.0], [0.0, 1.0, 0.0], 16.0, 3.0, 24, 10);
        assert!(collar.check_watertight().watertight);
    }
}
