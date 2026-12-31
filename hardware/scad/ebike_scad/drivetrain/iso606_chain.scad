// =============================================================================
// ebike_scad/drivetrain/iso606_chain.scad — ISO 606 Waisted-Plate Roller Chain,
//                                           Exact Center-Distance Solver &
//                                           Multi-Pulley Analytical Path Router
// =============================================================================
// Pure OpenSCAD, use-safe (zero top-level geometry), white-label.
// Relies on iso606_sprockets.scad for ISO constants and eb_iso606_rp().
// =============================================================================

include <iso606_sprockets.scad>
use <../core/math.scad>

// @module eb_iso606_plate_2d
// @summary True concave figure-8 waisted ISO 606 link plate 2D profile with pins at
//          (0, 0) and (EB_ISO_PITCH, 0), built via eb_profile_waisted_link().
// @param h Outer end-boss plate height (mm).
module eb_iso606_plate_2d(h = EB_ISO_PLATE_H_IN) {
    lod  = is_undef($eb_lod) ? 0 : $eb_lod;
    segs = (lod <= 0) ? 8 : (lod == 1 ? 5 : 4);
    translate([EB_ISO_PITCH / 2, 0])
        polygon(eb_profile_waisted_link(
            pitch       = EB_ISO_PITCH,
            h_end       = h,
            waist_ratio = 0.72,
            segs        = segs
        ));
}

// @module eb_chain_inner_link
// @summary Watertight inner roller link (pin-0 at origin, pin-1 at +EB_ISO_PITCH X).
//          Includes twin waisted inner plates, pressed bushings, and free-spinning rollers.
// @param b1 Chain inner width (mm).
// @param include_rollers If true, includes outer cylindrical rollers with axial clearance.
// @print_ready false
module eb_chain_inner_link(b1 = EB_ISO_B1_SINGLE, include_rollers = true) {
    plate_z = b1 / 2 + EB_ISO_PLATE_T / 2;
    fn      = eb_fn("low");

    for (sz = [-1, 1]) {
        translate([0, 0, sz * plate_z])
            difference() {
                linear_extrude(height = EB_ISO_PLATE_T, center = true)
                    eb_iso606_plate_2d(EB_ISO_PLATE_H_IN);
                cylinder(d = EB_ISO_PIN_D + 0.30, h = EB_ISO_PLATE_T + 1.0, center = true, $fn = fn);
                translate([EB_ISO_PITCH, 0, 0])
                    cylinder(d = EB_ISO_PIN_D + 0.30, h = EB_ISO_PLATE_T + 1.0, center = true, $fn = fn);
            }
    }

    // Twin bushings bridging inner plates + free-spinning rollers (0.16–0.20 mm axial clearance)
    for (px = [0, EB_ISO_PITCH]) {
        translate([px, 0, 0])
            difference() {
                cylinder(d = EB_ISO_BUSHING_OD, h = b1 + EB_ISO_PLATE_T * 1.9, center = true, $fn = fn);
                cylinder(d = EB_ISO_PIN_D + 0.25, h = b1 + EB_ISO_PLATE_T * 2.5, center = true, $fn = fn);
            }
        if (include_rollers) {
            translate([px, 0, 0])
                difference() {
                    cylinder(d = EB_ISO_ROLLER_D, h = b1 - 0.18, center = true, $fn = fn);
                    cylinder(d = EB_ISO_BUSHING_OD + 0.25, h = b1 + 0.5, center = true, $fn = fn);
                }
        }
    }
}

// @module eb_chain_outer_link
// @summary Watertight outer pin link (pin-0 at origin, pin-1 at +EB_ISO_PITCH X).
//          Includes twin waisted outer plates and twin hardened steel pins.
// @param b1 Chain inner width (mm).
// @print_ready false
module eb_chain_outer_link(b1 = EB_ISO_B1_SINGLE) {
    plate_z = b1 / 2 + EB_ISO_PLATE_T + EB_ISO_LINK_AXIAL_C + EB_ISO_PLATE_T / 2;
    pin_len = b1 + 2 * (EB_ISO_PLATE_T * 2 + EB_ISO_LINK_AXIAL_C) + 0.80;
    fn      = eb_fn("low");

    for (sz = [-1, 1]) {
        translate([0, 0, sz * plate_z])
            linear_extrude(height = EB_ISO_PLATE_T, center = true)
                eb_iso606_plate_2d(EB_ISO_PLATE_H_OUT);
    }

    for (px = [0, EB_ISO_PITCH]) {
        translate([px, 0, 0])
            cylinder(d = EB_ISO_PIN_D, h = pin_len, center = true, $fn = fn);
    }
}

// =============================================================================
// Exact 2-Sprocket Even-Link Center-Distance Solver
// =============================================================================

// @function eb_chain_length_2s
// @summary Exact closed-loop tangent chain length (mm) wrapping two ISO 606 sprockets.
// @param c Center-to-center distance (mm).
// @param N1 First sprocket tooth count.
// @param N2 Second sprocket tooth count.
function eb_chain_length_2s(c, N1, N2) =
    let(
        r1    = eb_iso606_rp(N1),
        r2    = eb_iso606_rp(N2),
        dr    = r1 - r2,
        c_eff = max(abs(dr) + 1e-4, c),
        alpha = asin(max(-0.9999, min(0.9999, dr / c_eff))),
        wrap1 = 180 + 2 * alpha,
        wrap2 = 180 - 2 * alpha,
        t_len = sqrt(max(0, c_eff * c_eff - dr * dr))
    )
    2 * t_len + (r1 * wrap1 + r2 * wrap2) * PI / 180;

// Analytical derivative dL/dc = 2 * sqrt(c^2 - dr^2) / c
function _eb_chain_dldc_2s(c, N1, N2) =
    let(
        r1    = eb_iso606_rp(N1),
        r2    = eb_iso606_rp(N2),
        dr    = r1 - r2,
        c_eff = max(abs(dr) + 1e-4, c)
    )
    2 * sqrt(max(1e-8, c_eff * c_eff - dr * dr)) / c_eff;

function _eb_chain_newton_2s(c, target_len, N1, N2, min_c, iters) =
    (iters <= 0) ? c :
    let(
        err  = eb_chain_length_2s(c, N1, N2) - target_len,
        grad = max(1e-4, _eb_chain_dldc_2s(c, N1, N2))
    )
    (abs(err) < 1e-9)
        ? c
        : _eb_chain_newton_2s(max(min_c, c - err / grad), target_len, N1, N2, min_c, iters - 1);

// @function eb_chain_solve_center_dist
// @summary Solve exact sprocket center distance matching the nearest even integer ISO 606
//          link count via pure-SCAD Newton-Raphson iteration.
// @param N1 First sprocket tooth count.
// @param N2 Second sprocket tooth count.
// @param approx_c Approximate desired center-to-center distance (mm).
// @param iters Maximum Newton-Raphson iterations.
// @returns [exact_c, even_links, length_err_mm] with abs(length_err_mm) < 0.001 mm.
function eb_chain_solve_center_dist(N1, N2, approx_c, iters = 40) =
    let(
        r1         = eb_iso606_rp(N1),
        r2         = eb_iso606_rp(N2),
        min_c      = abs(r1 - r2) + 0.5,
        c0         = max(min_c, approx_c),
        l0         = eb_chain_length_2s(c0, N1, N2),
        raw_links  = 2 * round(l0 / (2 * EB_ISO_PITCH)),
        min_len    = eb_chain_length_2s(min_c, N1, N2),
        even_links = (raw_links * EB_ISO_PITCH <= min_len) ? (raw_links + 2) : raw_links,
        target_len = even_links * EB_ISO_PITCH,
        exact_c    = _eb_chain_newton_2s(c0, target_len, N1, N2, min_c, max(1, iters)),
        err_mm     = eb_chain_length_2s(exact_c, N1, N2) - target_len
    )
    [exact_c, even_links, err_mm];

// =============================================================================
// Closed-Loop Two-Sprocket Exact Tangent Path Router (2D XY Plane)
// =============================================================================

// @function eb_chain_path_info_2s
// @summary Compute exact external-tangent closed-loop geometry for two sprockets.
// @param x1, y1 Center of sprocket 1 (mm).
// @param N1 Tooth count of sprocket 1.
// @param x2, y2 Center of sprocket 2 (mm).
// @param N2 Tooth count of sprocket 2.
// @returns [r1, r2, dist, baseA, a_top, a_bot, wrap1, wrap2, t_len, arc1, arc2, total_len, links_even]
function eb_chain_path_info_2s(x1, y1, N1, x2, y2, N2) =
    let(
        r1         = eb_iso606_rp(N1),
        r2         = eb_iso606_rp(N2),
        dx         = x1 - x2,
        dy         = y1 - y2,
        dist       = sqrt(dx * dx + dy * dy),
        baseA      = atan2(dy, dx),
        s          = max(-0.999, min(0.999, (r1 - r2) / max(0.01, dist))),
        alpha      = asin(s),
        // Exact external tangent outward-normal angles (p2 - p1 perpendicular to n)
        a_top      = baseA + 90 + alpha,
        a_bot      = baseA - 90 - alpha,
        wrap1      = 180 + 2 * alpha,
        wrap2      = 180 - 2 * alpha,
        t_len      = sqrt(max(0, dist * dist - (r1 - r2) * (r1 - r2))),
        arc1       = r1 * wrap1 * PI / 180,
        arc2       = r2 * wrap2 * PI / 180,
        total_len  = 2 * t_len + arc1 + arc2,
        links_even = 2 * round(total_len / (2 * EB_ISO_PITCH))
    )
    [r1, r2, dist, baseA, a_top, a_bot, wrap1, wrap2, t_len, arc1, arc2, total_len, links_even];

// @function eb_chain_sample_2s
// @summary Sample [x, y] point along the 2-sprocket closed loop at arc length u (mm).
// @param info Output tuple of eb_chain_path_info_2s().
// @param x1, y1 Center of sprocket 1 (mm).
// @param x2, y2 Center of sprocket 2 (mm).
// @param u Arc-length position (wrapped modulo total_len).
function eb_chain_sample_2s(info, x1, y1, x2, y2, u) =
    let(
        r1     = info[0], r2    = info[1],
        a_top  = info[4], a_bot = info[5],
        wrap1  = info[6], wrap2 = info[7],
        t_len  = info[8], arc1  = info[9],
        tot    = info[11],
        uu     = ((u % tot) + tot) % tot,
        p1_top = [x1 + r1 * cos(a_top), y1 + r1 * sin(a_top)],
        p2_top = [x2 + r2 * cos(a_top), y2 + r2 * sin(a_top)],
        p2_bot = [x2 + r2 * cos(a_bot), y2 + r2 * sin(a_bot)],
        p1_bot = [x1 + r1 * cos(a_bot), y1 + r1 * sin(a_bot)]
    )
    (uu < arc1) ?
        let(ang = a_bot + (uu / max(1e-6, arc1)) * wrap1)
        [x1 + r1 * cos(ang), y1 + r1 * sin(ang)]
    : (uu < arc1 + t_len) ?
        let(f = (uu - arc1) / max(1e-6, t_len))
        [p1_top[0] + f * (p2_top[0] - p1_top[0]), p1_top[1] + f * (p2_top[1] - p1_top[1])]
    : (uu < arc1 + t_len + info[10]) ?
        let(ang = a_top + ((uu - arc1 - t_len) / max(1e-6, info[10])) * wrap2)
        [x2 + r2 * cos(ang), y2 + r2 * sin(ang)]
    :
        let(f = (uu - arc1 - t_len - info[10]) / max(1e-6, t_len))
        [p2_bot[0] + f * (p1_bot[0] - p2_bot[0]), p2_bot[1] + f * (p1_bot[1] - p2_bot[1])];

// @module eb_chain_loop_2s
// @summary Render a full closed ISO 606 roller chain loop in the XY plane around two sprockets.
// @param x1, y1 Center of sprocket 1 (mm).
// @param N1 Tooth count of sprocket 1.
// @param x2, y2 Center of sprocket 2 (mm).
// @param N2 Tooth count of sprocket 2.
// @param b1 Chain inner width (mm).
// @param phase_mm Arc-length phase shift along the loop (mm).
// @print_ready false
module eb_chain_loop_2s(x1, y1, N1, x2, y2, N2, b1 = EB_ISO_B1_SINGLE, phase_mm = 0) {
    info    = eb_chain_path_info_2s(x1, y1, N1, x2, y2, N2);
    n_links = info[12];
    assert(n_links % 2 == 0, "eb_chain_loop_2s: link count must be even");
    step_u  = info[11] / n_links;
    lod     = is_undef($eb_lod) ? 0 : $eb_lod;

    for (i = [0 : n_links - 1]) {
        p0  = eb_chain_sample_2s(info, x1, y1, x2, y2, i * step_u + phase_mm);
        p1  = eb_chain_sample_2s(info, x1, y1, x2, y2, (i + 1) * step_u + phase_mm);
        ang = atan2(p1[1] - p0[1], p1[0] - p0[0]);
        translate([p0[0], p0[1], 0])
            rotate([0, 0, ang]) {
                if (i % 2 == 0)
                    eb_chain_inner_link(b1 = b1, include_rollers = (lod <= 0));
                else
                    eb_chain_outer_link(b1 = b1);
            }
    }
}

// =============================================================================
// Analytical N-Pulley CW/CCW Tangent Closed-Loop Chain Router (2D XY Plane)
// =============================================================================

function _eb_mp_tan_alpha(a, b) =
    let(
        dx  = b[0] - a[0],
        dy  = b[1] - a[1],
        d   = sqrt(dx * dx + dy * dy),
        phi = atan2(dy, dx),
        s   = max(-0.99, min(0.99, (a[3] * a[2] - b[3] * b[2]) / max(0.01, d)))
    )
    phi + asin(s);

function _eb_mp_excl_cums(segs, i = 0, acc = 0) =
    (i >= len(segs)) ? [] : concat([acc], _eb_mp_excl_cums(segs, i + 1, acc + segs[i][6]));

function _eb_mp_find_seg_excl(segs, cums, s, i = 0) =
    (i >= len(segs) - 1) ? i :
    (s <= cums[i] + segs[i][6]) ? i :
    _eb_mp_find_seg_excl(segs, cums, s, i + 1);

function _eb_mp_find_seg_incl(cums, s, i = 0) =
    (i >= len(cums) - 1) ? i :
    (s <= cums[i]) ? i :
    _eb_mp_find_seg_incl(cums, s, i + 1);

// @function eb_chain_multipulley_segments
// @summary Build alternating arc/line segment records for an N-pulley closed loop.
// @param pulleys List of [cx, cy, r, dir] where dir = -1 (CW) or +1 (CCW).
// @returns List of [type (0=arc, 1=line), p0, p1, p2, p3, p4, len].
function eb_chain_multipulley_segments(pulleys) =
    let(
        n      = len(pulleys),
        alphas = [for (i = [0 : n - 1]) _eb_mp_tan_alpha(pulleys[i], pulleys[(i + 1) % n])]
    )
    [
        for (i = [0 : n - 1])
            let(
                p     = pulleys[i],
                q     = pulleys[(i + 1) % n],
                prev  = (i - 1 + n) % n,
                a_in  = alphas[prev] - p[3] * 90,
                a_out = alphas[i] - p[3] * 90,
                sweep = (p[3] > 0) ? eb_mod360(a_out - a_in) : -eb_mod360(a_in - a_out),
                alen  = p[2] * abs(sweep) * PI / 180,
                x0    = p[0] + p[2] * cos(a_out),
                y0    = p[1] + p[2] * sin(a_out),
                q_in  = alphas[i] - q[3] * 90,
                x1    = q[0] + q[2] * cos(q_in),
                y1    = q[1] + q[2] * sin(q_in),
                llen  = sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0))
            )
            each [
                [0, p[0], p[1], p[2], a_in, sweep, alen],
                [1, x0, y0, x1, y1, alphas[i], llen]
            ]
    ];

// @function eb_chain_multipulley_length
// @summary Total closed-loop arc length (mm) across all segments.
// @param segs Segment list returned by eb_chain_multipulley_segments().
function eb_chain_multipulley_length(segs) =
    eb_sum([for (s = segs) s[6]]);

// @function eb_chain_sample_multipulley
// @summary Sample [x, y] at arc length s_raw along an N-pulley closed chain loop.
//          Accepts either exclusive prefix sums [0, s0, ...] or inclusive sums (eb_cumsum).
// @param segs Segment list from eb_chain_multipulley_segments().
// @param cums Cumulative length list (exclusive or inclusive).
// @param total Total loop length (mm).
// @param s_raw Arc-length query (wrapped modulo total).
function eb_chain_sample_multipulley(segs, cums, total, s_raw) =
    let(
        s        = ((s_raw % total) + total) % total,
        is_incl  = (len(cums) == len(segs) && abs(cums[len(cums) - 1] - total) < 1e-4 && cums[0] > 1e-6),
        idx      = is_incl ? _eb_mp_find_seg_incl(cums, s) : _eb_mp_find_seg_excl(segs, cums, s),
        seg      = segs[idx],
        seg_s0   = is_incl ? (idx == 0 ? 0 : cums[idx - 1]) : cums[idx],
        f        = (seg[6] > 1e-5) ? max(0, min(1, (s - seg_s0) / seg[6])) : 0
    )
    (seg[0] == 0) ?
        let(a = seg[4] + seg[5] * f)
        [seg[1] + seg[3] * cos(a), seg[2] + seg[3] * sin(a)]
    :
        [seg[1] + (seg[3] - seg[1]) * f, seg[2] + (seg[4] - seg[2]) * f];

// @module eb_chain_loop_multipulley
// @summary Render a full closed ISO 606 roller chain loop around an arbitrary N-pulley layout.
//          Enforces even link count and exact loop-closure phase alignment.
// @param pulleys List of [cx, cy, r, dir] where dir = -1 (CW) or +1 (CCW).
// @param b1 Chain inner width (mm).
// @param phase_mm Arc-length phase shift along the loop (mm).
// @print_ready false
module eb_chain_loop_multipulley(pulleys, b1 = EB_ISO_B1_MULTI, phase_mm = 0) {
    assert(len(pulleys) >= 2, "eb_chain_loop_multipulley: at least 2 pulleys required");
    segs    = eb_chain_multipulley_segments(pulleys);
    cums    = _eb_mp_excl_cums(segs);
    total   = eb_chain_multipulley_length(segs);
    n_links = 2 * round(total / (2 * EB_ISO_PITCH));
    assert(n_links % 2 == 0, "eb_chain_loop_multipulley: link count must be even");
    step_s  = total / n_links;
    lod     = is_undef($eb_lod) ? 0 : $eb_lod;

    for (i = [0 : n_links - 1]) {
        p0  = eb_chain_sample_multipulley(segs, cums, total, i * step_s + phase_mm);
        p1  = eb_chain_sample_multipulley(segs, cums, total, (i + 1) * step_s + phase_mm);
        ang = atan2(p1[1] - p0[1], p1[0] - p0[0]);
        translate([p0[0], p0[1], 0])
            rotate([0, 0, ang]) {
                if (i % 2 == 0)
                    eb_chain_inner_link(b1 = b1, include_rollers = (lod <= 0));
                else
                    eb_chain_outer_link(b1 = b1);
            }
    }
}
