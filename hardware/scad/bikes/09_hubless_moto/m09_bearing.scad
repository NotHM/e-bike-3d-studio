include <params.scad>
module part_m09_bearing() {
    translate([M09_REAR_CENTER[0], -68, M09_REAR_CENTER[2]]) {
        hubless_slewing_bearing();
        // Dual labyrinth dust seal lips flanking crossed-roller raceway
        rotate([90, 0, 0]) {
            color([0.12, 0.14, 0.18])
            for (sz = [-1, 1]) {
                translate([0, 0, sz * 15.5])
                    linear_extrude(height = 2.4, center = true)
                        difference() {
                            circle(r = 228, $fn = FN_FINE);
                            circle(r = 190, $fn = FN_FINE);
                        }
            }
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_bearing();
