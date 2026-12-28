include <params.scad>
module part_m09_shocks() {
    coil_shock([-390, 0, 560], [-320, 0, 355], piggyback = true);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_shocks();
