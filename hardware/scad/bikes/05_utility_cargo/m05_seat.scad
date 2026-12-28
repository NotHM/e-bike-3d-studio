include <params.scad>
module part_m05_seat() {
    seat_cargo_two_up(hinge_angle_deg = M05_SEAT_OPEN);
    // Integrated passenger rear grab rail
    curved_tube([[-535, 106, 692], [-652, 92, 708], [-665, 0, 710], [-652, -92, 708], [-535, -106, 692]], r = 14);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_seat();
