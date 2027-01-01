include <params.scad>
module part_m05_cargo_rack() {
    // 1. Frame-mounted non-steered 280 x 310 mm front cargo rack (center-headtube Y-yoke clears +/-28 deg lock)
    for (s = [-1, 1]) {
        sy = s * 152;
        tube_between([492, s * 18, 824], [655, s * 20, 765], r = 9.5);
        tube_between([504, s * 18, 768], [750, s * 20, 765], r = 8.5);
        tube_between([655, s * 20, 765], [765, sy, 765], r = 9);
        tube_between([655, sy, 765], [935, sy, 765], r = 9.5);
        tube_between([670, sy, 793], [920, sy, 793], r = 7);
        for (px = [670, 920])
            tube_between([px, sy, 765], [px, sy, 793], r = 7);
    }
    tube_between([655, -152, 765], [655, 152, 765], r = 9.5);
    tube_between([935, -152, 765], [935, 152, 765], r = 9.5);
    curved_tube([[880, -125, 765], [936, -106, 706], [948, 0, 696], [936, 106, 706], [880, 125, 765]], r = 7.5);
    for (i = [-2 : 2])
        translate([795, i * 56, 769]) chamfered_box([268, 36, 9], bevel = 2, r = 4);

    // 2. Heavy-duty 425 x 290 mm rear Euro-crate cargo platform & pannier hoops
    for (s = [-1, 1]) {
        sy = s * 142;
        tube_between([-520, sy, 722], [-940, sy, 722], r = 10);
        for (mx = [-550, -840])
            tube_between([mx, s * 94, 706], [mx, sy, 722], r = 9);
        tube_between([-480, s * 102, 655], [-880, sy, 722], r = 8.5);
        curved_tube([[-580, sy, 722], [-600, s * 146, 625], [-860, s * 146, 625], [-900, sy, 722]], r = 7.5);
    }
    tube_between([-520, -142, 722], [-520, 142, 722], r = 10);
    tube_between([-940, -142, 722], [-940, 142, 722], r = 10);
    for (i = [-2 : 2])
        translate([-730, i * 52, 726]) chamfered_box([405, 36, 10], bevel = 2, r = 4);

    // 3. Thin 6 mm full-coverage front & rear mudguards (radius = 326 mm, width = 132 mm)
    fender_arc(M05_FRONT_AXLE[0], M05_FRONT_AXLE[2], M05_FENDER_R, M05_FENDER_W, 42, 155);
    fender_arc(M05_REAR_AXLE[0],  M05_REAR_AXLE[2],  M05_FENDER_R, M05_FENDER_W, 28, 155);
    for (s = [-1, 1]) {
        curved_tube([
            [M05_FRONT_AXLE[0] - 12, s * M05_FORK_Y, M05_FRONT_AXLE[2] + 10],
            [M05_FRONT_AXLE[0] - 150, s * 96, M05_FRONT_AXLE[2] + 95],
            [M05_FRONT_AXLE[0] + M05_FENDER_R * cos(146), s * 64, M05_FRONT_AXLE[2] + M05_FENDER_R * sin(146)]
        ], r = 5);
        curved_tube([
            [M05_REAR_AXLE[0], s * 104, M05_REAR_AXLE[2]],
            [M05_REAR_AXLE[0] - 140, s * 98, M05_REAR_AXLE[2] + 90],
            [M05_REAR_AXLE[0] + M05_FENDER_R * cos(144), s * 64, M05_REAR_AXLE[2] + M05_FENDER_R * sin(144)]
        ], r = 5);
        tube_between([-710, s * 88, 722], [M05_REAR_AXLE[0] + M05_FENDER_R * cos(96), s * 62, M05_REAR_AXLE[2] + M05_FENDER_R * sin(96)], r = 5.5);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_cargo_rack();
