// =============================================================================
// ebike_scad/tests/test_printability.scad — FDM Print-Mode Part Grounding Suite
// =============================================================================
// Exports one flat, print-oriented part per invocation via -D PART="<id>".
// Every part must be watertight, grounded at Z = 0.000 mm, bed contact >= 50 mm^2,
// overhang <= 3.5%, and fit within a 220 x 220 x 220 mm build volume.
// =============================================================================

PART = "hollow_box_bay";

include <../core/config.scad>
include <../drivetrain/iso606_sprockets.scad>
use <../body/compartments.scad>
use <../wheels/brakes.scad>
use <../hardware/billet_plates.scad>

$eb_mode = "print";

if (PART == "hollow_box_bay") {
    eb_hollow_box_bay(size = [180, 120, 68], wall = 3.0, floor_t = 3.5, corner_r = 12,
                      dividers_x = [-28, 28], bosses_xy = [[-60, -35], [60, -35], [-60, 35], [60, 35]]);
}
else if (PART == "hinged_lid_flat") {
    // Orient lid inverted with flat outer top resting strictly on Z = 0 build plate
    translate([92, 0, 8.0])
        rotate([180, 0, 0])
            eb_hinged_lid(span_x = 184, width_y = 124, thick_z = 8.0, corner_r = 12,
                          hinge_len = 72, with_snap = true, with_pull = false);
}
else if (PART == "sprocket_16t") {
    t = eb_iso606_tooth_t(EB_ISO_B1_SINGLE);
    translate([0, 0, t / 2])
        eb_sprocket(teeth = 16, b1 = EB_ISO_B1_SINGLE, bore_d = 22.0, bcd_holes = 0, bevel_tips = true);
}
else if (PART == "caliper_2p_half") {
    // Export one split piston half resting flat on its inner pad plane (Y = throat_w/2 = 3.0 -> Z = 0)
    rotate([90, 0, 0])
        translate([0, -3.0, 0])
            intersection() {
                eb_caliper_hydraulic(pistons = 2, body_w = 56, body_h = 40, body_d = 27,
                                     rotor_thick = 4.0, throat_clear = 1.0, mount = "post");
                translate([0, 8.25, 0])
                    cube([120, 10.5, 120], center = true);
            }
}
else if (PART == "torque_arm") {
    translate([0, 0, 3.0])
        eb_torque_arm(len = 90, arm_w = 24, thick = 6.0, axle_d = 14.0, slot_flat = 10.0);
}
else {
    assert(false, str("Unknown PART: ", PART));
}
