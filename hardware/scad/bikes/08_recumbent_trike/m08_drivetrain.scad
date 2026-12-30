include <params.scad>

// Analytical multi-pulley tangent ISO 606 (12.70 mm) closed-loop chain solver in 2D XY plane
// Each pulley: [cx, cy, r, dir] where dir = -1 (CW) or +1 (CCW)
function m08_tan_alpha(a, b) =
    let(
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        d  = sqrt(dx * dx + dy * dy),
        phi = atan2(dy, dx),
        s = max(-0.98, min(0.98, (a[3] * a[2] - b[3] * b[2]) / max(0.01, d)))
    )
    phi + asin(s);

function m08_mod360(a) = ((a % 360) + 360) % 360;

// Build flat list of segments: [type (0=arc, 1=line), p0..p4, len]
function m08_chain_segments(pulleys) =
    let(
        n = len(pulleys),
        alphas = [for (i = [0 : n - 1]) m08_tan_alpha(pulleys[i], pulleys[(i + 1) % n])]
    )
    [
        for (i = [0 : n - 1])
            let(
                p     = pulleys[i],
                q     = pulleys[(i + 1) % n],
                prev  = (i - 1 + n) % n,
                a_in  = alphas[prev] - p[3] * 90,
                a_out = alphas[i] - p[3] * 90,
                sweep = (p[3] > 0) ? m08_mod360(a_out - a_in) : -m08_mod360(a_in - a_out),
                alen  = p[2] * abs(sweep) * PI / 180,
                x0    = p[0] + p[2] * cos(a_out),
                y0    = p[1] + p[2] * sin(a_out),
                q_in  = alphas[i] - q[3] * 90,
                x1    = q[0] + q[2] * cos(q_in),
                y1    = q[1] + q[2] * sin(q_in),
                llen  = sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0))
            )
            each [
                [0, p[0], p[1], p[2], a_in, sweep, alen],
                [1, x0, y0, x1, y1, alphas[i], llen]
            ]
    ];

function m08_cum_lengths(segs, i = 0, acc = 0) =
    (i >= len(segs)) ? [] : concat([acc], m08_cum_lengths(segs, i + 1, acc + segs[i][6]));

function m08_sum_len(segs, i = 0) =
    (i >= len(segs)) ? 0 : segs[i][6] + m08_sum_len(segs, i + 1);

function m08_find_seg(segs, cums, s, i = 0) =
    (i >= len(segs) - 1) ? i :
    (s <= cums[i] + segs[i][6]) ? i :
    m08_find_seg(segs, cums, s, i + 1);

function m08_sample_path(segs, cums, total, s_raw) =
    let(
        s   = ((s_raw % total) + total) % total,
        idx = m08_find_seg(segs, cums, s),
        seg = segs[idx],
        f   = (seg[6] > 1e-5) ? max(0, min(1, (s - cums[idx]) / seg[6])) : 0
    )
    (seg[0] == 0) ?
        let(a = seg[4] + seg[5] * f)
        [seg[1] + seg[3] * cos(a), seg[2] + seg[3] * sin(a)]
    :
        [seg[1] + (seg[3] - seg[1]) * f, seg[2] + (seg[4] - seg[2]) * f];

module m08_power_idler_mount(ix, iz, spine_z, r_idler, chain_y) {
    // Toothed 10T power idler + twin anodized chain-keeper flanges
    translate([ix, chain_y, iz])
        rotate([90, 0, 0]) {
            color([0.16, 0.18, 0.22])
                iso127_sprocket(teeth = 10, b1 = ISO_B1_MULTI, bore_d = 10, bcd_holes = 0, bevel_tips = false);
            color([0.78, 0.82, 0.88]) {
                for (sz = [-5.5, 5.5])
                    translate([0, 0, sz]) cylinder(r = r_idler + 4.5, h = 2.0, center = true, $fn = FN_LOW);
            }
        }
    // CNC billet spine bracket stepping inboard at y = -40 (above power chain), then steel axle stub
    color([0.78, 0.82, 0.88]) {
        translate([ix, -20, spine_z]) rounded_box([22, 46, 18], r = 3, segs = 2);
        translate([ix, -40, (spine_z + iz) / 2]) rounded_box([18, 12, abs(spine_z - iz) + 18], r = 3, segs = 2);
    }
    color([0.68, 0.72, 0.78])
    translate([ix, (-40 + chain_y - 10) / 2, iz])
        rotate([90, 0, 0]) cylinder(r = 6, h = abs(chain_y - (-40)) + 16, center = true, $fn = FN_LOW);
}

module part_m08_drivetrain() {
    chain_y   = M08_CHAIN_Y; // -68 mm (right drive side)
    bx = M08_BB[0];        bz = M08_BB[2];
    rx = M08_REAR_AXLE[0]; rz = M08_REAR_AXLE[2];

    r_front  = iso127_rp(48);
    r_rear   = iso127_rp(16);
    r_idler  = iso127_rp(10);
    r_jockey = iso127_rp(8);

    front_idler = [340, 245];
    mid_idler   = [-180, 235];
    ret_pulley  = [240, 192];
    der_top     = [rx + 12, rz - 58];
    der_bot     = [rx + 28, rz - 116];

    // Telescoping front pedal boom & threaded BB shell
    color([0.16, 0.18, 0.22]) {
        tube_between([580, 0, 365], M08_BB, r = 24);
        bb_shell(M08_BB, width = 95, od = 56, id = 36);
    }

    // Bottom bracket spindle, crank arms & platform pedals
    arm_y   = 98;
    pedal_y = 145;
    arm_len = 145;
    color([0.74, 0.78, 0.84])
    translate(M08_BB) rotate([90, 0, 0]) cylinder(d = 22, h = arm_y * 2 + 12, center = true, $fn = FN_LOW);
    for (side = [-1, 1]) {
        yy = side * arm_y;
        py = side * pedal_y;
        az = -side * arm_len;
        color([0.16, 0.18, 0.22])
            translate([bx, yy, bz + az * 0.48]) rounded_box([24, 12, arm_len], r = 3, segs = 2);
        color([0.74, 0.78, 0.84])
            translate([bx, (yy + py) / 2, bz + az * 0.92]) rotate([90, 0, 0])
                cylinder(d = 12, h = abs(py - yy) + 18, center = true, $fn = FN_LOW);
        color([0.14, 0.16, 0.20])
            translate([bx, py, bz + az * 0.92]) rounded_box([90, 78, 16], r = 4, segs = 2);
    }

    // Front 48T chainring, rear 10-speed cassette & multi-idler ISO 606 roller chain in XZ plane at y = chain_y
    pulleys = [
        [bx, bz, r_front, -1],
        [ret_pulley[0], ret_pulley[1], r_jockey, -1],
        [der_bot[0], der_bot[1], r_jockey, -1],
        [der_top[0], der_top[1], r_jockey,  1],
        [rx, rz, r_rear, -1],
        [mid_idler[0], mid_idler[1], r_idler,  1],
        [front_idler[0], front_idler[1], r_idler,  1]
    ];
    segs  = m08_chain_segments(pulleys);
    cums  = m08_cum_lengths(segs);
    total = m08_sum_len(segs);
    n_links = 2 * round(total / (2 * ISO_PITCH));
    step_s  = total / n_links;

    translate([0, chain_y, 0])
        rotate([90, 0, 0]) {
            color([0.16, 0.18, 0.22])
                translate([bx, bz, 0])
                    iso127_sprocket(teeth = 48, b1 = ISO_B1_MULTI, bore_d = 24);
            color([0.74, 0.78, 0.84])
                translate([rx, rz, 0])
                    iso127_cassette(cog_teeth = [32, 28, 24, 21, 18, 16, 14, 12, 11],
                                    active_idx = 5, pitch_z = 3.95);
            // Closed-loop dual-idler ISO 606 (12.70mm) roller chain
            color([0.22, 0.25, 0.30])
            for (i = [0 : n_links - 1]) {
                p0 = m08_sample_path(segs, cums, total, i * step_s);
                p1 = m08_sample_path(segs, cums, total, (i + 1) * step_s);
                ang = atan2(p1[1] - p0[1], p1[0] - p0[0]);
                translate([p0[0], p0[1], 0])
                    rotate([0, 0, ang]) {
                        if (i % 2 == 0)
                            iso127_inner_link(b1 = ISO_B1_MULTI, include_rollers = (LOD == 0));
                        else
                            iso127_outer_link(b1 = ISO_B1_MULTI);
                    }
            }
        }

    // Twin machined toothed under-seat power idlers + CNC billet spine brackets
    m08_power_idler_mount(front_idler[0], front_idler[1], 300, r_idler, chain_y);
    m08_power_idler_mount(mid_idler[0],   mid_idler[1],   275, r_idler, chain_y);

    // Lower return chain guide pulley + CNC billet drop-hanger bracket (inboard at y = -40)
    translate([ret_pulley[0], chain_y, ret_pulley[1]])
        rotate([90, 0, 0]) {
            color([0.16, 0.18, 0.22])
                iso127_sprocket(teeth = 8, b1 = ISO_B1_MULTI, bore_d = 8, bcd_holes = 0, bevel_tips = false);
            color([0.45, 0.48, 0.54])
            for (sz = [-5, 5])
                translate([0, 0, sz]) cylinder(r = r_jockey + 3.5, h = 1.8, center = true, $fn = FN_LOW);
        }
    color([0.78, 0.82, 0.88]) {
        translate([ret_pulley[0], -20, 286]) rounded_box([18, 46, 16], r = 3, segs = 2);
        translate([ret_pulley[0], -40, (286 + ret_pulley[1]) / 2]) rounded_box([14, 10, 286 - ret_pulley[1] + 16], r = 2, segs = 2);
    }
    color([0.68, 0.72, 0.78])
    translate([ret_pulley[0], (-40 + chain_y - 9) / 2, ret_pulley[1]])
        rotate([90, 0, 0]) cylinder(r = 5.5, h = abs(chain_y - (-40)) + 15, center = true, $fn = FN_LOW);

    // Low-friction PTFE return chain guide sleeves + inboard billet support clips
    color([0.14, 0.16, 0.20]) {
        tube_between([-420, chain_y, 188], [180, chain_y, 176], r = 8.2);
        tube_between([360, chain_y, 205], [720, chain_y, 292], r = 8.2);
    }
    color([0.78, 0.82, 0.88]) {
        translate([mid_idler[0], -40, 209]) rounded_box([10, 8, 60], r = 2, segs = 1);
        translate([mid_idler[0], (-40 + chain_y) / 2, 183]) rounded_box([10, abs(chain_y + 40) + 4, 10], r = 2, segs = 1);
        translate([350, -40, 225]) rounded_box([12, 8, 48], r = 2, segs = 1);
        translate([360, (-40 + chain_y) / 2, 205]) rounded_box([12, abs(chain_y + 40) + 4, 10], r = 2, segs = 1);
    }

    // Rear 10-speed derailleur hanger link, cage & twin 8T toothed jockey pulleys
    color([0.16, 0.18, 0.22]) {
        tube_between([rx, -M08_DROP_Y, rz], [rx + 8, -95, rz - 32], r = 7);
        tube_between([rx + 8, -95, rz - 32], [der_top[0], chain_y - 12, der_top[1]], r = 8);
        translate([(der_top[0] + der_bot[0]) / 2, chain_y - 10, (der_top[1] + der_bot[1]) / 2])
            rotate([0, -15.5, 0]) rounded_box([22, 8, 72], r = 3, segs = 2);
        for (jp = [der_top, der_bot]) {
            translate([jp[0], chain_y, jp[1]])
                rotate([90, 0, 0])
                    iso127_sprocket(teeth = 8, b1 = ISO_B1_MULTI, bore_d = 6, bcd_holes = 0, bevel_tips = false);
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m08_drivetrain();
