include <params.scad>
module part_m03_seat() {
    seat_cafe_moped(ox = -310, oz = 758, slope_deg = 13.0);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_seat();
