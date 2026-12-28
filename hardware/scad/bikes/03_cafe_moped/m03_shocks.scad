include <params.scad>
module part_m03_shocks() {
    for (s = [-1, 1]) coil_shock([-540, s * 104, 675], [-565, s * 116, 345], piggyback = true);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_shocks();
