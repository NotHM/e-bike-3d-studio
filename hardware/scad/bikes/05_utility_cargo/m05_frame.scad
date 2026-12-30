include <params.scad>
module part_m05_frame() {
    headtube(M05_HEAD_TOP, M05_HEAD_BOT, od = 56, id = 36);
    // Front steering cowl clearing front mudguard (z >= 605 forward of x = 380, x <= 355 below z = 580)
    rotate([90, 0, 0])
        linear_extrude(height = 200, center = true)
            polygon([
                [278, 290], [344, 290], [344, 574],
                [364, 616], [400, 640], [498, 704],
                [524, 790], [516, 855], [478, 948],
                [362, 948], [296, 845], [278, 560]
            ]);
    // Lower step-through structural pan (front trimmed to x = 320 mm) & textured cargo floorboard
    translate([25, 0, 268]) chamfered_box([590, 258, 62], bevel = 10, r = 18);
    translate([40, 0, 305]) chamfered_box([460, 236, 18], bevel = 4, r = 12);
    // Rear structural skirt with sculpted concave rear wheel-well (>= 35 mm clear of rear wheel & fender)
    rotate([90, 0, 0])
        linear_extrude(height = 224, center = true)
            polygon([
                [-168, 246], [-304, 246], [-310, 442],
                [-380, 586], [-550, 672], [-286, 736],
                [-168, 480]
            ]);
    // Perimeter side trim rails & knurled pegs
    for (s = [-1, 1]) {
        tube_between([-190, s * 129, 292], [285, s * 129, 292], r = 7);
        for (px = [20, -220])
            translate([px, s * 172, 285]) rotate([90, 0, 0]) cylinder(d = 25, h = 78, center = true, $fn = FN_LOW);
    }
    // Dual-leg center stand resting cleanly on Z = 0
    for (sy = [-100, 100])
        tube_between([-240, sy, 260], [-360, sy, 12], r = 12);
    tube_between([-360, -100, 12], [-360, 100, 12], r = 12);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_frame();
