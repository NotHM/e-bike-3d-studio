include <params.scad>
module part_m03_battery() {
    translate([-10, -M03_BATT_SLIDE, 495])
        removable_battery_pack(size = [290, 136, 175], r = 18, with_handle = true, with_louvers = 4);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_battery();
