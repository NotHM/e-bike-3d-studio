include <params.scad>
module part_m06_front_wheel_right() {
    translate([M06_FRONT_X, -M06_TRACK_HALF, M06_FRONT_Z]) {
        fat_wheel(outer_r = 270, tube_r = 52, spoke_style = "wire", tread_style = "street", has_motor = false, disc_side = 1, disc_r = 95);
        // Machined billet alloy hub drum (clears inward r=86mm caliper) + tapered outer cone hubcap on (-Y) side
        color([0.14, 0.16, 0.19])
        rotate([90, 0, 0]) cylinder(r = 54, h = 92, center = true, $fn = FN_MED);
        color([0.78, 0.82, 0.88])
        translate([0, -56, 0]) rotate([90, 0, 0]) cylinder(r1 = 56, r2 = 32, h = 22, center = true, $fn = FN_MED);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m06_front_wheel_right();
