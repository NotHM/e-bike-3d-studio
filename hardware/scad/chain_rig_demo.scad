// =============================================================================
// chain_rig_demo.scad — Phase 1 Standalone ISO 12.70 mm Chain & Sprocket
//                       Verification Rig (44T Front -> 16T Rear, Exact Even L)
// =============================================================================
// Solved exact center distance for 44T -> 16T, L = 100 links (1270.00 mm pitch):
// Verify exact closure (< 0.05 mm) in verify_cad_and_chain.py!
// =============================================================================

include <lib/constants.scad>
include <lib/drivetrain_iso127.scad>

RIG_N1 = 44;
RIG_N2 = 16;
RIG_C  = 440.429; // exact closed-loop center distance for L=100 even links (err < 0.001 mm)!
RIG_PART = is_undef(RIG_PART) ? "all" : RIG_PART;

if (RIG_PART == "front_sprocket") {
    iso127_sprocket(teeth = RIG_N1, b1 = ISO_B1_SINGLE, bore_d = 24);
} else if (RIG_PART == "rear_sprocket") {
    iso127_sprocket(teeth = RIG_N2, b1 = ISO_B1_SINGLE, bore_d = 24);
} else if (RIG_PART == "inner_link") {
    iso127_inner_link(b1 = ISO_B1_SINGLE, include_rollers = true);
} else if (RIG_PART == "outer_link") {
    iso127_outer_link(b1 = ISO_B1_SINGLE);
} else {
    // Full static assembly preview
    info = iso127_chain_path_info(0, 0, RIG_N1, -RIG_C, 0, RIG_N2);
    echo(str("CHAIN_INFO rp1=", info[0], " rp2=", info[1],
             " total_len=", info[11], " links=", info[12],
             " target_len=", info[12] * ISO_PITCH,
             " err_mm=", info[11] - info[12] * ISO_PITCH));
    rotate([0, 0, info[5]])
        iso127_sprocket(teeth = RIG_N1, b1 = ISO_B1_SINGLE, bore_d = 24);
    translate([-RIG_C, 0, 0])
        rotate([0, 0, info[4]])
            iso127_sprocket(teeth = RIG_N2, b1 = ISO_B1_SINGLE, bore_d = 24);
    iso127_chain_loop_2d_plane(0, 0, RIG_N1, -RIG_C, 0, RIG_N2, b1 = ISO_B1_SINGLE);
}
