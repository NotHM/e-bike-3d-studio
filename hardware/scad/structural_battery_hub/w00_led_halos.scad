// w00_led_halos.scad — Dual Inner-Rim Aluminum LED Channel Tracks & Crimson COB Diffusers
include <params.scad>

module subpart_w00_led_halos() {
    rotate([90, 0, 0]) {
        for (sz = [-1, 1]) {
            translate([0, 0, sz * (W00_HW * 0.56 + EXPLODE * 155)]) {
                // Anodized CNC aluminum recessed LED heatsink channel
                color([0.14, 0.16, 0.20])
                rotate_extrude($fn = FN_FINE)
                    translate([W00_LED_R + 2.5, 0, 0])
                        square([4.2, 7.2], center = true);
                // Crimson COB LED silicone diffuser ring
                color([0.96, 0.12, 0.20])
                rotate_extrude($fn = FN_FINE)
                    translate([W00_LED_R, 0, 0])
                        circle(r = 3.5, $fn = 14);
            }
        }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_led_halos();
