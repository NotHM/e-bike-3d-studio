// =============================================================================
// ebike_scad/hardware/bearings_joints.scad — Bearings, Slewing Rings & Hinges
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// =============================================================================

include <../core/config.scad>
use <../core/sweep_loft.scad>

// @function eb_bearing_spec
// @summary Lookup standard deep-groove ball bearing dimensions [od, id, w, n_balls].
// @param spec Bearing code ("608-2RS" | "6000-2RS" | "6004-2RS" | "6805-2RS").
function eb_bearing_spec(spec = "6004-2RS") =
    (spec == "608-2RS")  ? [22.0,  8.0,  7.0,  7] :
    (spec == "6000-2RS") ? [26.0, 10.0,  8.0,  7] :
    (spec == "6004-2RS") ? [42.0, 20.0, 12.0,  9] :
    (spec == "6805-2RS") ? [37.0, 25.0,  7.0, 13] :
    assert(false, str("eb_bearing_spec: unknown spec '", spec, "'")) [];

// @module eb_bearing_ball
// @summary Deep-groove sealed ball bearing (axis Z, centered at Z = 0).
// @param spec Standard bearing designation ("608-2RS", "6000-2RS", "6004-2RS", "6805-2RS").
// @param od Optional OD override (mm, 0 = spec).
// @param id Optional ID override (mm, 0 = spec).
// @param w Optional width override (mm, 0 = spec).
// @param ceramic If true, uses white silicon-nitride balls; else chrome steel balls.
// @param n_balls Optional ball count override (0 = spec).
module eb_bearing_ball(spec = "6004-2RS", od = 0, id = 0, w = 0, ceramic = true, n_balls = 0) {
    sp     = eb_bearing_spec(spec);
    b_od   = (od > 0) ? od : sp[0];
    b_id   = (id > 0) ? id : sp[1];
    b_w    = (w > 0)  ? w  : sp[2];
    nb     = (n_balls > 0) ? n_balls : sp[3];
    r_out  = b_od / 2;
    r_in   = b_id / 2;
    r_mid  = (r_out + r_in) / 2;
    ball_r = max(1.0, (r_out - r_in) * 0.29);
    fn     = eb_fn("med");
    lod    = is_undef($eb_lod) ? 0 : $eb_lod;

    // Outer & inner hardened steel races
    eb_color("steel") {
        linear_extrude(height = b_w, center = true)
            difference() {
                circle(r = r_out, $fn = fn);
                circle(r = r_mid + ball_r * 0.62, $fn = fn);
            }
        linear_extrude(height = b_w, center = true)
            difference() {
                circle(r = r_mid - ball_r * 0.62, $fn = fn);
                circle(r = r_in, $fn = fn);
            }
    }

    // Discrete rolling elements
    if (lod <= 0) {
        eb_color(ceramic ? "ceramic" : "chrome")
        for (i = [0 : nb - 1]) {
            a = i * 360 / nb;
            translate([r_mid * cos(a), r_mid * sin(a), 0])
                sphere(r = ball_r, $fn = 14);
        }
    }

    // Dual nitrile rubber 2RS lip seals
    eb_color("seal_blue")
    for (sz = [-1, 1]) {
        translate([0, 0, sz * (b_w / 2 - 0.85)])
            linear_extrude(height = min(1.6, b_w * 0.24), center = true)
                difference() {
                    circle(r = max(r_mid + 0.5, r_out - 2.0), $fn = fn);
                    circle(r = min(r_mid - 0.5, r_in + 2.0),  $fn = fn);
                }
    }
}

// @module eb_bearing_slewing_ru
// @summary Crossed-roller RU-style slewing ring bearing (axis Z, centered at Z = 0).
// @param r_in Inner bore radius (mm).
// @param r_out Outer rim radius (mm).
// @param height Axial thickness (mm).
// @param roller_d Crossed cylindrical roller diameter (mm).
// @param n_rollers Total alternating +45/-45 degree roller count.
// @param race_clear Radial clearance gap between inner and outer race rings (mm).
module eb_bearing_slewing_ru(
    r_in       = 186,
    r_out      = 232,
    height     = 26,
    roller_d   = 10.8,
    n_rollers  = 44,
    race_clear = 0.15
) {
    r_mid     = (r_in + r_out) / 2;
    ring_span = r_out - r_in;
    gap       = max(race_clear, roller_d * 0.22);
    fn        = eb_fn("fine");
    lod       = is_undef($eb_lod) ? 0 : $eb_lod;
    n_rol     = (lod <= 0) ? n_rollers : max(12, round(n_rollers / 2));
    n_bolts   = (lod <= 0) ? 16 : 8;
    hole_d    = max(3.4, min(6.6, ring_span * 0.14));
    r_bolt_in = r_in + (r_mid - r_in) * 0.42;
    r_bolt_ot = r_out - (r_out - r_mid) * 0.42;

    // Inner hardened race ring with mounting holes
    eb_color("dark_metal")
    difference() {
        linear_extrude(height = height, center = true)
            difference() {
                circle(r = r_mid - gap, $fn = fn);
                circle(r = r_in, $fn = fn);
            }
        if (lod <= 1) {
            for (i = [0 : n_bolts - 1]) {
                a = i * 360 / n_bolts;
                translate([r_bolt_in * cos(a), r_bolt_in * sin(a), 0])
                    cylinder(d = hole_d, h = height + 2, center = true, $fn = 10);
            }
        }
    }

    // Outer hardened race ring with mounting holes
    eb_color("gunmetal")
    difference() {
        linear_extrude(height = height, center = true)
            difference() {
                circle(r = r_out, $fn = fn);
                circle(r = r_mid + gap, $fn = fn);
            }
        if (lod <= 1) {
            for (i = [0 : n_bolts - 1]) {
                a = (i + 0.5) * 360 / n_bolts;
                translate([r_bolt_ot * cos(a), r_bolt_ot * sin(a), 0])
                    cylinder(d = hole_d, h = height + 2, center = true, $fn = 10);
            }
        }
    }

    // Crossed cylindrical rollers alternating +45 / -45 deg in raceway plane
    eb_color("chrome")
    for (i = [0 : n_rol - 1]) {
        a    = i * 360 / n_rol;
        tilt = (i % 2 == 0) ? 45 : -45;
        rotate([0, 0, a])
            translate([r_mid, 0, 0])
                rotate([0, tilt, 0])
                    cylinder(d = roller_d, h = roller_d * 1.02, center = true, $fn = (lod <= 0 ? 14 : 8));
    }

    // Dual upper/lower elastomer labyrinth seal rings
    if (lod <= 1) {
        eb_color("seal_blue")
        for (sz = [-1, 1]) {
            translate([0, 0, sz * (height / 2 - 1.1)])
                linear_extrude(height = 1.8, center = true)
                    difference() {
                        circle(r = r_mid + gap + 2.2, $fn = fn);
                        circle(r = r_mid - gap - 2.2, $fn = fn);
                    }
        }
    }
}

// @module eb_heim_joint
// @summary Spherical rod-end heim joint (eyelet axis along Z, threaded shank along +X).
// @param od Outer eyelet diameter (mm).
// @param bore_d Spherical inner bore diameter (mm).
// @param thick Eyelet housing thickness along Z (mm).
// @param shank_d Threaded shank diameter (mm).
// @param shank_len Shank length extending along +X (mm).
module eb_heim_joint(od = 22, bore_d = 10, thick = 11, shank_d = 10, shank_len = 22) {
    fn  = eb_fn("low");
    lod = is_undef($eb_lod) ? 0 : $eb_lod;

    union() {
        eb_color("steel")
        difference() {
            union() {
                cylinder(d = od, h = thick, center = true, $fn = fn);
                translate([od * 0.42 + shank_len / 2 - 2, 0, 0])
                    rotate([0, 90, 0])
                        cylinder(d = shank_d, h = shank_len, center = true, $fn = fn);
                // Jam locknut
                translate([od * 0.45 + 6, 0, 0])
                    rotate([0, 90, 0])
                        cylinder(d = shank_d * 1.65, h = 5.0, center = true, $fn = 6);
            }
            cylinder(d = bore_d, h = thick + 4, center = true, $fn = fn);
        }
        // Inner brass spherical race liner
        if (lod <= 0) {
            eb_color("brass")
            difference() {
                cylinder(d = bore_d + 3.2, h = thick + 2.0, center = true, $fn = fn);
                cylinder(d = bore_d, h = thick + 4.0, center = true, $fn = fn);
            }
        }
    }
}

// @module eb_folding_clevis
// @summary Machined twin-ear folding clevis yoke with optional quick-release lock pin.
// @param width Overall width across both ears along Y (mm).
// @param height Vertical ear height along Z (mm).
// @param depth Depth along X from base face to ear tip (mm).
// @param pin_d Pivot/lock pin bore diameter (mm).
// @param with_qr_pin If true, includes stainless pivot pin and folding cam lever.
module eb_folding_clevis(width = 32, height = 42, depth = 36, pin_d = 9, with_qr_pin = true) {
    fn    = eb_fn("low");
    ear_t = max(EB_MIN_WALL * 2, width * 0.24);
    gap_y = max(EB_HINGE_AXIAL, width - 2 * ear_t);
    pin_x = depth * 0.28;

    eb_color("billet")
    difference() {
        union() {
            // Base mounting flange (-X)
            translate([-depth * 0.36, 0, 0])
                eb_rounded_box([depth * 0.28, width, height], r = 4, segs = 2);
            // Twin clevis ears extending +X with rounded pivot boss
            for (sy = [-1, 1]) {
                translate([0, sy * (gap_y / 2 + ear_t / 2), 0]) {
                    hull() {
                        translate([-depth * 0.24, 0, 0])
                            cube([depth * 0.30, ear_t, height], center = true);
                        translate([pin_x, 0, 0])
                            rotate([90, 0, 0])
                                cylinder(d = min(height, depth * 0.65), h = ear_t, center = true, $fn = fn);
                    }
                }
            }
        }
        // Pivot pin bore through both ears
        translate([pin_x, 0, 0])
            rotate([90, 0, 0])
                cylinder(d = pin_d + EB_HINGE_RADIAL, h = width + 4, center = true, $fn = fn);
    }

    if (with_qr_pin) {
        eb_color("chrome")
        translate([pin_x, 0, 0])
            rotate([90, 0, 0])
                cylinder(d = pin_d, h = width + 10, center = true, $fn = fn);
        eb_color("candy_red")
        translate([pin_x, -(width / 2 + 7), 0])
            eb_rounded_box([32, 6, 12], r = 3, segs = 2);
    }
}

// @module eb_folding_frame_clamp
// @summary Split CNC frame folding hinge clamp with knuckle barrel & QR cam lever (tube along X).
// @param tube_d Main frame tube diameter (mm).
// @param len Clamp axial length along X (mm).
// @param flange_h Height of latch clasp ear along Z (mm).
module eb_folding_frame_clamp(tube_d = 60, len = 68, flange_h = 26) {
    r   = tube_d / 2;
    fn  = eb_fn("med");
    fnl = eb_fn("low");

    union() {
        eb_color("gunmetal") {
            // Split machined collar around main boom
            rotate([0, 90, 0])
                cylinder(d = tube_d + 14, h = len, center = true, $fn = fn);
            // Hinge knuckle barrel on +Y side
            translate([0, r + 14, 0])
                cylinder(d = 22, h = tube_d + 12, center = true, $fn = fnl);
            // Latch clasp ear on -Y side
            translate([0, -(r + 14), 0])
                eb_rounded_box([28, 22, flange_h + 12], r = 4, segs = 2);
        }
        // Stainless hinge pin
        eb_color("chrome")
        translate([0, r + 14, 0])
            cylinder(d = 10, h = tube_d + 22, center = true, $fn = 12);
        // Quick-release cam lever
        eb_color("candy_red")
        translate([-26, -(r + 22), 0])
            rotate([0, 0, 18])
                eb_rounded_box([64, 10, 14], r = 4, segs = 2);
    }
}
