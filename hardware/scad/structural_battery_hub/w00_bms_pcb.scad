// w00_bms_pcb.scad — Annular FR4 BMS PCB w/ 12 ICs, 6 MOSFET Heatsinks, Lugs & JST Header
include <params.scad>

module subpart_w00_bms_pcb() {
    translate([0, W00_HW * 0.56 + EXPLODE * 115, 0])
    rotate([90, 0, 0])
        pcb_smd_array(
            r_in     = W00_STATOR_R * 0.45,
            r_out    = W00_HUB_INNER_R * 0.94,
            pcb_h    = 4.5,
            n_ic     = 12,
            n_mosfet = 6,
            n_lugs   = 6
        );
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_bms_pcb();
