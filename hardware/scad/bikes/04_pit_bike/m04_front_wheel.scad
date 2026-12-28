include <params.scad>
module part_m04_front_wheel() {
    translate(M04_FRONT_AXLE) fat_wheel(outer_r = 340, tube_r = 54, spoke_style = "wire", tread_style = "mx_knobby", has_motor = false, disc_side = 1, disc_r = 125);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_front_wheel();
