include <params.scad>
module part_m06_bars() {
    translate([300, 0, 780]) rounded_box([50, 90, 32], r = 6, segs = 2);
    for (s = [-1, 1]) {
        curved_tube([[300, s * 38, 780], [140, s * 140, 810], [-140, s * 220, 760]], r = 13);
        bar_grip_and_lever([-120, s * 215, 765], side = s);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m06_bars();
