include <params.scad>
module part_m07_shocks() {
    coil_shock([-240, 0, 620], [-340, 0, 340], piggyback = false);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m07_shocks();
