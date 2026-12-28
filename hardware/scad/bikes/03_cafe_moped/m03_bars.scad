include <params.scad>
module part_m03_bars() {
    translate([385, 0, 990]) chamfered_box([52, 98, 34], bevel = 4, r = 8);
    for (s = [-1, 1]) {
        curved_tube([[385, s * 42, 1000], [340, s * 175, 1185], [275, s * 340, 1210]], r = 13);
        bar_grip_and_lever([275, s * 300, 1210], side = s);
    }
    cockpit_lcd([425, 0, 1125], tilt_deg = 22);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_bars();
