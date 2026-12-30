include <params.scad>
module part_m09_battery() {
    truss_plate_xz([[-115, 230], [340, 230], [405, 500], [275, 678], [-115, 678]], [], thick_y = 184);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_battery();
