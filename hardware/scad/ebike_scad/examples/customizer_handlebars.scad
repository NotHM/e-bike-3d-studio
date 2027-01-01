// =============================================================================
// Customizer Example: Sparky 9-Type Bicycle & E-Bike Handlebar Suite
// =============================================================================
// Open in OpenSCAD Desktop Customizer (--backend Manifold recommended) to select
// any of the 9 classic & modern handlebar styles (or the full 3x3 gallery rack),
// tune width & clamp diameter, and export watertight STL/3MF geometry.
// =============================================================================

include <../std.scad>

/* [Handlebar Selection] */
// Choose one of the 9 handlebar types or display all 9 in a 3x3 gallery
handlebar_style = "bmx_high_rise"; // [bmx_high_rise, flat, road_drop, classic_drop, riser, v_high_rise, goat_horn, butterfly, bullhorn, gallery_all_9]
// Override width in mm (0 = use ergonomic default for selected style)
custom_width_mm = 0; // [0:10:800]

/* [Hardware & Display Options] */
// Stem clamp diameter (mm)
clamp_diameter_mm = 31.8; // [25.4, 31.8, 35.0]
// Grip section outer diameter (mm)
tube_diameter_mm = 22.2; // [22.2, 23.8]
// Include 4-bolt CNC stem clamp
include_stem_clamp = true;
// Include grips / bar-tape wrap
include_grips = true;
// Mount on circular display plinth grounded at Z = 0
display_pedestal = false;
// Level of detail (0 = high-res, 1 = balanced, 2 = fast preview)
lod = 1; // [0:1:2]

if (handlebar_style == "gallery_all_9") {
    eb_handlebar_gallery_9(with_pedestal = display_pedestal, $eb_lod = lod);
} else {
    eb_handlebar_9types(
        style         = handlebar_style,
        width_mm      = (custom_width_mm > 0) ? custom_width_mm : undef,
        clamp_d       = clamp_diameter_mm,
        tube_d        = tube_diameter_mm,
        with_stem     = include_stem_clamp,
        with_grips    = include_grips,
        with_pedestal = display_pedestal,
        $eb_lod       = lod
    );
}
