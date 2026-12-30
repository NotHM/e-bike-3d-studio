include <params.scad>

// Compact slotted twin-piston hydraulic brake caliper (local +Z radially outward, Y rotor axis)
module m08_slotted_caliper() {
    color([0.16, 0.18, 0.22]) {
        for (sy = [-1, 1]) {
            translate([0, sy * 8.5, 0])
                rounded_box([54, 9, 34], r = 2.5, segs = 2);
        }
        // Upper radial bridge clear of rotor outer edge
        translate([0, 0, 17])
            rounded_box([44, 26, 7], r = 2, segs = 2);
    }
    color([0.78, 0.82, 0.88]) {
        for (sy = [-1, 1]) {
            translate([0, sy * 12.5, -2])
                rotate([90, 0, 0]) cylinder(d = 21, h = 2, center = true, $fn = FN_LOW);
        }
        translate([13, 0, 24.5]) cylinder(d = 9, h = 11, center = true, $fn = 6);
    }
}

module part_m08_frame() {
    // Hydroformed acid-lime main spine & rearward-bowed front crossbeam (clears 20" wheels at 0° & ±25° lock)
    color([0.71, 0.88, 0.15]) {
        curved_tube([[640, 0, 380], [340, 0, 300], [-140, 0, 270], [-340, 0, 340]], r = 30);
        curved_tube([[M08_FRONT_X - 45, 320, 265], [305, 0, 295], [M08_FRONT_X - 45, -320, 265]], r = 21);
        // Welded chainstay yoke bridge (widened rear stays ±72mm -> ±108mm)
        tube_between([-320, -72, 340], [-320, 72, 340], r = 16);
    }

    // Central folding hinge clamp w/ quick-release cam lever + telescopic boom pinch collar
    color([0.18, 0.20, 0.25]) {
        translate([90, 0, 282]) folding_hinge_clamp(tube_d = 60, len = 68, flange_h = 26);
        translate([565, 0, 360]) rotate([0, 74, 0]) {
            cylinder(d = 66, h = 28, center = true, $fn = FN_MED);
            translate([0, 38, 0]) shcs_bolt(d = 6, shank_len = 18);
        }
    }

    // Forward kingpin clevis arms, steerable kingpin knuckles (y=±345), stub axles (±445),
    // Ackermann steering arms, inward front calipers (±373), widened rear stays & dropouts (±108)
    for (s = [-1, 1]) {
        color([0.71, 0.88, 0.15])
            tube_between([M08_FRONT_X - 45, s * 320, 265], [M08_FRONT_X, s * M08_KINGPIN_Y, 265], r = 13);

        color([0.16, 0.18, 0.22]) {
            // Kingpin steering barrel (100mm inboard of wheel center)
            tube_between([M08_FRONT_X, s * M08_KINGPIN_Y, 220], [M08_FRONT_X - 15, s * M08_KINGPIN_Y, 320], r = 13);
            translate([M08_FRONT_X - 15, s * M08_KINGPIN_Y, 322]) shcs_bolt(d = 8, shank_len = 14);
            translate([M08_FRONT_X, s * M08_KINGPIN_Y, 218]) rotate([180, 0, 0]) shcs_bolt(d = 8, shank_len = 14);
            // Stub axle out to front wheel hub
            tube_between([M08_FRONT_X, s * M08_KINGPIN_Y, M08_FRONT_Z], [M08_FRONT_X, s * M08_TRACK_HALF, M08_FRONT_Z], r = 12);
            // Rearward-inward Ackermann steering arm to tie-rod heim joint
            tube_between([M08_FRONT_X, s * M08_KINGPIN_Y, 250], [M08_FRONT_X - 55, s * 335, 250], r = 8);
            // Inboard CNC front caliper bracket arm (stays inboard of 180mm rotor)
            tube_between([M08_FRONT_X - 9, s * M08_KINGPIN_Y, M08_FRONT_Z + 48],
                         [M08_FRONT_X - 54, s * (M08_TRACK_HALF - 82), M08_FRONT_Z + 58], r = 6);
        }
        // Front slotted inward hydraulic brake caliper at y = ±373mm, r = 83mm
        translate([M08_FRONT_X - 58, s * (M08_TRACK_HALF - 72), M08_FRONT_Z + 59.5])
            rotate([0, -44.3, 0])
                m08_slotted_caliper();

        // Widened acid-lime rear triangle stays & dropouts (±108mm)
        color([0.71, 0.88, 0.15]) {
            tube_between([-320, s * 72, 340], [M08_REAR_AXLE[0], s * M08_DROP_Y, M08_REAR_AXLE[2]], r = 16);
            tube_between([-420, s * 55, 560], [M08_REAR_AXLE[0], s * M08_DROP_Y, M08_REAR_AXLE[2]], r = 13);
        }
        translate([M08_REAR_AXLE[0], s * M08_DROP_Y, M08_REAR_AXLE[2]]) axle_dropout();
    }

    // Left-side (+Y in SCAD = -Z in Three.js) rear IS-mount caliper bracket + slotted hydraulic caliper at y = +72mm
    color([0.16, 0.18, 0.22])
        tube_between([-715, 98, 372], [M08_REAR_AXLE[0] + 52, 82, M08_REAR_AXLE[2] + 71], r = 6);
    translate([M08_REAR_AXLE[0] + 52, 72, M08_REAR_AXLE[2] + 71])
        rotate([0, 36.2, 0])
            m08_slotted_caliper();

    // Right-side forged derailleur hanger tab (-Y = -108mm)
    color([0.74, 0.78, 0.84])
    translate([M08_REAR_AXLE[0] + 6, -M08_DROP_Y, M08_REAR_AXLE[2] - 28])
        rounded_box([22, 8, 42], r = 4, segs = 2);

    color([0.71, 0.88, 0.15]) {
        tube_between([-420, -55, 560], [-420, 55, 560], r = 14);
        tube_between([-340, 0, 340], [-420, -55, 560], r = 14);
        tube_between([-340, 0, 340], [-420, 55, 560], r = 14);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m08_frame();
