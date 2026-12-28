include <params.scad>
module part_m06_frame() {
    headtube([300, 0, 770], [330, 0, 600], od = 50, id = 34);
    for (s = [-1, 1]) {
        tube_between([300, s * 32, 730], [820, s * 55, 330], r = 16);
        tube_between([320, s * 32, 620], [820, s * 55, 240], r = 15);
        curved_tube([[300, s * 32, 740], [60, s * 55, 750], [-240, s * 75, 680], [-520, s * 88, 560], [M06_REAR_AXLE[0], s * 95, M06_REAR_AXLE[2]]], r = 16);
        curved_tube([[320, s * 32, 620], [180, s * 55, 270], [80, s * 60, 230], [-240, s * 75, 270], [M06_REAR_AXLE[0], s * 95, M06_REAR_AXLE[2]]], r = 16);
        translate([M06_REAR_AXLE[0], s * 95, M06_REAR_AXLE[2]]) axle_dropout();
    }
    coil_shock([-120, 0, 440], [-240, 0, 310], piggyback = false);
    bb_shell(M06_BB, width = 132);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m06_frame();
