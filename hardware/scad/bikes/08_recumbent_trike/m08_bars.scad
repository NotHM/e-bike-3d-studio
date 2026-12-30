include <params.scad>
module part_m08_bars() {
    // Under-seat direct side-stick steering cross-bridge, center clamp & tie-rods w/ heim joints
    tube_between([-20, -250, 275], [-20, 250, 275], r = 11);
    tube_between([-20, 0, 275], [-20, 0, 295], r = 12);
    color([0.78, 0.82, 0.88])
    translate([-20, 0, 275]) chamfered_box([36, 46, 26], bevel = 3, r = 5);

    for (s = [-1, 1]) {
        curved_tube([[-20, s * 250, 275], [-10, s * 275, 440], [20, s * 265, 590]], r = 12);
        // Knurled vertical grip + ergonomic brake lever & billet bar-end cap
        color([0.14, 0.16, 0.20])
        translate([15, s * 268, 550]) rotate([0, -10, 0]) cylinder(r = 16, h = 130, center = true, $fn = FN_LOW);
        color([0.78, 0.82, 0.88]) {
            translate([38, s * 252, 575]) rotate([0, 12, s * 16]) rounded_box([14, 18, 95], r = 3, segs = 2);
            translate([20, s * 265, 618]) cylinder(d = 28, h = 10, center = true, $fn = FN_LOW);
        }
        // Direct side-stick bellcrank tab & steering tie-rod routed cleanly behind kingpin Ackermann arm
        // Clears 20" front wheels & 180mm inward rotors at 0° AND ±25° steering lock
        color([0.74, 0.78, 0.84]) {
            tube_between([-20, s * 220, 275], [0, s * 220, 275], r = 8);
            tube_between([0, s * 220, 275], [M08_FRONT_X - 55, s * 335, 250], r = 7);
            translate([M08_FRONT_X - 55, s * 335, 250])
                heim_joint(od = 18, bore_d = 8, thick = 10, shank_d = 8, shank_len = 16);
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m08_bars();
