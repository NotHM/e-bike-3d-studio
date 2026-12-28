include <params.scad>
module part_m02_bars() {
    // CNC 4-bolt riser stem clamp
    color([0.78, 0.82, 0.88])
    translate([350, 0, 1000]) {
        chamfered_box([56, 110, 38], bevel = 4, r = 10);
        for (sx = [-16, 16]) for (sy = [-36, 36])
            translate([sx, sy, 19]) shcs_bolt(d = 5, shank_len = 14);
    }
    for (s = [-1, 1]) {
        curved_tube([[350, s * 45, 1010], [280, s * 180, 1240], [160, s * 370, 1320]], r = 14);
        bar_grip_and_lever([160, s * 320, 1320], side = s);
        // Billet flyscreen mounting stays & fasteners
        color([0.78, 0.82, 0.88]) {
            tube_between([355, s * 56, 1000], [435, s * 56, 1015], r = 6.5);
            translate([435, s * 56, 1015]) rotate([0, 90, 0]) shcs_bolt(d = 5, shank_len = 10);
        }
    }
    // Raked polycarbonate flyscreen
    color([0.16, 0.22, 0.30, 0.65])
    translate([455, 0, 1095]) rotate([0, -28, 0]) rounded_box([6, 230, 230], r = 24, segs = 4);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_bars();
