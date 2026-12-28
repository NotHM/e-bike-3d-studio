include <params.scad>
module m09_charge_lid() {
    cylinder(d = 68, h = 14, center = true, $fn = FN_MED);
}
module part_m09_tank() {
    if (MODE == "print") {
        translate([0, 0, 7]) m09_charge_lid();
    } else {
        translate([160, 0, 875]) rotate([0, 9.7, 0]) chamfered_box([480, 210, 125], bevel = 24, r = 36);
        translate([254, 0, 932]) rotate([0, M09_CHARGE_OPEN, 0]) translate([-34, 0, 7]) m09_charge_lid();
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_tank();
