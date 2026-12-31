// =============================================================================
// ebike_scad/drivetrain/iso606_sprockets.scad — ISO 606 (12.70 mm) Sprockets,
//                                               Cassettes & Chain Idlers
// =============================================================================
// Pure OpenSCAD, use-safe (zero top-level geometry), white-label.
// Canonical frame: millimeters (mm), +X forward, +Y left (disc side), +Z up.
//
// Standard ISO 606 / ANSI #410 roller chain geometry:
//   Pitch p            = 12.70 mm (1/2")
//   Roller OD d1       = 7.75 mm
//   Bushing OD         = 5.00 mm
//   Pin OD d2          = 3.66 mm
//   Inner width b1     = 3.18 mm (single-speed) / 2.38 mm (multi-speed 7-10s)
//   Plate thickness    = 1.00 mm
//   Tooth thickness T  = b1 - 0.50 mm (0.25 mm axial running clearance / side)
//   Mesh clearance c   = 0.25 mm (radial roller-to-root seating clearance)
//   Chordal PCD D_p(N) = p / sin(180 / N) (exact, zero cumulative pitch drift)
// =============================================================================

include <../core/config.scad>
use <../core/sweep_loft.scad>
use <../hardware/bearings_joints.scad>

EB_ISO_PITCH        = 12.70;
EB_ISO_ROLLER_D     = 7.75;
EB_ISO_ROLLER_R     = EB_ISO_ROLLER_D / 2;   // 3.875 mm
EB_ISO_BUSHING_OD   = 5.00;
EB_ISO_PIN_D        = 3.66;
EB_ISO_B1_SINGLE    = 3.18;
EB_ISO_B1_MULTI     = 2.38;
EB_ISO_PLATE_T      = 1.00;
EB_ISO_PLATE_H_IN   = 10.60;
EB_ISO_PLATE_H_OUT  = 9.80;
EB_ISO_MESH_CLEAR   = 0.25;
EB_ISO_AXIAL_CLEAR  = 0.25;
EB_ISO_LINK_AXIAL_C = 0.15;

// @function eb_iso606_rp
// @summary Exact chordal pitch circle radius (mm) for an N-tooth ISO 606 sprocket.
// @param N Tooth count (integer >= 8).
function eb_iso606_rp(N) = EB_ISO_PITCH / (2 * sin(180 / N));

// @function eb_iso606_root_r
// @summary ISO 606 seating curve radius r_i around each roller center (mm).
// @param c Radial roller-to-pocket seating clearance (mm).
function eb_iso606_root_r(c = EB_ISO_MESH_CLEAR) =
    0.505 * EB_ISO_ROLLER_D + 0.069 * pow(EB_ISO_ROLLER_D, 1 / 3) + c;

// @function eb_iso606_od_r
// @summary Nominal outer tip circle radius of an N-tooth ISO 606 sprocket (mm).
// @param N Tooth count.
function eb_iso606_od_r(N) = eb_iso606_rp(N) + 0.56 * EB_ISO_ROLLER_D * 0.55;

// @function eb_iso606_root_circle_r
// @summary Root circle radius measured from sprocket center (mm).
// @param N Tooth count.
// @param c Radial roller-to-pocket seating clearance (mm).
function eb_iso606_root_circle_r(N, c = EB_ISO_MESH_CLEAR) =
    eb_iso606_rp(N) - eb_iso606_root_r(c);

// @function eb_iso606_tooth_t
// @summary Axial tooth thickness giving per-side running clearance inside chain inner width.
// @param b1 Chain inner width (mm).
function eb_iso606_tooth_t(b1 = EB_ISO_B1_SINGLE) = b1 - 2 * EB_ISO_AXIAL_CLEAR;

// @function eb_iso606_sprocket_profile_2d
// @summary Build 2D ISO 606 sprocket polygon centered at origin with tooth valley at angle 0.
//          Polar angle is strictly monotonic around origin for all N >= 8 (zero self-intersections).
// @param N Tooth count (integer >= 8).
// @param c Radial roller-to-pocket seating clearance (mm).
function eb_iso606_sprocket_profile_2d(N, c = EB_ISO_MESH_CLEAR) =
    let(
        rp         = eb_iso606_rp(N),
        ri         = eb_iso606_root_r(c),
        pitch_a    = 360 / N,
        half_a     = pitch_a / 2,
        r_tip      = rp + min(EB_ISO_ROLLER_R * 0.72, EB_ISO_PITCH * 0.24),
        phi_max    = 64,
        // Exact exit point of the seating pocket arc relative to sprocket origin (for a0 = 0)
        px_end     = rp + ri * cos(180 - phi_max),
        py_end     = ri * sin(180 - phi_max),
        r_pock     = sqrt(px_end * px_end + py_end * py_end),
        a_pock     = atan2(py_end, px_end),
        // Guarantee tip plateau stays strictly inside [a_pock, half_a] for every tooth count
        gap_a      = max(0.05, half_a - a_pock),
        a_tip_hw   = gap_a * 0.30,
        lod        = is_undef($eb_lod) ? 0 : $eb_lod,
        arc_segs   = (lod <= 0) ? 5 : 3,
        flank_segs = (lod <= 0) ? 3 : 2
    )
    [
        for (k = [0 : N - 1])
            let(
                a0   = k * pitch_a,
                atip = a0 + half_a,
                rcx  = rp * cos(a0),
                rcy  = rp * sin(a0)
            )
            each concat(
                // Root pocket arc spanning valley centered at a0 (strictly increasing polar angle)
                [for (s = [0 : arc_segs])
                    let(
                        phi = phi_max - s * (2 * phi_max / arc_segs),
                        ang = a0 + 180 + phi
                    )
                    [rcx + ri * cos(ang), rcy + ri * sin(ang)]
                ],
                // Rising flank joining pocket exit smoothly to crowned tip plateau
                [for (s = [1 : flank_segs])
                    let(
                        t   = s / flank_segs,
                        ang = (a0 + a_pock) + t * ((atip - a_tip_hw) - (a0 + a_pock)),
                        r   = r_pock + t * (r_tip - r_pock)
                    )
                    [r * cos(ang), r * sin(ang)]
                ],
                // Slightly crowned tooth tip center & falling tip shoulder
                [
                    [(r_tip + 0.30) * cos(atip), (r_tip + 0.30) * sin(atip)],
                    [r_tip * cos(atip + a_tip_hw), r_tip * sin(atip + a_tip_hw)]
                ],
                // Falling flank descending into the next tooth valley pocket entry
                [for (s = [1 : flank_segs - 1])
                    let(
                        t   = s / flank_segs,
                        ang = (atip + a_tip_hw) + t * ((a0 + pitch_a - a_pock) - (atip + a_tip_hw)),
                        r   = r_tip - t * (r_tip - r_pock)
                    )
                    [r * cos(ang), r * sin(ang)]
                ]
            )
    ];

// @module eb_sprocket
// @summary Watertight 3D ISO 606 sprocket lying flat on the XY plane (centered at Z = 0).
//          Tooth valley centers sit at angles k * (360 / teeth), starting at 0 deg.
// @param teeth Tooth count (must be >= 8).
// @param thickness Axial thickness override in mm (0 = auto from eb_iso606_tooth_t(b1)).
// @param b1 Chain inner width in mm.
// @param bore_d Center bore diameter in mm.
// @param bcd_holes Number of lightening holes for larger chainrings (0 disables).
// @param bcd_d Lightening-hole bolt-circle diameter in mm (0 = auto).
// @param hole_d Lightening-hole diameter in mm (0 = auto).
// @param bevel_tips If true, applies chamfered tooth-tip relief on thick sprockets.
// @print_ready true
module eb_sprocket(
    teeth      = 44,
    thickness  = 0,
    b1         = EB_ISO_B1_SINGLE,
    bore_d     = 22.0,
    bcd_holes  = 5,
    bcd_d      = 0,
    hole_d     = 0,
    bevel_tips = true
) {
    assert(teeth >= 8, str("eb_sprocket: teeth must be >= 8, got ", teeth));
    t       = (thickness > 0) ? thickness : eb_iso606_tooth_t(b1);
    rp      = eb_iso606_rp(teeth);
    r_root  = eb_iso606_root_circle_r(teeth);
    chamf_h = (bevel_tips && t >= 2.2) ? min(0.32, t * 0.16) : 0;
    m6_clr  = eb_fastener_spec("M6")[1];

    difference() {
        linear_extrude(height = t, center = true)
            polygon(eb_iso606_sprocket_profile_2d(teeth));

        // Center axle / freehub bore
        cylinder(d = bore_d, h = t + 2.0, center = true, $fn = eb_fn("med"));

        // Optional tooth-tip shift-ramp bevel relief
        if (chamf_h > 0) {
            r_in_cut  = max(bore_d / 2 + 1.0, rp - 0.8);
            r_out_cut = rp + 8.0;
            for (sz = [-1, 1]) {
                rotate_extrude($fn = eb_fn("fine"))
                    polygon([
                        [r_in_cut,  sz * (t / 2 + 1.0)],
                        [r_out_cut, sz * (t / 2 + 1.0)],
                        [r_out_cut, sz * (t / 2 - chamf_h)],
                        [r_in_cut,  sz * (t / 2 + 0.05)]
                    ]);
            }
        }

        // Lightening holes on larger chainrings (maintaining >= 4-5 mm spoke ligaments)
        if (r_root >= 38 && bcd_holes > 0) {
            rbcd = (bcd_d > 0) ? bcd_d / 2 : (bore_d / 2 + r_root) * 0.54;
            rh   = (hole_d > 0) ? hole_d / 2 : min(18, (r_root - bore_d / 2) * 0.30);
            if (rh >= 3.5 && rbcd - rh > bore_d / 2 + 4 && rbcd + rh < r_root - 5) {
                for (i = [0 : bcd_holes - 1]) {
                    a = i * 360 / bcd_holes;
                    translate([rbcd * cos(a), rbcd * sin(a), 0])
                        cylinder(r = rh, h = t + 2.0, center = true, $fn = eb_fn("low"));
                }
            }
        }

        // Standard 5-bolt spider mounting pattern for front chainrings >= 36T
        if (teeth >= 36 && bore_d >= 20) {
            bcd_r = min(52, r_root - 8);
            if (bcd_r > bore_d / 2 + 5) {
                for (i = [0 : 4]) {
                    a = i * 72;
                    translate([bcd_r * cos(a), bcd_r * sin(a), 0])
                        cylinder(d = m6_clr, h = t + 2.0, center = true, $fn = eb_fn("low"));
                }
            }
        }
    }
}

// @module eb_cassette
// @summary Multi-speed ISO 606 toothed cassette stack with active cog centered at Z = 0.
//          Positive Z steps outward from largest (inboard) to smallest (dropout-side) cog.
// @param cog_teeth List of tooth counts ordered inboard -> outboard.
// @param pitch_z Center-to-center axial cog pitch (mm; 7s=4.80, 10s=3.95).
// @param active_idx Zero-based index of the cog aligned with the Z = 0 chainline plane.
// @param bore_d Freehub spline bore diameter (mm).
// @print_ready false
module eb_cassette(
    cog_teeth  = [28, 24, 21, 18, 16, 14, 12],
    pitch_z    = 4.80,
    active_idx = 4,
    bore_d     = 34.8
) {
    cog_t    = eb_iso606_tooth_t(EB_ISO_B1_MULTI);
    spacer_t = max(1.0, pitch_z - cog_t);

    for (i = [0 : len(cog_teeth) - 1]) {
        zc = (i - active_idx) * pitch_z;
        translate([0, 0, zc])
            eb_sprocket(
                teeth      = cog_teeth[i],
                thickness  = cog_t,
                b1         = EB_ISO_B1_MULTI,
                bore_d     = bore_d,
                bcd_holes  = 0,
                bevel_tips = false
            );
        if (i < len(cog_teeth) - 1) {
            // Radial step prevents coplanar bore seams between cogs and spacers
            translate([0, 0, zc + cog_t / 2 + spacer_t / 2])
                difference() {
                    cylinder(d = bore_d + 7.0, h = spacer_t - 0.16, center = true, $fn = eb_fn("med"));
                    cylinder(d = bore_d + 0.8, h = spacer_t + 1.0, center = true, $fn = eb_fn("med"));
                }
        }
    }
}

// @module eb_chain_idler
// @summary Toothed ISO 606 chain idler pulley (XZ plane, axle along Y) with optional
//          twin chain-keeper flanges, sealed ball bearing, and inboard spine bracket.
// @param teeth Idler tooth count (>= 8).
// @param b1 Chain inner width (mm).
// @param bore_d Axle bore diameter (mm).
// @param keeper_flanges If true, adds twin anodized side keeper plates.
// @param spine_bracket If true, adds inboard CNC billet bracket stepping to +Y/+Z.
// @param spine_z Vertical offset to frame spine clamp center (+Z, mm).
// @param offset_y Inboard lateral offset from chainline plane to spine (+Y, mm).
// @print_ready false
module eb_chain_idler(
    teeth          = 10,
    b1             = EB_ISO_B1_MULTI,
    bore_d         = 10,
    keeper_flanges = true,
    spine_bracket  = false,
    spine_z        = 60,
    offset_y       = 28
) {
    assert(teeth >= 8, str("eb_chain_idler: teeth must be >= 8, got ", teeth));
    r_idler    = eb_iso606_rp(teeth);
    r_root     = eb_iso606_root_circle_r(teeth);
    use_brg    = (bore_d == 10 && r_root >= 15.2);
    sp_bore    = use_brg ? 26.0 : bore_d;
    flange_z   = max(5.5, b1 / 2 + 4.3);

    rotate([90, 0, 0]) {
        eb_color("dark_metal")
            eb_sprocket(
                teeth      = teeth,
                b1         = b1,
                bore_d     = sp_bore,
                bcd_holes  = 0,
                bevel_tips = false
            );

        if (use_brg) {
            eb_bearing_ball(spec = "6000-2RS", ceramic = true);
        }

        if (keeper_flanges) {
            eb_color("billet")
            for (sz = [-1, 1]) {
                translate([0, 0, sz * flange_z])
                    difference() {
                        cylinder(r = r_idler + 4.5, h = 2.0, center = true, $fn = eb_fn("med"));
                        cylinder(d = bore_d + 0.4, h = 3.0, center = true, $fn = eb_fn("low"));
                    }
            }
        }
    }

    if (spine_bracket) {
        arm_y  = max(14, offset_y);
        clamp_y = arm_y + 20;
        eb_color("billet") {
            // Frame spine mounting block
            translate([0, clamp_y, spine_z])
                eb_rounded_box([22, 46, 18], r = 3, segs = 2);
            // Vertical CNC drop arm sitting inboard of the chain plane
            translate([0, arm_y, spine_z / 2])
                eb_rounded_box([18, 12, abs(spine_z) + 18], r = 3, segs = 2);
        }
        // Hardened steel axle stub spanning inboard arm through idler center
        eb_color("steel")
            translate([0, (arm_y - flange_z - 3.5) / 2, 0])
                rotate([90, 0, 0])
                    cylinder(
                        d = max(bore_d, 8),
                        h = arm_y + flange_z + 10,
                        center = true,
                        $fn = eb_fn("low")
                    );
    }
}
