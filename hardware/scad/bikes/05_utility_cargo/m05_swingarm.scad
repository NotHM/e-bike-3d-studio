include <params.scad>
module part_m05_swingarm() {
    // Pivot barrel & stiffener yoke bridge ahead of rear tire
    translate([-250, 0, 310]) rotate([90, 0, 0]) cylinder(d = 50, h = 214, center = true, $fn = FN_LOW);
    translate([-335, 0, 308]) chamfered_box([44, 206, 42], bevel = 3, r = 8);
    // Tapered cast-alloy box-section arms & CNC axle blocks
    for (sy = [-104, 104]) {
        hull() {
            translate([-250, sy * 0.94, 310]) chamfered_box([32, 32, 60], bevel = 4, r = 6);
            translate([M05_REAR_AXLE[0], sy, M05_REAR_AXLE[2]]) chamfered_box([48, 24, 44], bevel = 3, r = 6);
        }
    }
    // Post-mount rear hydraulic caliper at y = +72 mm (z_three = -0.072), disc_r = 90 mm
    cal_pos = [M05_REAR_AXLE[0] + 52, 72, M05_REAR_AXLE[2] + 64];
    translate(cal_pos) hydraulic_caliper();
    translate([cal_pos[0], 94, M05_REAR_AXLE[2] + 36]) chamfered_box([62, 14, 56], bevel = 2, r = 6);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_swingarm();
