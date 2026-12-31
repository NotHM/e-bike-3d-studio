// =============================================================================
// lib/suspension.scad — Backward-Compatible Forwarding Shim -> ebike_scad/chassis/suspension.scad
// =============================================================================

include <constants.scad>
include <frames_tubes.scad>
include <wheels_tires.scad>
use <../ebike_scad/chassis/suspension.scad>

module dual_crown_fork(
    p_top_l, p_top_r,
    p_axle_l, p_axle_r,
    upper_r     = 16,
    lower_r     = 22,
    clamp_t1    = 0.08,
    clamp_t2    = 0.42,
    caliper_pos = [0, 0, 0],
    has_caliper = true
) {
    eb_fork_dual_crown(
        p_top_l  = p_top_l,
        p_top_r  = p_top_r,
        p_axle_l = p_axle_l,
        p_axle_r = p_axle_r,
        upper_r  = upper_r,
        lower_r  = lower_r,
        usd      = false,
        clamp_t1 = clamp_t1,
        clamp_t2 = clamp_t2,
        $eb_lod  = LOD
    );
    if (has_caliper) {
        translate(caliper_pos) hydraulic_caliper();
    }
}

module coil_shock(p_top, p_bot, piggyback = false) {
    eb_coil_shock(p_top = p_top, p_bot = p_bot, piggyback = piggyback, $eb_lod = LOD);
}
