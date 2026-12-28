include <params.scad>
module part_m08_front_wheel_right() {
    translate([M08_FRONT_X, -M08_TRACK_HALF, M08_FRONT_Z])
        fat_wheel(outer_r = 260, tube_r = 30, spoke_style = "wire", tread_style = "street", has_motor = false, disc_side = 1, disc_r = 90);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m08_front_wheel_right();
