include <params.scad>
module part_m05_battery() {
    if (MODE == "print") {
        // Print-oriented low-CG keel battery slide cradle (fits 220x220 bed)
        translate([0, 0, 7]) rounded_box([205, 178, 14], r = 8, segs = 3);
    } else {
        // Twin hot-swap 48V 15Ah (30Ah / 1,440Wh) cartridges nested inside low-CG keel (Z = 223..385 mm)
        translate([18, -M05_BATT_SLIDE, 312]) {
            translate([0, 0, -82]) rounded_box([415, 178, 14], r = 8, segs = 3);
            for (sy = [-44, 44])
                translate([0, sy, 0])
                    removable_battery_pack(size = [398, 80, 146], r = 14, with_handle = false, with_louvers = 4);
            // Right-side (Y = -104) quick-release lateral pull bar
            tube_between([-76, -104, 0], [112, -104, 0], r = 7.5);
            for (hx = [-72, 108])
                tube_between([hx, -84, 0], [hx, -104, 0], r = 6);
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_battery();
