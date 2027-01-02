// =============================================================================
// ebike_scad/lighting/led_cartridge_c1.scad — Universal SPK-LED-C1 Snap-In
//                                             IP67 Frame/Body LED Cartridge
// =============================================================================
// Pure OpenSCAD, zero external dependencies outside ebike_scad, use-safe.
// Canonical frame: mm, +X forward (lens faces +X), +Y left, +Z up.
// Fits flat on Z = 0 inside 120 x 80 mm patch of any 220 x 220 mm FDM bed.
//
// Key specs (Sparky v8 Wave 1B / Pillar 4):
//   - Outer trim flange: 64 x 16 mm (2.0 mm perimeter lip over 60 x 12 mm body)
//   - Total cartridge depth behind flange face: 14.0 mm
//   - Laser-cut frame slot: 60 x 12 mm (R4 corners), walls 0.8..3.2 mm
//   - Dual compliant spring snap-tangs + optional single captive M5 boss
//   - Continuous 1.5 mm EPDM O-ring seal groove (1.9 W x 1.15 D mm)
//   - Al-MCPCB pocket: 56 x 10 x 1.6 mm (0.20 mm FDM slip) + 3-pin JST/Julet exit
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <../hardware/fasteners.scad>

EB_C1_FLANGE_L   = 64.0;  // Outer bezel flange length (along Y)
EB_C1_FLANGE_H   = 16.0;  // Outer bezel flange height (along Z)
EB_C1_BODY_L     = 60.0;  // Frame cutout slot length (Y)
EB_C1_BODY_H     = 12.0;  // Frame cutout slot height (Z)
EB_C1_BODY_R     = 4.0;   // Laser-cut slot corner radius
EB_C1_DEPTH      = 14.0;  // Total housing depth behind flange front face
EB_C1_FLANGE_T   = 2.6;   // Front flange collar thickness
EB_C1_ORING_CORD = 1.5;   // EPDM perimeter seal cord diameter
EB_C1_SLIP       = 0.20;

// @module eb_led_c1_cutout_2d
// @summary Exact 2D laser/CNC cutout profile (60 x 12 mm, R4 corners) centered at origin.
module eb_led_c1_cutout_2d(clearance = 0.0) {
    polygon(eb_profile_rounded_rect(
        EB_C1_BODY_L + 2 * clearance,
        EB_C1_BODY_H + 2 * clearance,
        EB_C1_BODY_R + clearance,
        segs = 4
    ));
}

// @module eb_led_c1_bezel
// @summary Molded/FDM IP67 cartridge bezel with 2 mm flange, snap-tangs, O-ring groove & optional M5 boss.
// @param include_m5_boss If true, add rear captive M5 retention lug for high-vib trail/moto builds.
module eb_led_c1_bezel(include_m5_boss = true, slip = EB_C1_SLIP) {
    fn_l    = eb_fn("low");
    fn_m    = eb_fn("med");
    fl_t    = EB_C1_FLANGE_T;
    body_d  = EB_C1_DEPTH - fl_t; // 11.4 mm protruding along -X into frame tunnel

    eb_color("dark_metal")
    difference() {
        union() {
            // Front trim flange face (+X face sits at X = 0, flange spans [-fl_t, 0])
            translate([-fl_t / 2, 0, 0])
            rotate([90, 0, 90])
            linear_extrude(height = fl_t, center = true)
                polygon(eb_profile_rounded_rect(EB_C1_FLANGE_L, EB_C1_FLANGE_H, 5.5, segs = 4));

            // Insertable waterproof body shell (slightly inset -0.15 mm for clean drop-in)
            translate([-fl_t - body_d / 2, 0, 0])
            rotate([90, 0, 90])
            linear_extrude(height = body_d + 0.1, center = true)
                eb_led_c1_cutout_2d(clearance = -0.15);

            // Dual compliant spring snap-tangs on +/-Y ends gripping 0.8..3.2 mm frame walls
            for (sy = [-1, 1]) {
                translate([-fl_t - 3.6, sy * (EB_C1_BODY_L / 2 - 0.1), 0])
                hull() {
                    cube([1.6, 0.8, 6.2], center = true);
                    translate([1.4, sy * 1.15, 0])
                        cube([0.8, 1.0, 5.6], center = true);
                }
            }

            // Optional single captive M5 boss for high-vibration e-moto/trail pods
            if (include_m5_boss) {
                translate([-fl_t - body_d - 2.4, 0, 0])
                rotate([0, 90, 0])
                    cylinder(d = 10.6, h = 5.4, center = true, $fn = fn_m);
            }
        }

        // Front recessed diffuser pocket (58 x 10 x 3.6 mm)
        translate([-1.6, 0, 0])
        rotate([90, 0, 90])
        linear_extrude(height = 3.8, center = true)
            polygon(eb_profile_rounded_rect(58.0 + slip, 10.0 + slip, 3.0, segs = 3));

        // Internal Al-MCPCB tray pocket (56 x 10 x 1.6 mm board + solder clearance)
        translate([-6.8, 0, 0])
            eb_rounded_box([7.8, 56.0 + 2 * slip, 10.0 + 2 * slip], r = 2.2, segs = 2);

        // Continuous 1.5 mm EPDM O-ring groove on rear sealing face of flange (X = -fl_t)
        translate([-fl_t - 0.1, 0, 0])
        rotate([90, 0, 90])
        linear_extrude(height = 1.25, convexity = 6)
            difference() {
                eb_led_c1_cutout_2d(clearance = 1.75);
                eb_led_c1_cutout_2d(clearance = -0.15);
            }

        // Relief slots freeing spring snap-tangs so they flex smoothly on insertion
        for (sy = [-1, 1], sz = [-1, 1]) {
            translate([-fl_t - 3.6, sy * (EB_C1_BODY_L / 2 - 2.2), sz * 4.0])
                cube([7.5, 4.4, 1.3], center = true);
        }

        // Sealed 3-pin JST-GH / Julet pigtail exit bore on rear wall
        translate([-EB_C1_DEPTH + 0.5, 16.0, 0])
        rotate([0, 90, 0])
            cylinder(d = 4.6 + slip, h = 6.0, center = true, $fn = fn_l);

        // Optional captive M5 heat-set / thread bore
        if (include_m5_boss) {
            translate([-EB_C1_DEPTH - 2.6, 0, 0])
            rotate([0, 90, 0])
                cylinder(d = 4.4, h = 6.4, center = true, $fn = fn_l);
        }
    }
}

// @module eb_led_c1_diffuser
// @summary Snap-in UV-stabilized clear/smoked polycarbonate optical diffuser lens with 3 sequential light-bar ribs.
module eb_led_c1_diffuser(slip = EB_C1_SLIP) {
    eb_color("ceramic", alpha = 0.85)
    difference() {
        union() {
            // Base flange skirt seating inside bezel diffuser recess
            translate([-1.5, 0, 0])
            rotate([90, 0, 90])
            linear_extrude(height = 3.0, center = true)
                polygon(eb_profile_rounded_rect(57.8 - slip, 9.8 - slip, 2.9, segs = 3));
            // Smooth low-profile crowned exterior lens face (+X proud 0.8 mm)
            translate([0.3, 0, 0])
            rotate([90, 0, 90])
            hull() {
                linear_extrude(height = 0.2, center = true)
                    polygon(eb_profile_rounded_rect(57.4 - slip, 9.4 - slip, 2.7, segs = 3));
                translate([0, 0, 0.7])
                linear_extrude(height = 0.2, center = true)
                    polygon(eb_profile_rounded_rect(55.4, 7.6, 2.1, segs = 3));
            }
        }
        // Subtle twin divider channels creating 3 crisp sequential turn-signal optical zones
        for (zy = [-1, 1]) {
            translate([-0.5, zy * 9.5, 0])
                cube([2.2, 1.1, 8.8], center = true);
        }
    }
}

// @module eb_led_c1_mcpcb
// @summary Reference 56 x 10 x 1.6 mm aluminum-core LED PCB carrying 6x 3030 emitter pads.
module eb_led_c1_mcpcb() {
    eb_color("pcb")
    translate([-0.8, 0, 0])
    rotate([90, 0, 90])
    linear_extrude(height = 1.6, center = true)
        polygon(eb_profile_rounded_rect(56.0, 10.0, 2.2, segs = 2));

    eb_color("orange")
    for (i = [0 : 5]) {
        yy = -20.0 + i * 8.0;
        translate([0.35, yy, 0])
            cube([0.7, 3.0, 3.0], center = true);
    }
}

// @module eb_led_c1_cutout_template
// @summary 3.0 mm flat FDM scribe/router drill template defining the exact 60 x 12 mm (R4) frame slot.
module eb_led_c1_cutout_template() {
    eb_color("seal_blue")
    difference() {
        linear_extrude(height = 3.0)
            polygon(eb_profile_rounded_rect(EB_C1_FLANGE_L + 16.0, EB_C1_FLANGE_H + 16.0, 6.0, segs = 3));
        translate([0, 0, -0.5])
        linear_extrude(height = 4.0)
            eb_led_c1_cutout_2d(clearance = 0.0);
        // Alignment center-axis ticks on X & Y midpoints
        for (sy = [-1, 1]) {
            translate([sy * (EB_C1_BODY_L / 2 + 4.5), 0, 2.6])
                cube([5.0, 0.8, 1.2], center = true);
        }
        for (sz = [-1, 1]) {
            translate([0, sz * (EB_C1_BODY_H / 2 + 4.5), 2.6])
                cube([0.8, 5.0, 1.2], center = true);
        }
    }
}

// @module eb_led_cartridge_c1
// @summary Universal SPK-LED-C1 LED cartridge suite (print_plate | all | bezel | diffuser | mcpcb | template | exploded).
module eb_led_cartridge_c1(part = "print_plate", include_m5_boss = true, explode_mm = 16.0) {
    if (part == "bezel") {
        rotate([0, 90, 0])
            eb_led_c1_bezel(include_m5_boss = include_m5_boss);
    } else if (part == "diffuser") {
        translate([0, 0, 3.0])
        rotate([0, 90, 0])
            eb_led_c1_diffuser();
    } else if (part == "mcpcb") {
        translate([0, 0, 1.6])
        rotate([0, 90, 0])
            eb_led_c1_mcpcb();
    } else if (part == "template") {
        eb_led_c1_cutout_template();
    } else if (part == "print_plate") {
        // Flat Z=0 bed layout (~82 x 92 mm) with clear spacing along Y
        translate([0, -28, 0])
        rotate([0, 90, 90])
            eb_led_c1_bezel(include_m5_boss = include_m5_boss);
        translate([0, -2, 3.0])
        rotate([0, 90, 90])
            eb_led_c1_diffuser();
        translate([0, 28, 0])
            eb_led_c1_cutout_template();
    } else if (part == "exploded") {
        translate([-explode_mm * 0.6, 0, 0])
            eb_led_c1_bezel(include_m5_boss = include_m5_boss);
        translate([explode_mm * 0.2, 0, 0])
            eb_led_c1_mcpcb();
        translate([explode_mm * 0.9, 0, 0])
            eb_led_c1_diffuser();
    } else {
        // Closed assembled cartridge ("all")
        eb_led_c1_bezel(include_m5_boss = include_m5_boss);
        translate([-4.0, 0, 0])
            eb_led_c1_mcpcb();
        translate([0.2, 0, 0])
            eb_led_c1_diffuser();
    }
}

// Standalone preview / CLI STL export (use-safe: ignored by `use <...>`)
if (is_undef($eb_standalone) ? true : $eb_standalone) {
    eb_led_cartridge_c1(part = "print_plate", include_m5_boss = true);
}
