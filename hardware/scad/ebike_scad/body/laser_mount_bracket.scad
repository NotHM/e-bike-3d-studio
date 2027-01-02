// =============================================================================
// ebike_scad/body/laser_mount_bracket.scad — Universal 50 mm Rack & Aero/D-Post
//                                            Mount Bracket for 3-ft Laser Pod
// =============================================================================
// Pure OpenSCAD, zero external dependencies outside ebike_scad, use-safe.
// Canonical frame: mm, +X forward, +Y left, +Z up.
// Prints flat on Z = 0 inside 120 x 80 mm (fits 220 x 220 mm FDM bed easily).
//
// Key specs (Sparky v8 Wave 1B / Pillar 5):
//   - Standard European rear-rack/lamp bolt pattern: 2 x M5 @ 50.0 mm spacing
//   - Slotted M5 holes (+/-2.0 mm horizontal tolerance) + pod center M5 boss
//   - Snap-in curved/D-section/aero seatpost cradle (25.4..35.0 mm) with twin
//     18 mm elastomer strap hooks & 2.5 mm TPU pad recess
//   - Aero Kammback flat-tail adapter shim (direct fit for road_aero_13 tower)
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <../hardware/fasteners.scad>

EB_MOUNT_RACK_PITCH = 50.0;  // Standard European 2-hole rear light spacing (mm)
EB_MOUNT_SLIP       = 0.20;

// @module eb_laser_rack_backplate
// @summary Universal 2x M5 @ 50 mm European rear-rack backplate with anti-rotation pins for laser pod.
module eb_laser_rack_backplate(slip = EB_MOUNT_SLIP) {
    fn_l    = eb_fn("low");
    fn_m    = eb_fn("med");
    plate_w = 66.0;
    plate_h = 26.0;
    plate_t = 6.0;

    eb_color("dark_metal")
    difference() {
        union() {
            eb_chamfered_box([plate_t, plate_w, plate_h], bevel = 1.0, r = 4.0, segs = 3);
            // Central boss cradling laser pod M5 rear collar
            translate([-plate_t / 2 - 1.2, 0, 0])
            rotate([0, 90, 0])
                cylinder(d = 14.0, h = 2.6, center = true, $fn = fn_m);
            // Twin anti-rotation registration pins engaging laser_lane_3ft_pod front shell (Z = +/-9 mm)
            for (sz = [-1, 1]) {
                translate([-plate_t / 2 - 1.4, 0, sz * 9.0])
                rotate([0, 90, 0])
                    cylinder(d = 3.0, h = 3.0, center = true, $fn = fn_l);
            }
        }

        // Standard 2x M5 @ 50 mm slotted mounting holes (+/-2 mm rack pitch tolerance)
        for (sy = [-1, 1]) {
            hull() {
                for (dy = [-2.0, 2.0]) {
                    translate([0, sy * (EB_MOUNT_RACK_PITCH / 2) + dy, 0])
                    rotate([0, 90, 0])
                        cylinder(d = 5.5, h = plate_t + 6.0, center = true, $fn = fn_l);
                }
            }
            // Counterbore for M5 socket head on aft (-X) face
            hull() {
                for (dy = [-2.0, 2.0]) {
                    translate([-plate_t / 2 + 1.6, sy * (EB_MOUNT_RACK_PITCH / 2) + dy, 0])
                    rotate([0, 90, 0])
                        cylinder(d = 9.5, h = 3.8, center = true, $fn = fn_l);
                }
            }
        }

        // Central M5 pass-through bore clamping bracket to pod
        rotate([0, 90, 0])
            cylinder(d = 5.5 + slip * 0.5, h = plate_t + 8.0, center = true, $fn = fn_l);
    }
}

// @module eb_laser_seatpost_cradle
// @summary Snap-in D-shaped / round / aero seatpost clamp adapter (25.4..35.0 mm) with elastomer strap wings.
// @param post_d Nominal seatpost diameter to saddle against (mm, default 31.6).
// @param post_shape "round_d" | "kammback_aero".
module eb_laser_seatpost_cradle(post_d = 31.6, post_shape = "round_d") {
    fn_m     = eb_fn("med");
    fn_l     = eb_fn("low");
    cradle_w = 42.0;
    cradle_h = 30.0;
    cradle_d = 16.0;

    eb_color("cfrp")
    difference() {
        union() {
            // Main saddle body
            eb_chamfered_box([cradle_d, cradle_w, cradle_h], bevel = 1.4, r = 4.0, segs = 3);

            // Twin angled side retention wings hooking standard 15-20 mm silicone aero strap
            for (sy = [-1, 1]) {
                translate([1.5, sy * (cradle_w / 2 + 3.2), 0])
                rotate([0, 0, sy * 18])
                    eb_chamfered_box([9.0, 9.0, 20.0], bevel = 1.2, r = 2.5, segs = 2);
                // Strap catch lip
                translate([-1.5, sy * (cradle_w / 2 + 6.4), 0])
                    eb_rounded_box([4.5, 4.0, 20.0], r = 1.4, segs = 2);
            }
        }

        // Concave forward seatpost mating surface (+X face)
        if (post_shape == "kammback_aero") {
            // Truncated flat Kammback aero trailing-edge channel (road_aero_13 tower: 24-28 mm wide)
            translate([cradle_d / 2 + 2.0, 0, 0])
                eb_rounded_box([10.0, 26.0, cradle_h + 6.0], r = 3.0, segs = 2);
        } else {
            // Universal round/D-shape seatpost pocket (25.4..35 mm via elastomer pad compression)
            translate([cradle_d / 2 + post_d / 2 - 4.8, 0, 0])
                cylinder(d = post_d + 2.5, h = cradle_h + 6.0, center = true, $fn = fn_m);
        }

        // 2.5 mm TPU/EPDM non-slip elastomer liner seat recess on front corners
        translate([cradle_d / 2 - 2.0, 0, 0])
            cube([2.2, 20.0, cradle_h - 6.0], center = true);

        // Central M5 countersunk bolt hole connecting cleanly to laser_rack_backplate
        rotate([0, 90, 0]) {
            cylinder(d = 5.5, h = cradle_d + 8.0, center = true, $fn = fn_l);
            translate([-cradle_d / 2 + 2.0, 0, 0])
                cylinder(d = 9.5, h = 5.0, center = true, $fn = fn_l);
        }
        // M5 heat-set insert pocket on aft (-X) face for direct bolt-on pod variant
        translate([-cradle_d / 2 + 3.8, 0, 0])
        rotate([0, 90, 0])
            cylinder(d = 7.1, h = 8.0, center = true, $fn = fn_m);
    }
}

// @module eb_laser_kammback_shim
// @summary Snap-in aero wedge shim adapting universal seatpost cradle flat onto road_aero_13 Kammback tower.
module eb_laser_kammback_shim(angle_deg = 8.0) {
    shim_w = 24.0;
    shim_h = 26.0;
    shim_t = 6.5;

    eb_color("seal_blue")
    difference() {
        hull() {
            translate([0, 0, -shim_h / 2])
                cube([shim_t, shim_w, 0.5], center = true);
            translate([shim_h * tan(angle_deg) * 0.45, 0, shim_h / 2])
                cube([shim_t, shim_w, 0.5], center = true);
        }
        rotate([0, 90, 0])
            cylinder(d = 5.8, h = 24.0, center = true, $fn = eb_fn("low"));
    }
}

// @module eb_laser_mount_bracket
// @summary Universal 3-ft laser mounting kit (print_plate | all | rack_plate | seatpost_cradle | kammback_shim).
module eb_laser_mount_bracket(part = "print_plate", post_d = 31.6) {
    if (part == "rack_plate") {
        // Flat +X mounting face on Z = 0; central boss & anti-rotation pins face upward (+Z)
        translate([0, 0, 3.0])
        rotate([0, 90, 0])
            eb_laser_rack_backplate();
    } else if (part == "seatpost_cradle") {
        // Flat -X mounting face on Z = 0; concave seatpost saddle faces upward (+Z)
        translate([0, 0, 8.0])
        rotate([0, -90, 0])
            eb_laser_seatpost_cradle(post_d = post_d);
    } else if (part == "kammback_shim") {
        translate([0, 0, 3.25])
        rotate([0, -90, 0])
            eb_laser_kammback_shim();
    } else if (part == "print_plate") {
        // Side-by-side flat support-free Z = 0 plate (~96 x 66 mm)
        translate([-22, 0, 3.0])
        rotate([0, 90, 0])
            eb_laser_rack_backplate();
        translate([16, -2, 8.0])
        rotate([0, -90, 0])
            eb_laser_seatpost_cradle(post_d = post_d, post_shape = "round_d");
        translate([48, 0, 3.25])
        rotate([0, -90, 0])
            eb_laser_kammback_shim();
    } else {
        // Assembled stack preview ("all")
        eb_laser_rack_backplate();
        translate([11.0, 0, 0])
            eb_laser_seatpost_cradle(post_d = post_d, post_shape = "kammback_aero");
        translate([18.5, 0, 0])
            eb_laser_kammback_shim();
    }
}

// Standalone preview / CLI STL export (use-safe: ignored by `use <...>`)
if (is_undef($eb_standalone) ? true : $eb_standalone) {
    eb_laser_mount_bracket(part = "print_plate", post_d = 31.6);
}
