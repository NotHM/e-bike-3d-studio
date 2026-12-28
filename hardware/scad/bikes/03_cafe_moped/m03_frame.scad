include <params.scad>
module part_m03_frame() {
    headtube(M03_HEAD_TOP, M03_HEAD_BOT, od = 54, id = 36);
    for (s = [-1, 1]) {
        tube_between([400, s * 32, 880], [220, s * 86, 860], r = 16);
        tube_between([220, s * 86, 860], [-560, s * 86, 680], r = 16);
        tube_between([415, s * 34, 790], [180, s * 86, 300], r = 16);
        tube_between([180, s * 86, 300], [-220, s * 86, 290], r = 16);
        tube_between([-220, s * 86, 290], [-260, s * 86, 750], r = 16);
    }
    bb_shell(M03_BB, width = 136);
    tube_between([-560, -86, 680], [-560, 86, 680], r = 15);
    tube_between([220, -86, 860], [220, 86, 860], r = 14);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_frame();
