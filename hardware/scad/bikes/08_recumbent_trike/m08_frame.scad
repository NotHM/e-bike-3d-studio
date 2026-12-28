include <params.scad>
module part_m08_frame() {
    // Hydroformed main boom & front cruciform cross-member
    color([0.71, 0.88, 0.15]) {
        curved_tube([[640, 0, 380], [340, 0, 300], [-140, 0, 270], [-340, 0, 340]], r = 30);
        curved_tube([[M08_FRONT_X, 340, 265], [320, 0, 300], [M08_FRONT_X, -340, 265]], r = 22);
    }

    // Central folding hinge clamp w/ quick-release cam lever + telescopic boom pinch collar
    color([0.18, 0.20, 0.25]) {
        translate([90, 0, 282]) folding_hinge_clamp(tube_d = 60, len = 68, flange_h = 26);
        translate([565, 0, 360]) rotate([0, 74, 0]) {
            cylinder(d = 66, h = 28, center = true, $fn = FN_MED);
            translate([0, 38, 0]) shcs_bolt(d = 6, shank_len = 18);
        }
    }

    // CNC kingpin steering knuckles, rear stays, dropouts & derailleur hanger boss
    for (s = [-1, 1]) {
        color([0.16, 0.18, 0.22]) {
            tube_between([M08_FRONT_X, s * 340, 220], [M08_FRONT_X - 15, s * 340, 320], r = 14);
            translate([M08_FRONT_X - 15, s * 340, 322]) shcs_bolt(d = 8, shank_len = 14);
            translate([M08_FRONT_X, s * 340, 218]) rotate([180, 0, 0]) shcs_bolt(d = 8, shank_len = 14);
        }
        tube_between([M08_FRONT_X, s * 340, M08_FRONT_Z], [M08_FRONT_X, s * M08_TRACK_HALF, M08_FRONT_Z], r = 12);
        color([0.71, 0.88, 0.15]) {
            tube_between([-320, s * 30, 340], [M08_REAR_AXLE[0], s * 75, M08_REAR_AXLE[2]], r = 16);
            tube_between([-420, s * 55, 560], [M08_REAR_AXLE[0], s * 75, M08_REAR_AXLE[2]], r = 13);
        }
        translate([M08_REAR_AXLE[0], s * 75, M08_REAR_AXLE[2]]) axle_dropout();
    }
    // Right-side forged derailleur hanger tab (-Y)
    color([0.74, 0.78, 0.84])
    translate([M08_REAR_AXLE[0] + 6, -80, M08_REAR_AXLE[2] - 28])
        rounded_box([22, 8, 42], r = 4, segs = 2);

    tube_between([-420, -55, 560], [-420, 55, 560], r = 14);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m08_frame();
