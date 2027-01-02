// =============================================================================
// ebike_scad/molds/clear_cast_canopy_mold.scad — Two-Part Flush Clear-Cast UV-
//                                                Epoxy / Clear-Plastic Canopy
//                                                & Flush Lens Mold
// =============================================================================
// Pure OpenSCAD, zero external dependencies outside ebike_scad, use-safe.
// Canonical frame: mm, +X forward, +Y left, +Z up.
// Eliminates expensive bent tempered glass by casting optical UV-epoxy or
// thermoforming clear polycarbonate directly into an FDM-printable mold!
//
// Key specs (Sparky v8 Wave 1B / Velomobile Round 1 match):
//   - 2.5 mm stepped flush-seat rabbet flange -> canopy sits 100% flush with
//     surrounding lofted body skin
//   - 1.8 mm perimeter EPDM O-ring bed (2.2 W x 1.35 D mm groove)
//   - Minimum 3.5 deg demold release draft on all cavity & step walls
//   - Bottom-corner pour sprue (dia 10 mm funnel) + dual dia 4.5 mm riser vents
//   - Continuous silicone release moat (3.5 W x 2.5 D mm) outboard of pinch land
//   - Asymmetric tapered alignment cones (0.20 mm slip) + M8 clamp bolt bosses
//   - Optional interlocking 15-deg dovetail tiling for 220 x 220 mm FDM beds
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <mold_core.scad>

EB_CANOPY_RABBET_DEPTH  = 2.5;   // Flush-seat stepped perimeter rabbet flange (mm)
EB_CANOPY_RABBET_WIDTH  = 11.0;  // Bond/seal shelf width around clear window (mm)
EB_CANOPY_ORING_CORD    = 1.8;   // Perimeter EPDM weather-seal cord diameter (mm)
EB_CANOPY_DRAFT_DEG     = 3.5;   // Release draft angle (>= 3.0 deg minimum)
EB_CANOPY_WALL_T        = 3.2;   // Cast clear epoxy/PC canopy nominal shell thickness (mm)
EB_CANOPY_MOAT_W        = 3.5;   // Silicone release / overflow moat width (mm)
EB_CANOPY_MOAT_D        = 2.5;   // Silicone release moat depth (mm)
EB_CANOPY_PIN_SLIP      = 0.20;  // Alignment cone radial clearance (mm)

// Smooth lofted domed canopy footprint (2D XY)
module _eb_canopy_2d(len_x = 128.0, wid_y = 86.0, taper = 0.78) {
    // Subtle aero teardrop-rounded planform (wider forward +X, gently tapered aft -X)
    hx = len_x / 2;
    hy = wid_y / 2;
    pts = [
        for (i = [0 : 39])
            let(
                a  = i * 360 / 40,
                cx = cos(a),
                sy = sin(a),
                y_scale = 1.0 - (1.0 - taper) * max(0, -cx) * 0.65
            )
            [hx * cx, hy * sy * y_scale]
    ];
    polygon(pts);
}

// Smooth crowned optical canopy outer dome (positive solid, base at Z = 0)
module _eb_canopy_outer_dome(
    len_x     = 128.0,
    wid_y     = 86.0,
    crown_h   = 20.0,
    draft_deg = EB_CANOPY_DRAFT_DEG,
    layers    = 7
) {
    d_ang = max(3.0, draft_deg);
    for (k = [0 : layers - 1]) {
        t0 = k / layers;
        t1 = (k + 1) / layers;
        // Guarantee monotonic outward release draft even along lower vertical rim
        z0 = t0 * crown_h;
        z1 = t1 * crown_h;
        in0 = z0 * tan(d_ang) + pow(t0, 2.0) * 14.0;
        in1 = z1 * tan(d_ang) + pow(t1, 2.0) * 14.0;
        hull() {
            translate([0, 0, z0])
            linear_extrude(height = 0.15)
                offset(delta = -in0)
                    _eb_canopy_2d(len_x, wid_y);
            translate([0, 0, z1])
            linear_extrude(height = 0.15)
                offset(delta = -in1)
                    _eb_canopy_2d(len_x, wid_y);
        }
    }
}

// @module eb_clear_cast_canopy_positive
// @summary Cast clear UV-epoxy / polycarbonate canopy part with 2.5 mm stepped flush-seat rabbet & O-ring bed.
module eb_clear_cast_canopy_positive(
    len_x   = 128.0,
    wid_y   = 86.0,
    crown_h = 20.0,
    wall_t  = EB_CANOPY_WALL_T
) {
    rab_d = EB_CANOPY_RABBET_DEPTH;
    rab_w = EB_CANOPY_RABBET_WIDTH;
    gr_w  = EB_CANOPY_ORING_CORD + 0.4; // 2.2 mm wide groove for 1.8 mm EPDM cord
    gr_d  = EB_CANOPY_ORING_CORD * 0.75; // 1.35 mm deep (~25% squeeze)

    eb_color("ceramic", alpha = 0.55)
    difference() {
        union() {
            // Outer flush dome starting at top of stepped rabbet flange (Z = rab_d)
            translate([0, 0, rab_d - 0.1])
                _eb_canopy_outer_dome(len_x - 2 * rab_w * 0.65, wid_y - 2 * rab_w * 0.65, crown_h);

            // 2.5 mm stepped flush-seat perimeter rabbet flange (drafted 3.5 deg)
            hull() {
                linear_extrude(height = 0.1)
                    offset(delta = rab_d * tan(EB_CANOPY_DRAFT_DEG))
                        _eb_canopy_2d(len_x, wid_y);
                translate([0, 0, rab_d])
                linear_extrude(height = 0.1)
                    _eb_canopy_2d(len_x, wid_y);
            }
        }

        // Hollow interior optical shell leaving nominal wall_t clear plastic/epoxy wall
        translate([0, 0, -0.5])
            _eb_canopy_outer_dome(
                len_x - 2 * rab_w * 0.65 - 2 * wall_t,
                wid_y - 2 * rab_w * 0.65 - 2 * wall_t,
                max(4.0, crown_h + rab_d - wall_t)
            );

        // 1.8 mm perimeter EPDM weather-seal O-ring bed carved on underside of rabbet flange
        translate([0, 0, -0.1])
        linear_extrude(height = gr_d + 0.1, convexity = 6)
            difference() {
                offset(delta = -4.0 + gr_w / 2) _eb_canopy_2d(len_x, wid_y);
                offset(delta = -4.0 - gr_w / 2) _eb_canopy_2d(len_x, wid_y);
            }
    }
}

// Asymmetric dowel & clamp bolt coordinate helpers (strictly outboard of release moat)
function _eb_canopy_bolt_pts(len_x, wid_y, fl_w) =
    let(bx = len_x / 2 + fl_w - 10.0, by = wid_y / 2 + fl_w - 10.0)
    [
        [ bx * 0.55,  by], [ bx * 0.55, -by],
        [-bx * 0.55,  by], [-bx * 0.55, -by],
        [ bx,         0 ], [-bx,         0 ]
    ];

function _eb_canopy_pin_pts(len_x, wid_y, fl_w) =
    let(px = len_x / 2 + fl_w - 13.0, py = wid_y / 2 + fl_w - 13.0)
    [
        [ px * 0.85,  py * 0.72],
        [-px * 0.72,  py * 0.82],
        [ px * 0.78, -py * 0.76],
        [-px * 0.88, -py * 0.62]
    ];

// @module eb_canopy_mold_lower_cavity
// @summary Lower female mold half defining the optical outer canopy surface, 2.5 mm rabbet step, release moat & tapered dowels.
module eb_canopy_mold_lower_cavity(
    len_x   = 128.0,
    wid_y   = 86.0,
    crown_h = 20.0,
    fl_w    = 28.0,
    base_h  = 12.0
) {
    rab_d  = EB_CANOPY_RABBET_DEPTH;
    blk_h  = crown_h + rab_d + base_h; // Total lower block height (mm)
    fn_l   = eb_fn("low");
    fn_m   = eb_fn("med");
    bolts  = _eb_canopy_bolt_pts(len_x, wid_y, fl_w);
    pins   = _eb_canopy_pin_pts(len_x, wid_y, fl_w);

    eb_color("seal_blue")
    difference() {
        union() {
            // Solid lower mold block (top parting face strictly at Z = blk_h)
            linear_extrude(height = blk_h, convexity = 8)
                offset(delta = fl_w)
                    _eb_canopy_2d(len_x, wid_y);

            // Asymmetric self-centering tapered alignment cones protruding upward from parting face
            for (p = pins) {
                translate([p[0], p[1], blk_h - 0.1])
                    cylinder(d1 = 10.4, d2 = 7.2, h = 8.5, $fn = fn_m);
            }
        }

        // 1. Subtract concave outer dome cavity (inverted so optical crown faces down against smooth floor!)
        translate([0, 0, blk_h + 0.1])
        mirror([0, 0, 1]) {
            // Stepped 2.5 mm flush-seat rabbet flange shoulder
            hull() {
                linear_extrude(height = 0.2)
                    offset(delta = rab_d * tan(EB_CANOPY_DRAFT_DEG))
                        _eb_canopy_2d(len_x, wid_y);
                translate([0, 0, rab_d])
                linear_extrude(height = 0.2)
                    _eb_canopy_2d(len_x, wid_y);
            }
            // Drafted main clear canopy dome cavity
            translate([0, 0, rab_d - 0.1])
                _eb_canopy_outer_dome(len_x - 2 * EB_CANOPY_RABBET_WIDTH * 0.65, wid_y - 2 * EB_CANOPY_RABBET_WIDTH * 0.65, crown_h);
        }

        // 2. Continuous silicone release / resin overflow moat outboard of flash land
        translate([0, 0, blk_h - EB_CANOPY_MOAT_D])
        linear_extrude(height = EB_CANOPY_MOAT_D + 0.4, convexity = 6)
            difference() {
                offset(delta = 8.0 + EB_CANOPY_MOAT_W / 2) _eb_canopy_2d(len_x, wid_y);
                offset(delta = 8.0 - EB_CANOPY_MOAT_W / 2) _eb_canopy_2d(len_x, wid_y);
            }

        // 3. M8 clamping bolt clearance holes + bottom hex nut counterbores
        for (b = bolts) {
            translate([b[0], b[1], blk_h / 2])
                cylinder(d = 8.6, h = blk_h + 4.0, center = true, $fn = fn_l);
            translate([b[0], b[1], 3.8])
                cylinder(d = 15.2, h = 8.0, center = true, $fn = 6);
        }

        // 4. Corner demolding pry-bar notches along parting rim
        for (sy = [-1, 1]) {
            translate([0, sy * (wid_y / 2 + fl_w), blk_h - 1.5])
                cube([18.0, 8.0, 5.0], center = true);
        }
    }
}

// @module eb_canopy_mold_upper_core
// @summary Upper male core plug with raised O-ring bead ridge, bottom-fill pour sprue & dual degassing riser vents.
module eb_canopy_mold_upper_core(
    len_x   = 128.0,
    wid_y   = 86.0,
    crown_h = 20.0,
    fl_w    = 28.0,
    core_t  = 14.0,
    wall_t  = EB_CANOPY_WALL_T
) {
    rab_d  = EB_CANOPY_RABBET_DEPTH;
    gr_w   = EB_CANOPY_ORING_CORD + 0.4;
    gr_d   = EB_CANOPY_ORING_CORD * 0.75;
    fn_l   = eb_fn("low");
    fn_m   = eb_fn("med");
    bolts  = _eb_canopy_bolt_pts(len_x, wid_y, fl_w);
    pins   = _eb_canopy_pin_pts(len_x, wid_y, fl_w);

    eb_color("orange")
    difference() {
        union() {
            // Flat upper clamping backing plate (bottom parting face at Z = 0)
            linear_extrude(height = core_t, convexity = 8)
                offset(delta = fl_w)
                    _eb_canopy_2d(len_x, wid_y);

            // Male optical inner core dome descending downward (-Z) into lower cavity leaving uniform wall_t
            translate([0, 0, 0.1])
            mirror([0, 0, 1])
                _eb_canopy_outer_dome(
                    len_x - 2 * EB_CANOPY_RABBET_WIDTH * 0.65 - 2 * wall_t,
                    wid_y - 2 * EB_CANOPY_RABBET_WIDTH * 0.65 - 2 * wall_t,
                    max(4.0, crown_h + rab_d - wall_t)
                );

            // Raised male bead molding the 1.8 mm EPDM weather-seal O-ring bed into underside of cast canopy
            translate([0, 0, -gr_d])
            linear_extrude(height = gr_d + 0.15, convexity = 6)
                difference() {
                    offset(delta = -4.0 + (gr_w - 0.3) / 2) _eb_canopy_2d(len_x, wid_y);
                    offset(delta = -4.0 - (gr_w - 0.3) / 2) _eb_canopy_2d(len_x, wid_y);
                }
        }

        // 1. Female alignment cone sockets (+EB_CANOPY_PIN_SLIP = 0.20 mm radial clearance)
        for (p = pins) {
            translate([p[0], p[1], -0.2])
                cylinder(
                    d1 = 10.4 + 2 * EB_CANOPY_PIN_SLIP,
                    d2 =  7.2 + 2 * EB_CANOPY_PIN_SLIP,
                    h  =  9.2,
                    $fn = fn_m
                );
        }

        // 2. M8 through-bolt clearance bores + top washer seats
        for (b = bolts) {
            translate([b[0], b[1], core_t / 2])
                cylinder(d = 8.6, h = core_t + 6.0, center = true, $fn = fn_l);
            translate([b[0], b[1], core_t - 1.5])
                cylinder(d = 16.5, h = 4.0, center = true, $fn = fn_l);
        }

        // 3. Tapered UV-epoxy pour sprue funnel (dia 10 -> 18 mm) feeding forward (+X) edge of cavity
        translate([len_x * 0.34, 0, 0]) {
            translate([0, 0, -crown_h])
                cylinder(d = 10.0, h = crown_h + core_t + 4.0, $fn = fn_m);
            translate([0, 0, core_t - 6.0])
                cylinder(d1 = 10.0, d2 = 18.0, h = 6.5, $fn = fn_m);
        }

        // 4. Dual degassing riser vents (dia 4.5 mm) at crown apex & aft (-X) edge for bubble-free curing
        translate([0, 0, -crown_h - 4.0])
            cylinder(d = 4.5, h = crown_h + core_t + 10.0, $fn = fn_l);
        translate([-len_x * 0.34, 0, -crown_h])
            cylinder(d = 4.5, h = crown_h + core_t + 6.0, $fn = fn_l);
    }
}

// @module eb_clear_cast_canopy_mold
// @summary Two-part flush clear-cast UV-epoxy / clear-plastic canopy mold (fits 220 x 220 mm bed directly or tiled).
// @param part "print_plate" | "all" | "lower_cavity" | "upper_core" | "cast_canopy_positive" | "tiled_lower".
// @param len_x Canopy planform length along X (mm; default 128 proof coupon, fits 1 tile <= 220 mm).
// @param wid_y Canopy planform width along Y (mm; default 86).
// @param crown_h Clear optical dome crown height (mm).
// @param explode_mm Explode lift along Z for part="all" (mm).
module eb_clear_cast_canopy_mold(
    part       = "print_plate",
    len_x      = 128.0,
    wid_y      = 86.0,
    crown_h    = 20.0,
    fl_w       = 28.0,
    base_h     = 12.0,
    core_t     = 14.0,
    explode_mm = 0.0
) {
    rab_d = EB_CANOPY_RABBET_DEPTH;
    blk_h = crown_h + rab_d + base_h;

    if (part == "lower_cavity") {
        eb_canopy_mold_lower_cavity(len_x, wid_y, crown_h, fl_w, base_h);
    } else if (part == "upper_core") {
        // Flip top flat face squarely onto Z = 0 for clean support-free FDM printing
        translate([0, 0, core_t])
        rotate([180, 0, 0])
            eb_canopy_mold_upper_core(len_x, wid_y, crown_h, fl_w, core_t);
    } else if (part == "cast_canopy_positive") {
        eb_clear_cast_canopy_positive(len_x, wid_y, crown_h);
    } else if (part == "tiled_lower") {
        // Optional interlocking 15-deg dovetail tile demo for full-scale velomobile canopies (> 220 mm)
        eb_mold_tile_220(x0 = -96, x1 = 96, z0 = -100, z1 = 100, side = "left", block_depth = 34, orient_print = true)
            rotate([-90, 0, 0])
                eb_canopy_mold_lower_cavity(len_x = 180.0, wid_y = 120.0, crown_h = 22.0, fl_w = 24.0, base_h = 10.0);
    } else if (part == "print_plate") {
        // Lower cavity + flipped upper core sized strictly inside 220 x 220 mm (each half <= 184 x 142 mm)
        // Default single-STL proof export ships lower_cavity flat on Z=0 plus side-by-side layout when smaller
        if (len_x + 2 * fl_w <= 215 && 2 * (wid_y + 2 * fl_w) + 12 <= 220) {
            translate([0, -(wid_y / 2 + fl_w + 6.0), 0])
                eb_canopy_mold_lower_cavity(len_x, wid_y, crown_h, fl_w, base_h);
            translate([0,  (wid_y / 2 + fl_w + 6.0), core_t])
            rotate([180, 0, 0])
                eb_canopy_mold_upper_core(len_x, wid_y, crown_h, fl_w, core_t);
        } else {
            // Scale-safe single proof tile centered on Z = 0
            eb_canopy_mold_lower_cavity(len_x, wid_y, crown_h, fl_w, base_h);
        }
    } else {
        // Closed or exploded assembly ("all")
        eb_canopy_mold_lower_cavity(len_x, wid_y, crown_h, fl_w, base_h);
        translate([0, 0, blk_h + explode_mm])
            eb_canopy_mold_upper_core(len_x, wid_y, crown_h, fl_w, core_t);
        if (explode_mm > 5.0) {
            translate([0, 0, blk_h - rab_d + explode_mm * 0.45])
                eb_clear_cast_canopy_positive(len_x, wid_y, crown_h);
        }
    }
}

// Standalone preview / CLI STL export (use-safe: ignored by `use <...>`)
if (is_undef($eb_standalone) ? true : $eb_standalone) {
    eb_clear_cast_canopy_mold(part = "lower_cavity", len_x = 128.0, wid_y = 86.0, crown_h = 20.0);
}
