include <params.scad>
module part_m05_lights() {
    // Vertical front LED headlamp blade seated flush on upper steering cowl
    translate([518, 0, 818]) rotate([0, -9.2, 0]) chamfered_box([24, 72, 156], bevel = 4, r = 6);
    // Rear tail bar & neutral plate bracket mounted behind stretched rear mudguard
    tube_between([-897, 0, 452], [-940, 0, 456], r = 9);
    translate([-950, 0, 458]) chamfered_box([24, 125, 24], bevel = 4, r = 5);
    translate([-960, 0, 398]) rotate([0, 19.5, 0]) rounded_box([12, 140, 100], r = 3, segs = 2);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_lights();
