// w00_led_halos.scad — Dual Recessed Inner-Rim Aluminum LED Tracks & Smoked COB Diffusers
include <params.scad>

module subpart_w00_led_halos() {
    led_r = W00_CATH_IN - 5.2;
    rotate([90, 0, 0]) {
        for (sz = [-1, 1]) {
            translate([0, 0, sz * (W00_HW * 0.78 + EXPLODE * 155)]) {
                // Flush-recessed CNC aluminum LED heatsink channel clear of spokes
                color([0.12, 0.14, 0.18])
                rotate_extrude($fn = FN_FINE)
                    translate([led_r + 1.8, 0, 0])
                        square([4.0, 6.8], center = true);
                // Smoked-ruby polycarbonate COB LED diffuser ring
                color([0.22, 0.10, 0.12])
                rotate_extrude($fn = FN_FINE)
                    translate([led_r, 0, 0])
                        circle(r = 2.6, $fn = 14);
            }
        }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_led_halos();
