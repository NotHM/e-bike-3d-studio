// =============================================================================
// hardware_details.scad — Reusable High-Detail Mechanical Sub-Components (mm)
// All modules are watertight Manifold solids gated cleanly by LOD (0=CAD/Print, 1=Web).
// =============================================================================

include <constants.scad>

// ISO 4762 Socket-Head Cap Screw (axis +Z, underside of head at Z=0)
module shcs_bolt(d = 5.0, shank_len = 14.0, head_d = 0, head_h = 0) {
    hd = (head_d > 0) ? head_d : d * 1.65;
    hh = (head_h > 0) ? head_h : d * 1.0;
    fn = (LOD == 0) ? 18 : 10;
    union() {
        // Threaded shank downward (-Z)
        translate([0, 0, -shank_len])
            cylinder(d = d, h = shank_len + 0.5, $fn = fn);
        // Socket head upward (+Z)
        difference() {
            cylinder(d = hd, h = hh, $fn = fn);
            if (LOD == 0) {
                translate([0, 0, hh * 0.38])
                    cylinder(d = d * 0.95, h = hh * 0.72, $fn = 6);
            }
        }
    }
}

// Flanged Hex Nyloc Locknut (axis Z, centered at Z=0)
module hex_locknut(bore_d = 12.0, flats = 21.0, h = 11.0) {
    od = flats / cos(30);
    difference() {
        union() {
            cylinder(d = od, h = h * 0.72, center = true, $fn = 6);
            translate([0, 0, -h * 0.36])
                cylinder(d1 = od * 1.12, d2 = od * 0.98, h = h * 0.28, center = true, $fn = FN_LOW);
            translate([0, 0, h * 0.38])
                cylinder(d = flats * 0.92, h = h * 0.24, center = true, $fn = FN_LOW);
        }
        cylinder(d = bore_d, h = h + 4, center = true, $fn = FN_LOW);
    }
}

// CNC Lightening-Pocket Billet Plate (extruded along Z, centered at Z=0)
// outer_poly: 2D polygon points; pockets: list of 2D pocket polygons; bolt_holes: list of [x, y, d]
module cnc_pocket_plate(outer_poly, pockets = [], bolt_holes = [], thick = 22.0, web_thick = 5.0) {
    difference() {
        linear_extrude(height = thick, center = true)
            polygon(outer_poly);
        // Recessed weight-saving pockets on both faces leaving structural center web
        if (len(pockets) > 0) {
            pocket_d = max(1.0, (thick - web_thick) / 2);
            for (sz = [-1, 1]) {
                translate([0, 0, sz * (web_thick / 2 + pocket_d / 2 + 0.2)])
                    linear_extrude(height = pocket_d + 0.6, center = true)
                        for (p = pockets) polygon(p);
            }
        }
        // Through bolt/pivot holes
        for (h = bolt_holes) {
            translate([h[0], h[1], 0])
                cylinder(d = h[2], h = thick + 4, center = true, $fn = FN_LOW);
        }
    }
}

// Radial Cooling Fin Ring (axis Z, centered at Z=0)
module cooling_fin_ring(r_in = 144, r_out = 158, h = 92, n_fins = 48, fin_w = 3.2) {
    fn = (LOD == 0) ? n_fins : round(n_fins / 2);
    for (i = [0 : fn - 1]) {
        a = i * 360 / fn;
        rotate([0, 0, a])
            translate([(r_in + r_out) / 2, 0, 0])
                cube([r_out - r_in, fin_w, h], center = true);
    }
}

// Annular O-Ring Seal Groove Cutter (axis Z, placed at z_pos)
module o_ring_groove_cut(r_mid = 62, groove_w = 2.4, groove_d = 1.8, z_pos = 0) {
    translate([0, 0, z_pos])
        rotate_extrude($fn = FN_MED)
            translate([r_mid, 0, 0])
                square([groove_w, groove_d * 2], center = true);
}

// Annular PCB SMD Array: Balancing ICs, MOSFET Heatsinks, Radial Copper Power Lugs & JST Header
module pcb_smd_array(
    r_in = 22,
    r_out = 54,
    pcb_h = 4.0,
    n_ic = 12,
    n_mosfet = 6,
    n_lugs = 6
) {
    r_ic = (r_in + r_out) * 0.52;
    r_mos = r_in + (r_out - r_in) * 0.28;
    r_lug = r_out - 4.5;

    // Green FR4 substrate ring with mounting hole cutouts
    color([0.05, 0.48, 0.32])
    difference() {
        linear_extrude(height = pcb_h, center = true)
            difference() {
                circle(r = r_out, $fn = FN_FINE);
                circle(r = r_in,  $fn = FN_FINE);
            }
        for (i = [0 : n_lugs - 1]) {
            a = (i + 0.5) * 360 / n_lugs;
            translate([(r_out - 3.5) * cos(a), (r_out - 3.5) * sin(a), 0])
                cylinder(d = 3.2, h = pcb_h + 2, center = true, $fn = 10);
        }
    }

    // 12 QFN Balancing IC Packages (top face -Z)
    color([0.10, 0.11, 0.14])
    for (i = [0 : n_ic - 1]) {
        a = i * 360 / n_ic;
        rotate([0, 0, a])
            translate([r_ic, 0, -pcb_h / 2 - 1.4])
                cube([5.8, 7.2, 2.8], center = true);
    }

    // 6 Aluminum MOSFET Heatsinks (rear face +Z)
    color([0.74, 0.78, 0.84])
    for (i = [0 : n_mosfet - 1]) {
        a = (i + 0.5) * 360 / n_mosfet;
        rotate([0, 0, a])
            translate([r_mos, 0, pcb_h / 2 + 2.0])
                cube([6.8, 8.6, 4.0], center = true);
    }

    // 6 Radial Copper Power Busbar Lugs + Balance JST Header
    color([0.92, 0.49, 0.22])
    for (i = [0 : n_lugs - 1]) {
        a = i * 360 / n_lugs;
        rotate([0, 0, a])
            translate([r_lug, 0, -pcb_h / 2 - 1.6])
                cube([9.0, 4.5, 3.2], center = true);
    }
    if (LOD == 0) {
        color([0.92, 0.93, 0.95])
        translate([r_ic, 0, pcb_h / 2 + 3.0])
            cube([6.5, 14.0, 6.0], center = true);
    }
}

// Spherical Rod-End Heim Joint (eyelet axis along Z, threaded shank along +X)
module heim_joint(od = 22.0, bore_d = 10.0, thick = 11.0, shank_d = 10.0, shank_len = 22.0) {
    union() {
        difference() {
            union() {
                cylinder(d = od, h = thick, center = true, $fn = FN_LOW);
                translate([od * 0.42 + shank_len / 2 - 2, 0, 0])
                    rotate([0, 90, 0])
                        cylinder(d = shank_d, h = shank_len, center = true, $fn = FN_LOW);
                // Jam locknut on shank
                translate([od * 0.45 + 6, 0, 0])
                    rotate([0, 90, 0])
                        cylinder(d = shank_d * 1.65, h = 5.0, center = true, $fn = 6);
            }
            cylinder(d = bore_d, h = thick + 4, center = true, $fn = FN_LOW);
        }
        // Inner spherical brass race sleeve
        if (LOD == 0) {
            color([0.82, 0.68, 0.28])
            difference() {
                cylinder(d = bore_d + 3.2, h = thick + 2.0, center = true, $fn = FN_LOW);
                cylinder(d = bore_d, h = thick + 4.0, center = true, $fn = FN_LOW);
            }
        }
    }
}

// Central Frame Folding Hinge Clamp with Pinch Bosses & Quick-Release Cam Lever (tube along X)
module folding_hinge_clamp(tube_d = 60.0, len = 68.0, flange_h = 26.0) {
    r = tube_d / 2;
    union() {
        // Split machined collar halves around main boom
        rotate([0, 90, 0])
            cylinder(d = tube_d + 14, h = len, center = true, $fn = FN_MED);
        // Hinge knuckle barrel on +Y side
        translate([0, r + 14, 0])
            cylinder(d = 22, h = tube_d + 12, center = true, $fn = FN_LOW);
        translate([0, r + 14, 0])
            cylinder(d = 10, h = tube_d + 22, center = true, $fn = 12);
        // Latch clasp ear & quick-release cam lever on -Y side
        translate([0, -(r + 14), 0])
            rounded_box([28, 22, flange_h + 12], r = 4, segs = 2);
        translate([-26, -(r + 22), 0])
            rotate([0, 0, 18])
                rounded_box([64, 10, 14], r = 4, segs = 2);
    }
}

// Waterproof 9-Pin Julet Phase & BMS Harness Connector Boot (axis Z)
module julet_9pin_connector(od = 14.0, len = 34.0) {
    union() {
        // Hex coupling collar + ribbed strain relief
        cylinder(d = od, h = len * 0.45, center = true, $fn = FN_LOW);
        translate([0, 0, len * 0.34])
            cylinder(d1 = od * 0.85, d2 = od * 0.62, h = len * 0.38, center = true, $fn = FN_LOW);
        if (LOD == 0) {
            for (k = [-1, 0, 1]) {
                translate([0, 0, len * 0.28 + k * 4.2])
                    cylinder(d = od * 0.94, h = 2.0, center = true, $fn = FN_LOW);
            }
        }
        // Keyed inner pin boss
        translate([0, 0, -len * 0.30])
            cylinder(d = od * 0.72, h = len * 0.25, center = true, $fn = FN_LOW);
    }
}

// 6004-2RS Hybrid Ceramic Ball Bearing (axis Z, centered at Z=0)
// Includes inner/outer steel races, discrete silicon-nitride ceramic spheres & sky-blue lip seals!
module ceramic_bearing_6004(od = 42.0, id = 20.0, w = 12.0, n_balls = 9) {
    r_out = od / 2;
    r_in  = id / 2;
    r_mid = (r_out + r_in) / 2;
    ball_r = (r_out - r_in) * 0.30;

    // Outer & inner hardened steel races
    color([0.74, 0.77, 0.82]) {
        linear_extrude(height = w, center = true)
            difference() {
                circle(r = r_out, $fn = FN_MED);
                circle(r = r_mid + ball_r * 0.62, $fn = FN_MED);
            }
        linear_extrude(height = w, center = true)
            difference() {
                circle(r = r_mid - ball_r * 0.62, $fn = FN_MED);
                circle(r = r_in, $fn = FN_MED);
            }
    }

    // Discrete silicon-nitride ceramic balls
    if (LOD == 0) {
        color([0.94, 0.95, 0.98])
        for (i = [0 : n_balls - 1]) {
            a = i * 360 / n_balls;
            translate([r_mid * cos(a), r_mid * sin(a), 0])
                sphere(r = ball_r, $fn = 14);
        }
    }

    // Dual sky-blue nitrile rubber dust seals (2RS)
    color([0.01, 0.52, 0.78])
    for (sz = [-1, 1]) {
        translate([0, 0, sz * (w / 2 - 0.9)])
            linear_extrude(height = 1.6, center = true)
                difference() {
                    circle(r = r_out - 2.2, $fn = FN_MED);
                    circle(r = r_in + 2.2,  $fn = FN_MED);
                }
    }
}

// Slotted Billet Anti-Rotation Torque Arm Plate (centered at axle bore [0,0,0], arm extends +X)
module torque_arm_plate(arm_len = 56.0, thick = 8.0, axle_flat_w = 10.2, axle_d = 14.2) {
    difference() {
        union() {
            cylinder(d = 30, h = thick, center = true, $fn = FN_LOW);
            translate([arm_len / 2, 0, 0])
                rounded_box([arm_len, 18, thick], r = 4, segs = 2);
        }
        // D-flatted anti-rotation axle slot
        intersection() {
            cylinder(d = axle_d, h = thick + 4, center = true, $fn = FN_LOW);
            cube([axle_d + 4, axle_flat_w, thick + 4], center = true);
        }
        // Pinch bolt hole at arm tip
        translate([arm_len - 10, 0, 0])
            cylinder(d = 6.4, h = thick + 4, center = true, $fn = 12);
    }
}
