include <params.scad>
use <../../ebike_scad/chassis/suspension.scad>
use <../../ebike_scad/wheels/brakes.scad>

// Reverse-Trike Double A-Arm Front Suspension with Pushrod Rockers, Coil Shocks & Ackermann Steering
// Delegates directly to eb_trike_front_suspension() and supplies caliper via children() slot!
// Note: eb_trike_front_suspension already translates/rotates children() to the inward disc mount boss.
module part_m06_front_suspension() {
    if (subpart_enabled("bulkhead") || subpart_enabled("wishbones")) {
        eb_trike_front_suspension(
            track_half  = M06_TRACK_HALF,
            bulkhead_x  = M06_FRONT_X,
            axle_z      = M06_FRONT_Z,
            z_out       = M06_Z_OUT,
            pushrod     = true,
            steer_deg   = is_undef($eb_steer_deg) ? 0 : $eb_steer_deg,
            $eb_lod     = LOD
        ) {
            eb_caliper_hydraulic(
                pistons      = 2,
                body_w       = 56,
                body_h       = 40,
                body_d       = 27,
                rotor_thick  = 4.0,
                throat_clear = 1.0,
                $eb_lod      = LOD
            );
        }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) part_m06_front_suspension();
