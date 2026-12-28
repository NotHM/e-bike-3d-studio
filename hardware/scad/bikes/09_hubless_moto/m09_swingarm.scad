include <params.scad>
module part_m09_swingarm() {
    translate([-260, 0, 340]) rotate([90, 0, 0]) cylinder(d = 48, h = 290, center = true, $fn = FN_MED);
    for (s = [-1, 1]) {
        translate([0, s * 138, 0])
            truss_plate_xz([[-260, 310], [-590, 315], [-590, 365], [-260, 375]], [], thick_y = 26);
        tube_between([-572, s * 138, 340], [-572, s * 62, 340], r = 16);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_swingarm();
