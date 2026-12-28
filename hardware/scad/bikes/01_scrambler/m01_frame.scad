include <params.scad>
module part_m01_frame() {
    headtube(M01_HEAD_TOP, M01_HEAD_BOT, od = 54, id = 36);
    for (s = [-1, 1]) {
        tube_between([390, s * 31, 830], [240, s * 96, 820], r = 16);
        tube_between([240, s * 96, 820], [-740, s * 96, 810], r = 16);
        tube_between([410, s * 35, 770], [220, s * 96, 340], r = 16);
        tube_between([220, s * 96, 340], [-260, s * 96, 330], r = 16);
        tube_between([-260, s * 96, 330], [-260, s * 96, 810], r = 16);
        tube_between([290, s * 96, 560], [-260, s * 96, 560], r = 14);
    }
    bb_shell(M01_BB, width = 136);
    tube_between([-740, -96, 810], [-740, 96, 810], r = 16);
    tube_between([240, -96, 820], [240, 96, 820], r = 14);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m01_frame();
