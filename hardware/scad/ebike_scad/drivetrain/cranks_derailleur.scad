// =============================================================================
// ebike_scad/drivetrain/cranks_derailleur.scad — BB Shell, Crankset, Derailleur,
//                                                Chain Guide Tubes & Full Assembly
// =============================================================================
// Pure OpenSCAD, use-safe (zero top-level geometry), white-label.
// Canonical frame: millimeters (mm), +X forward, +Y left (disc side), +Z up.
// Right-side chainline sits at Y < 0.
// =============================================================================

include <../core/config.scad>
include <iso606_sprockets.scad>
use <../core/sweep_loft.scad>
use <../core/math.scad>
use <../hardware/fasteners.scad>
use <iso606_chain.scad>

// @module eb_bb_shell
// @summary Bottom bracket shell (axis along Y) with chamfered bearing-cup shoulders.
// @param pos Center position [x, y, z] in mm.
// @param width Overall shell width along Y (mm).
// @param od Outer shell diameter (mm).
// @param id Inner bearing bore diameter (mm).
// @print_ready false
module eb_bb_shell(pos = [0, 0, 0], width = 136, od = 64, id = 38) {
    eb_assert_wall((od - id) / 2, "eb_bb_shell wall");
    fn    = eb_fn("med");
    lip_w = min(6, width * 0.08);

    eb_color("dark_metal")
    translate(pos)
        rotate([90, 0, 0])
            difference() {
                union() {
                    cylinder(d = od, h = width - 2 * lip_w, center = true, $fn = fn);
                    // Stepped bearing-cup end flanges
                    for (sz = [-1, 1]) {
                        translate([0, 0, sz * (width / 2 - lip_w / 2)])
                            cylinder(d1 = od + 3, d2 = od, h = lip_w, center = true, $fn = fn);
                    }
                }
                cylinder(d = id, h = width + 2.0, center = true, $fn = fn);
            }
}

// @module eb_crankset
// @summary Twin sculpted alloy crank arms, BB spindle, and wide platform pedals.
// @param pos Bottom bracket center [x, y, z] in mm.
// @param arm_len Center-to-center crank arm length (mm).
// @param q_factor Lateral spacing between crank-arm centers (mm).
// @param pedal_w Pedal length along X (mm).
// @param pedal_l Pedal width along Y (mm).
// @print_ready false
module eb_crankset(pos = [0, 0, 0], arm_len = 148, q_factor = 176, pedal_w = 96, pedal_l = 82) {
    arm_y   = q_factor / 2;
    pedal_y = arm_y + pedal_l / 2 + 12;
    fn      = eb_fn("low");
    lod     = is_undef($eb_lod) ? 0 : $eb_lod;

    translate(pos) {
        // Hardened chromoly bottom bracket spindle
        eb_color("steel")
            rotate([90, 0, 0])
                cylinder(d = 22, h = q_factor + 28, center = true, $fn = fn);

        // Right (-1, drive side) & left (+1) crank arms 180 deg opposed
        for (side = [-1, 1]) {
            yy = side * arm_y;
            py = side * pedal_y;
            az = -side * arm_len;

            // Sculpted tapered crank arm
            eb_color("dark_metal")
            hull() {
                translate([0, yy, 0])
                    rotate([90, 0, 0])
                        cylinder(d = 32, h = 13, center = true, $fn = fn);
                translate([0, yy, az])
                    rotate([90, 0, 0])
                        cylinder(d = 24, h = 13, center = true, $fn = fn);
            }

            // Crank self-extracting bolt cap
            eb_color("billet")
                translate([0, yy + side * 6.5, 0])
                    rotate([90, 0, 0])
                        cylinder(d = 18, h = 5, center = true, $fn = fn);

            // Pedal spindle
            eb_color("steel")
                translate([0, (yy + py) / 2, az])
                    rotate([90, 0, 0])
                        cylinder(d = 12, h = abs(py - yy) + 18, center = true, $fn = fn);

            // Platform pedal body with center cutout relief at LOD 0
            eb_color("tire")
                translate([0, py, az])
                    if (lod <= 0) {
                        difference() {
                            eb_chamfered_box([pedal_w, pedal_l, 18], bevel = 2.5, r = 6, segs = 3);
                            for (sx = [-1, 1]) {
                                translate([sx * pedal_w * 0.24, 0, 0])
                                    eb_rounded_box([pedal_w * 0.28, pedal_l * 0.56, 22], r = 4, segs = 2);
                            }
                        }
                    } else {
                        eb_rounded_box([pedal_w, pedal_l, 18], r = 5, segs = 2);
                    }
        }
    }
}

// @module eb_derailleur_rear
// @summary Rear derailleur hanger link, parallelogram body, cage plates, and twin toothed
//          jockey pulleys positioned beneath the active rear cassette cog.
// @param rx Rear axle X coordinate (mm).
// @param rz Rear axle Z coordinate (mm).
// @param chain_y Active chainline Y coordinate (mm, < 0 for right drive side).
// @param N_rear Active rear cog tooth count.
// @param cage_len Vertical spacing between guide and tension jockey pulleys (mm).
// @param jockey_teeth Tooth count for both jockey pulleys.
// @param b1 Chain inner width (mm).
// @print_ready false
module eb_derailleur_rear(
    rx,
    rz,
    chain_y,
    N_rear       = 16,
    cage_len     = 50,
    jockey_teeth = 11,
    b1           = EB_ISO_B1_MULTI
) {
    r_rear   = eb_iso606_rp(N_rear);
    r_jock   = eb_iso606_rp(jockey_teeth);
    j_thick  = eb_iso606_tooth_t(b1);
    p_guide  = [rx + 14, chain_y, rz - r_rear - r_jock - 10];
    p_tens   = [rx + 26, chain_y, p_guide[2] - cage_len];
    mid_pt   = eb_vlerp(p_guide, p_tens, 0.5);
    cage_ang = atan2(p_tens[0] - p_guide[0], p_guide[2] - p_tens[2]);
    plate_len = eb_vlen(eb_vsub(p_tens, p_guide)) + r_jock * 2.1;

    // B-knuckle hanger & parallelogram link
    eb_color("billet") {
        eb_tube_between([rx, chain_y - 16, rz], [p_guide[0] - 4, chain_y - 14, p_guide[2] + 18], r = 7.0);
        eb_tube_between([p_guide[0] - 4, chain_y - 14, p_guide[2] + 18], [p_guide[0], chain_y - 9, p_guide[2]], r = 7.5);
    }

    // Twin anodized jockey-cage side plates flanking the toothed pulleys
    eb_color("dark_metal")
    for (sy = [-1, 1]) {
        translate([mid_pt[0], chain_y + sy * (j_thick / 2 + 4.2), mid_pt[2]])
            rotate([0, cage_ang, 0])
                eb_rounded_box([r_jock * 1.65, 3.0, plate_len], r = 4, segs = 2);
    }

    // Twin toothed jockey pulleys + axle bolts
    for (jp = [p_guide, p_tens]) {
        translate([jp[0], chain_y, jp[1] * 0 + jp[2]])
            rotate([90, 0, 0]) {
                eb_color("anode")
                    eb_sprocket(
                        teeth      = jockey_teeth,
                        thickness  = j_thick,
                        b1         = b1,
                        bore_d     = 6,
                        bcd_holes  = 0,
                        bevel_tips = false
                    );
                eb_color("steel")
                    cylinder(d = 6, h = j_thick + 14, center = true, $fn = eb_fn("low"));
            }
    }
}

// @module eb_chain_guide_tube
// @summary Low-friction PTFE chain guide tube between 3D endpoints p1 and p2 with flared
//          entry collars and optional inboard billet support clip to a frame spine.
// @param p1 Start point [x, y, z] in mm.
// @param p2 End point [x, y, z] in mm.
// @param r Outer tube radius (mm).
// @param clip_y Optional Y plane of inboard support arm (undef = no bracket).
// @param spine_z Optional Z coordinate of frame spine mounting point (undef = no bracket).
// @print_ready false
module eb_chain_guide_tube(p1, p2, r = 8.2, clip_y = undef, spine_z = undef) {
    vec   = eb_vsub(p2, p1);
    len_t = eb_vlen(vec);
    if (len_t > 1e-3 && r > 0) {
        t_hat = eb_vnorm(vec);
        lod   = is_undef($eb_lod) ? 0 : $eb_lod;
        wall  = min(2.2, r * 0.35);

        eb_color("tire")
        if (lod <= 0 && r > wall + 1.5) {
            difference() {
                union() {
                    eb_tube_between(p1, p2, r = r);
                    // Subtle flared entry collars
                    eb_tube_between(p1, eb_vadd(p1, eb_vscale(t_hat, min(10, len_t * 0.15))), r = r + 1.8);
                    eb_tube_between(eb_vsub(p2, eb_vscale(t_hat, min(10, len_t * 0.15))), p2, r = r + 1.8);
                }
                eb_tube_between(
                    eb_vsub(p1, eb_vscale(t_hat, 1.0)),
                    eb_vadd(p2, eb_vscale(t_hat, 1.0)),
                    r = r - wall
                );
            }
        } else {
            eb_tube_between(p1, p2, r = r);
        }

        if (!is_undef(clip_y) && !is_undef(spine_z)) {
            mid  = eb_vlerp(p1, p2, 0.5);
            y_hi = max(mid[1], clip_y);
            y_lo = min(mid[1], clip_y);
            eb_color("billet") {
                translate([mid[0], (y_hi + y_lo) / 2, mid[2]])
                    eb_rounded_box([12, (y_hi - y_lo) + 10, 12], r = 2, segs = 1);
                translate([mid[0], clip_y, (mid[2] + spine_z) / 2])
                    eb_rounded_box([12, 10, abs(spine_z - mid[2]) + 14], r = 2, segs = 1);
            }
        }
    }
}

// @module eb_bike_drivetrain_iso606
// @summary Complete canonical-frame ISO 606 bike drivetrain assembly: BB shell, crankset,
//          front chainring, multi-speed cassette, closed roller chain, and rear derailleur.
// @param bb_scad Bottom bracket center [x, y, z] in mm.
// @param rear_scad Rear axle center [x, y, z] in mm.
// @param N_front Front chainring tooth count.
// @param N_rear Active rear cog tooth count (used for exact tangent chain wrapping).
// @param cassette_list Cassette cog tooth counts ordered inboard -> outboard.
// @param active_cog_idx Index in cassette_list aligned at chain_y_scad.
// @param chain_y_scad Active chainline Y coordinate in mm (< 0 right drive side).
// @param arm_len Crank arm length (mm).
// @param b1 Chain inner width (mm).
// @print_ready false
module eb_bike_drivetrain_iso606(
    bb_scad,
    rear_scad,
    N_front        = 44,
    N_rear         = 16,
    cassette_list  = [28, 24, 21, 18, 16, 14, 12],
    active_cog_idx = 4,
    chain_y_scad   = -80,
    arm_len        = 148,
    b1             = EB_ISO_B1_MULTI
) {
    bx = bb_scad[0];
    bz = bb_scad[2];
    rx = rear_scad[0];
    rz = rear_scad[2];

    info      = eb_chain_path_info_2s(bx, bz, N_front, rx, rz, N_rear);
    r_rear    = info[1];
    a_top     = info[4];
    a_bot     = info[5];
    step_u    = info[11] / info[12];
    // Align rear cog tooth valley with the nearest seated chain roller at top tangent exit
    idx_s2    = (info[9] + info[8]) / step_u;
    a_rear_ph = a_top + ((round(idx_s2) - idx_s2) * step_u / r_rear) * 180 / PI;
    pitch_z   = (len(cassette_list) >= 9) ? 3.95 : 4.80;

    // Right-side chain plane: rotate([90, 0, 0]) maps local (x, y, z) -> world (x, -z, y)
    translate([0, chain_y_scad, 0])
        rotate([90, 0, 0]) {
            eb_color("dark_metal")
                translate([bx, bz, 0])
                    rotate([0, 0, a_bot])
                        eb_sprocket(teeth = N_front, b1 = b1, bore_d = 24);

            eb_color("steel")
                translate([rx, rz, 0])
                    rotate([0, 0, a_rear_ph])
                        eb_cassette(
                            cog_teeth  = cassette_list,
                            pitch_z    = pitch_z,
                            active_idx = active_cog_idx
                        );

            eb_color("gunmetal")
                eb_chain_loop_2s(bx, bz, N_front, rx, rz, N_rear, b1 = b1);
        }

    // Bottom bracket shell and crankset sized cleanly outside the drive chainline
    q_eff = max(176, 2 * (abs(chain_y_scad) + 18));
    eb_bb_shell(pos = [bx, 0, bz], width = min(136, max(68, q_eff - 36)));
    eb_crankset(pos = [bx, 0, bz], arm_len = arm_len, q_factor = q_eff);

    // Rear derailleur positioned beneath the active rear cassette cog
    eb_derailleur_rear(rx = rx, rz = rz, chain_y = chain_y_scad, N_rear = N_rear, b1 = b1);
}
