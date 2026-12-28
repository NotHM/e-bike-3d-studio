include <params.scad>
module part_m09_stator() {
    translate(M09_REAR_CENTER) {
        hubless_stator_core();
        // Additional potted phase-lead exit collar & 48 radial inner bore cooling fins
        rotate([90, 0, 0]) {
            color([0.24, 0.27, 0.33])
            cooling_fin_ring(r_in = 144, r_out = 158, h = 112, n_fins = 48, fin_w = 3.0);
            color([0.96, 0.45, 0.09])
            translate([166, 0, -56])
                rotate([0, 90, 0])
                    julet_9pin_connector(od = 18, len = 36);
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_stator();
