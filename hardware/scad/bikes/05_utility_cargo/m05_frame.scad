include <params.scad>
module part_m05_frame() {
    headtube(M05_HEAD_TOP, M05_HEAD_BOT, od = 56, id = 36);
    // Front steering cowl
    translate([375, 0, 680]) chamfered_box([110, 180, 500], bevel = 16, r = 24);
    // Lower step-through structural pan & textured cargo floorboard
    translate([30, 0, 268]) chamfered_box([600, 258, 62], bevel = 10, r = 18);
    translate([40, 0, 305]) chamfered_box([460, 236, 18], bevel = 4, r = 12);
    // Rear structural skirt housing electronics
    translate([-315, 0, 485]) rotate([0, 16, 0]) chamfered_box([230, 212, 460], bevel = 14, r = 20);
    // Perimeter side trim rails & knurled pegs
    for (s = [-1, 1]) {
        tube_between([-190, s * 129, 292], [290, s * 129, 292], r = 7);
        for (px = [20, -220])
            translate([px, s * 172, 285]) rotate([90, 0, 0]) cylinder(d = 25, h = 78, center = true, $fn = FN_LOW);
    }
    // Dual-leg center stand resting cleanly on Z = 0
    for (sy = [-100, 100])
        tube_between([-240, sy, 260], [-360, sy, 12], r = 12);
    tube_between([-360, -100, 12], [-360, 100, 12], r = 12);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_frame();
