include <params.scad>
module part_m07_bars() {
    translate([420, 0, 950]) rounded_box([55, 95, 36], r = 6, segs = 2);
    for (s = [-1, 1]) {
        curved_tube([[420, s * 40, 950], [400, s * 160, 1010], [360, s * 360, 1030]], r = 13);
        bar_grip_and_lever([360, s * 310, 1030], side = s);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m07_bars();
