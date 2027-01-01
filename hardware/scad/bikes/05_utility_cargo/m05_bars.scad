include <params.scad>
module part_m05_bars() {
    // 4-bolt CNC riser stem + swept 31.8 mm utility riser bars (640 mm grip c-to-c)
    translate([408, 0, 942]) chamfered_box([56, 88, 58], bevel = 4, r = 12);
    translate([395, 0, 968]) chamfered_box([44, 112, 36], bevel = 4, r = 12);
    for (s = [-1, 1]) {
        curved_tube([[395, s * 42, 968], [335, s * 165, 1028], [255, s * 365, 1055]], r = 14.5);
        bar_grip_and_lever([255, s * 312, 1055], side = s);
        // Bar-end utility mirror
        curved_tube([[255, s * 368, 1055], [265, s * 388, 1095], [280, s * 376, 1132]], r = 4.5);
        translate([284, s * 355, 1136]) chamfered_box([18, 104, 68], bevel = 3, r = 20);
    }
    // 4.5-inch angled TFT cockpit console & compact 42 deg smoked aero brow
    translate([415, 0, 1016]) rotate([0, 26.4, 0]) chamfered_box([36, 114, 72], bevel = 3, r = 10);
    translate([462, 0, 1005]) rotate([0, -39.0, 0]) rounded_box([5, 176, 108], r = 3, segs = 2);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_bars();
