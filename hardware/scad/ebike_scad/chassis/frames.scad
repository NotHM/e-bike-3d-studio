// =============================================================================
// ebike_scad/chassis/frames.scad — Structural Tubes, Headtubes, Swingarms & Stands
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Canonical frame: mm, +X forward, +Y left (brake disc side), +Z up, ground Z=0.
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <../hardware/fasteners.scad>
use <../hardware/billet_plates.scad>

// @module eb_frame_tube
// @summary Bishop-swept smooth structural frame tube with circular or custom 2D profile.
// @param pts List of 3D path vertices [[x,y,z], ...].
// @param r Outer tube radius (mm) used when profile is undef.
// @param profile Optional closed 2D cross-section polygon (CCW, centered).
// @param closed If true, close path into a seamless twist-free loop.
// @param smooth If true, interpolate sparse control points via Catmull-Rom spline.
// @param segs_per_span Spline subdivisions per segment when smooth is true.
// @anchors path start = pts[0], path end = pts[len(pts)-1]
// @print_ready false
module eb_frame_tube(pts, r = 16, profile = undef, closed = false, smooth = false, segs_per_span = 6) {
    path = (smooth && !closed && len(pts) >= 3)
        ? eb_catmull_rom(pts, segs_per_span = segs_per_span)
        : pts;
    fn = eb_fn("tube");

    if (len(path) >= (closed ? 3 : 2)) {
        eb_color("dark_metal")
        if (is_undef(profile)) {
            eb_curved_tube(path, r = r, closed = closed, fn = fn);
        } else {
            eb_sweep(path, profile, closed = closed, caps = !closed);
        }
    }
}

// @module eb_headtube
// @summary Machined steering headtube with stepped bearing cups oriented between p_bot and p_top.
// @param p_top Upper headset bearing cup center [x, y, z].
// @param p_bot Lower headset bearing cup center [x, y, z].
// @param od Main headtube outer diameter (mm).
// @param id Inner steerer bore diameter (mm).
// @anchors top_cup = p_top, bottom_cup = p_bot, center = lerp(p_bot, p_top, 0.5)
// @print_ready false
module eb_headtube(p_top, p_bot, od = 56, id = 36) {
    eb_assert_wall((od - id) / 2, "eb_headtube wall");
    v   = eb_vsub(p_top, p_bot);
    h   = max(20, eb_vlen(v));
    mid = eb_vlerp(p_bot, p_top, 0.5);
    vn  = eb_vnorm(v);
    ax  = eb_vcross([0, 0, 1], vn);
    ang = acos(max(-1, min(1, eb_vdot([0, 0, 1], vn))));
    fn  = eb_fn("med");

    translate(mid)
    rotate(a = ang, v = (eb_vlen(ax) > 1e-5 ? ax : [1, 0, 0]))
    difference() {
        union() {
            // Main welded headtube barrel
            eb_color("dark_metal")
                cylinder(d = od, h = h, center = true, $fn = fn);
            // Stepped weld-ring collars near top and bottom
            eb_color("gunmetal")
            for (sz = [-1, 1]) {
                translate([0, 0, sz * (h / 2 - 14)])
                    cylinder(d1 = od + (sz < 0 ? 5 : 0), d2 = od + (sz > 0 ? 5 : 0), h = 8, center = true, $fn = fn);
            }
            // Pressed CNC headset bearing cups with chamfered lip
            eb_color("billet")
            for (sz = [-1, 1]) {
                translate([0, 0, sz * (h / 2 - 6)])
                    cylinder(d = od + 8, h = 12, center = true, $fn = fn);
                translate([0, 0, sz * (h / 2 + 2.5)])
                    cylinder(d1 = od + (sz > 0 ? 6 : 2), d2 = od + (sz < 0 ? 6 : 2), h = 5, center = true, $fn = fn);
            }
        }
        // Central steerer bore
        cylinder(d = id, h = h + 16, center = true, $fn = fn);
    }
}

// @module eb_swingarm
// @summary Symmetric double-sided bowed rear swingarm with pivot sleeve, braces and optional dropouts.
// @param pivot_p Swingarm pivot axis center [x, y, z] (typically [px, 0, pz]).
// @param axle_x Rear axle X coordinate (mm).
// @param axle_z Rear axle Z coordinate (mm).
// @param half_width Lateral half-width at rear axle Y = +/-half_width (mm).
// @param bow_out_mm Additional outboard clearance bow near tire mid-span (mm).
// @param tube_r Main arm tube radius (mm).
// @param with_dropouts If true, add forged eb_axle_dropout blocks at both axle ends.
// @anchors pivot = pivot_p, axle_l = [axle_x, half_width, axle_z], axle_r = [axle_x, -half_width, axle_z]
// @print_ready false
module eb_swingarm(
    pivot_p,
    axle_x,
    axle_z,
    half_width    = 102,
    bow_out_mm    = 16,
    tube_r        = 14,
    with_dropouts = true
) {
    px = pivot_p[0];
    py = pivot_p[1];
    pz = pivot_p[2];
    dx = axle_x - px;
    dz = axle_z - pz;
    fn = eb_fn("tube");
    fn_m = eb_fn("med");

    // Inner pivot spacing narrower than outer rear axle dropouts
    y_piv = max(tube_r * 1.8, min(half_width * 0.68, 66));

    // Transverse CNC pivot sleeve & end bolts
    eb_color("gunmetal")
    translate([px, py, pz])
    rotate([90, 0, 0])
        cylinder(d = tube_r * 2.5, h = y_piv * 2 + tube_r * 1.2, center = true, $fn = fn_m);

    eb_color("billet")
    for (s = [-1, 1]) {
        translate([px, py + s * (y_piv + tube_r * 0.8), pz])
            rotate([90, 0, 0])
                cylinder(d = tube_r * 2.8, h = 10, center = true, $fn = fn_m);
        translate([px, py + s * (y_piv + tube_r * 1.1), pz])
            rotate([-s * 90, 0, 0])
                eb_bolt_shcs(size = "M8", shank_len = 14);
    }

    // Cross-bridge gusset ahead of rear tire envelope
    br_x = px + dx * 0.24;
    br_z = pz + dz * 0.24;
    br_y = y_piv + (half_width - y_piv) * 0.45 + bow_out_mm * 0.45;
    eb_color("dark_metal")
    eb_tube_between([br_x, py - br_y, br_z], [br_x, py + br_y, br_z], r = tube_r * 0.78, fn = fn);

    // Left and right bowed lower stays + upper truss stays
    for (s = [-1, 1]) {
        p0 = [px, py + s * y_piv, pz];
        p1 = [px + dx * 0.24, py + s * br_y, pz + dz * 0.24];
        p2 = [px + dx * 0.58, py + s * (half_width + bow_out_mm), pz + dz * 0.58];
        p3 = [axle_x, py + s * half_width, axle_z];

        eb_color("dark_metal") {
            eb_curved_tube(eb_catmull_rom([p0, p1, p2, p3], segs_per_span = 5), r = tube_r, fn = fn);

            // Upper triangulation stay for vertical stiffness
            u0 = [px, py + s * y_piv, pz + tube_r * 1.9];
            u1 = [px + dx * 0.45, py + s * (half_width + bow_out_mm * 0.75), pz + dz * 0.55 + tube_r * 2.2];
            u2 = [axle_x, py + s * half_width, axle_z + tube_r * 1.2];
            eb_curved_tube(eb_catmull_rom([u0, u1, u2], segs_per_span = 4), r = tube_r * 0.62, fn = fn);

            // Vertical gusset strut tying lower & upper stays near pivot end
            eb_tube_between(p0, u0, r = tube_r * 0.75, fn = fn);
        }

        // Optional forged axle dropout plates
        if (with_dropouts) {
            translate([axle_x, py + s * half_width, axle_z])
                eb_axle_dropout(w = max(54, tube_r * 4.2), h = max(46, tube_r * 3.6), t = max(12, tube_r * 0.95));
        }
    }
}

// @module eb_kickstand
// @summary Side kickstand with frame mounting tab, pivot boss, return spring and foot pad strictly grounded at Z = 0.000.
// @param p_mount Upper frame attachment point [x, y, z].
// @param p_foot Ground contact center [x, y, z] (foot pad always clamped to Z = 0.000 bottom).
// @anchors mount = p_mount, foot_ground = [p_foot[0], p_foot[1], 0]
// @print_ready false
module eb_kickstand(p_mount, p_foot) {
    fx = p_foot[0];
    fy = p_foot[1];
    foot_h = 10;
    leg_end = [fx, fy, foot_h * 0.65];
    fn = eb_fn("low");
    fn_t = eb_fn("tube");

    // Mounting bracket plate + pivot bolt boss
    eb_color("billet")
    translate(p_mount) {
        eb_chamfered_box([42, 14, 34], bevel = 2.5, r = 5, segs = 2);
        translate([0, (fy >= p_mount[1] ? 10 : -10), -6])
            rotate([90, 0, 0])
                cylinder(d = 22, h = 14, center = true, $fn = fn);
    }

    eb_color("steel")
    translate([p_mount[0], p_mount[1] + (fy >= p_mount[1] ? 17 : -17), p_mount[2] - 6])
        rotate([(fy >= p_mount[1] ? -90 : 90), 0, 0])
            eb_bolt_shcs(size = "M6", shank_len = 14);

    // Tapered leg shaft from pivot boss down to foot pad
    leg_start = [p_mount[0], p_mount[1] + (fy >= p_mount[1] ? 10 : -10), p_mount[2] - 6];
    eb_color("dark_metal")
        eb_sweep([leg_start, leg_end], eb_profile_circle(11, fn_t), scale_list = [1.0, 0.78], caps = true);

    // Compact return spring parallel to upper leg
    v_leg = eb_vsub(leg_end, leg_start);
    l_leg = eb_vlen(v_leg);
    if (l_leg > 90) {
        vn  = eb_vnorm(v_leg);
        sp_p0 = eb_vadd(leg_start, [0, 0, 14]);
        sp_p1 = eb_vadd(eb_vlerp(leg_start, leg_end, 0.36), [0, 0, 10]);
        sp_mid = eb_vlerp(sp_p0, sp_p1, 0.5);
        sp_v   = eb_vsub(sp_p1, sp_p0);
        sp_l   = eb_vlen(sp_v);
        sp_ax  = eb_vcross([0, 0, 1], eb_vnorm(sp_v));
        sp_ang = acos(max(-1, min(1, eb_vdot([0, 0, 1], eb_vnorm(sp_v)))));
        eb_color("steel")
        translate(sp_mid)
            rotate(a = sp_ang, v = (eb_vlen(sp_ax) > 1e-5 ? sp_ax : [1, 0, 0]))
                eb_helical_spring(coil_r = 5.5, wire_r = 1.4, length = sp_l, turns = 7, flat_ends = true, segs_per_turn = 10);
    }

    // Wide anti-sink foot pad strictly grounded at Z = 0.000 (bottom face flush at Z = 0)
    eb_color("tire")
    translate([fx, fy, foot_h / 2])
        eb_chamfered_box([50, 38, foot_h], bevel = 2.0, r = 7, segs = 3);
}
