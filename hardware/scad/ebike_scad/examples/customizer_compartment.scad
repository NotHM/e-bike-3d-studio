// =============================================================================
// examples/customizer_compartment.scad — Hollow Bays, Teardrop Tank & Backrest
// =============================================================================

include <../std.scad>

/* [Component] */
part       = "teardrop_tank"; // [box_bay, teardrop_tank, molle_backrest]
wall_mm    = 3.0;             // [2.0:0.5:6.0]
open_ratio = 0.45;            // [0.0:0.05:1.0]
cutaway    = "none";          // [none, half_180, quarter_90]

/* [Box Bay Dimensions] */
bay_x = 180; // [100:10:280]
bay_y = 120; // [80:10:200]
bay_z = 68;  // [40:4:120]

/* [Quality] */
lod = 0; // [0:Fine CAD, 1:Web Studio, 2:Draft]

eb_apply_cutaway(mode = cutaway, box_size = 2400, y_shift = 0) {
    if (part == "box_bay") {
        eb_hollow_box_bay(
            size       = [bay_x, bay_y, bay_z],
            wall       = wall_mm,
            floor_t    = max(2.5, wall_mm + 0.5),
            dividers_x = [-bay_x * 0.16, bay_x * 0.16],
            $eb_lod    = lod
        );
        translate([bay_x / 2 + 2, 0, bay_z / 2])
            rotate([0, 82 * open_ratio, 0])
                eb_hinged_lid(
                    span_x   = bay_x + 4,
                    width_y  = bay_y + 4,
                    thick_z  = 8.0,
                    $eb_lod  = lod
                );
    } else if (part == "teardrop_tank") {
        eb_hollow_teardrop_tank(
            wall_mm    = wall_mm,
            floor_t    = max(2.5, wall_mm + 0.5),
            open_ratio = open_ratio,
            $eb_lod    = lod
        );
    } else {
        eb_folding_backrest(
            height     = 525,
            width      = 184,
            rake_deg   = 12.8,
            open_ratio = open_ratio,
            molle      = true,
            $eb_lod    = lod
        );
    }
}
