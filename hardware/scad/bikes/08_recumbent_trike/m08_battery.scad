include <params.scad>
module part_m08_battery() {
    translate([-682, 165 + M08_BATT_SLIDE, 390])
        removable_battery_pack(size = [256, 58, 96], r = 12, with_handle = false, with_louvers = 2);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m08_battery();
