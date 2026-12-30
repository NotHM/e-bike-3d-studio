include <params.scad>
module part_m07_swingarm() {
    for (s = [-1, 1]) {
        tube_between([-240, s * 100, 330], [M07_REAR_AXLE[0], s * 114, M07_REAR_AXLE[2]], r = 15);
        tube_between([-260, s * 68, 540], [M07_REAR_AXLE[0], s * 114, M07_REAR_AXLE[2]], r = 12);
        translate([M07_REAR_AXLE[0], s * 114, M07_REAR_AXLE[2]]) axle_dropout();
    }
    // Upper swingarm crossbar cleanly ahead of rear tire for front fender bridge mount
    tube_between([-352, -78, 492], [-352, 78, 492], r = 11);
    // Rear hydraulic caliper centered on rotor plane y = +72 mm (Three.js z = -0.072), r = 90 mm on discR = 100 mm
    tube_between([M07_REAR_AXLE[0] + 45, 109, M07_REAR_AXLE[2] + 24], [M07_REAR_AXLE[0] + 45, 83, M07_REAR_AXLE[2] + 69], r = 6.5);
    translate([M07_REAR_AXLE[0] + 45, 72, M07_REAR_AXLE[2] + 78])
        rotate([0, 30, 0])
            hydraulic_caliper();
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m07_swingarm();
