// =============================================================================
// examples/customizer_brake_set.scad — Hydraulic Disc Rotor & Caliper Customizer
// =============================================================================

include <../std.scad>

/* [Rotor] */
disc_od     = 203;       // [160:1:240]
rotor_style = "drilled"; // [drilled, wave]
rotor_thick = 4.0;       // [1.8:0.2:6.0]

/* [Caliper] */
pistons     = 4;       // [2, 4]
mount_style = "post";  // [post, radial]
accent      = "orange"; // [orange, candy_red, sky_blue, titanium]
cutaway     = "none";  // [none, half_180, quarter_90]

/* [Quality] */
lod = 0; // [0:Fine CAD, 1:Web Studio, 2:Draft]

_disc_r = disc_od / 2;
_cal_d  = (pistons == 4) ? 29 : 27;

eb_apply_cutaway(mode = cutaway, box_size = 400, y_shift = 0) {
    eb_disc_rotor(od = disc_od, thick = rotor_thick, style = rotor_style, $eb_lod = lod);
    translate([_disc_r - 20, 0, 0])
        eb_caliper_hydraulic(
            pistons      = pistons,
            body_w       = (pistons == 4) ? 62 : 56,
            body_h       = (pistons == 4) ? 48 : 40,
            body_d       = _cal_d,
            rotor_thick  = rotor_thick,
            throat_clear = 1.0,
            mount        = mount_style,
            accent_mat   = accent,
            $eb_lod      = lod
        );
}
