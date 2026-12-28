include <params.scad>
module part_m01_swingarm() {
    for (s = [-1, 1]) {
        tube_between([-260, s * 96, 330], [M01_REAR_AXLE[0], s * 116, M01_REAR_AXLE[2]], r = 16);
        translate([M01_REAR_AXLE[0], s * 116, M01_REAR_AXLE[2]]) axle_dropout();
    }
    translate([M01_REAR_AXLE[0] + 56, 72, M01_REAR_AXLE[2] + 74]) hydraulic_caliper();
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m01_swingarm();
