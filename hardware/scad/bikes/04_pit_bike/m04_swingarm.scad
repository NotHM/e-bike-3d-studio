include <params.scad>
module part_m04_swingarm() {
    translate([-220, 0, 280]) rotate([90, 0, 0]) cylinder(r = 22, h = 210, center = true, $fn = FN_LOW);
    for (s = [-1, 1]) {
        tube_between([-220, s * 93, 280], [M04_REAR_AXLE[0], s * 106, M04_REAR_AXLE[2]], r = 16);
        translate([M04_REAR_AXLE[0], s * 106, M04_REAR_AXLE[2]]) axle_dropout();
        // Arched welded monoshock cross-bridge struts
        tube_between([-268, s * 95, 276], [-275, s * 26, 308], r = 13);
    }
    // Welded lower swingarm tie-tube & central monoshock clevis bridge (>= 22mm ahead of rear knobby tire)
    tube_between([-264, -95, 276], [-264, 95, 276], r = 13);
    tube_between([-275, -28, 308], [-275, 28, 308], r = 13);
    // Rear hydraulic brake caliper (discR=100, r=90, y=+74 / z_three=-0.074) + CNC billet mount stay
    translate([M04_REAR_AXLE[0] + 54, 74, M04_REAR_AXLE[2] + 72]) hydraulic_caliper();
    tube_between([M04_REAR_AXLE[0] + 54, 104, M04_REAR_AXLE[2] + 8],
                 [M04_REAR_AXLE[0] + 54, 85, M04_REAR_AXLE[2] + 64], r = 6.5);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_swingarm();
