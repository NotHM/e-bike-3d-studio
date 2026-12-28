include <params.scad>
module part_m01_seat() {
    seat_scrambler_bench(ox = -440, oz = 824);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m01_seat();
