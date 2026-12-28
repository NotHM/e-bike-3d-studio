include <params.scad>
module part_m07_fenders() {
    fender_arc(M07_REAR_AXLE[0], M07_REAR_AXLE[2], 345, 110, 50, 130);
    for (s = [-1, 1]) tube_between([M07_REAR_AXLE[0], s * 114, M07_REAR_AXLE[2] + 10], [M07_REAR_AXLE[0] - 110, s * 52, M07_REAR_AXLE[2] + 315], r = 6);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m07_fenders();
