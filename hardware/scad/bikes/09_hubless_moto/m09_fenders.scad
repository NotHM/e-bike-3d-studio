include <params.scad>
module part_m09_fenders() {
    // 24mm clean radial gap over 348mm tire, 215mm wide covering 200mm sport tire
    fender_arc(M09_REAR_CENTER[0], M09_REAR_CENTER[2], 372, 215, 117, 189, thick = 10);
    // Twin billet hugger arms routing outboard (y = ±144 -> ±148) clear of ±118mm sidewalls, turning inward behind x = -1125
    for (s = [-1, 1]) {
        curved_tube([
            [-560, s * 144, 340],
            [-840, s * 148, 340],
            [-1080, s * 148, 360],
            [-1125, s * 130, 400],
            [-1145, 0, 460]
        ], r = 10);
        tube_between([-1125, s * 130, 400], [-1110, s * 102, 392], r = 8);
    }
    tube_between([-1102, 0, 458], [-1145, 0, 465], r = 10);
    translate([-1148, 0, 480]) rotate([0, -24, 0]) rounded_box([15, 170, 140], r = 4, segs = 2);
    side_kickstand([-220, 135, 230], [-340, 220, 0]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_fenders();
