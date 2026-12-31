// =============================================================================
// lib/drivetrain_iso127.scad — Backward-Compatible Forwarding Shim -> ebike_scad/drivetrain/*
// =============================================================================

include <constants.scad>
use <../ebike_scad/drivetrain/iso606_sprockets.scad>
use <../ebike_scad/drivetrain/iso606_chain.scad>
use <../ebike_scad/drivetrain/cranks_derailleur.scad>

ISO_PITCH        = 12.70;
ISO_ROLLER_D     = 7.75;
ISO_ROLLER_R     = ISO_ROLLER_D / 2;
ISO_BUSHING_OD   = 5.00;
ISO_PIN_D        = 3.66;
ISO_B1_SINGLE    = 3.18;
ISO_B1_MULTI     = 2.38;
ISO_PLATE_T      = 1.00;
ISO_PLATE_H_IN   = 10.60;
ISO_PLATE_H_OUT  = 9.80;
ISO_MESH_CLEAR   = 0.25;
ISO_AXIAL_CLEAR  = 0.25;
ISO_LINK_AXIAL_C = 0.15;

function iso127_rp(N) = eb_iso606_rp(N);
function iso127_root_r(c = ISO_MESH_CLEAR) = eb_iso606_root_r(c);
function iso127_od_r(N) = eb_iso606_od_r(N);
function iso127_root_circle_r(N, c = ISO_MESH_CLEAR) = eb_iso606_root_circle_r(N, c);
function iso127_tooth_t(b1 = ISO_B1_SINGLE) = eb_iso606_tooth_t(b1);
function iso127_sprocket_profile_2d(N, c = ISO_MESH_CLEAR) = eb_iso606_sprocket_profile_2d(N, c, $eb_lod = LOD);

module iso127_sprocket(
    teeth      = 44,
    thickness  = 0,
    b1         = ISO_B1_SINGLE,
    bore_d     = 22.0,
    bcd_holes  = 5,
    bcd_d      = 0,
    hole_d     = 0,
    bevel_tips = true
) {
    eb_sprocket(
        teeth      = teeth,
        thickness  = thickness,
        b1         = b1,
        bore_d     = bore_d,
        bcd_holes  = bcd_holes,
        bcd_d      = bcd_d,
        hole_d     = hole_d,
        bevel_tips = bevel_tips,
        $eb_lod    = LOD
    );
}

module iso127_cassette(
    cog_teeth  = [28, 24, 21, 18, 16, 14, 12],
    pitch_z    = 4.80,
    active_idx = 4,
    bore_d     = 34.8
) {
    eb_cassette(cog_teeth = cog_teeth, pitch_z = pitch_z, active_idx = active_idx, bore_d = bore_d, $eb_lod = LOD);
}

module iso127_plate_2d(h = ISO_PLATE_H_IN) {
    eb_iso606_plate_2d(h = h, $eb_lod = LOD);
}

module iso127_inner_link(b1 = ISO_B1_SINGLE, include_rollers = true) {
    eb_chain_inner_link(b1 = b1, include_rollers = include_rollers, $eb_lod = LOD);
}

module iso127_outer_link(b1 = ISO_B1_SINGLE) {
    eb_chain_outer_link(b1 = b1, $eb_lod = LOD);
}

function iso127_chain_path_info(x1, y1, N1, x2, y2, N2) =
    eb_chain_path_info_2s(x1, y1, N1, x2, y2, N2);

function iso127_sample_loop(info, x1, y1, x2, y2, u) =
    eb_chain_sample_2s(info, x1, y1, x2, y2, u);

module iso127_chain_loop_2d_plane(x1, y1, N1, x2, y2, N2, b1 = ISO_B1_SINGLE, phase_mm = 0) {
    eb_chain_loop_2s(x1, y1, N1, x2, y2, N2, b1 = b1, phase_mm = phase_mm, $eb_lod = LOD);
}

module bike_drivetrain_iso127(
    bb_scad,
    rear_scad,
    N_front        = 44,
    N_rear         = 16,
    cassette_list  = [28, 24, 21, 18, 16, 14, 12],
    active_cog_idx = 4,
    chain_y_scad   = -80,
    arm_len        = 148,
    b1             = ISO_B1_MULTI
) {
    eb_bike_drivetrain_iso606(
        bb_scad        = bb_scad,
        rear_scad      = rear_scad,
        N_front        = N_front,
        N_rear         = N_rear,
        cassette_list  = cassette_list,
        active_cog_idx = active_cog_idx,
        chain_y_scad   = chain_y_scad,
        arm_len        = arm_len,
        b1             = b1,
        $eb_lod        = LOD
    );
}
