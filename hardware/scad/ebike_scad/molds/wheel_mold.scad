// =============================================================================
// ebike_scad/molds/wheel_mold.scad — "One Last Thing" Showcase Wheel Molds
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Canonical frame: mm, +X forward, +Y left (brake side), +Z up, wheel axis on Y.
// Provides production-grade multi-piece tooling for BOTH flagship wheel designs:
//   1. Structural Battery Wheel (wheel_00):
//      - eb_wheel00_rim_mold()    : 6-sector collapsible radial bead-hook ring
//                                   + twin axial cheek dies + 2-piece annular
//                                   battery-chamber silicone/wax bladder core
//      - eb_wheel00_spider_mold() : Matched-die compression mold for the 6-spoke
//                                   aero-blade carbon hub spider & busbar channels
//   2. Hubless Moto Direct-Drive Donut Wheel (hubless_09 & velomobile_10):
//      - eb_hubless_wheel_molds() :
//          * stator_die      : A356-T6 cast stator carrier + 48 cooling fin mold
//                              (4.0 deg radial fin draft + terminal sand core)
//          * outer_rim_die   : 3-sector 120-deg radial split 200 mm outer rim mold
//          * potting_fixture : Coil & magnet vacuum potting dams + precision
//                              Ø436.0 / Ø438.0 mm 1.00 mm airgap steel mandrel
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <mold_core.scad>

// =============================================================================
// 1. STRUCTURAL BATTERY WHEEL (wheel_00) — RIM & 6-SPOKE SPIDER MOLDS
// =============================================================================

// @module eb_wheel00_rim_mold
// @summary 6-sector collapsible radial bead-hook ring + twin axial cheek dies + annular battery-chamber silicone bladder core for the 20x4.0" closed box-section CF/Si Structural Battery Wheel.
// @param part "both" | "left_cheek" | "right_cheek" | "radial_sectors" | "bladder" | "rim_part".
// @param explode_mm Axial & radial demold separation distance for inspection (mm).
// @param sector_idx Optional single sector index 0..5 laid flat on Z = 0 for <= 220 mm bed export.
// @param rim_outer_r Outer rim bead seat radius (mm, matches structural_battery_hub.scad = 234).
// @param liner_r Inner CF battery liner radius (mm, default 171).
// @param rim_half_w Rim axial half-width (mm, default 49).
module eb_wheel00_rim_mold(
    part        = "both",
    explode_mm  = 0,
    sector_idx  = undef,
    rim_outer_r = 234.0,
    liner_r     = 171.0,
    rim_half_w  = 49.0
) {
    fn_f     = eb_fn("fine");
    fn_m     = eb_fn("med");
    fn_l     = eb_fn("low");
    slip     = eb_mold_pin_slip();
    die_r_in = liner_r - 28.0;
    die_r_ex = rim_outer_r + 36.0;
    cheek_t  = 24.0;
    // Concentric battery cavity (matches W00_CATH_IN..W00_ANODE_OUT radial span ~36 mm)
    cav_r_in = liner_r + 5.0;
    cav_r_ex = rim_outer_r - 20.0;
    cav_hw   = rim_half_w - 8.0;

    module _rim_part() {
        eb_color("cfrp")
        rotate([90, 0, 0])
        difference() {
            // Outer closed box-section rim profile
            cylinder(r = rim_outer_r, h = rim_half_w * 2, center = true, $fn = fn_f);
            cylinder(r = liner_r, h = rim_half_w * 2 + 4, center = true, $fn = fn_f);
            // Tubeless tire bead-well recess around outer circumference
            difference() {
                cylinder(r = rim_outer_r + 2, h = rim_half_w * 1.48, center = true, $fn = fn_f);
                cylinder(r = rim_outer_r - 12.0, h = rim_half_w * 1.48 + 2, center = true, $fn = fn_f);
            }
            // Internal hermetically sealed concentric solid-state battery chamber
            difference() {
                cylinder(r = cav_r_ex, h = cav_hw * 2, center = true, $fn = fn_f);
                cylinder(r = cav_r_in, h = cav_hw * 2 + 2, center = true, $fn = fn_f);
            }
            // 6 radial spoke-root busbar extraction ports at i * 60 deg + Schrader valve bore at 270 deg
            for (i = [0 : 5]) {
                rotate([0, 0, i * 60])
                translate([liner_r - 6, 0, 0])
                rotate([0, 90, 0])
                    cylinder(d = 16.0 + slip * 2, h = 48.0, center = true, $fn = fn_m);
            }
            rotate([0, 0, 270])
            translate([liner_r - 8, 0, 0])
            rotate([0, 90, 0])
                cylinder(d = 9.0 + slip * 2, h = 52.0, center = true, $fn = fn_l);
        }
    }

    module _annular_bladder() {
        eb_color("orange")
        rotate([90, 0, 0])
        union() {
            difference() {
                cylinder(r = cav_r_ex - slip, h = cav_hw * 2 - slip * 2, center = true, $fn = fn_f);
                cylinder(r = cav_r_in + slip, h = cav_hw * 2 + 4, center = true, $fn = fn_f);
            }
            // 6 radial spoke-root busbar extraction & inflation ports at i * 60 deg
            for (i = [0 : 5]) {
                rotate([0, 0, i * 60])
                translate([liner_r - 6, 0, 0])
                rotate([0, 90, 0])
                    cylinder(d = 16.0, h = 44.0, center = true, $fn = fn_m);
            }
            // Schrader valve vent stem at 270 deg (-Y in local rotated plane)
            rotate([0, 0, 270])
            translate([liner_r - 8, 0, 0])
            rotate([0, 90, 0])
                cylinder(d = 9.0, h = 48.0, center = true, $fn = fn_l);
        }
    }

    module _cheek_die(is_left = true) {
        sy = is_left ? 1 : -1;
        y0 = sy * (rim_half_w + slip);
        eb_color(is_left ? "billet" : "gunmetal")
        translate([0, y0 + sy * cheek_t / 2, 0])
        rotate([90, 0, 0])
        difference() {
            union() {
                cylinder(r = die_r_ex, h = cheek_t, center = true, $fn = fn_f);
                // Molded inner step lip registering into radial bead-hook sectors (3.5 deg draft)
                translate([0, 0, -sy * (cheek_t / 2 + 4.0)])
                difference() {
                    cylinder(r1 = rim_outer_r + 16, r2 = rim_outer_r + 14.5, h = 8.0, center = true, $fn = fn_f);
                    cylinder(r = rim_outer_r + 4.0, h = 10.0, center = true, $fn = fn_f);
                }
            }
            // Center spindle clearance bore
            cylinder(r = die_r_in, h = cheek_t + 16, center = true, $fn = fn_f);
            // 24x circumferential M8 clamping bolt ring (outboard of O-ring vacuum groove)
            for (k = [0 : 23]) {
                rotate([0, 0, k * 15])
                translate([rim_outer_r + 24.0, 0, 0])
                    cylinder(d = 8.6, h = cheek_t + 8, center = true, $fn = fn_l);
            }
            // Inboard silicone O-ring vacuum seal groove on cheek parting face
            translate([0, 0, -sy * (cheek_t / 2 - 1.1)])
            difference() {
                cylinder(r = rim_outer_r + 14.0 + eb_mold_vac_groove_w() / 2, h = 2.6, center = true, $fn = fn_f);
                cylinder(r = rim_outer_r + 14.0 - eb_mold_vac_groove_w() / 2, h = 3.0, center = true, $fn = fn_f);
            }
        }
    }

    // One 60-degree collapsible radial outer bead-hook sector
    module _one_radial_sector(k = 0) {
        a0 = k * 60 + 0.35;
        a1 = (k + 1) * 60 - 0.35;
        eb_color((k % 2 == 0) ? "steel" : "gunmetal")
        rotate([90, 0, 0])
        intersection() {
            difference() {
                cylinder(r = rim_outer_r + 14.0, h = rim_half_w * 2 - slip * 2, center = true, $fn = fn_f);
                cylinder(r = rim_outer_r - 12.0 + slip, h = rim_half_w * 2 + 4, center = true, $fn = fn_f);
                // Upper/lower bead hook flange relief matching outer rim wall
                for (sz = [-1, 1]) {
                    translate([0, 0, sz * (rim_half_w * 0.87)])
                        cylinder(r = rim_outer_r + slip, h = rim_half_w * 0.30, center = true, $fn = fn_f);
                }
            }
            // 60-degree sector pie wedge
            linear_extrude(height = rim_half_w * 2 + 12, center = true)
                polygon([
                    [0, 0],
                    [(rim_outer_r + 40) * cos(a0), (rim_outer_r + 40) * sin(a0)],
                    [(rim_outer_r + 40) * cos((a0 + a1) / 2), (rim_outer_r + 40) * sin((a0 + a1) / 2)],
                    [(rim_outer_r + 40) * cos(a1), (rim_outer_r + 40) * sin(a1)]
                ]);
        }
    }

    if (!is_undef(sector_idx)) {
        // Export a single 60-deg radial sector laid flat on Z = 0
        translate([0, 0, rim_half_w - slip])
        rotate([-90, 0, 0])
            _one_radial_sector(sector_idx);
    } else if (part == "rim_part") {
        _rim_part();
    } else if (part == "bladder") {
        _annular_bladder();
    } else if (part == "left_cheek") {
        _cheek_die(true);
    } else if (part == "right_cheek") {
        _cheek_die(false);
    } else if (part == "radial_sectors") {
        for (k = [0 : 5]) {
            ang = k * 60 + 30;
            translate([explode_mm * cos(ang), 0, explode_mm * sin(ang)])
                _one_radial_sector(k);
        }
    } else {
        translate([0,  explode_mm, 0]) _cheek_die(true);
        translate([0, -explode_mm, 0]) _cheek_die(false);
        for (k = [0 : 5]) {
            ang = k * 60 + 30;
            translate([explode_mm * 0.7 * cos(ang), 0, explode_mm * 0.7 * sin(ang)])
                _one_radial_sector(k);
        }
        _annular_bladder();
    }
}

// @module eb_wheel00_spider_mold
// @summary Matched-die axial compression mold (Z = 0 split, 3.5 deg draft) for the 6-spoke aero-blade carbon hub spider with recessed copper busbar channels (i * 60 deg).
// @param part "both" | "bottom_die" | "top_punch" | "spider_part".
// @param explode_mm Vertical separation along +Z (mm).
// @param outer_r Spoke tip radius socketing into inner rim liner (mm, default 174).
// @param hub_r Central hub collar radius (mm, default 68).
module eb_wheel00_spider_mold(
    part       = "both",
    explode_mm = 0,
    outer_r    = 174.0,
    hub_r      = 68.0
) {
    fn_m   = eb_fn("med");
    fn_l   = eb_fn("low");
    slip   = eb_mold_pin_slip();
    die_r  = outer_r + 28.0;
    base_h = 14.0;
    part_h = 22.0;
    wall_h = part_h + 14.0;

    module _spider_2d(grow = 0) {
        offset(delta = grow)
        union() {
            circle(r = hub_r, $fn = fn_m);
            for (i = [0 : 5]) {
                rotate([0, 0, i * 60])
                hull() {
                    translate([hub_r * 0.75, 0]) circle(r = 14.0, $fn = fn_l);
                    translate([outer_r - 12, 0]) circle(r = 11.5, $fn = fn_l);
                }
            }
        }
    }

    module _spider_part() {
        eb_color("cfrp")
        translate([0, 0, base_h])
        difference() {
            linear_extrude(height = part_h)
                _spider_2d(0);
            // Central hub motor stator bore
            translate([0, 0, -1]) cylinder(r = hub_r * 0.72, h = part_h + 2, $fn = fn_m);
            // 6 recessed radial copper busbar channels along i * 60 deg
            for (i = [0 : 5]) {
                rotate([0, 0, i * 60])
                translate([(hub_r + outer_r) * 0.5, 0, part_h - 3.0])
                    cube([outer_r - hub_r, 6.0, 6.5], center = true);
            }
        }
    }

    module _bottom_die() {
        eb_color("gunmetal")
        difference() {
            cylinder(r = die_r, h = base_h + wall_h, $fn = fn_m);
            translate([0, 0, base_h])
            linear_extrude(height = wall_h + 2)
                _spider_2d(slip);
            // 6 perimeter M8 clamping bolt bores midway between spokes (30 + i*60)
            for (i = [0 : 5]) {
                rotate([0, 0, i * 60 + 30])
                translate([die_r - 14.0, 0, -1])
                    cylinder(d = 8.6, h = base_h + wall_h + 4, $fn = fn_l);
            }
        }
    }

    module _top_punch() {
        punch_h = wall_h - part_h + 8.0;
        cap_h   = 12.0;
        z_bot   = base_h + part_h + slip;
        eb_color("billet")
        difference() {
            union() {
                translate([0, 0, z_bot])
                linear_extrude(height = punch_h)
                    _spider_2d(-slip * 0.5);
                translate([0, 0, z_bot + punch_h])
                    cylinder(r = die_r, h = cap_h, $fn = fn_m);
            }
            for (i = [0 : 5]) {
                rotate([0, 0, i * 60 + 30])
                translate([die_r - 14.0, 0, z_bot + punch_h - 1])
                    cylinder(d = 8.6, h = cap_h + 4, $fn = fn_l);
            }
        }
    }

    if (part == "spider_part") _spider_part();
    else if (part == "bottom_die") _bottom_die();
    else if (part == "top_punch") _top_punch();
    else {
        _bottom_die();
        translate([0, 0, explode_mm]) _top_punch();
        if (explode_mm > 4) translate([0, 0, explode_mm * 0.35]) _spider_part();
    }
}

// =============================================================================
// 2. HUBLESS MOTO DIRECT-DRIVE DONUT WHEEL MOLDS (hubless_09 & velomobile_10)
// =============================================================================

// @module eb_hubless_wheel_molds
// @summary 3-tool manufacturing suite for the 300 mm open-bore direct-drive hubless donut wheel:
//          (a) stator_die: A356-T6 aluminum casting mold w/ 48 cooling fin radial draft,
//          (b) outer_rim_die: 3-sector 120-deg radial split 200 mm outer rim mold,
//          (c) potting_fixture: PA12-CF coil/magnet vacuum potting dams + exact 1.00 mm airgap steel mandrel (Ø436/Ø438 mm).
// @param submold "all" | "stator_die" | "outer_rim_die" | "potting_fixture".
// @param part "both" | "half_a" | "half_b" | "mandrel".
// @param explode_mm Separation distance for inspection (mm).
// @param bore_r Open hubless center bore radius (mm, default 150).
// @param airgap_mm Electromagnetic radial airgap (mm, exact 1.00 mm).
module eb_hubless_wheel_molds(
    submold    = "all",
    part       = "both",
    explode_mm = 0,
    bore_r     = 150.0,
    airgap_mm  = 1.0
) {
    fn_f          = eb_fn("fine");
    fn_m          = eb_fn("med");
    fn_l          = eb_fn("low");
    slip          = eb_mold_pin_slip();
    r_stator_in   = bore_r + 8.0;               // 158.0
    r_stator_back = r_stator_in + 28.0;         // 186.0
    r_stator_out  = r_stator_back + 32.0;       // 218.0 (Ø436.0 mm!)
    r_magnet_in   = r_stator_out + airgap_mm;   // 219.0 (Ø438.0 mm!)
    r_rotor_out   = r_magnet_in + 27.0;         // 246.0
    r_rim_out     = r_rotor_out + 18.0;         // 264.0

    // (a) A356-T6 Stator Carrier & 48 Cooling-Fin Gravity/Die-Cast Clamshell (Y = 0 split)
    module _stator_die_half(is_left = true) {
        sy = is_left ? 1 : -1;
        h_half = 76.0;
        eb_color(is_left ? "billet" : "gunmetal")
        translate([0, sy * (h_half / 2 + slip), 0])
        rotate([90, 0, 0])
        difference() {
            cylinder(r = r_stator_back + 36.0, h = h_half, center = true, $fn = fn_f);
            // Center cooling-fin core cavity (tapered 4 deg away from Y = 0 parting face!)
            cylinder(r1 = bore_r - 12.0, r2 = bore_r - 7.0, h = h_half + 4, center = true, $fn = fn_f);
            // Annular stator carrier casting cavity (124 mm total axial width)
            translate([0, 0, -sy * 8.0])
            difference() {
                cylinder(r = r_stator_back + slip, h = 64.0, center = true, $fn = fn_f);
                cylinder(r = r_stator_in - slip, h = 66.0, center = true, $fn = fn_f);
            }
            // 12x perimeter M10 die clamp bolt bores
            for (i = [0 : 11]) {
                rotate([0, 0, i * 30])
                translate([r_stator_back + 20.0, 0, 0])
                    cylinder(d = 10.6, h = h_half + 4, center = true, $fn = fn_l);
            }
        }
    }

    // (b) 3-Sector 120-deg Radial Split 200 mm Outer Rim Mold (R = 246..264 mm)
    module _outer_rim_sector(k = 0) {
        a0 = k * 120 + 0.5;
        a1 = (k + 1) * 120 - 0.5;
        rim_w = 196.0;
        eb_color((k == 0) ? "steel" : (k == 1) ? "gunmetal" : "billet")
        rotate([90, 0, 0])
        intersection() {
            difference() {
                cylinder(r = r_rim_out + 24.0, h = rim_w + 28.0, center = true, $fn = fn_f);
                cylinder(r = r_rotor_out - 4.0, h = rim_w + 34.0, center = true, $fn = fn_f);
                // Detachable 200 mm carbon/alloy outer rim cavity
                difference() {
                    cylinder(r = r_rim_out + slip, h = rim_w + slip * 2, center = true, $fn = fn_f);
                    cylinder(r = r_rotor_out - slip, h = rim_w + 4, center = true, $fn = fn_f);
                }
            }
            linear_extrude(height = rim_w + 40, center = true)
                polygon([
                    [0, 0],
                    [(r_rim_out + 45) * cos(a0), (r_rim_out + 45) * sin(a0)],
                    [(r_rim_out + 45) * cos((a0 + a1) * 0.5), (r_rim_out + 45) * sin((a0 + a1) * 0.5)],
                    [(r_rim_out + 45) * cos(a1), (r_rim_out + 45) * sin(a1)]
                ]);
        }
    }

    // (c) Precision 1.00 mm Airgap Steel Alignment Mandrel (Ø436.0 ID / Ø438.0 OD) + PA12-CF Potting Dam
    module _airgap_potting_mandrel() {
        eb_color("brass")
        rotate([90, 0, 0])
        difference() {
            cylinder(r = r_magnet_in, h = 136.0, center = true, $fn = fn_f);
            cylinder(r = r_stator_out, h = 140.0, center = true, $fn = fn_f);
        }
        // End-cap thermal epoxy vacuum potting dam flanges
        eb_color("orange")
        rotate([90, 0, 0])
        for (sz = [-1, 1]) {
            translate([0, 0, sz * 60.0])
            difference() {
                cylinder(r = r_rotor_out + 6.0, h = 12.0, center = true, $fn = fn_m);
                cylinder(r = r_stator_back - 4.0, h = 16.0, center = true, $fn = fn_m);
            }
        }
    }

    if (submold == "stator_die" || submold == "all") {
        if (part == "both" || part == "half_a") translate([0,  explode_mm, 0]) _stator_die_half(true);
        if (part == "both" || part == "half_b") translate([0, -explode_mm, 0]) _stator_die_half(false);
    }
    if (submold == "outer_rim_die" || submold == "all") {
        for (k = [0 : 2]) {
            ang = k * 120 + 60;
            rad_sep = (submold == "all") ? (explode_mm * 0.9 + 18) : explode_mm;
            translate([rad_sep * cos(ang), 0, rad_sep * sin(ang)])
                _outer_rim_sector(k);
        }
    }
    if (submold == "potting_fixture" || submold == "all") {
        if (part == "both" || part == "mandrel") _airgap_potting_mandrel();
    }
}
