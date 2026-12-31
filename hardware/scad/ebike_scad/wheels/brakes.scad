// =============================================================================
// ebike_scad/wheels/brakes.scad — Disc Rotors, Perimeter Wave Rings & Calipers
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Canonical frame: mm, +X forward, +Y left (brake disc side), +Z up.
// Rotors lie in the XZ plane centered on the Y axle (friction plane Y = 0).
// Calipers straddle the rotor plane Y = 0 with symmetric opposed piston halves.
// =============================================================================

// @module brakes
// @summary Disc brake rotors (ISO 6-bolt drilled/wave), perimeter wave rings,
//          and symmetric slotted twin/quad-piston hydraulic brake calipers.
// @print_ready true

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <../hardware/fasteners.scad>

// @module eb_disc_rotor
// @summary ISO 6-bolt cross-drilled or wave disc brake rotor in XZ plane (normal +Y).
// @param od Rotor outer diameter in mm (160/180/203/220/250 supported; overridden if radius > 0).
// @param thick Friction track thickness along Y (mm).
// @param bcd Mounting bolt-circle diameter in mm (ISO 6-bolt = 44 mm).
// @param style Rotor profile style: "drilled" | "wave".
// @param radius Optional outer radius override in mm (0 = use od / 2).
// @subparts friction_track, spider_carrier, mount_flange, carrier_bobbins
// @anchors axle_center=[0,0,0]
// @print_ready true
module eb_disc_rotor(
    od     = 203,
    thick  = 4.0,
    bcd    = 44,
    style  = "drilled",
    radius = 0
) {
    r          = (radius > 0) ? radius : (od / 2);
    fn_f       = eb_fn("fine");
    fn_m       = eb_fn("med");
    fn_l       = eb_fn("low");
    lod        = is_undef($eb_lod) ? 0 : $eb_lod;
    track_in   = r * 0.64;
    bcd_r      = min(bcd / 2, r * 0.42);
    hub_r      = max(bcd_r + 6.5, r * 0.28);
    bore_r     = min(bcd_r - 5.2, r * 0.16);
    n_vents    = (lod <= 0) ? 24 : (lod == 1 ? 18 : 12);
    wave_amp   = (style == "wave") ? min(4.2, r * 0.04) : 0;
    wave_lobes = 12;
    wave_pts   = (lod <= 0) ? 96 : 60;

    eb_assert_wall(thick, "eb_disc_rotor thick");

    outer_2d = (style == "wave")
        ? [
            for (i = [0 : wave_pts - 1])
                let(
                    a  = i * 360 / wave_pts,
                    rr = (r - wave_amp * 0.5) + wave_amp * 0.5 * sin(a * wave_lobes)
                )
                [rr * cos(a), rr * sin(a)]
          ]
        : eb_profile_circle(r, fn_f);

    rotate([90, 0, 0]) {
        eb_color("steel")
        difference() {
            union() {
                // Outer friction track ring
                linear_extrude(height = thick, center = true)
                    difference() {
                        polygon(outer_2d);
                        circle(r = track_in, $fn = fn_f);
                    }
                // Inner 6-arm spider carrier
                for (i = [0 : 5]) {
                    a = i * 60;
                    rotate([0, 0, a + 12])
                        translate([(hub_r + track_in) * 0.5, 0, 0])
                            eb_rounded_box([track_in - hub_r + 10.0, max(9.0, r * 0.105), thick + 0.4], r = 2.0, segs = 2);
                }
                // Central ISO 6-bolt mounting flange
                cylinder(r = hub_r, h = thick + 1.5, center = true, $fn = fn_m);
            }
            // Center axle/hub bore
            cylinder(r = max(4.0, bore_r), h = thick + 4.0, center = true, $fn = fn_m);
            // Staggered radial cooling perforations across friction track
            for (i = [0 : n_vents - 1]) {
                a  = i * 360 / n_vents;
                rr = (i % 2 == 0) ? (r * 0.87 - wave_amp * 0.35) : (r * 0.745);
                translate([rr * cos(a), rr * sin(a), 0])
                    cylinder(r = max(2.2, r * 0.042), h = thick + 4.0, center = true, $fn = 10);
            }
            // ISO 6-bolt mounting holes (M5 clearance = 5.5 mm)
            for (i = [0 : 5]) {
                a = i * 60;
                translate([bcd_r * cos(a), bcd_r * sin(a), 0])
                    cylinder(d = eb_fastener_spec("M5")[1], h = thick + 4.0, center = true, $fn = 12);
            }
        }

        // 6 CNC stainless floating carrier bobbins on >= 180 mm rotors
        if (lod <= 1 && r >= 90) {
            eb_color("gunmetal")
            for (i = [0 : 5]) {
                a = i * 60;
                translate([track_in * cos(a), track_in * sin(a), 0])
                    cylinder(d = min(12.0, r * 0.115), h = thick + 2.0, center = true, $fn = fn_l);
            }
        }
    }
}

// @module eb_perimeter_wave_rotor
// @summary Multi-lobe wavy perimeter brake ring in XZ plane (normal +Y) for hubless drives.
// @param r_in Nominal inner wave radius (mm).
// @param r_out Nominal outer wave radius (mm).
// @param lobes Number of perimeter sinusoidal wave lobes.
// @param thick Axial ring thickness along Y (mm).
// @subparts wave_ring
// @anchors axle_center=[0,0,0]
// @print_ready true
module eb_perimeter_wave_rotor(
    r_in  = 204,
    r_out = 244,
    lobes = 24,
    thick = 6.0
) {
    eb_assert_wall(thick, "eb_perimeter_wave_rotor thick");
    eb_assert_clearance(r_out - r_in, 24.0, "eb_perimeter_wave_rotor radial_span");

    lod      = is_undef($eb_lod) ? 0 : $eb_lod;
    n_pts    = (lod <= 0) ? max(120, lobes * 6) : max(72, lobes * 4);
    amp      = min(6.0, (r_out - r_in) * 0.15);
    r_mid    = (r_in + r_out) / 2;
    vent_r   = min(6.0, (r_out - r_in - 2 * amp) * 0.22);

    outer_pts = [
        for (i = [0 : n_pts - 1])
            let(a = i * 360 / n_pts, rr = r_out + amp * sin(a * lobes))
            [rr * cos(a), rr * sin(a)]
    ];
    inner_pts = [
        for (i = [0 : n_pts - 1])
            let(a = i * 360 / n_pts, rr = r_in + amp * cos(a * lobes))
            [rr * cos(a), rr * sin(a)]
    ];

    eb_color("steel")
    rotate([90, 0, 0])
        linear_extrude(height = thick, center = true)
            difference() {
                polygon(outer_pts);
                polygon(inner_pts);
                for (i = [0 : lobes - 1]) {
                    a = i * 360 / lobes;
                    translate([r_mid * cos(a), r_mid * sin(a)])
                        circle(r = vent_r, $fn = (lod <= 0 ? 12 : 8));
                }
            }
}

// @module eb_caliper_hydraulic
// @summary True symmetric slotted twin/quad-piston hydraulic brake caliper straddling Y = 0.
//          Guarantees throat_w = rotor_thick + 2 * throat_clear (>= 6 mm), >= 7 mm wall per
//          piston half, and strict inboard/outboard envelope |Y| <= body_d / 2.
// @param pistons Opposed piston count: 2 (twin) or 4 (quad).
// @param body_w Tangential caliper length along X (mm).
// @param body_h Radial caliper height along Z (mm).
// @param body_d Total axial caliper thickness along Y (mm); max |Y| strictly <= body_d / 2.
// @param rotor_thick Target disc rotor thickness (mm).
// @param throat_clear Per-side running clearance between rotor face and caliper throat wall (mm).
// @param mount Mounting flange style: "post" | "radial".
// @param accent_mat Semantic material token for anodized piston/side accent plates.
// @subparts housing, piston_bosses, accent_plates, bridge, pad_bolts, banjo, bleed_nipple, mount_ears
// @anchors rotor_plane=[0,0,0], banjo_port=[body_w*0.36,0,body_h*0.44]
// @print_ready true
module eb_caliper_hydraulic(
    pistons      = 2,
    body_w       = 56,
    body_h       = 40,
    body_d       = 27,
    rotor_thick  = 4.0,
    throat_clear = 1.0,
    mount        = "post",
    accent_mat   = "orange"
) {
    throat_w = rotor_thick + 2 * throat_clear;
    assert(pistons == 2 || pistons == 4, "eb_caliper_hydraulic: pistons must be 2 or 4");
    assert(throat_w >= 6.0, str("eb_caliper_hydraulic: throat_w ", throat_w, " < 6.0 mm"));
    assert(body_d - throat_w >= 14.0, "Calipers require >= 7 mm wall per piston half");

    half_d      = body_d / 2;
    wall_half   = (body_d - throat_w) / 2;
    fn_m        = eb_fn("med");
    fn_l        = eb_fn("low");
    lod         = is_undef($eb_lod) ? 0 : $eb_lod;
    bridge_h    = max(9.0, body_h * 0.24);
    slot_h      = body_h - bridge_h + 2.0; // opens cleanly through -Z for rotor entry
    slot_z_ctr  = -body_h / 2 + slot_h / 2 - 1.0;
    piston_xs   = (pistons == 4) ? [-body_w * 0.22, body_w * 0.22] : [0];
    piston_d    = (pistons == 4) ? min(body_h * 0.48, body_w * 0.34) : min(body_h * 0.56, body_w * 0.44);
    boss_inset  = 1.4; // recess outer cheeks slightly so bosses & plates sit flush at <= body_d/2
    housing_d   = body_d - 2 * boss_inset;
    pin_xs      = [-body_w * 0.32, body_w * 0.32];
    pin_z       = body_h / 2 - bridge_h * 0.52;

    // 1. Main sculpted caliper shell + structural inner bridge across +Z (rotor slot cut centered at Y=0)
    eb_color("dark_metal")
    difference() {
        union() {
            // Core machined caliper body (slightly recessed from +/-half_d for flush piston bosses)
            eb_rounded_box([body_w, housing_d, body_h], r = 7.0, segs = 3);

            // Top structural stiffening bridge spanning full Y width across +Z arch
            translate([0, 0, body_h / 2 - bridge_h / 2])
                eb_rounded_box([body_w * 0.88, body_d - 0.8, bridge_h], r = 4.5, segs = 2);

            // Opposed piston bosses strictly flush with +/- body_d / 2
            for (sy = [-1, 1], px = piston_xs) {
                translate([px, sy * (half_d - wall_half * 0.45), -body_h * 0.08])
                    rotate([90, 0, 0])
                        cylinder(d = piston_d, h = wall_half * 0.90, center = true, $fn = fn_m);
            }

            // Mounting ears strictly inside +/- body_d / 2 envelope
            if (mount == "radial") {
                for (sx = [-1, 1]) {
                    translate([sx * (body_w * 0.36), 0, body_h * 0.52])
                        eb_rounded_box([14.0, body_d - 3.0, 18.0], r = 4.0, segs = 2);
                }
            } else {
                // ISO post-mount twin ears offset cleanly along -X/+X rear flank
                for (sx = [-1, 1]) {
                    translate([sx * (body_w * 0.46), 0, body_h * 0.16])
                        eb_rounded_box([14.0, min(body_d - 3.0, 18.0), 16.0], r = 4.0, segs = 2);
                }
            }
        }

        // TRUE symmetric rotor clearance slot straddling Y = 0, opening downward (-Z) and axially along X
        translate([0, 0, slot_z_ctr])
            cube([body_w + 36.0, throat_w, slot_h], center = true);

        // Slight chamfered upper cooling inspection window in the bridge center (keeps thick side ribs)
        if (lod <= 1) {
            translate([0, 0, body_h / 2 - bridge_h * 0.48])
                cube([body_w * 0.30, throat_w + 2.0, bridge_h + 4.0], center = true);
        }

        // Mounting ear bolt bores (M6 clearance)
        if (mount == "radial") {
            for (sx = [-1, 1]) {
                translate([sx * (body_w * 0.36), 0, body_h * 0.56])
                    cylinder(d = eb_fastener_spec("M6")[1], h = 24.0, center = true, $fn = fn_l);
            }
        } else {
            for (sx = [-1, 1]) {
                translate([sx * (body_w * 0.52), 0, body_h * 0.16])
                    rotate([0, 90, 0])
                        cylinder(d = eb_fastener_spec("M6")[1], h = 20.0, center = true, $fn = fn_l);
            }
        }

        // Pad retaining bolt cross-bores
        for (px = pin_xs) {
            translate([px, 0, pin_z])
                rotate([90, 0, 0])
                    cylinder(d = 3.4, h = body_d + 4.0, center = true, $fn = 10);
        }
    }

    // 2. Anodized side accent rings / bore caps flush with +/- body_d / 2
    eb_color(accent_mat)
    for (sy = [-1, 1], px = piston_xs) {
        translate([px, sy * (half_d - 0.8), -body_h * 0.08])
            rotate([90, 0, 0])
                cylinder(d = piston_d * 0.78, h = 1.6, center = true, $fn = fn_m);
    }

    // 3. Opposed internal piston crowns & thin sintered brake pad backing ears visible in throat
    if (lod <= 1) {
        for (sy = [-1, 1]) {
            eb_color("chrome")
            for (px = piston_xs) {
                translate([px, sy * (throat_w / 2 + 0.55), -body_h * 0.08])
                    rotate([90, 0, 0])
                        cylinder(d = piston_d * 0.64, h = 1.1, center = true, $fn = fn_l);
            }
        }
    }

    // 4. Twin stainless pad retaining bolts (flush within +/- half_d)
    eb_color("steel")
    for (px = pin_xs) {
        translate([px, half_d - 1.5, pin_z])
            rotate([90, 0, 0])
                cylinder(d = 3.0, h = body_d - 3.0, $fn = 10);
        translate([px, half_d - 0.3, pin_z])
            rotate([90, 0, 0])
                cylinder(d = 5.4, h = 1.2, $fn = 6);
    }

    // 5. Banjo hydraulic fitting (+X upper shoulder, centered within |Y| <= half_d)
    eb_color("chrome")
    translate([body_w * 0.34, 0, body_h * 0.52]) {
        cylinder(d = min(11.0, body_d * 0.44), h = 9.0, center = true, $fn = fn_l);
        translate([7.5, 0, 1.5])
            rotate([0, 90, 0])
                cylinder(d = 6.2, h = 12.0, center = true, $fn = 10);
    }

    // 6. Bleed nipple + dark rubber dust cap (-X upper shoulder)
    translate([-body_w * 0.28, 0, body_h * 0.52]) {
        eb_color("brass")
        cylinder(d = 6.0, h = 8.0, center = true, $fn = 6);
        eb_color("tire")
        translate([0, 0, 5.2])
            cylinder(d1 = 5.4, d2 = 4.2, h = 5.0, center = true, $fn = 10);
    }
}
