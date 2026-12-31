// =============================================================================
// lib/wheels_tires.scad — Backward-Compatible Forwarding Shim -> ebike_scad/wheels/*
// =============================================================================

include <constants.scad>
include <frames_tubes.scad>
use <../ebike_scad/wheels/tires_rims.scad>
use <../ebike_scad/wheels/brakes.scad>
use <../ebike_scad/wheels/hubless_donut_motor.scad>
use <../ebike_scad/wheels/structural_battery_hub.scad>

module disc_brake_rotor(radius = 90, thick = 4.0) {
    eb_disc_rotor(od = radius * 2, thick = thick, radius = radius, $eb_lod = LOD);
}

module hydraulic_caliper(w = 62, h = 44, d = 36) {
    eb_caliper_hydraulic(
        pistons      = 2,
        body_w       = w,
        body_h       = h,
        body_d       = max(d, 22),
        rotor_thick  = 4.0,
        throat_clear = 1.0,
        $eb_lod      = LOD
    );
}

module fat_wheel(
    outer_r     = 330,
    tube_r      = 68,
    spoke_style = "split5",
    tread_style = "knobby",
    has_motor   = false,
    disc_side   = 1,
    disc_r      = 105
) {
    eb_fat_wheel(
        outer_r     = outer_r,
        tube_r      = tube_r,
        spoke_style = spoke_style,
        tread_style = tread_style,
        has_motor   = has_motor,
        disc_side   = disc_side,
        disc_r      = disc_r,
        $eb_lod     = LOD
    );
}

module hubless_stator_core() {
    eb_hubless_stator($eb_lod = LOD);
}

module hubless_slewing_bearing() {
    eb_hubless_slewing_bearing($eb_lod = LOD);
}

module hubless_rotor_ring() {
    eb_hubless_rotor($eb_lod = LOD);
}

module hubless_rim_and_tire() {
    eb_hubless_rim_tire($eb_lod = LOD);
}

module hubless_wavy_brake_disc() {
    eb_hubless_wave_disc($eb_lod = LOD);
}

module structural_battery_hub_wheel(
    outer_r      = 320,
    tube_r       = 65,
    tread_style  = "street",
    disc_side    = 1,
    disc_r       = 105,
    explode      = 0,
    battery_only = false
) {
    eb_structural_hub_wheel(
        outer_r      = outer_r,
        tube_r       = tube_r,
        tread_style  = tread_style,
        disc_side    = disc_side,
        disc_r       = disc_r,
        battery_only = battery_only,
        $eb_explode  = explode,
        $eb_cutaway  = (CUTAWAY > 0) ? "stepped_90" : "none",
        $eb_subpart  = SUBPART,
        $eb_open     = OPEN_RATIO,
        $eb_lod      = LOD
    );
}
