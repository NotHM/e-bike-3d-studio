include <params.scad>
module part_m07_frame() {
    headtube([420, 0, 940], [480, 0, 240], od = 52, id = 34);
    translate([540, 0, 340]) rounded_box([102, 130, 220], r = 10, segs = 3);
    for (s = [-1, 1]) {
        tube_between([440, s * 34, 720], [-240, s * 55, 640], r = 16);
        tube_between([460, s * 34, 500], [-180, s * 55, 330], r = 16);
        tube_between([-240, s * 55, 640], [-180, s * 55, 330], r = 14);
    }
    tube_between([-180, 0, 330], [-280, 0, 760], r = 21);
    bb_shell(M07_BB, width = 136);
    side_kickstand([-220, 60, 310], [-400, 200, 0]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m07_frame();
