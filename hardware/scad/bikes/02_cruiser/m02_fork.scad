include <params.scad>

module part_m02_fork() {
    dual_crown_fork([350, 106, 1000], [350, -106, 1000], [760, 106, 330], [760, -106, 330],
                    upper_r = 18, lower_r = 23, caliper_pos = [696, 74, 422]);
    // Billet CNC axle dropout lugs + chrome dust wiper collars + pinch bolts + caliper post mount
    for (s = [-1, 1]) {
        color([0.78, 0.82, 0.88]) {
            translate([760, s * 106, 330]) chamfered_box([42, 18, 50], bevel = 3, r = 8);
            translate([535, s * 106, 695]) rotate([0, 31, 0]) cylinder(d = 50, h = 22, center = true, $fn = FN_LOW);
        }
        // Upper & lower triple-tree pinch SHCS bolts (252 mm crown width)
        color([0.86, 0.89, 0.93]) {
            translate([370, s * 128, 970]) rotate([-s * 90, 0, 0]) shcs_bolt(d = 6, shank_len = 14);
            translate([480, s * 128, 780]) rotate([-s * 90, 0, 0]) shcs_bolt(d = 6, shank_len = 14);
        }
    }
    color([0.78, 0.82, 0.88])
        tube_between([701, 106, 425], [696, 84, 422], r = 7.5);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_fork();
