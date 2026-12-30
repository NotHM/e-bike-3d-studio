include <params.scad>
module part_m05_front_wheel() {
    translate(M05_FRONT_AXLE)
        fat_wheel(outer_r = M05_WHEEL_R, tube_r = M05_TIRE_TUBE, spoke_style = "aero_disc", tread_style = "street", has_motor = false, disc_side = 1, disc_r = M05_DISC_R);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_front_wheel();
