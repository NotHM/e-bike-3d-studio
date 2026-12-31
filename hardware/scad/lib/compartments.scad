// =============================================================================
// lib/compartments.scad — Backward-Compatible Forwarding Shim -> ebike_scad/body/compartments.scad
// =============================================================================

include <constants.scad>
use <../ebike_scad/body/compartments.scad>

module hinge_knuckle_pair(
    total_len   = 72,
    knuckle_od  = 11,
    pin_d       = 4.0,
    clearance   = HINGE_RADIAL_CLEAR,
    axial_clear = HINGE_AXIAL_CLEAR,
    role        = "housing"
) {
    eb_hinge_knuckles(
        total_len   = total_len,
        knuckle_od  = knuckle_od,
        pin_d       = pin_d,
        clearance   = clearance,
        axial_clear = axial_clear,
        role        = role,
        $eb_lod     = LOD
    );
}

module snap_catch_tab(width = 24, height = 10, thick = 2.6, tooth_depth = 1.4) {
    eb_snap_catch_tab(width = width, height = height, thick = thick, tooth_depth = tooth_depth, $eb_lod = LOD);
}

module hollow_storage_housing(
    size       = [180, 120, 68],
    wall       = 3.0,
    floor_t    = 3.5,
    corner_r   = 12,
    dividers_x = [],
    bosses_xy  = []
) {
    eb_hollow_box_bay(
        size       = size,
        wall       = wall,
        floor_t    = floor_t,
        corner_r   = corner_r,
        dividers_x = dividers_x,
        bosses_xy  = bosses_xy,
        $eb_lod    = LOD
    );
}

module hinged_compartment_lid(
    span_x    = 184,
    width_y   = 124,
    thick_z   = 8.0,
    corner_r  = 12,
    hinge_len = 72,
    with_snap = true,
    with_pull = true
) {
    eb_hinged_lid(
        span_x    = span_x,
        width_y   = width_y,
        thick_z   = thick_z,
        corner_r  = corner_r,
        hinge_len = hinge_len,
        with_snap = with_snap,
        with_pull = with_pull,
        $eb_lod   = LOD
    );
}

module removable_battery_pack(
    size         = [260, 148, 120],
    r            = 18,
    with_handle  = true,
    with_louvers = 4
) {
    eb_slide_battery_pack(
        size        = size,
        r           = r,
        with_handle = with_handle,
        louvers     = with_louvers,
        $eb_open    = 0,
        $eb_lod     = LOD
    );
}
