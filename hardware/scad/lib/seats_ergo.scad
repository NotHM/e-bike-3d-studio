// =============================================================================
// seats_ergo.scad — Pure-OpenSCAD Manifold Swept-Skin Loft Engine &
//                   10 Sculpted Ergonomic Saddles (Zero Floating Ribs/Planks!)
// =============================================================================

include <constants.scad>

// Build a watertight closed polyhedron by lofting between a list of 3D rings.
// Each station in `stations` is a list of M 3D points [x, y, z] ordered consistently
// CCW around the local axis (looking along increasing station index).
module loft_rings(stations, close_caps = true) {
    ns = len(stations);
    nr = len(stations[0]);
    ring_pts = [for (s = stations) for (p = s) p];

    // Add start & end centroid vertices for watertight end caps
    c0 = [
        for (k = [0 : 2])
            let(vals = [for (p = stations[0]) p[k]])
            _sum(vals) / nr
    ];
    c1 = [
        for (k = [0 : 2])
            let(vals = [for (p = stations[ns - 1]) p[k]])
            _sum(vals) / nr
    ];
    pts = close_caps ? concat(ring_pts, [c0, c1]) : ring_pts;

    // Side quads split into consistently oriented triangles
    side_faces = [
        for (i = [0 : ns - 2])
            for (j = [0 : nr - 1])
                let(
                    jn = (j + 1) % nr,
                    a = i * nr + j,
                    b = (i + 1) * nr + j,
                    c = (i + 1) * nr + jn,
                    d = i * nr + jn
                )
                each [[a, b, c], [a, c, d]]
    ];

    i_c0 = ns * nr;
    i_c1 = ns * nr + 1;
    cap0 = close_caps ? [
        for (j = [0 : nr - 1])
            let(jn = (j + 1) % nr)
            [i_c0, jn, j]
    ] : [];
    cap1 = close_caps ? [
        for (j = [0 : nr - 1])
            let(jn = (j + 1) % nr, off = (ns - 1) * nr)
            [i_c1, off + j, off + jn]
    ] : [];

    polyhedron(points = pts, faces = concat(side_faces, cap0, cap1), convexity = 4);
}

function _sum(v, i = 0) = (i >= len(v)) ? 0 : v[i] + _sum(v, i + 1);

// Generate a rounded-stadium / squircle YZ cross-section ring at X station `x`.
// Centered at (y=0, z=zc), half-width `hw` (Y), bottom `z_bot`, top crown `z_top`,
// optional top center relief groove `groove_d` (negative indents center down!).
function saddle_section_yz(x, hw, z_bot, z_top, crown = 10, groove_d = 0, edge_r = 14, n = 24) =
    let(
        h = max(6, z_top - z_bot),
        zc = (z_bot + z_top) / 2,
        hz = h / 2,
        // Superellipse CCW in YZ plane looking from +X toward -X: (y=cos, z=sin)
        // Wait: ensure outward normal with loft along +X:
        // If station index increases with +X, [a, b, c] has normal pointing along
        // (p[next_station] - p) x (p[next_j] - p) = +X x (dY, dZ).
        // For (+X) x (tangent) to point OUTWARD, tangent must run CW in YZ!
        // Use y = hw*cos(-ang), z = ... -> clockwise as j increases!
        e = 0.52
    )
    [
        for (j = [0 : n - 1])
            let(
                ang = -j * 360 / n,
                ca = cos(ang),
                sa = sin(ang),
                yy = sign(ca) * pow(abs(ca), e) * hw,
                zz_base = zc + sign(sa) * pow(abs(sa), e) * hz,
                // Add subtle crowned top cushion + optional central relief channel
                top_f = max(0, sa),
                norm_y = abs(yy) / max(1, hw),
                crown_dz = crown * top_f * (1 - norm_y * norm_y),
                groove_dz = (groove_d > 0 && sa > 0.25) ? -groove_d * pow(max(0, 1 - norm_y / 0.28), 2) * top_f : 0,
                // Slightly tuck bottom edges inward for clean pan seat
                tuck = (sa < -0.5) ? 0.90 : 1.0
            )
            [x, yy * tuck, zz_base + crown_dz + groove_dz]
    ];

// Helper: recessed transverse stitch groove cutter across top of saddle
module stitch_groove_cuts(x_positions, z_top_at, width, depth = 3.0, groove_w = 3.6) {
    for (xp = x_positions) {
        translate([xp, 0, z_top_at])
            rotate([90, 0, 0])
                cylinder(d = groove_w, h = width, center = true, $fn = 12);
    }
}

// -----------------------------------------------------------------------------
// 1. Model 01 — Trail Scrambler Bench Seat (recessed stitch channels, ABS pan)
// -----------------------------------------------------------------------------
module seat_scrambler_bench(ox = -440, oz = 834) {
    translate([ox, 0, oz]) {
        // Molded ABS base pan seated dead flush on frame top rails
        translate([0, 0, 6])
            rounded_box([540, 168, 12], r = 24, segs = 4);
        // Sculpted dual-density foam cushion with recessed transverse stitch channels
        difference() {
            loft_rings([
                saddle_section_yz(-285, 82, 10, 74,  crown = 8,  n = (LOD==0)?28:18),
                saddle_section_yz(-235, 96, 10, 92,  crown = 11, n = (LOD==0)?28:18),
                saddle_section_yz(-110, 100,10, 95,  crown = 10, n = (LOD==0)?28:18),
                saddle_section_yz( 80,  96, 10, 90,  crown = 9,  n = (LOD==0)?28:18),
                saddle_section_yz( 220, 88, 10, 84,  crown = 8,  n = (LOD==0)?28:18),
                saddle_section_yz( 272, 74, 12, 70,  crown = 6,  n = (LOD==0)?28:18)
            ]);
            // Recessed stitch channels (zero floating boxes!)
            stitch_groove_cuts([-210, -140, -70, 0, 70, 140, 200], 101, 210, groove_w = 5.0);
        }
        // Subtle under-pan rubber rail bumper pads
        for (sy = [-82, 82])
            translate([0, sy, -3])
                rounded_box([460, 24, 10], r = 4, segs = 2);
    }
}

// -----------------------------------------------------------------------------
// 2. Model 02 — Fat-Tire Cruiser Solo Saddle (recessed diamond quilt, no sticks!)
// -----------------------------------------------------------------------------
module seat_cruiser_solo(ox = -440, oz = 682) {
    translate([ox, 0, oz]) {
        // Stamped steel cruiser pan seated directly on twin backbone rails
        translate([10, 0, 5])
            rounded_box([370, 196, 10], r = 38, segs = 5);
        // Sculpted wide dished solo saddle with lumbar kick-up + recessed diamond quilting
        difference() {
            loft_rings([
                saddle_section_yz(-200, 96,  6,  72, crown = 6,  n = (LOD==0)?32:18),
                saddle_section_yz(-130, 134, 6,  62, crown = 8,  n = (LOD==0)?32:18),
                saddle_section_yz(-30,  140, 6,  52, crown = 10, n = (LOD==0)?32:18),
                saddle_section_yz( 80,  126, 6,  54, crown = 10, n = (LOD==0)?32:18),
                saddle_section_yz( 170, 98,  8,  60, crown = 8,  n = (LOD==0)?32:18),
                saddle_section_yz( 222, 62, 12,  52, crown = 5,  n = (LOD==0)?32:18)
            ]);
            // Recessed diagonal diamond-quilt grooves cut cleanly INTO the top surface
            for (i = [-3 : 3]) {
                translate([i * 42, 0, 62]) {
                    rotate([90, 0,  34]) cylinder(d = 4.2, h = 220, center = true, $fn = 10);
                    rotate([90, 0, -34]) cylinder(d = 4.2, h = 220, center = true, $fn = 10);
                }
            }
        }
    }
}

// -----------------------------------------------------------------------------
// 3. Model 03 — Cafe Cargo Moped Bench (fixes 5 protruding cylinder bumps!)
// -----------------------------------------------------------------------------
module seat_cafe_moped(ox = -260, oz = 788, slope_deg = -13.2) {
    // slope_deg matches atan2(0.19, 0.81) = 13.2 deg rising toward +X -> rotation around Y = -13.2
    translate([ox, 0, oz])
        rotate([0, slope_deg, 0]) {
            // Rigid molded base pan flush with sloped rails
            translate([0, 0, 5])
                rounded_box([486, 174, 12], r = 22, segs = 4);
            // Smooth contoured cafe bench with recessed tuck-and-roll grooves
            difference() {
                loft_rings([
                    saddle_section_yz(-265, 86, 8, 66,  crown = 9,  n = (LOD==0)?28:18),
                    saddle_section_yz(-195, 102,8, 84,  crown = 12, n = (LOD==0)?28:18),
                    saddle_section_yz(-40,  104,8, 86,  crown = 11, n = (LOD==0)?28:18),
                    saddle_section_yz( 120, 98, 8, 80,  crown = 10, n = (LOD==0)?28:18),
                    saddle_section_yz( 235, 82, 8, 68,  crown = 8,  n = (LOD==0)?28:18)
                ]);
                // Recessed channels (replaces old floating knob cylinders!)
                stitch_groove_cuts([-180, -120, -60, 0, 60, 120, 175], 94, 215, groove_w = 5.5);
            }
        }
}

// -----------------------------------------------------------------------------
// 4. Model 04 — Electric Pit Bike MX Saddle (blends seamlessly into tank cowl)
// -----------------------------------------------------------------------------
module seat_mx_pit(ox = -440, oz = 752, slope_deg = 16.6) {
    translate([ox, 0, oz])
        rotate([0, slope_deg, 0]) {
            translate([0, 0, 6])
                rounded_box([460, 152, 12], r = 20, segs = 4);
            difference() {
                loft_rings([
                    saddle_section_yz(-265, 76, 8, 48, crown = 7,  n = (LOD==0)?28:18),
                    saddle_section_yz(-170, 90, 8, 68, crown = 10, n = (LOD==0)?28:18),
                    saddle_section_yz(-10,  94, 8, 66, crown = 10, n = (LOD==0)?28:18),
                    saddle_section_yz( 150, 88, 8, 62, crown = 9,  n = (LOD==0)?28:18),
                    saddle_section_yz( 250, 74, 8, 56, crown = 6,  n = (LOD==0)?28:18)
                ]);
                // Recessed MX grip traction ribs
                stitch_groove_cuts([-160, -100, -40, 20, 80, 140], 74, 195, groove_w = 5.2);
            }
        }
}

// -----------------------------------------------------------------------------
// 5. Model 05 — Modular Utility Cargo Two-Up Saddle (fixes steep tilted plank!)
//    Hinged at front nose [pivot = [-65, 0, 728]] to open up to 60 deg!
// -----------------------------------------------------------------------------
module seat_cargo_two_up(hinge_angle_deg = 0) {
    // Pivot sits at front skirt transition [-65, 0, 728], level & flush over rear skirt!
    translate([-65, 0, 728]) {
        rotate([0, -hinge_angle_deg, 0]) { // opens forward/upward cleanly
            // Structural base pan with hinge knuckle tabs
            translate([-255, 0, -4])
                rounded_box([490, 204, 14], r = 28, segs = 4);
            // Smooth stepped horizontal two-up scooter saddle (NO crazy upward ramp!)
            loft_rings([
                saddle_section_yz(-515, 102, 0,  62, crown = 9,  n = (LOD==0)?30:18),
                saddle_section_yz(-420, 114, 0,  72, crown = 11, n = (LOD==0)?30:18),
                saddle_section_yz(-280, 114, 0,  72, crown = 11, n = (LOD==0)?30:18),
                saddle_section_yz(-195, 110, 0,  58, crown = 10, n = (LOD==0)?30:18),
                saddle_section_yz(-85,  104, 0,  54, crown = 9,  n = (LOD==0)?30:18),
                saddle_section_yz( -12, 86,  4,  48, crown = 7,  n = (LOD==0)?30:18)
            ]);
            // Under-seat lock striker loop at rear edge
            translate([-478, 0, -18])
                rounded_box([18, 28, 20], r = 3, segs = 2);
        }
        // Static front hinge bracket knuckles anchored cleanly onto body arch
        for (sy = [-52, 52])
            translate([0, sy, -8])
                rotate([90, 0, 0])
                    cylinder(d = 18, h = 24, center = true, $fn = FN_LOW);
    }
}

// -----------------------------------------------------------------------------
// 6. Model 06 — Cruiser Reverse Trike Dished Bobber Tractor Saddle
//    (replaces flat extruded aluminum sheet with compound-dished contour + springs!)
// -----------------------------------------------------------------------------
module seat_bobber_tractor(ox = -460, oz = 682) {
    translate([ox, 0, oz]) {
        // Compound-dished sculpted tractor seat pan (3D curved dish + rolled lip)
        difference() {
            loft_rings([
                saddle_section_yz(-165, 92,  26, 56, crown = 0,  n = (LOD==0)?32:18),
                saddle_section_yz(-115, 128, 12, 42, crown = 0,  n = (LOD==0)?32:18),
                saddle_section_yz(-35,  136,  2, 32, crown = 0,  n = (LOD==0)?32:18),
                saddle_section_yz( 45,  112,  2, 28, crown = 0,  n = (LOD==0)?32:18),
                saddle_section_yz( 105,  64, 10, 32, crown = 0,  n = (LOD==0)?32:18),
                saddle_section_yz( 138,  34, 18, 34, crown = 0,  n = (LOD==0)?32:18)
            ]);
            // Carve true ergonomic bucket dish into upper surface (leaves >= 8 mm shell!)
            translate([-28, 0, 74])
                scale([1.18, 0.92, 0.44])
                    sphere(r = 128, $fn = FN_FINE);
        }
        // Front pivot bracket & twin heavy-duty steel coil seat springs underneath rear
        translate([68, 0, -14])
            rounded_box([46, 52, 28], r = 4, segs = 2);
        for (sy = [-68, 68]) {
            // Spring seat mounts
            translate([-92, sy, 2])
                cylinder(d = 34, h = 8, center = true, $fn = FN_LOW);
            // Helical-appearance stacked coils bridging frame cross-bar to pan
            for (k = [0 : 4]) {
                translate([-92, sy, -8 - k * 11])
                    rotate_extrude($fn = FN_LOW)
                        translate([14, 0, 0])
                            circle(d = 6.5, $fn = 10);
            }
            translate([-92, sy, -60])
                cylinder(d = 34, h = 8, center = true, $fn = FN_LOW);
        }
    }
}

// -----------------------------------------------------------------------------
// 7. Model 07 — Trail Reverse Trike Anatomically Tapered MTB Saddle
//    (fixes untapered rectangular slab! 46 mm nose -> 148 mm sit-bones + rails!)
// -----------------------------------------------------------------------------
module seat_trail_mtb(ox = -280, oz = 768) {
    translate([ox, 0, oz]) {
        // True anatomically tapered MTB saddle with central perineal relief channel
        loft_rings([
            saddle_section_yz(-140, 72, 28, 56, crown = 6, groove_d = 5.5, n = (LOD==0)?32:20),
            saddle_section_yz(-95,  76, 22, 54, crown = 8, groove_d = 7.0, n = (LOD==0)?32:20),
            saddle_section_yz(-35,  62, 18, 48, crown = 8, groove_d = 7.0, n = (LOD==0)?32:20),
            saddle_section_yz( 35,  38, 18, 46, crown = 7, groove_d = 4.5, n = (LOD==0)?32:20),
            saddle_section_yz( 95,  26, 18, 44, crown = 6, groove_d = 2.0, n = (LOD==0)?32:20),
            saddle_section_yz( 138, 22, 14, 38, crown = 4, groove_d = 0.0, n = (LOD==0)?32:20)
        ]);
        // Twin Ø7 mm chromoly saddle rails anchored into nose & rear tail cups
        for (sy = [-22, 22]) {
            translate([-12, sy, 2])
                rotate([0, 90, 0])
                    cylinder(d = 7.2, h = 166, center = true, $fn = FN_LOW);
            // Rear & front rail receiver sockets
            translate([-96, sy, 14])
                rounded_box([22, 14, 24], r = 3, segs = 2);
            translate([72, sy, 12])
                rounded_box([22, 14, 22], r = 3, segs = 2);
        }
        // CNC billet seatpost rail clamp
        translate([-10, 0, -4])
            rounded_box([44, 58, 26], r = 5, segs = 3);
    }
}

// -----------------------------------------------------------------------------
// 8. Model 08 — Folding Recumbent Trike Continuous S-Curve Ergonomic Shell
//    (fixes pan/backrest gap & strips all brand text!)
// -----------------------------------------------------------------------------
module seat_recumbent_mesh() {
    // Continuous S-curved profile in XZ plane swept laterally across width = 260 mm
    // Seamless curve from front thigh support [-0, 315] -> lumbar [-270, 360] -> headrest [-485, 785]
    spine = [
        [  95, 320, 122],
        [  20, 304, 130],
        [ -75, 298, 132],
        [-175, 310, 130],
        [-248, 355, 128],
        [-305, 438, 126],
        [-365, 558, 124],
        [-425, 678, 118],
        [-480, 775, 108]
    ];
    // Continuous perimeter aluminum side rails
    for (sy = [-1, 1]) {
        for (i = [0 : len(spine) - 2]) {
            p0 = spine[i];
            p1 = spine[i + 1];
            hull() {
                translate([p0[0], sy * p0[2], p0[1]]) sphere(d = 22, $fn = FN_LOW);
                translate([p1[0], sy * p1[2], p1[1]]) sphere(d = 22, $fn = FN_LOW);
            }
        }
        // Side lumbar bolsters wrapping cleanly along shell edges
        for (i = [3 : len(spine) - 2]) {
            p0 = spine[i];
            p1 = spine[i + 1];
            hull() {
                translate([p0[0] + 10, sy * (p0[2] - 8), p0[1] + 6]) sphere(d = 26, $fn = FN_LOW);
                translate([p1[0] + 10, sy * (p1[2] - 8), p1[1] + 6]) sphere(d = 26, $fn = FN_LOW);
            }
        }
    }
    // Continuous curved composite/mesh shell connecting pan -> backrest seamlessly
    for (i = [0 : len(spine) - 2]) {
        p0 = spine[i];
        p1 = spine[i + 1];
        w = (p0[2] + p1[2]); // full width minus edge inset
        hull() {
            translate([p0[0], 0, p0[1] + 8])
                rounded_box([24, w - 12, 22], r = 8, segs = 3);
            translate([p1[0], 0, p1[1] + 8])
                rounded_box([24, w - 12, 22], r = 8, segs = 3);
        }
    }
    // Top cross-tube & contoured neutral headrest cushion (NO brand logo!)
    translate([-480, 0, 775])
        rotate([90, 0, 0])
            cylinder(d = 22, h = 216, center = true, $fn = FN_LOW);
    translate([-474, 0, 790])
        rotate([90, 0, 0])
            cylinder(d = 54, h = 198, center = true, $fn = FN_MED);
    // Mounting struts tying shell solidly to frame spine
    translate([-140, 0, 290])
        rotate([90, 0, 0])
            cylinder(d = 20, h = 264, center = true, $fn = FN_LOW);
    translate([-400, 0, 580])
        rotate([90, 0, 0])
            cylinder(d = 20, h = 246, center = true, $fn = FN_LOW);
}

// -----------------------------------------------------------------------------
// 9. Model 09 — Hubless Supermoto Sculpted Tapered Sport Saddle
// -----------------------------------------------------------------------------
module seat_supermoto(ox = -260, oz = 775, slope_deg = 14.3) {
    translate([ox, 0, oz])
        rotate([0, slope_deg, 0]) {
            translate([0, 0, 5])
                rounded_box([400, 148, 12], r = 24, segs = 4);
            loft_rings([
                saddle_section_yz(-225, 78, 6, 72, crown = 6, n = (LOD==0)?28:18),
                saddle_section_yz(-150, 92, 6, 74, crown = 9, n = (LOD==0)?28:18),
                saddle_section_yz(-75,  90, 6, 52, crown = 8, n = (LOD==0)?28:18),
                saddle_section_yz( 40,  82, 6, 50, crown = 7, n = (LOD==0)?28:18),
                saddle_section_yz( 145, 62, 6, 52, crown = 6, n = (LOD==0)?28:18),
                saddle_section_yz( 212, 46, 8, 48, crown = 4, n = (LOD==0)?28:18)
            ]);
        }
}

// -----------------------------------------------------------------------------
// 10. White-Labeled Extended 2-Person Tandem Saddle (replaces old branded helper)
// -----------------------------------------------------------------------------
module seat_extended_2p(ox, oz, rider_len = 260, pass_len = 420, step_z = 48, back_h = 240) {
    translate([ox, 0, oz]) {
        difference() {
            loft_rings([
                saddle_section_yz(-pass_len - 30, 98,  step_z, step_z + 64, crown = 9, n = (LOD==0)?28:18),
                saddle_section_yz(-pass_len + 80, 108, step_z, step_z + 78, crown = 10, n = (LOD==0)?28:18),
                saddle_section_yz(-20,            108, 0,      step_z + 76, crown = 10, n = (LOD==0)?28:18),
                saddle_section_yz( 80,            104, 0,      82,          crown = 10, n = (LOD==0)?28:18),
                saddle_section_yz( rider_len,     84,  0,      76,          crown = 8,  n = (LOD==0)?28:18)
            ]);
            stitch_groove_cuts([-pass_len + 120, -pass_len + 200, -140, -60, 40, 120, 190], step_z + 86, 224, groove_w = 5.0);
        }
        // Contoured lumbar backrest pad
        translate([-pass_len - 18, 0, step_z + back_h / 2 + 20])
            rotate([0, -16, 0])
                rounded_box([44, 192, back_h], r = 18, segs = 4);
        // Under-seat carrier rail frame
        for (sy = [-88, 88])
            translate([-pass_len / 2 + rider_len * 0.25, sy, -8])
                rounded_box([pass_len + rider_len * 0.7, 20, 18], r = 5, segs = 2);
    }
}
