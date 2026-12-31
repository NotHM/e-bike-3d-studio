// =============================================================================
// ebike_scad/core/config.scad — Global Configuration, Tolerances & Materials
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Canonical frame: millimeters (mm), +X forward, +Y left (disc side), +Z up,
// ground plane at Z = 0.000.
// Three.js frame: meters (m), +X forward, +Y up, +Z right.
// =============================================================================

// Dynamic scoped special variables (override via -D or caller scope)
$eb_mode      = is_undef($eb_mode)      ? "asm"  : $eb_mode;      // "asm" | "print"
$eb_lod       = is_undef($eb_lod)       ? 0      : $eb_lod;       // 0=CAD/Print, 1=Web, 2=Proxy
$eb_explode   = is_undef($eb_explode)   ? 0      : $eb_explode;   // 0..1 explosion factor
$eb_open      = is_undef($eb_open)      ? 0      : $eb_open;      // 0..1 hinge/door/flap open ratio
$eb_steer_deg = is_undef($eb_steer_deg) ? 0      : $eb_steer_deg; // steering yaw angle (deg)
$eb_cutaway   = is_undef($eb_cutaway)   ? "none" : $eb_cutaway;   // "none"|"quarter_90"|"stepped_90"|"half_180"
$eb_subpart   = is_undef($eb_subpart)   ? "all"  : $eb_subpart;   // "all" | id | [id, ...]
$eb_colors    = is_undef($eb_colors)    ? true   : $eb_colors;    // enable semantic colors
$eb_bom       = is_undef($eb_bom)       ? false  : $eb_bom;       // emit EB_BOM JSON lines when true

// Manufacturing & mechanical tolerance constants (mm)
EB_FDM_SLIP       = 0.25;
EB_HINGE_RADIAL   = 0.25;
EB_HINGE_AXIAL    = 0.30;
EB_SLIDE_CLEAR    = 0.30;
EB_MIN_WALL       = 2.0;
EB_MIN_LIGAMENT   = 2.0;
EB_FENDER_MIN_GAP = 11.0;
EB_SNAP_OVERLAP   = 0.35;

// @function eb_fn
// @summary Return LOD-scaled curve/cylinder tessellation count for a named tier.
// @param tier "fine" | "med" | "low" | "tube"
function eb_fn(tier = "med") =
    let(lod = is_undef($eb_lod) ? 0 : $eb_lod)
    (tier == "fine") ? (lod <= 0 ? 48 : (lod == 1 ? 24 : 14)) :
    (tier == "med")  ? (lod <= 0 ? 32 : (lod == 1 ? 18 : 12)) :
    (tier == "low")  ? (lod <= 0 ? 20 : (lod == 1 ? 12 :  8)) :
    (tier == "tube") ? (lod <= 0 ? 16 : (lod == 1 ? 10 :  6)) :
                       (lod <= 0 ? 32 : (lod == 1 ? 18 : 12));

// @function eb_fastener_spec
// @summary ISO 4762 metric socket-head fastener dimension table (mm).
// @param size "M3" | "M4" | "M5" | "M6" | "M8" | "M10" | "M12"
// @returns [d, clear_d, pilot_d, head_d, head_h, cbore_d, cbore_h, nut_flats, nut_h]
function eb_fastener_spec(size = "M4") =
    (size == "M3")  ? [ 3.0,  3.4,  2.85,  5.5,  3.0,  6.2,  3.2,  5.5,  2.4] :
    (size == "M4")  ? [ 4.0,  4.5,  3.40,  7.0,  4.0,  8.0,  4.4,  7.0,  3.2] :
    (size == "M5")  ? [ 5.0,  5.5,  4.30,  8.5,  5.0,  9.5,  5.4,  8.0,  4.0] :
    (size == "M6")  ? [ 6.0,  6.6,  5.10, 10.0,  6.0, 11.0,  6.4, 10.0,  5.0] :
    (size == "M8")  ? [ 8.0,  8.6,  6.80, 13.0,  8.0, 14.5,  8.6, 13.0,  6.5] :
    (size == "M10") ? [10.0, 10.8,  8.60, 16.0, 10.0, 17.5, 10.6, 16.0,  8.0] :
    (size == "M12") ? [12.0, 12.6, 10.30, 18.0, 12.0, 20.0, 12.6, 18.0, 10.0] :
    assert(false, str("eb_fastener_spec: unknown size '", size, "'")) [];

// @function eb_material_rgb
// @summary Lookup normalized RGB triple for a semantic white-label material token.
// @param mat Material name string or explicit [r, g, b] triple.
function eb_material_rgb(mat) =
    is_list(mat) ? mat :
    (mat == "cfrp")        ? [0.14, 0.15, 0.17] :
    (mat == "tire")        ? [0.10, 0.10, 0.11] :
    (mat == "billet")      ? [0.76, 0.79, 0.84] :
    (mat == "steel")       ? [0.64, 0.68, 0.73] :
    (mat == "copper")      ? [0.88, 0.48, 0.22] :
    (mat == "candy_red")   ? [0.72, 0.06, 0.08] :
    (mat == "anode")       ? [0.18, 0.21, 0.26] :
    (mat == "electrolyte") ? [0.22, 0.76, 0.72] :
    (mat == "cathode")     ? [0.82, 0.36, 0.18] :
    (mat == "pcb")         ? [0.05, 0.48, 0.32] :
    (mat == "led_smoked")  ? [0.24, 0.10, 0.12] :
    (mat == "leather")     ? [0.36, 0.22, 0.12] :
    (mat == "orange")      ? [0.95, 0.42, 0.08] :
    (mat == "lime")        ? [0.58, 0.88, 0.16] :
    (mat == "gunmetal")    ? [0.32, 0.34, 0.38] :
    (mat == "brass")       ? [0.82, 0.68, 0.28] :
    (mat == "ceramic")     ? [0.94, 0.95, 0.98] :
    (mat == "seal_blue")   ? [0.01, 0.52, 0.78] :
    (mat == "white_shell") ? [0.92, 0.93, 0.95] :
    (mat == "chrome")      ? [0.88, 0.90, 0.93] :
    (mat == "dark_metal")  ? [0.16, 0.18, 0.21] :
                             [0.60, 0.62, 0.65];

// @module eb_color
// @summary Apply semantic white-label material color when $eb_colors is true.
// @param mat Semantic material token or explicit [r, g, b] color list.
// @param alpha Opacity in [0, 1].
module eb_color(mat, alpha = 1.0) {
    if (is_undef($eb_colors) || $eb_colors) {
        color(eb_material_rgb(mat), alpha)
            children();
    } else {
        children();
    }
}

// @module eb_assert_wall
// @summary Assert structural wall thickness meets EB_MIN_WALL (2.0 mm).
// @param w Wall thickness in mm.
// @param ctx Optional context label for diagnostics.
module eb_assert_wall(w, ctx = "") {
    assert(
        w >= EB_MIN_WALL,
        str("eb_assert_wall failed", ctx != "" ? str(" [", ctx, "]") : "", ": ", w, " < ", EB_MIN_WALL, " mm")
    );
}

// @module eb_assert_clearance
// @summary Assert clearance/ligament meets a specified minimum threshold (mm).
// @param c Measured clearance in mm.
// @param min_c Minimum allowed clearance in mm.
// @param ctx Optional context label for diagnostics.
module eb_assert_clearance(c, min_c = EB_FDM_SLIP, ctx = "") {
    assert(
        c >= min_c,
        str("eb_assert_clearance failed", ctx != "" ? str(" [", ctx, "]") : "", ": ", c, " < ", min_c, " mm")
    );
}

// @function eb_three_to_scad
// @summary Convert Three.js coordinates (m: +X fwd, +Y up, +Z right) to OpenSCAD (mm: +X fwd, +Y left, +Z up).
// @param p 3D point [x, y, z] in meters.
function eb_three_to_scad(p) = [p[0] * 1000, -p[2] * 1000, p[1] * 1000];

// @function eb_scad_to_three
// @summary Convert OpenSCAD coordinates (mm: +X fwd, +Y left, +Z up) to Three.js (m: +X fwd, +Y up, +Z right).
// @param p 3D point [x, y, z] in millimeters.
function eb_scad_to_three(p) = [p[0] / 1000, p[2] / 1000, -p[1] / 1000];
