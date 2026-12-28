include <params.scad>
module part_m04_lights() {
    rect_headlamp([460, 0, 985], size = [75, 136, 56]);
    translate([-730, 0, 645]) chamfered_box([62, 122, 22], bevel = 3, r = 6);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_lights();
