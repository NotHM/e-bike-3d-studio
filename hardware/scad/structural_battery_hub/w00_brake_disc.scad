// =============================================================================
// w00_brake_disc.scad — Delegates to ebike_scad/wheels/structural_battery_hub.scad
// =============================================================================

include <params.scad>
use <../ebike_scad/wheels/structural_battery_hub.scad>

module subpart_w00_brake_disc() {
    eb_sbh_brake_disc(W00_OUTER_R, W00_TUBE_R, "street", 1, W00_DISC_R, false, 
        $eb_cutaway = (CUTAWAY > 0) ? "stepped_90" : "none",
        $eb_explode = EXPLODE,
        $eb_open    = OPEN_RATIO,
        $eb_lod     = LOD);
}
