include <params.scad>
module part_m05_bars() {
    translate([410, 0, 980]) chamfered_box([58, 114, 38], bevel = 4, r = 12);
    for (s = [-1, 1]) {
        curved_tube([[410, s * 45, 980], [350, s * 180, 1030], [280, s * 360, 1070]], r = 15);
        bar_grip_and_lever([280, s * 310, 1070], side = s);
    }
    // Smoked tall front windscreen mounted clear of front cowl at +/-25 deg lock
    translate([470, 0, 1130]) rotate([0, -20.6, 0]) rounded_box([6, 290, 340], r = 4, segs = 2);
    for (sy = [-48, 48])
        tube_between([415, sy, 980], [465, sy, 990], r = 7.5);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_bars();
