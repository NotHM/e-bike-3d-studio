include <params.scad>
module part_m04_fenders() {
    // High-mount sculpted MX beak hull starting cleanly forward of lower triple clamp (x=460..860, z=782..752)
    hull() {
        translate([466, 0, 782]) rounded_box([12, 112, 14], r = 4, segs = 2);
        translate([540, 0, 800]) rounded_box([24, 136, 20], r = 6, segs = 2);
        translate([660, 0, 802]) rounded_box([24, 128, 18], r = 6, segs = 2);
    }
    hull() {
        translate([660, 0, 802]) rounded_box([24, 128, 18], r = 6, segs = 2);
        translate([770, 0, 782]) rounded_box([20, 96, 14], r = 5, segs = 2);
        translate([855, 0, 752]) rounded_box([10, 56, 10], r = 3, segs = 2);
    }
    // Forward-cantilevered CNC billet bracket flush on lower triple clamp front face ([470, ±32, 789]) to beak underside ([484, ±32, 781])
    for (s = [-1, 1]) {
        tube_between([470, s * 32, 789], [484, s * 32, 781], r = 6);
    }
    translate([478, 0, 779]) rounded_box([36, 84, 10], r = 4, segs = 2);

    // Rear wheel hugger (radius=276, width=128) + bowed top-mounted swingarm stays clearing tire & swingarm tubes
    fender_arc(M04_REAR_AXLE[0], M04_REAR_AXLE[2], 276, 128, 40, 100);
    for (s = [-1, 1]) {
        curved_tube([
            [-410, s * 101, 278],
            [-395, s * 106, 392],
            [-402, s * 104, 490],
            [-403, s * 82,  489],
            [-402, s * 58,  483]
        ], r = 6.5);
    }

    side_kickstand([-240, 95, 280], [-420, 200, 0]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_fenders();
