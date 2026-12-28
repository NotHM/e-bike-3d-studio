include <params.scad>
module part_m04_seat() {
    seat_mx_pit(ox = -440, oz = 752, slope_deg = 16.6);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_seat();
