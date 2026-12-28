include <params.scad>
module part_m06_front_wheel_left() {
    translate([M06_FRONT_X, M06_TRACK_HALF, M06_FRONT_Z]) {
        fat_wheel(outer_r = 270, tube_r = 52, spoke_style = "wire", tread_style = "street", has_motor = true, disc_side = -1, disc_r = 95);
        // Tapered machined CNC billet cone hubcap + accent lock ring on outer (+Y) side
        color([0.78, 0.82, 0.88])
        translate([0, 58, 0]) rotate([-90, 0, 0]) cylinder(r1 = 64, r2 = 34, h = 22, center = true, $fn = FN_MED);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m06_front_wheel_left();
