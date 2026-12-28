include <params.scad>
module part_m07_seat() {
    seat_trail_mtb(ox = -280, oz = 768);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m07_seat();
