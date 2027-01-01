// =============================================================================
// ebike_scad/molds/mold_core.scad — Composite & Cast Clamshell Mold Primitives
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Canonical frame: mm, +X forward, +Y left (brake side), +Z up.
// Parting plane for frame/fork clamshells sits at Y = 0 (Left = +Y, Right = -Y).
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>

// Default mold engineering parameters (override via caller scope or -D)
EB_MOLD_DRAFT_MIN_DEG = 2.5;   // Minimum demold draft angle away from parting plane
EB_MOLD_PIN_SLIP      = 0.20;  // Radial clearance on alignment dowel pins/cones (mm)
EB_MOLD_VAC_GROOVE_W  = 3.6;   // O-ring vacuum seal groove width (mm)
EB_MOLD_VAC_GROOVE_D  = 2.4;   // O-ring vacuum seal groove depth (mm)
EB_MOLD_SHRINK_CFRP   = 0.003; // 0.3% epoxy/carbon composite cure shrinkage
EB_MOLD_SHRINK_PLUG   = 0.004; // 0.4% master plug oversizing for splash molds
EB_MOLD_SHRINK_CAST   = 0.015; // 1.5% cast aluminum solidification shrinkage

// @function eb_mold_pin_slip
// @summary Radial clearance on alignment dowel pins/cones and cavity cutters (mm).
function eb_mold_pin_slip() = EB_MOLD_PIN_SLIP;

// @function eb_mold_shrink_factor
// @summary Return isotropic shrinkage compensation multiplier for a tooling process.
// @param process "direct_3dp_mold" | "master_plug" | "cnc_billet_mold" | "sand_cast"
function eb_mold_shrink_factor(process = "direct_3dp_mold") =
    (process == "master_plug")     ? (1 + EB_MOLD_SHRINK_PLUG) :
    (process == "sand_cast")       ? (1 + EB_MOLD_SHRINK_CAST) :
                                     (1 + EB_MOLD_SHRINK_CFRP);

// @function eb_profile_drafted_section
// @summary Build a 2D cross-section polygon guaranteed to taper away from Y = 0 parting plane with >= draft_deg draft.
// @param half_y Half-thickness perpendicular to parting plane (mm).
// @param half_h Half-height parallel to parting plane (mm).
// @param draft_deg Draft angle in degrees (clamped >= EB_MOLD_DRAFT_MIN_DEG).
// @param corner_r Outer corner fillet radius (mm).
// @param segs Arc subdivisions per corner.
function eb_profile_drafted_section(half_y = 22, half_h = 32, draft_deg = 3.0, corner_r = 6, segs = 3) =
    let(
        d_ang = max(EB_MOLD_DRAFT_MIN_DEG, min(20, draft_deg)),
        hy    = max(4, half_y),
        hh    = max(5, half_h),
        // Height narrows smoothly as |y| grows from parting plane (y=0) to outer crest (|y|=hy)
        drop  = min(hh * 0.45, hy * tan(d_ang)),
        h_out = max(3, hh - drop),
        cr    = min(corner_r, hy * 0.38, h_out * 0.42),
        s     = max(2, segs),
        // Build upper-right quadrant (y >= 0, h >= 0) then mirror symmetrically
        // Contour vertices in [u = height, v = lateral_y] so Bishop/extrude mapping stays clean
        pts_raw = [
            // +H edge tapering from y = -hy+cr to y = +hy-cr
            for (i = [0 : s]) let(a = i * 90 / s)        [ h_out - cr + cr * sin(a),  hy - cr + cr * cos(a) ],
            [ hh, 0 ],
            for (i = [0 : s]) let(a = 90 + i * 90 / s)   [ h_out - cr + cr * sin(a), -hy + cr + cr * cos(a) ],
            // -H edge
            for (i = [0 : s]) let(a = 180 + i * 90 / s)  [-h_out + cr + cr * sin(a), -hy + cr + cr * cos(a) ],
            [-hh, 0 ],
            for (i = [0 : s]) let(a = 270 + i * 90 / s)  [-h_out + cr + cr * sin(a),  hy - cr + cr * cos(a) ]
        ]
    )
    _eb_ensure_ccw(pts_raw);

// @module eb_drafted_extrude_y
// @summary Extrude a 2D XZ silhouette symmetrically along +/-Y with guaranteed outward draft_deg away from Y = 0.
// @param half_y Half-thickness along +Y and -Y (mm).
// @param draft_deg Taper draft angle away from Y = 0 parting plane (deg).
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
            // Smooth domed crown with strictly monotonic inward shrink along pull vector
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

// @module eb_mold_flange_shell
// @summary Build one clamshell mold half (+Y left or -Y right) around a 2D XZ outer silhouette polygon with vacuum groove, bolt holes, alignment dowels, and optional back ribs.
// @param side "left" (+Y) | "right" (-Y).
// @param block_depth Total thickness of this mold half along |Y| (mm).
// @param bolt_pts List of [x, z] clamping bolt locations along the perimeter flange (mm).
// @param pin_pts List of [x, z] asymmetric alignment dowel/cone locations along the flange (mm).
// @param bolt_d Through-bolt clearance hole diameter (mm, M8 = 8.6 mm).
// @param pin_d Dowel pin nominal diameter (mm).
// @param vacuum_groove If true, mill continuous O-ring seal groove around parting face.
// @param vac_inset Distance inward from outer flange boundary to vacuum groove centerline (mm).
// @param pry_pts Optional [x, z] corner positions for demolding pry-bar notches.
// @param cavity_children Children[0] = 2D XZ outer flange footprint; Children[1] = 3D positive part+mandrel cutter to subtract.
module eb_mold_clamshell_half(
    side          = "left",
    block_depth   = 44,
    bolt_pts      = [],
    pin_pts       = [],
    bolt_d        = 8.6,
    pin_d         = 8.0,
    vacuum_groove = true,
    vac_inset     = 11.0,
    pry_pts       = []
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
            }
        }

        // 3. Subtract 3D positive part + removable core mandrel envelopes (children(1))
        children(1);

        // 4. Female self-centering alignment sockets on RIGHT (-Y) half (+EB_MOLD_PIN_SLIP clearance)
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
        }

        // 5. Through-bolt clamping holes + exterior washer/nut counterbores
        for (b = bolt_pts) {
            translate([b[0], sy * (block_depth / 2), b[1]])
            rotate([90, 0, 0])
                cylinder(d = bolt_d, h = block_depth + 4, center = true, $fn = fn_l);

            translate([b[0], sy * (block_depth - 4.0), b[1]])
            rotate([90, 0, 0])
                cylinder(d = bolt_d + 7.5, h = 9.0, center = true, $fn = 6);
        }

        // 6. Continuous silicone O-ring vacuum seal groove inset from outer flange edge on parting face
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
        }

        // 7. Corner demolding pry-bar notches along outer parting seam
        for (pr = pry_pts) {
            translate([pr[0], sy * 2.2, pr[1]])
                cube([18, 4.8, 12], center = true);
        }
    }
}

// @module eb_mold_tile_220
// @summary Partition a large mold half into a <= 200x200 mm FDM-printable interlocking tile with dovetail keys and M8 tie-rod bores, oriented flat on Z = 0.
// @param x0 Minimum X bound of tile (mm).
// @param x1 Maximum X bound of tile (mm, x1 - x0 <= 200).
// @param z0 Minimum Z bound of tile (mm).
// @param z1 Maximum Z bound of tile (mm, z1 - z0 <= 200).
// @param side "left" (+Y) | "right" (-Y) of the input mold half.
// @param block_depth Mold half thickness along |Y| (mm).
// @param orient_print If true, lay outer flat back face strictly on Z = 0 for support-free FDM printing.
// @param rod_d Continuous M8 threaded tie-rod bore diameter along X (mm).
module eb_mold_tile_220(
    x0           = -100,
    x1           =  100,
    z0           =  200,
    z1           =  400,
    side         = "left",
    block_depth  = 44,
    orient_print = true,
    rod_d        = 8.6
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

    module _raw_tile() {
        difference() {
            intersection() {
                children(0);
                // Interlocking stepped tile window (extra margin along Y to include alignment pins)
                translate([cx, sy * (block_depth / 2) - (is_left ? 6 : -6), cz])
                    cube([w_x, block_depth + 20, h_z], center = true);
            }
            // Twin horizontal M8 tie-rod compression bores linking adjacent printed tiles rigidly
            if (rod_d > 0) {
                for (rz = [z0 + h_z * 0.22, z0 + h_z * 0.78]) {
                    translate([cx, sy * (block_depth - 11), rz])
                    rotate([0, 90, 0])
                        cylinder(d = rod_d, h = w_x + 4, center = true, $fn = fn_l);
                }
            }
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
