// =============================================================================
// compartments.scad — True Hollow Thin-Walled Compartments, Knuckle Hinges
//                     (0.25 mm Clearance), Snap Catches & Slide-Out Batteries
// =============================================================================
// Every compartment exports cleanly as:
//   - housing (hollow shell with >= 2.0 mm walls + integral hinge knuckles)
//   - lid / door (interleaving knuckles centered at hinge pivot [0,0,0] for
//     zero-offset MuJoCo <joint type="hinge"/> and Three.js rotation!)
// =============================================================================

include <constants.scad>

// Interleaving 3-knuckle / 2-knuckle hinge pair centered along Y axis at [0, 0, 0].
// role = "housing" (outer + center knuckles) | "lid" (inner pair with 0.25mm clearance)
module hinge_knuckle_pair(
    total_len   = 72,
    knuckle_od  = 11,
    pin_d       = 4.0,
    clearance   = HINGE_RADIAL_CLEAR,
    axial_clear = HINGE_AXIAL_CLEAR,
    role        = "housing"
) {
    n_seg = 5;
    seg_w = total_len / n_seg;
    y0 = -total_len / 2;
    for (i = [0 : n_seg - 1]) {
        is_housing = (i % 2 == 0);
        if ((role == "housing" && is_housing) || (role == "lid" && !is_housing)) {
            w = is_housing ? seg_w - 0.1 : seg_w - 2 * axial_clear;
            yc = y0 + (i + 0.5) * seg_w;
            translate([0, yc, 0])
                rotate([90, 0, 0])
                    difference() {
                        cylinder(d = knuckle_od, h = w, center = true, $fn = FN_LOW);
                        cylinder(d = pin_d + (is_housing ? 0.15 : 2 * clearance), h = w + 1.0, center = true, $fn = FN_LOW);
                    }
        }
    }
}

// Gravity-safe cantilever snap catch tooth (male on lid, pocket on housing)
module snap_catch_tab(width = 24, height = 10, thick = 2.6, tooth_depth = 1.4) {
    // Base tab extending down -Z from lid underside
    translate([0, 0, -height / 2])
        rounded_box([thick, width, height], r = 0.8, segs = 2);
    // Catch barb facing outward +X (chamfered entry for smooth snap closure)
    translate([thick / 2, 0, -height + 3.0])
        rotate([90, 0, 0])
            linear_extrude(height = width - 4, center = true)
                polygon([
                    [0, -2.5],
                    [tooth_depth, -0.5],
                    [tooth_depth,  1.2],
                    [0,  2.2]
                ]);
}

// Hollow rectangular storage bay housing (top open at Z = h/2, wall >= 2.0 mm).
// Internal cavity spans [w - 2*wall, d - 2*wall, h - floor_t].
module hollow_storage_housing(
    size       = [180, 120, 68],
    wall       = 3.0,
    floor_t    = 3.5,
    corner_r   = 12,
    dividers_x = [],          // optional interior compartment divider X offsets
    bosses_xy  = []           // optional M3 mounting boss [x, y] positions
) {
    w = size[0]; d = size[1]; h = size[2];
    difference() {
        union() {
            rounded_box([w, d, h], r = corner_r, segs = 4);
            // Outer gasket rim collar
            translate([0, 0, h / 2 - 2.0])
                rounded_box([w + 4, d + 4, 4.0], r = corner_r + 2, segs = 4);
        }
        // Carve true hollow interior cavity open through top face (+Z)
        translate([0, 0, floor_t / 2 + 2.0])
            rounded_box([w - 2 * wall, d - 2 * wall, h - floor_t + 4.0],
                        r = max(2, corner_r - wall), segs = 4);
    }
    // Optional internal bin divider walls
    for (dx = dividers_x) {
        translate([dx, 0, -h / 2 + floor_t + (h - floor_t) * 0.42])
            rounded_box([2.8, d - 2 * wall + 0.5, (h - floor_t) * 0.84], r = 1, segs = 2);
    }
    // Optional structural M3 mounting bosses (guaranteed >= 2.0 mm ligament)
    for (bp = bosses_xy) {
        translate([bp[0], bp[1], -h / 2 + floor_t + 9])
            difference() {
                cylinder(d = M3_PILOT_D + 2 * (MIN_LIGAMENT_MM + 0.6), h = 18, center = true, $fn = FN_LOW);
                cylinder(d = M3_PILOT_D, h = 20, center = true, $fn = FN_LOW);
            }
    }
}

// Flat-bottomed hinged lid matching `hollow_storage_housing`.
// Local origin sits at the hinge pivot axis [0, 0, 0], lid extends toward -X!
module hinged_compartment_lid(
    span_x    = 184,
    width_y   = 124,
    thick_z   = 8.0,
    corner_r  = 12,
    hinge_len = 72,
    with_snap = true,
    with_pull = true
) {
    translate([-span_x / 2, 0, thick_z / 2]) {
        chamfered_box([span_x, width_y, thick_z], bevel = 2.0, r = corner_r, segs = 4);
        // Inner perimeter dust lip extending down inside housing cavity
        translate([0, 0, -thick_z / 2 - 2.2])
            difference() {
                rounded_box([span_x - 10, width_y - 10, 4.4], r = max(2, corner_r - 5), segs = 3);
                rounded_box([span_x - 15, width_y - 15, 6.0], r = max(1.5, corner_r - 7.5), segs = 3);
            }
        // Optional front latch pull lip flush with top face for supports-off flat printing
        if (with_pull) {
            translate([-span_x / 2 - 4.0, 0, 0])
                rounded_box([12, 38, thick_z], r = 3, segs = 2);
        }
        if (with_snap) {
            translate([-span_x / 2 + 6.5, 0, -thick_z / 2])
                rotate([0, 0, 180])
                    snap_catch_tab(width = 22, height = 9.0, thick = 2.4, tooth_depth = 1.2);
        }
    }
    // Hinge knuckles centered strictly at [0, 0, 0]
    hinge_knuckle_pair(total_len = hinge_len, knuckle_od = 10, pin_d = 4.0, role = "lid");
}

// Removable slide-in lithium battery enclosure with keyed rail grooves, carry handle & charge port
module removable_battery_pack(
    size = [260, 148, 120],
    r    = 18,
    with_handle = true,
    with_louvers = 4
) {
    sx = size[0]; sy = size[1]; sz = size[2];
    difference() {
        chamfered_box([sx, sy, sz], bevel = 7, r = r, segs = 4);
        // Keyed bottom slide-rail channels (0.3 mm FDM clearance)
        for (side = [-1, 1]) {
            translate([0, side * (sy / 2 - 1), -sz / 2 + 6])
                cube([sx + 4, 9, 10], center = true);
        }
        // Side cooling louvers (recessed cleanly)
        if (with_louvers > 0) {
            for (side = [-1, 1])
                for (i = [0 : with_louvers - 1]) {
                    zz = -sz * 0.24 + (with_louvers == 1 ? 0 : i * sz * 0.48 / (with_louvers - 1));
                    translate([0, side * (sy / 2), zz])
                        rounded_box([sx * 0.56, 5.0, 5.5], r = 2.0, segs = 2);
                }
        }
        // Recessed waterproof charge port socket
        translate([sx * 0.34, -sy / 2, sz * 0.24])
            rotate([90, 0, 0])
                cylinder(d = 16, h = 8, center = true, $fn = FN_LOW);
    }
    // Top keylock cylinder bezel
    translate([sx * 0.34, -sy / 2 - 1.5, sz * 0.24])
        rotate([90, 0, 0])
            cylinder(d = 11, h = 4, center = true, $fn = FN_LOW);
    // Integrated top carry handle bar
    if (with_handle) {
        for (hx = [-52, 52])
            translate([hx, 0, sz / 2 + 11])
                cylinder(d = 12, h = 22, center = true, $fn = FN_LOW);
        translate([0, 0, sz / 2 + 22])
            rotate([0, 90, 0])
                cylinder(d = 14, h = 116, center = true, $fn = FN_LOW);
    }
}
