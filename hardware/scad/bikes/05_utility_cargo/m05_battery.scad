include <params.scad>
module part_m05_battery() {
    if (MODE == "print") {
        // Print-oriented removable battery base slide cradle
        translate([0, 0, 9]) rounded_box([200, 150, 18], r = 10, segs = 3);
    } else {
        translate([45, -M05_BATT_SLIDE, 376]) {
            removable_battery_pack(size = [320, 156, 108], r = 18, with_handle = true, with_louvers = 4);
            translate([0, 0, -59]) rounded_box([355, 170, 12], r = 8, segs = 3);
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_battery();
