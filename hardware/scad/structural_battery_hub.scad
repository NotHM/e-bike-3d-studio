// =============================================================================
// structural_battery_hub.scad — Master 14-Subcomponent CF/Si Structural Battery Hub
// Supports individual subpart export, real Boolean cutaway, axial explode & LOD:
//   openscad --backend Manifold -D 'SUBPART="all"' -D "CUTAWAY=0" -D "EXPLODE=0" ...
//   openscad --backend Manifold -D 'SUBPART="bms_pcb"' ...
//   openscad --backend Manifold -D "CUTAWAY=1" ...
// =============================================================================

include <structural_battery_hub/params.scad>
use <structural_battery_hub/w00_tire_rim.scad>
use <structural_battery_hub/w00_anode.scad>
use <structural_battery_hub/w00_electrolyte.scad>
use <structural_battery_hub/w00_cathode.scad>
use <structural_battery_hub/w00_led_halos.scad>
use <structural_battery_hub/w00_spokes_busbars.scad>
use <structural_battery_hub/w00_hub_barrel.scad>
use <structural_battery_hub/w00_halbach_rotor.scad>
use <structural_battery_hub/w00_stator_coils.scad>
use <structural_battery_hub/w00_bms_pcb.scad>
use <structural_battery_hub/w00_bearings_axle.scad>
use <structural_battery_hub/w00_endcaps.scad>
use <structural_battery_hub/w00_brake_disc.scad>
use <structural_battery_hub/w00_cassette.scad>

module structural_battery_hub_assembly() {
    if (subpart_enabled("tire_rim"))       subpart_w00_tire_rim();
    if (subpart_enabled("anode"))          subpart_w00_anode();
    if (subpart_enabled("electrolyte"))    subpart_w00_electrolyte();
    if (subpart_enabled("cathode"))        subpart_w00_cathode();
    if (subpart_enabled("led_halos"))      subpart_w00_led_halos();
    if (subpart_enabled("spokes_busbars")) subpart_w00_spokes_busbars();
    if (subpart_enabled("hub_barrel"))     subpart_w00_hub_barrel();
    if (subpart_enabled("halbach_rotor"))  subpart_w00_halbach_rotor();
    if (subpart_enabled("stator_coils"))   subpart_w00_stator_coils();
    if (subpart_enabled("bms_pcb"))        subpart_w00_bms_pcb();
    if (subpart_enabled("bearings_axle"))  subpart_w00_bearings_axle();
    if (subpart_enabled("endcaps"))        subpart_w00_endcaps();
    if (subpart_enabled("brake_disc"))     subpart_w00_brake_disc();
    if (subpart_enabled("cassette"))       subpart_w00_cassette();
}

structural_battery_hub_assembly();
