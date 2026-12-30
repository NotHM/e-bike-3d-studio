include <params.scad>
M07_TWO_SEATER = is_undef(TWO_SEATER) ? 0 : TWO_SEATER;

module part_m07_seat() {
    if (M07_TWO_SEATER > 0) {
        seat_extended_2p(ox = -360, oz = 750, rider_len = 250, pass_len = 440, step_z = 45, back_h = 270);
        // Outboard-routed 2P passenger support struts at y = +/-104 mm (clearing +/-59 mm rear mudguard)
        for (s = [-1, 1]) {
            tube_between([-500, s * 104, 415], [-780, s * 104, 785], r = 11);
            tube_between([-360, s * 104, 728], [-680, s * 104, 785], r = 11);
        }
    } else {
        seat_trail_mtb(ox = -280, oz = 768);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m07_seat();
