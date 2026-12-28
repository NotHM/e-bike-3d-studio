include <params.scad>
module part_m09_seat() {
    seat_supermoto(ox = -260, oz = 775, slope_deg = 14.3);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_seat();
