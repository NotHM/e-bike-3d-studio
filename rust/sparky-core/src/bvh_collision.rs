use glam::Vec3;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Copy)]
pub struct Aabb {
    pub min: Vec3,
    pub max: Vec3,
}

impl Aabb {
    pub fn empty() -> Self {
        Self {
            min: Vec3::splat(f32::INFINITY),
            max: Vec3::splat(f32::NEG_INFINITY),
        }
    }

    pub fn from_min_max(min: Vec3, max: Vec3) -> Self {
        Self {
            min: min.min(max),
            max: min.max(max),
        }
    }

    pub fn from_tri(a: Vec3, b: Vec3, c: Vec3) -> Self {
        Self {
            min: a.min(b).min(c),
            max: a.max(b).max(c),
        }
    }

    pub fn union(&self, other: &Self) -> Self {
        Self {
            min: self.min.min(other.min),
            max: self.max.max(other.max),
        }
    }

    pub fn translated(&self, offset: Vec3) -> Self {
        Self {
            min: self.min + offset,
            max: self.max + offset,
        }
    }

    pub fn center(&self) -> Vec3 {
        (self.min + self.max) * 0.5
    }

    pub fn distance_sq(&self, other: &Self) -> f32 {
        let dx = (self.min.x - other.max.x).max(other.min.x - self.max.x).max(0.0);
        let dy = (self.min.y - other.max.y).max(other.min.y - self.max.y).max(0.0);
        let dz = (self.min.z - other.max.z).max(other.min.z - self.max.z).max(0.0);
        dx * dx + dy * dy + dz * dz
    }

    pub fn overlap_vec(&self, other: &Self) -> Option<Vec3> {
        let ox = self.max.x.min(other.max.x) - self.min.x.max(other.min.x);
        let oy = self.max.y.min(other.max.y) - self.min.y.max(other.min.y);
        let oz = self.max.z.min(other.max.z) - self.min.z.max(other.min.z);
        if ox > 0.0 && oy > 0.0 && oz > 0.0 {
            Some(Vec3::new(ox, oy, oz))
        } else {
            None
        }
    }

    /// Returns minimal translation vector to push `self` out of `other` + contact point.
    pub fn mtv_and_contact(&self, other: &Self) -> Option<(Vec3, Vec3)> {
        let ov = self.overlap_vec(other)?;
        let c_self = self.center();
        let c_other = other.center();
        let contact = (self.min.max(other.min) + self.max.min(other.max)) * 0.5;
        if ov.x <= ov.y && ov.x <= ov.z {
            let s = if c_self.x >= c_other.x { 1.0 } else { -1.0 };
            Some((Vec3::new(s * ov.x, 0.0, 0.0), contact))
        } else if ov.y <= ov.z {
            let s = if c_self.y >= c_other.y { 1.0 } else { -1.0 };
            Some((Vec3::new(0.0, s * ov.y, 0.0), contact))
        } else {
            let s = if c_self.z >= c_other.z { 1.0 } else { -1.0 };
            Some((Vec3::new(0.0, 0.0, s * ov.z), contact))
        }
    }
}

#[derive(Debug, Clone, Copy)]
pub struct Triangle {
    pub a: Vec3,
    pub b: Vec3,
    pub c: Vec3,
}

impl Triangle {
    #[inline]
    pub fn translated(&self, offset: Vec3) -> Self {
        Self {
            a: self.a + offset,
            b: self.b + offset,
            c: self.c + offset,
        }
    }

    #[inline]
    pub fn aabb(&self) -> Aabb {
        Aabb::from_tri(self.a, self.b, self.c)
    }

    #[inline]
    pub fn centroid(&self) -> Vec3 {
        (self.a + self.b + self.c) * (1.0 / 3.0)
    }
}

/// Exact Möller-Trumbore segment-triangle intersection (returns hit parameter t in [0, 1]).
pub fn segment_intersects_triangle(p0: Vec3, p1: Vec3, tri: &Triangle) -> Option<Vec3> {
    let dir = p1 - p0;
    let e1 = tri.b - tri.a;
    let e2 = tri.c - tri.a;
    let h = dir.cross(e2);
    let a = e1.dot(h);
    if a.abs() < 1e-9 {
        return None;
    }
    let f = 1.0 / a;
    let s = p0 - tri.a;
    let u = f * s.dot(h);
    if !(-1e-6..=1.0 + 1e-6).contains(&u) {
        return None;
    }
    let q = s.cross(e1);
    let v = f * dir.dot(q);
    if v < -1e-6 || u + v > 1.0 + 1e-6 {
        return None;
    }
    let t = f * e2.dot(q);
    if (0.0..=1.0).contains(&t) {
        Some(p0 + dir * t)
    } else {
        None
    }
}

/// Exact Möller-Trumbore triangle-triangle intersection test (checks all 6 edges against opposite faces).
pub fn triangles_intersect(t1: &Triangle, t2: &Triangle) -> Option<Vec3> {
    let e1 = [(t1.a, t1.b), (t1.b, t1.c), (t1.c, t1.a)];
    for (p0, p1) in e1 {
        if let Some(hit) = segment_intersects_triangle(p0, p1, t2) {
            return Some(hit);
        }
    }
    let e2 = [(t2.a, t2.b), (t2.b, t2.c), (t2.c, t2.a)];
    for (p0, p1) in e2 {
        if let Some(hit) = segment_intersects_triangle(p0, p1, t1) {
            return Some(hit);
        }
    }
    None
}

/// Closest point on triangle `tri` to query point `p` (Christer Ericson Real-Time Collision Detection).
pub fn closest_point_on_triangle(p: Vec3, tri: &Triangle) -> Vec3 {
    let ab = tri.b - tri.a;
    let ac = tri.c - tri.a;
    let ap = p - tri.a;
    let d1 = ab.dot(ap);
    let d2 = ac.dot(ap);
    if d1 <= 0.0 && d2 <= 0.0 {
        return tri.a;
    }

    let bp = p - tri.b;
    let d3 = ab.dot(bp);
    let d4 = ac.dot(bp);
    if d3 >= 0.0 && d4 <= d3 {
        return tri.b;
    }

    let vc = d1 * d4 - d3 * d2;
    if vc <= 0.0 && d1 >= 0.0 && d3 <= 0.0 {
        let v = d1 / (d1 - d3).max(1e-12);
        return tri.a + ab * v;
    }

    let cp = p - tri.c;
    let d5 = ab.dot(cp);
    let d6 = ac.dot(cp);
    if d6 >= 0.0 && d5 <= d6 {
        return tri.c;
    }

    let vb = d5 * d2 - d1 * d6;
    if vb <= 0.0 && d2 >= 0.0 && d6 <= 0.0 {
        let w = d2 / (d2 - d6).max(1e-12);
        return tri.a + ac * w;
    }

    let va = d3 * d6 - d5 * d4;
    if va <= 0.0 && (d4 - d3) >= 0.0 && (d5 - d6) >= 0.0 {
        let w = (d4 - d3) / ((d4 - d3) + (d5 - d6)).max(1e-12);
        return tri.b + (tri.c - tri.b) * w;
    }

    let denom = 1.0 / (va + vb + vc).max(1e-12);
    let v = vb * denom;
    let w = vc * denom;
    tri.a + ab * v + ac * w
}

/// Exact closest points between two 3D line segments (p1..q1) and (p2..q2).
fn closest_points_segments(p1: Vec3, q1: Vec3, p2: Vec3, q2: Vec3) -> (Vec3, Vec3) {
    let d1 = q1 - p1;
    let d2 = q2 - p2;
    let r = p1 - p2;
    let a = d1.dot(d1);
    let e = d2.dot(d2);
    let f = d2.dot(r);

    let (s, t) = if a <= 1e-12 && e <= 1e-12 {
        (0.0, 0.0)
    } else if a <= 1e-12 {
        (0.0, (f / e).clamp(0.0, 1.0))
    } else {
        let c = d1.dot(r);
        if e <= 1e-12 {
            ((-c / a).clamp(0.0, 1.0), 0.0)
        } else {
            let b = d1.dot(d2);
            let denom = a * e - b * b;
            let mut s = if denom.abs() > 1e-12 {
                ((b * f - c * e) / denom).clamp(0.0, 1.0)
            } else {
                0.0
            };
            let mut t = (b * s + f) / e;
            if t < 0.0 {
                t = 0.0;
                s = (-c / a).clamp(0.0, 1.0);
            } else if t > 1.0 {
                t = 1.0;
                s = ((b - c) / a).clamp(0.0, 1.0);
            }
            (s, t)
        }
    };
    (p1 + d1 * s, p2 + d2 * t)
}

/// Exact surface-to-surface distance and closest points between two 3D triangles (sub-mm precision).
pub fn triangle_triangle_distance(t1: &Triangle, t2: &Triangle) -> (f32, Vec3, Vec3) {
    if let Some(hit) = triangles_intersect(t1, t2) {
        return (0.0, hit, hit);
    }
    let mut best_sq = f32::INFINITY;
    let mut best_a = t1.a;
    let mut best_b = t2.a;

    // 1. Vertex-to-face checks (6 pairs)
    for v in [t1.a, t1.b, t1.c] {
        let q = closest_point_on_triangle(v, t2);
        let d2 = v.distance_squared(q);
        if d2 < best_sq {
            best_sq = d2;
            best_a = v;
            best_b = q;
        }
    }
    for v in [t2.a, t2.b, t2.c] {
        let q = closest_point_on_triangle(v, t1);
        let d2 = v.distance_squared(q);
        if d2 < best_sq {
            best_sq = d2;
            best_a = q;
            best_b = v;
        }
    }
    // 2. Edge-to-edge checks (9 pairs)
    let edges1 = [(t1.a, t1.b), (t1.b, t1.c), (t1.c, t1.a)];
    let edges2 = [(t2.a, t2.b), (t2.b, t2.c), (t2.c, t2.a)];
    for (p1, q1) in edges1 {
        for (p2, q2) in edges2 {
            let (c1, c2) = closest_points_segments(p1, q1, p2, q2);
            let d2 = c1.distance_squared(c2);
            if d2 < best_sq {
                best_sq = d2;
                best_a = c1;
                best_b = c2;
            }
        }
    }
    (best_sq.sqrt(), best_a, best_b)
}

#[derive(Debug, Clone)]
enum BvhNodeKind {
    Leaf { start: usize, count: usize },
    Branch { left: usize, right: usize },
}

#[derive(Debug, Clone)]
struct BvhNode {
    bounds: Aabb,
    kind: BvhNodeKind,
}

#[derive(Debug, Clone)]
pub struct TriangleBvh {
    triangles: Vec<Triangle>,
    nodes: Vec<BvhNode>,
}

impl TriangleBvh {
    pub fn build(mut triangles: Vec<Triangle>) -> Self {
        let mut nodes = Vec::new();
        if !triangles.is_empty() {
            let len = triangles.len();
            Self::build_node(&mut triangles, &mut nodes, 0, len);
        }
        Self { triangles, nodes }
    }

    pub fn bounds(&self) -> Aabb {
        self.nodes
            .first()
            .map(|n| n.bounds)
            .unwrap_or_else(Aabb::empty)
    }

    fn build_node(
        tris: &mut [Triangle],
        nodes: &mut Vec<BvhNode>,
        start: usize,
        count: usize,
    ) -> usize {
        let mut bounds = Aabb::empty();
        let mut cent_bounds = Aabb::empty();
        for t in &tris[start..start + count] {
            bounds = bounds.union(&t.aabb());
            let c = t.centroid();
            cent_bounds.min = cent_bounds.min.min(c);
            cent_bounds.max = cent_bounds.max.max(c);
        }

        let node_idx = nodes.len();
        if count <= 4 {
            nodes.push(BvhNode {
                bounds,
                kind: BvhNodeKind::Leaf { start, count },
            });
            return node_idx;
        }

        let ext = cent_bounds.max - cent_bounds.min;
        let axis = if ext.x >= ext.y && ext.x >= ext.z {
            0
        } else if ext.y >= ext.z {
            1
        } else {
            2
        };

        let slice = &mut tris[start..start + count];
        slice.sort_by(|a, b| {
            a.centroid()[axis]
                .partial_cmp(&b.centroid()[axis])
                .unwrap_or(std::cmp::Ordering::Equal)
        });
        let mid = count / 2;

        // Placeholder before recursing
        nodes.push(BvhNode {
            bounds,
            kind: BvhNodeKind::Leaf { start, count },
        });
        let left = Self::build_node(tris, nodes, start, mid);
        let right = Self::build_node(tris, nodes, start + mid, count - mid);
        nodes[node_idx].kind = BvhNodeKind::Branch { left, right };
        node_idx
    }

    /// Exact BVH-accelerated closest surface distance between two translated triangle meshes.
    pub fn closest_distance(
        &self,
        offset_a: Vec3,
        other: &TriangleBvh,
        offset_b: Vec3,
    ) -> (f32, Vec3, Vec3) {
        if self.nodes.is_empty() || other.nodes.is_empty() {
            return (f32::INFINITY, Vec3::ZERO, Vec3::ZERO);
        }
        let mut best_dist = f32::INFINITY;
        let mut best_a = Vec3::ZERO;
        let mut best_b = Vec3::ZERO;

        let mut stack = vec![(0usize, 0usize)];
        while let Some((ia, ib)) = stack.pop() {
            let na = &self.nodes[ia];
            let nb = &other.nodes[ib];
            let ba = na.bounds.translated(offset_a);
            let bb = nb.bounds.translated(offset_b);
            if ba.distance_sq(&bb) >= best_dist * best_dist {
                continue;
            }
            match (&na.kind, &nb.kind) {
                (
                    BvhNodeKind::Leaf { start: sa, count: ca },
                    BvhNodeKind::Leaf { start: sb, count: cb },
                ) => {
                    for ta in &self.triangles[*sa..*sa + *ca] {
                        let tw_a = ta.translated(offset_a);
                        let box_a = tw_a.aabb();
                        for tb in &other.triangles[*sb..*sb + *cb] {
                            let tw_b = tb.translated(offset_b);
                            if box_a.distance_sq(&tw_b.aabb()) >= best_dist * best_dist {
                                continue;
                            }
                            let (d, pa, pb) = triangle_triangle_distance(&tw_a, &tw_b);
                            if d < best_dist {
                                best_dist = d;
                                best_a = pa;
                                best_b = pb;
                                if best_dist <= 1e-6 {
                                    return (0.0, best_a, best_b);
                                }
                            }
                        }
                    }
                }
                (BvhNodeKind::Branch { left, right }, BvhNodeKind::Leaf { .. }) => {
                    let dl = self.nodes[*left].bounds.translated(offset_a).distance_sq(&bb);
                    let dr = self.nodes[*right].bounds.translated(offset_a).distance_sq(&bb);
                    if dl < dr {
                        stack.push((*right, ib));
                        stack.push((*left, ib));
                    } else {
                        stack.push((*left, ib));
                        stack.push((*right, ib));
                    }
                }
                (BvhNodeKind::Leaf { .. }, BvhNodeKind::Branch { left, right }) => {
                    let dl = ba.distance_sq(&other.nodes[*left].bounds.translated(offset_b));
                    let dr = ba.distance_sq(&other.nodes[*right].bounds.translated(offset_b));
                    if dl < dr {
                        stack.push((ia, *right));
                        stack.push((ia, *left));
                    } else {
                        stack.push((ia, *left));
                        stack.push((ia, *right));
                    }
                }
                (
                    BvhNodeKind::Branch { left: la, right: ra },
                    BvhNodeKind::Branch { left: lb, right: rb },
                ) => {
                    let mut pairs = [
                        (*la, *lb),
                        (*la, *rb),
                        (*ra, *lb),
                        (*ra, *rb),
                    ];
                    pairs.sort_by(|&(a1, b1), &(a2, b2)| {
                        let d1 = self.nodes[a1]
                            .bounds
                            .translated(offset_a)
                            .distance_sq(&other.nodes[b1].bounds.translated(offset_b));
                        let d2 = self.nodes[a2]
                            .bounds
                            .translated(offset_a)
                            .distance_sq(&other.nodes[b2].bounds.translated(offset_b));
                        d2.partial_cmp(&d1).unwrap_or(std::cmp::Ordering::Equal)
                    });
                    for p in pairs {
                        stack.push(p);
                    }
                }
            }
        }
        (best_dist, best_a, best_b)
    }
}

#[derive(Debug, Clone)]
struct CollisionPart {
    boxes: Vec<Aabb>,
    union_box: Aabb,
    bvh: Option<TriangleBvh>,
    offset: Vec3,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MovementResolution {
    pub resolved_offset: [f32; 3],
    pub blocked_by_ids: Vec<String>,
    pub min_clearance_mm: f32,
    pub contact_point: Option<[f32; 3]>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PairwiseClearanceReport {
    pub part_a: String,
    pub part_b: String,
    pub distance_mm: f32,
    pub penetrating: bool,
    pub contact_a: [f32; 3],
    pub contact_b: [f32; 3],
}

#[derive(Debug, Default, Clone)]
pub struct CollisionWorld {
    parts: HashMap<String, CollisionPart>,
}

impl CollisionWorld {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn upsert_box_part(&mut self, id: String, boxes_flat: &[f32], offset: [f32; 3]) {
        let mut boxes = Vec::with_capacity(boxes_flat.len() / 6);
        let mut union_box = Aabb::empty();
        for chunk in boxes_flat.chunks_exact(6) {
            let b = Aabb::from_min_max(
                Vec3::new(chunk[0], chunk[1], chunk[2]),
                Vec3::new(chunk[3], chunk[4], chunk[5]),
            );
            union_box = union_box.union(&b);
            boxes.push(b);
        }
        self.parts.insert(
            id,
            CollisionPart {
                boxes,
                union_box,
                bvh: None,
                offset: Vec3::from_array(offset),
            },
        );
    }

    pub fn upsert_mesh_part(
        &mut self,
        id: String,
        vertices: &[[f32; 3]],
        indices: &[[u32; 3]],
        offset: [f32; 3],
    ) {
        let mut tris = Vec::with_capacity(indices.len());
        for tri in indices {
            let i0 = tri[0] as usize;
            let i1 = tri[1] as usize;
            let i2 = tri[2] as usize;
            if i0 < vertices.len() && i1 < vertices.len() && i2 < vertices.len() {
                tris.push(Triangle {
                    a: Vec3::from_array(vertices[i0]),
                    b: Vec3::from_array(vertices[i1]),
                    c: Vec3::from_array(vertices[i2]),
                });
            }
        }
        let bvh = TriangleBvh::build(tris);
        let union_box = bvh.bounds();
        self.parts.insert(
            id,
            CollisionPart {
                boxes: vec![union_box],
                union_box,
                bvh: Some(bvh),
                offset: Vec3::from_array(offset),
            },
        );
    }

    /// Resolves live dragged part movement with floor clamp, swept binary search, and MTV push-out.
    pub fn resolve_movement(
        &mut self,
        part_id: &str,
        desired_offset: [f32; 3],
        floor_min_y: f32,
    ) -> MovementResolution {
        let Some(part) = self.parts.get(part_id).cloned() else {
            return MovementResolution {
                resolved_offset: desired_offset,
                blocked_by_ids: vec![],
                min_clearance_mm: 999.0,
                contact_point: None,
            };
        };

        let mut target = Vec3::from_array(desired_offset);
        let start = part.offset;
        let mut contact_point: Option<Vec3> = None;

        // 1. Floor clamp
        if part.union_box.min.y.is_finite() {
            let lowest_y = part.union_box.min.y + target.y;
            if lowest_y < floor_min_y {
                target.y += floor_min_y - lowest_y;
                let c = part.union_box.center() + target;
                contact_point = Some(Vec3::new(c.x, floor_min_y, c.z));
            }
        }

        // Helper checking exact overlap against all other parts at candidate offset
        let check_at = |cand: Vec3| -> (Vec<String>, f32, Option<(Vec3, Vec3)>) {
            let mut blockers = Vec::new();
            let mut min_dist_m = f32::INFINITY;
            let mut total_mtv = Vec3::ZERO;
            let mut hit_pt: Option<Vec3> = None;
            let moving_union = part.union_box.translated(cand);

            for (other_id, other) in &self.parts {
                if other_id == part_id {
                    continue;
                }
                let other_union = other.union_box.translated(other.offset);
                let union_d = moving_union.distance_sq(&other_union).sqrt();
                if union_d > min_dist_m && union_d > 0.02 {
                    continue;
                }

                // If both have triangle BVHs, use sub-mm exact triangle distance!
                if let (Some(bvh_a), Some(bvh_b)) = (&part.bvh, &other.bvh) {
                    let (d, pa, pb) = bvh_a.closest_distance(cand, bvh_b, other.offset);
                    if d < min_dist_m {
                        min_dist_m = d;
                    }
                    if d <= 0.00005 {
                        blockers.push(other_id.clone());
                        hit_pt = Some((pa + pb) * 0.5);
                        if let Some((mtv, _)) = moving_union.mtv_and_contact(&other_union) {
                            total_mtv += mtv;
                        }
                    }
                    continue;
                }

                let mut part_hit = false;
                for ba in &part.boxes {
                    let wa = ba.translated(cand);
                    for bb in &other.boxes {
                        let wb = bb.translated(other.offset);
                        let d = wa.distance_sq(&wb).sqrt();
                        if d < min_dist_m {
                            min_dist_m = d;
                        }
                        if let Some((mtv, cp)) = wa.mtv_and_contact(&wb) {
                            // Ignore tiny <= 4 mm nominal seated mechanical overlap unless actively penetrating deeper
                            if mtv.length() > 0.004 {
                                part_hit = true;
                                total_mtv += mtv;
                                hit_pt = Some(cp);
                            }
                        }
                    }
                }
                if part_hit {
                    blockers.push(other_id.clone());
                }
            }
            blockers.sort();
            let mtv_hit = hit_pt.map(|p| (total_mtv, p));
            (blockers, min_dist_m, mtv_hit)
        };

        let (blockers, mut min_dist, mtv_hit) = check_at(target);
        let mut resolved = target;
        let mut final_blockers = blockers;

        if !final_blockers.is_empty() {
            if let Some((_mtv, cp)) = mtv_hit {
                contact_point = Some(cp);
            }
            // Swept binary search along segment start -> target for exact sub-mm contact stop!
            let (start_blockers, _, _) = check_at(start);
            if start_blockers.is_empty() {
                let mut lo = 0.0f32;
                let mut hi = 1.0f32;
                for _ in 0..14 {
                    let mid = (lo + hi) * 0.5;
                    let probe = start.lerp(target, mid);
                    let (b, _, _) = check_at(probe);
                    if b.is_empty() {
                        lo = mid;
                    } else {
                        hi = mid;
                    }
                }
                resolved = start.lerp(target, lo);
                let (_, d_after, _) = check_at(resolved);
                min_dist = d_after;
            } else if let Some((mtv, _)) = mtv_hit {
                // Already overlapping: apply clamped MTV push-out
                let push = if mtv.length() > 0.08 {
                    mtv.normalize() * 0.08
                } else {
                    mtv
                };
                resolved = target + push;
                let (b_after, d_after, _) = check_at(resolved);
                final_blockers = b_after;
                min_dist = d_after;
            }
        }

        // Re-enforce floor clamp after push-out
        if part.union_box.min.y.is_finite() {
            let lowest_y = part.union_box.min.y + resolved.y;
            if lowest_y < floor_min_y {
                resolved.y += floor_min_y - lowest_y;
            }
        }

        if let Some(entry) = self.parts.get_mut(part_id) {
            entry.offset = resolved;
        }

        MovementResolution {
            resolved_offset: resolved.to_array(),
            blocked_by_ids: final_blockers,
            min_clearance_mm: if min_dist.is_finite() {
                (min_dist * 1000.0 * 100.0).round() / 100.0
            } else {
                999.0
            },
            contact_point: contact_point.map(|p| p.to_array()),
        }
    }

    /// Pairwise BVH exact sub-mm surface clearance audit across all loaded mesh parts (for `sparky-cad verify`).
    pub fn audit_assembly_clearances(&self, flag_threshold_mm: f32) -> Vec<PairwiseClearanceReport> {
        let mut keys: Vec<&String> = self.parts.keys().collect();
        keys.sort();
        let mut reports = Vec::new();
        for i in 0..keys.len() {
            for j in (i + 1)..keys.len() {
                let pa = &self.parts[keys[i]];
                let pb = &self.parts[keys[j]];
                if let (Some(bvh_a), Some(bvh_b)) = (&pa.bvh, &pb.bvh) {
                    let (dist_m, ca, cb) = bvh_a.closest_distance(pa.offset, bvh_b, pb.offset);
                    let dist_mm = dist_m * 1000.0;
                    if dist_mm <= flag_threshold_mm {
                        reports.push(PairwiseClearanceReport {
                            part_a: keys[i].clone(),
                            part_b: keys[j].clone(),
                            distance_mm: (dist_mm * 1000.0).round() / 1000.0,
                            penetrating: dist_mm <= 0.01,
                            contact_a: ca.to_array(),
                            contact_b: cb.to_array(),
                        });
                    }
                }
            }
        }
        reports
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn unit_cube_mesh(cx: f32, cy: f32, cz: f32, half: f32) -> (Vec<[f32; 3]>, Vec<[u32; 3]>) {
        let v = vec![
            [cx - half, cy - half, cz - half],
            [cx + half, cy - half, cz - half],
            [cx + half, cy + half, cz - half],
            [cx - half, cy + half, cz - half],
            [cx - half, cy - half, cz + half],
            [cx + half, cy - half, cz + half],
            [cx + half, cy + half, cz + half],
            [cx - half, cy + half, cz + half],
        ];
        let idx = vec![
            [0, 2, 1], [0, 3, 2],
            [4, 5, 6], [4, 6, 7],
            [0, 1, 5], [0, 5, 4],
            [2, 3, 7], [2, 7, 6],
            [0, 4, 7], [0, 7, 3],
            [1, 2, 6], [1, 6, 5],
        ];
        (v, idx)
    }

    #[test]
    fn bvh_sub_millimeter_distance_and_intersection_exact() {
        // Two 100 mm cubes separated by exactly 0.04 mm (40 microns) along X!
        let (va, ia) = unit_cube_mesh(0.0, 0.0, 0.0, 0.05);
        let (vb, ib) = unit_cube_mesh(0.10004, 0.0, 0.0, 0.05);

        let mut world = CollisionWorld::new();
        world.upsert_mesh_part("cube_a".into(), &va, &ia, [0.0, 0.0, 0.0]);
        world.upsert_mesh_part("cube_b".into(), &vb, &ib, [0.0, 0.0, 0.0]);

        let rep = world.audit_assembly_clearances(1.0);
        assert_eq!(rep.len(), 1);
        assert!(
            (rep[0].distance_mm - 0.04).abs() <= 0.005,
            "Expected 0.04 mm gap, got {} mm",
            rep[0].distance_mm
        );
        assert!(!rep[0].penetrating);

        // Now overlap by 1 mm -> exact Möller-Trumbore intersection detects distance = 0
        world.upsert_mesh_part("cube_b".into(), &vb, &ib, [-0.00104, 0.0, 0.0]);
        let rep2 = world.audit_assembly_clearances(1.0);
        assert_eq!(rep2.len(), 1);
        assert!(rep2[0].penetrating);
        assert!(rep2[0].distance_mm <= 0.001);
    }

    #[test]
    fn swept_box_movement_stops_cleanly_at_obstacle_and_floor() {
        let mut world = CollisionWorld::new();
        world.upsert_box_part("frame".into(), &[0.0, 0.2, -0.1, 0.2, 0.5, 0.1], [0.0, 0.0, 0.0]);
        world.upsert_box_part("battery".into(), &[0.3, 0.2, -0.05, 0.5, 0.4, 0.05], [0.0, 0.0, 0.0]);

        // Try dragging battery left (-0.25 m) directly through frame
        let res = world.resolve_movement("battery", [-0.25, 0.0, 0.0], 0.0);
        assert!(res.blocked_by_ids.contains(&"frame".to_string()));
        // Battery left face (0.3 + resolved_x) must stop at frame right face (0.2) within <= 5 mm
        assert!(0.3 + res.resolved_offset[0] >= 0.194);
        assert!(res.contact_point.is_some());

        // Floor clamp test
        let res_floor = world.resolve_movement("battery", [0.1, -0.5, 0.0], 0.0);
        assert!((0.2 + res_floor.resolved_offset[1]).abs() < 1e-4);
    }
}
