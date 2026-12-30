include <params.scad>
module part_m05_fork() {
    crown_c = [514, 0, 638];
    rake_deg = atan2(M05_FRONT_AXLE[0] - crown_c[0], crown_c[2] - M05_FRONT_AXLE[2]);
    // Steerer column coaxial with headtube from stem down to lower billet fork crown
    tube_between([414, 0, 980], crown_c, r = 15);
    // Widened 248 mm CNC billet fork crown
    translate(crown_c)
        rotate([0, -rake_deg, 0])
            chamfered_box([72, 248, 28], bevel = 4, r = 12);
    // Widened telescopic fork legs at y = +/-104 mm with dust seal collars
    for (sy = [-M05_FORK_Y, M05_FORK_Y]) {
        p_top = [crown_c[0], sy, crown_c[2]];
        p_bot = [M05_FRONT_AXLE[0], sy, M05_FRONT_AXLE[2]];
        tube_between(p_top, p_bot, r = 24);
        translate(v_lerp(p_top, p_bot, 0.45))
            rotate([0, -rake_deg, 0])
                cylinder(r = 26.5, h = 24, center = true, $fn = FN_LOW);
    }
    // Front hydraulic brake caliper aligned at y = +74 mm (z_3 = -0.074), r = 95 mm on disc_r = 105 mm
    cal_pos = [M05_FRONT_AXLE[0] - 67.2, 74, M05_FRONT_AXLE[2] + 67.2];
    translate(cal_pos) hydraulic_caliper();
    tube_between([M05_FRONT_AXLE[0] - 27.4, M05_FORK_Y, M05_FRONT_AXLE[2] + 67.2],
                 [cal_pos[0] + 12, 88, cal_pos[2]], r = 11);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_fork();
