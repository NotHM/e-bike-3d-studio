include <params.scad>
module part_m02_fenders() {
    fender_arc(M02_FRONT_AXLE[0], M02_FRONT_AXLE[2], 354, 130, 81, 153);
    fender_arc(M02_REAR_AXLE[0], M02_REAR_AXLE[2], 344, 135, 40, 165);
    side_kickstand([-240, 90, 250], [-360, 220, 0]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_fenders();
