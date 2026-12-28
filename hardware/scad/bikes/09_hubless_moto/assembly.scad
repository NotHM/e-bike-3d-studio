// =============================================================================
// Model 09 — Hubless Supermoto — Full Parametric Assembly (100% White-Label, mm)
// =============================================================================
include <params.scad>
use <m09_frame.scad>
use <m09_battery.scad>
use <m09_tank.scad>
use <m09_seat.scad>
use <m09_swingarm.scad>
use <m09_shocks.scad>
use <m09_stator.scad>
use <m09_cables.scad>
use <m09_bearing.scad>
use <m09_rotor.scad>
use <m09_rear_wheel.scad>
use <m09_brake_disc.scad>
use <m09_caliper.scad>
use <m09_fork.scad>
use <m09_front_wheel.scad>
use <m09_bars.scad>
use <m09_lights.scad>
use <m09_fenders.scad>

module bike_assembly() {
    part_m09_frame();
    part_m09_battery();
    part_m09_tank();
    part_m09_seat();
    part_m09_swingarm();
    part_m09_shocks();
    part_m09_stator();
    part_m09_cables();
    part_m09_bearing();
    part_m09_rotor();
    part_m09_rear_wheel();
    part_m09_brake_disc();
    part_m09_caliper();
    part_m09_fork();
    part_m09_front_wheel();
    part_m09_bars();
    part_m09_lights();
    part_m09_fenders();
}

bike_assembly();
