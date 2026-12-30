include <params.scad>
module part_m02_lights() {
    round_headlamp([510, 0, 900], outer_r = 78, depth = 100);
    tool_roll_bag([535, 0, 765], radius = 66, length = 250);
    for (s = [-1, 1]) {
        tube_between([410, s * 105, 900], [500, s * 75, 900], r = 8);
        tube_between([485, s * 105, 765], [530, s * 75, 765], r = 7);
    }
    // Rear LED taillight mounted flush on outer rear fender surface (angle = 144 deg, r = 354 mm, tangent-aligned)
    translate([M02_REAR_AXLE[0] + 354 * cos(144), 0, M02_REAR_AXLE[2] + 354 * sin(144)])
        rotate([0, -144, 0]) {
            translate([1.5, 0, 0]) rounded_box([10, 72, 32], r = 3, segs = 2);
            translate([13,  0, 0]) rounded_box([14, 64, 26], r = 4, segs = 2);
        }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_lights();
