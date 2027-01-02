include <params.scad>
module part_m05_fork() {
    upper_c = [452, 0, 912];
    lower_c = [535, 0, 691];
    rake_deg = atan2(M05_FRONT_AXLE[0] - upper_c[0], upper_c[2] - M05_FRONT_AXLE[2]);
    // Steerer column & true dual-crown CNC billet triple clamps (+32 mm fork offset)
    tube_between([398, 0, 965], M05_HEAD_BOT, r = 15.5);
    translate([436, 0, 906]) rotate([0, -rake_deg, 0]) chamfered_box([88, 236, 26], bevel = 4, r = 12);
    translate([520, 0, 686]) rotate([0, -rake_deg, 0]) chamfered_box([94, 240, 30], bevel = 4, r = 12);

    // Twin 41 mm telescopic utility legs (y = +/-98 mm) + billet dropouts
    for (sy = [-M05_FORK_Y, M05_FORK_Y]) {
        p_top = [upper_c[0], sy, upper_c[2]];
        p_bot = [M05_FRONT_AXLE[0], sy, M05_FRONT_AXLE[2]];
        p_mid = v_lerp(p_top, p_bot, 0.52);
        tube_between(p_top, p_mid, r = 18.5);
        tube_between(p_mid, p_bot, r = 23);
        translate(p_mid) rotate([0, -rake_deg, 0]) cylinder(r = 25.5, h = 24, center = true, $fn = FN_LOW);
        translate(p_bot) chamfered_box([44, 26, 48], bevel = 3, r = 8);
    }
    // Lower slider brace arch clearing front fender crown
    arch = v_lerp(upper_c, M05_FRONT_AXLE, 0.44);
    curved_tube([
        [arch[0], -M05_FORK_Y, arch[2] - 42],
        [arch[0] - 12, 0, arch[2] + 12],
        [arch[0], M05_FORK_Y, arch[2] - 42]
    ], r = 11);

    // Front post-mount hydraulic brake caliper at y = +70.5 mm (1.5 mm clear of r=23 fork slider at y=75 mm)
    cal_pos = [M05_FRONT_AXLE[0] - 58, 70.5, M05_FRONT_AXLE[2] + 58];
    translate(cal_pos) hydraulic_caliper();
    translate([cal_pos[0] + 14, 88, cal_pos[2] - 4]) chamfered_box([52, 22, 52], bevel = 2, r = 6);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_fork();
