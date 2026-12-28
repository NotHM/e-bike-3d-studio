include <params.scad>
module part_m02_shocks() {
    for (s = [-1, 1]) {
        coil_shock([-580, s * 108, 625], [-620, s * 108, 340], piggyback = true);
        // Billet upper & lower clevis mounting bushings & bolts
        color([0.76, 0.80, 0.86]) {
            translate([-580, s * 108, 625]) rotate([90, 0, 0]) cylinder(d = 24, h = 22, center = true, $fn = FN_LOW);
            translate([-620, s * 108, 340]) rotate([90, 0, 0]) cylinder(d = 24, h = 22, center = true, $fn = FN_LOW);
            translate([-580, s * 120, 625]) rotate([-s * 90, 0, 0]) shcs_bolt(d = 6, shank_len = 18);
            translate([-620, s * 120, 340]) rotate([-s * 90, 0, 0]) shcs_bolt(d = 6, shank_len = 18);
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_shocks();
