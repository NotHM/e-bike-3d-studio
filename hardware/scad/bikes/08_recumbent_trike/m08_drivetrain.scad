include <params.scad>
use <../../ebike_scad/drivetrain/iso606_sprockets.scad>
use <../../ebike_scad/drivetrain/iso606_chain.scad>
use <../../ebike_scad/drivetrain/cranks_derailleur.scad>

// Folding Recumbent Trike Multi-Pulley ISO 606 (12.70 mm) Drivetrain
// Delegates chain loop routing, idlers, guide tubes & crankset to ebike_scad/drivetrain/*.
module part_m08_drivetrain() {
    chain_y   = M08_CHAIN_Y; // -68 mm (right drive side)
    bx = M08_BB[0];        bz = M08_BB[2];
    rx = M08_REAR_AXLE[0]; rz = M08_REAR_AXLE[2];

    r_front  = eb_iso606_rp(48);
    r_rear   = eb_iso606_rp(16);
    r_idler  = eb_iso606_rp(10);
    r_jockey = eb_iso606_rp(8);

    front_idler = [340, 245];
    mid_idler   = [-180, 235];
    ret_pulley  = [240, 192];
    der_top     = [rx + 12, rz - 58];
    der_bot     = [rx + 28, rz - 116];

    // Telescoping front pedal boom & threaded BB shell
    color([0.16, 0.18, 0.22]) {
        tube_between([580, 0, 365], M08_BB, r = 24);
        eb_bb_shell(M08_BB, width = 95, od = 56, id = 36, $eb_lod = LOD);
    }

    // Bottom bracket spindle, crank arms & platform pedals
    eb_crankset(pos = M08_BB, arm_len = 145, q_factor = 196, pedal_w = 90, pedal_l = 78, $eb_lod = LOD);

    // Multi-pulley ISO 606 loop in XZ plane at y = chain_y
    pulleys = [
        [bx, bz, r_front, -1],
        [ret_pulley[0], ret_pulley[1], r_jockey, -1],
        [der_bot[0], der_bot[1], r_jockey, -1],
        [der_top[0], der_top[1], r_jockey,  1],
        [rx, rz, r_rear, -1],
        [mid_idler[0], mid_idler[1], r_idler,  1],
        [front_idler[0], front_idler[1], r_idler,  1]
    ];

    translate([0, chain_y, 0])
        rotate([90, 0, 0]) {
            color([0.16, 0.18, 0.22])
                translate([bx, bz, 0])
                    eb_sprocket(teeth = 48, b1 = ISO_B1_MULTI, bore_d = 24, $eb_lod = LOD);
            color([0.74, 0.78, 0.84])
                translate([rx, rz, 0])
                    eb_cassette(cog_teeth = [32, 28, 24, 21, 18, 16, 14, 12, 11],
                                active_idx = 5, pitch_z = 3.95, $eb_lod = LOD);
            eb_chain_loop_multipulley(pulleys, b1 = ISO_B1_MULTI, phase_mm = 0, $eb_lod = LOD);
        }

    // Twin machined toothed under-seat power idlers with integrated 6000-2RS bearings & spine brackets
    // Note: eb_chain_idler is already oriented in bike XZ plane (axle along Y).
    translate([front_idler[0], chain_y, front_idler[1]])
        eb_chain_idler(
            teeth          = 10,
            b1             = ISO_B1_MULTI,
            bore_d         = 10,
            keeper_flanges = true,
            spine_bracket  = true,
            spine_z        = 300 - front_idler[1],
            offset_y       = abs(chain_y + 40),
            $eb_lod        = LOD
        );
    translate([mid_idler[0], chain_y, mid_idler[1]])
        eb_chain_idler(
            teeth          = 10,
            b1             = ISO_B1_MULTI,
            bore_d         = 10,
            keeper_flanges = true,
            spine_bracket  = true,
            spine_z        = 275 - mid_idler[1],
            offset_y       = abs(chain_y + 40),
            $eb_lod        = LOD
        );

    // Lower return chain guide pulley + drop-hanger bracket
    translate([ret_pulley[0], chain_y, ret_pulley[1]])
        eb_chain_idler(
            teeth          = 8,
            b1             = ISO_B1_MULTI,
            bore_d         = 8,
            keeper_flanges = true,
            spine_bracket  = true,
            spine_z        = 286 - ret_pulley[1],
            offset_y       = abs(chain_y + 40),
            $eb_lod        = LOD
        );

    // Low-friction PTFE return chain guide sleeves with inboard billet support clips
    eb_chain_guide_tube([-420, chain_y, 188], [180, chain_y, 176], r = 8.2, clip_y = -40, spine_z = 239, $eb_lod = LOD);
    eb_chain_guide_tube([360, chain_y, 205],  [720, chain_y, 292], r = 8.2, clip_y = -40, spine_z = 249, $eb_lod = LOD);

    // Rear 9-speed derailleur hanger link, cage & twin 8T toothed jockey pulleys
    color([0.16, 0.18, 0.22]) {
        tube_between([rx, -M08_DROP_Y, rz], [rx + 8, -95, rz - 32], r = 7);
        tube_between([rx + 8, -95, rz - 32], [der_top[0], chain_y - 12, der_top[1]], r = 8);
        translate([(der_top[0] + der_bot[0]) / 2, chain_y - 10, (der_top[1] + der_bot[1]) / 2])
            rotate([0, -15.5, 0]) rounded_box([22, 8, 72], r = 3, segs = 2);
        for (jp = [der_top, der_bot]) {
            translate([jp[0], chain_y, jp[1]])
                rotate([90, 0, 0])
                    eb_sprocket(teeth = 8, b1 = ISO_B1_MULTI, bore_d = 6, bcd_holes = 0, bevel_tips = false, $eb_lod = LOD);
        }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) part_m08_drivetrain();
