include <params.scad>
module part_m03_fenders() {
    fender_arc(M03_FRONT_AXLE[0], M03_FRONT_AXLE[2], 354, 128, 70, 145);
    fender_arc(M03_REAR_AXLE[0], M03_REAR_AXLE[2], 352, 132, 35, 160);
    side_kickstand([-220, 86, 290], [-360, 195, 0]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_fenders();
