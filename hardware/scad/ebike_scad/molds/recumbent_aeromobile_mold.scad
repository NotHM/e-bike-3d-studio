// =============================================================================
// ebike_scad/molds/recumbent_aeromobile_mold.scad
// Parametric Composite Tooling for Shared 1P/2P Classic Recumbent (`rtrike_08`)
// and Model Y Electric Aeromobile (`model_y_14`) Platforms
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Safe to include standalone OR after `mold_core.scad` inside `std.scad` —
// all internal constants and helpers are strictly namespaced (`EB_RM_*` / `_eb_rm_*`)
// to avoid any symbol or signature collision with `mold_core.scad`.
//
// Canonical frame: mm, +X forward, +Y left (brake side), +Z up, Z = 0 ground.
//   - Three.js -> SCAD mapping: [x*1000, -z*1000, y*1000]
//
// Locked Shared Platform Datums:
//   - Front axle:       X = +360, Z = 260, track_half = 445, kingpin_half = 345
//   - Kingpin angles:   12 deg KPI (inward tilt at top), 8 deg caster (rear tilt)
//   - Mid coupler:      X = -220, Z = 285
//   - 1P Solo:          stretch = 0,   rear_axle = [-780,  0, 330] (1,140 mm WB)
//   - 2P Tandem:        stretch = 620, rear_axle = [-1400, 0, 330] (1,760 mm WB)
//                       620 mm extension insert spans X = -220 .. -840 mm
//   - 6 Bolt-On Hardpoints (synced verbatim with recumbentCoreModule.ts):
//       Forward crossbeam pylons: [308, +/-195, 245] (frame anchor [308, +/-175, 285])
//       Mid-coupler outriggers:   [-220, +/-245, 205] (frame anchor [-220, +/-32, 285])
//       Rear seatstay brackets:   [-460 - stretch, +/-175, 575] (anchor [-420 - stretch, +/-55, 560])
//   - Model Y Fairing Envelope:
//       Nose X = +860 -> Kammback tail X = -1080 - stretch, belly Z = 145,
//       waist half_Y = 295, 1P canopy crown Z = 1030, 2P rear crown Z = 1060.
//
// Shop-Floor Mold DFM Standard:
//   - Draft >= 3.5 deg (4.0 deg FDM default)
//   - 58 mm 5-zone flange stack outward from cavity edge:
//       Zone 1 ( 0.. 6 mm): Pinch-off flash land (0.15 mm relief step)
//       Zone 2 ( 6..14 mm): Continuous resin catch moat (3.0 x 2.5 mm)
//       Zone 3 (14..22 mm): Inboard silicone O-ring vacuum groove (3.6 x 2.4 mm)
//       Zone 4 (22..44 mm): M8 clamp bolt ring + asymmetric dowels + pry notches
//       Zone 5 (44..58 mm): R6 vacuum-bagging runout skirt
//   - 15 deg X/Z dovetail 220 mm FDM tiles + orthogonal M8 tie-rods
//   - AN-4 silicone bladder stems & 28..36 mm washout drain ports
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>

// -----------------------------------------------------------------------------
// Namespaced Engineering Constants (zero collision with mold_core.scad)
// -----------------------------------------------------------------------------
EB_RM_DRAFT_MIN_DEG  = 3.5;   // Minimum demold draft angle (CNC / splash)
EB_RM_DRAFT_FDM_DEG  = 4.0;   // Direct FDM tile draft angle
EB_RM_PIN_SLIP       = 0.20;  // Radial slip on alignment cones & cavity cuts (mm)
EB_RM_DOVETAIL_DEG   = 15.0;  // Interlocking FDM tile dovetail angle (deg)
EB_RM_DOVETAIL_SLIP  = 0.25;  // FDM dovetail print clearance (mm)

// 58 mm 5-Zone Flange Stack (distances measured outward from cavity edge, mm)
EB_RM_FLANGE_W       = 58.0;
EB_RM_Z1_PINCH_OUT   = 6.0;   // Zone 1: 0..6 mm pinch-off flash land
EB_RM_Z2_MOAT_MID    = 10.0;  // Zone 2: 6..14 mm resin moat centerline
EB_RM_Z2_MOAT_W      = 3.0;
EB_RM_Z2_MOAT_D      = 2.5;
EB_RM_Z3_ORING_MID   = 18.0;  // Zone 3: 14..22 mm O-ring groove centerline
EB_RM_Z3_ORING_W     = 3.6;
EB_RM_Z3_ORING_D     = 2.4;
EB_RM_Z4_BOLT_MID    = 33.0;  // Zone 4: 22..44 mm clamp bolts & dowels
EB_RM_Z5_SKIRT_OUT   = 58.0;  // Zone 5: 44..58 mm R6 vacuum-bag runout skirt

// Shared Platform Datums (mm)
EB_RM_FRONT_X        = 360.0;
EB_RM_FRONT_Z        = 260.0;
EB_RM_TRACK_HALF     = 445.0;
EB_RM_KINGPIN_HALF   = 345.0;
EB_RM_KPI_DEG        = 12.0;
EB_RM_CASTER_DEG     = 8.0;
EB_RM_COUPLER_X      = -220.0;
EB_RM_COUPLER_Z      = 285.0;
EB_RM_TANDEM_STRETCH = 620.0;
EB_RM_REAR_X_1P      = -780.0;
EB_RM_REAR_Z         = 330.0;
EB_RM_DROP_HALF_Y    = 108.0;

// Model Y Fairing Envelope (mm)
EB_RM_NOSE_X         = 860.0;
EB_RM_TAIL_X_1P      = -1080.0;
EB_RM_BELLY_Z        = 145.0;
EB_RM_WAIST_HALF_Y   = 295.0;
EB_RM_NOSE_SPLIT_X   = 180.0;
EB_RM_TAIL_SPLIT_1P  = -500.0;
EB_RM_CANOPY_1P_Z    = 1030.0;
EB_RM_CANOPY_2P_Z    = 1060.0;

// @function eb_rm_shrink_factor
// @summary Cure shrinkage compensation multiplier for recumbent/aeromobile tooling.
// @param process "direct_3dp_mold" | "master_plug" | "cnc_billet_mold" | "splash_mold"
function eb_rm_shrink_factor(process = "direct_3dp_mold") =
    (process == "master_plug") ? 1.004 :
    (process == "splash_mold") ? 1.003 :
                                 1.003;

// @function eb_rm_material_tier_spec
// @summary Return [max_temp_C, min_draft_deg, pull_life_max] for a 4-tier mold material.
// @param tier "petg_t1" | "pa12cf_t2" | "cfrp_splash_t3" | "billet_7075_t4"
function eb_rm_material_tier_spec(tier = "pa12cf_t2") =
    (tier == "petg_t1")        ? [ 50, 4.5,    3] :
    (tier == "pa12cf_t2")      ? [130, 4.0,   20] :
    (tier == "cfrp_splash_t3") ? [160, 3.5,  300] :
    (tier == "billet_7075_t4") ? [200, 3.5, 5000] :
                                 [130, 4.0,   20];

// =============================================================================
// INTERNAL SELF-CONTAINED DFM PRIMITIVES (_eb_rm_*)
// =============================================================================

// Drafted extrusion symmetric across Y = 0 (2D children in XZ coordinates)
module _eb_rm_drafted_extrude_y(half_y = 32, draft_deg = 4.0, steps = 2) {
    d_ang = max(EB_RM_DRAFT_MIN_DEG, min(22, draft_deg));
    delta = min(half_y * tan(d_ang), 10.0);
    for (s = [-1, 1]) {
        mirror([0, s > 0 ? 1 : 0, 0])
        rotate([90, 0, 0])
        if (steps <= 1) {
            hull() {
                linear_extrude(height = 0.08)
                    children();
                translate([0, 0, half_y - 0.08])
                linear_extrude(height = 0.08)
                    offset(delta = -delta)
                        children();
            }
        } else {
            for (k = [0 : steps - 1]) {
                t0 = k / steps;
                t1 = (k + 1) / steps;
                d0 = delta * pow(t0, 1.3);
                d1 = delta * pow(t1, 1.3);
                hull() {
                    translate([0, 0, t0 * half_y])
                    linear_extrude(height = 0.08)
                        offset(delta = -d0)
                            children();
                    translate([0, 0, t1 * half_y - 0.08])
                    linear_extrude(height = 0.08)
                        offset(delta = -d1)
                            children();
                }
            }
        }
    }
}

// Drafted extrusion symmetric across local Z = 0 (2D children in XY coordinates)
module _eb_rm_drafted_extrude_z(half_z = 26, draft_deg = 3.5, steps = 2) {
    d_ang = max(EB_RM_DRAFT_MIN_DEG, min(22, draft_deg));
    delta = min(half_z * tan(d_ang), 8.0);
    for (s = [-1, 1]) {
        mirror([0, 0, s < 0 ? 1 : 0])
        if (steps <= 1) {
            hull() {
                linear_extrude(height = 0.08)
                    children();
                translate([0, 0, half_z - 0.08])
                linear_extrude(height = 0.08)
                    offset(delta = -delta)
                        children();
            }
        } else {
            for (k = [0 : steps - 1]) {
                t0 = k / steps;
                t1 = (k + 1) / steps;
                d0 = delta * pow(t0, 1.3);
                d1 = delta * pow(t1, 1.3);
                hull() {
                    translate([0, 0, t0 * half_z])
                    linear_extrude(height = 0.08)
                        offset(delta = -d0)
                            children();
                    translate([0, 0, t1 * half_z - 0.08])
                    linear_extrude(height = 0.08)
                        offset(delta = -d1)
                            children();
                }
            }
        }
    }
}

// AN-4 (7/16"-20) silicone bladder inflation stem boss / cavity cutter
module _eb_rm_an4_bladder_port(pos = [0, 0, 0], rot = [0, 0, 0], len = 58, clearance = 0.0) {
    fn_l = eb_fn("low");
    c    = clearance;
    eb_color("orange")
    translate(pos)
    rotate(rot) {
        // AN-4 stem body (OD 11.1 mm) + hex bulkhead collar (16 mm)
        cylinder(d = 11.2 + 2 * c, h = len + 2 * c, center = true, $fn = fn_l);
        translate([0, 0, len * 0.25])
            cylinder(d = 17.5 + 2 * c, h = 10 + 2 * c, center = true, $fn = 6);
    }
}

// Flanged 28..36 mm soluble-salt / lost-foam washout extraction port
module _eb_rm_washout_drain_port(pos = [0, 0, 0], rot = [0, 0, 0], port_d = 32, len = 64, clearance = 0.0) {
    fn_m = eb_fn("med");
    c    = clearance;
    d_ok = max(28, min(36, port_d));
    eb_color("brass")
    translate(pos)
    rotate(rot) {
        cylinder(d = d_ok + 2 * c, h = len + 2 * c, center = true, $fn = fn_m);
        translate([0, 0, -len * 0.28])
            cylinder(d = d_ok + 12 + 2 * c, h = 9 + 2 * c, center = true, $fn = fn_m);
    }
}

// 5-Zone 58 mm Flange Y = 0 Clamshell Half (Left = +Y, Right = -Y)
// children(0): 2D XZ outer flange footprint (already offset by EB_RM_FLANGE_W from cavity edge)
// children(1): 3D positive + mandrel + port cutter to subtract
module _eb_rm_5zone_clamshell_y(
    side          = "left",
    block_depth   = 56,
    bolt_pts      = [],
    pin_pts       = [],
    pry_pts       = [],
    bolt_d        = 8.6,
    pin_d         = 8.0,
    vacuum_groove = true,
    step_x_cut    = undef,
    step_y_jog    = 0.0
) {
    eb_assert_wall(block_depth, "_eb_rm_5zone_clamshell_y depth");
    is_left   = (side == "left");
    sy        = is_left ? 1 : -1;
    fn_l      = eb_fn("low");
    fn_m      = eb_fn("med");
    // Distances inward from outer flange boundary (58 mm out from cavity)
    moat_in   = EB_RM_FLANGE_W - EB_RM_Z2_MOAT_MID;  // 48.0 mm from outer edge (10 mm from cavity)
    oring_in  = EB_RM_FLANGE_W - EB_RM_Z3_ORING_MID; // 40.0 mm from outer edge (18 mm from cavity)
    pinch_in  = EB_RM_FLANGE_W - EB_RM_Z1_PINCH_OUT; // 52.0 mm from outer edge ( 6 mm from cavity)
    skirt_in  = 6.0;                                 // Zone 5 R6 bevel margin on outer back edge

    difference() {
        union() {
            // 1. Main block body with Zone 5 R6 vacuum-bagging runout chamfer on back face
            mirror([0, is_left ? 1 : 0, 0])
            rotate([90, 0, 0]) {
                linear_extrude(height = block_depth - skirt_in, convexity = 8)
                    children(0);
                // Chamfered Zone 5 outer skirt lip (prevents vacuum-bag bridging)
                hull() {
                    translate([0, 0, block_depth - skirt_in - 0.1])
                    linear_extrude(height = 0.2)
                        children(0);
                    translate([0, 0, block_depth - 0.2])
                    linear_extrude(height = 0.2)
                        offset(delta = -skirt_in)
                            children(0);
                }
            }

            // Optional stepped parting jog on LEFT (+Y) half protruding toward -Y for rear stay zone
            if (is_left && !is_undef(step_x_cut) && step_y_jog > 0.5) {
                intersection() {
                    rotate([90, 0, 0])
                    linear_extrude(height = step_y_jog, convexity = 6)
                        children(0);
                    translate([step_x_cut - 1000, -step_y_jog / 2, 0])
                        cube([2000, step_y_jog + 1, 2400], center = true);
                }
            }

            // 2. Zone 4: Asymmetric self-centering tapered male alignment dowels on LEFT (+Y) half
            if (is_left) {
                for (p = pin_pts) {
                    translate([p[0], 0.02, p[1]])
                    rotate([90, 0, 0])
                        cylinder(d1 = pin_d + 2.4, d2 = pin_d - 0.8, h = 9.0, $fn = fn_m);
                }
            }
        }

        // 3. Subtract 3D positive cavity, core mandrels, AN-4 bladder stems & washout drain ports
        children(1);

        // Step relief on RIGHT (-Y) half matching stepped parting jog (+EB_RM_PIN_SLIP clearance)
        if (!is_left && !is_undef(step_x_cut) && step_y_jog > 0.5) {
            translate([step_x_cut - 1000 + EB_RM_PIN_SLIP, -(step_y_jog + EB_RM_PIN_SLIP) / 2 + 0.5, 0])
                cube([2000, step_y_jog + EB_RM_PIN_SLIP + 1.0, 2400], center = true);
        }

        // 4. Zone 1 (0..6 mm): 0.15 mm pinch-off flash relief step on RIGHT (-Y) parting face
        if (!is_left) {
            rotate([90, 0, 0])
            translate([0, 0, -0.2])
            linear_extrude(height = 0.35, convexity = 6)
                difference() {
                    offset(delta = -pinch_in + 1.5)
                        children(0);
                    offset(delta = -pinch_in - 6.0)
                        children(0);
                }
        }

        // 5. Zone 2 (6..14 mm): Continuous resin catch moat inboard of O-ring
        if (vacuum_groove) {
            mirror([0, is_left ? 1 : 0, 0])
            rotate([90, 0, 0])
            translate([0, 0, -0.2])
            linear_extrude(height = EB_RM_Z2_MOAT_D + 0.2, convexity = 6)
                difference() {
                    offset(delta = -(moat_in - EB_RM_Z2_MOAT_W / 2))
                        children(0);
                    offset(delta = -(moat_in + EB_RM_Z2_MOAT_W / 2))
                        children(0);
                }
        }

        // 6. Zone 3 (14..22 mm): Continuous inboard silicone O-ring vacuum seal groove
        if (vacuum_groove) {
            mirror([0, is_left ? 1 : 0, 0])
            rotate([90, 0, 0])
            translate([0, 0, -0.2])
            linear_extrude(height = EB_RM_Z3_ORING_D + 0.2, convexity = 6)
                difference() {
                    offset(delta = -(oring_in - EB_RM_Z3_ORING_W / 2))
                        children(0);
                    offset(delta = -(oring_in + EB_RM_Z3_ORING_W / 2))
                        children(0);
                }
        }

        // 7. Zone 4 (22..44 mm): Female alignment dowel sockets on RIGHT (-Y) half (+EB_RM_PIN_SLIP)
        if (!is_left) {
            for (p = pin_pts) {
                translate([p[0], 0.5, p[1]])
                rotate([90, 0, 0])
                    cylinder(
                        d1 = pin_d + 2.4 + EB_RM_PIN_SLIP * 2,
                        d2 = pin_d - 0.8 + EB_RM_PIN_SLIP * 2,
                        h  = 9.8,
                        $fn = fn_m
                    );
            }
        }

        // 8. Zone 4 (22..44 mm): M8 clamping through-bolts + exterior hex nut counterbores
        for (b = bolt_pts) {
            translate([b[0], sy * (block_depth / 2), b[1]])
            rotate([90, 0, 0])
                cylinder(d = bolt_d, h = block_depth + 4, center = true, $fn = fn_l);
            translate([b[0], sy * (block_depth - 4.5), b[1]])
            rotate([90, 0, 0])
                cylinder(d = bolt_d + 7.4, h = 10.0, center = true, $fn = 6);
        }

        // 9. Zone 4: 4x Corner demolding pry-bar relief slots (18 x 12 x 5 mm)
        for (pr = pry_pts) {
            translate([pr[0], sy * 2.5, pr[1]])
                cube([18, 5.2, 12], center = true);
        }
    }
}

// 5-Zone 58 mm Flange Z = z_part Matched Die Half (Top = +Z, Bottom = -Z)
// children(0): 2D XY outer flange footprint (offset by EB_RM_FLANGE_W from cavity)
// children(1): 3D positive + mandrel + port cutter (in global coordinates)
module _eb_rm_5zone_clamshell_z(
    side          = "top",
    z_part        = 265,
    block_depth   = 48,
    bolt_pts      = [],
    pin_pts       = [],
    pry_pts       = [],
    bolt_d        = 8.6,
    pin_d         = 8.0,
    vacuum_groove = true
) {
    eb_assert_wall(block_depth, "_eb_rm_5zone_clamshell_z depth");
    is_top   = (side == "top");
    sz       = is_top ? 1 : -1;
    fn_l     = eb_fn("low");
    fn_m     = eb_fn("med");
    moat_in  = EB_RM_FLANGE_W - EB_RM_Z2_MOAT_MID;
    oring_in = EB_RM_FLANGE_W - EB_RM_Z3_ORING_MID;
    skirt_in = 6.0;

    difference() {
        union() {
            // 1. Main block extruded from Z = z_part upward (+Z) or downward (-Z)
            translate([0, 0, z_part])
            mirror([0, 0, is_top ? 0 : 1]) {
                linear_extrude(height = block_depth - skirt_in, convexity = 8)
                    children(0);
                hull() {
                    translate([0, 0, block_depth - skirt_in - 0.1])
                    linear_extrude(height = 0.2)
                        children(0);
                    translate([0, 0, block_depth - 0.2])
                    linear_extrude(height = 0.2)
                        offset(delta = -skirt_in)
                            children(0);
                }
            }

            // 2. Asymmetric tapered male alignment cones on TOP (+Z) protruding downward into BOTTOM
            if (is_top) {
                for (p = pin_pts) {
                    translate([p[0], p[1], z_part + 0.02])
                    mirror([0, 0, 1])
                        cylinder(d1 = pin_d + 2.4, d2 = pin_d - 0.8, h = 9.0, $fn = fn_m);
                }
            }
        }

        // 3. Subtract 3D positive part + mandrels + ports
        children(1);

        // 4. Zone 2 Resin Catch Moat
        if (vacuum_groove) {
            translate([0, 0, z_part])
            mirror([0, 0, is_top ? 0 : 1])
            translate([0, 0, -0.2])
            linear_extrude(height = EB_RM_Z2_MOAT_D + 0.2, convexity = 6)
                difference() {
                    offset(delta = -(moat_in - EB_RM_Z2_MOAT_W / 2))
                        children(0);
                    offset(delta = -(moat_in + EB_RM_Z2_MOAT_W / 2))
                        children(0);
                }
        }

        // 5. Zone 3 Inboard Silicone O-Ring Groove
        if (vacuum_groove) {
            translate([0, 0, z_part])
            mirror([0, 0, is_top ? 0 : 1])
            translate([0, 0, -0.2])
            linear_extrude(height = EB_RM_Z3_ORING_D + 0.2, convexity = 6)
                difference() {
                    offset(delta = -(oring_in - EB_RM_Z3_ORING_W / 2))
                        children(0);
                    offset(delta = -(oring_in + EB_RM_Z3_ORING_W / 2))
                        children(0);
                }
        }

        // 6. Zone 4 Female Alignment Sockets on BOTTOM (-Z) half (+EB_RM_PIN_SLIP)
        if (!is_top) {
            for (p = pin_pts) {
                translate([p[0], p[1], z_part + 0.5])
                mirror([0, 0, 1])
                    cylinder(
                        d1 = pin_d + 2.4 + EB_RM_PIN_SLIP * 2,
                        d2 = pin_d - 0.8 + EB_RM_PIN_SLIP * 2,
                        h  = 9.8,
                        $fn = fn_m
                    );
            }
        }

        // 7. Zone 4 M8 Clamping Bolts & Exterior Hex Counterbores
        for (b = bolt_pts) {
            translate([b[0], b[1], z_part + sz * (block_depth / 2)])
                cylinder(d = bolt_d, h = block_depth + 4, center = true, $fn = fn_l);
            translate([b[0], b[1], z_part + sz * (block_depth - 4.5)])
                cylinder(d = bolt_d + 7.4, h = 10.0, center = true, $fn = 6);
        }

        // 8. Zone 4 Pry-Bar Relief Slots
        for (pr = pry_pts) {
            translate([pr[0], pr[1], z_part + sz * 2.5])
                cube([18, 12, 5.2], center = true);
        }
    }
}

// 15-deg X/Z Dovetail Interlocking 220 mm FDM Tile Cutter (grounded on Z = 0 when orient_print=true)
module _eb_rm_dovetail_tile_220(
    x0           = -100,
    x1           =  100,
    z0           =  200,
    z1           =  400,
    side         = "left",
    block_depth  = 56,
    orient_print = true,
    rod_d        = 8.6
) {
    w_x = x1 - x0;
    h_z = z1 - z0;
    assert(w_x > 20 && w_x <= 198, str("_eb_rm_dovetail_tile_220: X span ", w_x, " exceeds 198 mm (leaves room for 10 mm dovetail tenon within 220 mm bed)"));
    assert(h_z > 20 && h_z <= 198, str("_eb_rm_dovetail_tile_220: Z span ", h_z, " exceeds 198 mm (leaves room for 10 mm dovetail tenon within 220 mm bed)"));

    is_left = (side == "left");
    sy      = is_left ? 1 : -1;
    cx      = (x0 + x1) / 2;
    cz      = (z0 + z1) / 2;
    fn_l    = eb_fn("low");
    dt_d    = 10.0;
    dt_w_in = 11.0;
    dt_w_ex = dt_w_in + 2 * dt_d * tan(EB_RM_DOVETAIL_DEG); // ~16.36 mm (15 deg lock)
    sl      = EB_RM_DOVETAIL_SLIP;

    module _dovetail_2d(w_root, w_tip, depth) {
        polygon([
            [0, -w_root / 2],
            [depth, -w_tip / 2],
            [depth,  w_tip / 2],
            [0,  w_root / 2]
        ]);
    }

    // 3D tile window with +X/+Z male 15-deg dovetail tenons and -X/-Z female mortises
    module _tile_mask() {
        difference() {
            union() {
                translate([cx, sy * (block_depth / 2) - (is_left ? 6 : -6), cz])
                    cube([w_x, block_depth + 20, h_z], center = true);
                // +X male dovetail tenon along seam
                translate([x1 - 0.1, sy * (block_depth * 0.62), cz])
                rotate([90, 0, 0])
                linear_extrude(height = block_depth * 0.56, center = true)
                    _dovetail_2d(dt_w_in, dt_w_ex, dt_d);
                // +Z male dovetail tenon along seam
                translate([cx, sy * (block_depth * 0.62), z1 - 0.1])
                rotate([90, 0, 90])
                linear_extrude(height = block_depth * 0.56, center = true)
                    _dovetail_2d(dt_w_in, dt_w_ex, dt_d);
            }
            // -X female dovetail mortise (+EB_RM_DOVETAIL_SLIP print clearance)
            translate([x0 - 0.2, sy * (block_depth * 0.62), cz])
            rotate([90, 0, 0])
            linear_extrude(height = block_depth * 0.62 + 2, center = true)
                _dovetail_2d(dt_w_in + 2 * sl, dt_w_ex + 2 * sl, dt_d + sl + 0.2);
            // -Z female dovetail mortise (+EB_RM_DOVETAIL_SLIP print clearance)
            translate([cx, sy * (block_depth * 0.62), z0 - 0.2])
            rotate([90, 0, 90])
            linear_extrude(height = block_depth * 0.62 + 2, center = true)
                _dovetail_2d(dt_w_in + 2 * sl, dt_w_ex + 2 * sl, dt_d + sl + 0.2);
        }
    }

    module _raw_tile() {
        difference() {
            intersection() {
                children(0);
                _tile_mask();
            }
            // Orthogonal X & Z M8 threaded tie-rod compression bores
            if (rod_d > 0) {
                for (rz = [z0 + h_z * 0.24, z0 + h_z * 0.76]) {
                    translate([cx, sy * (block_depth - 14), rz])
                    rotate([0, 90, 0])
                        cylinder(d = rod_d, h = w_x + dt_d * 2 + 8, center = true, $fn = fn_l);
                }
                for (rx = [x0 + w_x * 0.26, x0 + w_x * 0.74]) {
                    translate([rx, sy * (block_depth - 14), cz])
                        cylinder(d = rod_d, h = h_z + dt_d * 2 + 8, center = true, $fn = fn_l);
                }
            }
        }
    }

    if (orient_print) {
        translate([0, 0, block_depth])
        rotate([is_left ? -90 : 90, 0, 0])
        translate([-cx, 0, -cz])
            _raw_tile() children(0);
    } else {
        _raw_tile() children(0);
    }
}

// =============================================================================
// 1. MASTER SHARED RECUMBENT SPINE MOLD + BOLTED 620 MM 2P TANDEM INSERT DIE
//    Shared verbatim across `rtrike_08` (Classic Recumbent) & `model_y_14`
// =============================================================================

module _eb_rm_spine_2d_profile(tandem = false) {
    fn_l    = eb_fn("low");
    stretch = tandem ? EB_RM_TANDEM_STRETCH : 0.0;
    rx      = EB_RM_REAR_X_1P - stretch;
    rz      = EB_RM_REAR_Z;

    // Front main hydroformed spine from nose boom socket to mid-frame coupler
    hull() {
        translate([480, 345]) circle(r = 32, $fn = fn_l);
        translate([340, 300]) circle(r = 35, $fn = fn_l);
    }
    hull() {
        translate([340, 300]) circle(r = 35, $fn = fn_l);
        translate([-140, 272]) circle(r = 34, $fn = fn_l);
        translate([EB_RM_COUPLER_X, EB_RM_COUPLER_Z]) circle(r = 36, $fn = fn_l);
    }

    // Optional 620 mm 2P inline tandem center extension spine (-220 .. -840 mm)
    if (tandem) {
        hull() {
            translate([EB_RM_COUPLER_X, EB_RM_COUPLER_Z]) circle(r = 36, $fn = fn_l);
            translate([EB_RM_COUPLER_X - EB_RM_TANDEM_STRETCH * 0.5, EB_RM_COUPLER_Z]) circle(r = 34, $fn = fn_l);
            translate([EB_RM_COUPLER_X - EB_RM_TANDEM_STRETCH, EB_RM_COUPLER_Z]) circle(r = 36, $fn = fn_l);
        }
    }

    // Rear folding hinge bridge + triangulated rear stays to rear dropout
    hx = EB_RM_COUPLER_X - stretch;
    hull() {
        translate([hx, EB_RM_COUPLER_Z]) circle(r = 35, $fn = fn_l);
        translate([hx - 120, 340]) circle(r = 32, $fn = fn_l);
    }
    hull() {
        translate([hx - 120, 340]) circle(r = 30, $fn = fn_l);
        translate([hx - 200, 560]) circle(r = 24, $fn = fn_l);
    }
    // Lower chainstay
    hull() {
        translate([hx - 120, 340]) circle(r = 24, $fn = fn_l);
        translate([rx, rz]) circle(r = 26, $fn = fn_l);
    }
    // Upper seatstay
    hull() {
        translate([hx - 200, 560]) circle(r = 21, $fn = fn_l);
        translate([rx, rz]) circle(r = 25, $fn = fn_l);
    }
}

module _eb_rm_spine_positive(
    tandem       = false,
    half_y       = 34,
    draft_deg    = EB_RM_DRAFT_FDM_DEG,
    shrink_scale = 1.0,
    cavity_clear = 0.0
) {
    c       = cavity_clear;
    stretch = tandem ? EB_RM_TANDEM_STRETCH : 0.0;
    hx      = EB_RM_COUPLER_X - stretch;
    rx      = EB_RM_REAR_X_1P - stretch;
    fn_m    = eb_fn("med");

    translate([-150 - stretch * 0.5, 0, 340])
    scale([shrink_scale, shrink_scale, shrink_scale])
    translate([150 + stretch * 0.5, 0, -340])
    eb_color("cfrp")
    difference() {
        union() {
            _eb_rm_drafted_extrude_y(half_y = half_y + c, draft_deg = draft_deg, steps = 2)
                offset(delta = c)
                _eb_rm_spine_2d_profile(tandem = tandem);

            // Mid-frame CNC coupler collar boss (and aft 2P coupler collar)
            for (cx = tandem ? [EB_RM_COUPLER_X, EB_RM_COUPLER_X - EB_RM_TANDEM_STRETCH] : [EB_RM_COUPLER_X]) {
                translate([cx, 0, EB_RM_COUPLER_Z])
                rotate([0, 90, 0])
                    cylinder(d = 76 + 2 * c, h = 52 + 2 * c, center = true, $fn = fn_m);
            }
        }

        // Open triangulated rear stay window (shrinks by -c on cutter so mold island clears part!)
        _eb_rm_drafted_extrude_y(half_y = half_y + c + 12, draft_deg = draft_deg, steps = 1)
            offset(delta = -c)
            offset(r = 12)
            offset(delta = -12)
            polygon([
                [hx - 185, 385],
                [hx - 235, 505],
                [rx + 95, 378]
            ]);
    }
}

module _eb_rm_spine_mandrels(tandem = false, half_y = 34, clearance = 0.0) {
    c       = clearance;
    stretch = tandem ? EB_RM_TANDEM_STRETCH : 0.0;
    rx      = EB_RM_REAR_X_1P - stretch;
    rz      = EB_RM_REAR_Z;
    fn_m    = eb_fn("med");
    fn_l    = eb_fn("low");

    // 1. Telescoping Front Crank Boom Bore Mandrel (48 mm ID)
    eb_color("brass")
    translate([490, 0, 349])
    rotate([0, 72, 0])
        cylinder(d = 48 + 2 * c, h = 150 + 2 * c, center = true, $fn = fn_m);

    // 2. AN-4 Bladder Inflation Stem at Boom Nose + Rear Stay Bleed Stem
    _eb_rm_an4_bladder_port(pos = [540, 0, 366], rot = [0, 72, 0], len = 72, clearance = c);
    _eb_rm_an4_bladder_port(pos = [rx - 32, 0, rz + 12], rot = [0, -82, 0], len = 64, clearance = c);

    // 3. Mid-Coupler CNC Sleeve Mandrel + 32 mm Soluble-Core Washout Drain Port
    for (cx = tandem ? [EB_RM_COUPLER_X, EB_RM_COUPLER_X - EB_RM_TANDEM_STRETCH] : [EB_RM_COUPLER_X]) {
        eb_color("steel")
        translate([cx, 0, EB_RM_COUPLER_Z])
        rotate([90, 0, 0])
            cylinder(d = 26 + 2 * c, h = half_y * 2 + 84 + 2 * c, center = true, $fn = fn_m);
        _eb_rm_washout_drain_port(pos = [cx, 0, EB_RM_COUPLER_Z - 48], rot = [0, 0, 0], port_d = 32, len = 76, clearance = c);
    }

    // 4. Rear Dropout Axle Bar (135 QR / 10x14 Electric Torque) + Left Brake Caliper Pins
    eb_color("billet")
    translate([rx, 0, rz]) {
        rotate([90, 0, 0])
            cylinder(d = 18 + 2 * c, h = half_y * 2 + 84 + 2 * c, center = true, $fn = fn_m);
        // Left (+Y) brake caliper post-mount locator pins (74.2 mm spacing)
        for (dp = [[48, 68], [116, 38]]) {
            translate([dp[0], half_y + 10, dp[1]])
            rotate([90, 0, 0])
                cylinder(d = 10 + 2 * c, h = 38 + 2 * c, center = true, $fn = fn_l);
        }
    }
}

// @module eb_recumbent_spine_mold
// @summary Master L/R Y=0 stepped clamshell for the shared 1P folding spine + bolted 620 mm 2P tandem center extension insert die (sharedAcross: rtrike_08, model_y_14).
// @param tandem If true, include bolted 620 mm 2P tandem stretch extension (WB 1,760 mm).
// @param side "both" | "left" | "right" | "mandrels_only" | "part_only".
// @param explode_mm Lateral demold separation along +/-Y (mm).
// @param process "direct_3dp_mold" | "master_plug" | "cnc_billet_mold" | "splash_mold".
// @param draft_deg Demold draft angle away from Y = 0 (deg, >= 3.5).
// @param with_mandrels Include steel/brass core mandrels, AN-4 stems & washout ports.
// @param insert_only If true (with tandem=true), isolate ONLY the bolted 620 mm 2P extension insert die (X = -220 .. -840 mm).
// @param tile_220 Optional [x0, x1, z0, z1] window to export a single <= 220 mm dovetail FDM tile grounded at Z = 0.
module eb_recumbent_spine_mold(
    tandem        = false,
    side          = "both",
    explode_mm    = 0,
    process       = "direct_3dp_mold",
    draft_deg     = EB_RM_DRAFT_FDM_DEG,
    with_mandrels = true,
    insert_only   = false,
    tile_220      = undef
) {
    half_y      = 34.0;
    block_depth = half_y + 22.0; // 56 mm structural backing per half
    shrink_s    = eb_rm_shrink_factor(process);
    use_tandem  = tandem || insert_only;
    stretch     = use_tandem ? EB_RM_TANDEM_STRETCH : 0.0;
    rx          = EB_RM_REAR_X_1P - stretch;
    hx          = EB_RM_COUPLER_X - stretch;

    // Zone 4 perimeter M8 clamp bolts (33 mm outside cavity edge, clear of 18 mm O-ring!)
    bolt_pts_base = [
        [512, 385], [350, 368], [100, 355], [-120, 345],
        [hx - 205, 616], [rx - 52, 372], [rx - 48, 282],
        [hx - 140, 260], [-140, 206], [120, 215], [350, 232], [505, 295]
    ];
    bolt_pts_2p = use_tandem ? [
        [-380, 352], [-660, 352], [-380, 218], [-660, 218]
    ] : [];
    bolt_pts = concat(bolt_pts_base, bolt_pts_2p);

    // Zone 4 asymmetric tapered alignment dowels
    pin_pts = concat(
        [[435, 380], [45, 352], [hx - 240, 560], [rx - 58, 330], [220, 222]],
        use_tandem ? [[-520, 354], [-560, 216]] : []
    );
    pry_pts = [
        [525, 345], [rx - 66, 330], [hx - 210, 624], [100, 204]
    ];

    module _flange_2d() {
        offset(r = EB_RM_FLANGE_W)
            _eb_rm_spine_2d_profile(tandem = use_tandem);
    }

    module _cavity_cutter() {
        _eb_rm_spine_positive(
            tandem       = use_tandem,
            half_y       = half_y,
            draft_deg    = draft_deg,
            shrink_scale = shrink_s,
            cavity_clear = EB_RM_PIN_SLIP
        );
        _eb_rm_spine_mandrels(tandem = use_tandem, half_y = half_y, clearance = EB_RM_PIN_SLIP);
    }

    module _full_half(s_name) {
        eb_color(insert_only ? "orange" : (s_name == "left" ? "billet" : "gunmetal"))
        _eb_rm_5zone_clamshell_y(
            side          = s_name,
            block_depth   = block_depth,
            bolt_pts      = bolt_pts,
            pin_pts       = pin_pts,
            pry_pts       = pry_pts,
            vacuum_groove = (process != "master_plug"),
            step_x_cut    = hx - 90,
            step_y_jog    = 10.0
        ) {
            _flange_2d();
            _cavity_cutter();
        }
    }

    module _one_half(s_name) {
        if (insert_only) {
            // Isolate exact bolted 620 mm 2P extension insert die (X = -220 .. -840 mm)
            intersection() {
                _full_half(s_name);
                translate([EB_RM_COUPLER_X - EB_RM_TANDEM_STRETCH * 0.5, 0, EB_RM_COUPLER_Z])
                    cube([EB_RM_TANDEM_STRETCH, block_depth * 2 + 40, 320], center = true);
            }
        } else {
            _full_half(s_name);
        }
    }

    if (process == "master_plug" || side == "part_only") {
        _eb_rm_spine_positive(
            tandem       = use_tandem,
            half_y       = half_y,
            draft_deg    = draft_deg,
            shrink_scale = shrink_s,
            cavity_clear = 0.0
        );
    } else if (side == "mandrels_only") {
        _eb_rm_spine_mandrels(tandem = use_tandem, half_y = half_y, clearance = 0.0);
    } else if (!is_undef(tile_220)) {
        t_side = (side == "right") ? "right" : "left";
        _eb_rm_dovetail_tile_220(
            x0           = tile_220[0],
            x1           = tile_220[1],
            z0           = tile_220[2],
            z1           = tile_220[3],
            side         = t_side,
            block_depth  = block_depth,
            orient_print = true
        ) {
            _one_half(t_side);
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
        if (with_mandrels && side == "both" && !insert_only) {
            _eb_rm_spine_mandrels(tandem = use_tandem, half_y = half_y, clearance = 0.0);
        }
    }
}

// =============================================================================
// 2. FRONT AXLE CROSSBEAM MATCHED DIE (Z = 0 SPLIT + 12 DEG KPI / 8 DEG CASTER)
//    Shared verbatim across `rtrike_08` & `model_y_14` (1P & 2P)
// =============================================================================

module _eb_rm_crossbeam_2d_xy() {
    fn_l = eb_fn("low");
    // Rearward-bowed transverse hydroformed crossbeam from left to right kingpin clevises
    for (sy = [-1, 1]) {
        hull() {
            translate([305, 0]) circle(r = 34, $fn = fn_l);
            translate([318, sy * 165]) circle(r = 26, $fn = fn_l);
            translate([332, sy * 305]) circle(r = 24, $fn = fn_l);
        }
        // Forward-outward kingpin clevis arm to Y = +/-345 mm
        hull() {
            translate([332, sy * 305]) circle(r = 23, $fn = fn_l);
            translate([EB_RM_FRONT_X, sy * EB_RM_KINGPIN_HALF]) circle(r = 22, $fn = fn_l);
        }
        // Forward bolt-on fairing hardpoint pylon ear at [308, +/-195]
        hull() {
            translate([314, sy * 175]) circle(r = 20, $fn = fn_l);
            translate([308, sy * 195]) circle(r = 18, $fn = fn_l);
        }
    }
    // Central spine T-junction gusset boss
    hull() {
        translate([360, 0]) circle(r = 30, $fn = fn_l);
        translate([255, 0]) circle(r = 30, $fn = fn_l);
    }
}

module _eb_rm_crossbeam_positive(
    half_z       = 24.0,
    draft_deg    = EB_RM_DRAFT_MIN_DEG,
    shrink_scale = 1.0,
    cavity_clear = 0.0
) {
    c      = cavity_clear;
    z_part = 265.0;
    fn_m   = eb_fn("med");

    translate([320, 0, z_part])
    scale([shrink_scale, shrink_scale, shrink_scale])
    translate([-320, 0, -z_part])
    eb_color("cfrp")
    union() {
        translate([0, 0, z_part])
        _eb_rm_drafted_extrude_z(half_z = half_z + c, draft_deg = draft_deg, steps = 2)
            offset(delta = c)
            _eb_rm_crossbeam_2d_xy();

        // Kingpin housing barrels tilted at 12 deg KPI (inward at top) & 8 deg caster (rear at top)
        for (sy = [-1, 1]) {
            translate([EB_RM_FRONT_X, sy * EB_RM_KINGPIN_HALF, z_part])
            rotate([sy * EB_RM_KPI_DEG, -EB_RM_CASTER_DEG, 0])
                cylinder(d = 34 + 2 * c, h = 62 + 2 * c, center = true, $fn = fn_m);
        }
    }
}

module _eb_rm_crossbeam_mandrels(clearance = 0.0) {
    c      = clearance;
    z_part = 265.0;
    fn_m   = eb_fn("med");
    fn_l   = eb_fn("low");

    // 1. CNC Steel Kingpin Bore Mandrels (12 deg KPI / 8 deg caster)
    eb_color("steel")
    for (sy = [-1, 1]) {
        translate([EB_RM_FRONT_X, sy * EB_RM_KINGPIN_HALF, z_part])
        rotate([sy * EB_RM_KPI_DEG, -EB_RM_CASTER_DEG, 0]) {
            cylinder(d = 16 + 2 * c, h = 152 + 2 * c, center = true, $fn = fn_m);
            // Upper & lower precision headset bearing registration collars
            for (dz = [-34, 34]) {
                translate([0, 0, dz])
                    cylinder(d = 28 + 2 * c, h = 10 + 2 * c, center = true, $fn = fn_m);
            }
        }
    }

    // 2. Forward Fairing Hardpoint Pylon Boss Locator Pins ([308, +/-195, 245..285])
    eb_color("brass")
    for (sy = [-1, 1]) {
        translate([308, sy * 195, z_part + 22])
            cylinder(d = 10 + 2 * c, h = 58 + 2 * c, center = true, $fn = fn_l);
    }

    // 3. Central Spine T-Junction Plug + AN-4 Bladder Stem + 28 mm Belly Washout Drain
    eb_color("billet")
    translate([305, 0, z_part])
    rotate([0, 90, 0])
        cylinder(d = 46 + 2 * c, h = 168 + 2 * c, center = true, $fn = fn_m);

    _eb_rm_an4_bladder_port(pos = [305, 0, z_part + 44], rot = [0, 0, 0], len = 54, clearance = c);
    _eb_rm_washout_drain_port(pos = [305, 0, z_part - 38], rot = [0, 0, 0], port_d = 28, len = 54, clearance = c);
}

// @module eb_recumbent_crossbeam_mold
// @summary Z=0 top/bottom matched die for bowed front axle crossbeam + CNC steel kingpin bore mandrels (12 deg KPI / 8 deg caster).
// @param side "both" | "top" | "bottom" | "mandrels_only" | "part_only".
// @param explode_mm Vertical demold separation along +/-Z (mm).
// @param process "direct_3dp_mold" | "master_plug" | "cnc_billet_mold" | "splash_mold".
// @param draft_deg Demold draft angle away from Z parting plane (deg, >= 3.5).
// @param with_mandrels Include 12 deg KPI / 8 deg caster kingpin mandrels, pylon pins & ports.
module eb_recumbent_crossbeam_mold(
    side          = "both",
    explode_mm    = 0,
    process       = "direct_3dp_mold",
    draft_deg     = EB_RM_DRAFT_MIN_DEG,
    with_mandrels = true
) {
    z_part      = 265.0;
    half_z      = 24.0;
    block_depth = half_z + 24.0; // 48 mm solid backing per half
    shrink_s    = eb_rm_shrink_factor(process);

    // Zone 4 perimeter M8 clamp bolts in XY plane (33 mm outside cavity edge)
    bolt_pts = [
        [395, 0], [220, 0],
        [385, 165], [250, 165], [405, 315], [275, 325], [360, 400],
        [385, -165], [250, -165], [405, -315], [275, -325], [360, -400]
    ];
    pin_pts = [
        [395, 95], [248, -95], [408, 372], [282, -372], [235, 240]
    ];
    pry_pts = [
        [412, 392], [412, -392], [214, 0]
    ];

    module _flange_2d() {
        offset(r = EB_RM_FLANGE_W)
            _eb_rm_crossbeam_2d_xy();
    }

    module _cavity_cutter() {
        _eb_rm_crossbeam_positive(
            half_z       = half_z,
            draft_deg    = draft_deg,
            shrink_scale = shrink_s,
            cavity_clear = EB_RM_PIN_SLIP
        );
        _eb_rm_crossbeam_mandrels(clearance = EB_RM_PIN_SLIP);
    }

    module _one_half(s_name) {
        eb_color(s_name == "top" ? "billet" : "gunmetal")
        _eb_rm_5zone_clamshell_z(
            side          = s_name,
            z_part        = z_part,
            block_depth   = block_depth,
            bolt_pts      = bolt_pts,
            pin_pts       = pin_pts,
            pry_pts       = pry_pts,
            vacuum_groove = (process != "master_plug")
        ) {
            _flange_2d();
            _cavity_cutter();
        }
    }

    if (process == "master_plug" || side == "part_only") {
        _eb_rm_crossbeam_positive(
            half_z       = half_z,
            draft_deg    = draft_deg,
            shrink_scale = shrink_s,
            cavity_clear = 0.0
        );
    } else if (side == "mandrels_only") {
        _eb_rm_crossbeam_mandrels(clearance = 0.0);
    } else {
        if (side == "both" || side == "top") {
            translate([0, 0, explode_mm])
                _one_half("top");
        }
        if (side == "both" || side == "bottom") {
            translate([0, 0, -explode_mm])
                _one_half("bottom");
        }
        if (with_mandrels && side == "both") {
            _eb_rm_crossbeam_mandrels(clearance = 0.0);
        }
    }
}

// =============================================================================
// 3. CONTOURED S-CURVED CARBON/COMPOSITE BUCKET SEAT MOLD
//    Single reusable mold produces BOTH 1P pilot & 2P stoker seats identically!
// =============================================================================

// 2D XZ ergonomic S-curved recumbent seat spine profile (local origin at seat pan center)
module _eb_rm_seat_scurve_2d(thick = 14) {
    fn_l = eb_fn("low");
    // Seat pan -> lumbar scoop -> thoracic S-curve -> headrest cradle
    pts = [
        [ 145,   8],
        [  40,   0],
        [ -60,  18],
        [-135,  88],
        [-215, 205],
        [-285, 330],
        [-335, 430]
    ];
    for (i = [0 : len(pts) - 2]) {
        hull() {
            translate(pts[i]) circle(r = thick / 2, $fn = fn_l);
            translate(pts[i + 1]) circle(r = thick / 2, $fn = fn_l);
        }
    }
}

module _eb_rm_seat_positive(
    seat_width   = 280.0,
    wall_t       = 12.0,
    draft_deg    = EB_RM_DRAFT_FDM_DEG,
    shrink_scale = 1.0,
    cavity_clear = 0.0
) {
    c    = cavity_clear;
    hw   = seat_width / 2;
    d_ok = max(EB_RM_DRAFT_MIN_DEG, draft_deg);
    fn_m = eb_fn("med");

    scale([shrink_scale, shrink_scale, shrink_scale])
    eb_color("cfrp")
    union() {
        // Main contoured S-curved seat pan + backrest body with outward bolster draft
        _eb_rm_drafted_extrude_y(half_y = hw + c, draft_deg = d_ok, steps = 2)
            offset(delta = c)
            _eb_rm_seat_scurve_2d(thick = wall_t);

        // Raised ergonomic lateral lumbar/thigh side bolsters (drafted cleanly along +Z pull)
        for (sy = [-1, 1]) {
            translate([0, sy * (hw - 14), 0])
            rotate([90, 0, 0])
            linear_extrude(height = 24 + 2 * c, center = true, convexity = 6)
                offset(delta = 4 + c)
                _eb_rm_seat_scurve_2d(thick = wall_t + 8);
        }

        // Integrated curved headrest roll at top [-335, 0, 430]
        translate([-335, 0, 430])
        rotate([90, 0, 0])
            cylinder(d = 46 + 2 * c, h = 216 + 2 * c, center = true, $fn = fn_m);
    }
}

// @module eb_recumbent_seat_mold
// @summary Contoured S-curved carbon/composite bucket seat matched mold (female layup cavity + male compaction caul + M6 rail locator pins). Produces both 1P pilot & 2P stoker seats.
// @param side "both" | "female" | "male" | "part_only".
// @param explode_mm Separation distance along seat-normal axis (mm).
// @param process "direct_3dp_mold" | "master_plug" | "cnc_billet_mold" | "splash_mold".
// @param draft_deg Side bolster draft angle (deg, >= 3.5).
// @param with_inserts Show 4x M6 stainless seat-rail boss locator pins & headrest clamp pins.
module eb_recumbent_seat_mold(
    side         = "both",
    explode_mm   = 0,
    process      = "direct_3dp_mold",
    draft_deg    = EB_RM_DRAFT_FDM_DEG,
    with_inserts = true
) {
    shrink_s  = eb_rm_shrink_factor(process);
    seat_w    = 280.0;
    fn_l      = eb_fn("low");
    fn_m      = eb_fn("med");
    // Seat lies reclined ~38 deg: rotate mold frame so Z-pull is perpendicular to average backrest normal
    tilt_deg  = -38.0;

    module _seat_rotated(clr = 0.0) {
        rotate([0, tilt_deg, 0])
            _eb_rm_seat_positive(
                seat_width   = seat_w,
                wall_t       = 12.0,
                draft_deg    = draft_deg,
                shrink_scale = shrink_s,
                cavity_clear = clr
            );
    }

    // 2D XY flange footprint of reclined seat in mold-pull frame (+58 mm 5-zone flange)
    module _seat_flange_2d() {
        offset(r = EB_RM_FLANGE_W)
            hull() {
                translate([ 140, 0]) square([ 80, seat_w], center = true);
                translate([-360, 0]) square([140, seat_w - 20], center = true);
            }
    }

    bolt_pts = [
        [215, 110], [215, -110], [60, 172], [60, -172],
        [-120, 172], [-120, -172], [-310, 165], [-310, -165],
        [-465, 95], [-465, -95]
    ];
    pin_pts = [
        [155, 168], [-20, -172], [-220, 170], [-425, -145]
    ];
    pry_pts = [
        [226, 172], [226, -172], [-476, 155], [-476, -155]
    ];

    module _rail_pins(clr = 0.0) {
        eb_color("brass")
        rotate([0, tilt_deg, 0]) {
            for (p = [[40, 110, -14], [40, -110, -14], [-210, 108, 195], [-210, -108, 195]]) {
                translate(p)
                    cylinder(d = 8 + 2 * clr, h = 48, center = true, $fn = fn_l);
            }
        }
    }

    // Shift into vehicle pilot datum [-170, 0, 365] when assembled
    translate([-170, 0, 365])
    if (process == "master_plug" || side == "part_only") {
        _eb_rm_seat_positive(
            seat_width   = seat_w,
            wall_t       = 12.0,
            draft_deg    = draft_deg,
            shrink_scale = shrink_s,
            cavity_clear = 0.0
        );
    } else {
        rotate([0, -tilt_deg, 0]) {
            if (side == "both" || side == "female") {
                translate([0, 0, -explode_mm - 0.02])
                eb_color("gunmetal")
                _eb_rm_5zone_clamshell_z(
                    side          = "bottom",
                    z_part        = 78,
                    block_depth   = 112,
                    bolt_pts      = bolt_pts,
                    pin_pts       = pin_pts,
                    pry_pts       = pry_pts,
                    vacuum_groove = true
                ) {
                    _seat_flange_2d();
                    union() {
                        _seat_rotated(clr = EB_RM_PIN_SLIP);
                        _rail_pins(clr = EB_RM_PIN_SLIP);
                    }
                }
            }
            if (side == "both" || side == "male") {
                translate([0, 0, explode_mm])
                eb_color("billet")
                _eb_rm_5zone_clamshell_z(
                    side          = "top",
                    z_part        = 78,
                    block_depth   = 96,
                    bolt_pts      = bolt_pts,
                    pin_pts       = pin_pts,
                    pry_pts       = pry_pts,
                    vacuum_groove = true
                ) {
                    _seat_flange_2d();
                    union() {
                        _seat_rotated(clr = EB_RM_PIN_SLIP);
                        _rail_pins(clr = EB_RM_PIN_SLIP);
                    }
                }
            }
            if (with_inserts && side == "both") {
                _rail_pins(clr = 0.0);
            }
        }
    }
}

// =============================================================================
// 4. MODEL Y MODULAR 3-SECTION BOLT-ON AEROMOBILE FAIRING MOLD
//    - Section 1: Nose Cone Die (X = +860 .. +180)
//    - Section 2: Center Cockpit Tub Die (X = +180 .. -500) + Bolted 620 mm 2P Insert
//    - Section 3: Kammback Tail & Trunk Hatch Die (580 mm, reused 1P & 2P!)
//    - Canopy Thermoforming Buck (1P crown 1030 mm, 2P stoker crown 1060 mm)
//    - Left & Right Front Wheel-Well Arch Slide-Core Plugs (zero undercut!)
// =============================================================================

// 2D XZ side elevation silhouette of Model Y teardrop fairing lower body (below canopy coaming)
module _eb_rm_fairing_2d_xz(tandem = false) {
    stretch = tandem ? EB_RM_TANDEM_STRETCH : 0.0;
    tail_x  = EB_RM_TAIL_X_1P - stretch;
    fn_m    = eb_fn("med");

    // Smooth aerodynamic teardrop hull: nose +860 -> cockpit coaming -> Kammback tail
    polygon([
        [EB_RM_NOSE_X,            285],
        [790,                     395],
        [620,                     525],
        [340,                     640], // Forward canopy hinge ledge
        [180,                     655],
        [-220,                    645],
        [-480,                    665], // Pilot coaming aft edge / 2P targa arch base
        [-480 - stretch,          695], // 2P stoker coaming aft edge
        [tail_x + 120,            710], // Kammback trunk crest
        [tail_x,                  610], // Kammback chop top
        [tail_x,                  255], // Kammback diffuser lip
        [tail_x + 160,            185],
        [-220 - stretch,          EB_RM_BELLY_Z],
        [260,                     EB_RM_BELLY_Z],
        [660,                     175],
        [815,                     225]
    ]);
    // Slight smooth nose rounding
    translate([825, 275]) circle(r = 35, $fn = fn_m);
}

// 3D compound-tapered aerodynamic fairing positive solid (drafted >= 4 deg along +/-Y)
module _eb_rm_fairing_positive(
    tandem       = false,
    draft_deg    = EB_RM_DRAFT_FDM_DEG,
    shrink_scale = 1.0,
    cavity_clear = 0.0
) {
    c       = cavity_clear;
    stretch = tandem ? EB_RM_TANDEM_STRETCH : 0.0;
    tail_x  = EB_RM_TAIL_X_1P - stretch;
    hy      = EB_RM_WAIST_HALF_Y;
    fn_m    = eb_fn("med");

    // Lofted outer teardrop width envelope along X intersected with drafted XZ silhouette
    translate([-110 - stretch * 0.5, 0, 420])
    scale([shrink_scale, shrink_scale, shrink_scale])
    translate([110 + stretch * 0.5, 0, -420])
    eb_color("white_shell")
    difference() {
        intersection() {
            // Drafted side elevation extrusion along +/-Y
            _eb_rm_drafted_extrude_y(half_y = hy + c, draft_deg = draft_deg, steps = 3)
                offset(delta = c)
                _eb_rm_fairing_2d_xz(tandem = tandem);

            // Plan-view aerodynamic teardrop taper along X (nose point -> 590 mm waist -> Kammback tail)
            translate([0, 0, 440])
            linear_extrude(height = 760, center = true, convexity = 6)
                offset(delta = c)
                polygon([
                    [EB_RM_NOSE_X + 20,  0],
                    [780,                115],
                    [580,                235],
                    [340,                hy],
                    [-220,               hy],
                    [-480 - stretch,     hy - 12],
                    [tail_x + 210,       210],
                    [tail_x - 20,        140],
                    [tail_x - 20,       -140],
                    [tail_x + 210,      -210],
                    [-480 - stretch,    -(hy - 12)],
                    [-220,              -hy],
                    [340,               -hy],
                    [580,               -235],
                    [780,               -115]
                ]);
        }

        // Front wheel-well cutouts (formed cleanly by removable +/-Y arch plugs!)
        for (sy = [-1, 1]) {
            translate([EB_RM_FRONT_X, sy * (hy - 36), EB_RM_FRONT_Z])
            rotate([90, 0, 0])
                cylinder(r = 305 - c, h = 140, center = true, $fn = fn_m);
        }
    }
}

// Left & Right Removable Front Wheel-Well Arch Slide-Core Plugs (zero undercut!)
module _eb_rm_wheel_well_arch_plugs(explode_mm = 0, clearance = 0.0) {
    c    = clearance;
    fn_m = eb_fn("med");
    fn_l = eb_fn("low");
    hy   = EB_RM_WAIST_HALF_Y;

    for (sy = [-1, 1]) {
        eb_color("orange")
        translate([EB_RM_FRONT_X, sy * (hy + 22 + explode_mm), EB_RM_FRONT_Z])
        difference() {
            union() {
                // Drafted cylindrical wheel-well arch core plug
                rotate([90, 0, 0])
                    cylinder(
                        r1 = (sy > 0 ? 302 : 284) + c,
                        r2 = (sy > 0 ? 284 : 302) + c,
                        h  = 96,
                        center = true,
                        $fn = fn_m
                    );
                // Bolted outer backing plate & extraction slide guide
                translate([0, sy * 48, 0])
                rotate([90, 0, 0])
                    cylinder(r = 330, h = 16, center = true, $fn = fn_m);
            }
            // Trim below belly datum so wheel arch opens cleanly to road
            translate([0, 0, -230])
                cube([700, 220, 220], center = true);
            // 4x M8 retention bolt holes around backing flange
            if (c <= 0.001) {
                for (ang = [15, 65, 115, 165]) {
                    translate([cos(ang) * 314, sy * 48, sin(ang) * 314])
                    rotate([90, 0, 0])
                        cylinder(d = 8.6, h = 24, center = true, $fn = fn_l);
                }
            }
        }
    }
}

// Male Heated Polycarbonate Canopy Thermoforming Buck (1P crown 1030, 2P stoker crown 1060)
module _eb_rm_canopy_thermoform_buck(tandem = false, explode_mm = 0) {
    fn_m = eb_fn("med");
    fn_l = eb_fn("low");

    module _bubble_buck(x_front, x_rear, z_base, z_crown, half_w) {
        cx = (x_front + x_rear) / 2;
        lx = abs(x_front - x_rear);
        hz = z_crown - z_base;
        union() {
            // Smooth domed teardrop thermoforming crown (>= 5 deg side wall draft)
            intersection() {
                translate([cx, 0, z_base])
                scale([lx / 2, half_w, hz])
                    sphere(r = 1.0, $fn = fn_m);
                translate([cx, 0, z_base + hz / 2 + 2])
                    cube([lx + 40, half_w * 2 + 40, hz + 4], center = true);
            }
            // Heated vacuum-drape platen base with R6 bevel skirt & clamp bolts
            difference() {
                translate([cx, 0, z_base - 18])
                linear_extrude(height = 36, center = true)
                    offset(r = 38)
                    hull() {
                        translate([lx * 0.28, 0]) circle(r = half_w * 0.72, $fn = fn_l);
                        translate([-lx * 0.28, 0]) circle(r = half_w * 0.88, $fn = fn_l);
                    }
                for (bx = [x_front - 30, cx, x_rear + 30], sy = [-1, 1]) {
                    translate([bx, sy * (half_w + 18), z_base - 18])
                        cylinder(d = 8.6, h = 44, center = true, $fn = fn_l);
                }
            }
        }
    }

    translate([0, 0, explode_mm]) {
        // 1P Pilot Canopy Thermoforming Buck (X = +340 .. -480, crown Z = 1030 mm)
        eb_color("brass")
        _bubble_buck(x_front = 340, x_rear = -480, z_base = 640, z_crown = EB_RM_CANOPY_1P_Z, half_w = 248);

        // 2P Modular Stoker Canopy Buck (X = -460 .. -1100, crown Z = 1060 mm)
        if (tandem) {
            eb_color("orange")
            _bubble_buck(x_front = -460, x_rear = -1100, z_base = 665, z_crown = EB_RM_CANOPY_2P_Z, half_w = 244);
        }
    }
}

// @module eb_modely_fairing_mold
// @summary Modular 3-section bolt-on aeromobile shell mold (Nose Cone + Center Cockpit Tub w/ bolted 620 mm 2P stretch insert + Kammback Tail & Trunk Hatch + Canopy Thermoforming Buck + Front Wheel-Well Arch Plugs).
// @param tandem If true, bolt in the 620 mm 2P cockpit stretch insert & 2P rear canopy buck.
// @param section "all" | "nose" | "center" | "tandem_insert" | "tail" | "canopy_buck" | "wheel_plugs".
// @param side "both" | "left" | "right" | "part_only".
// @param explode_mm Lateral/vertical separation distance for assembly inspection (mm).
// @param process "direct_3dp_mold" | "master_plug" | "cnc_billet_mold" | "splash_mold".
// @param draft_deg Outward demold draft angle away from Y = 0 (deg, >= 3.5).
// @param with_plugs Include front wheel-well arch slide-core plugs and canopy buck when section=="all".
// @param tile_220 Optional [x0, x1, z0, z1] window to export a single <= 220 mm dovetail FDM tile grounded at Z = 0.
module eb_modely_fairing_mold(
    tandem      = false,
    section     = "all",
    side        = "both",
    explode_mm  = 0,
    process     = "direct_3dp_mold",
    draft_deg   = EB_RM_DRAFT_FDM_DEG,
    with_plugs  = true,
    tile_220    = undef
) {
    use_tandem  = tandem || (section == "tandem_insert");
    stretch     = use_tandem ? EB_RM_TANDEM_STRETCH : 0.0;
    tail_x      = EB_RM_TAIL_X_1P - stretch;
    tail_split  = EB_RM_TAIL_SPLIT_1P - stretch;
    block_depth = EB_RM_WAIST_HALF_Y + 26.0; // 321 mm outer half backing
    shrink_s    = eb_rm_shrink_factor(process);

    // Zone 4 perimeter M8 bolts along 58 mm outer flange
    bolt_pts = concat(
        [
            [860, 345], [640, 565], [340, 682], [180, 695], [-160, 686],
            [-480, 705], [tail_x + 120, 745], [tail_x - 36, 560],
            [tail_x - 36, 260], [-220 - stretch, 108], [260, 108], [720, 145]
        ],
        use_tandem ? [[-680, 725], [-980, 728], [-680, 108], [-980, 108]] : []
    );
    pin_pts = concat(
        [[760, 445], [20, 692], [tail_x - 38, 415], [40, 106]],
        use_tandem ? [[-820, 726], [-820, 106]] : []
    );
    pry_pts = [
        [895, 285], [tail_x - 42, 620], [tail_x - 42, 230], [260, 96]
    ];

    module _flange_2d() {
        offset(r = EB_RM_FLANGE_W)
            _eb_rm_fairing_2d_xz(tandem = use_tandem);
    }

    module _cavity_cutter() {
        _eb_rm_fairing_positive(
            tandem       = use_tandem,
            draft_deg    = draft_deg,
            shrink_scale = shrink_s,
            cavity_clear = EB_RM_PIN_SLIP
        );
        // AN-4 infusion / breather ports & 36 mm keel battery-bay washout drain
        _eb_rm_an4_bladder_port(pos = [EB_RM_NOSE_SPLIT_X, 0, 692], rot = [0, 0, 0], len = 72, clearance = EB_RM_PIN_SLIP);
        _eb_rm_an4_bladder_port(pos = [tail_x - 16, 0, 580], rot = [0, -90, 0], len = 72, clearance = EB_RM_PIN_SLIP);
        _eb_rm_washout_drain_port(pos = [40, 0, EB_RM_BELLY_Z - 32], rot = [0, 0, 0], port_d = 36, len = 84, clearance = EB_RM_PIN_SLIP);
    }

    module _full_half(s_name) {
        _eb_rm_5zone_clamshell_y(
            side          = s_name,
            block_depth   = block_depth,
            bolt_pts      = bolt_pts,
            pin_pts       = pin_pts,
            pry_pts       = pry_pts,
            vacuum_groove = (process != "master_plug")
        ) {
            _flange_2d();
            _cavity_cutter();
        }
    }

    // Slice half into exact modular bolted X-sections (Nose / Center / 2P Insert / Kammback Tail)
    module _section_slice(s_name, x_min, x_max, tint) {
        eb_color(tint)
        intersection() {
            _full_half(s_name);
            translate([(x_min + x_max) / 2, 0, 440])
                cube([x_max - x_min, block_depth * 2 + 60, 1000], center = true);
        }
    }

    module _render_half(s_name) {
        base_c = (s_name == "left") ? "billet" : "gunmetal";
        if (section == "nose") {
            _section_slice(s_name, EB_RM_NOSE_SPLIT_X, EB_RM_NOSE_X + 120, base_c);
        } else if (section == "center") {
            _section_slice(s_name, tail_split, EB_RM_NOSE_SPLIT_X, base_c);
        } else if (section == "tandem_insert") {
            _section_slice(s_name, EB_RM_TAIL_SPLIT_1P - EB_RM_TANDEM_STRETCH, EB_RM_TAIL_SPLIT_1P, "orange");
        } else if (section == "tail") {
            _section_slice(s_name, tail_x - 120, tail_split, base_c);
        } else {
            // "all": show distinct modular sections with slight axial split when exploded
            ax = explode_mm * 0.25;
            translate([ax, 0, 0])
                _section_slice(s_name, EB_RM_NOSE_SPLIT_X, EB_RM_NOSE_X + 120, base_c);
            _section_slice(s_name, EB_RM_TAIL_SPLIT_1P, EB_RM_NOSE_SPLIT_X, base_c);
            if (use_tandem) {
                translate([-ax * 0.5, 0, 0])
                    _section_slice(s_name, EB_RM_TAIL_SPLIT_1P - EB_RM_TANDEM_STRETCH, EB_RM_TAIL_SPLIT_1P, "orange");
            }
            translate([-ax * (use_tandem ? 1.2 : 1.0), 0, 0])
                _section_slice(s_name, tail_x - 120, tail_split, base_c);
        }
    }

    if (process == "master_plug" || side == "part_only") {
        _eb_rm_fairing_positive(
            tandem       = use_tandem,
            draft_deg    = draft_deg,
            shrink_scale = shrink_s,
            cavity_clear = 0.0
        );
    } else if (section == "canopy_buck") {
        _eb_rm_canopy_thermoform_buck(tandem = use_tandem, explode_mm = explode_mm);
    } else if (section == "wheel_plugs") {
        _eb_rm_wheel_well_arch_plugs(explode_mm = explode_mm, clearance = 0.0);
    } else if (!is_undef(tile_220)) {
        t_side = (side == "right") ? "right" : "left";
        _eb_rm_dovetail_tile_220(
            x0           = tile_220[0],
            x1           = tile_220[1],
            z0           = tile_220[2],
            z1           = tile_220[3],
            side         = t_side,
            block_depth  = block_depth,
            orient_print = true
        ) {
            _render_half(t_side);
        }
    } else {
        if (side == "both" || side == "left") {
            translate([0, explode_mm, 0])
                _render_half("left");
        }
        if (side == "both" || side == "right") {
            translate([0, -explode_mm, 0])
                _render_half("right");
        }
        if (section == "all" && with_plugs && side == "both") {
            _eb_rm_wheel_well_arch_plugs(explode_mm = explode_mm * 1.15, clearance = 0.0);
            _eb_rm_canopy_thermoform_buck(tandem = use_tandem, explode_mm = explode_mm * 0.9);
        }
    }
}
