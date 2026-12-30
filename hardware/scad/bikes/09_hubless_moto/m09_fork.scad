include <params.scad>
module part_m09_fork() {
    dual_crown_fork([525, 100, 840], [525, -100, 840], [790, 100, 310], [790, -100, 310],
                    upper_r = 26, lower_r = 19, has_caliper = false);
    // Dual slotted 4-piston radial-mount calipers centered on y = ±64mm at r = 132mm (6mm rotor slot, slim inboard cheek |y| >= 56.5mm)
    for (s = [-1, 1]) {
        translate([M09_FRONT_AXLE[0] - 93, s * 64, M09_FRONT_AXLE[2] + 93])
            rotate([0, -135, 0]) {
                color([0.14, 0.16, 0.20]) {
                    // Outboard piston cheek & slim 4.5mm inboard pad cheek straddling 6mm rotor slot
                    translate([1, s * 10, 0]) rounded_box([42, 14, 62], r = 3, segs = 2);
                    translate([1, -s * 5.25, 0]) rounded_box([42, 4.5, 62], r = 1.5, segs = 2);
                    // Outer radial bridge straddling above 145mm rotor outer edge (r = 147..153.5mm)
                    translate([18.75, s * 4.75, 0]) rounded_box([6.5, 24.5, 62], r = 2, segs = 2);
                }
                color([0.78, 0.82, 0.88])
                for (sz = [-15.5, 15.5]) {
                    translate([-2, s * 18, sz]) rotate([90, 0, 0]) cylinder(d = 18, h = 3.5, center = true, $fn = 10);
                    translate([-2, -s * 6.4, sz]) rotate([90, 0, 0]) cylinder(d = 15, h = 2.0, center = true, $fn = 10);
                }
            }
        // Twin outboard radial-mount standoffs staying clear of rotor plane (|y| >= 68mm)
        color([0.24, 0.27, 0.33]) {
            tube_between([718, s * 96, 404], [708, s * 75, 424], r = 7.5);
            tube_between([752, s * 96, 326], [698, s * 75, 382], r = 7.5);
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_fork();
