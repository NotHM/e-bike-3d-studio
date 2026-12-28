include <params.scad>
module part_m04_bars() {
    translate([340, 0, 1020]) chamfered_box([54, 104, 36], bevel = 4, r = 10);
    for (s = [-1, 1]) {
        curved_tube([[340, s * 45, 1030], [290, s * 150, 1150], [240, s * 350, 1190]], r = 13);
        bar_grip_and_lever([240, s * 300, 1190], side = s);
    }
    cockpit_lcd([390, 0, 1070], tilt_deg = 26, size = [42, 148, 92]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_bars();
