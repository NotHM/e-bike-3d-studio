include <params.scad>

module m06_jackshaft_diff() {
    // Anodized gold mid-frame chain differential jackshaft housing + billet end plates & hanger struts
    color([0.92, 0.70, 0.03])
    translate(M06_DIFF) rotate([90, 0, 0]) cylinder(d = 64, h = 114, center = true, $fn = FN_MED);

    color([0.74, 0.78, 0.84])
    translate(M06_DIFF) rotate([90, 0, 0]) cylinder(d = 22, h = 206, center = true, $fn = FN_LOW);

    for (s = [-1, 1]) {
        color([0.24, 0.27, 0.33])
        translate([M06_DIFF[0], s * 59, M06_DIFF[2]]) rotate([90, 0, 0]) cylinder(d = 74, h = 12, center = true, $fn = FN_MED);
        color([0.14, 0.16, 0.19]) {
            tube_between([M06_DIFF[0], s * 59, M06_DIFF[2]], [M06_DIFF[0], s * 59, M06_DIFF[2] - 25], r = 10);
            tube_between([M06_DIFF[0], s * 59, M06_DIFF[2]], [M06_DIFF[0] - 40, s * 59, M06_DIFF[2] + 75], r = 9);
        }
    }
    tube_between([M06_DIFF[0], -59, M06_DIFF[2] + 40], [M06_DIFF[0], 59, M06_DIFF[2] + 40], r = 9);

    // Orange anodized freewheel lockring collar centered between stage2 (y=-82) and stage1 (y=-94)
    color([0.97, 0.45, 0.09])
    translate([M06_DIFF[0], -88, M06_DIFF[2]]) rotate([90, 0, 0]) cylinder(d = 34, h = 8, center = true, $fn = FN_LOW);
}

module part_m06_drivetrain() {
    if (subpart_enabled("jackshaft")) m06_jackshaft_diff();
    if (subpart_enabled("stage1"))
        bike_drivetrain_iso127(M06_BB, M06_DIFF, N_front = 42, N_rear = 18,
                               cassette_list = [18], active_cog_idx = 0, chain_y_scad = -94);
    if (subpart_enabled("stage2"))
        translate([0, -82, 0])
            rotate([90, 0, 0]) {
                translate([M06_DIFF[0], M06_DIFF[2], 0]) iso127_sprocket(teeth = 24, bore_d = 22, bevel_tips = false);
                translate([M06_REAR_AXLE[0], M06_REAR_AXLE[2], 0]) iso127_sprocket(teeth = 16, bore_d = 22, bevel_tips = false);
                iso127_chain_loop_2d_plane(M06_DIFF[0], M06_DIFF[2], 24, M06_REAR_AXLE[0], M06_REAR_AXLE[2], 16);
            }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m06_drivetrain();
