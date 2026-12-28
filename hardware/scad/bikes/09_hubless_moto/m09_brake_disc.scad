include <params.scad>
module part_m09_brake_disc() {
    translate([M09_REAR_CENTER[0], 82, M09_REAR_CENTER[2]]) {
        hubless_wavy_brake_disc();
        // 12 floating stainless carrier bobbins around outer rim lip
        color([0.78, 0.82, 0.88])
        rotate([90, 0, 0])
        for (i = [0 : 11]) {
            a = i * 30;
            translate([245 * cos(a), 245 * sin(a), 0])
                cylinder(d = 12, h = 12, center = true, $fn = 12);
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_brake_disc();
