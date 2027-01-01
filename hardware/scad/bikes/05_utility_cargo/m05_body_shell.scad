include <params.scad>
module m05_organizer_tray() {
    // True hollow 3-compartment flush keel utility glovebox (<= 220x220 mm, supports OFF!)
    hollow_storage_housing(size = [198, 148, 32], wall = 3.5, floor_t = 3.5, corner_r = 12, dividers_x = [-30, 32]);
    // Forward static knuckle hinge pair aligned to +X edge
    translate([99, 0, 16]) hinge_knuckle_pair(total_len = 72, knuckle_od = 10, pin_d = 4.0, role = "housing");
}
module m05_organizer_lid() {
    hinged_compartment_lid(span_x = 198, width_y = 148, thick_z = 8.0, corner_r = 12, hinge_len = 72, with_snap = true, with_pull = true);
}
module part_m05_body_shell() {
    if (MODE == "print") {
        // Flat printable flush keel glovebox bay resting cleanly on Z = 0
        translate([0, 0, 16]) m05_organizer_tray();
    } else {
        // Sculpted front leg-shield cheeks & rear quarter aero blades
        for (s = [-1, 1]) {
            hull() {
                translate([268, s * 102, 400]) rounded_box([40, 26, 92], r = 8, segs = 2);
                translate([352, s * 82, 530])  rounded_box([40, 30, 124], r = 8, segs = 2);
                translate([476, s * 44, 808])  rounded_box([32, 24, 120], r = 8, segs = 2);
            }
            hull() {
                translate([-780, s * 104, 688]) rounded_box([30, 18, 56], r = 6, segs = 2);
                translate([-480, s * 106, 682]) rounded_box([40, 24, 72], r = 6, segs = 2);
                translate([-190, s * 104, 682]) rounded_box([30, 22, 62], r = 6, segs = 2);
            }
        }
        // Flush step-through top-keel utility glovebox + 75 deg hinged lid
        translate([125, 0, 412]) {
            m05_organizer_tray();
            translate([99, 0, 16]) rotate([0, M05_HATCH_OPEN, 0]) m05_organizer_lid();
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_body_shell();
