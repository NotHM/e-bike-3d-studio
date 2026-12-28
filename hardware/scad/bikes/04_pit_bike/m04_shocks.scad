include <params.scad>
module part_m04_shocks() {
    coil_shock([-260, 0, 730], [-310, 0, 330], piggyback = true);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_shocks();
