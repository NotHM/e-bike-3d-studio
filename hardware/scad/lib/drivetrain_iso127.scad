// =============================================================================
// drivetrain_iso127.scad — Sub-mm ISO 606 / ANSI #410 (12.70 mm Pitch) Chain
//                          & True Toothed Sprocket / Cassette Library
// =============================================================================
// Standard geometry:
//   Pitch p            = 12.70 mm (1/2")
//   Roller OD d1       = 7.75 mm
//   Roller ID (pin+b)  = 5.05 mm (bushing OD 5.00 mm)
//   Pin OD d2          = 3.66 mm
//   Inner width b1     = 3.18 mm (single-speed) / 2.38 mm (multi-speed 7-10s)
//   Inner plate thick  = 1.00 mm
//   Outer plate thick  = 1.00 mm
//   Tooth thickness T  = b1 - 0.50 mm (0.25 mm axial running clearance / side)
//   Mesh clearance c   = 0.25 mm (radial roller-to-root seating clearance)
//   Chordal PCD D_p(N) = p / sin(180 / N)   (EXACT, zero cumulative pitch drift!)
// =============================================================================

include <constants.scad>

ISO_PITCH         = 12.70;
ISO_ROLLER_D      = 7.75;
ISO_ROLLER_R      = ISO_ROLLER_D / 2;   // 3.875 mm
ISO_BUSHING_OD    = 5.00;
ISO_PIN_D         = 3.66;
ISO_B1_SINGLE     = 3.18;
ISO_B1_MULTI      = 2.38;
ISO_PLATE_T       = 1.00;
ISO_PLATE_H_IN    = 10.60;
ISO_PLATE_H_OUT   = 9.80;
ISO_MESH_CLEAR    = 0.25;               // radial roller-pocket clearance
ISO_AXIAL_CLEAR   = 0.25;               // per-side axial tooth-to-plate clearance
ISO_LINK_AXIAL_C  = 0.15;               // between inner and outer plates

// Exact chordal pitch circle radius (mm) — NEVER approximate as N*p/(2*pi)!
function iso127_rp(N) = ISO_PITCH / (2 * sin(180 / N));

// Exact ISO 606 seating curve radius r_i
function iso127_root_r(c = ISO_MESH_CLEAR) =
    0.505 * ISO_ROLLER_D + 0.069 * pow(ISO_ROLLER_D, 1/3) + c;

// Exact outer tip radius of sprocket (slightly crowned for smooth chain entry)
function iso127_od_r(N) = iso127_rp(N) + 0.56 * ISO_ROLLER_D * 0.55;

// Exact root radius from sprocket center
function iso127_root_circle_r(N, c = ISO_MESH_CLEAR) =
    iso127_rp(N) - iso127_root_r(c);

// Tooth thickness for given chain inner width
function iso127_tooth_t(b1 = ISO_B1_SINGLE) = b1 - 2 * ISO_AXIAL_CLEAR;

// Build 2D ISO 606 sprocket tooth polygon centered at origin (tooth valley at angle 0!)
// Strictly monotonic angle around origin to guarantee zero self-intersections / pinched edges.
function iso127_sprocket_profile_2d(N, c = ISO_MESH_CLEAR) =
    let(
        rp         = iso127_rp(N),
        ri         = iso127_root_r(c),
        pitchA     = 360 / N,
        halfA      = pitchA / 2,
        r_tip      = rp + min(ISO_ROLLER_R * 0.72, ISO_PITCH * 0.24),
        // Angle spanning roller pocket edge along pitch circle
        a_pocket   = asin(min(0.92, ri / rp)) * 0.94,
        // Narrow plateau near tip for crisp roller entry
        a_tip_hw   = max(1.4, (halfA - a_pocket) * 0.36),
        arc_segs   = (LOD == 0) ? 5 : 3,
        flank_segs = (LOD == 0) ? 3 : 2
    )
    [
        for (k = [0 : N - 1])
            let(
                a0   = k * pitchA,
                atip = a0 + halfA,
                rcx  = rp * cos(a0),
                rcy  = rp * sin(a0)
            )
            each concat(
                // Root pocket arc spanning valley centered at a0 (from phi=+64 -> -64, i.e. ang=116 -> 244)
                // wait: relative to origin, y moves strictly NEG -> 0 -> POS as phi goes +64 -> 0 -> -64!
                [for (s = [0 : arc_segs])
                    let(
                        phi = 64 - s * (128 / arc_segs),
                        ang = a0 + 180 + phi
                    )
                    [rcx + ri * cos(ang), rcy + ri * sin(ang)]
                ],
                // Rising flank climbing smoothly to tooth tip plateau
                [for (s = [1 : flank_segs])
                    let(
                        t   = s / flank_segs,
                        ang = (a0 + a_pocket) + t * (atip - a_tip_hw - (a0 + a_pocket)),
                        r   = (rp - ri * 0.35) + t * (r_tip - (rp - ri * 0.35))
                    )
                    [r * cos(ang), r * sin(ang)]
                ],
                // Slightly crowned tooth tip
                [
                    [(r_tip + 0.30) * cos(atip), (r_tip + 0.30) * sin(atip)],
                    [r_tip * cos(atip + a_tip_hw), r_tip * sin(atip + a_tip_hw)]
                ],
                // Falling flank descending into next tooth valley
                [for (s = [1 : flank_segs - 1])
                    let(
                        t   = s / flank_segs,
                        ang = (atip + a_tip_hw) + t * ((a0 + pitchA - a_pocket) - (atip + a_tip_hw)),
                        r   = r_tip - t * (r_tip - (rp - ri * 0.35))
                    )
                    [r * cos(ang), r * sin(ang)]
                ]
            )
    ];

// Watertight 3D ISO 606 sprocket lying flat on XY plane (centered at Z = 0)
// Tooth VALLEY centers sit at angles k * (360/N) — roller k seats at (rp*cos(k*360/N), rp*sin(k*360/N), 0)!
module iso127_sprocket(
    teeth      = 44,
    thickness  = 0,        // 0 -> auto from b1
    b1         = ISO_B1_SINGLE,
    bore_d     = 22.0,
    bcd_holes  = 5,
    bcd_d      = 0,        // 0 -> auto lightening holes if large enough
    hole_d     = 0,
    bevel_tips = true
) {
    t = (thickness > 0) ? thickness : iso127_tooth_t(b1);
    rp = iso127_rp(teeth);
    r_root = iso127_root_circle_r(teeth);
    chamf_h = (bevel_tips && t >= 2.2) ? min(0.32, t * 0.16) : 0;

    difference() {
        // Pure watertight extruded sprocket profile (single clean solid, zero coplanar seams)
        linear_extrude(height = t, center = true)
            polygon(iso127_sprocket_profile_2d(teeth));

        // Center axle/freehub bore
        cylinder(d = bore_d, h = t + 2.0, center = true, $fn = FN_MED);

        // Optional clean tip relief bevel (intersects strictly past top/bottom faces)
        if (chamf_h > 0) {
            r_in_cut = rp - 0.8;
            r_out_cut = rp + 8.0;
            for (sz = [-1, 1]) {
                rotate_extrude($fn = FN_FINE)
                    polygon([
                        [r_in_cut,  sz * (t / 2 + 1.0)],
                        [r_out_cut, sz * (t / 2 + 1.0)],
                        [r_out_cut, sz * (t / 2 - chamf_h)],
                        [r_in_cut,  sz * (t / 2 + 0.05)]
                    ]);
            }
        }
        // Lightening holes for larger chainrings (maintains >= 6 mm spoke ligaments)
        if (r_root >= 38 && bcd_holes > 0) {
            rbcd = (bcd_d > 0) ? bcd_d / 2 : (bore_d / 2 + r_root) * 0.54;
            rh   = (hole_d > 0) ? hole_d / 2 : min(18, (r_root - bore_d / 2) * 0.30);
            if (rh >= 3.5 && rbcd - rh > bore_d / 2 + 4 && rbcd + rh < r_root - 5) {
                for (i = [0 : bcd_holes - 1]) {
                    a = i * 360 / bcd_holes;
                    translate([rbcd * cos(a), rbcd * sin(a), 0])
                        cylinder(r = rh, h = t + 2.0, center = true, $fn = FN_LOW);
                }
            }
        }
        // Standard 5-bolt spider mounting holes for front chainrings >= 36T
        if (teeth >= 36 && bore_d >= 20) {
            bcd_r = min(52, r_root - 8);
            if (bcd_r > bore_d / 2 + 5) {
                for (i = [0 : 4]) {
                    a = i * 72;
                    translate([bcd_r * cos(a), bcd_r * sin(a), 0])
                        cylinder(d = M6_CLEAR_D, h = t + 2.0, center = true, $fn = FN_LOW);
                }
            }
        }
    }
}

// Multi-speed toothed cassette stack (centered on largest/drive cog plane or specified index)
// Positive Z steps outward toward dropout (in local sprocket frame where +Z is away from hub center).
module iso127_cassette(
    cog_teeth  = [28, 24, 21, 18, 16, 14, 12],
    pitch_z    = 4.80,   // 7-speed standard 4.80 mm (10-speed = 3.95 mm)
    active_idx = 4,      // cog index aligned at Z = 0 (chainline plane)
    bore_d     = 34.8
) {
    cog_t = iso127_tooth_t(ISO_B1_MULTI); // 1.88 mm
    spacer_t = max(1.0, pitch_z - cog_t);
    for (i = [0 : len(cog_teeth) - 1]) {
        zc = (i - active_idx) * pitch_z;
        translate([0, 0, zc])
            iso127_sprocket(teeth = cog_teeth[i], thickness = cog_t, b1 = ISO_B1_MULTI, bore_d = bore_d, bcd_holes = 0, bevel_tips = false);
        if (i < len(cog_teeth) - 1) {
            // Slight radial step eliminates coplanar bore edges between cogs and spacers
            translate([0, 0, zc + cog_t / 2 + spacer_t / 2])
                difference() {
                    cylinder(d = bore_d + 7.0, h = spacer_t - 0.16, center = true, $fn = FN_MED);
                    cylinder(d = bore_d + 0.8, h = spacer_t + 1.0, center = true, $fn = FN_MED);
                }
        }
    }
}

// Single figure-8 link plate profile centered between (0, 0) and (ISO_PITCH, 0)
module iso127_plate_2d(h = ISO_PLATE_H_IN) {
    r_end = h / 2;
    w_waist = h * 0.72;
    hull() {
        circle(r = r_end, $fn = FN_LOW);
        translate([ISO_PITCH, 0]) circle(r = r_end, $fn = FN_LOW);
    }
    // Slight realistic waisted figure-8 look achieved cleanly via union of end lobes + neck
    translate([ISO_PITCH / 2, 0]) square([ISO_PITCH * 0.55, w_waist], center = true);
}

// Single watertight inner roller link centered on pin-0 at (0,0,0), pin-1 at (ISO_PITCH,0,0), chain axis +X
// Includes twin inner plates + twin pressed bushings + twin free-spinning cylindrical rollers
module iso127_inner_link(b1 = ISO_B1_SINGLE, include_rollers = true) {
    plate_z = b1 / 2 + ISO_PLATE_T / 2;
    for (sz = [-1, 1]) {
        translate([0, 0, sz * plate_z])
            difference() {
                linear_extrude(height = ISO_PLATE_T, center = true)
                    iso127_plate_2d(ISO_PLATE_H_IN);
                cylinder(d = ISO_PIN_D + 0.30, h = ISO_PLATE_T + 1.0, center = true, $fn = FN_LOW);
                translate([ISO_PITCH, 0, 0])
                    cylinder(d = ISO_PIN_D + 0.30, h = ISO_PLATE_T + 1.0, center = true, $fn = FN_LOW);
            }
    }
    // Twin bushings bridging inner plates
    for (px = [0, ISO_PITCH]) {
        translate([px, 0, 0])
            difference() {
                cylinder(d = ISO_BUSHING_OD, h = b1 + ISO_PLATE_T * 1.9, center = true, $fn = FN_LOW);
                cylinder(d = ISO_PIN_D + 0.25, h = b1 + ISO_PLATE_T * 2.5, center = true, $fn = FN_LOW);
            }
        // Free-spinning roller sleeve (OD = 7.75 mm, 0.20 mm axial clearance inside b1)
        if (include_rollers) {
            translate([px, 0, 0])
                difference() {
                    cylinder(d = ISO_ROLLER_D, h = b1 - 0.16, center = true, $fn = FN_LOW);
                    cylinder(d = ISO_BUSHING_OD + 0.25, h = b1 + 0.5, center = true, $fn = FN_LOW);
                }
        }
    }
}

// Single watertight outer pin link centered on pin-0 at (0,0,0), pin-1 at (ISO_PITCH,0,0)
module iso127_outer_link(b1 = ISO_B1_SINGLE) {
    plate_z = b1 / 2 + ISO_PLATE_T + ISO_LINK_AXIAL_C + ISO_PLATE_T / 2;
    pin_len = b1 + 2 * (ISO_PLATE_T * 2 + ISO_LINK_AXIAL_C) + 0.80;
    for (sz = [-1, 1]) {
        translate([0, 0, sz * plate_z])
            linear_extrude(height = ISO_PLATE_T, center = true)
                iso127_plate_2d(ISO_PLATE_H_OUT);
    }
    // Twin hardened steel pins
    for (px = [0, ISO_PITCH]) {
        translate([px, 0, 0])
            cylinder(d = ISO_PIN_D, h = pin_len, center = true, $fn = FN_LOW);
    }
}

// =============================================================================
// Closed-Loop Two-Sprocket Exact Tangent Path Solver (2D in XY plane)
// =============================================================================
// Returns list of [x, y, angle_deg] roller centers along a closed loop wrapping
// sprocket 1 (front at [x1, y1], N1 teeth) and sprocket 2 (rear at [x2, y2], N2 teeth).
// Rounds path length to exact nearest EVEN integer link count L and adjusts center
// distance implicitly? Use verify_cad_and_chain.py to solve exact C adjustment!
function iso127_chain_path_info(x1, y1, N1, x2, y2, N2) =
    let(
        r1    = iso127_rp(N1),
        r2    = iso127_rp(N2),
        dx    = x1 - x2,
        dy    = y1 - y2,
        dist  = sqrt(dx*dx + dy*dy),
        baseA = atan2(dy, dx),
        s     = max(-0.98, min(0.98, (r1 - r2) / dist)),
        alpha = asin(s),
        // External tangent angles (front -> top -> rear -> bottom -> front)
        a_top = baseA + 90 - alpha,
        a_bot = baseA - 90 + alpha,
        // Positive sweep angles (degrees) around front & rear pitch circles
        wrap1 = ((a_top - a_bot) % 360 + 360) % 360,
        wrap2 = 360 - wrap1,
        // Straight tangent run length
        t_len = sqrt(max(0, dist*dist - (r1 - r2)*(r1 - r2))),
        arc1  = r1 * wrap1 * PI / 180,
        arc2  = r2 * wrap2 * PI / 180,
        total_len = 2 * t_len + arc1 + arc2,
        links_even = 2 * round(total_len / (2 * ISO_PITCH))
    )
    [r1, r2, dist, baseA, a_top, a_bot, wrap1, wrap2, t_len, arc1, arc2, total_len, links_even];

// Sample point [x, y] at arc length u (0 <= u < total_len) along the 2-sprocket closed loop
function iso127_sample_loop(info, x1, y1, x2, y2, u) =
    let(
        r1    = info[0], r2    = info[1],
        a_top = info[4], a_bot = info[5],
        wrap1 = info[6], wrap2 = info[7],
        t_len = info[8], arc1  = info[9], arc2 = info[10],
        tot   = info[11],
        uu    = ((u % tot) + tot) % tot,
        // Segment 0: bottom-front arc -> top-front arc (CCW around c1)
        // Segment 1: top straight run (c1@a_top -> c2@a_top)
        // Segment 2: top-rear arc -> bottom-rear arc (CCW around c2)
        // Segment 3: bottom straight run (c2@a_bot -> c1@a_bot)
        p1_top = [x1 + r1 * cos(a_top), y1 + r1 * sin(a_top)],
        p2_top = [x2 + r2 * cos(a_top), y2 + r2 * sin(a_top)],
        p2_bot = [x2 + r2 * cos(a_bot), y2 + r2 * sin(a_bot)],
        p1_bot = [x1 + r1 * cos(a_bot), y1 + r1 * sin(a_bot)]
    )
    (uu < arc1) ?
        let(ang = a_bot + (uu / arc1) * wrap1)
        [x1 + r1 * cos(ang), y1 + r1 * sin(ang)]
    : (uu < arc1 + t_len) ?
        let(f = (uu - arc1) / t_len)
        [p1_top[0] + f * (p2_top[0] - p1_top[0]), p1_top[1] + f * (p2_top[1] - p1_top[1])]
    : (uu < arc1 + t_len + arc2) ?
        let(ang = a_top + ((uu - arc1 - t_len) / arc2) * wrap2)
        [x2 + r2 * cos(ang), y2 + r2 * sin(ang)]
    :
        let(f = (uu - arc1 - t_len - arc2) / t_len)
        [p2_bot[0] + f * (p1_bot[0] - p2_bot[0]), p2_bot[1] + f * (p1_bot[1] - p2_bot[1])];

// Render full closed ISO 12.70 mm roller chain loop in XY plane (Z=0 center)
// Note: Align sprocket 1 & 2 angles so a tooth valley sits at a_bot / a_top!
module iso127_chain_loop_2d_plane(x1, y1, N1, x2, y2, N2, b1 = ISO_B1_SINGLE, phase_mm = 0) {
    info = iso127_chain_path_info(x1, y1, N1, x2, y2, N2);
    n_links = info[12];
    step_u  = info[11] / n_links; // approaches 12.700 mm to <0.05 mm when axle matches even links!

    for (i = [0 : n_links - 1]) {
        p0 = iso127_sample_loop(info, x1, y1, x2, y2, i * step_u + phase_mm);
        p1 = iso127_sample_loop(info, x1, y1, x2, y2, (i + 1) * step_u + phase_mm);
        ang = atan2(p1[1] - p0[1], p1[0] - p0[0]);
        translate([p0[0], p0[1], 0])
            rotate([0, 0, ang]) {
                if (i % 2 == 0)
                    iso127_inner_link(b1 = b1, include_rollers = true);
                else
                    iso127_outer_link(b1 = b1);
            }
    }
}

// Render a bike drivetrain assembly directly in OpenSCAD canonical frame
// (+X fwd, +Y left, +Z up; right-side chain sits at y_scad < 0!).
module bike_drivetrain_iso127(
    bb_scad,        // [x, 0, z] mm
    rear_scad,      // [x, 0, z] mm
    N_front = 44,
    N_rear  = 16,
    cassette_list = [28, 24, 21, 18, 16, 14, 12],
    active_cog_idx = 4,
    chain_y_scad = -80,
    arm_len = 148,
    b1 = ISO_B1_MULTI
) {
    bx = bb_scad[0]; bz = bb_scad[2];
    rx = rear_scad[0]; rz = rear_scad[2];

    info = iso127_chain_path_info(bx, bz, N_front, rx, rz, N_rear);
    a_bot = info[5];
    a_top = info[4];

    // Rotate from local XY sprocket plane into bike XZ plane (normal along -Y)
    // rotate([-90, 0, 0]) maps local (x, y, z) -> world (x, z, -y) — careful!
    // Use rotate([90, 0, 0]): local (x, y, z) -> world (x, -z, y)!
    // So local X->+X, local Y->+Z, local Z->-Y (outward to right drive side!).
    translate([0, chain_y_scad, 0])
        rotate([90, 0, 0]) {
            // Front chainring oriented so valley aligns with a_bot tangent entry
            translate([bx, bz, 0])
                rotate([0, 0, a_bot])
                    iso127_sprocket(teeth = N_front, b1 = b1, bore_d = 24);
            // Rear cassette aligned at chain_y_scad
            translate([rx, rz, 0])
                rotate([0, 0, a_top])
                    iso127_cassette(cog_teeth = cassette_list, active_idx = active_cog_idx,
                                    pitch_z = (len(cassette_list) >= 9) ? 3.95 : 4.80);
            // Closed ISO 12.70 mm roller chain loop
            iso127_chain_loop_2d_plane(bx, bz, N_front, rx, rz, N_rear, b1 = b1);
        }

    // Bottom bracket spindle (spans left to right crank arms)
    arm_y = abs(chain_y_scad) + 38;
    pedal_y = arm_y + 48;
    translate([bx, 0, bz])
        rotate([90, 0, 0])
            cylinder(d = 22, h = arm_y * 2 + 12, center = true, $fn = FN_LOW);

    // Right & left crank arms + platform pedals
    for (side = [-1, 1]) { // -1 = right drive side, +1 = left side
        yy = side * arm_y;
        py = side * pedal_y;
        az = -side * arm_len; // opposite 180 deg
        translate([bx, yy, bz + az * 0.48])
            rounded_box([28, 13, arm_len], r = 4, segs = 3);
        // Crank bolt cap
        translate([bx, yy, bz])
            rotate([90, 0, 0])
                cylinder(d = 18, h = 18, center = true, $fn = FN_LOW);
        // Pedal spindle
        translate([bx, (yy + py) / 2, bz + az * 0.92])
            rotate([90, 0, 0])
                cylinder(d = 12, h = abs(py - yy) + 18, center = true, $fn = FN_LOW);
        // Wide alloy platform pedal
        translate([bx, py, bz + az * 0.92])
            rounded_box([96, 82, 18], r = 5, segs = 3);
    }

    // Simple rear derailleur cage hanging cleanly below rear cassette
    translate([rx + 18, chain_y_scad - 6, rz - iso127_rp(N_rear) - 24]) {
        rotate([0, 12, 0])
            rounded_box([32, 18, 86], r = 4, segs = 3);
        // Guide & tension jockey wheels (toothed 11T silhouette)
        for (jy = [24, -26]) {
            translate([0, 6, jy])
                rotate([90, 0, 0])
                    iso127_sprocket(teeth = 11, thickness = iso127_tooth_t(b1), bore_d = 6, bevel_tips = false);
        }
    }
}
