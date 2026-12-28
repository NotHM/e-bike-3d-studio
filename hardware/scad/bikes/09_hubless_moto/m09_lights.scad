include <params.scad>
module part_m09_lights() {
    rect_headlamp([645, 0, 745], size = [105, 145, 110]);
    translate([-784, 0, 865]) rotate([0, 90, 0]) rotate_extrude($fn = FN_MED) translate([31, 0, 0]) circle(r = 8.5, $fn = 12);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_lights();
