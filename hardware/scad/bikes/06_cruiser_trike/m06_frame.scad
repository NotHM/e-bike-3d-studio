include <params.scad>
module part_m06_frame() {
    headtube([300, 0, 770], [330, 0, 600], od = 50, id = 34);
    for (s = [-1, 1]) {
        tube_between([300, s * 32, 730], [820, s * 55, 330], r = 16);
        tube_between([320, s * 32, 620], [820, s * 55, 240], r = 15);
        // Sweeping twin top arch flaring smoothly from ±88 at x=-520 to ±114 at rear dropouts
        curved_tube([
            [300, s * 32, 740],
            [60, s * 55, 750],
            [-240, s * 75, 680],
            [-520, s * 88, 560],
            [-600, s * 107, 495],
            [M06_REAR_AXLE[0], s * M06_REAR_DROPOUT_Y, M06_REAR_AXLE[2]]
        ], r = 16);
        // Curved mid-cradle arc supporting jackshaft & battery cradle (clears y=-82 secondary chainline)
        curved_tube([
            [310, s * 32, 650],
            [140, s * 55, 450],
            [-140, s * 68, 340],
            [-360, s * 58, 390],
            [-410, s * 60, 500],
            [-460, s * 88, 570]
        ], r = 15);
        // Lower BB cradle / chainstay flaring cleanly outside 26" rear tire & hub to ±114
        curved_tube([
            [320, s * 32, 620],
            [180, s * 55, 270],
            [80, s * 60, 230],
            [-240, s * 75, 270],
            [-520, s * 105, 295],
            [M06_REAR_AXLE[0], s * M06_REAR_DROPOUT_Y, M06_REAR_AXLE[2]]
        ], r = 16);
        translate([M06_REAR_AXLE[0], s * M06_REAR_DROPOUT_Y, M06_REAR_AXLE[2]]) axle_dropout();
        // Stationary slotted billet steel hub-motor torque arm & pinch bolt clamped outboard to rear dropout
        color([0.74, 0.78, 0.84])
        translate([M06_REAR_AXLE[0], s * (M06_REAR_DROPOUT_Y + 9), M06_REAR_AXLE[2]])
            rotate([90, 0, 0]) {
                torque_arm_plate(arm_len = 56, thick = 8.0);
                translate([42, 10, s * 5]) shcs_bolt(d = 6, shank_len = 14);
            }
    }
    // Cross-braces & seatpost mast
    tube_between([580, -44, 490], [580, 44, 490], r = 13);
    tube_between([-460, -88, 570], [-460, 88, 570], r = 15);
    tube_between([-460, 0, 570], [-460, 0, 670], r = 18);
    tube_between([-240, -75, 270], [-240, 75, 270], r = 15);
    // Center coil shock & BB shell
    coil_shock([-120, 0, 440], [-240, 0, 310], piggyback = false);
    bb_shell(M06_BB, width = 132);
    // Rear hydraulic brake caliper aligned at r = 99mm on disc_r = 110mm, y = +74 (Three.js z = -0.074)
    translate([-730, 74, 410]) rotate([0, 45, 0]) hydraulic_caliper(w = 56, h = 40, d = 27);
    color([0.78, 0.82, 0.88]) {
        tube_between([-730, 84, 410], [-730, 112, 395], r = 7.5);
        tube_between([-745, 84, 395], [-775, 114, 360], r = 7.0);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m06_frame();
