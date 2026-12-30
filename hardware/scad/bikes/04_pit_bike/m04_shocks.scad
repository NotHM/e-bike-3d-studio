include <params.scad>
module part_m04_shocks() {
    coil_shock([-245, 0, 730], [-275, 0, 320], piggyback = true);
    translate([-245, 0, 730]) rounded_box([36, 52, 32], r = 4, segs = 2);
    translate([-275, 0, 315]) rounded_box([30, 52, 30], r = 4, segs = 2);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_shocks();
