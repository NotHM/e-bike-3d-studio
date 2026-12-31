// =============================================================================
// ebike_scad/body/seats.scad — 7 Lofted Ergonomic Saddles (Local Datum Z = 0)
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// All seats authored with mounting pan bottom strictly at Z = 0, centered on Y,
// rider facing +X. Sculpted continuously with eb_loft_skin().
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <../hardware/fasteners.scad>

// Internal helper: recessed transverse stitch groove cuts across top surface.
module _eb_stitch_grooves(x_positions, z_top, width, groove_w = 4.8) {
    fn = ($eb_lod <= 0) ? 12 : 8;
    for (xp = x_positions) {
        translate([xp, 0, z_top])
            rotate([90, 0, 0])
                cylinder(d = groove_w, h = width, center = true, $fn = fn);
    }
}

// @module eb_seat_bench
// @summary Trail/scrambler bench saddle with molded ABS pan at Z = 0 and recessed transverse stitch channels.
// @param len Overall saddle length along X (mm).
// @param width Maximum cushion width along Y (mm).
// @param h Overall cushion top height above Z = 0 (mm).
// @param grooves Number of recessed transverse stitch channels.
// @anchors pan_bottom = [0, 0, 0], front_tip = [len/2, 0, h*0.75], rear_tip = [-len/2, 0, h*0.78]
// @print_ready false
module eb_seat_bench(len = 540, width = 200, h = 85, grooves = 7) {
    n  = ($eb_lod <= 0) ? 28 : (($eb_lod == 1) ? 18 : 12);
    hw = width / 2;
    hl = len / 2;

    // Molded ABS base pan strictly seated at Z = 0
    eb_color("dark_metal")
    translate([0, 0, 6])
        eb_rounded_box([len * 0.96, width * 0.84, 12], r = 24, segs = 4);

    // Sculpted dual-density foam cushion loft with recessed stitch grooves
    eb_color("cfrp")
    difference() {
        eb_loft_skin([
            eb_station_superellipse(-hl,        hw * 0.82, 10, h * 0.82, crown = 7,  n = n),
            eb_station_superellipse(-hl * 0.82, hw * 0.96, 10, h * 0.96, crown = 10, n = n),
            eb_station_superellipse(-hl * 0.35, hw,        10, h,        crown = 10, n = n),
            eb_station_superellipse( hl * 0.25, hw * 0.96, 10, h * 0.94, crown = 9,  n = n),
            eb_station_superellipse( hl * 0.78, hw * 0.86, 10, h * 0.86, crown = 8,  n = n),
            eb_station_superellipse( hl,        hw * 0.72, 12, h * 0.74, crown = 6,  n = n)
        ]);
        if (grooves > 0) {
            gx = [
                for (i = [0 : grooves - 1])
                    -hl * 0.70 + (grooves == 1 ? 0 : i * (len * 0.70) / (grooves - 1))
            ];
            _eb_stitch_grooves(gx, h + 11.5, width + 16, groove_w = 5.0);
        }
    }

    // Under-pan rubber rail bumper pads
    eb_color("tire")
    for (sy = [-hw * 0.78, hw * 0.78])
        translate([0, sy, 3])
            eb_rounded_box([len * 0.82, 22, 6], r = 3, segs = 2);
}

// @module eb_seat_cruiser_solo
// @summary Wide dished cruiser solo saddle with lumbar kick-up and recessed diagonal diamond quilting.
// @param len Overall saddle length along X (mm).
// @param width Maximum rear wing width along Y (mm).
// @param h Maximum crown height above pan bottom Z = 0 (mm).
// @anchors pan_bottom = [0, 0, 0], nose = [len/2, 0, h*0.75]
// @print_ready false
module eb_seat_cruiser_solo(len = 420, width = 280, h = 70) {
    n  = ($eb_lod <= 0) ? 32 : (($eb_lod == 1) ? 18 : 12);
    hw = width / 2;
    hl = len / 2;

    // Stamped steel base pan flush at Z = 0
    eb_color("dark_metal")
    translate([len * 0.02, 0, 5])
        eb_rounded_box([len * 0.88, width * 0.70, 10], r = 38, segs = 5);

    // Wide dished saddle with recessed diagonal diamond-quilt grooves
    eb_color("leather")
    difference() {
        eb_loft_skin([
            eb_station_superellipse(-hl,        hw * 0.68, 6,  h,        crown = 6,  n = n),
            eb_station_superellipse(-hl * 0.62, hw * 0.96, 6,  h * 0.86, crown = 8,  n = n),
            eb_station_superellipse(-hl * 0.14, hw,        6,  h * 0.74, crown = 10, n = n),
            eb_station_superellipse( hl * 0.36, hw * 0.90, 6,  h * 0.76, crown = 10, n = n),
            eb_station_superellipse( hl * 0.78, hw * 0.70, 8,  h * 0.82, crown = 8,  n = n),
            eb_station_superellipse( hl,        hw * 0.44, 12, h * 0.72, crown = 5,  n = n)
        ]);
        for (i = [-3 : 3]) {
            translate([i * (len * 0.10), 0, h * 0.89]) {
                rotate([90, 0,  34]) cylinder(d = 4.2, h = width * 0.85, center = true, $fn = 10);
                rotate([90, 0, -34]) cylinder(d = 4.2, h = width * 0.85, center = true, $fn = 10);
            }
        }
    }
}

// @module eb_seat_tractor_dished
// @summary Compound-dished tractor/bobber bucket saddle with pan bottom at Z = 0 and twin swept helical coil springs.
// @param len Overall seat length along X (mm).
// @param width Overall rear pan width along Y (mm).
// @param with_springs If true, include twin Bishop-swept helical coil springs underneath rear pan.
// @anchors pan_bottom = [0, 0, 0], front_pivot = [len*0.22, 0, -14]
// @print_ready false
module eb_seat_tractor_dished(len = 303, width = 272, with_springs = true) {
    n  = ($eb_lod <= 0) ? 32 : (($eb_lod == 1) ? 18 : 12);
    hw = width / 2;
    hl = len / 2;

    // Compound-dished sculpted tractor seat pan
    eb_color("leather")
    difference() {
        eb_loft_skin([
            eb_station_superellipse(-hl,        hw * 0.68, 22, 54, crown = 0, n = n),
            eb_station_superellipse(-hl * 0.70, hw * 0.94, 10, 40, crown = 0, n = n),
            eb_station_superellipse(-hl * 0.18, hw,         0, 30, crown = 0, n = n),
            eb_station_superellipse( hl * 0.36, hw * 0.82,  0, 26, crown = 0, n = n),
            eb_station_superellipse( hl * 0.74, hw * 0.47,  8, 30, crown = 0, n = n),
            eb_station_superellipse( hl,        hw * 0.25, 16, 32, crown = 0, n = n)
        ]);
        // Ergonomic bucket dish carved into top surface (leaves >= 8 mm shell)
        translate([-hl * 0.12, 0, 72])
            scale([len / 256, width / 295, 0.44])
                sphere(r = 128, $fn = eb_fn("fine"));
    }

    if (with_springs) {
        // Front hinge pivot bracket
        eb_color("dark_metal")
        translate([hl * 0.50, 0, -14])
            eb_rounded_box([46, 52, 28], r = 4, segs = 2);

        // Twin Bishop-swept helical coil springs with top/bottom perch plates
        for (sy = [-hw * 0.50, hw * 0.50]) {
            eb_color("billet")
            translate([-hl * 0.52, sy, -3])
                cylinder(d = 34, h = 6, center = true, $fn = eb_fn("low"));
            eb_color("chrome")
            translate([-hl * 0.52, sy, -32])
                eb_helical_spring(
                    coil_r        = 14.5,
                    wire_r        = 3.4,
                    length        = 54,
                    turns         = 5.5,
                    flat_ends     = true,
                    segs_per_turn = ($eb_lod <= 0 ? 14 : 9)
                );
            eb_color("billet")
            translate([-hl * 0.52, sy, -60])
                cylinder(d = 34, h = 6, center = true, $fn = eb_fn("low"));
        }
    }
}

// @module eb_seat_mx_tapered
// @summary Narrow tapered electric moto-cross saddle with base pan at Z = 0 and recessed traction ribs.
// @param len Overall length along X (mm).
// @param width Maximum mid-width along Y (mm).
// @param h Overall top height above Z = 0 (mm).
// @anchors pan_bottom = [0, 0, 0]
// @print_ready false
module eb_seat_mx_tapered(len = 515, width = 188, h = 60) {
    n  = ($eb_lod <= 0) ? 28 : (($eb_lod == 1) ? 18 : 12);
    hw = width / 2;
    hl = len / 2;

    eb_color("dark_metal")
    translate([0, 0, 6])
        eb_rounded_box([len * 0.90, width * 0.80, 12], r = 20, segs = 4);

    eb_color("cfrp")
    difference() {
        eb_loft_skin([
            eb_station_superellipse(-hl,        hw * 0.80, 8, h * 0.72, crown = 7,  n = n),
            eb_station_superellipse(-hl * 0.64, hw * 0.96, 8, h,        crown = 10, n = n),
            eb_station_superellipse(-hl * 0.04, hw,        8, h * 0.98, crown = 10, n = n),
            eb_station_superellipse( hl * 0.58, hw * 0.94, 8, h * 0.92, crown = 9,  n = n),
            eb_station_superellipse( hl,        hw * 0.78, 8, h * 0.84, crown = 6,  n = n)
        ]);
        _eb_stitch_grooves(
            [for (i = [0 : 5]) -hl * 0.62 + i * (len * 0.62) / 5],
            h + 10.5, width + 14, groove_w = 5.2
        );
    }
}

// @module eb_seat_mtb_perineal
// @summary Anatomically tapered MTB saddle with central perineal relief channel, Ø7.2 mm rails & CNC clamp.
// @param len Overall length along X (mm).
// @param width Rear sit-bone width along Y (mm).
// @param with_rails If true, include twin chromoly saddle rails, receiver cups & CNC billet clamp.
// @anchors pan_bottom = [0, 0, 0], clamp_center = [-len*0.036, 0, -4]
// @print_ready false
module eb_seat_mtb_perineal(len = 278, width = 152, with_rails = true) {
    n  = ($eb_lod <= 0) ? 32 : (($eb_lod == 1) ? 20 : 12);
    hw = width / 2;
    hl = len / 2;

    eb_color("cfrp")
    eb_loft_skin([
        eb_station_superellipse(-hl,        hw * 0.94, 24, 52, crown = 6, groove_d = 5.5, n = n),
        eb_station_superellipse(-hl * 0.68, hw,        18, 50, crown = 8, groove_d = 7.0, n = n),
        eb_station_superellipse(-hl * 0.25, hw * 0.82, 14, 44, crown = 8, groove_d = 7.0, n = n),
        eb_station_superellipse( hl * 0.25, hw * 0.50, 14, 42, crown = 7, groove_d = 4.5, n = n),
        eb_station_superellipse( hl * 0.68, hw * 0.34, 14, 40, crown = 6, groove_d = 2.0, n = n),
        eb_station_superellipse( hl,        hw * 0.29, 10, 34, crown = 4, groove_d = 0.0, n = n)
    ]);

    if (with_rails) {
        // Twin Ø7.2 mm chromoly saddle rails flush above Z = 0 datum
        for (sy = [-22, 22]) {
            eb_color("steel")
            translate([-hl * 0.09, sy, 3.6])
                rotate([0, 90, 0])
                    cylinder(d = 7.2, h = len * 0.60, center = true, $fn = eb_fn("low"));
            eb_color("dark_metal") {
                translate([-hl * 0.68, sy, 14])
                    eb_rounded_box([22, 14, 22], r = 3, segs = 2);
                translate([ hl * 0.52, sy, 12])
                    eb_rounded_box([22, 14, 20], r = 3, segs = 2);
            }
        }
        // CNC billet seatpost rail clamp
        eb_color("billet")
        translate([-hl * 0.07, 0, -3])
            eb_chamfered_box([44, 58, 22], bevel = 2.5, r = 5, segs = 3);
    }
}

// @module eb_seat_recumbent_shell
// @summary Continuous S-curve mesh/composite recumbent seat shell with side bolsters & neutral headrest (zero brand text).
// @param spine Optional list of [x, z, half_w] stations (defaults to local datum Z = 0 lowest point).
// @param rail_d Outer diameter of Bishop-swept perimeter aluminum side rails (mm).
// @anchors pan_bottom = [0, 0, 0]
// @print_ready false
module eb_seat_recumbent_shell(spine = undef, rail_d = 22) {
    sp = is_undef(spine) ? [
        [ 170,  22, 122],
        [  95,   6, 130],
        [   0,   0, 132],
        [-100,  12, 130],
        [-173,  57, 128],
        [-230, 140, 126],
        [-290, 260, 124],
        [-350, 380, 118],
        [-405, 477, 108]
    ] : spine;
    fn_t = eb_fn("tube");
    fn_m = eb_fn("med");

    // Continuous Bishop-swept perimeter aluminum side rails & lumbar bolsters
    for (sy = [-1, 1]) {
        rail_pts = eb_catmull_rom([for (p = sp) [p[0], sy * p[2], p[1]]], segs_per_span = 4);
        eb_color("billet")
            eb_curved_tube(rail_pts, r = rail_d / 2, fn = fn_t);

        if (len(sp) >= 5) {
            bolster_raw = [for (i = [3 : len(sp) - 1]) [sp[i][0] + 10, sy * (sp[i][2] - 8), sp[i][1] + 6]];
            eb_color("cfrp")
                eb_curved_tube(eb_catmull_rom(bolster_raw, segs_per_span = 4), r = rail_d * 0.59, fn = fn_t);
        }
    }

    // Continuous lofted composite/mesh shell connecting thigh pan to backrest seamlessly
    eb_color("gunmetal")
    for (i = [0 : len(sp) - 2]) {
        p0 = sp[i];
        p1 = sp[i + 1];
        w  = (p0[2] + p1[2]) - 12;
        hull() {
            translate([p0[0], 0, p0[1] + rail_d * 0.42])
                eb_rounded_box([22, w, 18], r = 7, segs = 3);
            translate([p1[0], 0, p1[1] + rail_d * 0.42])
                eb_rounded_box([22, w, 18], r = 7, segs = 3);
        }
    }

    // Top cross-tube & neutral contoured headrest cushion
    pt = sp[len(sp) - 1];
    eb_color("billet")
        eb_tube_between([pt[0], -(pt[2] - 6), pt[1]], [pt[0], pt[2] - 6, pt[1]], r = rail_d / 2, fn = fn_t);
    eb_color("cfrp")
    translate([pt[0] + 6, 0, pt[1] + 16])
        rotate([90, 0, 0])
            cylinder(d = 54, h = max(140, pt[2] * 1.8), center = true, $fn = fn_m);

    // Transverse mounting struts along underside
    i_low = min(len(sp) - 1, 2);
    i_mid = min(len(sp) - 1, 6);
    eb_color("dark_metal") {
        eb_tube_between([sp[i_low][0], -sp[i_low][2], sp[i_low][1] - 4], [sp[i_low][0], sp[i_low][2], sp[i_low][1] - 4], r = 10, fn = fn_t);
        eb_tube_between([sp[i_mid][0], -sp[i_mid][2], sp[i_mid][1] - 4], [sp[i_mid][0], sp[i_mid][2], sp[i_mid][1] - 4], r = 10, fn = fn_t);
    }
}

// @module eb_seat_tandem_2p
// @summary Extended stepped 2-person tandem saddle with recessed stitch channels, carrier rails at Z = 0 & lumbar backrest.
// @param rider_len Front rider section length along +X (mm).
// @param pass_len Rear passenger section length along -X (mm).
// @param step_z Passenger elevation step height (mm).
// @param back_h Rear lumbar backrest cushion height (mm).
// @param strut_half_w Lateral half-width of carrier rails and backrest struts (mm).
// @anchors pan_bottom = [0, 0, 0]
// @print_ready false
module eb_seat_tandem_2p(
    rider_len    = 260,
    pass_len     = 420,
    step_z       = 48,
    back_h       = 240,
    strut_half_w = 96
) {
    n = ($eb_lod <= 0) ? 28 : (($eb_lod == 1) ? 18 : 12);

    // Sculpted stepped two-person cushion with recessed stitch channels
    eb_color("cfrp")
    difference() {
        eb_loft_skin([
            eb_station_superellipse(-pass_len - 30, 98,  step_z, step_z + 64, crown = 9,  n = n),
            eb_station_superellipse(-pass_len + 80, 108, step_z, step_z + 78, crown = 10, n = n),
            eb_station_superellipse(-20,            108, 12,     step_z + 76, crown = 10, n = n),
            eb_station_superellipse( 80,            104, 12,     82,          crown = 10, n = n),
            eb_station_superellipse( rider_len,     84,  12,     76,          crown = 8,  n = n)
        ]);
        _eb_stitch_grooves(
            [-pass_len + 120, -pass_len + 200, -140, -60, 40, 120, 190],
            step_z + 86, 224, groove_w = 5.0
        );
    }

    // Rear contoured lumbar backrest pad & twin struts
    eb_color("cfrp")
    translate([-pass_len - 18, 0, step_z + back_h / 2 + 24])
        rotate([0, -16, 0])
            eb_chamfered_box([44, max(160, strut_half_w * 2), back_h], bevel = 8, r = 18, segs = 4);

    // Under-seat carrier rail frame (bottom resting at Z = 0) & backrest stays
    rail_len = pass_len + rider_len * 0.72;
    eb_color("dark_metal")
    for (s = [-1, 1]) {
        translate([-pass_len / 2 + rider_len * 0.25, s * strut_half_w * 0.90, 8])
            eb_rounded_box([rail_len, 20, 16], r = 4, segs = 2);
        eb_tube_between(
            [-pass_len - 4, s * strut_half_w * 0.80, 12],
            [-pass_len - 18 - back_h * 0.14, s * strut_half_w * 0.70, step_z + back_h * 0.60],
            r = 10, fn = eb_fn("tube")
        );
    }
}
