include <params.scad>
module part_m05_shocks() {
    for (sy = [-108, 108])
        coil_shock([-460, sy, 620], [-530, sy, 310], piggyback = false);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_shocks();
