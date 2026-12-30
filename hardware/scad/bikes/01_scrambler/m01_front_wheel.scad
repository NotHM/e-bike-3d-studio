include <params.scad>
module part_m01_front_wheel() {
    translate(M01_FRONT_AXLE) fat_wheel(outer_r = 330, tube_r = 68, spoke_style = "split5", tread_style = "knobby", has_motor = false, disc_side = 1, disc_r = M01_DISC_R);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m01_front_wheel();
