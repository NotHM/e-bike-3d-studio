// =============================================================================
// ebike_scad/molds/fork_mold.scad — Parametric Composite Aero Fork, Forged-Carbon
//                                   Triple-Clamp & Trike A-Arm Compression Molds
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Canonical frame: mm, +X forward, +Y left (brake side), +Z up.
//   - Fork Clamshell splits along X-chord plane (Front = +X / Rear = -X) across
//     5 styles: aero_default, bayonet_aero (road_aero_13), raked_cruiser (Model H),
//     usd_armor (Model T / Hubless Moto), utility_20 (Cargo / Long-John), tandem_700c.
//   - Forged-Carbon Triple-Clamp Matched Die splits vertically along Z = 0,
//     supporting both 220mm single-bed mode & full-span 160-208mm CNC billet dies.
//   - Trike Dual-A-Arm Matched Compression Die splits along Z = 0 with parallel
//     X heim-joint pivot pin mandrels & kingpin ball-joint boss.
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <mold_core.scad>

// Return [half_chord, steerer_h, blade_len, half_span, has_disc_boss] per fork style
function _eb_fork_style_dims(style = "aero_default") =
    (style == "bayonet_aero")  ? [34, 185, 378, 54, 0] :  // road_aero_13: 68mm deep blades, 100mm OLD, hidden crown brake
    (style == "raked_cruiser") ? [30, 220, 485, 96, 1] :  // Model H: long-rake dual-crown fat-tire blades
    (style == "usd_armor")     ? [36, 215, 455, 98, 1] :  // Model T / Hubless Moto: heavy USD armor shroud
    (style == "utility_20")    ? [30, 195, 345, 92, 1] :  // Utility Cargo 16" & Long-John 20" heavy-duty blades
    (style == "tandem_700c")   ? [28, 225, 395, 58, 1] :  // Classic Tandem reinforced 700c aero fork
                                 [26, 210, 410, 66, 1];   // aero_default (QA-locked baseline)

// Internal 2D YZ front-elevation silhouette of the monocoque composite fork
module _eb_fork_2d_yz_silhouette(
    steerer_h  = 210,
    blade_len  = 410,
    half_span  = 66,
    crown_h    = 48
) {
    fn_l = eb_fn("low");
    // Tapered steerer tube (1-1/8" upper -> 1.5" lower)
    hull() {
        translate([0, steerer_h]) circle(r = 16, $fn = fn_l);
        translate([0, 14]) circle(r = 21, $fn = fn_l);
    }
    // Sculpted aero fork crown arch
    hull() {
        translate([0, 22]) circle(r = 24, $fn = fn_l);
        translate([-half_span * 0.92, -16]) circle(r = 22, $fn = fn_l);
        translate([ half_span * 0.92, -16]) circle(r = 22, $fn = fn_l);
    }
    // Swept tapered left (+Y) & right (-Y) aero fork blades down to axle dropouts
    for (s = [-1, 1]) {
        hull() {
            translate([s * half_span * 0.92, -16]) circle(r = 21, $fn = fn_l);
            translate([s * half_span, -blade_len * 0.55]) circle(r = 18, $fn = fn_l);
            translate([s * half_span, -blade_len]) circle(r = 16, $fn = fn_l);
        }
    }
}

// @module eb_aero_fork_positive
// @summary Draft-verified (>= 3.0 deg) monocoque composite aero fork positive solid.
module eb_aero_fork_positive(
    half_chord   = 26,
    steerer_h    = 210,
    blade_len    = 410,
    half_span    = 66,
    draft_deg    = 3.5,
    shrink_scale = 1.0,
    cavity_clear = 0.0
) {
    c = cavity_clear;
    translate([0, 0, -100])
    scale([shrink_scale, shrink_scale, shrink_scale])
    translate([0, 0, 100])
    eb_color("cfrp")
    // Rotate standard Y-drafted extruder by 90 deg around Z so parting plane sits at X = 0 (Front/Rear clamshell!)
    rotate([0, 0, 90])
    difference() {
        eb_drafted_extrude_y(half_y = half_chord + c, draft_deg = draft_deg, steps = 2)
            offset(delta = c)
            _eb_fork_2d_yz_silhouette(
                steerer_h = steerer_h,
                blade_len = blade_len,
                half_span = half_span
            );
        // Tire clearance arch cutout between left & right fork blades (shrinks by -c on mold cutter)
        eb_drafted_extrude_y(half_y = half_chord + c + 8, draft_deg = draft_deg, steps = 1)
            offset(delta = -c)
            translate([0, -blade_len * 0.54])
            offset(r = 18)
            offset(delta = -18)
                square([max(36, half_span * 2 - 44), blade_len * 0.88], center = true);
    }
}

// @module eb_fork_mold_mandrels
// @summary Removable CNC steel/aluminum mandrels for the composite fork mold (steerer bladder stem, axle bar, brake bosses).
module eb_fork_mold_mandrels(
    steerer_h     = 210,
    blade_len     = 410,
    half_span     = 66,
    clearance     = 0.0,
    has_disc_boss = true
) {
    fn_m = eb_fn("med");
    fn_l = eb_fn("low");
    c    = clearance;

    // 1. Steerer Bladder Entry & Crown-Race Mandrel (1-1/8" -> 1.5" bore)
    eb_mold_bladder_port(
        pos       = [0, 0, steerer_h * 0.5 + 10],
        axis_rot  = [0, 0, 0],
        stem_d    = 23.0,
        collar_d  = 34.0,
        length    = steerer_h + 70,
        clearance = c
    );

    // 2. Thru-Axle / Dropout Alignment Bar (locates co-bonded alloy dropouts accurately)
    eb_color("steel")
    translate([0, 0, -blade_len])
    rotate([90, 0, 0])
        cylinder(d = 15.2 + 2 * c, h = half_span * 2 + 76, center = true, $fn = fn_m);

    // 3. Left-blade (+Y) 180 mm Hydraulic Caliper Post-Mount Boss Locator Pins (74.2 mm spacing)
    //    OR behind-crown direct-mount aero brake stud pins (road_aero_13 bayonet_aero)
    eb_color("billet")
    if (has_disc_boss) {
        for (dz = [62, 136.2]) {
            translate([-24, half_span, -blade_len + dz])
            rotate([0, 90, 0])
                cylinder(d = 8.0 + 2 * c, h = 42, center = true, $fn = fn_l);
        }
    } else {
        // Hidden behind-crown dual direct-mount aero brake stud pins (49 mm spacing)
        for (sy = [-24.5, 24.5]) {
            translate([-28, sy, -18])
            rotate([0, 90, 0])
                cylinder(d = 8.0 + 2 * c, h = 38, center = true, $fn = fn_l);
        }
    }
}

// @module eb_fork_clamshell_mold
// @summary Complete Front (+X) & Rear (-X) split clamshell composite mold for monocoque forks with 5-zone flange (moat, inboard O-ring seal, outboard M8 bolts & asymmetric dowels), steerer bladder port & dovetail 220 mm tiles.
// @param side "both" | "front" | "rear" | "mandrels_only" | "part_only".
// @param explode_mm Separation distance along +/-X for inspection (mm).
// @param process "direct_3dp_mold" | "master_plug" | "cnc_billet_mold".
// @param draft_deg Outward demold draft angle (deg, >= 3.0).
// @param with_mandrels Show removable steerer/axle/caliper mandrels.
// @param tile_220 Optional [y0, y1, z0, z1] window for a <= 210x210 mm FDM dovetail tile laid flat on Z = 0.
// @param style "aero_default" | "bayonet_aero" | "raked_cruiser" | "usd_armor" | "utility_20" | "tandem_700c".
module eb_fork_clamshell_mold(
    side          = "both",
    explode_mm    = 0,
    process       = "direct_3dp_mold",
    draft_deg     = 3.5,
    with_mandrels = true,
    tile_220      = undef,
    style         = "aero_default"
) {
    dims          = _eb_fork_style_dims(style);
    half_chord    = dims[0];
    steerer_h     = dims[1];
    blade_len     = dims[2];
    half_span     = dims[3];
    has_disc_boss = (dims[4] > 0);
    flange_w      = 44; // 5-zone compact fork flange (inboard moat@35, O-ring@27, bolts@12-16, 10mm bag skirt)
    block_depth   = half_chord + 16;
    shrink_s      = eb_mold_shrink_factor(process);

    bx_top  = 42;
    bx_side = half_span + 44;
    // Bolts strictly outboard of vac_inset = 26 mm O-ring loop
    bolt_pts = [
        [ bx_top,  steerer_h + 14], [-bx_top,  steerer_h + 14],
        [ bx_side,  18],            [-bx_side,  18],
        [ bx_side, -blade_len * 0.35], [-bx_side, -blade_len * 0.35],
        [ bx_side, -blade_len * 0.70], [-bx_side, -blade_len * 0.70],
        [ bx_side, -blade_len - 16],   [-bx_side, -blade_len - 16]
    ];
    pin_pts = [
        [ bx_top + 4, steerer_h * 0.65], [-bx_top - 4, steerer_h * 0.55],
        [ bx_side, -blade_len * 0.52],   [-bx_side, -blade_len * 0.85]
    ];
    pry_pts = [
        [0, steerer_h + 46], [bx_side + 8, -blade_len - 34], [-(bx_side + 8), -blade_len - 34]
    ];

    module _flange_2d() {
        offset(r = flange_w)
            _eb_fork_2d_yz_silhouette(
                steerer_h = steerer_h,
                blade_len = blade_len,
                half_span = half_span
            );
    }

    module _cavity_cutter_local() {
        rotate([0, 0, -90]) {
            eb_aero_fork_positive(
                half_chord   = half_chord,
                steerer_h    = steerer_h,
                blade_len    = blade_len,
                half_span    = half_span,
                draft_deg    = draft_deg,
                shrink_scale = shrink_s,
                cavity_clear = eb_mold_pin_slip()
            );
            eb_fork_mold_mandrels(
                steerer_h     = steerer_h,
                blade_len     = blade_len,
                half_span     = half_span,
                clearance     = eb_mold_pin_slip(),
                has_disc_boss = has_disc_boss
            );
        }
    }

    module _one_half_local(s_name) {
        eb_color(s_name == "left" ? "billet" : "gunmetal")
        eb_mold_clamshell_half(
            side          = s_name,
            block_depth   = block_depth,
            bolt_pts      = bolt_pts,
            pin_pts       = pin_pts,
            bolt_d        = 8.6,
            pin_d         = 8.0,
            vacuum_groove = (process != "master_plug"),
            vac_inset     = 26.0,
            moat_inset    = 34.0,
            pry_pts       = pry_pts
        ) {
            _flange_2d();
            _cavity_cutter_local();
        }
    }

    if (process == "master_plug" || side == "part_only") {
        eb_aero_fork_positive(
            half_chord   = half_chord,
            steerer_h    = steerer_h,
            blade_len    = blade_len,
            half_span    = half_span,
            draft_deg    = draft_deg,
            shrink_scale = shrink_s,
            cavity_clear = 0.0
        );
    } else if (side == "mandrels_only") {
        eb_fork_mold_mandrels(
            steerer_h     = steerer_h,
            blade_len     = blade_len,
            half_span     = half_span,
            clearance     = 0.0,
            has_disc_boss = has_disc_boss
        );
    } else if (!is_undef(tile_220)) {
        t_side = (side == "rear") ? "right" : "left";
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
            _one_half_local(t_side);
        }
    } else {
        if (side == "both" || side == "front") {
            translate([explode_mm, 0, 0])
            rotate([0, 0, 90])
                _one_half_local("right");
        }
        if (side == "both" || side == "rear") {
            translate([-explode_mm, 0, 0])
            rotate([0, 0, 90])
                _one_half_local("left");
        }
        if (with_mandrels && side == "both") {
            eb_fork_mold_mandrels(
                steerer_h     = steerer_h,
                blade_len     = blade_len,
                half_span     = half_span,
                clearance     = 0.0,
                has_disc_boss = has_disc_boss
            );
        }
    }
}

// @module eb_triple_clamp_mold
// @summary Matched-die vertical compression mold (bottom cavity + top punch + precision bore pins) for forged-carbon dual-crown/USD fork triple clamps. Supports both 220 mm single-bed mode (fit_220_bed=true) and full-span 160-208 mm CNC billet moto dies (fit_220_bed=false).
// @param part "both" | "bottom_die" | "top_punch" | "pins" | "clamp_part".
// @param explode_mm Vertical separation between bottom die and top punch along +Z (mm).
// @param stanchion_d Fork upper tube diameter (mm, typically 38 - 46).
// @param span_mm Center-to-center distance between left & right fork stanchions (mm, 134 - 208).
// @param clamp_h Finished forged-carbon triple clamp thickness (mm).
// @param orient_print If true and exporting a single die half, sit strictly flat on Z = 0.
// @param fit_220_bed If true, cap effective span to 134 mm so single-piece die fits a 220x220 mm FDM bed; set false for full 160-208 mm CNC billet moto dies.
module eb_triple_clamp_mold(
    part         = "both",
    explode_mm   = 0,
    stanchion_d  = 40,
    span_mm      = 160,
    clamp_h      = 24,
    orient_print = false,
    fit_220_bed  = true
) {
    fn_m     = eb_fn("med");
    fn_l     = eb_fn("low");
    eff_span = fit_220_bed ? min(span_mm, 134) : min(max(span_mm, 134), 208);
    outer_y  = eff_span + stanchion_d + 42;
    outer_x  = stanchion_d + 72;
    base_h   = 14;
    wall_h   = clamp_h + 18;
    slip     = eb_mold_pin_slip();

    module _clamp_2d(grow = 0) {
        offset(delta = grow)
        hull() {
            for (sy = [-1, 1])
                translate([0, sy * eff_span / 2])
                    circle(d = stanchion_d + 16, $fn = fn_m);
            translate([-22, 0])
                circle(d = 46, $fn = fn_m);
        }
    }

    module _clamp_positive() {
        eb_color("cfrp")
        translate([0, 0, base_h])
        difference() {
            linear_extrude(height = clamp_h)
                _clamp_2d(0);
            for (sy = [-1, 1]) {
                translate([0, sy * eff_span / 2, -1])
                    cylinder(d = stanchion_d + 0.4, h = clamp_h + 2, $fn = fn_m);
                translate([14, sy * (eff_span / 2 + stanchion_d * 0.4), -1])
                    cube([30, 3.0, clamp_h + 2]);
            }
            translate([-22, 0, -1])
                cylinder(d = 28.8, h = clamp_h + 2, $fn = fn_m);
        }
    }

    module _bottom_die() {
        eb_color("gunmetal")
        difference() {
            translate([0, 0, (base_h + wall_h) / 2])
                eb_chamfered_box([outer_x, outer_y, base_h + wall_h], bevel = 2.5, r = 8, segs = 2);

            translate([0, 0, base_h])
            linear_extrude(height = wall_h + 2)
                _clamp_2d(slip);

            translate([-22, 0, 3])
                cylinder(d = 28.6 + slip * 2, h = base_h + 2, $fn = fn_m);
            for (sy = [-1, 1]) {
                translate([0, sy * eff_span / 2, 3])
                    cylinder(d = stanchion_d + slip * 2, h = base_h + 2, $fn = fn_m);
            }

            for (sx = [-1, 1], sy = [-1, 1]) {
                translate([sx * (outer_x / 2 - 12), sy * (outer_y / 2 - 12), -1])
                    cylinder(d = 8.6, h = base_h + wall_h + 4, $fn = fn_l);
            }
        }
    }

    module _top_punch() {
        punch_h = wall_h - clamp_h + 10;
        cap_h   = 12;
        z_bot   = base_h + clamp_h + slip;
        eb_color("billet")
        difference() {
            union() {
                translate([0, 0, z_bot])
                linear_extrude(height = punch_h)
                    _clamp_2d(-slip * 0.5);
                translate([0, 0, z_bot + punch_h + cap_h / 2])
                    eb_chamfered_box([outer_x, outer_y, cap_h], bevel = 2.0, r = 8, segs = 2);
            }
            translate([-22, 0, z_bot - 1])
                cylinder(d = 28.6 + slip * 2, h = punch_h + cap_h + 4, $fn = fn_m);
            for (sy = [-1, 1]) {
                translate([0, sy * eff_span / 2, z_bot - 1])
                    cylinder(d = stanchion_d + slip * 2, h = punch_h + cap_h + 4, $fn = fn_m);
            }
            for (sx = [-1, 1], sy = [-1, 1]) {
                translate([sx * (outer_x / 2 - 12), sy * (outer_y / 2 - 12), z_bot + punch_h - 1])
                    cylinder(d = 8.6, h = cap_h + 4, $fn = fn_l);
            }
        }
    }

    module _mandrel_pins() {
        pin_h = base_h + wall_h + 18;
        eb_color("steel") {
            translate([-22, 0, 4])
                cylinder(d = 28.6, h = pin_h, $fn = fn_m);
            for (sy = [-1, 1]) {
                translate([0, sy * eff_span / 2, 4])
                    cylinder(d = stanchion_d, h = pin_h, $fn = fn_m);
            }
        }
    }

    if (part == "clamp_part") {
        if (orient_print) translate([0, 0, -base_h]) _clamp_positive();
        else _clamp_positive();
    } else if (part == "bottom_die") {
        _bottom_die();
    } else if (part == "top_punch") {
        if (orient_print) {
            z_top = base_h + clamp_h + slip + (wall_h - clamp_h + 10) + 12;
            translate([0, 0, z_top])
            rotate([180, 0, 0])
                _top_punch();
        } else {
            _top_punch();
        }
    } else if (part == "pins") {
        _mandrel_pins();
    } else {
        _bottom_die();
        translate([0, 0, explode_mm])
            _top_punch();
        translate([0, 0, explode_mm * 0.45])
            _mandrel_pins();
        if (explode_mm > 5) {
            translate([0, 0, explode_mm * 0.25])
                _clamp_positive();
        }
    }
}

// @module eb_trike_aarm_mold
// @summary Matched-die vertical compression mold (Z = 0 split, 3.5 deg draft) for forged-carbon reverse-trike A-arm wishbones (Model O, Trail Trike, Velomobile) with parallel X heim-joint pivot pin mandrels & kingpin ball-joint boss.
// @param part "both" | "bottom_die" | "top_punch" | "pins" | "arm_part".
// @param explode_mm Vertical separation along +Z (mm).
// @param arm_span_y Lateral reach from inboard pivot axis to outboard kingpin ball joint (mm, default 165 fits 220mm bed; use 290 for billet CNC).
// @param pivot_spread_x Fore-aft distance between inboard A-arm heim pivots (mm).
// @param arm_thick_z Finished A-arm vertical section height (mm).
// @param orient_print If true, ground single die half flat on Z = 0.
module eb_trike_aarm_mold(
    part           = "both",
    explode_mm     = 0,
    arm_span_y     = 165,
    pivot_spread_x = 136,
    arm_thick_z    = 20,
    orient_print   = false
) {
    fn_m    = eb_fn("med");
    fn_l    = eb_fn("low");
    slip    = eb_mold_pin_slip();
    base_h  = 12;
    wall_h  = arm_thick_z + 14;
    outer_x = pivot_spread_x + 76;
    outer_y = arm_span_y + 54;

    module _wishbone_2d(grow = 0) {
        offset(delta = grow)
        difference() {
            // Single clean outer A-arm envelope (zero overlapping twin-hull circle seams!)
            hull() {
                translate([-pivot_spread_x / 2, -arm_span_y * 0.42]) circle(d = 26, $fn = fn_m);
                translate([ pivot_spread_x / 2, -arm_span_y * 0.42]) circle(d = 26, $fn = fn_m);
                translate([0, arm_span_y * 0.46])                    circle(d = 28, $fn = fn_m);
            }
            // Clean central triangular weight-relief pocket (strictly clear of pivot bosses & bores!)
            hull() {
                translate([-pivot_spread_x * 0.18, -arm_span_y * 0.16]) circle(r = 7, $fn = fn_l);
                translate([ pivot_spread_x * 0.18, -arm_span_y * 0.16]) circle(r = 7, $fn = fn_l);
                translate([0, arm_span_y * 0.20])                       circle(r = 7, $fn = fn_l);
            }
        }
    }

    module _arm_positive() {
        eb_color("cfrp")
        translate([0, 0, base_h])
        difference() {
            linear_extrude(height = arm_thick_z)
                _wishbone_2d(0);
            // Outboard kingpin ball-joint vertical bore (Ø12.2 mm)
            translate([0, arm_span_y * 0.46, -1])
                cylinder(d = 12.2, h = arm_thick_z + 2, $fn = fn_m);
            // Parallel X inboard heim-joint pivot bore (11-deg axial roll avoids tangent pinch on vertical boss edge)
            translate([0, -arm_span_y * 0.42, arm_thick_z / 2])
            rotate([11, 0, 0])
            rotate([0, 90, 0])
                cylinder(d = 10.2, h = pivot_spread_x + 40, center = true, $fn = 21);
        }
    }

    module _bottom_die() {
        eb_color("gunmetal")
        difference() {
            translate([0, 0, (base_h + wall_h) / 2])
                eb_chamfered_box([outer_x, outer_y, base_h + wall_h], bevel = 2.0, r = 8, segs = 2);
            translate([0, 0, base_h])
            linear_extrude(height = wall_h + 2)
                _wishbone_2d(slip);
            // Kingpin steel mandrel socket
            translate([0, arm_span_y * 0.46, 2])
                cylinder(d = 12.0 + slip * 2, h = base_h + 2, $fn = fn_m);
            // Parallel X inboard pivot rod cradle groove (11-deg axial roll avoids tangent pinch)
            translate([0, -arm_span_y * 0.42, base_h + arm_thick_z / 2])
            rotate([11, 0, 0])
            rotate([0, 90, 0])
                cylinder(d = 10.0 + slip * 2, h = outer_x + 4, center = true, $fn = 21);
            // 4 corner M8 clamping bolt bores
            for (sx = [-1, 1], sy = [-1, 1]) {
                translate([sx * (outer_x / 2 - 12), sy * (outer_y / 2 - 12), -1])
                    cylinder(d = 8.6, h = base_h + wall_h + 4, $fn = fn_l);
            }
        }
    }

    module _top_punch() {
        punch_h = wall_h - arm_thick_z + 8;
        cap_h   = 11;
        z_bot   = base_h + arm_thick_z + slip;
        eb_color("billet")
        difference() {
            union() {
                translate([0, 0, z_bot])
                linear_extrude(height = punch_h)
                    _wishbone_2d(-slip * 0.5);
                translate([0, 0, z_bot + punch_h + cap_h / 2])
                    eb_chamfered_box([outer_x, outer_y, cap_h], bevel = 2.0, r = 8, segs = 2);
            }
            translate([0, arm_span_y * 0.46, z_bot - 1])
                cylinder(d = 12.0 + slip * 2, h = punch_h + cap_h + 4, $fn = fn_m);
            for (sx = [-1, 1], sy = [-1, 1]) {
                translate([sx * (outer_x / 2 - 12), sy * (outer_y / 2 - 12), z_bot + punch_h - 1])
                    cylinder(d = 8.6, h = cap_h + 4, $fn = fn_l);
            }
        }
    }

    module _pins() {
        eb_color("steel") {
            translate([0, arm_span_y * 0.46, 3])
                cylinder(d = 12.0, h = base_h + wall_h + 18, $fn = fn_m);
            translate([0, -arm_span_y * 0.42, base_h + arm_thick_z / 2])
            rotate([11, 0, 0])
            rotate([0, 90, 0])
                cylinder(d = 10.0, h = outer_x + 24, center = true, $fn = 21);
        }
    }

    if (part == "arm_part") {
        if (orient_print) translate([0, 0, -base_h]) _arm_positive();
        else _arm_positive();
    } else if (part == "bottom_die") {
        _bottom_die();
    } else if (part == "top_punch") {
        if (orient_print) {
            z_top = base_h + arm_thick_z + slip + (wall_h - arm_thick_z + 8) + 11;
            translate([0, 0, z_top]) rotate([180, 0, 0]) _top_punch();
        } else {
            _top_punch();
        }
    } else if (part == "pins") {
        _pins();
    } else {
        _bottom_die();
        translate([0, 0, explode_mm]) _top_punch();
        translate([0, 0, explode_mm * 0.45]) _pins();
        if (explode_mm > 5) translate([0, 0, explode_mm * 0.25]) _arm_positive();
    }
}
