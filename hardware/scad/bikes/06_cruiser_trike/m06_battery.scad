include <params.scad>
module m06_hatch_lid() {
    hinged_compartment_lid(span_x = 180, width_y = 110, thick_z = 12, corner_r = 14, hinge_len = 60);
}
module part_m06_battery() {
    if (MODE == "print") {
        translate([90, 0, 12]) rotate([180, 0, 0]) m06_hatch_lid();
    } else {
        translate([100, 0, 600]) removable_battery_pack(size = [240, 88, 220], r = 16, with_handle = false, with_louvers = 3);
        translate([190, -47, 660]) rotate([0, 0, 180]) rotate([M06_HATCH_OPEN, 0, 0]) m06_hatch_lid();
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m06_battery();
