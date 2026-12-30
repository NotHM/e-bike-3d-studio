include <params.scad>
module part_m02_shocks() {
    for (s = [-1, 1]) {
        // Outboard ±122 mm copper piggyback rear shocks (reservoirs oriented forward +X, away from fender)
        coil_shock([-560, s * 122, 680], [-600, s * 122, 330], piggyback = true);
        // Billet standoffs to frame (±88 mm) & swingarm (±114 mm) + clevis bushings & bolts
        color([0.76, 0.80, 0.86]) {
            tube_between([-560, s * 88, 686], [-560, s * 122, 680], r = 9.5);
            tube_between([-600, s * 114, 304], [-600, s * 122, 330], r = 9.5);
            translate([-560, s * 122, 680]) rotate([90, 0, 0]) cylinder(d = 24, h = 22, center = true, $fn = FN_LOW);
            translate([-600, s * 122, 330]) rotate([90, 0, 0]) cylinder(d = 24, h = 22, center = true, $fn = FN_LOW);
            translate([-560, s * 134, 680]) rotate([-s * 90, 0, 0]) shcs_bolt(d = 6, shank_len = 18);
            translate([-600, s * 134, 330]) rotate([-s * 90, 0, 0]) shcs_bolt(d = 6, shank_len = 18);
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_shocks();
