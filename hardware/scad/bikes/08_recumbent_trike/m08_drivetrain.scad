include <params.scad>
module part_m08_drivetrain() {
    // Telescoping front pedal boom & threaded BB shell
    tube_between([580, 0, 365], M08_BB, r = 24);
    bb_shell(M08_BB, width = 95, od = 56, id = 36);

    bike_drivetrain_iso127(M08_BB, M08_REAR_AXLE, N_front = 48, N_rear = 16,
                           cassette_list = [32, 28, 24, 21, 18, 16, 14, 12, 11], active_cog_idx = 5, chain_y_scad = -68, arm_len = 145);

    // Flanged CNC chain idler pulley w/ sealed bearing boss & protective return chain guide tubes
    translate([240, -68, 275])
        rotate([90, 0, 0]) {
            color([0.22, 0.25, 0.30]) cylinder(r = 24, h = 16, center = true, $fn = FN_MED);
            color([0.78, 0.82, 0.88]) {
                for (sz = [-8, 8]) translate([0, 0, sz]) cylinder(r = 28, h = 2.5, center = true, $fn = FN_MED);
                shcs_bolt(d = 8, shank_len = 22);
            }
        }
    // Low-friction PTFE chain guide sleeves along top & return chain runs
    color([0.14, 0.16, 0.20]) {
        tube_between([620, -68, 390], [280, -68, 305], r = 9);
        tube_between([200, -68, 265], [-340, -68, 290], r = 9);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m08_drivetrain();
