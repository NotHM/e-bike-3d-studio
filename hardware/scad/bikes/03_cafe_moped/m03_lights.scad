include <params.scad>
module part_m03_lights() {
    round_headlamp([490, 0, 885], outer_r = 78, depth = 94);
    for (s = [-1, 1]) tube_between([420, s * 96, 885], [485, s * 78, 885], r = 8);
    translate([-645, 0, 672]) rounded_box([24, 96, 24], r = 5, segs = 2);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_lights();
