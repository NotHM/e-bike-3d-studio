// =============================================================================
// ebike_scad/std.scad — Umbrella Standard Library Entrypoint (25 Modules)
// =============================================================================
// Topological include order:
//   core/ -> hardware/ -> wheels/ -> drivetrain/ -> chassis/ -> body/
// Usage:
//   include <ebike_scad/std.scad>
//   include <ebike_scad/presets/bike_presets.scad>  // optional model specs
// =============================================================================

// 1. Core Foundation
include <core/config.scad>
include <core/math.scad>
include <core/sweep_loft.scad>
include <core/anchors.scad>

// 2. Reusable Hardware & Fasteners
include <hardware/fasteners.scad>
include <hardware/bearings_joints.scad>
include <hardware/electrical_hardware.scad>
include <hardware/billet_plates.scad>

// 3. Wheels, Tires, Brakes & Hub/Hubless Motors
include <wheels/tires_rims.scad>
include <wheels/brakes.scad>
include <wheels/structural_battery_hub.scad>
include <wheels/hubless_donut_motor.scad>

// 4. ISO 606 (12.70 mm Pitch) Drivetrain
include <drivetrain/iso606_sprockets.scad>
include <drivetrain/iso606_chain.scad>
include <drivetrain/cranks_derailleur.scad>

// 5. Chassis Frames & Suspension
include <chassis/frames.scad>
include <chassis/suspension.scad>

// 6. Bodywork, Ergonomics, Compartments & Cockpit
include <body/fenders_racks.scad>
include <body/seats.scad>
include <body/compartments.scad>
include <body/cockpit_lighting.scad>

// 7. Composite & Cast Frame / Fork / Wheel Mold Tooling & Pre-Made Framebuilding Shells
include <molds/mold_core.scad>
include <molds/frame_mold.scad>
include <molds/fork_mold.scad>
include <molds/wheel_mold.scad>
include <molds/frame_shells.scad>
include <molds/recumbent_aeromobile_mold.scad>
