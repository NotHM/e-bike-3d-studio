include <params.scad>
module part_m03_drivetrain() {
    bike_drivetrain_iso127(M03_BB, M03_REAR_AXLE, N_front = M03_N_FRONT, N_rear = M03_N_REAR,
                           cassette_list = [28, 24, 21, 18, 16, 14, 12], active_cog_idx = 4, chain_y_scad = -80);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_drivetrain();
