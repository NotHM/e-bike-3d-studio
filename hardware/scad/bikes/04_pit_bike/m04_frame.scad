include <params.scad>
module part_m04_frame() {
    headtube(M04_HEAD_TOP, M04_HEAD_BOT, od = 56, id = 36);
    for (s = [-1, 1]) {
        tube_between([350, s * 33, 880], [220, s * 95, 870], r = 17);
        tube_between([220, s * 95, 870], [-240, s * 95, 820], r = 17);
        curved_tube([[370, s * 38, 830], [310, s * 95, 450], [240, s * 95, 290], [-220, s * 95, 280]], r = 17);
        tube_between([-220, s * 95, 280], [-240, s * 95, 820], r = 17);
        tube_between([-240, s * 95, 820], [-720, s * 95, 670], r = 15);
        translate([0, s * 95, 0])
            truss_plate_xz([[-240, 820], [-640, 695], [-570, 640], [-220, 560]],
                           [[[-275, 775], [-355, 750], [-345, 665], [-265, 625]]], thick_y = 8);
    }
    curved_tube([[-640, -95, 700], [-780, -60, 660], [-810, 0, 650], [-780, 60, 660], [-640, 95, 700]], r = 14);
    // Cross-braces including welded upper monoshock mount bridge between rear frame masts
    tube_between([220, -95, 870], [220, 95, 870], r = 14);
    tube_between([-240, -95, 820], [-240, 95, 820], r = 14);
    tube_between([-237, -95, 730], [-237, 95, 730], r = 14);
    tube_between([-220, -95, 280], [-220, 95, 280], r = 16);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_frame();
