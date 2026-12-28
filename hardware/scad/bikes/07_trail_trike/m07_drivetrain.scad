include <params.scad>
module part_m07_drivetrain() {
    bike_drivetrain_iso127(M07_BB, M07_REAR_AXLE, N_front = 42, N_rear = 16,
                           cassette_list = [28, 24, 21, 18, 16, 14, 12], active_cog_idx = 4, chain_y_scad = -80);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m07_drivetrain();
