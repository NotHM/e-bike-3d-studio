include <params.scad>
use <../../ebike_scad/wheels/hubless_donut_motor.scad>

module part_m09_bearing() {
    translate([M09_REAR_CENTER[0], -68, M09_REAR_CENTER[2]])
        eb_hubless_slewing_bearing(bore_r = 150, airgap_mm = 1.0, $eb_lod = LOD);
}

if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_bearing();
