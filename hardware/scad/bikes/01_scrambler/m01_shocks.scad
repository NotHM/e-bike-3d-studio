include <params.scad>
module part_m01_shocks() {
    for (s = [-1, 1]) coil_shock([-550, s * 102, 785], [-585, s * 116, 355], piggyback = true);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m01_shocks();
