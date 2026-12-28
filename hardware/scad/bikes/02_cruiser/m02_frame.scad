include <params.scad>
module part_m02_frame() {
    headtube(M02_HEAD_TOP, M02_HEAD_BOT, od = 60, id = 38);
    curved_tube([[410, 0, 820], [360, 0, 560], [240, 0, 240], [-280, 0, 240]], r = 30);
    for (s = [-1, 1]) {
        curved_tube([[370, s * 28, 860], [60, s * 81, 740], [-240, s * 88, 670], [-640, s * 88, 640]], r = 17);
        tube_between([-240, s * 84, 250], [-240, s * 88, 670], r = 15);
    }
    tube_between([-640, -88, 640], [-640, 88, 640], r = 16);
    bb_shell(M02_BB, width = 136);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_frame();
