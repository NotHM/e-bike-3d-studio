include <params.scad>
module part_m02_swingarm() {
    for (s = [-1, 1]) {
        curved_tube([[-260, s * 100, 250], [-460, s * 114, 270], [M02_REAR_AXLE[0], s * 114, M02_REAR_AXLE[2]]], r = 16);
        translate([M02_REAR_AXLE[0], s * 114, M02_REAR_AXLE[2]]) axle_dropout();
    }
    translate([M02_REAR_AXLE[0] + 58, 74, M02_REAR_AXLE[2] + 80]) hydraulic_caliper();
    tube_between([M02_REAR_AXLE[0] + 18, 114, M02_REAR_AXLE[2] - 2], [M02_REAR_AXLE[0] + 58, 85, M02_REAR_AXLE[2] + 76], r = 7.5);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_swingarm();
