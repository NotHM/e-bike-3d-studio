// =============================================================================
// lib/cockpit_lighting.scad — Backward-Compatible Forwarding Shim -> ebike_scad/body/cockpit_lighting.scad
// =============================================================================

include <constants.scad>
include <frames_tubes.scad>
use <../ebike_scad/body/cockpit_lighting.scad>

// Exact legacy world-offset mudguard arc preserved for bikes 01..07
module fender_arc(cx, cz, radius, width, start_deg, end_deg, thick = 11) {
    r_in  = radius - thick / 2;
    r_out = radius + thick / 2;
    segs  = (LOD == 0) ? 28 : 16;
    pts = concat(
        [for (i = [0 : segs])
            let(a = start_deg + (end_deg - start_deg) * i / segs)
            [cx + r_out * cos(a), cz + r_out * sin(a)]],
        [for (i = [segs : -1 : 0])
            let(a = start_deg + (end_deg - start_deg) * i / segs)
            [cx + r_in * cos(a), cz + r_in * sin(a)]]
    );
    rotate([90, 0, 0])
        linear_extrude(height = width, center = true)
            polygon(pts);
}

module bar_grip_and_lever(pos, side = 1, grip_len = 128) {
    eb_grip_lever(pos = pos, side = side, grip_len = grip_len, $eb_lod = LOD);
}

module round_headlamp(pos, outer_r = 80, depth = 98) {
    translate(pos) eb_headlamp(style = "round", outer_r = outer_r, depth = depth, $eb_lod = LOD);
}

module rect_headlamp(pos, size = [68, 130, 52]) {
    translate(pos) eb_headlamp(style = "rect", size = size, $eb_lod = LOD);
}

module cockpit_lcd(pos, tilt_deg = 22, size = [46, 98, 72]) {
    eb_cockpit_display(pos = pos, tilt_deg = tilt_deg, size = size, $eb_lod = LOD);
}

module tool_roll_bag(pos, radius = 66, length = 250) {
    eb_tool_roll(pos = pos, radius = radius, length = length, $eb_lod = LOD);
}
