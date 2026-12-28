include <params.scad>
module part_m04_rear_wheel() {
    translate(M04_REAR_AXLE) fat_wheel(outer_r = 250, tube_r = 54, spoke_style = "wire", tread_style = "mx_knobby", has_motor = true, disc_side = 1, disc_r = 100);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_rear_wheel();
