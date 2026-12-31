// =============================================================================
// examples/customizer_trike_front.scad — Reverse-Trike Front Suspension Customizer
// =============================================================================

include <../std.scad>

/* [Geometry] */
track_half = 420; // [360:5:520]
bulkhead_x = 480; // [360:10:860]
axle_z     = 290; // [240:5:340]
z_out      = 340; // [280:5:400]
pushrod    = true;

/* [Steering & Shock] */
steer_deg           = 12; // [-25:1:25]
shock_turns         = 8;  // [5:1:12]
show_piggyback_pair = false;

/* [Quality] */
lod = 0; // [0:Fine CAD, 1:Web Studio, 2:Draft]

eb_trike_front_suspension(
    track_half = track_half,
    bulkhead_x = bulkhead_x,
    axle_z     = axle_z,
    z_out      = z_out,
    pushrod    = pushrod,
    steer_deg  = steer_deg,
    $eb_lod    = lod
) {
    eb_caliper_hydraulic(pistons = 2, body_w = 56, body_h = 40, body_d = 27, $eb_lod = lod);
}

if (show_piggyback_pair) {
    for (s = [-1, 1]) {
        eb_coil_shock(
            p_top     = [bulkhead_x - 20, s * 110, axle_z + 230],
            p_bot     = [bulkhead_x + 40, s * 220, axle_z + 30],
            turns     = shock_turns,
            piggyback = true,
            reservoir_angle_deg = s * 30,
            $eb_lod   = lod
        );
    }
}
