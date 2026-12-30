include <params.scad>
module part_m03_shocks() {
    for (s = [-1, 1]) {
        coil_shock([-515, s * 110, 692], [-565, s * 110, 355], piggyback = false);
        tube_between([-515, s * 86, 708], [-515, s * 110, 692], r = 10);
        tube_between([-565, s * 110, 355], [-565, s * 116, 330], r = 10);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_shocks();
