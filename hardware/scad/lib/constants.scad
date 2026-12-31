// =============================================================================
// lib/constants.scad — Backward-Compatible Forwarding Shim -> ebike_scad/core/*
// =============================================================================
// Preserves legacy globals (MODE, LOD, EXPLODE, OPEN_RATIO, SUBPART, CUTAWAY),
// tolerance constants, math helpers, and primitive utilities for bikes 01..09.
// =============================================================================

include <../ebike_scad/core/config.scad>
use <../ebike_scad/core/math.scad>
use <../ebike_scad/core/sweep_loft.scad>
use <../ebike_scad/core/anchors.scad>

MODE       = is_undef(MODE) ? "asm" : MODE;
LOD        = is_undef(LOD) ? 0 : LOD;
EXPLODE    = is_undef(EXPLODE) ? 0 : EXPLODE;
OPEN_RATIO = is_undef(OPEN_RATIO) ? 0 : OPEN_RATIO;
SUBPART    = is_undef(SUBPART) ? "all" : SUBPART;
CUTAWAY    = is_undef(CUTAWAY) ? 0 : CUTAWAY;

function subpart_enabled(name) = (SUBPART == "all" || SUBPART == name);

module apply_cutaway(box_size = 1600, y_shift = -4) {
    eb_apply_cutaway(
        mode      = (CUTAWAY > 0) ? "half_180" : "none",
        box_size  = box_size,
        y_shift   = y_shift
    ) children();
}

// Legacy tessellation driven by LOD
FN_FINE = (LOD == 0) ? 48 : 20;
FN_MED  = (LOD == 0) ? 32 : 16;
FN_LOW  = (LOD == 0) ? 20 : 12;
FN_TUBE = (LOD == 0) ? 16 : 10;

// Legacy tolerances mapped directly from ebike_scad core/config.scad
FDM_SLIP           = EB_FDM_SLIP;
HINGE_RADIAL_CLEAR = EB_HINGE_RADIAL;
HINGE_AXIAL_CLEAR  = EB_HINGE_AXIAL;
SLIDE_RAIL_CLEAR   = EB_SLIDE_CLEAR;
MIN_WALL_MM        = EB_MIN_WALL;
MIN_LIGAMENT_MM    = EB_MIN_LIGAMENT;
SNAP_FLEX_OVERLAP  = EB_SNAP_OVERLAP;

// Standardized fastener constants
M3_CLEAR_D     = eb_fastener_spec("M3")[1];
M3_PILOT_D     = eb_fastener_spec("M3")[2];
M3_CBORE_D     = eb_fastener_spec("M3")[5];
M3_CBORE_DEPTH = eb_fastener_spec("M3")[6];
M3_HEAD_H      = eb_fastener_spec("M3")[4];
M4_CLEAR_D     = eb_fastener_spec("M4")[1];
M6_CLEAR_D     = eb_fastener_spec("M6")[1];
M8_CLEAR_D     = eb_fastener_spec("M8")[1];
AXLE_M12_D     = 12.20;

// Coordinate & vector helpers
function three_to_scad(p) = eb_three_to_scad(p);
function v_len(v)         = eb_vlen(v);
function v_norm(v)        = eb_vnorm(v);
function v_sub(a, b)      = eb_vsub(a, b);
function v_add(a, b)      = eb_vadd(a, b);
function v_scale(a, s)    = eb_vscale(a, s);
function v_dot(a, b)      = eb_vdot(a, b);
function v_cross(a, b)    = eb_vcross(a, b);
function v_lerp(a, b, t)  = eb_vlerp(a, b, t);

module orient_for_print(rot_vec = [0, 0, 0], z_shift = 0) {
    eb_orient_print(rot = rot_vec, z_shift = z_shift) children();
}

function rounded_rect_2d(w, h, r, segs = 4) = eb_profile_rounded_rect(w, h, r, segs);
function slot_2d(cx, cy, len, width, segs = 6) = eb_profile_slot(cx, cy, len, width, segs);
function circle_2d(r, n = 24, cx = 0, cy = 0) = eb_profile_circle(r, n, cx, cy);

module rounded_box(size, r = 4, segs = 4) {
    eb_rounded_box(size = size, r = r, segs = segs);
}

module chamfered_box(size, bevel = 3, r = 8, segs = 4) {
    eb_chamfered_box(size = size, bevel = bevel, r = r, segs = segs);
}
