// w00_bearings_axle.scad — Dual 6004-2RS Hybrid Ceramic Bearings, Hollow Torque Axle & Julet 9-Pin
include <params.scad>

module subpart_w00_bearings_axle() {
    rotate([90, 0, 0]) {
        // Hollow chromoly torque axle with anti-rotation dropout flats
        color([0.66, 0.70, 0.75])
        difference() {
            union() {
                // Center stator journal (20mm OD for 6004 bearings)
                cylinder(d = 20.0, h = W00_HW * 1.62, center = true, $fn = FN_MED);
                // Extended M14 dropout stub shafts
                cylinder(d = 14.0, h = 198.0, center = true, $fn = FN_LOW);
            }
            // Hollow phase-wire conduit bore
            cylinder(d = 9.0, h = 204.0, center = true, $fn = FN_LOW);
            // Anti-rotation dropout flats on both axle ends
            for (sy = [-1, 1]) {
                for (sz = [-1, 1]) {
                    translate([0, sy * 9.5, sz * 82])
                        cube([22, 9.0, 36], center = true);
                }
            }
        }

        // Flanged M14 hex locknuts + keyed anti-turn washers
        color([0.82, 0.85, 0.90])
        for (sz = [-1, 1]) {
            translate([0, 0, sz * (94 + EXPLODE * 30)])
                hex_locknut(bore_d = 14.2, flats = 22.0, h = 11.0);
        }

        // Dual 6004-2RS hybrid ceramic ball bearings (inner/outer races, 9 ceramic balls, blue seals)
        for (sz = [-1, 1]) {
            translate([0, 0, sz * (W00_HW * 0.72 + EXPLODE * 45)])
                ceramic_bearing_6004(od = 42.0, id = 20.0, w = 12.0, n_balls = 9);
        }

        // Waterproof 9-pin Julet phase & BMS harness connector boot exiting axle end
        color([0.12, 0.14, 0.18])
        translate([20, -18, -(94 + EXPLODE * 35)])
            rotate([0, 0, -35])
                julet_9pin_connector(od = 14.0, len = 34.0);
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_bearings_axle();
