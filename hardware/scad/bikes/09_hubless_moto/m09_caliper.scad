include <params.scad>
use <../../ebike_scad/wheels/hubless_donut_motor.scad>

module part_m09_caliper() {
    translate(M09_REAR_CENTER)
        eb_hubless_radial_caliper(bore_r = 150, airgap_mm = 1.0, thick = 6.0, accent_mat = "orange", $eb_lod = LOD);
}

if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_caliper();
