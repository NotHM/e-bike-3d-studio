// =============================================================================
// Model 06 — Cruiser Reverse Trike — Full Parametric Assembly (100% White-Label, mm)
// =============================================================================
include <params.scad>
use <m06_frame.scad>
use <m06_front_suspension.scad>
use <m06_front_wheel_right.scad>
use <m06_front_wheel_left.scad>
use <m06_rear_wheel.scad>
use <m06_drivetrain.scad>
use <m06_battery.scad>
use <m06_seat.scad>
use <m06_bars.scad>
use <m06_lights.scad>

module bike_assembly() {
    part_m06_frame();
    part_m06_front_suspension();
    part_m06_front_wheel_right();
    part_m06_front_wheel_left();
    part_m06_rear_wheel();
    part_m06_drivetrain();
    part_m06_battery();
    part_m06_seat();
    part_m06_bars();
    part_m06_lights();
}

bike_assembly();
