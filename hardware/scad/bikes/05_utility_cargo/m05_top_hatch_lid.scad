include <params.scad>
use <m05_body_shell.scad>
module part_m05_top_hatch_lid() {
    if (MODE == "print") {
        // Print upside-down / flat outer face at Z = 0 (zero overhangs!)
        translate([99, 0, 8]) rotate([180, 0, 0]) m05_organizer_lid();
    } else {
        translate([223, 0, 910]) rotate([0, M05_HATCH_OPEN, 0]) m05_organizer_lid();
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_top_hatch_lid();
