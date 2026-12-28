include <params.scad>
module part_m01_battery() {
    translate([20, -M01_BATT_SLIDE, 651])
        removable_battery_pack(size = [410, 140, 166], r = 18, with_handle = false, with_louvers = 3);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m01_battery();
