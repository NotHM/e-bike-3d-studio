include <params.scad>
module part_m02_lights() {
    round_headlamp([510, 0, 900], outer_r = 78, depth = 100);
    tool_roll_bag([535, 0, 765], radius = 66, length = 250);
    translate([-920, 0, 560]) rounded_box([32, 70, 32], r = 6, segs = 2);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_lights();
