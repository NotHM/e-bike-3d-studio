// =============================================================================
// lib/frames_tubes.scad — Backward-Compatible Forwarding Shim -> ebike_scad/chassis/*
// =============================================================================

include <constants.scad>
use <../ebike_scad/chassis/frames.scad>
use <../ebike_scad/hardware/billet_plates.scad>
use <../ebike_scad/drivetrain/cranks_derailleur.scad>

module tube_between(p1, p2, r = 16, cap = true, fn = FN_TUBE) {
    eb_tube_between(p1 = p1, p2 = p2, r = r, fn = fn, $eb_lod = LOD);
}

module curved_tube(pts, r = 16, closed = false, fn = FN_TUBE) {
    eb_curved_tube(pts = pts, r = r, closed = closed, fn = fn, $eb_lod = LOD);
}

module truss_plate_xz(outer_pts, holes = [], thick_y = 8) {
    eb_truss_plate_xz(outer_pts = outer_pts, holes = holes, thick_y = thick_y, $eb_lod = LOD);
}

module truss_plate_xy(outer_pts, holes = [], thick_z = 8) {
    eb_truss_plate_xy(outer_pts = outer_pts, holes = holes, thick_z = thick_z, $eb_lod = LOD);
}

module axle_dropout(w = 64, h = 52, t = 14, axle_d = AXLE_M12_D) {
    eb_axle_dropout(w = w, h = h, t = t, axle_d = axle_d, $eb_lod = LOD);
}

module bb_shell(pos, width = 136, od = 64, id = 38) {
    eb_bb_shell(pos = pos, width = width, od = od, id = id, $eb_lod = LOD);
}

module headtube(p_top, p_bot, od = 56, id = 36) {
    eb_headtube(p_top = p_top, p_bot = p_bot, od = od, id = id, $eb_lod = LOD);
}

module side_kickstand(p_mount, p_foot) {
    eb_kickstand(p_mount = p_mount, p_foot = p_foot, $eb_lod = LOD);
}
