include <params.scad>
module m05_single_door(side = -1) {
    hull() {
        translate([-160, 0, 325]) sphere(r = 12, $fn = FN_LOW);
        translate([255, 0, 325])  sphere(r = 12, $fn = FN_LOW);
        translate([255, 0, 695])  sphere(r = 12, $fn = FN_LOW);
        translate([20, 0, 775])   sphere(r = 12, $fn = FN_LOW);
        translate([-165, 0, 470]) sphere(r = 12, $fn = FN_LOW);
    }
    // Recessed pull handle pocket
    translate([205, side * 14, 655]) rounded_box([54, 14, 24], r = 4, segs = 2);
}
module part_m05_cargo_doors() {
    for (side = [-1, 1]) {
        translate([274, side * 127, 0])
            rotate([0, 0, side * M05_DOOR_OPEN])
                translate([-274, 0, 0])
                    m05_single_door(side);
        for (hz = [420, 640])
            translate([274, side * 126, hz]) cylinder(d = 14, h = 28, center = true, $fn = FN_LOW);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_cargo_doors();
