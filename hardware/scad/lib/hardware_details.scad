// =============================================================================
// lib/hardware_details.scad — Backward-Compatible Forwarding Shim -> ebike_scad/hardware/*
// =============================================================================

include <constants.scad>
use <../ebike_scad/hardware/fasteners.scad>
use <../ebike_scad/hardware/bearings_joints.scad>
use <../ebike_scad/hardware/electrical_hardware.scad>
use <../ebike_scad/hardware/billet_plates.scad>

module shcs_bolt(d = 5.0, shank_len = 14.0, head_d = 0, head_h = 0) {
    eb_bolt_shcs(size = "M4", shank_len = shank_len, d = d, head_d = head_d, head_h = head_h, $eb_lod = LOD);
}

module hex_locknut(bore_d = 12.0, flats = 21.0, h = 11.0) {
    eb_nut_nyloc(bore_d = bore_d, flats = flats, h = h, $eb_lod = LOD);
}

module cnc_pocket_plate(outer_poly, pockets = [], bolt_holes = [], thick = 22.0, web_thick = 5.0) {
    eb_cnc_pocket_plate(outer_poly = outer_poly, pockets = pockets, bolt_holes = bolt_holes, thick = thick, web_thick = web_thick, $eb_lod = LOD);
}

module cooling_fin_ring(r_in = 144, r_out = 158, h = 92, n_fins = 48, fin_w = 3.2) {
    eb_cooling_fin_ring(r_in = r_in, r_out = r_out, h = h, n_fins = n_fins, fin_w = fin_w, $eb_lod = LOD);
}

module o_ring_groove_cut(r_mid = 62, groove_w = 2.4, groove_d = 1.8, z_pos = 0) {
    eb_o_ring_groove_cut(r_mid = r_mid, groove_w = groove_w, groove_d = groove_d, z_pos = z_pos, $eb_lod = LOD);
}

module pcb_smd_array(r_in = 22, r_out = 54, pcb_h = 4.0, n_ic = 12, n_mosfet = 6, n_lugs = 6) {
    eb_pcb_annular(r_in = r_in, r_out = r_out, pcb_h = pcb_h, n_ic = n_ic, n_mosfet = n_mosfet, n_lugs = n_lugs, $eb_lod = LOD);
}

module heim_joint(od = 22.0, bore_d = 10.0, thick = 11.0, shank_d = 10.0, shank_len = 22.0) {
    eb_heim_joint(od = od, bore_d = bore_d, thick = thick, shank_d = shank_d, shank_len = shank_len, $eb_lod = LOD);
}

module folding_hinge_clamp(tube_d = 60.0, len = 68.0, flange_h = 26.0) {
    eb_folding_frame_clamp(tube_d = tube_d, len = len, flange_h = flange_h, $eb_lod = LOD);
}

module julet_9pin_connector(od = 14.0, len = 34.0) {
    eb_julet_9pin(od = od, len = len, $eb_lod = LOD);
}

module ceramic_bearing_6004(od = 42.0, id = 20.0, w = 12.0, n_balls = 9) {
    eb_bearing_ball(spec = "6004-2RS", od = od, id = id, w = w, ceramic = true, n_balls = n_balls, $eb_lod = LOD);
}

module torque_arm_plate(arm_len = 56.0, thick = 8.0, axle_flat_w = 10.2, axle_d = 14.2) {
    eb_torque_arm(arm_len = arm_len, thick = thick, axle_flat_w = axle_flat_w, axle_d = axle_d, $eb_lod = LOD);
}
