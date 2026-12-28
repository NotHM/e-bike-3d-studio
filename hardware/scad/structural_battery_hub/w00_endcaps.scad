// w00_endcaps.scad — Dual CF Endcaps w/ Bearing Bores, Scalloped Disc Boss & 12 Titanium Bolts
include <params.scad>

module subpart_w00_endcaps() {
    apply_cutaway()
    rotate([90, 0, 0]) {
        for (sz = [-1, 1]) {
            // Left cap (+Z in rotated frame = +Y SCAD disc side), right cap slides further with OPEN_RATIO
            extra_open = (sz < 0) ? (OPEN_RATIO * 95) : 0;
            translate([0, 0, sz * (W00_HW * 0.78 + EXPLODE * 165) - extra_open]) {
                color([0.14, 0.16, 0.20])
                difference() {
                    union() {
                        linear_extrude(height = 8.5, center = true)
                            difference() {
                                circle(r = W00_HUB_OUTER_R, $fn = FN_FINE);
                                circle(r = 21.0, $fn = FN_MED);
                            }
                        // Raised 6-bolt disc rotor mounting boss on left (+Z rotated) endcap
                        if (sz > 0) {
                            translate([0, 0, 5.5])
                                linear_extrude(height = 6.0, center = true)
                                    difference() {
                                        circle(r = 30.0, $fn = FN_MED);
                                        circle(r = 21.0, $fn = FN_MED);
                                    }
                        }
                    }
                    // Countersunk perimeter M4 bolt bores
                    for (i = [0 : 5]) {
                        a = i * 60;
                        translate([W00_HUB_OUTER_R * 0.78 * cos(a), W00_HUB_OUTER_R * 0.78 * sin(a), 0])
                            cylinder(d = M4_CLEAR_D, h = 14, center = true, $fn = 10);
                    }
                }
                // 6 titanium socket-head cap screws per endcap
                color([0.78, 0.82, 0.88])
                for (i = [0 : 5]) {
                    a = i * 60;
                    translate([W00_HUB_OUTER_R * 0.78 * cos(a), W00_HUB_OUTER_R * 0.78 * sin(a), sz * 4.2])
                        rotate([sz > 0 ? 0 : 180, 0, 0])
                            shcs_bolt(d = 4.0, shank_len = 8.0);
                }
            }
        }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_endcaps();
