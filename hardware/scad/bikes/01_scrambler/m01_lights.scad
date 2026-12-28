include <params.scad>
module part_m01_lights() {
    round_headlamp([465, 0, 865], outer_r = 78, depth = 94);
    translate([-760, 0, 810]) rounded_box([28, 110, 26], r = 5, segs = 2);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m01_lights();
