include <params.scad>
module part_m04_swingarm() {
    for (s = [-1, 1]) {
        tube_between([-220, s * 93, 280], [M04_REAR_AXLE[0], s * 106, M04_REAR_AXLE[2]], r = 16);
        translate([M04_REAR_AXLE[0], s * 106, M04_REAR_AXLE[2]]) axle_dropout();
    }
    translate([M04_REAR_AXLE[0] + 50, 72, M04_REAR_AXLE[2] + 72]) hydraulic_caliper();
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_swingarm();
