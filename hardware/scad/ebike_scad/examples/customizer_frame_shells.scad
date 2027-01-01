// =============================================================================
// Customizer Example: Sparky Pre-Made Framebuilding Shells & Hardware Shell Kit
// =============================================================================
// Open in OpenSCAD Desktop Customizer (--backend Manifold recommended) to select
// pre-made hollow monocoque framebuilding clamshells or standalone CNC/printed
// drop-in hardware shells (Headtube, BB/Direct-Drive Spine, Seat Cluster, Dropouts).
// =============================================================================

include <../std.scad>

/* [Pre-Made Shell Selection] */
// Select a full monocoque clamshell archetype or a single drop-in hardware shell
shell_target = "diamond_aero"; // [diamond_aero, step_through, moto_cradle, cargo_spine, trike_keel, hw_headtube, hw_bb_shell, hw_seat_cluster, hw_dropout]
// Part view / export slice
show_part = "both"; // [both, left_shell, right_shell, hardware_only, fdm_tile_demo]
// Bottom bracket / keel shell standard
bb_standard = "direct_drive_spine"; // [direct_drive_spine, bsa_68, bsa_73, t47_86, pf30]

/* [Shell Engineering Parameters] */
// Monocoque shell wall thickness (mm)
wall_mm = 3.2; // [2.4:0.2:6.0]
// Half-width of main monocoque body (mm)
half_width_mm = 44; // [32:2:64]
// Outward demold draft angle (deg)
draft_deg = 3.5; // [2.5:0.5:8.0]
// Lateral clamshell split preview separation (mm)
explode_mm = 36; // [0:4:160]
// Include drop-in machined alloy/steel hardware shells
include_hardware = true;
// Level of detail (0 = high-res print/CNC, 1 = fast preview)
lod = 1; // [0:1:2]

if (shell_target == "hw_headtube") {
    eb_shell_headtube(type = "tapered_zs44_56", orient_print = true, $eb_lod = lod);
} else if (shell_target == "hw_bb_shell") {
    eb_shell_bb(type = bb_standard, orient_print = true, $eb_lod = lod);
} else if (shell_target == "hw_seat_cluster") {
    eb_shell_seat_cluster(post_od = 31.6, orient_print = true, $eb_lod = lod);
} else if (shell_target == "hw_dropout") {
    d_type = (bb_standard == "direct_drive_spine") ? "hub_14mm_torque" : "thru_148";
    eb_shell_dropout(type = d_type, side = "left", orient_print = true, $eb_lod = lod);
} else if (show_part == "fdm_tile_demo") {
    // Export a <= 200x200 mm printable section laid flat on Z = 0
    tile_box = (shell_target == "trike_keel")  ? [320, 520, 320, 520] :
               (shell_target == "cargo_spine") ? [120, 320, 680, 880] :
                                                 [260, 460, 740, 940];
    eb_premade_frame_shell(
        archetype            = shell_target,
        side                 = "right",
        wall_mm              = wall_mm,
        half_width           = half_width_mm,
        draft_deg            = draft_deg,
        bb_type              = bb_standard,
        with_hardware_shells = include_hardware,
        tile_220             = tile_box,
        $eb_lod              = lod
    );
} else {
    s = (show_part == "left_shell")  ? "left"  :
        (show_part == "right_shell") ? "right" : show_part;
    eb_premade_frame_shell(
        archetype            = shell_target,
        side                 = s,
        wall_mm              = wall_mm,
        half_width           = half_width_mm,
        draft_deg            = draft_deg,
        bb_type              = bb_standard,
        explode_mm           = explode_mm,
        with_hardware_shells = include_hardware,
        $eb_lod              = lod
    );
}
