include <params.scad>
use <../../ebike_scad/wheels/hubless_donut_motor.scad>

module part_m09_rotor() {
    translate(M09_REAR_CENTER)
        eb_hubless_rotor(bore_r = 150, airgap_mm = 1.0, n_magnets = 48, $eb_lod = LOD);
}

if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_rotor();
