include <params.scad>
module part_m08_battery() {
    // Flush CNC billet clamps gripping widened left (+Y in SCAD) lower stay [-320, 72, 340] -> [-780, 108, 330]
    clamps = [
        [-555, 90.4, 334.9],
        [-635, 96.7, 333.2]
    ];
    for (c = clamps) {
        color([0.16, 0.18, 0.22]) {
            translate([c[0], c[1] + 18, c[2]]) rounded_box([28, 16, 26], r = 2, segs = 2);
            translate([c[0], c[1] + 12, c[2] + 15]) rounded_box([26, 20, 8], r = 2, segs = 1);
            translate([c[0], c[1] + 12, c[2] - 15]) rounded_box([26, 20, 8], r = 2, segs = 1);
        }
        color([0.78, 0.82, 0.88]) {
            tube_between([c[0], c[1] + 22, c[2]], [c[0], 132, c[2]], r = 10);
            tube_between([c[0], 132, c[2]], [c[0], 132, 395], r = 10);
        }
    }
    // Diagonal X-brace stabilizing struts & CNC aluminum side-rail carrier plate
    color([0.78, 0.82, 0.88]) {
        tube_between([-555, 112, 335], [-635, 132, 388], r = 9);
        tube_between([-635, 118, 333], [-555, 132, 388], r = 9);
        translate([-682, 131, 386]) rounded_box([282, 10, 86], r = 3, segs = 2);
    }
    color([0.16, 0.18, 0.22]) {
        translate([-682, 165, 338]) rounded_box([282, 76, 12], r = 3, segs = 2);
        for (ex = [-820, -544])
            translate([ex, 165, 380]) rounded_box([12, 74, 80], r = 3, segs = 2);
    }

    // Slide-out 48V 15Ah side-rail lithium pack
    translate([-682, 165 + M08_BATT_SLIDE, 390])
        removable_battery_pack(size = [256, 58, 96], r = 12, with_handle = false, with_louvers = 2);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m08_battery();
