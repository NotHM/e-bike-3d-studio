// =============================================================================
// ebike_scad/molds/frame_shells.scad — Pre-Made Framebuilding Shells Library
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Provides two complementary families of standardized framebuilding shells:
//   1. Drop-In Machined/Bonded Hardware Shells:
//      - eb_shell_headtube()     : ZS44/56 tapered, EC44 straight, Moto triple neck
//      - eb_shell_bb()           : BSA 68/73, T47 86.5, PF30, Direct-Drive Spine
//      - eb_shell_seat_cluster() : 31.6/34.9mm seatpost collar + bonding lugs
//      - eb_shell_dropout()      : 148x12 Boost thru-axle, 14mm hub torque, QR
//   2. Pre-Made Hollow Monocoque Clamshell Framebuilding Shells:
//      - eb_premade_frame_shell(): Ready-to-bond Left/Right structural clamshells
//        across 5 bike archetypes (diamond_aero, step_through, moto_cradle,
//        cargo_spine, trike_keel) with 0.25mm structural epoxy bondline clearance,
//        stepped internal joggle lap flanges, bulkhead ribs, and <= 200mm FDM tiles.
// Canonical frame: mm, +X forward, +Y left (brake side), +Z up.
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <mold_core.scad>

EB_SHELL_BOND_GAP = 0.25; // Structural epoxy/methacrylate adhesive bondline (mm)

// =============================================================================
// 1. DROP-IN HARDWARE FRAMEBUILDING SHELLS (Headtube, BB/Spine, Seat, Dropouts)
// =============================================================================

// @module eb_shell_headtube
// @summary Drop-in machined/bonded steering headtube shell with headset cup seats and carbon-bonding scarf collars.
// @param type "tapered_zs44_56" | "straight_ec44" | "moto_triple"
// @param length_mm Total headtube axial length (mm).
// @param wall_mm Minimum structural wall thickness (mm).
// @param with_scarf If true, add upper/lower tapered bonding flanges for composite layup.
// @param orient_print If true, place base flat on Z = 0 for FDM printing / CNC setup.
// @param clearance Radial expansion when used as a cavity cutter inside a frame shell (mm).
module eb_shell_headtube(
    type         = "tapered_zs44_56",
    length_mm    = 130,
    wall_mm      = 4.2,
    with_scarf   = true,
    orient_print = false,
    clearance    = 0.0
) {
    eb_assert_wall(wall_mm, "eb_shell_headtube wall");
    fn_m = eb_fn("med");
    c    = clearance;
    L    = max(80, length_mm);

    top_id = (type == "moto_triple") ? 55.0 : 44.0;
    bot_id = (type == "tapered_zs44_56") ? 56.0 :
             (type == "moto_triple")     ? 55.0 : 44.0;
    top_od = top_id + 2 * wall_mm;
    bot_od = bot_id + 2 * wall_mm;
    mid_od = (type == "tapered_zs44_56") ? 49.0 : (top_od - 1.6);

    z_shift = orient_print ? L / 2 : 0;

    eb_color("alu")
    translate([0, 0, z_shift])
    difference() {
        union() {
            // Lower bearing cup barrel
            translate([0, 0, -L / 2])
                cylinder(d = bot_od + 2 * c, h = 24 + c, $fn = fn_m);
            // Tapered central waist
            translate([0, 0, -L / 2 + 22])
                cylinder(d1 = bot_od + 2 * c, d2 = mid_od + 2 * c, h = L * 0.28, $fn = fn_m);
            translate([0, 0, -L / 2 + 22 + L * 0.28 - 0.1])
                cylinder(d1 = mid_od + 2 * c, d2 = top_od + 2 * c, h = L - 44 - L * 0.28 + 0.2, $fn = fn_m);
            // Upper bearing cup barrel
            translate([0, 0, L / 2 - 24 - c])
                cylinder(d = top_od + 2 * c, h = 24 + c, $fn = fn_m);

            // Composite scarf-bonding collars (knurled/stepped glue lands for carbon shells)
            if (with_scarf) {
                translate([0, 0, L / 2 - 28 - c])
                    cylinder(d1 = top_od + 4.5 + 2 * c, d2 = top_od + 2 * c, h = 9 + 2 * c, $fn = fn_m);
                translate([0, 0, -L / 2 + 19 - c])
                    cylinder(d1 = bot_od + 2 * c, d2 = bot_od + 4.5 + 2 * c, h = 9 + 2 * c, $fn = fn_m);
            }

            // E-moto steering-stop lug boss on rear face
            if (type == "moto_triple") {
                translate([-bot_od / 2 - 3, 0, -L / 2 + 16])
                    cube([12 + 2 * c, 18 + 2 * c, 18 + 2 * c], center = true);
            }
        }

        // Only carve internal bores for physical shell export (keep solid plug when clearance > 0 cutter)
        if (c <= 0.001) {
            // Through steerer bore
            cylinder(d = min(top_id, bot_id) - 3.6, h = L + 4, center = true, $fn = fn_m);
            // Upper precision headset cup counterbore
            translate([0, 0, L / 2 - 12])
                cylinder(d = top_id, h = 14, $fn = fn_m);
            // Lower precision headset cup counterbore
            translate([0, 0, -L / 2 - 2])
                cylinder(d = bot_id, h = 14, $fn = fn_m);
        }
    }
}

// @module eb_shell_bb
// @summary Drop-in bottom bracket shell (BSA 68/73, T47 86.5, PF30) or Minimalist Direct-Drive Structural Spine Shell.
// @param type "bsa_68" | "bsa_73" | "t47_86" | "pf30" | "direct_drive_spine"
// @param wall_mm Cylindrical shell wall thickness (mm).
// @param orient_print If true, orient axis vertically on Z = 0 for clean printing/machining.
// @param clearance Radial expansion when used as a cavity cutter inside a frame shell (mm).
module eb_shell_bb(
    type         = "bsa_68",
    wall_mm      = 4.0,
    orient_print = false,
    clearance    = 0.0
) {
    eb_assert_wall(wall_mm, "eb_shell_bb wall");
    fn_m = eb_fn("med");
    c    = clearance;

    if (type == "direct_drive_spine") {
        // Minimalist Zero-Pedal Direct-Drive Structural Keel & ESC Chill-Plate Shell
        w_y = 84 + 2 * c;
        l_x = 96 + 2 * c;
        h_z = 68 + 2 * c;
        z_off = orient_print ? h_z / 2 : 0;
        eb_color("alu")
        translate([0, 0, z_off])
        difference() {
            union() {
                cube([l_x, w_y, h_z], center = true);
                // Bottom anodized heatsink chill-plate flange (expands cleanly on all faces when c > 0)
                translate([0, 0, -h_z / 2 + 4 + c])
                    cube([l_x + 12 + 2 * c, w_y + 6 + 2 * c, 8 + 2 * c], center = true);
            }
            if (c <= 0.001) {
                // Hollow central phase-wire & controller bay
                translate([0, 0, 4])
                    cube([l_x - 12, w_y - 12, h_z - 14], center = true);
                // Fore/aft internal harness routing grommets
                rotate([0, 90, 0])
                    cylinder(d = 26, h = l_x + 16, center = true, $fn = fn_m);
                // 4x M5 controller chill-plate mounting bores on underside
                for (sx = [-1, 1], sy = [-1, 1]) {
                    translate([sx * 34, sy * 28, -h_z / 2 - 1])
                        cylinder(d = 5.3, h = 14, $fn = eb_fn("low"));
                }
            }
        }
    } else {
        width_y = (type == "bsa_73") ? 73.0 :
                  (type == "t47_86") ? 86.5 : 68.0;
        bore_id = (type == "t47_86" || type == "pf30") ? 46.0 : 34.8;
        outer_d = bore_id + 2 * wall_mm;

        // Default frame axis aligns shell along Y; orient_print stands it upright on Z = 0
        rot_v   = orient_print ? [0, 0, 0] : [90, 0, 0];
        z_shift = orient_print ? width_y / 2 : 0;

        eb_color("brass")
        translate([0, 0, z_shift])
        rotate(rot_v)
        difference() {
            union() {
                cylinder(d = outer_d + 2 * c, h = width_y + 2 * c, center = true, $fn = fn_m);
                // Anti-rotation knurl / composite-bond ribs along shell barrel
                for (rz = [-width_y * 0.28, 0, width_y * 0.28]) {
                    translate([0, 0, rz])
                        cylinder(d = outer_d + 3.2 + 2 * c, h = 5.0 + 2 * c, center = true, $fn = fn_m);
                }
            }
            if (c <= 0.001) {
                // Precision BB thread / press-fit bore
                cylinder(d = bore_id, h = width_y + 6, center = true, $fn = fn_m);
                // Internal cable-routing drainage & harness pass-through slot
                rotate([90, 0, 0])
                    cylinder(d = 12, h = outer_d + 10, center = true, $fn = eb_fn("low"));
            }
        }
    }
}

// @module eb_shell_seat_cluster
// @summary Drop-in seatpost collar & top-tube/seatstay bonding cluster shell with pinch slot.
// @param post_od Nominal seatpost outer diameter (mm, 31.6 or 34.9).
// @param height_mm Total sleeve height (mm).
// @param orient_print If true, ground bottom face at Z = 0.
// @param clearance Radial expansion when used as a shell cavity cutter (mm).
module eb_shell_seat_cluster(
    post_od      = 31.6,
    height_mm    = 68,
    orient_print = false,
    clearance    = 0.0
) {
    fn_m    = eb_fn("med");
    c       = clearance;
    bore_d  = post_od + 0.25;
    outer_d = bore_d + 7.6;
    H       = max(45, height_mm);
    z_shift = orient_print ? H / 2 : 0;

    eb_color("alu")
    translate([0, 0, z_shift])
    difference() {
        union() {
            cylinder(d = outer_d + 2 * c, h = H + 2 * c, center = true, $fn = fn_m);
            // Rear pinch-clamp ear boss
            translate([-outer_d / 2 - 4, 0, H / 2 - 11])
                cube([14 + 2 * c, 15 + 2 * c, 18 + 2 * c], center = true);
            // Forward top-tube bonding scarf collar
            translate([outer_d / 2 + 2, 0, -6])
            rotate([0, 90, 0])
                cylinder(d = 28 + 2 * c, h = 14 + 2 * c, center = true, $fn = fn_m);
        }
        if (c <= 0.001) {
            // Seatpost precision ream bore
            cylinder(d = bore_d, h = H + 6, center = true, $fn = fn_m);
            // Rear clamp pinch slot + circular stress-relief hole
            translate([-outer_d / 2 - 2, 0, H / 2 - 15])
                cube([18, 2.8, 34], center = true);
            translate([-outer_d / 2, 0, H / 2 - 32])
            rotate([0, 90, 0])
                cylinder(d = 6.0, h = 16, center = true, $fn = eb_fn("low"));
            // M6 pinch-bolt transverse bore
            translate([-outer_d / 2 - 5, 0, H / 2 - 11])
            rotate([90, 0, 0])
                cylinder(d = 6.3, h = 22, center = true, $fn = eb_fn("low"));
        }
    }
}

// @module eb_shell_dropout
// @summary Drop-in rear dropout framebuilding shell (148x12 Boost thru-axle, 14mm hub-motor torque slot, or QR).
// @param type "thru_148" | "hub_14mm_torque" | "vertical_qr"
// @param side "left" (brake side +Y) | "right" (drive side -Y).
// @param orient_print If true, lay outer plate flat on Z = 0.
// @param clearance Expansion when used as cavity cutter inside a frame shell (mm).
module eb_shell_dropout(
    type         = "thru_148",
    side         = "left",
    orient_print = false,
    clearance    = 0.0
) {
    fn_m  = eb_fn("med");
    fn_l  = eb_fn("low");
    c     = clearance;
    t_y   = (type == "hub_14mm_torque") ? 12.0 : 9.0;
    rot_v = orient_print ? [90, 0, 0] : [0, 0, 0];
    z_off = orient_print ? t_y / 2 : 0;

    eb_color("steel")
    translate([0, 0, z_off])
    rotate(rot_v)
    difference() {
        union() {
            // Main CNC dropout plate body (XZ profile extruded along Y)
            rotate([90, 0, 0])
            linear_extrude(height = t_y + 2 * c, center = true, convexity = 6)
            offset(delta = c)
            hull() {
                circle(r = 18, $fn = fn_m);
                translate([34, 8]) circle(r = 11, $fn = fn_l);
                translate([22, 34]) circle(r = 10, $fn = fn_l);
                if (side == "left") {
                    // Integrated disc caliper mount ear on brake side
                    translate([12, 48]) circle(r = 8, $fn = fn_l);
                }
            }

            // Chainstay & seatstay carbon-bonding socket stubs (machined flush within plate thickness t_y)
            intersection() {
                union() {
                    translate([38, 0, 8])
                    rotate([0, 82, 0])
                        cylinder(d = 17 + 2 * c, h = 24 + 2 * c, center = true, $fn = fn_l);
                    translate([26, 0, 38])
                    rotate([0, 32, 0])
                        cylinder(d = 15 + 2 * c, h = 22 + 2 * c, center = true, $fn = fn_l);
                }
                cube([180, t_y + 2 * c, 180], center = true);
            }
        }

        if (c <= 0.001) {
            if (type == "hub_14mm_torque") {
                // 10mm x 14mm anti-rotation flattened hub-motor axle slot
                hull() {
                    rotate([90, 0, 0]) cylinder(d = 10.2, h = t_y + 6, center = true, $fn = fn_m);
                    translate([0, 0, -24])
                        cube([10.2, t_y + 6, 4], center = true);
                }
                // Dual M6 torque-arm fastener holes
                for (pt = [[26, 2], [20, 22]]) {
                    translate([pt[0], 0, pt[1]])
                    rotate([90, 0, 0])
                        cylinder(d = 6.3, h = t_y + 6, center = true, $fn = fn_l);
                }
            } else if (type == "vertical_qr") {
                hull() {
                    rotate([90, 0, 0]) cylinder(d = 10.2, h = t_y + 6, center = true, $fn = fn_m);
                    translate([0, 0, -22]) cube([10.2, t_y + 6, 4], center = true);
                }
            } else {
                // 12.2mm Boost thru-axle precision bore + outer counterbore
                rotate([90, 0, 0]) cylinder(d = 12.2, h = t_y + 6, center = true, $fn = fn_m);
                translate([0, (side == "left" ? 1 : -1) * (t_y / 2 - 1.5), 0])
                rotate([90, 0, 0])
                    cylinder(d = 21.0, h = 4.0, center = true, $fn = fn_m);
            }
            // Caliper mounting bore on left brake side
            if (side == "left") {
                translate([12, 0, 48])
                rotate([90, 0, 0])
                    cylinder(d = 6.3, h = t_y + 6, center = true, $fn = fn_l);
            }
        }
    }
}

// =============================================================================
// 2. PRE-MADE HOLLOW MONOCOQUE FRAMEBUILDING CLAMSHELLS (5 ARCHETYPES)
// =============================================================================

// Internal 2D XZ outer silhouette & inner lightening cutouts per bike archetype
module _eb_shell_2d_outer(archetype = "diamond_aero") {
    fn_l = eb_fn("low");
    if (archetype == "step_through") {
        // Urban Low-Entry Step-Through Monocoque Spine + Battery Belly
        hull() {
            translate([380, 910]) circle(r = 32, $fn = fn_l);
            translate([435, 730]) circle(r = 34, $fn = fn_l);
        }
        hull() {
            translate([430, 745]) circle(r = 34, $fn = fn_l);
            translate([240, 470]) circle(r = 46, $fn = fn_l);
            translate([-20, 325]) circle(r = 44, $fn = fn_l);
        }
        hull() {
            translate([-20, 325]) circle(r = 42, $fn = fn_l);
            translate([-185, 530]) circle(r = 34, $fn = fn_l);
            translate([-265, 770]) circle(r = 30, $fn = fn_l);
        }
        hull() {
            translate([-20, 325]) circle(r = 32, $fn = fn_l);
            translate([-610, 330]) circle(r = 25, $fn = fn_l);
        }
        hull() {
            translate([-265, 760]) circle(r = 24, $fn = fn_l);
            translate([-610, 330]) circle(r = 24, $fn = fn_l);
        }
    } else if (archetype == "moto_cradle") {
        // Scrambler / E-Moto Twin-Spar Perimeter Cradle + Tank Battery Shroud
        hull() {
            translate([390, 940]) circle(r = 38, $fn = fn_l);
            translate([455, 740]) circle(r = 40, $fn = fn_l);
        }
        hull() {
            translate([390, 930]) circle(r = 36, $fn = fn_l);
            translate([100, 880]) circle(r = 48, $fn = fn_l);
            translate([-290, 760]) circle(r = 36, $fn = fn_l);
        }
        hull() {
            translate([450, 745]) circle(r = 38, $fn = fn_l);
            translate([250, 420]) circle(r = 44, $fn = fn_l);
            translate([-40, 315]) circle(r = 48, $fn = fn_l);
        }
        hull() {
            translate([-290, 760]) circle(r = 34, $fn = fn_l);
            translate([-205, 530]) circle(r = 38, $fn = fn_l);
            translate([-40, 315]) circle(r = 46, $fn = fn_l);
        }
        hull() {
            translate([-40, 315]) circle(r = 36, $fn = fn_l);
            translate([-640, 340]) circle(r = 28, $fn = fn_l);
        }
        hull() {
            translate([-290, 755]) circle(r = 28, $fn = fn_l);
            translate([-640, 340]) circle(r = 26, $fn = fn_l);
        }
    } else if (archetype == "cargo_spine") {
        // Front-Loader Cargo Box Keel + Dual Steering-Column Shell
        hull() {
            translate([580, 520]) circle(r = 34, $fn = fn_l);
            translate([560, 340]) circle(r = 38, $fn = fn_l);
            translate([-20, 315]) circle(r = 46, $fn = fn_l);
        }
        hull() {
            translate([210, 890]) circle(r = 32, $fn = fn_l);
            translate([255, 700]) circle(r = 36, $fn = fn_l);
            translate([160, 355]) circle(r = 44, $fn = fn_l);
        }
        hull() {
            translate([210, 880]) circle(r = 30, $fn = fn_l);
            translate([-260, 790]) circle(r = 30, $fn = fn_l);
        }
        hull() {
            translate([-260, 790]) circle(r = 30, $fn = fn_l);
            translate([-20, 315]) circle(r = 42, $fn = fn_l);
        }
        hull() {
            translate([-20, 315]) circle(r = 32, $fn = fn_l);
            translate([-610, 330]) circle(r = 25, $fn = fn_l);
        }
        hull() {
            translate([-260, 785]) circle(r = 24, $fn = fn_l);
            translate([-610, 330]) circle(r = 24, $fn = fn_l);
        }
    } else if (archetype == "trike_keel") {
        // Reverse-Trike Tadpole Structural Keel & Nose Bulkhead Shell
        hull() {
            translate([520, 470]) circle(r = 42, $fn = fn_l);
            translate([380, 335]) circle(r = 48, $fn = fn_l);
            translate([-110, 315]) circle(r = 44, $fn = fn_l);
        }
        hull() {
            translate([510, 475]) circle(r = 36, $fn = fn_l);
            translate([230, 585]) circle(r = 42, $fn = fn_l);
            translate([-240, 560]) circle(r = 38, $fn = fn_l);
        }
        hull() {
            translate([-240, 560]) circle(r = 36, $fn = fn_l);
            translate([-110, 315]) circle(r = 40, $fn = fn_l);
        }
        hull() {
            translate([-110, 315]) circle(r = 32, $fn = fn_l);
            translate([-620, 330]) circle(r = 26, $fn = fn_l);
        }
        hull() {
            translate([-240, 555]) circle(r = 26, $fn = fn_l);
            translate([-620, 330]) circle(r = 25, $fn = fn_l);
        }
    } else {
        // Default: diamond_aero — Aero Monocoque Main Triangle + Battery Downtube
        hull() {
            translate([380, 920]) circle(r = 32, $fn = fn_l);
            translate([445, 730]) circle(r = 32, $fn = fn_l);
        }
        hull() {
            translate([380, 920]) circle(r = 29, $fn = fn_l);
            translate([120, 830]) circle(r = 31, $fn = fn_l);
            translate([-280, 790]) circle(r = 29, $fn = fn_l);
        }
        hull() {
            translate([445, 730]) circle(r = 32, $fn = fn_l);
            translate([200, 460]) circle(r = 44, $fn = fn_l);
            translate([-20, 310]) circle(r = 42, $fn = fn_l);
        }
        hull() {
            translate([-280, 790]) circle(r = 28, $fn = fn_l);
            translate([-190, 560]) circle(r = 31, $fn = fn_l);
            translate([-20, 310]) circle(r = 38, $fn = fn_l);
        }
        hull() {
            translate([-20, 310]) circle(r = 30, $fn = fn_l);
            translate([-620, 330]) circle(r = 24, $fn = fn_l);
        }
        hull() {
            translate([-280, 785]) circle(r = 23, $fn = fn_l);
            translate([-620, 330]) circle(r = 23, $fn = fn_l);
        }
    }
}

module _eb_shell_2d_windows(archetype = "diamond_aero") {
    if (archetype == "step_through") {
        // Only rear wheel triangle window (front stays open step-through)
        offset(r = 12) offset(delta = -12)
            polygon([[-255, 675], [-210, 395], [-520, 390]]);
    } else if (archetype == "moto_cradle") {
        // Central removable battery bay window + rear wheel window
        offset(r = 14) offset(delta = -14)
            polygon([[295, 765], [195, 510], [-135, 455], [-195, 705]]);
        offset(r = 12) offset(delta = -12)
            polygon([[-265, 665], [-210, 405], [-530, 400]]);
    } else if (archetype == "cargo_spine") {
        offset(r = 12) offset(delta = -12)
            polygon([[120, 785], [85, 445], [-125, 450], [-185, 735]]);
        offset(r = 12) offset(delta = -12)
            polygon([[-245, 680], [-200, 400], [-515, 395]]);
    } else if (archetype == "trike_keel") {
        offset(r = 10) offset(delta = -10)
            polygon([[315, 490], [285, 400], [-55, 395], [-95, 490]]);
        offset(r = 10) offset(delta = -10)
            polygon([[-235, 485], [-210, 385], [-495, 380]]);
    } else {
        // diamond_aero
        offset(r = 14) offset(delta = -14)
            polygon([[295, 765], [150, 520], [-145, 440], [-195, 725]]);
        offset(r = 12) offset(delta = -12)
            polygon([[-255, 685], [-210, 395], [-520, 390]]);
    }
}

module _eb_shell_2d_footprint(archetype = "diamond_aero") {
    difference() {
        _eb_shell_2d_outer(archetype);
        _eb_shell_2d_windows(archetype);
    }
}

// Position the drop-in hardware shell kit matching each archetype
module _eb_shell_hardware_kit(
    archetype = "diamond_aero",
    bb_type   = "direct_drive_spine",
    clearance = 0.0
) {
    ht_type = (archetype == "moto_cradle") ? "moto_triple" : "tapered_zs44_56";
    ht_pos  = (archetype == "cargo_spine") ? [232, 0, 795] :
              (archetype == "trike_keel")  ? [450, 0, 402] : [412, 0, 825];
    ht_ang  = (archetype == "trike_keel")  ? 22 : -18.5;
    ht_len  = (archetype == "trike_keel")  ? 110 : 145;

    bb_pos  = (archetype == "trike_keel")  ? [-110, 0, 315] :
              (archetype == "moto_cradle") ? [-40, 0, 315]  : [-20, 0, 310];
    st_pos  = (archetype == "trike_keel")  ? [-240, 0, 560] : [-275, 0, 780];
    ax_pos  = (archetype == "moto_cradle") ? [-640, 0, 340] : [-615, 0, 330];

    // 1. Headtube Hardware Shell
    translate(ht_pos)
    rotate([0, ht_ang, 0])
        eb_shell_headtube(type = ht_type, length_mm = ht_len, clearance = clearance);

    // 2. Bottom Bracket or Direct-Drive Structural Spine Shell
    translate(bb_pos)
        eb_shell_bb(type = bb_type, clearance = clearance);

    // 3. Seatpost Cluster Shell
    translate(st_pos)
    rotate([0, 14, 0])
        eb_shell_seat_cluster(post_od = 31.6, height_mm = 68, clearance = clearance);

    // 4. Left & Right Rear Dropout Shells (outside clamshell spacing)
    drop_type = (bb_type == "direct_drive_spine") ? "hub_14mm_torque" : "thru_148";
    translate([ax_pos[0],  54, ax_pos[2]])
        eb_shell_dropout(type = drop_type, side = "left", clearance = clearance);
    translate([ax_pos[0], -54, ax_pos[2]])
        eb_shell_dropout(type = drop_type, side = "right", clearance = clearance);
}

// Build ONE hollow pre-made structural clamshell half (left = +Y, right = -Y)
module _eb_premade_shell_half(
    archetype            = "diamond_aero",
    side                 = "left",
    half_width           = 44,
    wall_mm              = 3.2,
    draft_deg            = 3.5,
    bb_type              = "direct_drive_spine",
    with_hardware_cutout = true
) {
    eb_assert_wall(wall_mm, "eb_premade_frame_shell wall");
    is_left  = (side == "left");
    sy       = is_left ? 1 : -1;
    half_gap = EB_SHELL_BOND_GAP / 2; // 0.125 mm per side -> 0.25 mm total adhesive bondline
    hw       = max(26, half_width);
    wt       = max(2.2, wall_mm);

    difference() {
        union() {
            // 1. Hollow structural monocoque outer skin (strictly confined to |Y| >= half_gap)
            intersection() {
                difference() {
                    // Outer drafted skin
                    eb_drafted_extrude_y(half_y = hw, draft_deg = draft_deg, steps = 2)
                        _eb_shell_2d_footprint(archetype);

                    // Inner hollow cavity leaving exact constant wall_mm shell thickness
                    eb_drafted_extrude_y(half_y = hw - wt, draft_deg = draft_deg, steps = 1)
                        offset(delta = -wt)
                            _eb_shell_2d_footprint(archetype);
                }
                // Trim cleanly to this side's half-space with bondline clearance from Y = 0
                translate([0, sy * (half_gap + hw + 10), 500])
                    cube([2400, 2 * (hw + 10), 1800], center = true);
            }

            // 2. Stepped internal joggle lap-joint alignment lip on LEFT (+Y) half only
            //    Inset by wt + 0.35 mm so it nests inside RIGHT's hollow cavity with 0.35 mm epoxy clearance!
            //    Bridge shelf sits strictly inside Y in [half_gap + 0.6, half_gap + 4.2] (zero coplanar seams!).
            if (is_left) {
                translate([0, -2.6, 0])
                mirror([0, 1, 0])
                rotate([90, 0, 0])
                linear_extrude(height = 6.8, convexity = 6)
                difference() {
                    offset(delta = -(wt + 0.35))
                        _eb_shell_2d_footprint(archetype);
                    offset(delta = -(wt + 2.75))
                        _eb_shell_2d_footprint(archetype);
                }
                // Bonding bridge connecting the joggle lip solidly into the LEFT inner wall
                translate([0, half_gap + 0.6, 0])
                mirror([0, 1, 0])
                rotate([90, 0, 0])
                linear_extrude(height = 3.6, convexity = 6)
                difference() {
                    offset(delta = -(wt - 1.2))
                        _eb_shell_2d_footprint(archetype);
                    offset(delta = -(wt + 2.5))
                        _eb_shell_2d_footprint(archetype);
                }
            }

            // 3. Internal transverse structural bulkhead ribs (strictly inside |Y| in [5.5, hw - wt + 0.4])
            intersection() {
                eb_drafted_extrude_y(half_y = hw - wt + 0.5, draft_deg = draft_deg, steps = 1)
                    offset(delta = -(wt - 0.6))
                        _eb_shell_2d_footprint(archetype);
                union() {
                    for (rx = [-420, -150, 90, 290]) {
                        translate([rx, sy * (5.5 + (hw - wt - 5.5) / 2), 550])
                            cube([3.0, max(4, hw - wt - 5.5), 1100], center = true);
                    }
                }
            }
        }

        // 4. Carve drop-in hardware shell sockets with exact 0.25 mm adhesive clearance
        if (with_hardware_cutout) {
            _eb_shell_hardware_kit(
                archetype = archetype,
                bb_type   = bb_type,
                clearance = EB_SHELL_BOND_GAP
            );
        }
    }
}

// @module eb_premade_frame_shell
// @summary Pre-made hollow monocoque framebuilding clamshells + drop-in hardware shells across 5 frame archetypes.
// @param archetype "diamond_aero" | "step_through" | "moto_cradle" | "cargo_spine" | "trike_keel"
// @param side "both" | "left" | "right" | "hardware_only"
// @param wall_mm Structural shell wall thickness (mm, default 3.2 mm).
// @param half_width Main monocoque half-thickness along +/-Y (mm).
// @param draft_deg Outward demold draft angle (deg).
// @param bb_type "direct_drive_spine" | "bsa_68" | "bsa_73" | "t47_86" | "pf30"
// @param explode_mm Lateral separation between Left/Right shells for inspection (mm).
// @param with_hardware_shells Include drop-in headtube, BB/spine, seat-cluster & dropout hardware shells.
// @param tile_220 Optional [x0, x1, z0, z1] (<= 200x200 mm) slice laid flat on Z = 0 for 220mm FDM printing.
module eb_premade_frame_shell(
    archetype            = "diamond_aero",
    side                 = "both",
    wall_mm              = 3.2,
    half_width           = 44,
    draft_deg            = 3.5,
    bb_type              = "direct_drive_spine",
    explode_mm           = 0,
    with_hardware_shells = true,
    tile_220             = undef
) {
    if (side == "hardware_only") {
        _eb_shell_hardware_kit(archetype = archetype, bb_type = bb_type, clearance = 0.0);
    } else if (!is_undef(tile_220)) {
        // Slice one shell half into a <= 200x200 mm printable FDM tile laid flat on Z = 0
        is_left = (side != "right");
        x0 = tile_220[0];
        x1 = min(x0 + 200, tile_220[1]);
        z0 = tile_220[2];
        z1 = min(z0 + 200, tile_220[3]);
        cx = (x0 + x1) / 2;
        cz = (z0 + z1) / 2;
        dx = max(10, x1 - x0);
        dz = max(10, z1 - z0);

        // Rotate parting face flat onto Z = 0 (Left +Y -> +Z via rotate([90,0,0]); Right -Y -> +Z via rotate([-90,0,0]))
        eb_color("cfrp")
        translate([0, 0, is_left ? 2.6 : -EB_SHELL_BOND_GAP / 2])
        rotate([is_left ? 90 : -90, 0, 0])
        translate([-cx, 0, -cz])
        intersection() {
            _eb_premade_shell_half(
                archetype            = archetype,
                side                 = is_left ? "left" : "right",
                half_width           = half_width,
                wall_mm              = wall_mm,
                draft_deg            = draft_deg,
                bb_type              = bb_type,
                with_hardware_cutout = with_hardware_shells
            );
            translate([cx, 0, cz])
                cube([dx, 2 * half_width + 40, dz], center = true);
        }
    } else {
        if (side == "both" || side == "left") {
            eb_color("cfrp")
            translate([0, explode_mm, 0])
                _eb_premade_shell_half(
                    archetype            = archetype,
                    side                 = "left",
                    half_width           = half_width,
                    wall_mm              = wall_mm,
                    draft_deg            = draft_deg,
                    bb_type              = bb_type,
                    with_hardware_cutout = with_hardware_shells
                );
        }
        if (side == "both" || side == "right") {
            eb_color("cfrp")
            translate([0, -explode_mm, 0])
                _eb_premade_shell_half(
                    archetype            = archetype,
                    side                 = "right",
                    half_width           = half_width,
                    wall_mm              = wall_mm,
                    draft_deg            = draft_deg,
                    bb_type              = bb_type,
                    with_hardware_cutout = with_hardware_shells
                );
        }
        if (with_hardware_shells && side == "both") {
            _eb_shell_hardware_kit(archetype = archetype, bb_type = bb_type, clearance = 0.0);
        }
    }
}
