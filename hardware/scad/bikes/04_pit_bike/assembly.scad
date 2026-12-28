// =============================================================================
// Model 04 — Electric Pit Bike — Full Parametric Assembly (100% White-Label, mm)
// =============================================================================
include <params.scad>
use <m04_frame.scad>
use <m04_swingarm.scad>
use <m04_battery.scad>
use <m04_side_pod.scad>
use <m04_tank.scad>
use <m04_seat.scad>
use <m04_fork.scad>
use <m04_shocks.scad>
use <m04_front_wheel.scad>
use <m04_rear_wheel.scad>
use <m04_bars.scad>
use <m04_lights.scad>
use <m04_fenders.scad>

module bike_assembly() {
    part_m04_frame();
    part_m04_swingarm();
    part_m04_battery();
    part_m04_side_pod();
    part_m04_tank();
    part_m04_seat();
    part_m04_fork();
    part_m04_shocks();
    part_m04_front_wheel();
    part_m04_rear_wheel();
    part_m04_bars();
    part_m04_lights();
    part_m04_fenders();
}

bike_assembly();
