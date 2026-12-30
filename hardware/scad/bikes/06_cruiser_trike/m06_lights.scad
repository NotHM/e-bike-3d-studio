include <params.scad>
module part_m06_lights() {
    tube_between([310, 0, 690], [380, 0, 690], r = 9);
    round_headlamp([400, 0, 690], outer_r = 38, depth = 55);
    // Billet under-saddle taillight L-bracket anchored cleanly to seatpost mast (15mm+ above rear tire crown z=680)
    color([0.78, 0.82, 0.88]) {
        tube_between([-460, 0, 645], [-625, 0, 670], r = 6.5);
        tube_between([-625, 0, 670], [-636, 0, 695], r = 6.5);
        translate([-640, 0, 695]) rounded_box([16, 88, 18], r = 3, segs = 2);
    }
    color([0.94, 0.27, 0.27])
    translate([-650, 0, 695]) rounded_box([10, 82, 14], r = 3, segs = 2);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m06_lights();
