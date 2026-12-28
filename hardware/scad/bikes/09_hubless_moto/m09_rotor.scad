include <params.scad>
module part_m09_rotor() {
    translate(M09_REAR_CENTER) {
        hubless_rotor_ring();
        // 12 radial rim-bolt bosses & titanium perimeter fasteners on rotor carrier
        rotate([90, 0, 0]) {
            color([0.78, 0.82, 0.88])
            for (i = [0 : 11]) {
                a = i * 30;
                translate([241 * cos(a), 241 * sin(a), -52])
                    rotate([180, 0, 0])
                        shcs_bolt(d = 5, shank_len = 12);
            }
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_rotor();
