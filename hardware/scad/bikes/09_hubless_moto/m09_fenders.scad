include <params.scad>
module part_m09_fenders() {
    fender_arc(M09_REAR_CENTER[0], M09_REAR_CENTER[2], 362, 160, 117, 189);
    for (s = [-1, 1])
        curved_tube([[-560, s * 138, 340], [-980, s * 143, 350], [-1110, s * 75, 440], [-1120, 0, 460]], r = 10);
    translate([-1130, 0, 480]) rotate([0, -24, 0]) rounded_box([15, 170, 140], r = 4, segs = 2);
    side_kickstand([-220, 135, 230], [-340, 220, 0]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_fenders();
