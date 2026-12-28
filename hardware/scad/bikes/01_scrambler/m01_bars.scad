include <params.scad>
module part_m01_bars() {
    translate([360, 0, 990]) chamfered_box([54, 102, 36], bevel = 4, r = 9);
    for (s = [-1, 1]) {
        curved_tube([[360, s * 44, 1000], [315, s * 170, 1170], [260, s * 345, 1190]], r = 13);
        bar_grip_and_lever([260, s * 300, 1190], side = s);
    }
    cockpit_lcd([405, 0, 1105], tilt_deg = 22);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m01_bars();
