include <params.scad>
module part_m06_lights() {
    round_headlamp([400, 0, 690], outer_r = 38, depth = 55);
    translate([-610, 0, 540]) rounded_box([22, 85, 20], r = 4, segs = 2);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m06_lights();
