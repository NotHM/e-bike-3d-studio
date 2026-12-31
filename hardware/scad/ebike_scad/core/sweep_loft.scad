// =============================================================================
// ebike_scad/core/sweep_loft.scad — Bishop Sweeps, Watertight Lofts & Shells
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Winding follows OpenSCAD's CW-from-outside convention for Manifold safety.
// =============================================================================

use <config.scad>
use <math.scad>

// Filter consecutive near-duplicate points from a 3D path.
function _eb_dedup_path(pts, closed = false, eps = 1e-4) =
    let(
        n = len(pts),
        filtered = (n == 0) ? [] :
            concat(
                [pts[0]],
                [
                    for (i = [1 : n - 1])
                        if (eb_vlen(eb_vsub(pts[i], pts[i - 1])) > eps) pts[i]
                ]
            )
    )
    (closed && len(filtered) >= 2 && eb_vlen(eb_vsub(filtered[len(filtered) - 1], filtered[0])) <= eps)
        ? [for (i = [0 : len(filtered) - 2]) filtered[i]]
        : filtered;

// Unit tangent vector at every path station.
function _eb_path_tangents(pts, closed = false) =
    let(n = len(pts))
    [
        for (i = [0 : n - 1])
            closed
                ? let(
                    p_prev = pts[(i - 1 + n) % n],
                    p_next = pts[(i + 1) % n],
                    t_in   = eb_vnorm(eb_vsub(pts[i], p_prev)),
                    t_out  = eb_vnorm(eb_vsub(p_next, pts[i])),
                    tsum   = eb_vadd(t_in, t_out)
                  )
                  (eb_vlen(tsum) > 1e-6 ? eb_vnorm(tsum) : t_out)
                : (i == 0)
                    ? eb_vnorm(eb_vsub(pts[1], pts[0]))
                    : (i == n - 1)
                        ? eb_vnorm(eb_vsub(pts[n - 1], pts[n - 2]))
                        : let(
                            t_in  = eb_vnorm(eb_vsub(pts[i], pts[i - 1])),
                            t_out = eb_vnorm(eb_vsub(pts[i + 1], pts[i])),
                            tsum  = eb_vadd(t_in, t_out)
                          )
                          (eb_vlen(tsum) > 1e-6 ? eb_vnorm(tsum) : t_out)
    ];

// Parallel-transport a single Bishop frame from (n0, t0) to tangent t1.
function _eb_transport_frame(n0, t0, t1) =
    let(
        ax = eb_vcross(t0, t1),
        al = eb_vlen(ax),
        dp = max(-1, min(1, eb_vdot(t0, t1))),
        n_raw = (al > 1e-7)
                    ? eb_rot_vec(n0, eb_vscale(ax, 1 / al), acos(dp))
                    : (dp < 0 ? eb_vscale(n0, -1) : n0),
        n_proj = eb_vsub(n_raw, eb_vscale(t1, eb_vdot(n_raw, t1))),
        n1     = (eb_vlen(n_proj) > 1e-7) ? eb_vnorm(n_proj) : eb_frame_from_tangent(t1)[0],
        b1     = eb_vnorm(eb_vcross(t1, n1))
    )
    [n1, b1, t1];

// Build full sequence of rotation-minimizing Bishop frames recursively.
function _eb_bishop_frames_acc(tangents, i, prev_frame) =
    (i >= len(tangents)) ? []
                         : let(f = _eb_transport_frame(prev_frame[0], prev_frame[2], tangents[i]))
                           concat([f], _eb_bishop_frames_acc(tangents, i + 1, f));

function _eb_bishop_frames(tangents, closed = false) =
    let(
        n      = len(tangents),
        f0     = eb_frame_from_tangent(tangents[0]),
        frames = (n <= 1) ? [f0] : concat([f0], _eb_bishop_frames_acc(tangents, 1, f0))
    )
    (!closed || n < 3) ? frames :
    let(
        // Transport final frame onto start tangent to eliminate closure twist jump
        f_close = _eb_transport_frame(frames[n - 1][0], tangents[n - 1], tangents[0]),
        c_ang   = max(-1, min(1, eb_vdot(f_close[0], f0[0]))),
        s_ang   = eb_vdot(eb_vcross(f_close[0], f0[0]), tangents[0]),
        delta   = atan2(s_ang, c_ang)
    )
    [
        for (i = [0 : n - 1])
            let(
                tw = delta * i / n,
                fr = frames[i],
                nn = eb_rot_vec(fr[0], fr[2], tw),
                bb = eb_vnorm(eb_vcross(fr[2], nn))
            )
            [nn, bb, fr[2]]
    ];

// Ring centroid (average of 3D points).
function _eb_ring_centroid(ring) =
    let(m = len(ring))
    [
        eb_sum([for (p = ring) p[0]]) / m,
        eb_sum([for (p = ring) p[1]]) / m,
        eb_sum([for (p = ring) p[2]]) / m
    ];

// Signed area test along loft progression to confirm CW-from-outside winding.
function _eb_ring_is_ccw_along(ring, dir) =
    let(
        m = len(ring),
        c = _eb_ring_centroid(ring),
        acc = eb_sum([
            for (i = [0 : m - 1])
                let(
                    a = eb_vsub(ring[i], c),
                    b = eb_vsub(ring[(i + 1) % m], c)
                )
                eb_vdot(eb_vcross(a, b), dir)
        ])
    )
    acc >= 0;

// Ensure all rings share the same winding matching CCW along loft direction.
function _eb_orient_stations(stations) =
    let(
        n    = len(stations),
        c0   = _eb_ring_centroid(stations[0]),
        c1   = _eb_ring_centroid(stations[n - 1]),
        dir  = eb_vnorm(eb_vsub(c1, c0)),
        flip = !_eb_ring_is_ccw_along(stations[0], dir)
    )
    flip
        ? [for (s = stations) [for (j = [len(s) - 1 : -1 : 0]) s[j]]]
        : stations;

// Build watertight polyhedron vertex/face arrays from oriented rings.
module _eb_emit_ring_poly(rings, closed = false, caps = true) {
    n = len(rings);
    m = len(rings[0]);
    if (n >= 2 && m >= 3) {
        ring_pts = [for (i = [0 : n - 1]) for (j = [0 : m - 1]) rings[i][j]];
        seg_count = closed ? n : (n - 1);

        // Side faces (OpenSCAD CW from outside: [a, d, c], [a, c, b])
        side_faces = [
            for (i = [0 : seg_count - 1])
                let(
                    i0 = i * m,
                    i1 = ((i + 1) % n) * m
                )
                for (j = [0 : m - 1])
                    let(
                        jn = (j + 1) % m,
                        a  = i0 + j,
                        b  = i0 + jn,
                        c  = i1 + jn,
                        d  = i1 + j
                    )
                    each [[a, d, c], [a, c, b]]
        ];

        if (!closed && caps) {
            // Direct centroid fan caps keep faces strictly triangular and Manifold-safe
            c_start = _eb_ring_centroid(rings[0]);
            c_end   = _eb_ring_centroid(rings[n - 1]);
            idx_cs  = n * m;
            idx_ce  = n * m + 1;
            pts     = concat(ring_pts, [c_start, c_end]);
            start_cap = [
                for (j = [0 : m - 1])
                    let(jn = (j + 1) % m)
                    [idx_cs, j, jn]
            ];
            end_cap = [
                let(base = (n - 1) * m)
                for (j = [0 : m - 1])
                    let(jn = (j + 1) % m)
                    [idx_ce, base + jn, base + j]
            ];
            polyhedron(points = pts, faces = concat(side_faces, start_cap, end_cap), convexity = 6);
        } else {
            polyhedron(points = ring_pts, faces = side_faces, convexity = 6);
        }
    }
}

// Compute signed volume of an array of 3D rings to guard against degenerate flips.
function _eb_min_coord(vals) = min(vals);
function _eb_max_coord(vals) = max(vals);

// @module eb_sweep
// @summary Sweep a 2D closed profile along a 3D path using rotation-minimizing Bishop frames.
// @param path List of 3D points [[x,y,z], ...].
// @param profile Closed 2D polygon [[u,v], ...] (auto-oriented CCW).
// @param closed If true, close path into a seamless loop without twist jump.
// @param caps If true and not closed, cap start and end faces watertight.
// @param scale_list Optional per-station scale (scalar or [sx, sy] per point).
// @param twist_deg Total progressive twist angle along the path (degrees).
module eb_sweep(path, profile, closed = false, caps = true, scale_list = undef, twist_deg = 0) {
    clean = _eb_dedup_path(path, closed = closed);
    n     = len(clean);
    prof  = _eb_ensure_ccw(profile);
    m     = len(prof);

    if (n >= (closed ? 3 : 2) && m >= 3) {
        tangents = _eb_path_tangents(clean, closed = closed);
        frames   = _eb_bishop_frames(tangents, closed = closed);
        denom    = closed ? n : max(1, n - 1);

        rings = [
            for (i = [0 : n - 1])
                let(
                    p   = clean[i],
                    fr  = frames[i],
                    nn  = fr[0],
                    bb  = fr[1],
                    sc_raw = is_undef(scale_list) ? 1 : scale_list[min(i, len(scale_list) - 1)],
                    sx  = is_list(sc_raw) ? sc_raw[0] : sc_raw,
                    sy  = is_list(sc_raw) ? sc_raw[1] : sc_raw,
                    tw  = twist_deg * i / denom,
                    ct  = cos(tw),
                    st  = sin(tw)
                )
                [
                    for (j = [0 : m - 1])
                        let(
                            px = prof[j][0] * sx,
                            py = prof[j][1] * sy,
                            u  = px * ct - py * st,
                            v  = px * st + py * ct
                        )
                        eb_vadd(p, eb_vadd(eb_vscale(nn, u), eb_vscale(bb, v)))
                ]
        ];

        _eb_emit_ring_poly(rings, closed = closed, caps = caps);
    }
}

// @module eb_tube_between
// @summary Watertight swept cylindrical tube between 3D endpoints p1 and p2.
// @param p1 Start point [x, y, z].
// @param p2 End point [x, y, z].
// @param r Tube radius (mm).
// @param fn Optional radial tessellation count (defaults to eb_fn("tube")).
module eb_tube_between(p1, p2, r = 16, fn = undef) {
    if (eb_vlen(eb_vsub(p2, p1)) > 1e-4 && r > 0) {
        n = is_undef(fn) ? eb_fn("tube") : max(6, fn);
        eb_sweep([p1, p2], eb_profile_circle(r, n), closed = false, caps = true);
    }
}

// @module eb_curved_tube
// @summary Watertight swept tube along a 3D polyline (zero sphere-hull artifacts).
// @param pts List of 3D polyline vertices.
// @param r Tube radius (mm).
// @param closed If true, close loop seamlessly.
// @param fn Optional radial tessellation count (defaults to eb_fn("tube")).
module eb_curved_tube(pts, r = 16, closed = false, fn = undef) {
    clean = _eb_dedup_path(pts, closed = closed);
    if (len(clean) >= (closed ? 3 : 2) && r > 0) {
        n = is_undef(fn) ? eb_fn("tube") : max(6, fn);
        eb_sweep(clean, eb_profile_circle(r, n), closed = closed, caps = !closed);
    }
}

// @module eb_loft_skin
// @summary Watertight polyhedron skinning an ordered list of equal-count 3D rings.
// @param stations List of 3D point rings [ring_0, ring_1, ...].
// @param close_caps If true, cap front and rear station faces.
module eb_loft_skin(stations, close_caps = true) {
    if (len(stations) >= 2 && len(stations[0]) >= 3) {
        oriented = _eb_orient_stations(stations);
        _eb_emit_ring_poly(oriented, closed = false, caps = close_caps);
    }
}

// @function eb_station_superellipse
// @summary Build a 3D superellipse cross-section ring in the YZ plane at X = x.
// @param x Longitudinal X station coordinate (mm).
// @param hw Half-width in Y (mm).
// @param z_bot Bottom Z coordinate (mm).
// @param z_top Top Z coordinate (mm).
// @param crown Optional top crown bulge added over +Z arch (mm).
// @param groove_d Optional central bottom/top longitudinal groove depth (mm).
// @param n Number of ring vertices.
function eb_station_superellipse(x, hw, z_bot, z_top, crown = 8, groove_d = 0, n = 24) =
    let(
        m     = max(8, n),
        z_mid = (z_bot + z_top) / 2,
        hh    = max(0.5, (z_top - z_bot) / 2),
        e_y   = 0.62,
        e_z   = 0.56
    )
    [
        for (i = [0 : m - 1])
            let(
                a   = i * 360 / m,
                ca  = cos(a),
                sa  = sin(a),
                sy  = (ca == 0) ? 0 : (ca > 0 ? pow(ca, e_y) : -pow(-ca, e_y)),
                sz  = (sa == 0) ? 0 : (sa > 0 ? pow(sa, e_z) : -pow(-sa, e_z)),
                y   = hw * sy,
                cr  = (sa > 0) ? crown * pow(sa, 2) : 0,
                gr  = (groove_d > 0 && abs(ca) < 0.35)
                        ? groove_d * (1 - abs(ca) / 0.35) * (sa > 0 ? -1 : 1)
                        : 0,
                z   = z_mid + hh * sz + cr + gr
            )
            [x, y, z]
    ];

// Compute inward ring-plane normal for vertex j of a 3D ring.
function _eb_ring_vertex_inward_normal(ring, j, axis) =
    let(
        m      = len(ring),
        p_prev = ring[(j - 1 + m) % m],
        p_next = ring[(j + 1) % m],
        e_tan  = eb_vsub(p_next, p_prev),
        c      = _eb_ring_centroid(ring),
        n_cand = eb_vcross(axis, e_tan),
        n_unit = eb_vnorm(n_cand),
        // Ensure normal points inward toward ring centroid
        to_c   = eb_vsub(c, ring[j])
    )
    (eb_vdot(n_unit, to_c) >= 0) ? n_unit : eb_vscale(n_unit, -1);

// Offset a single 3D station ring inward by wall_mm / floor_t for eb_loft_shell.
function _eb_inset_station_ring(ring, axis, wall_mm, floor_t, open_top, z_global_max) =
    let(
        m      = len(ring),
        c      = _eb_ring_centroid(ring),
        zs     = [for (p = ring) p[2]],
        z_min  = _eb_min_coord(zs),
        z_max  = _eb_max_coord(zs),
        z_span = max(1.0, z_max - z_min)
    )
    [
        for (j = [0 : m - 1])
            let(
                p     = ring[j],
                n_in  = _eb_ring_vertex_inward_normal(ring, j, axis),
                to_c  = eb_vsub(c, p),
                rad   = eb_vlen(to_c),
                // Clamp inward offset to prevent self-intersection across centerline
                off   = min(wall_mm, max(0.0, rad * 0.80)),
                p_off = eb_vadd(p, eb_vscale(n_in, off)),
                // Enforce thick flat floor along bottom band
                is_bot = (p[2] - z_min) < z_span * 0.25,
                z_flr  = is_bot ? max(p_off[2], z_min + floor_t) : p_off[2],
                // Open-top cutter pushes upper roof vertices straight above outer shell
                is_top = open_top && (p[2] > z_min + z_span * 0.68) && (n_in[2] < -0.35),
                z_fin  = is_top ? (z_global_max + wall_mm + 12.0) : z_flr
            )
            [p_off[0], p_off[1], z_fin]
    ];

// @module eb_loft_shell
// @summary Watertight constant-wall hollow lofted shell from outer station rings.
// @param outer_stations List of 3D point rings defining the exterior loft.
// @param wall_mm Minimum side wall thickness (mm, asserted >= EB_MIN_WALL).
// @param floor_t Minimum bottom floor thickness (mm).
// @param open_top If true, opens the top face cleanly for tray/tub enclosures.
// @param cap_front If true, retains solid front end wall of thickness wall_mm.
// @param cap_rear If true, retains solid rear end wall of thickness wall_mm.
module eb_loft_shell(
    outer_stations,
    wall_mm   = 3.0,
    floor_t   = 3.5,
    open_top  = false,
    cap_front = true,
    cap_rear  = true
) {
    eb_assert_wall(wall_mm, "eb_loft_shell");
    n = len(outer_stations);
    if (n >= 2 && len(outer_stations[0]) >= 3) {
        outer = _eb_orient_stations(outer_stations);
        c0    = _eb_ring_centroid(outer[0]);
        cn    = _eb_ring_centroid(outer[n - 1]);
        axis  = eb_vnorm(eb_vsub(cn, c0));
        z_global_max = max([for (r = outer) for (p = r) p[2]]);

        inner_raw = [
            for (i = [0 : n - 1])
                let(
                    ax_i = (i == 0)
                               ? eb_vnorm(eb_vsub(_eb_ring_centroid(outer[1]), _eb_ring_centroid(outer[0])))
                               : (i == n - 1)
                                   ? eb_vnorm(eb_vsub(_eb_ring_centroid(outer[n - 1]), _eb_ring_centroid(outer[n - 2])))
                                   : eb_vnorm(eb_vsub(_eb_ring_centroid(outer[i + 1]), _eb_ring_centroid(outer[i - 1])))
                )
                _eb_inset_station_ring(outer[i], ax_i, wall_mm, floor_t, open_top, z_global_max)
        ];

        // Shift front/rear inner end rings along longitudinal axis for end walls or clean open cuts
        shift_front = cap_front ?  wall_mm : -2.0;
        shift_rear  = cap_rear  ? -wall_mm :  2.0;
        ax_front    = eb_vnorm(eb_vsub(_eb_ring_centroid(outer[1]), c0));
        ax_rear     = eb_vnorm(eb_vsub(cn, _eb_ring_centroid(outer[n - 2])));

        inner = [
            for (i = [0 : n - 1])
                (i == 0)
                    ? [for (p = inner_raw[0]) eb_vadd(p, eb_vscale(ax_front, shift_front))]
                    : (i == n - 1)
                        ? [for (p = inner_raw[n - 1]) eb_vadd(p, eb_vscale(ax_rear, shift_rear))]
                        : inner_raw[i]
        ];

        difference() {
            eb_loft_skin(outer, close_caps = true);
            eb_loft_skin(inner, close_caps = true);
        }
    }
}

// @module eb_helical_spring
// @summary Watertight helical coil spring swept via Bishop frames around the Z axis.
// @param coil_r Mean coil radius (mm).
// @param wire_r Wire cross-section radius (mm).
// @param length Overall spring length along Z (mm).
// @param turns Total active + end coil turns.
// @param flat_ends If true, smoothly tapers pitch at ends for flat perch seating.
// @param segs_per_turn Path samples per full 360-degree turn.
module eb_helical_spring(
    coil_r        = 22,
    wire_r        = 5.5,
    length        = 120,
    turns         = 8,
    flat_ends     = true,
    segs_per_turn = 16
) {
    total_segs = max(8, round(turns * segs_per_turn));
    usable_len = max(wire_r * 2, length - wire_r * 2);
    t_flat     = flat_ends ? min(0.14, 0.75 / max(1.5, turns)) : 0;

    // Smooth ease-in-out height mapping for ground-flat end coils
    path = [
        for (i = [0 : total_segs])
            let(
                u = i / total_segs,
                a = u * turns * 360,
                h_u = (!flat_ends || t_flat <= 0)
                        ? u
                        : (u < t_flat)
                            ? (0.5 * (u / t_flat) * (u / t_flat) * t_flat) / (1 - t_flat)
                            : (u > 1 - t_flat)
                                ? 1 - (0.5 * ((1 - u) / t_flat) * ((1 - u) / t_flat) * t_flat) / (1 - t_flat)
                                : (u - 0.5 * t_flat) / (1 - t_flat),
                z = -usable_len / 2 + h_u * usable_len
            )
            [coil_r * cos(a), coil_r * sin(a), z]
    ];

    eb_sweep(path, eb_profile_circle(wire_r, eb_fn("tube")), closed = false, caps = true);
}

// @module eb_rounded_box
// @summary Watertight rounded-corner box centered at origin.
// @param size [sx, sy, sz] outer dimensions (mm).
// @param r Vertical corner fillet radius (mm).
// @param segs Arc subdivisions per corner.
module eb_rounded_box(size, r = 4, segs = 4) {
    sx = size[0]; sy = size[1]; sz = size[2];
    rr = min(r, min(sx, sy, sz) * 0.42);
    linear_extrude(height = sz, center = true)
        polygon(eb_profile_rounded_rect(sx, sy, rr, segs));
}

// @module eb_chamfered_box
// @summary Watertight beveled/chamfered rounded box centered at origin.
// @param size [sx, sy, sz] outer dimensions (mm).
// @param bevel Top/bottom 45-degree chamfer height (mm).
// @param r Vertical corner fillet radius (mm).
// @param segs Arc subdivisions per corner.
module eb_chamfered_box(size, bevel = 3, r = 8, segs = 4) {
    sx = size[0]; sy = size[1]; sz = size[2];
    b  = min(bevel, min(sx, sy, sz) * 0.25);
    rr = min(r, min(sx, sy) * 0.42);
    hull() {
        linear_extrude(height = max(0.2, sz - 2 * b), center = true)
            polygon(eb_profile_rounded_rect(sx, sy, rr, segs));
        linear_extrude(height = sz, center = true)
            polygon(eb_profile_rounded_rect(max(1, sx - 2 * b), max(1, sy - 2 * b), max(0.5, rr - b), segs));
    }
}
