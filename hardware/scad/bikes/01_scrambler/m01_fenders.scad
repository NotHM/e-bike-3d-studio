include <params.scad>
module part_m01_fenders() {
    fender_arc(M01_FRONT_AXLE[0], M01_FRONT_AXLE[2], 354, 130, 72, 146);
    fender_arc(M01_REAR_AXLE[0], M01_REAR_AXLE[2], 352, 132, 36, 158);
    side_kickstand([-240, 96, 330], [-390, 210, 0]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m01_fenders();
