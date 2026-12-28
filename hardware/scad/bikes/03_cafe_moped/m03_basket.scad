include <params.scad>
module m03_basket_box() {
    hollow_storage_housing(size = [180, 146, 86], wall = 4.0, floor_t = 4.0, corner_r = 14);
}
module part_m03_basket() {
    if (MODE == "print") {
        translate([0, 0, 43]) m03_basket_box();
    } else {
        translate([-370, 0, 625]) rotate([0, 13, 0]) m03_basket_box();
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_basket();
