include <params.scad>
module part_m05_shocks() {
    for (sy = [-108, 108])
        coil_shock([-470, sy, 655], [-635, sy, 330], piggyback = false);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_shocks();
