// =============================================================================
// ebike_scad/wheels/hubless_donut_motor.scad — Hubless Direct-Drive Donut Motor
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Canonical frame: mm, +X forward, +Y left (brake disc side), +Z up.
// Exact radial stack (default bore_r = 150, airgap_mm = 1.0):
//   - Open hollow bore:        R < 150.0 mm
//   - 48 Cooling fins:         R = 144.0..158.0 mm
//   - Stationary stator ring:  R = 158.0..186.0 mm
//   - 36 Laminated poles/coil: R = 186.0..218.0 mm  (r_stator_out = 218.0)
//   - Air gap (EXACT 1.0 mm!): R = 218.0..219.0 mm  (0.000 mm^3 overlap!)
//   - 48 Neodymium magnets:    R = 219.0..236.0 mm  (r_magnet_in  = 219.0)
//   - Rotating rotor carrier:  R = 236.0..246.0 mm
//   - Outer detachable rim:    R = 246.0..264.0 mm
//   - Sport donut tire:        R = 258.0..340.0 mm  (strictly <= tire_od / 2)
//   - RU slewing bearing:      inner 186..209 / rollers / outer 209..232 (seated outboard of coils)
// =============================================================================

// @module hubless_donut_motor
// @summary Parameterized hubless direct-drive donut motor wheel with exact radial
//          airgap verification, crossed-roller RU slewing ring, perimeter wave
//          brake rotor, and radial-mount 4-piston hydraulic caliper.
// @print_ready false

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <../core/anchors.scad>
use <../hardware/bearings_joints.scad>
use <../hardware/electrical_hardware.scad>
use <brakes.scad>

// Shared exact radial stack calculator guaranteeing r_magnet_in - r_stator_out == airgap_mm
function _eb_hubless_radii(bore_r = 150, airgap_mm = 1.0, tire_od = 680) =
    let(
        r_fin_in         = bore_r - 6.0,
        r_stator_in      = bore_r + 8.0,
        r_stator_back    = r_stator_in + 28.0,   // 186.0
        r_stator_out     = r_stator_back + 32.0, // 218.0
        r_magnet_in      = r_stator_out + airgap_mm, // 219.0 (exact airgap!)
        r_magnet_out     = r_magnet_in + 17.0,   // 236.0
        r_rotor_in       = r_magnet_out,         // 236.0
        r_rotor_out      = r_rotor_in + 10.0,    // 246.0
        r_rim_in         = r_rotor_out,          // 246.0
        r_rim_out        = r_rim_in + 18.0,      // 264.0
        r_tire_out       = tire_od / 2,          // 340.0
        r_disc_in        = r_stator_out - 14.0,  // 204.0
        r_disc_out       = r_rotor_out - 2.0     // 244.0
    )
    [
        r_fin_in, r_stator_in, r_stator_back, r_stator_out,
        r_magnet_in, r_magnet_out, r_rotor_in, r_rotor_out,
        r_rim_in, r_rim_out, r_tire_out, r_disc_in, r_disc_out
    ];

// @module eb_hubless_stator
// @summary Stationary stator ring with internal passive cooling fins, laminated poles,
//          copper winding blocks, outer shoes at r_stator_out, and forward terminal block.
module eb_hubless_stator(bore_r = 150, airgap_mm = 1.0, n_stator = 36, n_fins = 48) {
    r             = _eb_hubless_radii(bore_r, airgap_mm);
    r_fin_in      = r[0];
    r_stator_in   = r[1];
    r_stator_back = r[2];
    r_stator_out  = r[3];
    fn_f          = eb_fn("fine");
    lod           = is_undef($eb_lod) ? 0 : $eb_lod;
    poles         = (lod <= 1) ? n_stator : max(18, round(n_stator / 2));

    rotate([90, 0, 0]) {
        // Structural stator carrier ring
        eb_color("dark_metal")
        linear_extrude(height = 124.0, center = true)
            difference() {
                circle(r = r_stator_back, $fn = fn_f);
                circle(r = r_stator_in,   $fn = fn_f);
            }

        // Passive air-cooling fins embedded 1.5 mm into stator carrier (no tangent pinch edges)
        eb_cooling_fin_ring(
            r_in   = r_fin_in,
            r_out  = r_stator_in + 1.5,
            h      = 118.0,
            n_fins = n_fins,
            fin_w  = 4.5
        );

        // Laminated stator teeth + outer pole shoes strictly terminating at r_stator_out
        for (i = [0 : poles - 1]) {
            rotate([0, 0, i * 360 / poles]) {
                // Core tooth embedded 1.5 mm into carrier and 1.0 mm into pole shoe
                eb_color("gunmetal")
                translate([r_stator_back + 14.25, 0, 0])
                    cube([31.5, 12.0, 92.0], center = true);
                // Copper phase winding bobbin
                eb_color("copper")
                translate([r_stator_back + 14.0, 0, 0])
                    cube([20.0, 20.0, 102.0], center = true);
                // Pole shoe outer face at EXACT r_stator_out (218.0 mm default)
                eb_color("steel")
                translate([r_stator_out - 1.5, 0, 0])
                    cube([3.0, 22.0, 92.0], center = true);
            }
        }

        // Forward terminal junction housing (+X), strictly inside stator carrier with Z inset
        eb_color("cfrp")
        translate([r_stator_in + 14.0, 0, 0])
            eb_rounded_box([24.0, 70.0, 118.0], r = 8.0, segs = 3);
    }
}

// @module eb_hubless_slewing_bearing
// @summary Crossed-roller RU-style slewing ring bearing seated axially clear of stator coils.
module eb_hubless_slewing_bearing(bore_r = 150, airgap_mm = 1.0) {
    r             = _eb_hubless_radii(bore_r, airgap_mm);
    r_stator_back = r[2];
    ex            = is_undef($eb_explode) ? 0 : $eb_explode;

    // Seated on right (-Y) carrier face clear of -62 mm carrier wall and ±51 mm coils
    translate([0, -(75.5 + ex * 95.0), 0])
    rotate([90, 0, 0])
        eb_bearing_slewing_ru(
            r_in       = r_stator_back,
            r_out      = r_stator_back + 46.0,
            height     = 26.0,
            roller_d   = 10.8,
            n_rollers  = 44,
            race_clear = 0.15
        );
}

// @module eb_hubless_rotor
// @summary Rotating back-iron rotor carrier with L-flange and N/S arc magnets strictly at r_magnet_in.
module eb_hubless_rotor(bore_r = 150, airgap_mm = 1.0, n_magnets = 48) {
    r            = _eb_hubless_radii(bore_r, airgap_mm);
    r_magnet_in  = r[4];
    r_rotor_in   = r[6];
    r_rotor_out  = r[7];
    fn_f         = eb_fn("fine");
    lod          = is_undef($eb_lod) ? 0 : $eb_lod;
    mags         = (lod <= 1) ? n_magnets : max(24, round(n_magnets / 2));
    // Seat magnets 0.8 mm into back-iron while keeping inner face at EXACT r_magnet_in
    mag_radial   = (r_rotor_in + 0.8) - r_magnet_in;
    mag_mid_r    = r_magnet_in + mag_radial / 2;

    rotate([90, 0, 0]) {
        // Watertight revolved L-profile rotor carrier back-iron
        eb_color("gunmetal")
        rotate_extrude($fn = fn_f)
            polygon([
                [r_rotor_in,       57.0],
                [r_rotor_out,      57.0],
                [r_rotor_out,     -59.0],
                [r_rotor_in - 14, -59.0],
                [r_rotor_in - 14, -49.0],
                [r_rotor_in,      -49.0]
            ]);

        // Alternating N/S arc magnets with inner radius EXACTLY r_magnet_in
        for (i = [0 : mags - 1]) {
            is_n = (i % 2 == 0);
            eb_color(is_n ? [0.92, 0.24, 0.32] : [0.22, 0.72, 0.94])
            rotate([0, 0, i * 360 / mags])
                translate([mag_mid_r, 0, 0])
                    cube([mag_radial, 20.0, 96.0], center = true);
        }
    }
}

// @module eb_hubless_rim_tire
// @summary Detachable outer CNC rim ring and wide sport donut tire (strictly max_r <= tire_od / 2).
module eb_hubless_rim_tire(bore_r = 150, airgap_mm = 1.0, tire_od = 680, tire_w = 200) {
    r          = _eb_hubless_radii(bore_r, airgap_mm, tire_od);
    r_rim_in   = r[8];
    r_rim_out  = r[9];
    r_tire_out = r[10];
    tire_in    = r_rim_out - 6.0;
    span       = max(20.0, r_tire_out - tire_in);
    rim_w      = max(120.0, tire_w - 15.0);
    hw         = tire_w / 2;
    fn_f       = eb_fn("fine");

    rotate([90, 0, 0]) {
        // Outer detachable billet CNC rim ring (0.6 mm press-fit overlap prevents r=246 coplanar seam)
        eb_color("billet")
        linear_extrude(height = rim_w, center = true)
            difference() {
                circle(r = r_rim_out, $fn = fn_f);
                circle(r = r_rim_in - 0.6,  $fn = fn_f);
            }

        // Sport donut tire carcass strictly bounded by r_tire_out
        eb_color("tire")
        rotate_extrude($fn = fn_f) {
            polygon([
                [tire_in,                -hw * 0.95],
                [tire_in + span * 0.33,  -hw * 1.18],
                [tire_in + span * 0.73,  -hw * 1.12],
                [r_tire_out - span * 0.05, -hw * 0.65],
                [r_tire_out,              0],
                [r_tire_out - span * 0.05,  hw * 0.65],
                [tire_in + span * 0.73,   hw * 1.12],
                [tire_in + span * 0.33,   hw * 1.18],
                [tire_in,                 hw * 0.95]
            ]);
        }
    }
}

// @module eb_hubless_wave_disc
// @summary 24-lobe wavy perimeter brake ring mounted on the left (+Y) side of the hubless wheel.
module eb_hubless_wave_disc(bore_r = 150, airgap_mm = 1.0, lobes = 24, thick = 6.0) {
    r  = _eb_hubless_radii(bore_r, airgap_mm);
    ex = is_undef($eb_explode) ? 0 : $eb_explode;

    translate([0, 76.0 + ex * 110.0, 0])
        eb_perimeter_wave_rotor(
            r_in  = r[11],
            r_out = r[12],
            lobes = lobes,
            thick = thick
        );
}

// @module eb_hubless_radial_caliper
// @summary Radial-mount 4-piston hydraulic caliper straddling the perimeter wave disc at Y = +76 mm.
module eb_hubless_radial_caliper(bore_r = 150, airgap_mm = 1.0, thick = 6.0, accent_mat = "orange") {
    r     = _eb_hubless_radii(bore_r, airgap_mm);
    amp   = min(6.0, (r[12] - r[11]) * 0.15);
    // Position caliper so bridge clears outer wave peak (r[12] + amp) by >= 2 mm
    r_cal = r[12] + amp - 9.0;
    ex    = is_undef($eb_explode) ? 0 : $eb_explode;

    // Mounted at top-rear (125 deg), local +Z pointing radially outward: R_y(-35)*[0,0,1] = [cos(125), 0, sin(125)]
    translate([r_cal * cos(125), 76.0 + ex * 145.0, r_cal * sin(125)])
        rotate([0, -35, 0])
            eb_caliper_hydraulic(
                pistons      = 4,
                body_w       = 68,
                body_h       = 44,
                body_d       = 29,
                rotor_thick  = thick,
                throat_clear = 1.0,
                mount        = "radial",
                accent_mat   = accent_mat
            );
}

// @module eb_hubless_donut_motor
// @summary Complete parameterized hubless direct-drive donut motor wheel assembly with
//          strict radial airgap assertion (r_magnet_in - r_stator_out == airgap_mm).
// @param bore_r Inner open bore radius (mm).
// @param airgap_mm Exact magnetic radial airgap clearance (mm, asserted >= 0.5 mm).
// @param n_stator Number of laminated stator poles/windings.
// @param n_magnets Number of alternating N/S rotor neodymium magnets.
// @param n_fins Number of internal passive air-cooling fins.
// @param tire_od Strict maximum outer tire diameter (mm).
// @param tire_w Overall tire section width along Y (mm).
// @subparts stator, slewing_bearing, rotor, rim_tire, wave_disc, radial_caliper
// @anchors axle_center=[0,0,0], disc_plane=[0,76,0]
// @print_ready false
module eb_hubless_donut_motor(
    bore_r    = 150,
    airgap_mm = 1.0,
    n_stator  = 36,
    n_magnets = 48,
    n_fins    = 48,
    tire_od   = 680,
    tire_w    = 200
) {
    eb_assert_clearance(airgap_mm, 0.5, "hubless_airgap");
    r = _eb_hubless_radii(bore_r, airgap_mm, tire_od);
    assert(
        abs((r[4] - r[3]) - airgap_mm) < 1e-6,
        "eb_hubless_donut_motor: exact radial airgap invariant violated"
    );

    eb_apply_cutaway() {
        if (eb_subpart_enabled("stator"))
            eb_hubless_stator(bore_r, airgap_mm, n_stator, n_fins);
        if (eb_subpart_enabled("slewing_bearing"))
            eb_hubless_slewing_bearing(bore_r, airgap_mm);
        if (eb_subpart_enabled("rotor"))
            eb_hubless_rotor(bore_r, airgap_mm, n_magnets);
        if (eb_subpart_enabled("rim_tire"))
            eb_hubless_rim_tire(bore_r, airgap_mm, tire_od, tire_w);
        if (eb_subpart_enabled("wave_disc"))
            eb_hubless_wave_disc(bore_r, airgap_mm, 24, 6.0);
        if (eb_subpart_enabled("radial_caliper"))
            eb_hubless_radial_caliper(bore_r, airgap_mm, 6.0, "orange");
    }
}
