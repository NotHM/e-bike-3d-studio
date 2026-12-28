include <params.scad>
module part_m07_lights() {
    rect_headlamp([530, 0, 820], size = [55, 105, 42]);
    translate([-370, 0, 720]) rounded_box([24, 85, 22], r = 4, segs = 2);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m07_lights();
