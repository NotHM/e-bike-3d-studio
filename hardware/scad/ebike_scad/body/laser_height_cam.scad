// =============================================================================
// ebike_scad/body/laser_height_cam.scad — Linked Symmetric 43–72 deg Height-
//                                         Indexing Tilt Cam & Diode Cradles
// =============================================================================
// Pure OpenSCAD, zero external dependencies outside ebike_scad, use-safe.
// Canonical frame: mm, +X forward, +Y left, +Z up.
// Prints flat on Z = 0 inside a 110 x 80 mm patch of a 220 x 220 mm FDM bed.
//
// Key specs (Sparky v8 Wave 1B / Pillar 5):
//   - Sweeps BOTH dia 8.0 mm diode barrels symmetrically across 43..72 deg
//   - 5 tactile V-detent index notches:
//       90 cm -> 44.66 deg | 75 cm -> 49.86 deg | 60 cm -> 56.00 deg
//       T-Trike (+44.5 cm @ 75 cm) -> 60.66 deg | 45 cm -> 63.16 deg
//     (road_aero_13 reference h = 79.2 cm -> 48.21 deg)
//   - Single standard M5 x 16 mm (4 mm hex) locking pinch bolt
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <../hardware/fasteners.scad>

EB_CAM_SWEEP_MIN_DEG  = 43.0;
EB_CAM_SWEEP_MAX_DEG  = 72.0;
EB_CAM_DIODE_PITCH    = 50.0;  // +/-25 mm pivots matching laser_lane_3ft_pod.scad
EB_CAM_SLIP           = 0.20;
EB_CAM_DETENT_ANGLES  = [44.66, 49.86, 56.00, 60.66, 63.16]; // 90cm, 75cm, 60cm, T-Trike, 45cm
EB_CAM_DETENT_LABELS  = ["90cm", "75cm", "60cm", "T-Trike", "45cm"];

// @function eb_cam_slider_z
// @summary Linear stroke offset (mm) mapping barrel tilt_deg (43..72) onto cam slider travel (1.0 mm/deg).
function eb_cam_slider_z(tilt_deg = 48.21) =
    let(t = max(EB_CAM_SWEEP_MIN_DEG, min(EB_CAM_SWEEP_MAX_DEG, tilt_deg)))
    (t - EB_CAM_SWEEP_MIN_DEG) * 0.50; // 14.5 mm compact vertical travel

// @function eb_cam_detent_index
// @summary Return detent angle (deg) by label token ("90cm"|"75cm"|"60cm"|"T-Trike"|"45cm"|"road_aero_13").
function eb_cam_detent_index(label = "road_aero_13") =
    (label == "90cm")         ? 44.66 :
    (label == "75cm")         ? 49.86 :
    (label == "60cm")         ? 56.00 :
    (label == "T-Trike")      ? 60.66 :
    (label == "45cm")         ? 63.16 :
    (label == "road_aero_13") ? 48.21 :
                                49.86;

// @module eb_laser_barrel_cradle
// @summary Single pivoting dia 8.0 mm laser diode barrel cradle with follower pin arm & split pinch clamp.
// @param side +1 left (+Y), -1 right (-Y).
// @param diode_d Laser diode barrel OD (mm).
// @param slip FDM radial clearance (mm).
module eb_laser_barrel_cradle(side = 1, diode_d = 8.0, slip = EB_CAM_SLIP) {
    fn_m   = eb_fn("med");
    fn_l   = eb_fn("low");
    bore_d = diode_d + 2 * slip;
    od     = bore_d + 4.8; // 2.4 mm wall around barrel

    eb_color("brass")
    difference() {
        union() {
            // Cylindrical diode barrel collar centered on local pivot
            cylinder(d = od, h = 11.0, center = true, $fn = fn_m);
            // Pivot trunnion ears straddling the pod internal pocket along +/-X
            for (sx = [-1, 1]) {
                translate([sx * 5.2, 0, 0])
                rotate([0, 90, 0])
                    cylinder(d = 6.0, h = 2.6, center = true, $fn = fn_l);
            }
            // Inward cam follower arm linking barrel angle symmetrically to central slider yoke
            translate([0, -side * 7.0, 0])
                eb_rounded_box([5.5, 10.0, 4.5], r = 1.4, segs = 2);
            // Follower guide pin engaging mirrored cam slot (extends along +X)
            translate([4.5, -side * 10.6, 0])
            rotate([0, 90, 0])
                cylinder(d = 3.2 - slip * 0.5, h = 5.5, center = true, $fn = fn_l);
        }
        // Diode bore with slip fit
        cylinder(d = bore_d, h = 14.0, center = true, $fn = fn_m);
        // Split flexure pinch slot along outer wall so pod compression retains barrel snugly
        translate([0, side * (od / 2), 0])
            cube([1.2, od, 13.0], center = true);
    }
}

// @module eb_laser_height_cam_plate
// @summary Stationary notched detent scale plate carrying 5 sharp V-detents (90/75/60/T-Trike/45 cm) & M5 clamp slot.
module eb_laser_height_cam_plate(slip = EB_CAM_SLIP) {
    fn_l    = eb_fn("low");
    plate_w = 56.0;
    plate_h = 26.0;
    plate_t = 3.6;

    eb_color("billet")
    difference() {
        union() {
            // Rounded backing plate fitting flush on rear face / internal bay of pod
            eb_chamfered_box([plate_t, plate_w, plate_h], bevel = 0.6, r = 3.5, segs = 3);
            // Raised tactile detent comb along left/right inner edges
            for (sy = [-1, 1]) {
                translate([plate_t / 2 + 0.5, sy * 10.8, 0])
                    eb_rounded_box([1.2, 4.0, 22.0], r = 0.8, segs = 2);
            }
        }

        // Central M5 x 16 locking bolt vertical adjustment slot (16 mm total travel)
        hull() {
            for (sz = [-7.5, 7.5]) {
                translate([0, 0, sz])
                rotate([0, 90, 0])
                    cylinder(d = 5.5, h = plate_t + 6.0, center = true, $fn = fn_l);
            }
        }

        // Twin pivot bores at Y = +/-25 mm receiving barrel cradle trunnions
        for (sy = [-1, 1]) {
            translate([0, sy * (EB_CAM_DIODE_PITCH / 2), 0])
            rotate([0, 90, 0])
                cylinder(d = 6.2 + slip, h = plate_t + 4.0, center = true, $fn = fn_l);
        }

        // 5 tactile triangular V-detent notches mapped linearly along Z stroke (44.66..63.16 deg)
        for (ang = EB_CAM_DETENT_ANGLES) {
            zn = eb_cam_slider_z(ang) - 7.25;
            for (sy = [-1, 1]) {
                translate([plate_t / 2 + 0.8, sy * 12.6, zn])
                rotate([0, 0, 45])
                    cube([1.3, 1.3, 1.1], center = true);
            }
            // Crisp laser-etchable horizontal sightline tick mark along center scale rail
            translate([plate_t / 2 + 0.1, 6.2, zn])
                cube([0.8, 3.2, 0.55], center = true);
        }

        // Dedicated double-tick marker next to road_aero_13 reference (48.21 deg)
        zr = eb_cam_slider_z(48.21) - 7.25;
        translate([plate_t / 2 + 0.1, -6.5, zr])
            cube([0.8, 4.0, 0.7], center = true);
    }
}

// @module eb_laser_cam_slider_yoke
// @summary Vertically sliding mirrored dual-cam yoke driving BOTH barrels symmetrically with 1 M5 lock bolt.
module eb_laser_cam_slider_yoke(slip = EB_CAM_SLIP) {
    fn_l    = eb_fn("low");
    yoke_w  = 34.0;
    yoke_h  = 22.0;
    yoke_t  = 3.4;

    eb_color("candy_red")
    difference() {
        union() {
            eb_chamfered_box([yoke_t, yoke_w, yoke_h], bevel = 0.5, r = 2.8, segs = 2);
            // Integrated detent pawl teeth riding the cam plate comb
            for (sy = [-1, 1]) {
                translate([-yoke_t / 2 - 0.5, sy * 12.4, 0])
                rotate([0, 0, 45])
                    cube([1.15, 1.15, 2.2], center = true);
            }
            // Front index pointer arrow aligned to scale ticks
            translate([yoke_t / 2 + 0.5, 4.8, 0])
                cube([1.2, 4.0, 1.2], center = true);
        }

        // Central M5 pinch-bolt bore (clamps yoke rigid against cam plate)
        rotate([0, 90, 0])
            cylinder(d = 5.4, h = yoke_t + 6.0, center = true, $fn = fn_l);

        // Mirrored diagonal cam follower slots converting +/-7.25 mm Z lift into symmetric 43..72 deg tilt
        for (sy = [-1, 1]) {
            hull() {
                translate([0, sy * 14.0, -5.8])
                rotate([0, 90, 0])
                    cylinder(d = 3.2 + slip, h = yoke_t + 4.0, center = true, $fn = fn_l);
                translate([0, sy * 10.6, 5.8])
                rotate([0, 90, 0])
                    cylinder(d = 3.2 + slip, h = yoke_t + 4.0, center = true, $fn = fn_l);
            }
        }
    }
}

// @module eb_laser_cam_lock_knob
// @summary Knurled thumb / 4 mm hex tool collar holding the single M5 x 16 locking bolt.
module eb_laser_cam_lock_knob() {
    fn_m = eb_fn("med");
    fn_l = eb_fn("low");
    eb_color("gunmetal")
    difference() {
        union() {
            cylinder(d = 14.0, h = 5.2, $fn = fn_m);
            // 12 radial grip lobes for gloved hand adjustment
            for (k = [0 : 11]) {
                rotate([0, 0, k * 30])
                translate([6.8, 0, 2.6])
                    cylinder(d = 2.0, h = 5.0, center = true, $fn = 8);
            }
        }
        // M5 shank clearance bore
        cylinder(d = 5.4, h = 14.0, center = true, $fn = fn_l);
        // M5 ISO 4762 socket-head recess (4 mm hex key access)
        translate([0, 0, 1.4])
            cylinder(d = 9.2, h = 5.0, $fn = fn_l);
    }
}

// @module eb_laser_height_cam
// @summary Complete linked symmetric tilt cam mechanism (print_plate | all | cam_plate | slider_yoke | cradles).
// @param part "print_plate" | "all" | "cam_plate" | "slider_yoke" | "cradles".
// @param tilt_deg Preview barrel tilt angle (deg, clamped 43..72; default 48.21 = road_aero_13).
module eb_laser_height_cam(part = "print_plate", tilt_deg = 48.21) {
    dz = eb_cam_slider_z(tilt_deg) - 7.25;

    if (part == "cam_plate") {
        translate([0, 0, 1.8])
        rotate([0, -90, 0])
            eb_laser_height_cam_plate();
    } else if (part == "slider_yoke") {
        translate([0, 0, 1.7])
        rotate([0, -90, 0])
            eb_laser_cam_slider_yoke();
    } else if (part == "cradles") {
        translate([0, -14, 5.5])
            eb_laser_barrel_cradle(side = -1);
        translate([0, 14, 5.5])
            eb_laser_barrel_cradle(side = 1);
    } else if (part == "print_plate") {
        // Flat Z=0 support-free print plate inside 115 x 64 mm (clear gaps between all 5 parts)
        translate([-22, 0, 1.8])
        rotate([0, -90, 0])
            eb_laser_height_cam_plate();
        translate([12, 0, 1.7])
        rotate([0, -90, 0])
            eb_laser_cam_slider_yoke();
        translate([38, -20, 5.5])
            eb_laser_barrel_cradle(side = -1);
        translate([38, 20, 5.5])
            eb_laser_barrel_cradle(side = 1);
        translate([62, 0, 0])
            eb_laser_cam_lock_knob();
    } else {
        // Assembled kinematic preview ("all")
        eb_laser_height_cam_plate();
        translate([3.7, 0, dz])
            eb_laser_cam_slider_yoke();
        for (sy = [-1, 1]) {
            translate([0, sy * (EB_CAM_DIODE_PITCH / 2), 0])
            rotate([sy * tilt_deg, 0, 0])
                eb_laser_barrel_cradle(side = sy);
        }
        translate([5.6, 0, dz])
        rotate([0, 90, 0]) {
            eb_laser_cam_lock_knob();
            translate([0, 0, 4.5])
                eb_bolt_shcs(size = "M5", shank_len = 16);
        }
    }
}

// Standalone preview / CLI STL export (use-safe: ignored by `use <...>`)
if (is_undef($eb_standalone) ? true : $eb_standalone) {
    eb_laser_height_cam(part = "print_plate", tilt_deg = 48.21);
}
