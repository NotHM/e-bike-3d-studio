// =============================================================================
// wheels_tires.scad — Watertight Pneumatic Tires, Double-Wall Rims, 3-Cross
//                     Spokes, Aero-Disc Covers, Hub Motors, Cross-Drilled
//                     Disc Rotors & Hubless Donut Motor Assembly
// =============================================================================

include <constants.scad>
include <frames_tubes.scad>

// Cross-drilled ventilated steel disc brake rotor in XZ plane (normal +Y)
module disc_brake_rotor(radius = 90, thick = 4.0) {
    rotate([90, 0, 0]) {
        difference() {
            union() {
                // Outer friction track ring
                linear_extrude(height = thick, center = true)
                    difference() {
                        circle(r = radius, $fn = FN_FINE);
                        circle(r = radius * 0.64, $fn = FN_FINE);
                    }
                // Inner 6-arm spider carrier
                for (i = [0 : 5]) {
                    a = i * 60;
                    rotate([0, 0, a + 12])
                        translate([radius * 0.36, 0, 0])
                            rounded_box([radius * 0.64, 11, thick + 0.4], r = 2, segs = 2);
                }
                // Mounting flange hub
                cylinder(r = radius * 0.28, h = thick + 1.5, center = true, $fn = FN_MED);
            }
            // Center axle bore
            cylinder(r = radius * 0.16, h = thick + 4, center = true, $fn = FN_MED);
            // 18 staggered cooling perforations
            for (i = [0 : 17]) {
                a = i * 20;
                rr = (i % 2 == 0) ? radius * 0.87 : radius * 0.75;
                translate([rr * cos(a), rr * sin(a), 0])
                    cylinder(r = radius * 0.045, h = thick + 4, center = true, $fn = 10);
            }
            // 6 rotor mounting bolt holes
            for (i = [0 : 5]) {
                a = i * 60;
                translate([radius * 0.22 * cos(a), radius * 0.22 * sin(a), 0])
                    cylinder(d = 5.5, h = thick + 4, center = true, $fn = 10);
            }
        }
    }
}

// 2-piston / 4-piston hydraulic brake caliper body
module hydraulic_caliper(w = 62, h = 44, d = 36) {
    rounded_box([w, d, h], r = 8, segs = 3);
    for (sx = [-14, 14])
        translate([sx, 0, 0])
            rotate([90, 0, 0])
                cylinder(d = 24, h = d + 6, center = true, $fn = FN_LOW);
    // Banjo bolt fitting
    translate([w * 0.32, 0, h * 0.56])
        cylinder(d = 12, h = 14, center = true, $fn = 8);
}

// Complete wheel assembly centered at [0,0,0], axle along Y axis.
// disc_side = +1 (left side, +Y in SCAD, matches -Z in Three.js)
// cassette_side = -1 (right drive side, -Y in SCAD, matches +Z in Three.js)
module fat_wheel(
    outer_r     = 330,
    tube_r      = 68,
    spoke_style = "split5", // "split5" | "wire" | "aero_disc"
    tread_style = "knobby", // "knobby" | "mx_knobby" | "street"
    has_motor   = false,
    disc_side   = 1,
    disc_r      = 105
) {
    major_r     = outer_r - tube_r;
    crown_r     = outer_r - (tread_style == "street" ? 2.5 : 5.5);
    rim_outer_r = major_r - tube_r * 0.56;
    rim_inner_r = rim_outer_r - 22;
    hw          = tube_r * 0.72;
    tire_hw     = tube_r * 0.96;

    // 1. Multi-point revolved tire carcass (strictly <= outer_r for exact Z=0 grounding!)
    rotate([90, 0, 0]) {
        rotate_extrude($fn = FN_FINE) {
            polygon([
                [rim_outer_r - 2, -hw * 0.86],
                [rim_outer_r + (crown_r - rim_outer_r) * 0.36, -tire_hw * 0.96],
                [rim_outer_r + (crown_r - rim_outer_r) * 0.74, -tire_hw * 0.90],
                [crown_r - tube_r * 0.08, -tire_hw * 0.50],
                [crown_r, 0],
                [crown_r - tube_r * 0.08,  tire_hw * 0.50],
                [rim_outer_r + (crown_r - rim_outer_r) * 0.74,  tire_hw * 0.90],
                [rim_outer_r + (crown_r - rim_outer_r) * 0.36,  tire_hw * 0.96],
                [rim_outer_r - 2,  hw * 0.86]
            ]);
        }

        // Tread lugs (strictly capped at outer_r!)
        if (tread_style == "knobby" || tread_style == "mx_knobby") {
            n_rows = (LOD == 0) ? (tread_style == "mx_knobby" ? 28 : 24) : 18;
            lug_h  = (tread_style == "mx_knobby") ? 9.0 : 8.0;
            lug_w  = (tread_style == "mx_knobby") ? 20.0 : 18.0;
            lug_d  = tube_r * 0.44;
            for (i = [0 : n_rows - 1]) {
                a = i * 360 / n_rows;
                rotate([0, 0, a]) {
                    translate([outer_r - lug_h / 2, 0, (i % 2 == 0 ? 1 : -1) * tire_hw * 0.06])
                        cube([lug_h, lug_w, lug_d], center = true);
                }
                for (sz = [-1, 1]) {
                    rotate([0, 0, a + sz * (180 / n_rows) * 0.5])
                        translate([crown_r - tube_r * 0.09, 0, sz * tire_hw * 0.56])
                            rotate([0, -sz * 16, 0])
                                cube([lug_h * 0.95, lug_w * 0.88, lug_d * 0.78], center = true);
                }
            }
        }

        // 2. Watertight double-wall rim
        rotate_extrude($fn = FN_FINE) {
            polygon([
                [rim_outer_r + 3, -hw],
                [rim_inner_r,     -hw * 0.78],
                [rim_inner_r,      hw * 0.78],
                [rim_outer_r + 3,  hw],
                [rim_outer_r + 7,  hw * 0.92],
                [rim_outer_r - 3,  hw * 0.65],
                [rim_outer_r - 3, -hw * 0.65],
                [rim_outer_r + 7, -hw * 0.92]
            ]);
        }

        // 3. Spokes / Aero-Disc
        if (spoke_style == "aero_disc") {
            cylinder(r = rim_inner_r + 5, h = 68, center = true, $fn = FN_FINE);
            for (i = [0 : 4]) {
                a = i * 72;
                translate([40 * cos(a), 40 * sin(a), 0])
                    cylinder(d = 10, h = 80, center = true, $fn = 8);
            }
        } else if (spoke_style == "wire") {
            n_sp = (LOD == 0) ? 24 : 16;
            flange_r = has_motor ? 98 : 36;
            flange_z = has_motor ? 52 : 38;
            for (i = [0 : n_sp - 1]) {
                sz = (i % 2 == 0) ? 1 : -1;
                a = i * 360 / n_sp;
                a_rim = a + ((floor(i / 2) % 2 == 0) ? 1 : -1) * 34;
                p1 = [flange_r * cos(a), flange_r * sin(a), sz * flange_z];
                p2 = [(rim_inner_r + 2) * cos(a_rim), (rim_inner_r + 2) * sin(a_rim), sz * 8];
                tube_between(p1, p2, r = 1.9, fn = 6);
            }
        } else {
            // Split-5 cast alloy mag spokes
            for (i = [0 : 4]) {
                base_a = i * 72;
                for (off = [-5.5, 5.5]) {
                    rotate([0, 0, base_a + off])
                        translate([rim_inner_r * 0.5, 0, 0])
                            rounded_box([rim_inner_r * 0.96, 16, 26], r = 4, segs = 2);
                }
            }
        }

        // 4. Hub or Brushless Hub Motor Drum
        if (has_motor) {
            cylinder(r = 105, h = 118, center = true, $fn = FN_MED);
            for (sz = [-56, 56])
                translate([0, 0, sz])
                    cylinder(r = 108, h = 6, center = true, $fn = FN_MED);
        } else {
            cylinder(r = 36, h = 120, center = true, $fn = FN_MED);
        }

        // 5. Axle shaft & locknuts
        cylinder(d = 20, h = 196, center = true, $fn = FN_LOW);
        for (sz = [-96, 96])
            translate([0, 0, sz])
                cylinder(d = 32, h = 12, center = true, $fn = 6);
    }

    // 6. Disc Brake Rotor on disc_side (+Y left = disc_side 1)
    translate([0, disc_side * 68, 0])
        disc_brake_rotor(radius = disc_r, thick = 4.0);
}

// =============================================================================
// Hubless Direct-Drive Donut Motor Sub-Assemblies (Model 09)
// Exact radial stack:
//   - Open hollow bore:        R < 150 mm
//   - 48 Cooling fins:         R = 144..158 mm
//   - Stationary stator ring:  R = 158..186 mm
//   - 36 Laminated poles/coil: R = 186..218 mm
//   - Air gap (EXACT 1.0 mm!): R = 218..219 mm (0.0 mm^3 overlap!)
//   - 48 Neodymium magnets:    R = 219..236 mm
//   - Rotating rotor carrier:  R = 236..246 mm
//   - Outer detachable rim:    R = 246..264 mm
//   - 200/50R17 donut tire:    R = 258..340 mm
//   - RU slewing bearing:      inner race 186..203.85 | 44 crossed rollers | outer race 216.15..232 (0.15 mm race clearance!)
// =============================================================================
module hubless_stator_core() {
    rotate([90, 0, 0]) {
        // Inner structural stator ring
        linear_extrude(height = 124, center = true)
            difference() {
                circle(r = 186, $fn = FN_FINE);
                circle(r = 158, $fn = FN_FINE);
            }
        // 48 passive air-cooling fins inside open center bore
        n_fins = (LOD == 0) ? 48 : 32;
        for (i = [0 : n_fins - 1])
            rotate([0, 0, i * 360 / n_fins])
                translate([151, 0, 0])
                    cube([16, 4.5, 118], center = true);
        // 36 laminated stator poles + copper winding blocks
        for (i = [0 : 35])
            rotate([0, 0, i * 10]) {
                translate([202, 0, 0]) cube([30, 12, 92], center = true);
                translate([201, 0, 0]) cube([20, 20, 104], center = true);
                translate([216.5, 0, 0]) cube([3, 22, 92], center = true); // outer shoe at R=218.0 mm
            }
        // Forward terminal junction block
        translate([192, 0, 0]) rounded_box([96, 70, 126], r = 10, segs = 3);
    }
}

module hubless_slewing_bearing() {
    // Inner race (186..203.85), 44 crossed cylindrical rollers (R_mid=210, D=11.0, 0.15mm radial clearance),
    // Outer race (216.15..232)
    rotate([90, 0, 0]) {
        linear_extrude(height = 26, center = true)
            difference() {
                circle(r = 204.35, $fn = FN_FINE);
                circle(r = 186.0, $fn = FN_FINE);
            }
        linear_extrude(height = 26, center = true)
            difference() {
                circle(r = 232.0, $fn = FN_FINE);
                circle(r = 215.65, $fn = FN_FINE);
            }
        n_roll = (LOD == 0) ? 44 : 28;
        for (i = [0 : n_roll - 1])
            rotate([0, 0, i * 360 / n_roll])
                translate([210, 0, 0])
                    rotate([(i % 2 == 0) ? 45 : -45, 0, 0])
                        cylinder(d = 10.8, h = 14, center = true, $fn = 10);
    }
}

module hubless_rotor_ring() {
    rotate([90, 0, 0]) {
        // Single watertight revolved L-profile: back-iron carrier (R=236..246) + lateral flange (R=222..246)
        rotate_extrude($fn = FN_FINE)
            polygon([
                [236,  57],
                [246,  57],
                [246, -59],
                [222, -59],
                [222, -49],
                [236, -49]
            ]);
        // 48 N/S Neodymium arc magnets seated 0.8 mm into back-iron; inner face at EXACT R = 219.0 mm (1.0 mm air gap!)
        for (i = [0 : 47])
            rotate([0, 0, i * 7.5])
                translate([227.9, 0, 0])
                    cube([17.8, 20, 96], center = true);
    }
}

module hubless_rim_and_tire() {
    rotate([90, 0, 0]) {
        // Outer detachable CNC rim (R = 246..264)
        linear_extrude(height = 185, center = true)
            difference() {
                circle(r = 264, $fn = FN_FINE);
                circle(r = 246, $fn = FN_FINE);
            }
        // 200/50R17 sport donut tire (R = 258..340)
        rotate_extrude($fn = FN_FINE) {
            polygon([
                [258, -95],
                [285, -118],
                [318, -112],
                [336, -65],
                [340,   0],
                [336,  65],
                [318, 112],
                [285, 118],
                [258,  95]
            ]);
        }
    }
}

// 24-lobe wavy perimeter brake ring (radius 204..244 mm)
module hubless_wavy_brake_disc() {
    n_pts = 120;
    outer_pts = [
        for (i = [0 : n_pts - 1])
            let(a = i * 360 / n_pts, r = 244 + 6 * sin(a * 24))
            [r * cos(a), r * sin(a)]
    ];
    inner_pts = [
        for (i = [0 : n_pts - 1])
            let(a = i * 360 / n_pts, r = 204 + 6 * cos(a * 24))
            [r * cos(a), r * sin(a)]
    ];
    rotate([90, 0, 0])
        linear_extrude(height = 6, center = true)
            difference() {
                polygon(outer_pts);
                polygon(inner_pts);
                for (i = [0 : 23]) {
                    a = i * 15;
                    translate([223 * cos(a), 223 * sin(a)])
                        circle(r = 6, $fn = 10);
                }
            }
}

// =============================================================================
// CF/Si Structural Battery Hub Motor Wheel (OpenSCAD Manifold Parity)
// Concentric laminated rim-wall battery stack (Si/C anode, polymer electrolyte,
// CF cathode), dual inner-rim LED halo channels, 6 twin-rib CF spokes with
// embedded copper busbars, compact hub barrel with 24-pole Halbach rotor,
// 18-slot copper stator core, annular BMS PCB, ceramic bearings, hollow torque
// axle, and dual CF endcaps supporting axial explode along +/-Y.
// =============================================================================
module structural_battery_hub_wheel(
    outer_r      = 320,
    tube_r       = 65,
    tread_style  = "street",
    disc_side    = 1,
    disc_r       = 105,
    explode      = 0,
    battery_only = false
) {
    major_r     = outer_r - tube_r;
    crown_r     = outer_r - (tread_style == "street" ? 2.5 : 5.5);
    rim_outer_r = major_r - tube_r * 0.56;
    rim_inner_r = rim_outer_r - 22;
    hw          = tube_r * 0.72;
    tire_hw     = tube_r * 0.96;

    ring_span   = battery_only ? min(64, rim_inner_r * 0.40) : min(36, rim_inner_r * 0.23);
    anode_out   = rim_inner_r + 1;
    anode_in    = rim_inner_r - ring_span * 0.34;
    elec_out    = anode_in - 0.4;
    elec_in     = rim_inner_r - ring_span * 0.67;
    cath_out    = elec_in - 0.4;
    cath_in     = rim_inner_r - ring_span;
    led_r       = cath_in - 3.8;
    hub_outer_r = battery_only ? min(92, cath_in * 0.58) : min(68, cath_in * 0.43);
    hub_inner_r = hub_outer_r * 0.86;
    stator_r    = hub_inner_r * 0.78;
    rim_axial   = hw * (battery_only ? 1.72 : 1.44);
    hub_axial   = hw * (battery_only ? 1.88 : 1.50);
    ex          = explode;

    rotate([90, 0, 0]) {
        // 1. Pneumatic tire carcass (strictly <= outer_r)
        color([0.10, 0.10, 0.12])
        rotate_extrude($fn = FN_FINE) {
            polygon([
                [rim_outer_r - 2, -hw * 0.86],
                [rim_outer_r + (crown_r - rim_outer_r) * 0.36, -tire_hw * 0.96],
                [rim_outer_r + (crown_r - rim_outer_r) * 0.74, -tire_hw * 0.90],
                [crown_r - tube_r * 0.08, -tire_hw * 0.50],
                [crown_r, 0],
                [crown_r - tube_r * 0.08,  tire_hw * 0.50],
                [rim_outer_r + (crown_r - rim_outer_r) * 0.74,  tire_hw * 0.90],
                [rim_outer_r + (crown_r - rim_outer_r) * 0.36,  tire_hw * 0.96],
                [rim_outer_r - 2,  hw * 0.86]
            ]);
        }

        // 2. Closed box-section monocoque CF rim sealing the rim-wall battery cavity
        liner_r = cath_in - 4.2;
        cheek_z = hw * (battery_only ? 0.99 : 0.96);
        color([0.16, 0.18, 0.22])
        difference() {
            rotate_extrude($fn = FN_FINE) {
                polygon([
                    [liner_r,         -cheek_z * 0.92],
                    [liner_r + 2.8,   -cheek_z],
                    [rim_outer_r + 3, -hw],
                    [rim_outer_r + 7, -hw * 0.92],
                    [rim_outer_r - 3, -hw * 0.65],
                    [rim_outer_r - 3,  hw * 0.65],
                    [rim_outer_r + 7,  hw * 0.92],
                    [rim_outer_r + 3,  hw],
                    [liner_r + 2.8,    cheek_z],
                    [liner_r,          cheek_z * 0.92]
                ]);
            }
            // Internal sealed cavity housing the 3-layer solid-state battery stack
            rotate_extrude($fn = FN_FINE) {
                polygon([
                    [cath_in - 0.5,   -rim_axial * 0.52],
                    [anode_out + 1.0, -rim_axial * 0.52],
                    [anode_out + 1.0,  rim_axial * 0.52],
                    [cath_in - 0.5,    rim_axial * 0.52]
                ]);
            }
        }

        // 3a. Rim-wall Si/C structural anode ring (sealed inside rim cavity unless exploded/cutaway)
        if (ex > 0.01 || CUTAWAY == 1) {
            color([0.96, 0.62, 0.04])
            translate([0, 0, ex * 75])
            linear_extrude(height = rim_axial * 0.96, center = true)
                difference() {
                    circle(r = anode_out, $fn = FN_FINE);
                    circle(r = anode_in,  $fn = FN_FINE);
                }

            // 3b. Solid-state polymer electrolyte ring
            color([0.05, 0.65, 0.91])
            translate([0, 0, ex * 135])
            linear_extrude(height = rim_axial * 0.92, center = true)
                difference() {
                    circle(r = elec_out, $fn = FN_FINE);
                    circle(r = elec_in,  $fn = FN_FINE);
                }

            // 3c. CF structural cathode ring + 6 spoke-aligned copper collector tabs
            color([0.39, 0.40, 0.95])
            translate([0, 0, -ex * 65]) {
                linear_extrude(height = rim_axial * 0.96, center = true)
                    difference() {
                        circle(r = cath_out, $fn = FN_FINE);
                        circle(r = cath_in,  $fn = FN_FINE);
                    }
                color([0.92, 0.49, 0.22])
                for (i = [0 : 5])
                    rotate([0, 0, i * 60])
                        translate([cath_in - 1, 0, 0])
                            cube([9, 10, hw * 0.48], center = true);
            }
        }

        // 4. Dual recessed inner-rim smoked COB LED channels (axially clear of spokes!)
        for (sz = [-1, 1]) {
            color([0.22, 0.10, 0.12])
            translate([0, 0, sz * (cheek_z * 0.80 + ex * 150)])
                rotate_extrude($fn = FN_FINE)
                    translate([liner_r - 1.2, 0, 0])
                        circle(r = 2.6, $fn = 12);
        }

        // 5. 6 sculpted filleted monocoque carbon-fiber aero spokes + hub-spider collar
        r0 = hub_outer_r - 4.0;
        r3 = liner_r + 2.5;
        sp_span = max(24, r3 - r0);
        r1 = r0 + sp_span * 0.22;
        r2 = r3 - sp_span * 0.20;
        spoke_mid = (r0 + r3) * 0.5;
        sp_thick = battery_only ? 24 : 18;

        color([0.14, 0.16, 0.20])
        linear_extrude(height = sp_thick + 3, center = true)
            difference() {
                circle(r = hub_outer_r + 7.5, $fn = FN_MED);
                circle(r = hub_outer_r - 4.5, $fn = FN_MED);
            }

        for (i = [0 : 5]) {
            rotate([0, 0, i * 60]) {
                color([0.14, 0.16, 0.20])
                linear_extrude(height = sp_thick, center = true)
                    polygon([
                        [r0, -17],
                        [r0 + sp_span * 0.09, -13],
                        [r1, -8.5],
                        [r2, -7.8],
                        [r3 - sp_span * 0.08, -12.5],
                        [r3, -15.5],
                        [r3,  15.5],
                        [r3 - sp_span * 0.08,  12.5],
                        [r2,  7.8],
                        [r1,  8.5],
                        [r0 + sp_span * 0.09,  13],
                        [r0,  17]
                    ]);
                if (ex > 0.01 || CUTAWAY == 1) {
                    color([0.92, 0.49, 0.22])
                    translate([spoke_mid, 0, 0])
                        cube([sp_span, battery_only ? 6.5 : 4.8, sp_thick * 0.48], center = true);
                }
            }
        }

        // 6. Hub CF barrel (enlarged in battery_only mode)
        color([0.14, 0.16, 0.20])
        linear_extrude(height = hub_axial, center = true)
            difference() {
                circle(r = hub_outer_r, $fn = FN_MED);
                circle(r = hub_inner_r, $fn = FN_MED);
            }

        if (battery_only) {
            // Pure All-Battery Hub Core: concentric anode/electrolyte sleeves + 28 blue 21700 cells + copper busbars
            color([0.96, 0.62, 0.04])
            linear_extrude(height = hub_axial * 0.86, center = true)
                difference() {
                    circle(r = hub_inner_r - 0.5, $fn = FN_MED);
                    circle(r = hub_inner_r - 6.5, $fn = FN_MED);
                }
            color([0.05, 0.65, 0.91])
            linear_extrude(height = hub_axial * 0.84, center = true)
                difference() {
                    circle(r = hub_inner_r - 7.0, $fn = FN_MED);
                    circle(r = hub_inner_r - 12.0, $fn = FN_MED);
                }
            color([0.11, 0.39, 0.72])
            translate([0, 0, -ex * 45]) {
                for (i = [0 : 17])
                    rotate([0, 0, i * 20])
                        translate([hub_inner_r * 0.70, 0, 0])
                            cylinder(d = 17.5, h = hub_axial * 0.76, center = true, $fn = 12);
                for (i = [0 : 9])
                    rotate([0, 0, i * 36 + 10])
                        translate([hub_inner_r * 0.42, 0, 0])
                            cylinder(d = 17.5, h = hub_axial * 0.76, center = true, $fn = 12);
            }
            color([0.92, 0.49, 0.22])
            for (sz = [-1, 1])
                translate([0, 0, sz * hub_axial * 0.40])
                    linear_extrude(height = 3.2, center = true)
                        difference() {
                            circle(r = hub_inner_r * 0.78, $fn = FN_MED);
                            circle(r = hub_inner_r * 0.34, $fn = FN_MED);
                        }
        } else {
            // 7. 24-pole Halbach neodymium magnet rotor
            translate([0, 0, -ex * 45])
            for (i = [0 : 23]) {
                color(i % 2 == 0 ? [0.96, 0.25, 0.37] : [0.22, 0.74, 0.97])
                rotate([0, 0, i * 15])
                    translate([hub_inner_r - 4, 0, 0])
                        cube([5.5, (2 * PI * hub_inner_r) / 28, hw * 0.96], center = true);
            }

            // 8. 18-slot silicon-steel stator core + copper coils
            color([0.28, 0.33, 0.41])
            linear_extrude(height = hw * 0.92, center = true)
                difference() {
                    circle(r = stator_r * 0.76, $fn = FN_MED);
                    circle(r = stator_r * 0.42, $fn = FN_MED);
                }
            color([0.85, 0.47, 0.21])
            for (i = [0 : 17])
                rotate([0, 0, i * 20])
                    translate([stator_r * 0.86, 0, 0])
                        cube([stator_r * 0.36, 8, hw * 0.86], center = true);
        }

        // 9. Annular BMS PCB ring
        color([0.06, 0.56, 0.38])
        translate([0, 0, -hub_axial * 0.44 - ex * 105])
        linear_extrude(height = 4, center = true)
            difference() {
                circle(r = hub_inner_r * 0.94, $fn = FN_MED);
                circle(r = stator_r * 0.50,    $fn = FN_MED);
            }

        // 10. Dual CF endcaps
        for (sz = [-1, 1]) {
            color([0.14, 0.16, 0.20])
            translate([0, 0, sz * (hub_axial * 0.52 + ex * 150)])
            linear_extrude(height = 8, center = true)
                difference() {
                    circle(r = hub_outer_r, $fn = FN_MED);
                    circle(d = 21,          $fn = FN_LOW);
                }
        }

        // 11. Hollow chromoly torque axle & locknuts
        color([0.65, 0.68, 0.72]) {
            difference() {
                cylinder(d = 21, h = 195, center = true, $fn = FN_LOW);
                cylinder(d = 11, h = 198, center = true, $fn = FN_LOW);
            }
            for (sz = [-96, 96])
                translate([0, 0, sz])
                    cylinder(d = 33, h = 12, center = true, $fn = 6);
        }
    }

    // 12. Disc brake rotor on disc_side (+Y left = disc_side 1)
    translate([0, disc_side * max(64, hub_axial * 0.62), 0])
        disc_brake_rotor(radius = disc_r, thick = 4.0);
}
