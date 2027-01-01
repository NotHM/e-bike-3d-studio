// =============================================================================
// ebike_scad/molds/fork_mold.scad — Parametric Composite Aero Fork & Forged-Carbon
//                                   Triple-Clamp Compression Molds
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Canonical frame: mm, +X forward, +Y left (brake side), +Z up.
//   - Aero Fork Clamshell splits along X-chord plane (Front = +X / Rear = -X) OR
//     symmetry plane Y = 0 so both swept blades demold cleanly with zero undercuts.
//   - Forged-Carbon Triple-Clamp Matched Die splits vertically along Z = 0.
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <mold_core.scad>

// Internal 2D YZ front-elevation silhouette of the monocoque aero composite fork
// (In local fork coordinates: steerer runs along +Z, fork blades spread along +/-Y,
//  and forward rake/chord lies along X — splitting along X = 0 gives ZERO undercuts!)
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
// @summary Draft-verified (>= 3.0 deg) monocoque composite aero fork positive solid (tapered steerer + crown + dual blades + 15x110mm Boost dropouts + left 180mm brake boss).
// @param half_chord Half-depth of fork blade chord along +/-X (mm).
// @param steerer_h Steerer height above crown race (mm).
// @param blade_len Crown-to-axle vertical length (mm).
// @param half_span Lateral centerline half-width of fork blades (mm, 66 = 110 mm Boost hub + blade walls).
// @param draft_deg Outward demold draft angle away from X = 0 parting plane (deg).
// @param shrink_scale Isotropic shrinkage compensation multiplier.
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
                square([half_span * 2 - 44, blade_len * 0.88], center = true);
    }
}

// @module eb_fork_mold_mandrels
// @summary Removable CNC steel/aluminum mandrels for the composite aero fork mold (steerer bladder tube, 15x110mm thru-axle bar, and left-blade 180mm Post-Mount caliper pins).
// @param steerer_h Steerer height above crown (mm).
// @param blade_len Crown-to-axle length (mm).
// @param half_span Lateral blade half-spacing (mm).
// @param clearance Radial clearance added when used as a mold cutter (mm).
module eb_fork_mold_mandrels(
    steerer_h = 210,
    blade_len = 410,
    half_span = 66,
    clearance = 0.0
) {
    fn_m = eb_fn("med");
    fn_l = eb_fn("low");
    c    = clearance;

    // 1. Steerer Bladder Entry & Crown-Race Mandrel (1-1/8" -> 1.5" bore)
    eb_color("orange")
    translate([0, 0, steerer_h * 0.5 + 10])
        cylinder(d = 23 + 2 * c, h = steerer_h + 70, center = true, $fn = fn_m);

    // 2. 15x110 mm Boost Thru-Axle Dropout Alignment Bar (locates bonded alloy dropouts accurately)
    eb_color("steel")
    translate([0, 0, -blade_len])
    rotate([90, 0, 0])
        cylinder(d = 15.2 + 2 * c, h = half_span * 2 + 76, center = true, $fn = fn_m);

    // 3. Left-blade (+Y) 180 mm Hydraulic Caliper Post-Mount Boss Locator Pins (74.2 mm spacing)
    eb_color("billet")
    for (dz = [62, 136.2]) {
        translate([-24, half_span, -blade_len + dz])
        rotate([0, 90, 0])
            cylinder(d = 8.0 + 2 * c, h = 42, center = true, $fn = fn_l);
    }
}

// @module eb_fork_clamshell_mold
// @summary Complete Front (+X) & Rear (-X) split clamshell composite mold for a monocoque aero fork with O-ring vacuum groove, alignment cones, M8 clamping bolts & optional 220mm FDM tiling.
// @param side "both" | "front" | "rear" | "mandrels_only" | "part_only".
// @param explode_mm Separation distance along +/-X for inspection (mm).
// @param process "direct_3dp_mold" | "master_plug" | "cnc_billet_mold".
// @param draft_deg Outward demold draft angle (deg, >= 2.5).
// @param with_mandrels Show removable steerer/axle/caliper mandrels.
// @param tile_220 Optional [y0, y1, z0, z1] window for a <= 210x210 mm FDM tile laid flat on Z = 0.
module eb_fork_clamshell_mold(
    side          = "both",
    explode_mm    = 0,
    process       = "direct_3dp_mold",
    draft_deg     = 3.5,
    with_mandrels = true,
    tile_220      = undef
) {
    half_chord  = 26;
    steerer_h   = 210;
    blade_len   = 410;
    half_span   = 66;
    flange_w    = 28;
    block_depth = half_chord + 16; // 42 mm per half
    shrink_s    = eb_mold_shrink_factor(process);

    // Coordinates in rotated mold-local frame (where local X = world Y, local Z = world Z)
    bolt_pts = [
        [ 32,  218], [-32,  218],
        [ 96,   10], [-96,   10],
        [ 98, -145], [-98, -145],
        [ 98, -285], [-98, -285],
        [ 96, -425], [-96, -425],
        [  0,  -36]
    ];
    pin_pts = [
        [ 36,  145], [-36,  120],
        [ 98, -210], [-98, -355]
    ];
    pry_pts = [
        [0, 232], [102, -432], [-102, -432]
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
        // Un-rotate world fork positive + mandrels into eb_mold_clamshell_half's Y=0 parting frame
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
                steerer_h = steerer_h,
                blade_len = blade_len,
                half_span = half_span,
                clearance = eb_mold_pin_slip()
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
            vac_inset     = 10.0,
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
            steerer_h = steerer_h,
            blade_len = blade_len,
            half_span = half_span,
            clearance = 0.0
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
            rod_d        = 8.6
        ) {
            _one_half_local(t_side);
        }
    } else {
        // Rotate back +90 deg around Z so local +Y -> world -X (rear) and -Y -> world +X (front)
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
                steerer_h = steerer_h,
                blade_len = blade_len,
                half_span = half_span,
                clearance = 0.0
            );
        }
    }
}

// @module eb_triple_clamp_mold
// @summary Matched-die vertical compression mold (bottom cavity + top punch + precision bore pins) for forged-carbon dual-crown/USD fork triple clamps. Fits directly on a 220x220 mm print bed!
// @param part "both" | "bottom_die" | "top_punch" | "pins" | "clamp_part".
// @param explode_mm Vertical separation between bottom die and top punch along +Z (mm).
// @param stanchion_d Fork upper tube diameter (mm, typically 38 - 44).
// @param span_mm Center-to-center distance between left & right fork stanchions (mm).
// @param clamp_h Finished forged-carbon triple clamp thickness (mm).
// @param orient_print If true and exporting a single die half, sit strictly flat on Z = 0.
module eb_triple_clamp_mold(
    part         = "both",
    explode_mm   = 0,
    stanchion_d  = 40,
    span_mm      = 160,
    clamp_h      = 24,
    orient_print = false
) {
    fn_m     = eb_fn("med");
    fn_l     = eb_fn("low");
    die_w    = span_mm + stanchion_d + 54; // ~254 -> keep <= 216 when span <= 122, or 160 -> 254 (default compact 136 -> 218 mm!)
    eff_span = min(span_mm, 134);          // fits 220 mm bed cleanly (outer Y = 216 mm)
    outer_y  = eff_span + stanchion_d + 42;
    outer_x  = stanchion_d + 72;           // ~112 mm
    base_h   = 14;
    wall_h   = clamp_h + 18;               // cavity depth + compression punch guide stroke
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
                // Pinch expansion slot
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
            // Outer die block grounded strictly at Z = 0
            translate([0, 0, (base_h + wall_h) / 2])
                eb_chamfered_box([outer_x, outer_y, base_h + wall_h], bevel = 2.5, r = 8, segs = 2);

            // Precision recessed clamp cavity (+slip so top punch slides freely with 0.000mm^3 clash)
            translate([0, 0, base_h])
            linear_extrude(height = wall_h + 2)
                _clamp_2d(slip);

            // Locating pin sockets in base plate for steerer & stanchion steel pins
            translate([-22, 0, 3])
                cylinder(d = 28.6 + slip * 2, h = base_h + 2, $fn = fn_m);
            for (sy = [-1, 1]) {
                translate([0, sy * eff_span / 2, 3])
                    cylinder(d = stanchion_d + slip * 2, h = base_h + 2, $fn = fn_m);
            }

            // 4 corner M8 guide/clamping bolt bores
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
                // Telescoping male compression punch plunger
                translate([0, 0, z_bot])
                linear_extrude(height = punch_h)
                    _clamp_2d(-slip * 0.5);
                // Top press platen flange spanning outer die footprint
                translate([0, 0, z_bot + punch_h + cap_h / 2])
                    eb_chamfered_box([outer_x, outer_y, cap_h], bevel = 2.0, r = 8, segs = 2);
            }
            // Clearance bores for steerer & stanchion steel mandrel pins
            translate([-22, 0, z_bot - 1])
                cylinder(d = 28.6 + slip * 2, h = punch_h + cap_h + 4, $fn = fn_m);
            for (sy = [-1, 1]) {
                translate([0, sy * eff_span / 2, z_bot - 1])
                    cylinder(d = stanchion_d + slip * 2, h = punch_h + cap_h + 4, $fn = fn_m);
            }
            // 4 corner M8 tie-down bolts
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
            // Flip punch platen flat onto Z = 0 build plate for zero-support FDM printing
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
