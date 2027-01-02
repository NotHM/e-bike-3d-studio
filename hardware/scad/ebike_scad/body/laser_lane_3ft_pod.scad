// =============================================================================
// ebike_scad/body/laser_lane_3ft_pod.scad — Standardized 3-ft (0.9144 m) Rear
//                                           Laser Safety-Lane Clamshell Pod
// =============================================================================
// Pure OpenSCAD, zero external dependencies outside ebike_scad, use-safe.
// Canonical frame: mm, +X forward, +Y left, +Z up.
// Fits cleanly on a 220 x 220 mm FDM print bed without supports.
//
// Key specs (Sparky v8 Wave 1B / Pillar 5):
//   - Outer IPX4 clamshell housing: 72 x 30 x 28 mm (Y x X x Z)
//   - Continuous 1.5 mm EPDM O-ring seal groove (1.9 W x 1.2 D mm)
//   - Opaque -15 deg downward eye-safe cutoff visor shroud (IEC 60825-1 Class 2)
//   - Dual dia 8.0 mm diode barrel pockets at Y = +/-25.0 mm (0.20 mm FDM slip)
//   - Internal CC driver PCB bay: 40 x 18 x 10 mm with 0.20 mm slip tolerance
//   - Central M5 heat-set pinch boss clamping height cam & rear rack bracket
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <../hardware/fasteners.scad>

// Default pod dimensions (mm)
EB_LASER_POD_W        = 72.0;  // Overall width along Y
EB_LASER_POD_D        = 30.0;  // Overall depth along X (front/rear split at X = 0)
EB_LASER_POD_H        = 28.0;  // Overall height along Z
EB_LASER_DIODE_D      = 8.0;   // Standard 650 nm cylindrical-lens diode barrel OD
EB_LASER_DIODE_PITCH  = 50.0;  // Center-to-center diode spacing along Y (+/-25 mm)
EB_LASER_SLIP         = 0.20;  // FDM slip fit clearance
EB_LASER_ORING_CORD   = 1.5;   // EPDM perimeter seal cord diameter
EB_LASER_CUTOFF_DEG   = 15.0;  // Max upward beam elevation cutoff (-15 deg below horizontal)

// @function eb_laser_tilt_deg
// @summary Compute diode barrel lateral tilt angle from vertical for exact 3-ft (914.4 mm) lane clearance.
// @param mount_h_mm Tail pod height above ground (mm).
// @param is_trike If true, add nominal 445 mm trike half-track offset ("T-Trike" outer wheel clearance).
// @param half_track_mm Optional override half-track offset (mm).
function eb_laser_tilt_deg(mount_h_mm = 792.0, is_trike = false, half_track_mm = 445.0) =
    let(
        target_y = 914.4 + (is_trike ? half_track_mm : 0.0),
        eff_y    = max(100.0, target_y - EB_LASER_DIODE_PITCH / 2)
    )
    atan2(eff_y, max(200.0, mount_h_mm));

// Internal 2D YZ perimeter outline of the clamshell pod
module _eb_pod_profile_2d(w = EB_LASER_POD_W, h = EB_LASER_POD_H, r = 5.0) {
    polygon(eb_profile_rounded_rect(w, h, r, segs = 4));
}

// Internal opaque -15 deg downward eye-safe cutoff visor shroud attached to aft face (-X)
module _eb_laser_cutoff_visor(
    pod_w      = EB_LASER_POD_W,
    pod_d      = EB_LASER_POD_D,
    pod_h      = EB_LASER_POD_H,
    cutoff_deg = EB_LASER_CUTOFF_DEG,
    visor_len  = 16.0,
    wall       = 2.4
) {
    // Hood starts flush at aft face (X = -pod_d/2) and angles strictly -cutoff_deg downward
    // so neither direct nor scattered line rays can escape above -15 deg elevation.
    translate([-pod_d / 2 + 0.5, 0, pod_h / 2 - wall * 0.55]) {
        difference() {
            union() {
                // Upper inclined baffle roof pitched downward by cutoff_deg toward -X
                translate([-visor_len / 2, 0, -visor_len * tan(cutoff_deg) / 2])
                rotate([0, -cutoff_deg, 0])
                    cube([visor_len + 1.0, pod_w - 4.0, wall], center = true);

                // Twin stepped side cheeks blocking high-angle lateral stray rays
                for (sy = [-1, 1]) {
                    translate([0, sy * (pod_w / 2 - 2.0 - wall / 2), 0])
                    rotate([90, 0, 0])
                    linear_extrude(height = wall, center = true)
                        polygon([
                            [ 0.5,        wall / 2],
                            [-visor_len,  wall / 2 - visor_len * tan(cutoff_deg)],
                            [-visor_len, -10.5],
                            [ 0.5,       -14.0]
                        ]);
                }
            }
            // Trim bottom cleanly so visor clears rear beam exit cones & mounts cleanly
            translate([-visor_len - 4.0, 0, -pod_h])
                cube([visor_len * 2.5, pod_w + 4.0, pod_h * 0.5], center = true);
        }
    }
}

// Shared cavity & bore cutter subtracting PCB bay, barrel tilt windows, cable gland & seal groove
module _eb_pod_common_cuts(
    pod_w       = EB_LASER_POD_W,
    pod_d       = EB_LASER_POD_D,
    pod_h       = EB_LASER_POD_H,
    diode_d     = EB_LASER_DIODE_D,
    diode_pitch = EB_LASER_DIODE_PITCH,
    tilt_deg    = 48.21,
    pitch_deg   = 32.0,
    slip        = EB_LASER_SLIP
) {
    fn_m    = eb_fn("med");
    fn_l    = eb_fn("low");
    wall    = 2.6;
    half_y  = diode_pitch / 2;
    bore_d  = diode_d + 2 * slip;
    pcb_w   = 40.0 + 2 * slip;
    pcb_h   = 18.0 + 2 * slip;
    pcb_d   = 10.0 + 2 * slip;

    // 1. Internal CC driver PCB & wiring bay centered between barrel cavities
    eb_rounded_box([pcb_d + 4.0, pcb_w, pcb_h], r = 2.0, segs = 2);

    // 2. Twin diode barrel pockets & swept tilt slots (+/-43..72 deg clearance around X axis)
    for (sy = [-1, 1]) {
        // Primary nominal angled diode barrel socket
        translate([-1.0, sy * half_y, -2.0])
        rotate([sy * tilt_deg, -pitch_deg, 0])
            cylinder(d = bore_d, h = pod_h + 18.0, center = true, $fn = fn_m);

        // Swept exit window allowing 43..72 deg height-cam adjustment without shell clipping
        for (a = [43, 52, 62, 72]) {
            translate([-2.5, sy * half_y, -2.0])
            rotate([sy * a, -pitch_deg, 0])
                cylinder(d = bore_d + 0.6, h = pod_h + 12.0, center = true, $fn = fn_l);
        }

        // Open lower-aft beam exit slot milled through bottom/rear wall
        hull() {
            translate([-pod_d / 2, sy * (half_y + 1.0), -6.5])
                cube([14.0, bore_d + 2.5, 11.0], center = true);
            translate([-pod_d / 2 + 1.0, sy * (half_y + 7.0), -11.5])
                cube([12.0, bore_d + 3.5, 8.0], center = true);
        }

        // Internal side clearance bay cradling tilting barrel pivot collar
        translate([0, sy * half_y, -1.5])
            eb_rounded_box([pod_d - 2 * wall - 1.0, 15.0, pod_h - 2 * wall - 2.0], r = 2.5, segs = 2);
    }

    // 3. Bottom USB-C / 12V wire gland strain-relief notch (centered at Y = 0, Z = -pod_h/2)
    translate([0, 0, -pod_h / 2])
    rotate([0, 90, 0])
        cylinder(d = 4.8 + slip, h = 14.0, center = true, $fn = fn_l);

    // 4. Central M5 pinch-bolt through bore & front heat-set insert pocket
    rotate([0, 90, 0]) {
        // Rear shell clearance bore (M5 = 5.5 mm)
        translate([0, 0, -pod_d / 4 - 2.0])
            cylinder(d = 5.5, h = pod_d / 2 + 8.0, center = true, $fn = fn_l);
        // Front shell M5 heat-set insert pocket (OD ~7.1 mm, depth 9.5 mm)
        translate([0, 0, 5.2])
            cylinder(d = 7.1, h = 9.8, center = true, $fn = fn_m);
        // Counterbore for M5 socket head on aft face
        translate([0, 0, -pod_d / 2 + 1.8])
            cylinder(d = 9.5, h = 4.4, center = true, $fn = fn_l);
    }

    // 5. Four corner M3 clamshell fastener bores (Y = +/-30.5, Z = +/-8.5)
    for (sy = [-1, 1], sz = [-1, 1]) {
        translate([0, sy * (pod_w / 2 - 5.5), sz * (pod_h / 2 - 5.5)])
        rotate([0, 90, 0]) {
            cylinder(d = 3.4, h = pod_d + 4.0, center = true, $fn = fn_l);
            // Front shell M3 brass insert pocket
            translate([0, 0, 3.8])
                cylinder(d = 4.5, h = 6.0, center = true, $fn = fn_l);
            // Rear shell M3 head recess
            translate([0, 0, -pod_d / 2 + 1.5])
                cylinder(d = 6.2, h = 3.6, center = true, $fn = fn_l);
        }
    }
}

// Continuous 1.5 mm EPDM O-ring groove milled onto mating parting face (X = 0)
module _eb_pod_oring_groove(
    pod_w = EB_LASER_POD_W,
    pod_h = EB_LASER_POD_H,
    cord  = EB_LASER_ORING_CORD
) {
    gr_w = cord + 0.4;       // 1.9 mm groove width (~20% radial squeeze clearance)
    gr_d = cord * 0.80;      // 1.2 mm groove depth (~20% axial compression)
    inset = 2.6;
    translate([-0.15, 0, 0])
    rotate([90, 0, 90])
    linear_extrude(height = gr_d + 0.15, convexity = 6)
        difference() {
            offset(delta = -inset + gr_w / 2)
                _eb_pod_profile_2d(pod_w, pod_h, r = 5.0);
            offset(delta = -inset - gr_w / 2)
                _eb_pod_profile_2d(pod_w, pod_h, r = 5.0);
        }
}

// @module eb_laser_pod_front_shell
// @summary Forward (+X) IPX4 clamshell half with M5 pinch insert boss, PCB standoffs & EPDM seal groove.
module eb_laser_pod_front_shell(
    tilt_deg    = 48.21,
    pitch_deg   = 32.0,
    diode_d     = EB_LASER_DIODE_D,
    diode_pitch = EB_LASER_DIODE_PITCH,
    slip        = EB_LASER_SLIP
) {
    pod_w = EB_LASER_POD_W;
    pod_d = EB_LASER_POD_D;
    pod_h = EB_LASER_POD_H;
    fn_m  = eb_fn("med");

    eb_color("cfrp")
    difference() {
        union() {
            // Solid forward shell X in [0, +pod_d/2]
            translate([pod_d / 4, 0, 0])
            rotate([0, 90, 0])
                eb_chamfered_box([pod_h, pod_w, pod_d / 2], bevel = 1.6, r = 5.0, segs = 3);

            // External central M5 pinch boss (mates cleanly to mount backplate)
            translate([pod_d / 2 + 1.0, 0, 0])
            rotate([0, 90, 0])
                cylinder(d = 14.0, h = 4.0, center = true, $fn = fn_m);
        }

        // Subtract common PCB bay, barrel sweep windows, fastener holes
        _eb_pod_common_cuts(pod_w, pod_d, pod_h, diode_d, diode_pitch, tilt_deg, pitch_deg, slip);

        // EPDM 1.5 mm O-ring groove on parting face X = 0
        _eb_pod_oring_groove(pod_w, pod_h, EB_LASER_ORING_CORD);

        // Twin anti-rotation M3 registration pockets matching rear mount bracket (Z = +/-9 mm)
        for (sz = [-1, 1]) {
            translate([pod_d / 2 + 1.0, 0, sz * 9.0])
            rotate([0, 90, 0])
                cylinder(d = 3.2 + slip, h = 4.2, center = true, $fn = eb_fn("low"));
        }
    }
}

// @module eb_laser_pod_rear_shell
// @summary Aft (-X) IPX4 clamshell half with integrated opaque -15 deg downward eye-safe cutoff visor shroud.
module eb_laser_pod_rear_shell(
    tilt_deg    = 48.21,
    pitch_deg   = 32.0,
    diode_d     = EB_LASER_DIODE_D,
    diode_pitch = EB_LASER_DIODE_PITCH,
    slip        = EB_LASER_SLIP
) {
    pod_w = EB_LASER_POD_W;
    pod_d = EB_LASER_POD_D;
    pod_h = EB_LASER_POD_H;

    eb_color("dark_metal")
    difference() {
        union() {
            // Solid aft shell X in [-pod_d/2, 0]
            translate([-pod_d / 4, 0, 0])
            rotate([0, 90, 0])
                eb_chamfered_box([pod_h, pod_w, pod_d / 2], bevel = 1.6, r = 5.0, segs = 3);

            // Integrated opaque -15 deg downward cutoff visor shroud
            _eb_laser_cutoff_visor(pod_w, pod_d, pod_h, EB_LASER_CUTOFF_DEG, visor_len = 16.0, wall = 2.4);
        }

        // Subtract common PCB bay, barrel sweep windows, fastener holes
        _eb_pod_common_cuts(pod_w, pod_d, pod_h, diode_d, diode_pitch, tilt_deg, pitch_deg, slip);

        // Shallow alignment registration step around parting rim (0.20 mm slip)
        translate([-0.2, 0, 0])
        rotate([90, 0, 90])
        linear_extrude(height = 0.8, convexity = 4)
            difference() {
                offset(delta = -4.0 + slip) _eb_pod_profile_2d(pod_w, pod_h, r = 5.0);
                offset(delta = -5.5 - slip) _eb_pod_profile_2d(pod_w, pod_h, r = 5.0);
            }
    }
}

// @module eb_laser_diode_barrel
// @summary Reference 650 nm cylindrical-lens laser diode module (dia 8.0 x 18 mm brass barrel).
module eb_laser_diode_barrel(diode_d = EB_LASER_DIODE_D, length = 18.0) {
    fn_m = eb_fn("med");
    eb_color("brass")
        cylinder(d = diode_d, h = length, center = true, $fn = fn_m);
    eb_color("candy_red")
    translate([0, 0, -length / 2 - 0.5])
        cylinder(d = diode_d * 0.72, h = 1.2, center = true, $fn = fn_m);
}

// @module eb_laser_lane_3ft_pod
// @summary Complete standardized 3-ft rear laser safety-lane pod (assembly, exploded, or flat Z=0 FDM print plate).
// @param part "print_plate" | "all" | "front_shell" | "rear_shell" | "exploded".
// @param mount_h_mm Vehicle taillight mount height above ground (mm; default 792 = road_aero_13).
// @param is_trike If true, index to "T-Trike" outer-wheel 3-ft clearance (+445 mm).
// @param pitch_deg Aft-downward cylindrical line fan pitch angle (deg).
// @param explode_mm Explode separation along X for part="exploded" (mm).
module eb_laser_lane_3ft_pod(
    part       = "print_plate",
    mount_h_mm = 792.0,
    is_trike   = false,
    pitch_deg  = 32.0,
    explode_mm = 22.0
) {
    tilt_deg = eb_laser_tilt_deg(mount_h_mm, is_trike);
    pod_d    = EB_LASER_POD_D;
    half_y   = EB_LASER_DIODE_PITCH / 2;

    if (part == "front_shell") {
        // Parting face (X = 0) laid squarely on Z = 0, boss grows upward (+Z)
        rotate([0, -90, 0])
            eb_laser_pod_front_shell(tilt_deg = tilt_deg, pitch_deg = pitch_deg);
    } else if (part == "rear_shell") {
        // Parting face (X = 0) laid flat on Z = 0, -15 deg visor grows cleanly upward (+Z)
        rotate([0, 90, 0])
            eb_laser_pod_rear_shell(tilt_deg = tilt_deg, pitch_deg = pitch_deg);
    } else if (part == "print_plate") {
        // Side-by-side flat layout inside 92 x 74 mm, both parting faces seated on Z = 0
        translate([-24, 0, 0])
        rotate([0, -90, 0])
            eb_laser_pod_front_shell(tilt_deg = tilt_deg, pitch_deg = pitch_deg);
        translate([24, 0, 0])
        rotate([0, 90, 0])
            eb_laser_pod_rear_shell(tilt_deg = tilt_deg, pitch_deg = pitch_deg);
    } else if (part == "exploded") {
        translate([explode_mm, 0, 0])
            eb_laser_pod_front_shell(tilt_deg = tilt_deg, pitch_deg = pitch_deg);
        translate([-explode_mm, 0, 0])
            eb_laser_pod_rear_shell(tilt_deg = tilt_deg, pitch_deg = pitch_deg);
        for (sy = [-1, 1]) {
            translate([0, sy * half_y, -2.0])
            rotate([sy * tilt_deg, -pitch_deg, 0])
                eb_laser_diode_barrel();
        }
        translate([explode_mm * 0.45, 0, 0])
        rotate([0, 90, 0])
            eb_heatset_insert(size = "M5");
        translate([-explode_mm * 1.6, 0, 0])
        rotate([0, -90, 0])
            eb_bolt_shcs(size = "M5", shank_len = 16);
    } else {
        // Closed assembled pod ("all")
        eb_laser_pod_front_shell(tilt_deg = tilt_deg, pitch_deg = pitch_deg);
        eb_laser_pod_rear_shell(tilt_deg = tilt_deg, pitch_deg = pitch_deg);
        for (sy = [-1, 1]) {
            translate([-1.0, sy * half_y, -2.0])
            rotate([sy * tilt_deg, -pitch_deg, 0])
                eb_laser_diode_barrel();
        }
        translate([-pod_d / 2 + 1.0, 0, 0])
        rotate([0, -90, 0])
            eb_bolt_shcs(size = "M5", shank_len = 16);
    }
}

// Standalone preview / CLI STL export (use-safe: ignored by `use <...>`)
if (is_undef($eb_standalone) ? true : $eb_standalone) {
    eb_laser_lane_3ft_pod(part = "print_plate", mount_h_mm = 792.0);
}
