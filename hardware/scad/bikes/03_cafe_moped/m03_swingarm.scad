include <params.scad>
module part_m03_swingarm() {
    for (s = [-1, 1]) {
        tube_between([-220, s * 96, 290], [M03_REAR_AXLE[0], s * 116, M03_REAR_AXLE[2]], r = 16);
        translate([M03_REAR_AXLE[0], s * 116, M03_REAR_AXLE[2]]) axle_dropout();
    }
    translate([M03_REAR_AXLE[0] + 55, 72, M03_REAR_AXLE[2] + 74]) hydraulic_caliper();
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_swingarm();
