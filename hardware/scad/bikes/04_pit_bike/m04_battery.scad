include <params.scad>
module part_m04_battery() {
    translate([214, 0, 538])
        removable_battery_pack(size = [118, 148, 492], r = 24, with_handle = false, with_louvers = 5);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_battery();
