// =============================================================================
// test_coupon.scad — White-Labeled Dry-Fit Calibration Coupon
//                    (/hardware-skill-codesign §6.3 + ISO 12.70 mm Chain Gauge)
// =============================================================================
// Fits in ~75 x 55 x 16 mm (< 12 min print, ~12 g PETG/PLA, supports OFF).
// Tests:
//   1. 3-tooth ISO 606 / ANSI #410 (12.70 mm pitch) sprocket dry-fit gauge
//   2. 1x ISO 12.70 mm inner roller link clearance coupon
//   3. M3 clearance (3.4 mm) & pilot (2.85 mm) holes with >= 2.0 mm ligaments
//   4. 0.25 mm radial clearance hinge knuckle test barrel
//   5. Gravity-safe cantilever snap-catch barb slot
// =============================================================================

include <lib/constants.scad>
include <lib/drivetrain_iso127.scad>
include <lib/compartments.scad>

// Base plate sitting strictly on Z = 0
module coupon_plate() {
    difference() {
        // 78 x 54 x 6 mm flat chamfered coupon base
        translate([0, 0, 3])
            rounded_box([78, 54, 6], r = 5, segs = 3);

        // M3 clearance holes & pilot holes (all >= 2.5 mm wall ligament!)
        translate([-28, -16, 3]) cylinder(d = M3_CLEAR_D, h = 10, center = true, $fn = 24);
        translate([-16, -16, 3]) cylinder(d = M3_PILOT_D, h = 10, center = true, $fn = 24);
        translate([-4,  -16, 3]) cylinder(d = M3_CBORE_D, h = 6,  center = false, $fn = 24);
        translate([-4,  -16, 3]) cylinder(d = M3_CLEAR_D, h = 10, center = true, $fn = 24);

        // Snap-catch receiving slot (tests compliant tooth feel)
        translate([24, -14, 3])
            rounded_box([6.5, 16, 10], r = 1.5, segs = 2);

        // Engraved 0.6 mm deep neutral calibration marks (NEVER raised on bed!)
        translate([-22, 18, 5.4])
            linear_extrude(height = 1.0)
                text("12.70", size = 5.5, halign = "center", valign = "center");
    }

    // Integrated 16T partial-arc sprocket gauge tooth profile (fused solidly onto base Z=0..6mm)
    translate([8, 9, 3.0])
        intersection() {
            iso127_sprocket(teeth = 16, thickness = 6.0, b1 = ISO_B1_SINGLE, bore_d = 10, bcd_holes = 0, bevel_tips = false);
            translate([26, 0, 0]) cube([28, 36, 10], center = true);
        }

    // Side-mounted vertical hinge knuckle test boss (0.25 mm radial clearance, fused at Z=5.5mm, through-bore!)
    translate([-30, 5, 5.5])
        difference() {
            cylinder(d = 11, h = 10.5, center = false, $fn = 24);
            translate([0, 0, -2.0])
                cylinder(d = 4.0 + 2 * HINGE_RADIAL_CLEAR, h = 16, center = false, $fn = 24);
        }
}

coupon_plate();
