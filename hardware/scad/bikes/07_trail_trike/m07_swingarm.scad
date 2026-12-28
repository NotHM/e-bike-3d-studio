include <params.scad>
module part_m07_swingarm() {
    for (s = [-1, 1]) {
        tube_between([-240, s * 100, 330], [M07_REAR_AXLE[0], s * 114, M07_REAR_AXLE[2]], r = 15);
        tube_between([-260, s * 68, 540], [M07_REAR_AXLE[0], s * 114, M07_REAR_AXLE[2]], r = 12);
        translate([M07_REAR_AXLE[0], s * 114, M07_REAR_AXLE[2]]) axle_dropout();
    }
    translate([M07_REAR_AXLE[0] + 52, 72, M07_REAR_AXLE[2] + 78]) hydraulic_caliper();
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m07_swingarm();
