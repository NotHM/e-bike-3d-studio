// =============================================================================
// ebike_scad/body/fenders_racks.scad — Crowned Swept Mudguards, Stays, Cargo
//                                      Racks, PALS/MOLLE Panels & Folding Backrest
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Canonical frame: mm, +X forward, +Y left (brake disc side), +Z up, ground Z=0.
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <../hardware/fasteners.scad>
use <../hardware/bearings_joints.scad>

// @module eb_fender_crowned
// @summary Bishop-swept crowned U-profile mudguard centered at origin in XZ plane (width along Y).
// @param wheel_r Outer tire radius (mm).
// @param tire_hw Half-width of tire cross-section (mm); overall fender width = 2*tire_hw + 14.
// @param radial_gap Minimum radial clearance from tire OD to inner fender skirt (mm, asserted >= EB_FENDER_MIN_GAP).
// @param start_deg Starting sweep angle in XZ plane from +X toward +Z (deg).
// @param end_deg Ending sweep angle in XZ plane from +X toward +Z (deg).
// @param crown_h Crown arch rise above skirt edges (mm).
// @param wall Radial shell thickness (mm, asserted >= EB_MIN_WALL).
// @anchors wheel_center = [0, 0, 0], inner_r = wheel_r + radial_gap
// @print_ready false
module eb_fender_crowned(
    wheel_r    = 330,
    tire_hw    = 65,
    radial_gap = 15,
    start_deg  = 35,
    end_deg    = 145,
    crown_h    = 12,
    wall       = 3.5
) {
    eb_assert_clearance(radial_gap, EB_FENDER_MIN_GAP, "fender_radial_gap");
    eb_assert_wall(wall, "eb_fender_crowned");

    segs  = ($eb_lod <= 0) ? 28 : (($eb_lod == 1) ? 18 : 12);
    width = tire_hw * 2 + 14;
    r_ref = wheel_r + radial_gap + wall;

    // Sample sweep arc in XZ plane around wheel center [0, 0, 0]
    path = [
        for (i = [0 : segs])
            let(a = start_deg + (end_deg - start_deg) * i / segs)
            [r_ref * cos(a), 0, r_ref * sin(a)]
    ];

    // Check initial Bishop frame normal direction so crown ALWAYS arches radially outward
    t0   = eb_vnorm(eb_vsub(path[1], path[0]));
    f0   = eb_frame_from_tangent(t0);
    rad0 = eb_vnorm(path[0]);
    sgn  = (eb_vdot(f0[0], rad0) >= 0) ? 1 : -1;

    raw_prof = eb_profile_fender_crown(
        width   = width,
        crown_h = crown_h,
        wall    = wall,
        n       = ($eb_lod <= 0) ? 18 : 12
    );
    // Map profile Y (crown) -> Bishop normal (radial outward), profile X (width) -> Bishop binormal (Y)
    oriented_prof = [for (p = raw_prof) [sgn * p[1], p[0]]];

    eb_color("cfrp")
        eb_sweep(path, oriented_prof, closed = false, caps = true);
}

// @module eb_fender_stays
// @summary Outboard-bowed tubular mudguard stay strut between axle boss and fender mount with billet tabs.
// @param axle_p Axle-side mounting coordinate [x, y, z].
// @param fender_p Fender-side mounting coordinate [x, y, z].
// @param bow_out_mm Lateral outboard bow clearance away from tire sidewall (mm).
// @param r Stay tube radius (mm).
// @param with_tabs If true, add machined mounting eyelet tabs and M5 bolts at both ends.
// @anchors axle_mount = axle_p, fender_mount = fender_p
// @print_ready false
module eb_fender_stays(axle_p, fender_p, bow_out_mm = 22, r = 4.5, with_tabs = true) {
    sy  = (axle_p[1] > 0 || (axle_p[1] == 0 && fender_p[1] >= 0)) ? 1 : -1;
    p1  = eb_vadd(eb_vlerp(axle_p, fender_p, 0.30), [0, sy * bow_out_mm * 0.85, 0]);
    p2  = eb_vadd(eb_vlerp(axle_p, fender_p, 0.72), [0, sy * bow_out_mm, 0]);
    pts = eb_catmull_rom([axle_p, p1, p2, fender_p], segs_per_span = 5);

    eb_color("steel")
        eb_curved_tube(pts, r = r, fn = eb_fn("tube"));

    if (with_tabs) {
        eb_color("billet")
        for (ep = [axle_p, fender_p]) {
            translate(ep)
                rotate([90, 0, 0])
                    cylinder(d = r * 3.8, h = 6, center = true, $fn = eb_fn("low"));
        }
        for (ep = [axle_p, fender_p]) {
            translate(eb_vadd(ep, [0, sy * 3.2, 0]))
                rotate([-sy * 90, 0, 0])
                    eb_bolt_button(size = "M5", shank_len = 10);
        }
    }
}

// @module eb_cargo_rack
// @summary Rear tubular cargo rack deck centered at Z = 0 with optional laser-cut strap slots and 4 support legs.
// @param size [len_x, width_y, thick_z] deck plate dimensions (mm).
// @param tube_r Perimeter rail & support leg tube radius (mm).
// @param leg_h Vertical drop of support legs below rack underside (mm).
// @param slots If true, machine bungee/strap slots into deck plate.
// @anchors deck_top = [0, 0, size[2]/2], foot_fl/fr/rl/rr at Z = -leg_h
// @print_ready false
module eb_cargo_rack(size = [320, 220, 14], tube_r = 8, leg_h = 140, slots = true) {
    lx = size[0];
    wy = size[1];
    tz = size[2];
    rx = lx / 2;
    ry = wy / 2;
    fn_t = eb_fn("tube");

    // Slotted aluminum deck plate
    eb_color("dark_metal")
    difference() {
        eb_chamfered_box([lx - tube_r * 1.4, wy - tube_r * 1.4, tz * 0.55], bevel = 1.5, r = 16, segs = 3);
        if (slots) {
            for (sx = [-lx * 0.30, 0, lx * 0.30]) {
                for (sy = [-wy * 0.25, wy * 0.25]) {
                    translate([sx, sy, 0])
                        linear_extrude(height = tz + 4, center = true)
                            polygon(eb_profile_slot(0, 0, lx * 0.20, 14, segs = 5));
                }
            }
        }
    }

    // Closed Bishop-swept perimeter guard rail
    perim = eb_profile_rounded_rect(lx, wy, r = 24, segs = 4);
    rail_path = [for (p = perim) [p[0], p[1], tz * 0.22]];
    eb_color("gunmetal")
        eb_curved_tube(rail_path, r = tube_r, closed = true, fn = fn_t);

    // Subtle transverse tie bars under deck
    for (sx = [-lx * 0.28, lx * 0.28])
        eb_color("gunmetal")
            eb_tube_between([sx, -ry + 4, -tz * 0.22], [sx, ry - 4, -tz * 0.22], r = tube_r * 0.72, fn = fn_t);

    // 4 swept support legs down to mounting feet at Z = -leg_h
    for (sx = [-1, 1]) {
        for (sy = [-1, 1]) {
            top_p = [sx * (rx - 28), sy * (ry - 18), 0];
            mid_p = [sx * (rx - 36), sy * (ry - 12), -leg_h * 0.52];
            bot_p = [sx * (rx - 44), sy * (ry - 24), -leg_h];
            eb_color("gunmetal")
                eb_curved_tube(eb_catmull_rom([top_p, mid_p, bot_p], segs_per_span = 4), r = tube_r * 0.82, fn = fn_t);
            eb_color("billet")
            translate(bot_p)
            difference() {
                eb_chamfered_box([28, 12, 22], bevel = 2, r = 4, segs = 2);
                rotate([90, 0, 0])
                    cylinder(d = 6.4, h = 16, center = true, $fn = eb_fn("low"));
            }
        }
    }

    // Rear taillight mounting bracket plate (-X)
    eb_color("dark_metal")
    translate([-rx - 10, 0, -4])
        eb_chamfered_box([18, 96, 26], bevel = 2, r = 4, segs = 2);
}

// @module eb_molle_panel
// @summary Laser-cut PALS/MOLLE slotted backplate with 3D arched webbing loops and contrast bar-tacks (rear face normal -X).
// @param rows Number of horizontal webbing rows.
// @param cols Number of webbing loop columns per row.
// @param pitch_y Horizontal center-to-center loop pitch (mm).
// @param pitch_z Vertical row-to-row pitch (mm).
// @param with_webbing If true, generate genuine 3D raised arched webbing straps.
// @param with_bartacks If true, add contrast crimson bar-tack stitch bands.
// @anchors center = [0, 0, 0], back_face_normal = [-1, 0, 0]
// @print_ready true
module eb_molle_panel(
    rows          = 6,
    cols          = 4,
    pitch_y       = 38.7,
    pitch_z       = 70,
    with_webbing  = true,
    with_bartacks = true
) {
    panel_y = cols * pitch_y + 13.2;
    panel_z = max(60, (rows - 1) * pitch_z + 90);
    y0 = -((cols - 1) * pitch_y) / 2;
    z0 = -((rows - 1) * pitch_z) / 2;
    fn_t = eb_fn("tube");

    // Laser-cut anodized gunmetal PALS/MOLLE slotted backplate
    eb_color("gunmetal")
    difference() {
        eb_rounded_box([8, panel_y, panel_z], r = 4, segs = 2);
        for (r = [0 : rows - 1]) {
            for (c = [0 : cols - 1]) {
                translate([0, y0 + c * pitch_y, z0 + r * pitch_z])
                    cube([14, max(12, pitch_y - 11.7), 22], center = true);
            }
        }
    }

    // 3D raised arched webbing loops + bar-tacks
    if (with_webbing) {
        for (r = [0 : rows - 1]) {
            rz = z0 + r * pitch_z;
            // Continuous backing webbing band
            eb_color("anode")
                translate([-5.5, 0, rz])
                    cube([3, panel_y, 24], center = true);
            // Individual 3D arched MOLLE loops per column
            eb_color("cfrp")
            for (c = [0 : cols - 1]) {
                yc = y0 + c * pitch_y;
                hw = pitch_y * 0.42;
                translate([-7.0, yc, rz]) {
                    loop_path = [
                        [0, -hw, 0],
                        [-6.5, -hw * 0.65, 0],
                        [-8.0,  0, 0],
                        [-6.5,  hw * 0.65, 0],
                        [0,  hw, 0]
                    ];
                    eb_sweep(loop_path, eb_profile_rounded_rect(4.2, 23, r = 1.2, segs = 2), caps = true);
                }
            }
            // Bar-tack stitches between every column loop
            if (with_bartacks) {
                eb_color("candy_red")
                for (b = [0 : cols]) {
                    yb = y0 - pitch_y / 2 + b * pitch_y;
                    translate([-9.2, yb, rz])
                        eb_rounded_box([11, 5.2, 25], r = 1.0, segs = 2);
                }
            }
        }
    }
}

// @module eb_folding_backrest
// @summary Handlebar-height chopper sissy-bar backrest with CNC billet folding clevises, QR pins, quilted pad & optional 3D MOLLE panel driven by $eb_open.
// @param height Vertical upright arch height above hinge pivot (mm).
// @param width Center-to-center width between tubular uprights (mm).
// @param rake_deg Rearward tilt angle of backrest pad (deg).
// @param fold_angle_deg Forward fold sweep when open_ratio = 1 (deg).
// @param open_ratio Optional override for $eb_open [0=upright, 1=folded].
// @param molle If true, include rear PALS/MOLLE panel and side webbing loops.
// @anchors hinge_pivot = [0, 0, 0] (axis along Y), top_arch = [-height*tan(rake_deg), 0, height]
// @print_ready false
module eb_folding_backrest(
    height         = 525,
    width          = 184,
    rake_deg       = 12.8,
    fold_angle_deg = 96,
    open_ratio     = undef,
    molle          = true
) {
    op   = is_undef(open_ratio) ? $eb_open : open_ratio;
    hw   = width / 2;
    dx_t = height * tan(rake_deg);
    fn_t = eb_fn("tube");

    // Stationary CNC billet folding hinge clevises + stainless pivot shaft
    for (s = [-1, 1]) {
        translate([0, s * hw, 0])
            rotate([0, -90, 0])
                eb_folding_clevis(width = 32, height = 42, depth = 36, pin_d = 9, with_qr_pin = true);
    }
    eb_color("chrome")
        eb_tube_between([0, -(hw + 22), 0], [0, hw + 22, 0], r = 8.5, fn = fn_t);

    // Folding upright arch group pivoting cleanly around Y axis through [0, 0, 0]
    rotate([0, fold_angle_deg * op, 0]) {
        arch_pts = [
            [0, -hw, 0],
            [-dx_t * 0.30, -hw, height * 0.28],
            [-dx_t * 0.65, -hw, height * 0.64],
            [-dx_t * 0.85, -hw * 0.98, height * 0.86],
            [-dx_t * 0.95, -hw * 0.52, height * 0.97],
            [-dx_t,         0,         height],
            [-dx_t * 0.95,  hw * 0.52, height * 0.97],
            [-dx_t * 0.85,  hw * 0.98, height * 0.86],
            [-dx_t * 0.65,  hw, height * 0.64],
            [-dx_t * 0.30,  hw, height * 0.28],
            [0,  hw, 0]
        ];
        eb_color("dark_metal")
            eb_curved_tube(eb_catmull_rom(arch_pts, segs_per_span = 4), r = 13, fn = fn_t);

        // 3 horizontal structural tie bars
        for (f = [0.08, 0.44, 0.80]) {
            eb_color("dark_metal")
                eb_tube_between([-dx_t * f, -hw + 4, height * f], [-dx_t * f, hw - 4, height * f], r = 9, fn = fn_t);
        }

        // Coplanar raked backrest cushion + rear PALS/MOLLE slotted panel
        pad_z = height * 0.45;
        pad_x = -dx_t * 0.46;
        translate([pad_x, 0, pad_z])
        rotate([0, -rake_deg, 0]) {
            // Rider-facing diamond-quilted cushion (+X)
            eb_color("cfrp")
            translate([22, 0, 0])
                eb_chamfered_box([36, max(120, width - 18), max(220, height * 0.78)], bevel = 7, r = 16, segs = 3);
            // Contrast accent trim surround (overlaps MOLLE backplate cleanly)
            eb_color("candy_red")
            translate([4, 0, 0])
                eb_chamfered_box([16, max(128, width - 10), max(230, height * 0.80)], bevel = 3, r = 14, segs = 3);

            // Rear PALS/MOLLE panel (-X) + side webbing loops
            if (molle) {
                translate([-6, 0, 0])
                    eb_molle_panel(rows = 6, cols = 4, pitch_y = 38.7, pitch_z = 70, with_webbing = true, with_bartacks = true);
                for (s = [-1, 1]) {
                    y_edge = s * (hw + 2);
                    for (r = [0 : 3]) {
                        rz = -140 + r * 95;
                        eb_color("cfrp")
                        translate([-6, y_edge + s * 9, rz])
                            eb_rounded_box([26, 5, 26], r = 1.5, segs = 2);
                        eb_color("candy_red")
                        for (dz = [-15, 15])
                            translate([-6, y_edge + s * 2.5, rz + dz])
                                cube([22, 16, 10], center = true);
                    }
                }
            }
        }
    }
}
