include <params.scad>
module part_m08_lights() {
    round_headlamp([860, 0, 495], outer_r = 28, depth = 48);
    translate([-530, 0, 770]) rounded_box([22, 75, 22], r = 4, segs = 2);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m08_lights();
