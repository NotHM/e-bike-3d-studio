include <params.scad>
module part_m05_swingarm() {
    for (sy = [-114, 114]) {
        tube_between([-260, sy * 0.9, 290], [M05_REAR_AXLE[0], sy, M05_REAR_AXLE[2]], r = 22);
        translate([M05_REAR_AXLE[0], sy, M05_REAR_AXLE[2]]) rotate([90, 0, 0]) cylinder(d = 76, h = 24, center = true, $fn = FN_LOW);
    }
    // Rear hydraulic brake caliper aligned at y = +74 mm (z_3 = -0.074), r = 95 mm on disc_r = 105 mm
    cal_pos = [M05_REAR_AXLE[0] + 58.5, 74, M05_REAR_AXLE[2] + 74.9];
    translate(cal_pos) hydraulic_caliper();
    tube_between([cal_pos[0], 108, M05_REAR_AXLE[2] + 2],
                 [cal_pos[0], 88, cal_pos[2] - 6], r = 11);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_swingarm();
