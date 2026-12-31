// =============================================================================
// structural_battery_hub.scad — Master 14-Subcomponent CF/Si Structural Battery Hub
// Delegates directly to ebike_scad/wheels/structural_battery_hub.scad.
// Supports individual subpart export, Boolean cutaway, axial explode & LOD:
//   openscad --backend Manifold -D 'SUBPART="all"' -D "CUTAWAY=0" -D "EXPLODE=0" ...
//   openscad --backend Manifold -D 'SUBPART="bms_pcb"' ...
//   openscad --backend Manifold -D "CUTAWAY=1" ...
// =============================================================================

include <structural_battery_hub/params.scad>
use <ebike_scad/wheels/structural_battery_hub.scad>

module structural_battery_hub_assembly() {
    eb_structural_hub_wheel(
        outer_r      = W00_OUTER_R,
        tube_r       = W00_TUBE_R,
        tread_style  = "street",
        disc_side    = 1,
        disc_r       = W00_DISC_R,
        battery_only = false,
        $eb_subpart  = SUBPART,
        $eb_cutaway  = (CUTAWAY > 0) ? "stepped_90" : "none",
        $eb_explode  = EXPLODE,
        $eb_open     = OPEN_RATIO,
        $eb_lod      = LOD
    );
}

structural_battery_hub_assembly();
