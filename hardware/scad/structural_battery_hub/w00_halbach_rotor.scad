// w00_halbach_rotor.scad — Silicon-Steel Back-Iron Ring & 24 Segmented N/S Halbach Magnets
include <params.scad>

module subpart_w00_halbach_rotor() {
    translate([0, EXPLODE * 55, 0])
    rotate([90, 0, 0]) {
        // Silicon-steel flux return back-iron ring
        color([0.32, 0.36, 0.42])
        linear_extrude(height = W00_HW * 1.0, center = true)
            difference() {
                circle(r = W00_HUB_INNER_R - 0.3, $fn = FN_FINE);
                circle(r = W00_HUB_INNER_R - 2.6, $fn = FN_FINE);
            }

        // 24 alternating N/S Halbach neodymium blocks with polarity notch on North poles
        mag_w = (2 * PI * W00_HUB_INNER_R) / 28;
        mag_h = W00_HW * 0.96;
        for (i = [0 : 23]) {
            is_n = (i % 2 == 0);
            color(is_n ? [0.96, 0.25, 0.37] : [0.22, 0.74, 0.97])
            rotate([0, 0, i * 15])
                translate([W00_HUB_INNER_R - 5.4, 0, 0])
                    difference() {
                        cube([5.8, mag_w, mag_h], center = true);
                        if (LOD == 0 && is_n) {
                            translate([-2.8, 0, mag_h / 2 - 2])
                                cube([2.0, 2.2, 5.0], center = true);
                        }
                    }
        }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_halbach_rotor();
