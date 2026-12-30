include <params.scad>
module part_m01_fenders() {
    // Front fat-tire mudguard (r = 356 mm, w = 136 mm, trimmed tail clearing downtubes > 30 mm at ±25 deg)
    fender_arc(
        M01_FRONT_AXLE[0], M01_FRONT_AXLE[2],
        M01_FENDER_RADIUS, M01_FENDER_WIDTH,
        M01_FRONT_FENDER_DEG[0], M01_FRONT_FENDER_DEG[1]
    );
    // CNC billet crown mounting pad mating cleanly to fork arch clevis ear
    translate([502.4, 0, 670.8])
        rotate([0, -23.5, 0])
            cube([9, 28, 11], center = true);

    // Rear fat-tire mudguard (r = 356 mm, w = 136 mm)
    fender_arc(
        M01_REAR_AXLE[0], M01_REAR_AXLE[2],
        M01_FENDER_RADIUS, M01_FENDER_WIDTH,
        M01_REAR_FENDER_DEG[0], M01_REAR_FENDER_DEG[1]
    );
    // 4-point outboard-bowed rear fender clearance stays clearing tire sidewall (±112 mm) until r = 362 mm
    for (s = [-1, 1]) {
        curved_tube([
            [M01_REAR_AXLE[0], s * 114, M01_REAR_AXLE[2]],
            [-777.5, s * 115, 468.9],
            [-891.5, s * 112, 569.4],
            [-887.0, s * 68,  565.4]
        ], r = 6);
    }

    side_kickstand([-240, 96, 310], [-420, 220, 0]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m01_fenders();
