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
    // Central steering rack / pitman carrier anchoring inner tie-rod ball joints solidly to bulkhead skid
    color([0.14, 0.16, 0.20])
    translate([M06_FRONT_X - 64, 0, 210]) chamfered_box([58, 20, 18], bevel = 2, r = 4);
    color([0.78, 0.82, 0.88])
    translate([M06_FRONT_X - 88, 0, 242]) chamfered_box([18, 22, 66], bevel = 2, r = 4);
    color([0.74, 0.78, 0.84])
    tube_between([M06_FRONT_X - 88, -38, 270], [M06_FRONT_X - 88, 38, 270], r = 8);
}

module m06_wishbones_and_knuckles() {
    for (s = [-1, 1]) {
        y_in  = s * 62;
        y_out = s * M06_Z_OUT;
        y_cal = s * (M06_TRACK_HALF - 72);

        // Upper & lower fabricated double-A-arm wishbones + lower pushrod clevis bridge
        color([0.14, 0.16, 0.19]) {
            tube_between([M06_FRONT_X + 30, y_in, 220], [M06_FRONT_X, y_out, 230], r = 10);
            tube_between([M06_FRONT_X - 70, y_in, 220], [M06_FRONT_X, y_out, 230], r = 10);
            tube_between([M06_FRONT_X + 25, y_in, 325], [M06_FRONT_X, y_out, 330], r = 10);
            tube_between([M06_FRONT_X - 65, y_in, 325], [M06_FRONT_X, y_out, 330], r = 10);
            tube_between([M06_FRONT_X - 16, s * 285, 228], [M06_FRONT_X + 7, s * 285, 228], r = 8);
        }

        // Steering tie-rod centered at z = 270 + spherical heim-joint rod ends
        color([0.74, 0.78, 0.84]) {
            tube_between([M06_FRONT_X - 88, s * 36, 270], [M06_FRONT_X - 48, s * 332, 270], r = 7);
            translate([M06_FRONT_X - 84, s * 44, 270]) rotate([0, 0, s * 90]) heim_joint(od = 20, bore_d = 8, thick = 10, shank_d = 9, shank_len = 18);
            translate([M06_FRONT_X - 48, s * 332, 270]) rotate([0, 0, -s * 90]) heim_joint(od = 20, bore_d = 8, thick = 10, shank_d = 9, shank_len = 18);
        }

        // Pushrod bellcrank rocker link pivoted cleanly above upper A-arm plane (z = 368), pushrod strut & horizontal coil-over shock
        color([0.78, 0.82, 0.88]) {
            tube_between([M06_FRONT_X - 10, s * 75, 375], [M06_FRONT_X - 10, s * 185, 368], r = 7.5);
            translate([M06_FRONT_X - 10, s * 185, 368]) chamfered_box([20, 38, 22], bevel = 3, r = 5);
            translate([M06_FRONT_X, s * 185, 368]) rotate([0, 90, 0]) shcs_bolt(d = 6, shank_len = 14);
        }
        tube_between([M06_FRONT_X - 10, s * 185, 368], [M06_FRONT_X - 10, s * 285, 232], r = 7);
        coil_shock([M06_FRONT_X - 10, s * 32, 382], [M06_FRONT_X - 10, s * 185, 368], piggyback = false);

        // CNC billet steering knuckle upright + Ackermann arm + kingpin pinch bolts + stub axle + inward caliper (y = ±383, r = 86mm)
        color([0.78, 0.82, 0.88]) {
            translate([M06_FRONT_X, y_out, M06_FRONT_Z]) chamfered_box([44, 32, 125], bevel = 4, r = 6);
            tube_between([M06_FRONT_X - 18, y_out, M06_FRONT_Z], [M06_FRONT_X - 48, s * 332, M06_FRONT_Z], r = 8);
            tube_between([M06_FRONT_X - 18, y_out, M06_FRONT_Z + 45], [M06_FRONT_X - 56, s * (M06_TRACK_HALF - 82), M06_FRONT_Z + 65], r = 7.5);
            translate([M06_FRONT_X, y_out, M06_FRONT_Z + 62]) shcs_bolt(d = 8, shank_len = 14);
            translate([M06_FRONT_X, y_out, M06_FRONT_Z - 62]) rotate([180, 0, 0]) shcs_bolt(d = 8, shank_len = 14);
            translate([M06_FRONT_X + 22, y_out, M06_FRONT_Z + 35]) rotate([0, 90, 0]) shcs_bolt(d = 5, shank_len = 12);
            translate([M06_FRONT_X + 22, y_out, M06_FRONT_Z - 35]) rotate([0, 90, 0]) shcs_bolt(d = 5, shank_len = 12);
        }
        tube_between([M06_FRONT_X, y_out, M06_FRONT_Z], [M06_FRONT_X, s * M06_TRACK_HALF, M06_FRONT_Z], r = 12);
        translate([M06_FRONT_X - 56, y_cal, M06_FRONT_Z + 65]) rotate([0, -40.7, 0]) hydraulic_caliper(w = 56, h = 40, d = 27);
    }
}

module part_m06_front_suspension() {
    if (subpart_enabled("bulkhead"))  m06_cnc_bulkhead();
    if (subpart_enabled("wishbones")) m06_wishbones_and_knuckles();
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m06_front_suspension();
