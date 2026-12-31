// =============================================================================
// ebike_scad/wheels/tires_rims.scad — Tires, Sealed Rims, Spokes & Fat Wheels
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Canonical frame: mm, +X forward, +Y left (brake disc side), +Z up.
// All wheels centered at [0,0,0] with axle along the Y axis.
// Strict outer radius capping guarantees max_r <= outer_r for exact Z = 0 seating.
// =============================================================================

// @module tires_rims
// @summary Pneumatic tire carcasses (street/knobby/mx_knobby/donut), double-wall
//          and sealed box-section CFRP rims, 3-cross wire / split-5 / aero-disc /
//          monocoque CFRP busbar spokes, and composable fat wheel assembly.
// @print_ready true

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <brakes.scad>

// @module eb_tire_carcass
// @summary Watertight revolved pneumatic tire carcass (axle along Y, strictly max_r <= outer_r).
// @param outer_r Maximum outer tire radius in mm (strict Z = 0 grounding cap).
// @param tube_r Nominal tire cross-section radius / profile height in mm.
// @param tread Tread style: "street" | "knobby" | "mx_knobby" | "donut".
// @subparts carcass, tread_lugs
// @anchors axle_center=[0,0,0]
// @print_ready true
module eb_tire_carcass(
    outer_r = 330,
    tube_r  = 68,
    tread   = "knobby"
) {
    fn_f        = eb_fn("fine");
    lod         = is_undef($eb_lod) ? 0 : $eb_lod;
    major_r     = outer_r - tube_r;
    is_donut    = (tread == "donut");
    is_knobby   = (tread == "knobby" || tread == "mx_knobby");
    crown_r     = is_donut ? outer_r : (outer_r - (tread == "street" ? 0.0 : (tread == "mx_knobby" ? 7.5 : 6.5)));
    rim_outer_r = is_donut ? max(outer_r * 0.65, outer_r - max(74, tube_r * 1.2)) : (major_r - tube_r * 0.56);
    hw          = is_donut ? max(78, tube_r * 1.40) : (tube_r * 0.72);
    tire_hw     = is_donut ? max(100, tube_r * 1.72) : (tube_r * 0.96);

    eb_color("tire")
    rotate([90, 0, 0]) {
        // Multi-point revolved carcass profile (all vertices strictly <= outer_r)
        if (is_donut) {
            rotate_extrude($fn = fn_f) {
                polygon([
                    [rim_outer_r, -hw],
                    [rim_outer_r + (crown_r - rim_outer_r) * 0.33, -tire_hw],
                    [rim_outer_r + (crown_r - rim_outer_r) * 0.73, -tire_hw * 0.95],
                    [crown_r - (crown_r - rim_outer_r) * 0.05, -tire_hw * 0.55],
                    [crown_r, 0],
                    [crown_r - (crown_r - rim_outer_r) * 0.05,  tire_hw * 0.55],
                    [rim_outer_r + (crown_r - rim_outer_r) * 0.73,  tire_hw * 0.95],
                    [rim_outer_r + (crown_r - rim_outer_r) * 0.33,  tire_hw],
                    [rim_outer_r,  hw]
                ]);
            }
        } else {
            rotate_extrude($fn = fn_f) {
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
        }

        // Tread lugs strictly intersected against cylinder(r = outer_r) so NO vertex exceeds outer_r
        if (is_knobby) {
            n_rows = (lod <= 0) ? (tread == "mx_knobby" ? 28 : 24) : (lod == 1 ? 18 : 12);
            lug_h  = (tread == "mx_knobby") ? 9.5 : 8.5;
            lug_w  = (tread == "mx_knobby") ? 20.0 : 18.0;
            lug_d  = tube_r * 0.44;
            intersection() {
                cylinder(r = outer_r, h = tire_hw * 2.6, center = true, $fn = fn_f);
                union() {
                    for (i = [0 : n_rows - 1]) {
                        a = i * 360 / n_rows;
                        // Center alternating block
                        rotate([0, 0, a])
                            translate([outer_r - lug_h * 0.46, 0, (i % 2 == 0 ? 1 : -1) * tire_hw * 0.06])
                                cube([lug_h, lug_w, lug_d], center = true);
                        // Side shoulder lugs
                        for (sz = [-1, 1]) {
                            rotate([0, 0, a + sz * (180 / n_rows) * 0.5])
                                translate([crown_r - tube_r * 0.08, 0, sz * tire_hw * 0.56])
                                    rotate([0, -sz * 16, 0])
                                        cube([lug_h * 0.95, lug_w * 0.88, lug_d * 0.78], center = true);
                        }
                    }
                }
            }
        }
    }
}

// @module eb_rim_double_wall
// @summary Watertight double-wall bicycle/moto wheel rim revolved around the Y axle.
// @param rim_outer_r Outer rim bead seat radius (mm).
// @param rim_inner_r Inner rim spoke-bed radius (mm).
// @param hw Rim axial half-width along Y (mm).
// @print_ready true
module eb_rim_double_wall(rim_outer_r, rim_inner_r, hw) {
    eb_assert_wall(rim_outer_r - rim_inner_r, "eb_rim_double_wall depth");
    fn_f = eb_fn("fine");

    eb_color("dark_metal")
    rotate([90, 0, 0])
        rotate_extrude($fn = fn_f) {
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
}

// @module eb_rim_monocoque_sealed
// @summary Closed box-section monocoque CFRP rim sealing an internal rim-battery cavity.
// @param rim_outer_r Outer rim bead seat radius (mm).
// @param liner_r Inner carbon liner wall radius (mm).
// @param cheek_z Axial half-width of the inner rim cheek (mm).
// @param cavity_r_in Inner radius of sealed internal battery cavity (mm).
// @param cavity_r_out Outer radius of sealed internal battery cavity (mm).
// @param cavity_h Full axial height of internal battery cavity along Y (mm).
// @print_ready true
module eb_rim_monocoque_sealed(
    rim_outer_r,
    liner_r,
    cheek_z,
    cavity_r_in,
    cavity_r_out,
    cavity_h
) {
    eb_assert_wall(cavity_r_in - liner_r, "eb_rim_monocoque_sealed inner_wall");
    eb_assert_wall(rim_outer_r - cavity_r_out, "eb_rim_monocoque_sealed outer_wall");
    fn_f = eb_fn("fine");

    eb_color("cfrp")
    rotate([90, 0, 0])
        difference() {
            rotate_extrude($fn = fn_f) {
                polygon([
                    [liner_r,         -cheek_z * 0.92],
                    [liner_r + 3.0,   -cheek_z],
                    [rim_outer_r + 3, -cheek_z / 0.96],
                    [rim_outer_r + 7, -cheek_z * 0.96],
                    [rim_outer_r - 3, -cheek_z * 0.68],
                    [rim_outer_r - 3,  cheek_z * 0.68],
                    [rim_outer_r + 7,  cheek_z * 0.96],
                    [rim_outer_r + 3,  cheek_z / 0.96],
                    [liner_r + 3.0,    cheek_z],
                    [liner_r,          cheek_z * 0.92]
                ]);
            }
            // Sealed internal box cavity for concentric solid-state battery stack
            rotate_extrude($fn = fn_f) {
                polygon([
                    [cavity_r_in,  -cavity_h / 2],
                    [cavity_r_out, -cavity_h / 2],
                    [cavity_r_out,  cavity_h / 2],
                    [cavity_r_in,   cavity_h / 2]
                ]);
            }
        }
}

// @module eb_spokes_wire_3cross
// @summary Tangential 3-cross wire spoke lacing built with eb_tube_between (axle along Y).
// @param flange_r Hub flange spoke-hole circle radius (mm).
// @param flange_z Axial half-spacing of hub flanges along Y (mm).
// @param rim_inner_r Inner rim spoke-bed radius (mm).
// @param n_spokes Total alternating left/right spoke count.
// @print_ready false
module eb_spokes_wire_3cross(flange_r, flange_z, rim_inner_r, n_spokes = 24) {
    lod   = is_undef($eb_lod) ? 0 : $eb_lod;
    n_sp  = (lod <= 0) ? n_spokes : max(12, round(n_spokes * 0.66));
    fn_t  = eb_fn("tube");

    eb_color("steel")
    rotate([90, 0, 0]) {
        for (i = [0 : n_sp - 1]) {
            sz    = (i % 2 == 0) ? 1 : -1;
            a     = i * 360 / n_sp;
            cross = ((floor(i / 2) % 2 == 0) ? 1 : -1) * 34;
            a_rim = a + cross;
            p1    = [flange_r * cos(a), flange_r * sin(a), sz * flange_z];
            p2    = [(rim_inner_r + 2) * cos(a_rim), (rim_inner_r + 2) * sin(a_rim), sz * 8];
            eb_tube_between(p1, p2, r = 1.9, fn = min(10, fn_t));
        }
    }
}

// @module eb_spokes_split5
// @summary Cast alloy split-5 mag wheel spokes (axle along Y).
// @param rim_inner_r Inner rim radius where spokes terminate (mm).
// @param thick Axial spoke thickness along Y (mm).
// @print_ready true
module eb_spokes_split5(rim_inner_r, thick = 26) {
    eb_color("dark_metal")
    rotate([90, 0, 0]) {
        for (i = [0 : 4]) {
            base_a = i * 72;
            for (off = [-5.5, 5.5]) {
                rotate([0, 0, base_a + off])
                    translate([rim_inner_r * 0.5, 0, 0])
                        eb_rounded_box([rim_inner_r * 0.96, 16, thick], r = 4, segs = 2);
            }
        }
    }
}

// @module eb_spokes_aero_disc
// @summary Full solid aero-disc wheel cover with 5 recessed mounting bosses (axle along Y).
// @param rim_inner_r Inner rim radius joined by aero disc (mm).
// @param thick Axial thickness across Y (mm).
// @print_ready true
module eb_spokes_aero_disc(rim_inner_r, thick = 68) {
    fn_f = eb_fn("fine");
    eb_color("cfrp")
    rotate([90, 0, 0]) {
        cylinder(r = rim_inner_r + 5, h = thick, center = true, $fn = fn_f);
        for (i = [0 : 4]) {
            a = i * 72;
            translate([40 * cos(a), 40 * sin(a), 0])
                cylinder(d = 10, h = thick + 12, center = true, $fn = 10);
        }
    }
}

// @module eb_spokes_cfrp_busbar
// @summary Sculpted filleted monocoque CFRP aero blades with optional internal copper busbars,
//          axially narrow enough to remain clear of dual inner-rim LED halo channels.
// @param hub_outer_r Hub barrel outer radius where spokes root (mm).
// @param liner_r Inner rim liner radius where spokes terminate (mm).
// @param thick Axial thickness of the CF aero blades along Y (mm).
// @param n_spokes Number of evenly spaced radial spokes.
// @param show_busbars If true, renders enclosed radial copper busbars inside each spoke.
// @param busbar_w Tangential width of copper power busbar (mm).
// @subparts hub_collar, aero_blades, copper_busbars
// @print_ready true
module eb_spokes_cfrp_busbar(
    hub_outer_r,
    liner_r,
    thick        = 18,
    n_spokes     = 6,
    show_busbars = false,
    busbar_w     = 4.8
) {
    r0        = hub_outer_r - 4.0;
    r3        = liner_r + 2.5;
    sp_span   = max(24.0, r3 - r0);
    r1        = r0 + sp_span * 0.22;
    r2        = r3 - sp_span * 0.20;
    spoke_mid = (r0 + r3) * 0.5;
    fn_m      = eb_fn("med");

    rotate([90, 0, 0]) {
        // Molded CFRP hub-spider collar smoothly uniting all spokes on hub barrel
        eb_color("cfrp")
        linear_extrude(height = thick + 3.0, center = true)
            difference() {
                circle(r = hub_outer_r + 7.5, $fn = fn_m);
                circle(r = max(4.0, hub_outer_r - 4.5), $fn = fn_m);
            }

        for (i = [0 : n_spokes - 1]) {
            rotate([0, 0, i * 360 / n_spokes]) {
                eb_color("cfrp")
                linear_extrude(height = thick, center = true)
                    polygon([
                        [r0, -17.5],
                        [r0 + sp_span * 0.09, -13.5],
                        [r1, -8.8],
                        [r2, -8.0],
                        [r3 - sp_span * 0.08, -12.8],
                        [r3, -16.0],
                        [r3,  16.0],
                        [r3 - sp_span * 0.08,  12.8],
                        [r2,   8.0],
                        [r1,   8.8],
                        [r0 + sp_span * 0.09,  13.5],
                        [r0,  17.5]
                    ]);

                if (show_busbars) {
                    eb_color("copper")
                    translate([spoke_mid, 0, 0])
                        cube([sp_span, busbar_w, thick * 0.50], center = true);
                }
            }
        }
    }
}

// @module eb_fat_wheel
// @summary Composable fat-tire wheel assembly with selectable tread, spoke architecture,
//          optional hub motor drum, chromoly axle, locknuts, and ISO disc brake rotor.
// @param outer_r Strict outer tire radius in mm (exact Z = 0 grounding).
// @param tube_r Tire cross-section profile radius in mm.
// @param spoke_style Spoke geometry: "split5" | "wire" | "aero_disc" | "cfrp_busbar".
// @param tread_style Tire tread: "knobby" | "mx_knobby" | "street" | "donut".
// @param has_motor If true, installs enlarged brushless hub motor drum.
// @param disc_side Side for brake rotor: +1 = left (+Y), -1 = right (-Y).
// @param disc_r Brake rotor outer radius in mm.
// @subparts tire, rim, spokes, hub, axle, disc_rotor
// @anchors axle_center=[0,0,0], disc_plane=[0,disc_side*68,0]
// @print_ready false
module eb_fat_wheel(
    outer_r     = 330,
    tube_r      = 68,
    spoke_style = "split5",
    tread_style = "knobby",
    has_motor   = false,
    disc_side   = 1,
    disc_r      = 105
) {
    major_r     = outer_r - tube_r;
    rim_outer_r = major_r - tube_r * 0.56;
    rim_inner_r = rim_outer_r - 22;
    hw          = tube_r * 0.72;
    fn_m        = eb_fn("med");
    fn_l        = eb_fn("low");

    // 1. Pneumatic tire carcass (max_r strictly <= outer_r)
    eb_tire_carcass(outer_r = outer_r, tube_r = tube_r, tread = tread_style);

    // 2. Watertight double-wall rim
    eb_rim_double_wall(rim_outer_r = rim_outer_r, rim_inner_r = rim_inner_r, hw = hw);

    // 3. Spokes / Aero-Disc
    if (spoke_style == "aero_disc") {
        eb_spokes_aero_disc(rim_inner_r = rim_inner_r, thick = 68);
    } else if (spoke_style == "wire") {
        eb_spokes_wire_3cross(
            flange_r    = has_motor ? 98 : 36,
            flange_z    = has_motor ? 52 : 38,
            rim_inner_r = rim_inner_r,
            n_spokes    = 24
        );
    } else if (spoke_style == "cfrp_busbar") {
        eb_spokes_cfrp_busbar(
            hub_outer_r  = has_motor ? 105 : 42,
            liner_r      = rim_inner_r,
            thick        = 18,
            n_spokes     = 6,
            show_busbars = false
        );
    } else {
        eb_spokes_split5(rim_inner_r = rim_inner_r, thick = 26);
    }

    // 4. Hub shell or brushless motor drum + chromoly axle & locknuts
    rotate([90, 0, 0]) {
        eb_color("dark_metal")
        if (has_motor) {
            cylinder(r = 105, h = 118, center = true, $fn = fn_m);
            for (sz = [-56, 56])
                translate([0, 0, sz])
                    cylinder(r = 108, h = 6, center = true, $fn = fn_m);
        } else {
            cylinder(r = 36, h = 120, center = true, $fn = fn_m);
        }

        eb_color("steel") {
            cylinder(d = 20, h = 196, center = true, $fn = fn_l);
            for (sz = [-96, 96])
                translate([0, 0, sz])
                    cylinder(d = 32, h = 12, center = true, $fn = 6);
        }
    }

    // 5. ISO 6-bolt disc brake rotor on disc_side (+Y left = +1)
    translate([0, disc_side * 68, 0])
        eb_disc_rotor(od = disc_r * 2, thick = 4.0, bcd = 44, style = "drilled", radius = disc_r);
}
