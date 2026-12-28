include <params.scad>

module m06_cnc_bulkhead() {
    // Machined billet aluminum front suspension bulkhead w/ 2 CNC lightening pockets & 4 mounting bores
    color([0.78, 0.82, 0.88]) {
        translate([M06_FRONT_X, 0, 285])
            rotate([90, 0, 90])
                cnc_pocket_plate(
                    outer_poly = [[-72, -82], [72, -82], [68, 82], [-68, 82]],
                    pockets = [
                        [[-32, -50], [32, -50], [30, -16], [-30, -16]],
                        [[-26,  10], [26,  10], [24,  48], [-24,  48]]
                    ],
                    bolt_holes = [[-56, 55, 8], [56, 55, 8], [-56, -55, 8], [56, -55, 8]],
                    thick = 22,
                    web_thick = 6
                );
        // Upper shock bridge & lower skid guard
        translate([M06_FRONT_X - 10, 0, 375]) chamfered_box([38, 160, 28], bevel = 3, r = 6);
        color([0.14, 0.16, 0.20])
        translate([M06_FRONT_X - 30, 0, 210]) chamfered_box([80, 130, 18], bevel = 3, r = 6);
    }
    // 4 bulkhead face SHCS fasteners
    color([0.24, 0.27, 0.33])
    for (sy = [-56, 56]) for (sz = [230, 340])
        translate([M06_FRONT_X + 11, sy, sz]) rotate([0, 90, 0]) shcs_bolt(d = 6, shank_len = 14);
}

module m06_wishbones_and_knuckles() {
    for (s = [-1, 1]) {
        y_in  = s * 62;
        y_out = s * 355;

        // Upper & lower fabricated double-A-arm wishbones
        color([0.14, 0.16, 0.19]) {
            tube_between([M06_FRONT_X + 30, y_in, 220], [M06_FRONT_X, y_out, 230], r = 10);
            tube_between([M06_FRONT_X - 70, y_in, 220], [M06_FRONT_X, y_out, 230], r = 10);
            tube_between([M06_FRONT_X + 25, y_in, 325], [M06_FRONT_X, y_out, 330], r = 10);
            tube_between([M06_FRONT_X - 65, y_in, 325], [M06_FRONT_X, y_out, 330], r = 10);
        }

        // Steering tie-rod + spherical heim-joint rod ends
        color([0.74, 0.78, 0.84]) {
            tube_between([M06_FRONT_X - 90, s * 30, 270], [M06_FRONT_X - 40, y_out, 270], r = 7);
            translate([M06_FRONT_X - 85, s * 42, 270]) rotate([0, 0, s * 90]) heim_joint(od = 20, bore_d = 8, thick = 10, shank_d = 9, shank_len = 18);
            translate([M06_FRONT_X - 45, y_out - s * 14, 270]) rotate([0, 0, -s * 90]) heim_joint(od = 20, bore_d = 8, thick = 10, shank_d = 9, shank_len = 18);
        }

        // Pushrod bellcrank rocker link, pushrod strut & horizontal coil-over shock
        color([0.78, 0.82, 0.88]) {
            translate([M06_FRONT_X, s * 210, 340]) chamfered_box([24, 42, 26], bevel = 3, r = 5);
            translate([M06_FRONT_X + 12, s * 210, 340]) rotate([0, 90, 0]) shcs_bolt(d = 6, shank_len = 14);
        }
        tube_between([M06_FRONT_X, s * 210, 340], [M06_FRONT_X, s * 340, 240], r = 8);
        coil_shock([M06_FRONT_X, s * 35, 380], [M06_FRONT_X, s * 210, 340], piggyback = false);

        // CNC billet steering knuckle upright + kingpin pinch bolts + stub axle + hydraulic caliper
        color([0.78, 0.82, 0.88]) {
            translate([M06_FRONT_X, y_out, M06_FRONT_Z]) chamfered_box([44, 32, 125], bevel = 4, r = 6);
            translate([M06_FRONT_X, y_out, M06_FRONT_Z + 62]) shcs_bolt(d = 8, shank_len = 14);
            translate([M06_FRONT_X, y_out, M06_FRONT_Z - 62]) rotate([180, 0, 0]) shcs_bolt(d = 8, shank_len = 14);
            translate([M06_FRONT_X + 22, y_out, M06_FRONT_Z + 35]) rotate([0, 90, 0]) shcs_bolt(d = 5, shank_len = 12);
            translate([M06_FRONT_X + 22, y_out, M06_FRONT_Z - 35]) rotate([0, 90, 0]) shcs_bolt(d = 5, shank_len = 12);
        }
        tube_between([M06_FRONT_X, y_out, M06_FRONT_Z], [M06_FRONT_X, s * M06_TRACK_HALF, M06_FRONT_Z], r = 12);
        translate([M06_FRONT_X - 52, s * 372, M06_FRONT_Z + 68]) hydraulic_caliper(w = 56, h = 42, d = 34);
    }
}

module part_m06_front_suspension() {
    if (subpart_enabled("bulkhead"))  m06_cnc_bulkhead();
    if (subpart_enabled("wishbones")) m06_wishbones_and_knuckles();
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m06_front_suspension();
