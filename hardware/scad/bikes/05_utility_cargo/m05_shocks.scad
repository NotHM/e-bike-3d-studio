include <params.scad>
module part_m05_shocks() {
    for (sy = [-118, 118])
        coil_shock([-440, sy, 635], [-570, sy, 310], piggyback = false);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_shocks();
