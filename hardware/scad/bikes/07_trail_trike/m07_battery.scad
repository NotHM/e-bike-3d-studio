include <params.scad>
module m07_batt_lid() {
    hinged_compartment_lid(span_x = 180, width_y = 94, thick_z = 10, corner_r = 10, hinge_len = 56);
}
module part_m07_battery() {
    if (MODE == "print") {
        translate([90, 0, 10]) rotate([180, 0, 0]) m07_batt_lid();
    } else {
        translate([191, 0, 429]) rotate([0, -14.9, 0]) {
            removable_battery_pack(size = [330, 92, 114], r = 14, with_handle = false, with_louvers = 3);
            translate([90, -47, 58]) rotate([0, 0, 180]) rotate([M07_HATCH_OPEN, 0, 0]) m07_batt_lid();
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m07_battery();
