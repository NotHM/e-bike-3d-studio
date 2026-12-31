// =============================================================================
// examples/customizer_wheel.scad — Structural Battery Hub Wheel Customizer
// =============================================================================

include <../std.scad>

/* [Wheel Geometry] */
outer_r = 340; // [250:5:380]
tube_r  = 68;  // [45:1:85]
tread   = "street"; // [street, knobby, mx_knobby]
disc_r  = 105; // [80:5:125]
battery_only = false;

/* [Inspection & Animation] */
cutaway = "none"; // [none, quarter_90, stepped_90, half_180]
explode = 0.0;    // [0:0.05:1.5]
open    = 0.0;    // [0:0.05:1.0]
subpart = "all";  // [all, tire_rim, anode, electrolyte, cathode, led_halos, spokes_busbars, hub_barrel, halbach_rotor, stator_coils, battery_21700_core, bms_pcb, bearings_axle, endcaps, brake_disc, cassette]

/* [Quality] */
lod = 0; // [0:Fine CAD, 1:Web Studio, 2:Draft]

eb_structural_hub_wheel(
    outer_r      = outer_r,
    tube_r       = tube_r,
    tread_style  = tread,
    disc_side    = 1,
    disc_r       = disc_r,
    battery_only = battery_only,
    $eb_cutaway  = cutaway,
    $eb_explode  = explode,
    $eb_open     = open,
    $eb_subpart  = subpart,
    $eb_lod      = lod
);
