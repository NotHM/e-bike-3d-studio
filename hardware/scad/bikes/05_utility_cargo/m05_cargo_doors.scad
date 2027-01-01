include <params.scad>
module m05_pannier_clam_door(side = -1) {
    // Compound-curved trapezoidal clam-door parallel to rear shock inclination
    hull() {
        translate([-328, side * 12, -100]) sphere(r = 12, $fn = FN_LOW);
        translate([-228, side * 26, -124]) sphere(r = 12, $fn = FN_LOW);
        translate([-228, side * 26, 124])  sphere(r = 12, $fn = FN_LOW);
        translate([-10,  side * 16, -122]) sphere(r = 12, $fn = FN_LOW);
        translate([-10,  side * 16, 122])  sphere(r = 12, $fn = FN_LOW);
    }
    translate([-185, side * 34, 78]) rounded_box([56, 12, 28], r = 4, segs = 2);
}
module part_m05_cargo_doors() {
    for (side = [-1, 1]) {
        // Stationary recessed hard-shell inner pannier tub bolted to rear subframe
        translate([0, side * 112, 0])
            rotate([90, 0, 0])
                linear_extrude(height = 36, center = true)
                    polygon([[-505, 378], [-175, 378], [-175, 646], [-410, 646]]);
        // Hinged clam-door pivoting 75 deg around forward vertical spine [-174, side * 134, 512]
        translate([-174, side * 134, 512])
            rotate([0, 0, -side * M05_DOOR_OPEN])
                m05_pannier_clam_door(side);
        for (hz = [445, 585])
            translate([-174, side * 134, hz]) cylinder(d = 14, h = 26, center = true, $fn = FN_LOW);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_cargo_doors();
