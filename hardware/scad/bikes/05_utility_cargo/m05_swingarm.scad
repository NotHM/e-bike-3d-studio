include <params.scad>
module part_m05_swingarm() {
    for (sy = [-114, 114]) {
        tube_between([-260, sy * 0.9, 290], [M05_REAR_AXLE[0], sy, M05_REAR_AXLE[2]], r = 22);
        translate([M05_REAR_AXLE[0], sy, M05_REAR_AXLE[2]]) rotate([90, 0, 0]) cylinder(d = 76, h = 24, center = true, $fn = FN_LOW);
    }
    translate([M05_REAR_AXLE[0] + 55, 72, M05_REAR_AXLE[2] + 72]) hydraulic_caliper();
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_swingarm();
