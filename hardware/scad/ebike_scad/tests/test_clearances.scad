// =============================================================================
// ebike_scad/tests/test_clearances.scad — Isolated Mating Pairs for Boolean QA
// =============================================================================
// Exports one solid per invocation via:
//   -D PAIR="<id>" -D ROLE="a"|"b" [-D OPEN_RATIO=0.5]
// verify_library.py computes exact manifold3d intersection volume (0.000 mm^3).
// =============================================================================

PAIR       = "caliper2_rotor";
ROLE       = "a";
OPEN_RATIO = 0;

include <../core/config.scad>
include <../drivetrain/iso606_sprockets.scad>
use <../drivetrain/iso606_chain.scad>
use <../wheels/tires_rims.scad>
use <../wheels/brakes.scad>
use <../wheels/structural_battery_hub.scad>
use <../wheels/hubless_donut_motor.scad>
use <../body/fenders_racks.scad>
use <../body/compartments.scad>

// 1. sprocket_chain_2s: ISO 606 44T sprocket vs closed chain loop at exact solved C
if (PAIR == "sprocket_chain_2s") {
    sol     = eb_chain_solve_center_dist(44, 18, 430.0);
    c_exact = sol[0];
    info    = eb_chain_path_info_2s(0, 0, 44, c_exact, 0, 18);
    // Align roller directly into tooth valley on sprocket 1 (angle = 180 deg)
    phase   = info[9] / 2;
    if (ROLE == "a") {
        // Sprocket 1 tooth valley is at +X (0 deg); rotate 180 deg to face outer wrap
        rotate([0, 0, 180])
            eb_sprocket(teeth = 44, b1 = EB_ISO_B1_SINGLE, bore_d = 22.0, bevel_tips = true);
    } else {
        eb_chain_loop_2s(0, 0, 44, c_exact, 0, 18, b1 = EB_ISO_B1_SINGLE, phase_mm = phase);
    }
}

// 2. caliper2_rotor: twin-piston slotted caliper vs 203 mm x 4.0 mm rotor
else if (PAIR == "caliper2_rotor") {
    if (ROLE == "a") {
        translate([0, 0, 101.5 - 9.0])
            eb_caliper_hydraulic(
                pistons      = 2,
                body_w       = 56,
                body_h       = 40,
                body_d       = 27,
                rotor_thick  = 4.0,
                throat_clear = 1.0,
                mount        = "post"
            );
    } else {
        eb_disc_rotor(od = 203, thick = 4.0, bcd = 44, style = "drilled");
    }
}

// 3. caliper4_rotor: hubless 4-piston radial caliper vs perimeter wave rotor
else if (PAIR == "caliper4_rotor") {
    if (ROLE == "a") {
        eb_hubless_radial_caliper(bore_r = 150, airgap_mm = 1.0, thick = 6.0);
    } else {
        eb_hubless_wave_disc(bore_r = 150, airgap_mm = 1.0, lobes = 24, thick = 6.0);
    }
}

// 4. hubless_airgap: stator vs rotor (exact 1.00 mm radial airgap)
else if (PAIR == "hubless_airgap") {
    if (ROLE == "a") {
        eb_hubless_stator(bore_r = 150, airgap_mm = 1.0);
    } else {
        eb_hubless_rotor(bore_r = 150, airgap_mm = 1.0);
    }
}

// 5. hinge_knuckles_0 / _05 / _1: housing vs lid rotated by $eb_open * 110 deg
else if (PAIR == "hinge_knuckles_0" || PAIR == "hinge_knuckles_05" || PAIR == "hinge_knuckles_1") {
    ang = (PAIR == "hinge_knuckles_0") ? 0
        : (PAIR == "hinge_knuckles_05") ? 55
        : 110;
    if (ROLE == "a") {
        eb_hinge_knuckles(total_len = 72, knuckle_od = 11, pin_d = 4.0, role = "housing");
    } else {
        rotate([0, ang, 0])
            eb_hinge_knuckles(total_len = 72, knuckle_od = 11, pin_d = 4.0, role = "lid");
    }
}

// 6. fender_tire: crowned swept fender (radial_gap = 15 mm) vs knobby tire carcass
else if (PAIR == "fender_tire") {
    if (ROLE == "a") {
        eb_fender_crowned(wheel_r = 330, tire_hw = 65, radial_gap = 15, start_deg = 35, end_deg = 145);
    } else {
        eb_tire_carcass(outer_r = 330, tube_r = 65, tread = "knobby");
    }
}

// 7. sbh_endcaps_disc: structural battery hub endcaps vs outboard brake disc
else if (PAIR == "sbh_endcaps_disc") {
    if (ROLE == "a") {
        eb_sbh_endcaps();
    } else {
        eb_sbh_brake_disc();
    }
}

// 8. sbh_anode_elec: anode ring vs electrolyte separator
else if (PAIR == "sbh_anode_elec") {
    if (ROLE == "a") {
        eb_sbh_anode();
    } else {
        eb_sbh_electrolyte();
    }
}

// 9. sbh_elec_cathode: electrolyte separator vs cathode ring
else if (PAIR == "sbh_elec_cathode") {
    if (ROLE == "a") {
        eb_sbh_electrolyte();
    } else {
        eb_sbh_cathode();
    }
}

// 10. sbh_spokes_led: busbar CFRP spokes vs LED halo channels
else if (PAIR == "sbh_spokes_led") {
    if (ROLE == "a") {
        eb_sbh_spokes_busbars();
    } else {
        eb_sbh_led_halos();
    }
}

else {
    assert(false, str("Unknown PAIR: ", PAIR));
}
