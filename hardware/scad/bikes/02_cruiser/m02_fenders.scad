include <params.scad>
module part_m02_fenders() {
    // Front fender (354 mm radius, 136 mm width) passing cleanly between ±106 mm fork sliders
    fender_arc(M02_FRONT_AXLE[0], M02_FRONT_AXLE[2], 354, 136, 81, 153);
    f_lip_x  = M02_FRONT_AXLE[0] + 354 * cos(147.6);
    f_lip_z  = M02_FRONT_AXLE[2] + 354 * sin(147.6);
    f_shld_x = M02_FRONT_AXLE[0] + 366 * cos(147.6);
    f_shld_z = M02_FRONT_AXLE[2] + 366 * sin(147.6);
    for (s = [-1, 1]) {
        // Horizontal billet fork-bridge tabs + outboard-bowed lower front fender stays
        color([0.78, 0.82, 0.88])
            translate([573, s * 74.2, 630]) cube([16, 16.5, 14], center = true);
        curved_tube([
            [734,      s * 106, 311],
            [605,      s * 114, 398],
            [f_shld_x, s * 108, f_shld_z],
            [f_lip_x,  s * 68,  f_lip_z]
        ], r = 5.5);
        color([0.78, 0.82, 0.88])
            translate([f_lip_x, s * 69, f_lip_z]) rotate([90, 0, 0]) cylinder(r = 8, h = 8, center = true, $fn = FN_LOW);
    }

    // Rear fender (342 mm radius, 140 mm width, 57.6..162 deg) + billet crown tabs + 4-point outboard-bowed stays
    fender_arc(M02_REAR_AXLE[0], M02_REAR_AXLE[2], 342, 140, 57.6, 162);
    r_lip_x  = M02_REAR_AXLE[0] + 342 * cos(140.4);
    r_lip_z  = M02_REAR_AXLE[2] + 342 * sin(140.4);
    r_shld_x = M02_REAR_AXLE[0] + 360 * cos(140.4);
    r_shld_z = M02_REAR_AXLE[2] + 360 * sin(140.4);
    for (s = [-1, 1]) {
        color([0.78, 0.82, 0.88])
            translate([-640, s * 44, 672.2]) cube([18, 12, 8.5], center = true);
        curved_tube([
            [M02_REAR_AXLE[0], s * 114, M02_REAR_AXLE[2]],
            [-790,             s * 112, 425],
            [r_shld_x,         s * 108, r_shld_z],
            [r_lip_x,          s * 68,  r_lip_z]
        ], r = 5.5);
        color([0.78, 0.82, 0.88])
            translate([r_lip_x, s * 70, r_lip_z]) rotate([90, 0, 0]) cylinder(r = 8, h = 8, center = true, $fn = FN_LOW);
    }

    side_kickstand([-240, 90, 250], [-360, 220, 0]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_fenders();
