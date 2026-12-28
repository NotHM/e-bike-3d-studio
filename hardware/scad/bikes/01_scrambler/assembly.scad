// =============================================================================
// Model 01 — Trail Scrambler — Full Parametric Assembly (100% White-Label, mm)
// =============================================================================
include <params.scad>
use <m01_frame.scad>
use <m01_swingarm.scad>
use <m01_tank.scad>
use <m01_battery.scad>
use <m01_seat.scad>
use <m01_fork.scad>
use <m01_shocks.scad>
use <m01_front_wheel.scad>
use <m01_rear_wheel.scad>
use <m01_bars.scad>
use <m01_lights.scad>
use <m01_drivetrain.scad>
use <m01_fenders.scad>

module bike_assembly() {
    part_m01_frame();
    part_m01_swingarm();
    part_m01_tank();
    part_m01_battery();
    part_m01_seat();
    part_m01_fork();
    part_m01_shocks();
    part_m01_front_wheel();
    part_m01_rear_wheel();
    part_m01_bars();
    part_m01_lights();
    part_m01_drivetrain();
    part_m01_fenders();
}

bike_assembly();
