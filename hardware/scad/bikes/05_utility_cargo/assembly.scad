// =============================================================================
// Model 05 — Modular Utility Cargo Moped — Full Parametric Assembly (100% White-Label, mm)
// =============================================================================
include <params.scad>
use <m05_frame.scad>
use <m05_battery.scad>
use <m05_body_shell.scad>
use <m05_cargo_doors.scad>
use <m05_seat.scad>
use <m05_swingarm.scad>
use <m05_shocks.scad>
use <m05_fork.scad>
use <m05_front_wheel.scad>
use <m05_rear_wheel.scad>
use <m05_bars.scad>
use <m05_lights.scad>
use <m05_cargo_rack.scad>

module bike_assembly() {
    part_m05_frame();
    part_m05_battery();
    part_m05_body_shell();
    part_m05_cargo_doors();
    part_m05_seat();
    part_m05_swingarm();
    part_m05_shocks();
    part_m05_fork();
    part_m05_front_wheel();
    part_m05_rear_wheel();
    part_m05_bars();
    part_m05_lights();
    part_m05_cargo_rack();
}

bike_assembly();
