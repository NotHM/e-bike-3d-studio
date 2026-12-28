// =============================================================================
// structural_battery_hub/params.scad — Shared Parametric Dimensions (mm)
// Matches buildStructuralWheel00.ts & hardware/scad/lib/wheels_tires.scad 1:1.
// Axle runs along Y axis (+Y left/disc side, -Y right/cassette/cutaway side).
// =============================================================================

include <../lib/constants.scad>
include <../lib/hardware_details.scad>
include <../lib/wheels_tires.scad>
include <../lib/drivetrain_iso127.scad>

W00_OUTER_R     = 340.0;
W00_TUBE_R      = 68.0;
W00_MAJOR_R     = W00_OUTER_R - W00_TUBE_R;
W00_CROWN_R     = W00_OUTER_R - 2.5;
W00_RIM_OUTER_R = W00_MAJOR_R - W00_TUBE_R * 0.56;
W00_RIM_INNER_R = W00_RIM_OUTER_R - 22.0;
W00_HW          = W00_TUBE_R * 0.72;
W00_TIRE_HW     = W00_TUBE_R * 0.98;

// Concentric Rim-Wall 3-Layer Structural Battery Stack
W00_RING_SPAN   = 36.0;
W00_ANODE_OUT   = W00_RIM_INNER_R + 1.0;
W00_ANODE_IN    = W00_RIM_INNER_R - W00_RING_SPAN * 0.34;
W00_ELEC_OUT    = W00_ANODE_IN - 0.4;
W00_ELEC_IN     = W00_RIM_INNER_R - W00_RING_SPAN * 0.67;
W00_CATH_OUT    = W00_ELEC_IN - 0.4;
W00_CATH_IN     = W00_RIM_INNER_R - W00_RING_SPAN;
W00_LED_R       = W00_CATH_IN - 4.0;

// Compact Hub Motor Core
W00_HUB_OUTER_R = 68.0;
W00_HUB_INNER_R = W00_HUB_OUTER_R * 0.86;
W00_STATOR_R    = W00_HUB_INNER_R * 0.78;
W00_DISC_R      = 105.0;
W00_DISC_Y      = max(64.0, W00_HW * 1.15);
