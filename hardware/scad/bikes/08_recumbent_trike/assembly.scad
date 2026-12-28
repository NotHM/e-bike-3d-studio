// =============================================================================
// Model 08 — Folding Recumbent Trike — Full Parametric Assembly (100% White-Label, mm)
// =============================================================================
include <params.scad>
use <m08_frame.scad>
use <m08_front_wheel_right.scad>
use <m08_front_wheel_left.scad>
use <m08_rear_wheel.scad>
use <m08_seat.scad>
use <m08_bars.scad>
use <m08_drivetrain.scad>
use <m08_battery.scad>
use <m08_lights.scad>

module bike_assembly() {
    part_m08_frame();
    part_m08_front_wheel_right();
    part_m08_front_wheel_left();
    part_m08_rear_wheel();
    part_m08_seat();
    part_m08_bars();
    part_m08_drivetrain();
    part_m08_battery();
    part_m08_lights();
}

bike_assembly();
