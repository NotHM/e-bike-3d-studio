// =============================================================================
// Model 03 — Cafe Cargo Moped — Full Parametric Assembly (100% White-Label, mm)
// =============================================================================
include <params.scad>
use <m03_frame.scad>
use <m03_swingarm.scad>
use <m03_phone_pod.scad>
use <m03_battery.scad>
use <m03_basket.scad>
use <m03_seat.scad>
use <m03_fork.scad>
use <m03_shocks.scad>
use <m03_front_wheel.scad>
use <m03_rear_wheel.scad>
use <m03_bars.scad>
use <m03_lights.scad>
use <m03_drivetrain.scad>
use <m03_fenders.scad>

module bike_assembly() {
    part_m03_frame();
    part_m03_swingarm();
    part_m03_phone_pod();
    part_m03_battery();
    part_m03_basket();
    part_m03_seat();
    part_m03_fork();
    part_m03_shocks();
    part_m03_front_wheel();
    part_m03_rear_wheel();
    part_m03_bars();
    part_m03_lights();
    part_m03_drivetrain();
    part_m03_fenders();
}

bike_assembly();
