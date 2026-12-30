include <params.scad>
module part_m03_swingarm() {
    for (s = [-1, 1]) {
        tube_between([-220, s * 96, 290], [M03_REAR_AXLE[0], s * 116, M03_REAR_AXLE[2]], r = 16);
        translate([M03_REAR_AXLE[0], s * 116, M03_REAR_AXLE[2]]) axle_dropout();
    }
    // Rear hydraulic caliper at y=+74mm on r=0.90*disc_r track, forward-upward clear of left rear coil shock
    translate([M03_REAR_AXLE[0] + 83, 74, M03_REAR_AXLE[2] + 44]) hydraulic_caliper();
    tube_between([M03_REAR_AXLE[0] + 83, 110, 323], [M03_REAR_AXLE[0] + 83, 84, M03_REAR_AXLE[2] + 42], r = 7.5);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_swingarm();
