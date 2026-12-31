// =============================================================================
// examples/customizer_drivetrain.scad — ISO 606 (12.70 mm) Drivetrain Customizer
// =============================================================================

include <../std.scad>

/* [Mode & Sprockets] */
layout      = "two_sprocket"; // [two_sprocket, multi_pulley]
front_teeth = 44;  // [32:2:60]
rear_teeth  = 18;  // [11:1:32]
approx_c    = 430; // [320:5:600]
chain_width = "single"; // [single, multi]

/* [Animation] */
phase_mm = 0.0; // [0:0.5:25.4]

/* [Quality] */
lod = 0; // [0:Fine CAD, 1:Web Studio, 2:Draft]

_b1 = (chain_width == "single") ? EB_ISO_B1_SINGLE : EB_ISO_B1_MULTI;

if (layout == "two_sprocket") {
    solved = eb_chain_solve_center_dist(front_teeth, rear_teeth, approx_c);
    exact_c = solved[0];
    info = eb_chain_path_info_2s(0, 0, front_teeth, -exact_c, 0, rear_teeth);
    echo(str("DRIVETRAIN_2S exact_c=", exact_c, " even_links=", solved[1], " err_mm=", solved[2]));

    rotate([90, 0, 0]) {
        eb_color("dark_metal")
        rotate([0, 0, info[5]])
            eb_sprocket(teeth = front_teeth, b1 = _b1, bore_d = 24, $eb_lod = lod);
        eb_color("steel")
        translate([-exact_c, 0, 0])
            rotate([0, 0, info[4]])
                eb_sprocket(teeth = rear_teeth, b1 = _b1, bore_d = 24, $eb_lod = lod);
        eb_color("gunmetal")
        eb_chain_loop_2s(0, 0, front_teeth, -exact_c, 0, rear_teeth, b1 = _b1, phase_mm = phase_mm, $eb_lod = lod);
    }
} else {
    r_f = eb_iso606_rp(front_teeth);
    r_r = eb_iso606_rp(rear_teeth);
    r_i = eb_iso606_rp(10);
    r_j = eb_iso606_rp(8);
    pulleys = [
        [ 520,  180, r_f, -1],
        [ 140,  -40, r_j, -1],
        [-360, -100, r_j, -1],
        [-380,  -30, r_j,  1],
        [-400,   40, r_r, -1],
        [-120,   20, r_i,  1],
        [ 220,   25, r_i,  1]
    ];
    rotate([90, 0, 0]) {
        eb_color("dark_metal") translate([520, 180, 0]) eb_sprocket(teeth = front_teeth, b1 = EB_ISO_B1_MULTI, bore_d = 24, $eb_lod = lod);
        eb_color("steel") translate([-400, 40, 0]) eb_cassette(cog_teeth = [28, 24, 21, 18, 16, 14, 12], active_idx = 4, $eb_lod = lod);
        eb_color("gunmetal")
        eb_chain_loop_multipulley(pulleys, b1 = EB_ISO_B1_MULTI, phase_mm = phase_mm, $eb_lod = lod);
    }
    // eb_chain_idler is already oriented in bike XZ plane (axle along Y)
    for (p = [[220, 25], [-120, 20]])
        translate([p[0], 0, p[1]]) eb_chain_idler(teeth = 10, b1 = EB_ISO_B1_MULTI, bore_d = 10, $eb_lod = lod);
    for (p = [[140, -40], [-360, -100], [-380, -30]])
        translate([p[0], 0, p[1]]) eb_chain_idler(teeth = 8, b1 = EB_ISO_B1_MULTI, bore_d = 8, $eb_lod = lod);
}
