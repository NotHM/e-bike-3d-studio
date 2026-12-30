include <params.scad>
module m05_organizer_tray() {
    // True hollow 3-compartment top organizer bay (<= 220x220 mm, supports OFF!)
    hollow_storage_housing(size = [196, 140, 36], wall = 4.0, floor_t = 4.0, corner_r = 14, dividers_x = [-28, 32]);
    // Rear static knuckle hinge pair aligned to +X edge
    translate([98, 0, 18]) hinge_knuckle_pair(total_len = 72, knuckle_od = 10, pin_d = 4.0, role = "housing");
}
module m05_organizer_lid() {
    hinged_compartment_lid(span_x = 198, width_y = 142, thick_z = 8.0, corner_r = 14, hinge_len = 72, with_snap = true, with_pull = true);
}
module part_m05_body_shell() {
    if (MODE == "print") {
        // Flat printable organizer bay resting cleanly on Z = 0
        translate([0, 0, 18]) m05_organizer_tray();
    } else {
        // Smooth organic composite monocoque arch (front leg shifted back to x_max <= 338 mm, seated onto lower pan)
        spine = [
            [282, 296], [285, 560], [282, 785], [200, 858], [60, 852], [-70, 815], [-190, 675]
        ];
        for (i = [0 : len(spine) - 2])
            hull() {
                translate([spine[i][0], 0, spine[i][1]]) rounded_box([80, 224, 80], r = 24, segs = 3);
                translate([spine[i+1][0], 0, spine[i+1][1]]) rounded_box([80, 224, 80], r = 24, segs = 3);
            }
        // Hollow top organizer tray + hinged lid
        translate([125, 0, 892]) rotate([0, 2.3, 0]) {
            m05_organizer_tray();
            translate([98, 0, 18]) rotate([0, M05_HATCH_OPEN, 0]) m05_organizer_lid();
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_body_shell();
