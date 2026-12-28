include <params.scad>
module part_m07_front_wheel_right() {
    translate([M07_FRONT_X, -M07_TRACK_HALF, M07_FRONT_Z])
        fat_wheel(outer_r = 320, tube_r = 44, spoke_style = "wire", tread_style = "mx_knobby", has_motor = false, disc_side = 1, disc_r = 100);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m07_front_wheel_right();
