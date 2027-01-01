// =============================================================================
// ebike_scad/molds/frame_mold.scad — Parametric Composite Bike Frame Clamshell Molds
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Supports all streamlined Sparky v3 vehicle presets:
//   - "default"       : Baseline minimalist/pedal diamond monocoque (QA-locked)
//   - "aero_beam"     : Aero Beam Road Bike (road_aero_13) cantilevered Z-beam
//                       + rear disc hugger + top bento pod + rear tower bay
//   - "model_h"       : Stretched fat-tire cruiser w/ top console-tank slide-core
//   - "model_o"       : Electric-only tadpole cruiser trike backbone
//   - "model_t"       : Unified scrambler/moped/pitbike w/ swappable trim inserts
//   - "utility_cargo" : Open step-through cargo keel w/ rear pannier slide-cores
//   - "hubless_moto"  : Perimeter trellis + hollow cargo core + floor battery keel
//   - "velomobile"    : 2.55 m teardrop monocoque fuselage + wheel-well plugs
//   - "long_john"     : Front-loader cargo dual-headtube rear/keel mold
//   - "tandem"        : Classic Tandem 3-section modular lug-cluster molds (6 tiles)
//   - "trail_trike"   : Vertical-headstock trail reverse-trike backbone
// Canonical frame: mm, +X forward, +Y left (brake side), +Z up, parting plane Y = 0.
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <mold_core.scad>

// Internal 2D XZ side elevation silhouette per Sparky v3 preset
module _eb_frame_2d_silhouette(
    head_top = [380, 920],
    head_bot = [445, 730],
    bb_pos   = [-20, 310],
    seat_top = [-280, 790],
    rear_ax  = [-620, 330],
    tube_w   = 34,
    preset   = "default"
) {
    fn_l = eb_fn("low");
    if (preset == "aero_beam") {
        // Pure cantilevered Z-monocoque (ZERO downtube, ZERO seatstays!)
        // 1. Bladed aero headtube (72.5 deg)
        hull() {
            translate([315, 798]) circle(r = 24, $fn = fn_l);
            translate([344, 706]) circle(r = 26, $fn = fn_l);
        }
        // 2. Chunky horizontal cantilever aero beam spine (y = 610..696)
        hull() {
            translate([320, 696]) circle(r = 26, $fn = fn_l);
            translate([260, 650]) circle(r = 38, $fn = fn_l);
            translate([-200, 655]) circle(r = 42, $fn = fn_l);
        }
        // 3. Flush matte-orange top aero bento pod envelope
        hull() {
            translate([280, 714]) circle(r = 12, $fn = fn_l);
            translate([-184, 792]) circle(r = 18, $fn = fn_l);
            translate([-184, 696]) circle(r = 22, $fn = fn_l);
        }
        // 4. Vertical aero seat-tower fairing + 78 deg seatpost mast down to BB
        hull() {
            translate([-215, 838]) circle(r = 22, $fn = fn_l);
            translate([-295, 780]) circle(r = 26, $fn = fn_l);
            translate([-285, 620]) circle(r = 30, $fn = fn_l);
            translate([-150, 480]) circle(r = 36, $fn = fn_l);
            translate([-95, 275])  circle(r = 38, $fn = fn_l);
        }
        // 5. Dropped aero horizontal chainstay/monostay straight to 700c rear axle
        hull() {
            translate([-95, 275])  circle(r = 34, $fn = fn_l);
            translate([-300, 305]) circle(r = 22, $fn = fn_l);
            translate([-505, 345]) circle(r = 20, $fn = fn_l);
        }
    } else if (preset == "utility_cargo") {
        // Open step-through hydroformed utility keel (455 mm true standover!)
        hull() {
            translate([435, 905]) circle(r = 34, $fn = fn_l);
            translate([525, 665]) circle(r = 36, $fn = fn_l);
        }
        hull() {
            translate([510, 680]) circle(r = 36, $fn = fn_l);
            translate([320, 360]) circle(r = 46, $fn = fn_l);
            translate([-250, 310]) circle(r = 48, $fn = fn_l);
        }
        hull() {
            translate([-250, 310]) circle(r = 44, $fn = fn_l);
            translate([-240, 710]) circle(r = 38, $fn = fn_l);
            translate([-560, 705]) circle(r = 34, $fn = fn_l);
        }
        hull() {
            translate([-250, 310]) circle(r = 32, $fn = fn_l);
            translate([-680, 305]) circle(r = 26, $fn = fn_l);
        }
    } else if (preset == "velomobile") {
        // 2.55 m aerodynamic teardrop velomobile monocoque fuselage
        hull() {
            translate([1060, 330]) circle(r = 65, $fn = fn_l);
            translate([680, 490])  circle(r = 165, $fn = fn_l);
            translate([120, 560])  circle(r = 225, $fn = fn_l);
            translate([-580, 620]) circle(r = 240, $fn = fn_l);
            translate([-1280, 460]) circle(r = 110, $fn = fn_l);
            translate([-1420, 360]) circle(r = 48, $fn = fn_l);
        }
    } else if (preset == "tandem") {
        // Double-diamond inline tandem (1810 mm WB)
        hull() { translate([654, 806]) circle(r = 28, $fn = fn_l); translate([692, 681]) circle(r = 28, $fn = fn_l); }
        hull() { translate([665, 770]) circle(r = 24, $fn = fn_l); translate([128, 769]) circle(r = 24, $fn = fn_l); translate([-622, 768]) circle(r = 24, $fn = fn_l); }
        hull() { translate([684, 706]) circle(r = 28, $fn = fn_l); translate([265, 290]) circle(r = 36, $fn = fn_l); }
        hull() { translate([265, 290]) circle(r = 34, $fn = fn_l); translate([-485, 290]) circle(r = 34, $fn = fn_l); }
        hull() { translate([265, 290]) circle(r = 26, $fn = fn_l); translate([97, 874]) circle(r = 24, $fn = fn_l); }
        hull() { translate([-485, 290]) circle(r = 26, $fn = fn_l); translate([-653, 874]) circle(r = 24, $fn = fn_l); }
        hull() { translate([-485, 290]) circle(r = 22, $fn = fn_l); translate([-905, 345]) circle(r = 20, $fn = fn_l); }
        hull() { translate([-622, 768]) circle(r = 20, $fn = fn_l); translate([-905, 345]) circle(r = 20, $fn = fn_l); }
    } else if (preset == "model_t") {
        // Unified Model T Scrambler / Cafe / MX perimeter twin-cradle
        hull() { translate([360, 960]) circle(r = 36, $fn = fn_l); translate([430, 740]) circle(r = 38, $fn = fn_l); }
        hull() { translate([360, 920]) circle(r = 36, $fn = fn_l); translate([80, 860]) circle(r = 44, $fn = fn_l); translate([-660, 805]) circle(r = 32, $fn = fn_l); }
        hull() { translate([420, 745]) circle(r = 36, $fn = fn_l); translate([220, 340]) circle(r = 40, $fn = fn_l); translate([-260, 330]) circle(r = 42, $fn = fn_l); }
        hull() { translate([-260, 330]) circle(r = 38, $fn = fn_l); translate([-260, 810]) circle(r = 36, $fn = fn_l); }
        hull() { translate([-260, 335]) circle(r = 30, $fn = fn_l); translate([-620, 330]) circle(r = 26, $fn = fn_l); }
    } else if (preset == "model_h") {
        // Model H long-rake fat-tire cruiser w/ top console-tank hump
        hull() { translate([340, 970]) circle(r = 38, $fn = fn_l); translate([430, 770]) circle(r = 38, $fn = fn_l); }
        hull() { translate([360, 890]) circle(r = 38, $fn = fn_l); translate([100, 860]) circle(r = 52, $fn = fn_l); translate([-620, 690]) circle(r = 32, $fn = fn_l); }
        hull() { translate([420, 780]) circle(r = 36, $fn = fn_l); translate([240, 250]) circle(r = 44, $fn = fn_l); translate([-280, 250]) circle(r = 44, $fn = fn_l); }
        hull() { translate([-240, 250]) circle(r = 36, $fn = fn_l); translate([-240, 680]) circle(r = 34, $fn = fn_l); }
        hull() { translate([-260, 255]) circle(r = 30, $fn = fn_l); translate([-660, 320]) circle(r = 26, $fn = fn_l); }
    } else if (preset == "long_john") {
        // Long-John dual-headtube low-cargo deck frame
        hull() { translate([-228, 828]) circle(r = 30, $fn = fn_l); translate([-149, 570]) circle(r = 30, $fn = fn_l); }
        hull() { translate([-210, 768]) circle(r = 26, $fn = fn_l); translate([-769, 751]) circle(r = 26, $fn = fn_l); }
        hull() { translate([-162, 612]) circle(r = 28, $fn = fn_l); translate([-635, 285]) circle(r = 34, $fn = fn_l); }
        hull() { translate([-635, 285]) circle(r = 32, $fn = fn_l); translate([-802, 867]) circle(r = 26, $fn = fn_l); }
        hull() { translate([-635, 285]) circle(r = 28, $fn = fn_l); translate([-115, 375]) circle(r = 32, $fn = fn_l); translate([508, 365]) circle(r = 32, $fn = fn_l); translate([695, 500]) circle(r = 28, $fn = fn_l); }
        hull() { translate([-635, 285]) circle(r = 24, $fn = fn_l); translate([-1055, 345]) circle(r = 22, $fn = fn_l); }
        hull() { translate([-769, 751]) circle(r = 20, $fn = fn_l); translate([-1055, 345]) circle(r = 22, $fn = fn_l); }
    } else if (preset == "model_o" || preset == "trail_trike") {
        // Tadpole reverse-trike backbone
        hull() { translate([440, 820]) circle(r = 34, $fn = fn_l); translate([460, 320]) circle(r = 38, $fn = fn_l); translate([780, 300]) circle(r = 36, $fn = fn_l); }
        hull() { translate([440, 720]) circle(r = 34, $fn = fn_l); translate([-240, 640]) circle(r = 36, $fn = fn_l); translate([-200, 310]) circle(r = 40, $fn = fn_l); }
        hull() { translate([460, 380]) circle(r = 36, $fn = fn_l); translate([-200, 310]) circle(r = 40, $fn = fn_l); }
        hull() { translate([-200, 310]) circle(r = 30, $fn = fn_l); translate([-740, 330]) circle(r = 26, $fn = fn_l); }
    } else if (preset == "hubless_moto") {
        // Hubless Moto open perimeter trellis + floor battery keel
        hull() { translate([515, 855]) circle(r = 38, $fn = fn_l); translate([605, 655]) circle(r = 38, $fn = fn_l); }
        hull() { translate([535, 810]) circle(r = 34, $fn = fn_l); translate([300, 800]) circle(r = 36, $fn = fn_l); translate([-180, 740]) circle(r = 36, $fn = fn_l); translate([-740, 865]) circle(r = 26, $fn = fn_l); }
        hull() { translate([580, 690]) circle(r = 36, $fn = fn_l); translate([350, 215]) circle(r = 44, $fn = fn_l); translate([-280, 215]) circle(r = 44, $fn = fn_l); }
        hull() { translate([-180, 740]) circle(r = 34, $fn = fn_l); translate([-280, 340]) circle(r = 38, $fn = fn_l); }
    } else {
        // Default baseline monocoque diamond silhouette
        hull() {
            translate(head_top) circle(r = tube_w * 0.95, $fn = fn_l);
            translate(head_bot) circle(r = tube_w * 0.95, $fn = fn_l);
            translate([head_bot[0] - 40, head_bot[1] - 40]) circle(r = tube_w * 0.9, $fn = fn_l);
        }
        hull() {
            translate(head_top) circle(r = tube_w * 0.85, $fn = fn_l);
            translate([120, 825]) circle(r = tube_w * 0.92, $fn = fn_l);
            translate(seat_top) circle(r = tube_w * 0.85, $fn = fn_l);
        }
        hull() {
            translate(head_bot) circle(r = tube_w * 0.95, $fn = fn_l);
            translate([200, 460]) circle(r = tube_w * 1.35, $fn = fn_l);
            translate(bb_pos) circle(r = tube_w * 1.25, $fn = fn_l);
        }
        hull() {
            translate(seat_top) circle(r = tube_w * 0.82, $fn = fn_l);
            translate([-190, 560]) circle(r = tube_w * 0.92, $fn = fn_l);
            translate(bb_pos) circle(r = tube_w * 1.15, $fn = fn_l);
        }
        hull() {
            translate(bb_pos) circle(r = tube_w * 0.85, $fn = fn_l);
            translate([-360, 320]) circle(r = tube_w * 0.65, $fn = fn_l);
            translate(rear_ax) circle(r = tube_w * 0.72, $fn = fn_l);
        }
        hull() {
            translate(seat_top) circle(r = tube_w * 0.68, $fn = fn_l);
            translate([-470, 570]) circle(r = tube_w * 0.52, $fn = fn_l);
            translate(rear_ax) circle(r = tube_w * 0.68, $fn = fn_l);
        }
    }
}

// @module eb_monocoque_frame_positive
// @summary Draft-verified (>= 3.0 deg) 3D composite monocoque e-bike/road/e-moto frame positive solid for molding or master plugs.
// @param half_width Half-thickness of main monocoque body along +/-Y (mm).
// @param draft_deg Outward demold draft angle away from Y = 0 parting plane (deg, >= 3.0).
// @param with_bb If true, include BSA 68 mm pedal bottom-bracket boss; false = clean direct-drive keel.
// @param rear_half_w Lateral rear axle dropout half-spacing (mm).
// @param shrink_scale Isotropic cure-shrinkage scale factor (1.0 for nominal part).
// @param cavity_clear Mold cavity expansion clearance (mm, 0 for positive part).
// @param preset Vehicle preset name ("default" | "aero_beam" | "model_h" | "model_o" | "model_t" | "utility_cargo" | "hubless_moto" | "velomobile" | "long_john" | "tandem" | "trail_trike").
module eb_monocoque_frame_positive(
    half_width   = 44,
    draft_deg    = 3.5,
    with_bb      = false,
    rear_half_w  = 78,
    shrink_scale = 1.0,
    cavity_clear = 0.0,
    preset       = "default"
) {
    head_top = (preset == "aero_beam") ? [315, 798] : [380, 920];
    head_bot = (preset == "aero_beam") ? [344, 706] : [445, 730];
    bb_pos   = (preset == "aero_beam") ? [-95, 275] : [-20, 310];
    seat_top = (preset == "aero_beam") ? [-215, 838] : [-280, 790];
    rear_ax  = (preset == "aero_beam") ? [-505, 345] : [-620, 330];
    eff_hw   = (preset == "aero_beam") ? 25 :
               (preset == "velomobile") ? 245 : half_width;
    fn_m     = eb_fn("med");
    c        = cavity_clear;

    translate([-80, 0, 580])
    scale([shrink_scale, shrink_scale, shrink_scale])
    translate([80, 0, -580])
    eb_color("cfrp")
    difference() {
        union() {
            eb_drafted_extrude_y(half_y = eff_hw + c, draft_deg = draft_deg, steps = 2)
                offset(delta = c)
                _eb_frame_2d_silhouette(
                    head_top = head_top,
                    head_bot = head_bot,
                    bb_pos   = bb_pos,
                    seat_top = seat_top,
                    rear_ax  = rear_ax,
                    preset   = preset
                );

            // Integrated steering headtube barrel (omitted on enclosed velomobile)
            if (preset != "velomobile") {
                hv   = [head_top[0] - head_bot[0], 0, head_top[1] - head_bot[1]];
                hlen = eb_vlen(hv);
                hmid = [(head_top[0] + head_bot[0]) / 2, 0, (head_top[1] + head_bot[1]) / 2];
                hang = atan2(head_top[0] - head_bot[0], head_top[1] - head_bot[1]);
                ht_d1 = (preset == "aero_beam") ? 54 : 62;
                ht_d2 = (preset == "aero_beam") ? 46 : 54;
                translate(hmid)
                rotate([0, hang, 0])
                    cylinder(d1 = ht_d1 + 2 * c, d2 = ht_d2 + 2 * c, h = hlen + 18 + 2 * c, center = true, $fn = fn_m);
            }

            // Optional pedal bottom-bracket shell boss
            if (with_bb || preset == "aero_beam" || preset == "tandem" || preset == "long_john") {
                translate([bb_pos[0], 0, bb_pos[1]])
                rotate([90, 0, 0])
                    cylinder(d = 52 + 2 * c, h = max(68, (eff_hw + c) * 2 + 6), center = true, $fn = fn_m);
            }
        }

        // Preset-specific internal windows & wheel hugger cutouts
        if (preset == "aero_beam") {
            // Exact R = 363 mm rear 700c disc wheel hugger arc (18 mm tire clearance!)
            translate([-505, 0, 345])
            rotate([90, 0, 0])
                cylinder(r = 363 - c, h = eff_hw * 2 + 24, center = true, $fn = eb_fn("fine"));
        } else if (preset == "velomobile") {
            // Open cockpit entry hatch & front wheel-well arch recesses
            translate([40, 0, 740])
                cube([760 - 2 * c, 320 - 2 * c, 320], center = true);
            for (sy = [-1, 1]) {
                translate([660, sy * 210, 260])
                rotate([90, 0, 0])
                    cylinder(r = 285 - c, h = 110, center = true, $fn = fn_m);
            }
        } else if (preset == "default") {
            // Open inner frame triangle window (shrinks by -c on mold cutter so mold island clears part!)
            eb_drafted_extrude_y(half_y = eff_hw + c + 8, draft_deg = draft_deg, steps = 1)
                offset(delta = -c)
                offset(r = 16)
                offset(delta = -16)
                polygon([
                    [295, 765],
                    [150, 520],
                    [-145, 440],
                    [-195, 725]
                ]);
            // Open rear wheel triangle window ahead of rear axle
            eb_drafted_extrude_y(half_y = eff_hw + c + 8, draft_deg = draft_deg, steps = 1)
                offset(delta = -c)
                offset(r = 14)
                offset(delta = -14)
                polygon([
                    [-255, 690],
                    [-210, 395],
                    [-525, 390]
                ]);
        }
    }
}

// @module eb_frame_mold_mandrels
// @summary Removable CNC steel/aluminum core mandrels, silicone bladder inflation stems & lost-foam washout ports.
// @param half_width Main monocoque half-width (mm).
// @param with_bb Include removable BSA 68 mm BB shell core mandrel.
// @param clearance Radial clearance added when used as a mold cavity cutter (0 for physical mandrel export).
// @param preset Vehicle preset name.
module eb_frame_mold_mandrels(
    half_width = 44,
    with_bb    = false,
    clearance  = 0.0,
    preset     = "default"
) {
    head_top = (preset == "aero_beam") ? [315, 798] : [380, 920];
    head_bot = (preset == "aero_beam") ? [344, 706] : [445, 730];
    bb_pos   = (preset == "aero_beam") ? [-95, 275] : [-20, 310];
    seat_top = (preset == "aero_beam") ? [-215, 838] : [-280, 790];
    rear_ax  = (preset == "aero_beam") ? [-505, 345] : [-620, 330];
    eff_hw   = (preset == "aero_beam") ? 25 : half_width;
    fn_m     = eb_fn("med");
    fn_l     = eb_fn("low");
    c        = clearance;

    // 1. Tapered IS42/IS52 Headtube Bearing-Seat & Bladder-Port Mandrel
    hv   = [head_top[0] - head_bot[0], 0, head_top[1] - head_bot[1]];
    hlen = eb_vlen(hv);
    hmid = [(head_top[0] + head_bot[0]) / 2, 0, (head_top[1] + head_bot[1]) / 2];
    hang = atan2(head_top[0] - head_bot[0], head_top[1] - head_bot[1]);
    eb_color("brass")
    translate(hmid)
    rotate([0, hang, 0]) {
        cylinder(d = 38 + 2 * c, h = hlen + 96, center = true, $fn = fn_m);
        translate([0, 0, hlen / 2 + 12])
            cylinder(d = 46 + 2 * c, h = 14, center = true, $fn = fn_m);
        translate([0, 0, -hlen / 2 - 12])
            cylinder(d = 56 + 2 * c, h = 14, center = true, $fn = fn_m);
    }

    // 2. Seatpost Mast Bladder Inflation Port Mandrel (AN-4 stem + 31.6 mm sleeve)
    eb_mold_bladder_port(
        pos       = [seat_top[0] - 12, 0, seat_top[1] + 24],
        axis_rot  = [0, -16, 0],
        stem_d    = (preset == "aero_beam") ? 24.0 : 31.6,
        collar_d  = 40.0,
        length    = 110.0,
        clearance = c
    );

    // 3. Rear Dropout Axle & Caliper Locator Mandrel
    eb_color("billet")
    translate([rear_ax[0], 0, rear_ax[1]]) {
        rotate([90, 0, 0])
            cylinder(d = 18 + 2 * c, h = eff_hw * 2 + 64, center = true, $fn = fn_m);
        if (preset != "aero_beam") {
            // Left-side (+Y) brake caliper Post-Mount boss locator pins (74.2 mm spacing)
            for (dp = [[48, 72], [116, 42]]) {
                translate([dp[0], eff_hw + 6, dp[1]])
                rotate([90, 0, 0])
                    cylinder(d = 10 + 2 * c, h = 34, center = true, $fn = fn_l);
            }
        }
    }

    // 4. Bottom Bracket / Washout Extraction Mandrel OR Direct-Drive ESC Chill-Plate
    if (with_bb || preset == "aero_beam" || preset == "tandem" || preset == "long_john") {
        eb_mold_washout_port(
            pos       = [bb_pos[0], 0, bb_pos[1]],
            axis_rot  = [90, 0, 0],
            port_d    = 38.0,
            flange_d  = 50.0,
            length    = eff_hw * 2 + 64,
            clearance = c
        );
        // Tandem front eccentric timing BB mandrel (54 mm ID)
        if (preset == "tandem") {
            eb_mold_washout_port(
                pos       = [265, 0, 290],
                axis_rot  = [90, 0, 0],
                port_d    = 54.0,
                flange_d  = 64.0,
                length    = eff_hw * 2 + 64,
                clearance = c
            );
        }
    } else {
        // Minimalist Direct-Drive: bonded 6061-T6 controller thermal chill-plate pocket at belly keel
        eb_color("billet")
        translate([bb_pos[0] + 55, 0, bb_pos[1] - 32])
            eb_chamfered_box([140 + 2 * c, 64 + 2 * c, 18 + 2 * c], bevel = 2, r = 6, segs = 2);
    }
}

// @module eb_frame_clamshell_mold
// @summary Complete parametric Left (+Y) & Right (-Y) stepped composite frame clamshell mold with 58 mm 5-zone flange (catch moat, inboard O-ring seal groove, outboard M8 clamp bolts & asymmetric dowels, vacuum-bag skirt), bladder/washout ports & dovetail 220 mm tiles.
// @param side "both" | "left" | "right" | "mandrels_only" | "part_only".
// @param explode_mm Lateral demold separation along +/-Y for inspection (mm).
// @param process "direct_3dp_mold" | "master_plug" | "cnc_billet_mold".
// @param draft_deg Mold draft angle away from Y = 0 parting plane (deg, >= 3.0).
// @param with_bb Include pedal bottom-bracket boss/mandrel (false = minimalist direct-drive).
// @param with_mandrels Show removable alloy/steel core mandrels alongside mold halves.
// @param tile_220 Optional [x0, x1, z0, z1] window to export a single <= 210x210 mm FDM-printable dovetail tile laid flat on Z = 0.
// @param preset Sparky v3 vehicle preset ("default" | "aero_beam" | "model_h" | "model_o" | "model_t" | "utility_cargo" | "hubless_moto" | "velomobile" | "long_john" | "tandem" | "trail_trike").
// @param material_tier Tooling material tier ("petg_t1" | "pa12cf_t2" | "cfrp_splash_t3" | "billet_7075_t4").
// @param model_t_trim Swappable Model T cavity insert mode ("standard" | "mx_trail" | "cafe_cargo").
// @param tandem_lug_mode If true on preset="tandem", isolate modular 3-lug cluster cavities (6 tiles vs 16).
module eb_frame_clamshell_mold(
    side            = "both",
    explode_mm      = 0,
    process         = "direct_3dp_mold",
    draft_deg       = 3.5,
    with_bb         = false,
    with_mandrels   = true,
    tile_220        = undef,
    preset          = "default",
    material_tier   = "pa12cf_t2",
    model_t_trim    = "standard",
    tandem_lug_mode = true
) {
    mat_spec    = eb_mold_material_spec(material_tier);
    eff_draft   = max(draft_deg, (preset == "default") ? 3.5 : mat_spec[1]);
    half_w      = (preset == "aero_beam") ? 25 :
                  (preset == "velomobile") ? 245 : 44;
    // Full 58 mm 5-zone flange: 0-6 flash land | 6-14 resin moat (inset 45) | 14-22 O-ring (inset 36) | 22-44 M8 bolts & dowels | 44-58 bag skirt
    flange_w    = eb_mold_flange_w();
    block_depth = half_w + 18;
    shrink_s    = eb_mold_shrink_factor(process);

    head_top = (preset == "aero_beam") ? [315, 798] : [380, 920];
    head_bot = (preset == "aero_beam") ? [344, 706] : [445, 730];
    bb_pos   = (preset == "aero_beam") ? [-95, 275] : [-20, 310];
    seat_top = (preset == "aero_beam") ? [-215, 838] : [-280, 790];
    rear_ax  = (preset == "aero_beam") ? [-505, 345] : [-620, 330];

    // Perimeter M8 clamp bolts placed STRICTLY OUTBOARD of the vac_inset=36 O-ring groove (inside outer 24 mm ring!)
    bolt_pts = (preset == "aero_beam") ? [
        [360, 845], [140, 815], [-160, 875], [-345, 795],
        [-555, 385], [-550, 295], [-95, 215], [390, 665]
    ] : [
        [445, 985], [180, 910], [-80, 890], [-345, 870],
        [-530, 635], [-695, 375], [-685, 260], [-360, 240],
        [-20, 225], [260, 395], [515, 695], [495, 845]
    ];
    // Asymmetric self-centering tapered alignment cones (strictly outboard of O-ring)
    pin_pts = (preset == "aero_beam") ? [
        [275, 855], [-265, 865], [-565, 345], [20, 225], [400, 745]
    ] : [
        [345, 995], [-260, 878], [-700, 320], [130, 335], [510, 765]
    ];
    pry_pts = (preset == "aero_beam") ? [
        [380, 855], [-570, 345], [-95, 205]
    ] : [
        [465, 995], [-710, 320], [-20, 215]
    ];
    // Stepped parting-plane registration ledges on chainstay / headtube flanks
    step_pts = (preset == "aero_beam") ? [
        [-310, 240, 10.0, 90, 26]
    ] : [];

    module _flange_2d() {
        offset(r = flange_w)
            _eb_frame_2d_silhouette(
                head_top = head_top,
                head_bot = head_bot,
                bb_pos   = bb_pos,
                seat_top = seat_top,
                rear_ax  = rear_ax,
                preset   = preset
            );
    }

    module _cavity_cutter() {
        eb_monocoque_frame_positive(
            half_width   = half_w,
            draft_deg    = eff_draft,
            with_bb      = with_bb,
            shrink_scale = shrink_s,
            cavity_clear = eb_mold_pin_slip(),
            preset       = preset
        );
        eb_frame_mold_mandrels(
            half_width = half_w,
            with_bb    = with_bb,
            clearance  = eb_mold_pin_slip(),
            preset     = preset
        );
        // Optional Model T swappable trim cavity recess (cafe_cargo top-tube phone pod / mx_trail side vent)
        if (preset == "model_t" && model_t_trim == "cafe_cargo") {
            translate([115, 0, 865])
                eb_chamfered_box([230, 110, 56], bevel = 4, r = 8, segs = 2);
        }
    }

    module _one_half(s_name) {
        eb_color(s_name == "left" ? "billet" : "gunmetal")
        eb_mold_clamshell_half(
            side             = s_name,
            block_depth      = block_depth,
            bolt_pts         = bolt_pts,
            pin_pts          = pin_pts,
            bolt_d           = 8.6,
            pin_d            = 8.0,
            vacuum_groove    = (process != "master_plug"),
            vac_inset        = 36.0,
            moat_inset       = 45.0,
            pry_pts          = pry_pts,
            parting_step_pts = step_pts
        ) {
            _flange_2d();
            _cavity_cutter();
        }
    }

    module _tandem_lug_zones() {
        translate([640, 0, 740]) cube([260, block_depth * 3, 280], center = true);
        translate([160, 0, 560]) cube([300, block_depth * 3, 660], center = true);
        translate([-560, 0, 540]) cube([340, block_depth * 3, 680], center = true);
    }

    if (process == "master_plug" || side == "part_only") {
        eb_monocoque_frame_positive(
            half_width   = half_w,
            draft_deg    = eff_draft,
            with_bb      = with_bb,
            shrink_scale = shrink_s,
            cavity_clear = 0.0,
            preset       = preset
        );
    } else if (side == "mandrels_only") {
        eb_frame_mold_mandrels(half_width = half_w, with_bb = with_bb, clearance = 0.0, preset = preset);
    } else if (!is_undef(tile_220)) {
        t_side = (side == "right") ? "right" : "left";
        eb_mold_tile_220(
            x0           = tile_220[0],
            x1           = tile_220[1],
            z0           = tile_220[2],
            z1           = tile_220[3],
            side         = t_side,
            block_depth  = block_depth,
            orient_print = true,
            rod_d        = 8.6,
            dovetails    = true
        ) {
            _one_half(t_side);
        }
    } else if (preset == "tandem" && tandem_lug_mode) {
        // Modular 3-lug cluster mold mask (Captain HT/BB + Stoker Bridge + Rear Dropouts -> 6 tiles/half!)
        if (side == "both" || side == "left") {
            translate([0, explode_mm, 0]) intersection() { _one_half("left"); _tandem_lug_zones(); }
        }
        if (side == "both" || side == "right") {
            translate([0, -explode_mm, 0]) intersection() { _one_half("right"); _tandem_lug_zones(); }
        }
        if (with_mandrels && side == "both") {
            eb_frame_mold_mandrels(half_width = half_w, with_bb = true, clearance = 0.0, preset = preset);
        }
    } else {
        if (side == "both" || side == "left") {
            translate([0, explode_mm, 0])
                _one_half("left");
        }
        if (side == "both" || side == "right") {
            translate([0, -explode_mm, 0])
                _one_half("right");
        }
        if (with_mandrels && side == "both") {
            eb_frame_mold_mandrels(half_width = half_w, with_bb = with_bb, clearance = 0.0, preset = preset);
        }
    }
}
