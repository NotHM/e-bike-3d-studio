include <params.scad>
module part_m08_bars() {
    // Under-seat indirect steering (USS) cross-shaft, center bellcrank & tie-rods w/ heim joints
    tube_between([-20, -250, 275], [-20, 250, 275], r = 11);
    color([0.78, 0.82, 0.88])
    translate([-20, 0, 275]) chamfered_box([36, 46, 26], bevel = 3, r = 5);

    for (s = [-1, 1]) {
        curved_tube([[-20, s * 250, 275], [-10, s * 275, 440], [20, s * 265, 590]], r = 12);
        // Knurled vertical grip + ergonomic brake lever & bar-end mirror cap
        color([0.14, 0.16, 0.20])
        translate([15, s * 268, 550]) rotate([0, -10, 0]) cylinder(r = 16, h = 130, center = true, $fn = FN_LOW);
        color([0.78, 0.82, 0.88]) {
            translate([38, s * 252, 575]) rotate([0, 12, s * 16]) rounded_box([14, 18, 95], r = 3, segs = 2);
            translate([20, s * 265, 618]) cylinder(d = 28, h = 10, center = true, $fn = FN_LOW);
        }
        // Steering tie-rod linking under-seat bellcrank to front kingpin knuckle w/ heim joints
        color([0.74, 0.78, 0.84]) {
            tube_between([-20, s * 45, 265], [M08_FRONT_X - 24, s * 320, 250], r = 6.5);
            translate([M08_FRONT_X - 24, s * 320, 250])
                heim_joint(od = 18, bore_d = 8, thick = 10, shank_d = 8, shank_len = 16);
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m08_bars();
