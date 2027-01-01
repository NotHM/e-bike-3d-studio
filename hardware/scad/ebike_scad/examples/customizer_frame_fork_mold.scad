// =============================================================================
// Customizer Example: Composite Frame, Aero Fork & Triple-Clamp Mold Tooling
// =============================================================================
// Open in OpenSCAD Desktop Customizer (--backend Manifold recommended) to tune
// draft angles, tooling process, architecture (minimalist direct-drive vs pedal
// e-bike), and export watertight STL/3MF mold halves or <= 210mm FDM tiles.
// =============================================================================

include <../std.scad>

/* [Mold Selection] */
// Select frame clamshell, composite aero fork clamshell, or forged-carbon triple-clamp die
mold_target = "frame_monocoque"; // [frame_monocoque, fork_aero, triple_clamp]
// Manufacturing process (auto-adjusts shrinkage & vacuum seal groove)
process = "direct_3dp_mold"; // [direct_3dp_mold, master_plug, cnc_billet_mold]
// Part or half to export
show_part = "both"; // [both, left_or_front, right_or_rear, mandrels_only, part_only, fdm_tile_demo]

/* [Engineering Parameters] */
// Minimum demold draft angle away from parting plane (deg)
draft_deg = 3.5; // [2.5:0.5:8.0]
// Include BSA 68mm pedal BB mandrel (false = minimalist OpenSpoke direct-drive)
with_bb_mandrel = false;
// Demold explode preview separation (mm)
explode_mm = 45; // [0:5:180]
// Level of detail (0 = high-res print/CNC, 1 = fast preview)
lod = 1; // [0:1:2]

if (mold_target == "frame_monocoque") {
    if (show_part == "fdm_tile_demo") {
        // Export a single <= 200x200 mm headtube-section tile laid flat on Z = 0
        eb_frame_clamshell_mold(
            side     = "left",
            process  = process,
            draft_deg = draft_deg,
            with_bb  = with_bb_mandrel,
            tile_220 = [260, 460, 740, 940],
            $eb_lod  = lod
        );
    } else {
        s = (show_part == "left_or_front") ? "left"
          : (show_part == "right_or_rear") ? "right"
          : show_part;
        eb_frame_clamshell_mold(
            side          = s,
            explode_mm    = explode_mm,
            process       = process,
            draft_deg     = draft_deg,
            with_bb       = with_bb_mandrel,
            with_mandrels = true,
            $eb_lod       = lod
        );
    }
} else if (mold_target == "fork_aero") {
    if (show_part == "fdm_tile_demo") {
        eb_fork_clamshell_mold(
            side      = "front",
            process   = process,
            draft_deg = draft_deg,
            tile_220  = [-100, 100, -180, 20],
            $eb_lod   = lod
        );
    } else {
        s = (show_part == "left_or_front") ? "front"
          : (show_part == "right_or_rear") ? "rear"
          : show_part;
        eb_fork_clamshell_mold(
            side          = s,
            explode_mm    = explode_mm,
            process       = process,
            draft_deg     = draft_deg,
            with_mandrels = true,
            $eb_lod       = lod
        );
    }
} else {
    p = (show_part == "left_or_front" || show_part == "fdm_tile_demo") ? "bottom_die"
      : (show_part == "right_or_rear") ? "top_punch"
      : (show_part == "mandrels_only") ? "pins"
      : (show_part == "part_only")     ? "clamp_part"
      : "both";
    eb_triple_clamp_mold(
        part         = p,
        explode_mm   = explode_mm,
        orient_print = (show_part != "both"),
        $eb_lod      = lod
    );
}
