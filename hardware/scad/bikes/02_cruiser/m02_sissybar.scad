include <params.scad>
use <../../ebike_scad/body/fenders_racks.scad>

// Fold-Down Handlebar-Height (z = 1340 mm) Chopper Sissy Bar Backrest with CNC Billet Hinges & 3D MOLLE Loops
// Delegates directly to eb_folding_backrest() while preserving exact under-seat truss & hinge datum.
module part_m02_sissybar() {
    fold_z = 815;

    // Stationary under-seat truss anchoring hinge pivot at [-1000, ±92, 815]
    for (s = [-1, 1]) {
        tube_between([-640, s * 88, 696], [-1000, s * 92, 746], r = 11);
        tube_between([-1000, s * 92, 746], [-1000, s * 92, fold_z], r = 14);
        translate([-640, s * 88, 696]) rotate([90, 0, 0]) shcs_bolt(d = 6, shank_len = 14);
    }

    translate([-1000, 0, fold_z])
        eb_folding_backrest(
            height         = 525,
            width          = 184,
            rake_deg       = 12.8,
            fold_angle_deg = 96,
            open_ratio     = OPEN_RATIO,
            molle          = true,
            $eb_lod        = LOD
        );
}

if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_sissybar();
