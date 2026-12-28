include <params.scad>
module part_m02_drivetrain() {
    bike_drivetrain_iso127(M02_BB, M02_REAR_AXLE, N_front = M02_N_FRONT, N_rear = M02_N_REAR,
                           cassette_list = [28, 24, 21, 18, 16, 14, 12], active_cog_idx = 3, chain_y_scad = -80);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_drivetrain();
