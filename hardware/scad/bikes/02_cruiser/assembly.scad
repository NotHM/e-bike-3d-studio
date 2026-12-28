// =============================================================================
// Model 02 — Fat-Tire Cruiser — Full Parametric Assembly (100% White-Label, mm)
// =============================================================================
include <params.scad>
use <m02_frame.scad>
use <m02_swingarm.scad>
use <m02_tank.scad>
use <m02_seat.scad>
use <m02_sissybar.scad>
use <m02_fork.scad>
use <m02_shocks.scad>
use <m02_front_wheel.scad>
use <m02_rear_wheel.scad>
use <m02_bars.scad>
use <m02_lights.scad>
use <m02_drivetrain.scad>
use <m02_fenders.scad>

module bike_assembly() {
    part_m02_frame();
    part_m02_swingarm();
    part_m02_tank();
    part_m02_seat();
    part_m02_sissybar();
    part_m02_fork();
    part_m02_shocks();
    part_m02_front_wheel();
    part_m02_rear_wheel();
    part_m02_bars();
    part_m02_lights();
    part_m02_drivetrain();
    part_m02_fenders();
}

bike_assembly();
