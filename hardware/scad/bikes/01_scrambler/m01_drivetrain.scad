include <params.scad>
module part_m01_drivetrain() {
    bike_drivetrain_iso127(M01_BB, M01_REAR_AXLE, N_front = M01_N_FRONT, N_rear = M01_N_REAR,
                           cassette_list = [28, 24, 21, 18, 16, 14, 12], active_cog_idx = 4, chain_y_scad = -80);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m01_drivetrain();
