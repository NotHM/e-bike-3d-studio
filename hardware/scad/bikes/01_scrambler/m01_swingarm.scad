include <params.scad>
module part_m01_swingarm() {
    for (s = [-1, 1]) {
        tube_between([-260, s * 100.3, 340], [M01_REAR_AXLE[0], s * 114, M01_REAR_AXLE[2]], r = 15);
        translate([M01_REAR_AXLE[0], s * 114, M01_REAR_AXLE[2]]) axle_dropout();
    }
    // Rear hydraulic brake caliper aligned on outer rotor track (r = 99 mm, y = +74 mm)
    translate(M01_REAR_CALIPER_POS)
        rotate([0, 32.1, 0])
            hydraulic_caliper();
    tube_between([-545, 111, 365], [-567.3, 85, 409.8], r = 7);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m01_swingarm();
