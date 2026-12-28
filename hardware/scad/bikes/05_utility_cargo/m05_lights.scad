include <params.scad>
module part_m05_lights() {
    rect_headlamp([455, 0, 825], size = [48, 128, 56]);
    translate([-760, 0, 625]) chamfered_box([32, 118, 28], bevel = 4, r = 6);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_lights();
