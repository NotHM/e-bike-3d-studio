include <params.scad>
module part_m06_seat() {
    seat_bobber_tractor(ox = -460, oz = 682);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m06_seat();
