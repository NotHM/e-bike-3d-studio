// =============================================================================
// Model 07 — Trail Reverse Trike — Full Parametric Assembly (100% White-Label, mm)
// =============================================================================
include <params.scad>
use <m07_frame.scad>
use <m07_front_suspension.scad>
use <m07_front_wheel_right.scad>
use <m07_front_wheel_left.scad>
use <m07_swingarm.scad>
use <m07_shocks.scad>
use <m07_rear_wheel.scad>
use <m07_battery.scad>
use <m07_seat.scad>
use <m07_bars.scad>
use <m07_drivetrain.scad>
use <m07_lights.scad>
use <m07_fenders.scad>

module bike_assembly() {
    part_m07_frame();
    part_m07_front_suspension();
    part_m07_front_wheel_right();
    part_m07_front_wheel_left();
    part_m07_swingarm();
    part_m07_shocks();
    part_m07_rear_wheel();
    part_m07_battery();
    part_m07_seat();
    part_m07_bars();
    part_m07_drivetrain();
    part_m07_lights();
    part_m07_fenders();
}

bike_assembly();
