include <params.scad>
module part_m05_seat() {
    // Sculpted thick rider bench pivoting 58 deg forward around [-155, 0, 710]
    for (sy = [-52, 52])
        translate([-155, sy, 710]) rotate([90, 0, 0]) cylinder(d = 16, h = 26, center = true, $fn = FN_LOW);
    translate([-155, 0, 710])
        rotate([0, -M05_SEAT_OPEN, 0]) {
            translate([-168, 0, 4]) chamfered_box([355, 208, 16], bevel = 3, r = 22);
            hull() {
                translate([-340, 0, 48]) rounded_box([40, 224, 72], r = 22, segs = 3);
                translate([-200, 0, 44]) rounded_box([60, 236, 76], r = 24, segs = 3);
                translate([-15,  0, 34]) rounded_box([30, 156, 50], r = 18, segs = 3);
            }
        }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_seat();
