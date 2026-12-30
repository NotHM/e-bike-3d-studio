include <params.scad>
module part_m03_lights() {
    round_headlamp([490, 0, 885], outer_r = 78, depth = 94);
    for (s = [-1, 1]) tube_between([424, s * 104, 885], [485, s * 78, 885], r = 8);

    // Relocated rear taillight at [-660, 0, 715] on billet under-tail bracket anchored to rear subframe cross-brace
    translate([-568, 0, 703]) rounded_box([14, 84, 14], r = 2, segs = 2);
    for (s = [-1, 1]) tube_between([-568, s * 34, 703], [-652, s * 34, 715], r = 5.5);
    translate([-654, 0, 715]) rounded_box([20, 102, 26], r = 4, segs = 2);
    translate([-664, 0, 715]) rounded_box([14, 94, 22], r = 3, segs = 2);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_lights();
