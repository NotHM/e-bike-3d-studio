// =============================================================================
// ebike_scad/molds/mold_core.scad — Composite & Cast Clamshell Mold Primitives
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Canonical frame: mm, +X forward, +Y left (brake side), +Z up.
// Parting plane for frame/fork clamshells sits at Y = 0 (Left = +Y, Right = -Y).
//
// Sparky v3 Shop-Floor Composite Tooling DFM Standard:
//   - Minimum demold draft angle >= 3.0 deg (>= 4.0 deg for direct FDM molds).
//   - 5-zone perimeter flange (outward from cavity):
//       0..6 mm   pinch-off flash land
//       6..14 mm  continuous resin catch moat (3.0 x 2.5 mm)
//       14..22 mm inboard silicone O-ring vacuum seal groove (3.6 x 2.4 mm)
//       22..44 mm outboard M8 clamp bolts + asymmetric tapered H7/g6 dowels
//       44..58 mm smooth vacuum-bagging runout skirt
//   - Stepped parting plane jogs (parting_step_pts) with exact 0.20 mm slip.
//   - Interlocking 15-deg trapezoidal X/Z dovetail 220x220 mm FDM tiles with
//     orthogonal X + Z M8 tie-rod compression bores and embossed witness marks.
//   - Dedicated silicone bladder inflation stems & lost-foam washout ports.
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>

// Default mold engineering parameters (override via caller scope or -D)
EB_MOLD_DRAFT_MIN_DEG   = 3.0;   // Absolute minimum demold draft angle away from parting plane (deg)
EB_MOLD_DRAFT_FDM_DEG   = 4.0;   // Recommended draft for direct FDM-printed molds (layer-line release)
EB_MOLD_PIN_SLIP        = 0.20;  // Radial clearance on alignment dowel pins/cones & stepped jogs (mm)
EB_MOLD_FLANGE_TOTAL_W  = 58.0;  // Full 5-zone composite perimeter flange width (mm)
EB_MOLD_MOAT_W          = 3.0;   // Resin catch moat groove width (mm)
EB_MOLD_MOAT_D          = 2.5;   // Resin catch moat groove depth (mm)
EB_MOLD_VAC_GROOVE_W    = 3.6;   // O-ring vacuum seal groove width (mm)
EB_MOLD_VAC_GROOVE_D    = 2.4;   // O-ring vacuum seal groove depth (mm)
EB_MOLD_DOVETAIL_W      = 14.0;  // Interlocking FDM tile dovetail base neck width (mm)
EB_MOLD_DOVETAIL_D      = 8.0;   // Interlocking FDM tile dovetail protrusion depth (mm, 200+8 <= 220)
EB_MOLD_DOVETAIL_ANG    = 15.0;  // Trapezoidal dovetail flank angle (deg)
EB_MOLD_DOVETAIL_SLIP   = 0.25;  // FDM dovetail assembly clearance (mm)
EB_MOLD_SHRINK_CFRP     = 0.003; // 0.3% epoxy/carbon composite cure shrinkage
EB_MOLD_SHRINK_PLUG     = 0.004; // 0.4% master plug oversizing for splash molds
EB_MOLD_SHRINK_CAST     = 0.015; // 1.5% cast aluminum solidification shrinkage

// @function eb_mold_pin_slip
// @summary Radial clearance on alignment dowel pins/cones and cavity cutters (mm).
function eb_mold_pin_slip() = EB_MOLD_PIN_SLIP;

// @function eb_mold_flange_w
// @summary Full 5-zone composite perimeter flange width (mm).
function eb_mold_flange_w() = EB_MOLD_FLANGE_TOTAL_W;

// @function eb_mold_vac_groove_w
// @summary Primary O-ring vacuum seal groove width (mm).
function eb_mold_vac_groove_w() = EB_MOLD_VAC_GROOVE_W;

// @function eb_mold_shrink_factor
// @summary Return isotropic shrinkage compensation multiplier for a tooling process.
// @param process "direct_3dp_mold" | "master_plug" | "cnc_billet_mold" | "sand_cast"
function eb_mold_shrink_factor(process = "direct_3dp_mold") =
    (process == "master_plug")     ? (1 + EB_MOLD_SHRINK_PLUG) :
    (process == "sand_cast")       ? (1 + EB_MOLD_SHRINK_CAST) :
                                     (1 + EB_MOLD_SHRINK_CFRP);

// @function eb_mold_material_spec
// @summary Return 4-tier tooling material properties: [label, min_draft_deg, max_cure_c, shrink_factor, pull_life].
// @param tier "petg_t1" | "pa12cf_t2" | "cfrp_splash_t3" | "billet_7075_t4"
function eb_mold_material_spec(tier = "pa12cf_t2") =
    (tier == "petg_t1")        ? ["PETG / ABS-GF Direct FDM",        4.5,  50, 1.003,    3] :
    (tier == "cfrp_splash_t3") ? ["PU Tooling Board + CFRP Splash",  3.5, 160, 1.003,  250] :
    (tier == "billet_7075_t4") ? ["CNC 7075-T6 Billet Matched Die",  3.0, 200, 1.003, 5000] :
                                 ["PA12-CF / PC-CF Heated FDM",      4.0, 130, 1.003,   20];

// @function eb_profile_drafted_section
// @summary Build a 2D cross-section polygon guaranteed to taper away from Y = 0 parting plane with >= draft_deg draft.
// @param half_y Half-thickness perpendicular to parting plane (mm).
// @param half_h Half-height parallel to parting plane (mm).
// @param draft_deg Draft angle in degrees (clamped >= EB_MOLD_DRAFT_MIN_DEG = 3.0 deg).
// @param corner_r Outer corner fillet radius (mm).
// @param segs Arc subdivisions per corner.
function eb_profile_drafted_section(half_y = 22, half_h = 32, draft_deg = 3.5, corner_r = 6, segs = 3) =
    let(
        d_ang = max(EB_MOLD_DRAFT_MIN_DEG, min(20, draft_deg)),
        hy    = max(4, half_y),
        hh    = max(5, half_h),
        drop  = min(hh * 0.45, hy * tan(d_ang)),
        h_out = max(3, hh - drop),
        cr    = min(corner_r, hy * 0.38, h_out * 0.42),
        s     = max(2, segs),
        pts_raw = [
            for (i = [0 : s]) let(a = i * 90 / s)        [ h_out - cr + cr * sin(a),  hy - cr + cr * cos(a) ],
            [ hh, 0 ],
            for (i = [0 : s]) let(a = 90 + i * 90 / s)   [ h_out - cr + cr * sin(a), -hy + cr + cr * cos(a) ],
            for (i = [0 : s]) let(a = 180 + i * 90 / s)  [-h_out + cr + cr * sin(a), -hy + cr + cr * cos(a) ],
            [-hh, 0 ],
            for (i = [0 : s]) let(a = 270 + i * 90 / s)  [-h_out + cr + cr * sin(a),  hy - cr + cr * cos(a) ]
        ]
    )
    _eb_ensure_ccw(pts_raw);

// @module eb_drafted_extrude_y
// @summary Extrude a 2D XZ silhouette symmetrically along +/-Y with guaranteed outward draft_deg >= 3.0 deg away from Y = 0.
// @param half_y Half-thickness along +Y and -Y (mm).
// @param draft_deg Taper draft angle away from Y = 0 parting plane (deg, clamped >= 3.0).
// @param steps Loft steps per side (1 = crisp planar bevel, 3 = smooth crowned face).
module eb_drafted_extrude_y(half_y = 24, draft_deg = 3.5, steps = 1) {
    d_ang = max(EB_MOLD_DRAFT_MIN_DEG, min(25, draft_deg));
    delta = half_y * tan(d_ang);
    for (s = [-1, 1]) {
        // rotate([90,0,0]) maps (x, y_2d, z_ext) -> (x, -z_ext, +y_2d), keeping +Z upright on BOTH halves!
        mirror([0, s > 0 ? 1 : 0, 0])
        rotate([90, 0, 0])
        if (steps <= 1) {
            hull() {
                linear_extrude(height = 0.05)
                    children();
                translate([0, 0, half_y - 0.05])
                linear_extrude(height = 0.05)
                    offset(delta = -delta)
                        children();
            }
        } else {
            for (k = [0 : steps - 1]) {
                t0 = k / steps;
                t1 = (k + 1) / steps;
                d0 = delta * pow(t0, 1.35);
                d1 = delta * pow(t1, 1.35);
                hull() {
                    translate([0, 0, t0 * half_y])
                    linear_extrude(height = 0.05)
                        offset(delta = -d0)
                            children();
                    translate([0, 0, t1 * half_y - 0.05])
                    linear_extrude(height = 0.05)
                        offset(delta = -d1)
                            children();
                }
            }
        }
    }
}

// @module eb_mold_bladder_port
// @summary Dedicated high-pressure (6-8 bar) AN-4 / Schrader silicone bladder inflation & bleed port boss/cutter.
// @param pos [x, y, z] port base coordinate (mm).
// @param axis_rot Euler [rx, ry, rz] orientation of port axis (deg).
// @param stem_d Inner inflation stem bore diameter (mm).
// @param collar_d Outer O-ring seal retention collar diameter (mm).
// @param length Total port protrusion length (mm).
// @param clearance Radial cutter expansion when subtracting from mold halves (mm).
module eb_mold_bladder_port(
    pos       = [0, 0, 0],
    axis_rot  = [0, 0, 0],
    stem_d    = 14.0,
    collar_d  = 26.0,
    length    = 46.0,
    clearance = 0.0
) {
    fn_m = eb_fn("med");
    c    = clearance;
    eb_color("orange")
    translate(pos)
    rotate(axis_rot) {
        cylinder(d = stem_d + 2 * c, h = length + 2 * c, center = true, $fn = fn_m);
        translate([0, 0, length * 0.28])
            cylinder(d = collar_d + 2 * c, h = 10.0 + 2 * c, center = true, $fn = fn_m);
    }
}

// @module eb_mold_washout_port
// @summary Lowest-datum soluble salt-core / lost-foam / wax washout extraction port boss/cutter.
// @param pos [x, y, z] port center coordinate (mm).
// @param axis_rot Euler [rx, ry, rz] orientation (deg).
// @param port_d Extraction bore diameter (mm, 28..36 typical).
// @param flange_d Retention shoulder flange diameter (mm).
// @param length Port barrel length (mm).
// @param clearance Radial cutter expansion when subtracting from mold halves (mm).
module eb_mold_washout_port(
    pos       = [0, 0, 0],
    axis_rot  = [0, 0, 0],
    port_d    = 30.0,
    flange_d  = 46.0,
    length    = 42.0,
    clearance = 0.0
) {
    fn_m = eb_fn("med");
    c    = clearance;
    eb_color("brass")
    translate(pos)
    rotate(axis_rot) {
        cylinder(d = port_d + 2 * c, h = length + 2 * c, center = true, $fn = fn_m);
        translate([0, 0, -length * 0.22])
            cylinder(d = flange_d + 2 * c, h = 8.0 + 2 * c, center = true, $fn = fn_m);
    }
}

// Internal helper: tapered stepped parting-plane jog block (4 deg draft, zero undercut)
module _eb_parting_step_prism(w_x = 80, h_z = 40, depth_y = 10, expand = 0.0) {
    d_off = depth_y * tan(4.0);
    hull() {
        translate([0, 0.25, 0])
            cube([w_x + 2 * expand, 0.5, h_z + 2 * expand], center = true);
        translate([0, -(depth_y + expand), 0])
            cube([max(6, w_x - 2 * d_off) + 2 * expand, 0.5, max(6, h_z - 2 * d_off) + 2 * expand], center = true);
    }
}

// @module eb_mold_clamshell_half
// @summary Build one clamshell mold half (+Y left or -Y right) around a 2D XZ outer silhouette with 5-zone flange (catch moat, inboard O-ring seal groove, outboard M8 bolts & asymmetric tapered dowels, pry notches), plus optional stepped parting jogs.
// @param side "left" (+Y) | "right" (-Y).
// @param block_depth Total thickness of this mold half along |Y| (mm).
// @param bolt_pts List of [x, z] clamping bolt locations strictly outboard of the vacuum groove (mm).
// @param pin_pts List of [x, z] asymmetric alignment dowel/cone locations along the bolt circle (mm).
// @param bolt_d Through-bolt clearance hole diameter (mm, M8 = 8.6 mm).
// @param pin_d Dowel pin nominal diameter (mm).
// @param vacuum_groove If true, mill continuous O-ring seal groove around parting face.
// @param vac_inset Distance inward from outer flange boundary to vacuum groove centerline (mm).
// @param moat_inset Distance inward from outer flange boundary to resin catch moat centerline (mm; 0 disables).
// @param pry_pts Optional [x, z] corner positions for demolding pry-bar notches.
// @param parting_step_pts Optional list of [x, z, depth_y, w_x, h_z] stepped parting jog ledges (male on left, slip-cleared female on right).
// @param cavity_children Children[0] = 2D XZ outer flange footprint; Children[1] = 3D positive part+mandrel cutter to subtract.
module eb_mold_clamshell_half(
    side             = "left",
    block_depth      = 44,
    bolt_pts         = [],
    pin_pts          = [],
    bolt_d           = 8.6,
    pin_d            = 8.0,
    vacuum_groove    = true,
    vac_inset        = 11.0,
    moat_inset       = 0.0,
    pry_pts          = [],
    parting_step_pts = []
) {
    eb_assert_wall(block_depth, "eb_mold_clamshell_half depth");
    is_left = (side == "left");
    sy      = is_left ? 1 : -1;
    fn_l    = eb_fn("low");
    fn_m    = eb_fn("med");

    // Mold solid spans Y in [0, block_depth] (left) or [-block_depth, 0] (right), keeping +Z upright!
    difference() {
        union() {
            // 1. Main sculpted mold half body extruded from children(0) 2D XZ silhouette
            mirror([0, is_left ? 1 : 0, 0])
            rotate([90, 0, 0])
            linear_extrude(height = block_depth, convexity = 8)
                children(0);

            // 2. Self-centering tapered male alignment cones on LEFT (+Y) half protruding into RIGHT (-Y)
            //    (with EB_MOLD_PIN_SLIP clearance carved on right half -> 0.000 mm^3 overlap!)
            if (is_left) {
                for (p = pin_pts) {
                    translate([p[0], 0.01, p[1]])
                    rotate([90, 0, 0])
                        cylinder(d1 = pin_d + 2.4, d2 = pin_d - 0.8, h = 9.0, $fn = fn_m);
                }
                // Stepped parting-plane male registration ledges on LEFT (+Y) half
                for (st = parting_step_pts) {
                    translate([st[0], 0, st[1]])
                        _eb_parting_step_prism(w_x = st[3], h_z = st[4], depth_y = st[2], expand = 0.0);
                }
            }
        }

        // 3. Subtract 3D positive part + removable core mandrel envelopes (children(1))
        children(1);

        // 4. Female self-centering alignment sockets + stepped parting pockets on RIGHT (-Y) half (+EB_MOLD_PIN_SLIP)
        if (!is_left) {
            for (p = pin_pts) {
                translate([p[0], 0.5, p[1]])
                rotate([90, 0, 0])
                    cylinder(
                        d1 = pin_d + 2.4 + EB_MOLD_PIN_SLIP * 2,
                        d2 = pin_d - 0.8 + EB_MOLD_PIN_SLIP * 2,
                        h  = 9.8,
                        $fn = fn_m
                    );
            }
            for (st = parting_step_pts) {
                translate([st[0], 0.4, st[1]])
                    _eb_parting_step_prism(
                        w_x     = st[3],
                        h_z     = st[4],
                        depth_y = st[2] + 0.5,
                        expand  = EB_MOLD_PIN_SLIP
                    );
            }
        }

        // 5. Through-bolt clamping holes + exterior washer/nut counterbores (strictly outboard of O-ring)
        for (b = bolt_pts) {
            translate([b[0], sy * (block_depth / 2), b[1]])
            rotate([90, 0, 0])
                cylinder(d = bolt_d, h = block_depth + 4, center = true, $fn = fn_l);

            translate([b[0], sy * (block_depth - 4.0), b[1]])
            rotate([90, 0, 0])
                cylinder(d = bolt_d + 7.5, h = 9.0, center = true, $fn = 6);
        }

        // 6. Continuous silicone O-ring vacuum seal groove (strictly inboard of bolt circle on 58mm flanges)
        if (vacuum_groove) {
            mirror([0, is_left ? 1 : 0, 0])
            rotate([90, 0, 0])
            translate([0, 0, -0.2])
            linear_extrude(height = EB_MOLD_VAC_GROOVE_D + 0.2, convexity = 6)
                difference() {
                    offset(delta = -(vac_inset - EB_MOLD_VAC_GROOVE_W / 2))
                        children(0);
                    offset(delta = -(vac_inset + EB_MOLD_VAC_GROOVE_W / 2))
                        children(0);
                }

            // Optional resin catch moat strictly inboard of the O-ring groove
            if (moat_inset > vac_inset + 4.0) {
                mirror([0, is_left ? 1 : 0, 0])
                rotate([90, 0, 0])
                translate([0, 0, -0.2])
                linear_extrude(height = EB_MOLD_MOAT_D + 0.2, convexity = 6)
                    difference() {
                        offset(delta = -(moat_inset - EB_MOLD_MOAT_W / 2))
                            children(0);
                        offset(delta = -(moat_inset + EB_MOLD_MOAT_W / 2))
                            children(0);
                    }
            }
        }

        // 7. Corner demolding pry-bar notches along outer parting seam
        for (pr = pry_pts) {
            translate([pr[0], sy * 2.2, pr[1]])
                cube([18, 4.8, 12], center = true);
        }
    }
}

// Internal 2D trapezoidal dovetail profile extending along +u from u = 0..depth
module _eb_dovetail_2d(base_w = EB_MOLD_DOVETAIL_W, depth = EB_MOLD_DOVETAIL_D, ang = EB_MOLD_DOVETAIL_ANG, clear = 0.0) {
    hw0 = base_w / 2 + clear;
    hw1 = hw0 + depth * tan(ang);
    polygon([
        [-0.8,           -hw0],
        [ depth + clear, -hw1],
        [ depth + clear,  hw1],
        [-0.8,            hw0]
    ]);
}

// @module eb_mold_tile_220
// @summary Partition a large mold half into a <= 210x210 mm FDM-printable interlocking tile with 15-deg X/Z trapezoidal dovetails, orthogonal X+Z M8 tie-rod bores, and back-face index notches, oriented flat on Z = 0.
// @param x0 Minimum X bound of tile (mm).
// @param x1 Maximum X bound of tile (mm, x1 - x0 <= 200).
// @param z0 Minimum Z bound of tile (mm).
// @param z1 Maximum Z bound of tile (mm, z1 - z0 <= 200).
// @param side "left" (+Y) | "right" (-Y) of the input mold half.
// @param block_depth Mold half thickness along |Y| (mm).
// @param orient_print If true, lay outer flat back face strictly on Z = 0 for support-free FDM printing.
// @param rod_d Continuous M8 threaded tie-rod bore diameter along X & Z (mm).
// @param dovetails If true, generate interlocking 15-deg male (+X/+Z) & female (-X/-Z) dovetail shear keys.
module eb_mold_tile_220(
    x0           = -100,
    x1           =  100,
    z0           =  200,
    z1           =  400,
    side         = "left",
    block_depth  = 44,
    orient_print = true,
    rod_d        = 8.6,
    dovetails    = true
) {
    w_x = x1 - x0;
    h_z = z1 - z0;
    assert(w_x > 10 && w_x <= 210, str("eb_mold_tile_220: tile X span ", w_x, " exceeds 210 mm FDM limit"));
    assert(h_z > 10 && h_z <= 210, str("eb_mold_tile_220: tile Z span ", h_z, " exceeds 210 mm FDM limit"));

    is_left = (side == "left");
    sy      = is_left ? 1 : -1;
    cx      = (x0 + x1) / 2;
    cz      = (z0 + z1) / 2;
    fn_l    = eb_fn("low");
    dt_h    = max(8, block_depth * 0.42);
    dt_yc   = sy * (block_depth * 0.58);

    module _raw_tile() {
        difference() {
            union() {
                intersection() {
                    children(0);
                    // Main tile body window (extra margin along Y to retain alignment pins)
                    translate([cx, sy * (block_depth / 2) - (is_left ? 6 : -6), cz])
                        cube([w_x, block_depth + 20, h_z], center = true);
                }

                // Interlocking male 15-deg dovetail keys on +X and +Z faces (masked by shifted mold so ZERO floating islands!)
                if (dovetails && w_x <= 202 && h_z <= 202) {
                    // +X male dovetails (2 stations along Z)
                    intersection() {
                        translate([EB_MOLD_DOVETAIL_D + 0.5, 0, 0]) children(0);
                        union() {
                            for (tz = [z0 + h_z * 0.34, z0 + h_z * 0.66]) {
                                translate([x1, dt_yc, tz])
                                rotate([90, 0, 0])
                                linear_extrude(height = dt_h, center = true)
                                    _eb_dovetail_2d(clear = 0.0);
                            }
                        }
                    }
                    // +Z male dovetails (2 stations along X)
                    intersection() {
                        translate([0, 0, EB_MOLD_DOVETAIL_D + 0.5]) children(0);
                        union() {
                            for (tx = [x0 + w_x * 0.34, x0 + w_x * 0.66]) {
                                translate([tx, dt_yc, z1])
                                rotate([90, 0, 90])
                                linear_extrude(height = dt_h, center = true)
                                    _eb_dovetail_2d(clear = 0.0);
                            }
                        }
                    }
                }
            }

            // Matching female 15-deg dovetail sockets on -X and -Z faces (+0.25 mm FDM slip clearance)
            if (dovetails && w_x <= 202 && h_z <= 202) {
                for (tz = [z0 + h_z * 0.34, z0 + h_z * 0.66]) {
                    translate([x0 - 0.1, dt_yc, tz])
                    rotate([90, 0, 0])
                    linear_extrude(height = dt_h + EB_MOLD_DOVETAIL_SLIP * 2, center = true)
                        _eb_dovetail_2d(clear = EB_MOLD_DOVETAIL_SLIP);
                }
                for (tx = [x0 + w_x * 0.34, x0 + w_x * 0.66]) {
                    translate([tx, dt_yc, z0 - 0.1])
                    rotate([90, 0, 90])
                    linear_extrude(height = dt_h + EB_MOLD_DOVETAIL_SLIP * 2, center = true)
                        _eb_dovetail_2d(clear = EB_MOLD_DOVETAIL_SLIP);
                }
            }

            // Twin orthogonal M8 tie-rod compression bores (X-axis at back -10mm, Z-axis at back -21mm)
            if (rod_d > 0) {
                for (rz = [z0 + h_z * 0.22, z0 + h_z * 0.78]) {
                    translate([cx, sy * (block_depth - 10.0), rz])
                    rotate([0, 90, 0])
                        cylinder(d = rod_d, h = w_x + 24, center = true, $fn = fn_l);
                }
                if (block_depth >= 36) {
                    for (rx = [x0 + w_x * 0.22, x0 + w_x * 0.78]) {
                        translate([rx, sy * (block_depth - 21.0), cz])
                            cylinder(d = rod_d, h = h_z + 24, center = true, $fn = fn_l);
                    }
                }
            }

            // Subtle back-face tile alignment witness chevron (0.8 mm recess, zero font dependencies)
            translate([cx, sy * (block_depth - 0.35), cz])
                cube([14, 1.0, 2.2], center = true);
            translate([cx + 4, sy * (block_depth - 0.35), cz + 3])
                cube([2.2, 1.0, 8.0], center = true);
        }
    }

    if (orient_print) {
        // Rotate outer flat back face (Y = +/-block_depth) squarely onto build plate Z = 0.000
        translate([0, 0, block_depth])
        rotate([is_left ? -90 : 90, 0, 0])
        translate([-cx, 0, -cz])
            _raw_tile() children(0);
    } else {
        _raw_tile() children(0);
    }
}
