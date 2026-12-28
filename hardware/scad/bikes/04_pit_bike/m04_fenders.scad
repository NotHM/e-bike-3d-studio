include <params.scad>
module part_m04_fenders() {
    hull() {
        translate([420, 0, 768]) rounded_box([24, 136, 20], r = 6, segs = 2);
        translate([640, 0, 805]) rounded_box([32, 132, 18], r = 5, segs = 2);
        translate([850, 0, 752]) rounded_box([20, 60, 12], r = 4, segs = 2);
    }
    fender_arc(M04_REAR_AXLE[0], M04_REAR_AXLE[2], 275, 125, 40, 100);
    side_kickstand([-240, 95, 280], [-420, 200, 0]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_fenders();
