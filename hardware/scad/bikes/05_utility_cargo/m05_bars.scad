include <params.scad>
module part_m05_bars() {
    translate([355, 0, 975]) chamfered_box([54, 108, 36], bevel = 4, r = 9);
    for (s = [-1, 1]) {
        curved_tube([[355, s * 45, 985], [320, s * 160, 1090], [275, s * 330, 1105]], r = 13);
        bar_grip_and_lever([275, s * 290, 1105], side = s);
    }
    cockpit_lcd([405, 0, 1030], tilt_deg = 24);
    // Smoked tall front windscreen
    translate([425, 0, 1120]) rotate([0, -14, 0]) rounded_box([6, 300, 320], r = 4, segs = 2);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_bars();
