include <params.scad>
module part_m09_front_wheel() {
    translate(M09_FRONT_AXLE) fat_wheel(outer_r = 310, tube_r = 65, spoke_style = "split5", tread_style = "street", has_motor = false, disc_side = 1, disc_r = 145);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_front_wheel();
