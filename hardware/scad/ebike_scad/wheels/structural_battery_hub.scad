// =============================================================================
// ebike_scad/wheels/structural_battery_hub.scad — CF/Si Structural Battery Hub
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Canonical frame: mm, +X forward, +Y left (brake disc side), +Z up.
// Axle along Y (+Y disc side, -Y drive/cassette/cutaway side).
// Unified 14-subpart assembly + optional battery_only 21700 core mode.
// Sealed rim-wall battery cavity by default; exposes stepped 90 deg cutaway,
// 2-stage axial explode ($eb_explode), and sliding right endcap ($eb_open).
// =============================================================================

// @module structural_battery_hub
// @summary 14-subpart carbon/silicon structural battery hub motor wheel with sealed
//          box-section rim cavity, concentric solid-state stack, LED halos, busbar
//          aero spokes, 24-pole Halbach rotor, 18-slot stator, BMS PCB, ceramic
//          bearings, ISO 606 7-speed cassette, and auto-aligned outboard disc rotor.
// @print_ready false

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <../core/anchors.scad>
use <../hardware/fasteners.scad>
use <../hardware/bearings_joints.scad>
use <../hardware/electrical_hardware.scad>
use <tires_rims.scad>
use <brakes.scad>

// Compute shared radial & axial geometry bundle for any wheel/battery_only configuration.
function _eb_sbh_dims(outer_r = 340, tube_r = 68, tread_style = "street", battery_only = false) =
    let(
        major_r     = outer_r - tube_r,
        crown_r     = outer_r - (tread_style == "street" ? 0.0 : 6.0),
        rim_outer_r = major_r - tube_r * 0.56,
        rim_inner_r = rim_outer_r - 22.0,
        hw          = tube_r * 0.72,
        ring_span   = battery_only ? min(64.0, rim_inner_r * 0.40) : min(36.0, rim_inner_r * 0.23),
        anode_out   = rim_inner_r + 1.0,
        anode_in    = rim_inner_r - ring_span * 0.34,
        elec_out    = anode_in - 0.4,
        elec_in     = rim_inner_r - ring_span * 0.67,
        cath_out    = elec_in - 0.4,
        cath_in     = rim_inner_r - ring_span,
        liner_r     = cath_in - 4.5,
        led_r       = cath_in - 5.2,
        cheek_z     = hw * (battery_only ? 0.99 : 0.96),
        rim_axial   = hw * (battery_only ? 1.72 : 1.48),
        hub_outer_r = battery_only ? min(92.0, cath_in * 0.58) : min(68.0, cath_in * 0.43),
        hub_inner_r = hub_outer_r * 0.86,
        stator_r    = hub_inner_r * 0.78,
        hub_axial   = hw * (battery_only ? 1.88 : 1.52),
        endcap_z    = max(hw * 0.78, hub_axial * 0.52),
        // Auto-align rotor plane strictly outboard of left endcap SHCS bolt heads (>= 72 mm)
        disc_y      = max(72.0, endcap_z + 18.0)
    )
    [
        outer_r, tube_r, crown_r, rim_outer_r, rim_inner_r, hw,
        anode_out, anode_in, elec_out, elec_in, cath_out, cath_in,
        liner_r, led_r, cheek_z, rim_axial, hub_outer_r, hub_inner_r,
        stator_r, hub_axial, endcap_z, disc_y
    ];

// Local ISO 606 (12.70 mm pitch) tooth-accurate sprocket helper for cassette subpart
module _eb_sbh_sprocket_cog(teeth = 28, thick = 2.0, bore_d = 34.0) {
    pitch    = 12.70;
    roller_d = 7.75;
    rp       = pitch / (2 * sin(180 / teeth));
    ri       = 0.505 * roller_d + 0.069 * pow(roller_d, 1 / 3) + 0.25;
    r_tip    = rp + min(roller_d * 0.36, pitch * 0.22);
    r_root   = rp - ri;
    pa       = 360 / teeth;
    lod      = is_undef($eb_lod) ? 0 : $eb_lod;
    pts = [
        for (k = [0 : teeth - 1])
            let(
                a0 = k * pa,
                a1 = a0 + pa * 0.28,
                a2 = a0 + pa * 0.44,
                a3 = a0 + pa * 0.56,
                a4 = a0 + pa * 0.72
            )
            each [
                [r_root * cos(a0), r_root * sin(a0)],
                [rp     * cos(a1), rp     * sin(a1)],
                [r_tip  * cos(a2), r_tip  * sin(a2)],
                [r_tip  * cos(a3), r_tip  * sin(a3)],
                [rp     * cos(a4), rp     * sin(a4)]
            ]
    ];
    linear_extrude(height = thick, center = true)
        difference() {
            polygon(pts);
            circle(d = bore_d, $fn = (lod <= 0 ? 32 : 18));
        }
}

// @module eb_sbh_tire_rim
// @summary Pneumatic tire, sealed box-section monocoque CFRP rim, and centered valve stem.
module eb_sbh_tire_rim(outer_r = 340, tube_r = 68, tread_style = "street", battery_only = false) {
    d = _eb_sbh_dims(outer_r, tube_r, tread_style, battery_only);
    rim_outer_r = d[3]; anode_out = d[6]; cath_in = d[11];
    liner_r = d[12]; cheek_z = d[14]; rim_axial = d[15];

    eb_apply_cutaway(step_offset = 0) {
        eb_tire_carcass(outer_r = outer_r, tube_r = tube_r, tread = tread_style);
        difference() {
            eb_rim_monocoque_sealed(
                rim_outer_r  = rim_outer_r,
                liner_r      = liner_r,
                cheek_z      = cheek_z,
                cavity_r_in  = cath_in - 0.5,
                cavity_r_out = anode_out + 1.0,
                cavity_h     = rim_axial * 1.04
            );
            // Schrader valve stem bore centered at 270 deg (midway between 240/300 deg spokes)
            rotate([90, 0, 0])
                translate([0, -(liner_r + 12.0), 0])
                    rotate([90, 0, 0])
                        cylinder(d = 8.4, h = 42.0, center = true, $fn = 12);
        }
        // Rubber grommet, brass valve stem & knurled cap
        rotate([90, 0, 0]) {
            eb_color("tire")
            translate([0, -(liner_r - 1.5), 0])
                rotate([90, 0, 0])
                    cylinder(d = 12.0, h = 5.0, center = true, $fn = 12);
            eb_color("brass")
            translate([0, -(liner_r - 11.0), 0])
                rotate([90, 0, 0]) {
                    cylinder(d = 6.8, h = 18.0, center = true, $fn = 12);
                    translate([0, 0, 10.0])
                        cylinder(d = 8.8, h = 6.5, center = true, $fn = 10);
                }
        }
    }
}

// @module eb_sbh_anode
// @summary Rim-wall Si/C structural anode ring with 24 axial cooling/busbar grooves & copper trim.
module eb_sbh_anode(outer_r = 340, tube_r = 68, tread_style = "street", battery_only = false) {
    d = _eb_sbh_dims(outer_r, tube_r, tread_style, battery_only);
    anode_out = d[6]; anode_in = d[7]; rim_axial = d[15];
    ex  = is_undef($eb_explode) ? 0 : $eb_explode;
    lod = is_undef($eb_lod) ? 0 : $eb_lod;
    fn  = eb_fn("fine");

    eb_apply_cutaway(step_offset = 10)
    translate([0, -ex * 90, 0])
    rotate([90, 0, 0]) {
        eb_color("anode")
        difference() {
            linear_extrude(height = rim_axial * 0.96, center = true)
                difference() {
                    circle(r = anode_out, $fn = fn);
                    circle(r = anode_in,  $fn = fn);
                }
            if (lod <= 0) {
                for (i = [0 : 23]) {
                    rotate([0, 0, i * 15])
                        translate([anode_in + 1.5, 0, 0])
                            cube([3.2, 4.2, rim_axial * 1.04], center = true);
                }
            }
        }
        eb_color("copper")
        for (sz = [-1, 1]) {
            translate([0, 0, sz * rim_axial * 0.48])
                rotate_extrude($fn = fn)
                    translate([(anode_in + anode_out) / 2, 0, 0])
                        circle(r = 2.1, $fn = 10);
        }
    }
}

// @module eb_sbh_electrolyte
// @summary Solid-state polymer electrolyte separator ring with dual anti-flashover edge flanges.
module eb_sbh_electrolyte(outer_r = 340, tube_r = 68, tread_style = "street", battery_only = false) {
    d = _eb_sbh_dims(outer_r, tube_r, tread_style, battery_only);
    elec_out = d[8]; elec_in = d[9]; rim_axial = d[15];
    ex = is_undef($eb_explode) ? 0 : $eb_explode;
    fn = eb_fn("fine");

    h_core = rim_axial * 0.48 + 1.2;

    eb_apply_cutaway(step_offset = 20)
    translate([0, -ex * 175, 0])
    rotate([90, 0, 0]) {
        eb_color("electrolyte", 0.88)
        union() {
            linear_extrude(height = h_core * 2.0, center = true)
                difference() {
                    circle(r = elec_out, $fn = fn);
                    circle(r = elec_in,  $fn = fn);
                }
            // Flanges sit axially outboard of anode/cathode (+/- 0.48 * rim_axial) with 0.3 mm clearance
            for (sz = [-1, 1]) {
                translate([0, 0, sz * (rim_axial * 0.48 + 1.1)])
                    linear_extrude(height = 1.6, center = true)
                        difference() {
                            circle(r = elec_out + 1.2, $fn = fn);
                            circle(r = elec_in  - 1.2, $fn = fn);
                        }
            }
        }
    }
}

// @module eb_sbh_cathode
// @summary CFRP structural cathode ring, aluminum seating collar & 6 copper collector tabs.
module eb_sbh_cathode(outer_r = 340, tube_r = 68, tread_style = "street", battery_only = false) {
    d = _eb_sbh_dims(outer_r, tube_r, tread_style, battery_only);
    hw = d[5]; cath_out = d[10]; cath_in = d[11]; rim_axial = d[15];
    ex  = is_undef($eb_explode) ? 0 : $eb_explode;
    lod = is_undef($eb_lod) ? 0 : $eb_lod;
    fn  = eb_fn("fine");

    eb_apply_cutaway(step_offset = 30)
    translate([0, ex * 90, 0])
    rotate([90, 0, 0]) {
        eb_color("cathode")
        linear_extrude(height = rim_axial * 0.96, center = true)
            difference() {
                circle(r = cath_out, $fn = fn);
                circle(r = cath_in,  $fn = fn);
            }

        eb_color("billet")
        linear_extrude(height = rim_axial * 0.78, center = true)
            difference() {
                circle(r = cath_in + 1.0, $fn = fn);
                circle(r = cath_in - 2.0, $fn = fn);
            }

        eb_color("copper")
        for (i = [0 : 5]) {
            rotate([0, 0, i * 60])
                translate([cath_in - 3.5, 0, 0])
                    difference() {
                        eb_rounded_box([14, 14, hw * 0.56], r = 2.0, segs = 2);
                        if (lod <= 0) {
                            translate([-2, 0, 0])
                                rotate([90, 0, 0])
                                    cylinder(d = eb_fastener_spec("M3")[1], h = 18, center = true, $fn = 10);
                        }
                    }
        }
    }
}

// @module eb_sbh_led_halos
// @summary Dual recessed inner-rim LED halo tracks axially clear of the aero spokes.
module eb_sbh_led_halos(outer_r = 340, tube_r = 68, tread_style = "street", battery_only = false) {
    d = _eb_sbh_dims(outer_r, tube_r, tread_style, battery_only);
    led_r = d[13]; cheek_z = d[14];
    ex = is_undef($eb_explode) ? 0 : $eb_explode;

    rotate([90, 0, 0]) {
        for (sz = [-1, 1]) {
            translate([0, 0, sz * (cheek_z * 0.81 + ex * 155)])
                eb_led_halo_channel(r = led_r, channel_w = 4.0, channel_h = 6.8, diffuser_r = 2.6);
        }
    }
}

// @module eb_sbh_spokes_busbars
// @summary Six filleted monocoque CFRP aero spokes with optional exposed internal copper busbars.
module eb_sbh_spokes_busbars(outer_r = 340, tube_r = 68, tread_style = "street", battery_only = false) {
    d = _eb_sbh_dims(outer_r, tube_r, tread_style, battery_only);
    liner_r = d[12]; hub_outer_r = d[16];
    ex   = is_undef($eb_explode) ? 0 : $eb_explode;
    cut  = is_undef($eb_cutaway) ? "none" : $eb_cutaway;
    sp   = is_undef($eb_subpart) ? "all" : $eb_subpart;
    show = (ex > 0.01) || (cut != "none") || (sp == "spokes_busbars");

    eb_spokes_cfrp_busbar(
        hub_outer_r  = hub_outer_r,
        liner_r      = liner_r,
        thick        = battery_only ? 22 : 18,
        n_spokes     = 6,
        show_busbars = show,
        busbar_w     = battery_only ? 6.2 : 4.8
    );
}

// @module eb_sbh_hub_barrel
// @summary Filament-wound CFRP hub barrel with dual O-ring seal grooves and 6 bolt bosses.
module eb_sbh_hub_barrel(outer_r = 340, tube_r = 68, tread_style = "street", battery_only = false) {
    d = _eb_sbh_dims(outer_r, tube_r, tread_style, battery_only);
    hub_outer_r = d[16]; hub_inner_r = d[17]; hub_axial = d[19];
    lod = is_undef($eb_lod) ? 0 : $eb_lod;
    fn  = eb_fn("fine");

    eb_apply_cutaway(step_offset = 10)
    rotate([90, 0, 0]) {
        eb_color("cfrp")
        difference() {
            union() {
                linear_extrude(height = hub_axial, center = true)
                    difference() {
                        circle(r = hub_outer_r, $fn = fn);
                        circle(r = hub_inner_r, $fn = fn);
                    }
                for (i = [0 : 5]) {
                    a = i * 60;
                    translate([hub_inner_r * 0.96 * cos(a), hub_inner_r * 0.96 * sin(a), 0])
                        cylinder(d = 8.5, h = hub_axial - 1.0, center = true, $fn = 12);
                }
            }
            if (lod <= 0) {
                for (sz = [-1, 1]) {
                    eb_o_ring_groove_cut(
                        r_mid    = (hub_inner_r + hub_outer_r) / 2,
                        groove_w = 2.4,
                        groove_d = 1.6,
                        z_pos    = sz * (hub_axial * 0.50)
                    );
                }
            }
            for (i = [0 : 5]) {
                a = i * 60;
                translate([hub_inner_r * 0.96 * cos(a), hub_inner_r * 0.96 * sin(a), 0])
                    cylinder(d = eb_fastener_spec("M4")[2], h = hub_axial + 4.0, center = true, $fn = 10);
            }
        }
    }
}

// @module eb_sbh_halbach_rotor
// @summary Silicon-steel back-iron ring and 24 alternating N/S Halbach neodymium magnets.
module eb_sbh_halbach_rotor(outer_r = 340, tube_r = 68, tread_style = "street", battery_only = false) {
    d = _eb_sbh_dims(outer_r, tube_r, tread_style, battery_only);
    hw = d[5]; hub_inner_r = d[17];
    ex  = is_undef($eb_explode) ? 0 : $eb_explode;
    lod = is_undef($eb_lod) ? 0 : $eb_lod;
    fn  = eb_fn("fine");

    translate([0, ex * 55, 0])
    rotate([90, 0, 0]) {
        eb_color("gunmetal")
        linear_extrude(height = hw * 1.0, center = true)
            difference() {
                circle(r = hub_inner_r - 0.3, $fn = fn);
                circle(r = hub_inner_r - 2.6, $fn = fn);
            }

        mag_w = (2 * PI * hub_inner_r) / 28;
        mag_h = hw * 0.96;
        for (i = [0 : 23]) {
            is_n = (i % 2 == 0);
            eb_color(is_n ? [0.92, 0.24, 0.32] : [0.22, 0.72, 0.94])
            rotate([0, 0, i * 15])
                translate([hub_inner_r - 5.4, 0, 0])
                    difference() {
                        cube([5.8, mag_w, mag_h], center = true);
                        if (lod <= 0 && is_n) {
                            translate([-2.8, 0, mag_h / 2 - 2.0])
                                cube([2.0, 2.2, 5.0], center = true);
                        }
                    }
        }
    }
}

// @module eb_sbh_stator_coils
// @summary 18-tooth T-shaped silicon-steel laminated stator core with copper bobbins & tie rings.
module eb_sbh_stator_coils(outer_r = 340, tube_r = 68, tread_style = "street", battery_only = false) {
    d = _eb_sbh_dims(outer_r, tube_r, tread_style, battery_only);
    hw = d[5]; stator_r = d[18];
    stator_h = hw * 0.92;
    core_in  = 11.2;
    core_out = stator_r * 0.72;
    tooth_r  = stator_r * 0.98;
    fn_f     = eb_fn("fine");
    fn_m     = eb_fn("med");

    rotate([90, 0, 0]) {
        eb_color("gunmetal")
        difference() {
            union() {
                linear_extrude(height = stator_h, center = true)
                    difference() {
                        circle(r = core_out, $fn = fn_f);
                        circle(r = core_in,  $fn = fn_m);
                        for (k = [0 : 5]) {
                            a = k * 60;
                            translate([(core_in + core_out) * 0.52 * cos(a), (core_in + core_out) * 0.52 * sin(a)])
                                circle(d = 6.2, $fn = 12);
                        }
                    }
                for (i = [0 : 17]) {
                    rotate([0, 0, i * 20]) {
                        translate([(core_out + tooth_r) * 0.48, 0, 0])
                            cube([tooth_r - core_out, 4.4, stator_h], center = true);
                        translate([tooth_r - 1.5, 0, 0])
                            cube([2.6, 10.2, stator_h], center = true);
                    }
                }
            }
            // Anti-rotation keyway slot
            translate([core_in, 0, 0])
                cube([4.0, 4.2, stator_h + 4.0], center = true);
        }

        eb_color("copper") {
            for (i = [0 : 17]) {
                rotate([0, 0, i * 20])
                    translate([(core_out + tooth_r) * 0.48, 0, 0])
                        eb_rounded_box([max(3.0, tooth_r - core_out - 4.2), 8.6, stator_h - 3.0], r = 2.0, segs = 2);
            }
            for (sz = [-1, 1]) {
                translate([0, 0, sz * (stator_h / 2 - 1.5)])
                    rotate_extrude($fn = fn_m)
                        translate([(core_out + tooth_r) * 0.48, 0, 0])
                            circle(r = 2.2, $fn = 8);
            }
        }
    }
}

// @module eb_sbh_battery_21700_core
// @summary All-battery hub core: concentric anode/electrolyte sleeves, 28 blue 21700 cells,
//          and dual radial copper collector busbar rings (active when battery_only = true).
module eb_sbh_battery_21700_core(outer_r = 340, tube_r = 68, tread_style = "street") {
    d = _eb_sbh_dims(outer_r, tube_r, tread_style, true);
    hub_inner_r = d[17]; hub_axial = d[19];
    ex = is_undef($eb_explode) ? 0 : $eb_explode;
    fn = eb_fn("med");

    rotate([90, 0, 0]) {
        eb_color("anode")
        linear_extrude(height = hub_axial * 0.86, center = true)
            difference() {
                circle(r = hub_inner_r - 0.5, $fn = fn);
                circle(r = hub_inner_r - 6.5, $fn = fn);
            }
        eb_color("electrolyte", 0.9)
        linear_extrude(height = hub_axial * 0.84, center = true)
            difference() {
                circle(r = hub_inner_r - 7.0,  $fn = fn);
                circle(r = hub_inner_r - 12.0, $fn = fn);
            }
        // 28 cylindrical blue 21700 cells (18 outer ring + 10 inner ring)
        eb_color([0.11, 0.39, 0.72])
        translate([0, 0, -ex * 45]) {
            for (i = [0 : 17]) {
                rotate([0, 0, i * 20])
                    translate([hub_inner_r * 0.70, 0, 0])
                        cylinder(d = 17.5, h = hub_axial * 0.76, center = true, $fn = 14);
            }
            for (i = [0 : 9]) {
                rotate([0, 0, i * 36 + 10])
                    translate([hub_inner_r * 0.42, 0, 0])
                        cylinder(d = 17.5, h = hub_axial * 0.76, center = true, $fn = 14);
            }
        }
        // Dual copper collector busbar rings
        eb_color("copper")
        for (sz = [-1, 1]) {
            translate([0, 0, sz * hub_axial * 0.40])
                linear_extrude(height = 3.2, center = true)
                    difference() {
                        circle(r = hub_inner_r * 0.78, $fn = fn);
                        circle(r = hub_inner_r * 0.34, $fn = fn);
                    }
        }
    }
}

// @module eb_sbh_bms_pcb
// @summary Annular FR4 BMS PCB ring with 12 ICs, 6 MOSFET heatsinks & radial copper lugs.
module eb_sbh_bms_pcb(outer_r = 340, tube_r = 68, tread_style = "street", battery_only = false) {
    d = _eb_sbh_dims(outer_r, tube_r, tread_style, battery_only);
    hw = d[5]; hub_inner_r = d[17]; stator_r = d[18];
    ex = is_undef($eb_explode) ? 0 : $eb_explode;

    r_pcb_in  = stator_r * 0.45;
    r_pcb_out = hub_inner_r * 0.94;
    pcb_t     = 4.5;

    translate([0, hw * 0.56 + ex * 115, 0])
    rotate([90, 0, 0]) {
        eb_pcb_annular(
            r_in     = r_pcb_in,
            r_out    = r_pcb_out,
            pcb_h    = pcb_t,
            n_ic     = 12,
            n_mosfet = 6,
            n_lugs   = 6
        );
        // Outer FR4 bezel band swallows exact r = r_pcb_out tangent seam of copper lugs in STL float32
        eb_color("pcb")
        linear_extrude(height = pcb_t + 0.8, center = true)
            difference() {
                circle(r = r_pcb_out + 0.6, $fn = eb_fn("fine"));
                circle(r = r_pcb_out - 0.8, $fn = eb_fn("fine"));
            }
    }
}

// @module eb_sbh_bearings_axle
// @summary Dual 6004-2RS ceramic ball bearings, hollow chromoly torque axle, M14 locknuts & Julet 9-pin.
module eb_sbh_bearings_axle(outer_r = 340, tube_r = 68, tread_style = "street", battery_only = false) {
    d = _eb_sbh_dims(outer_r, tube_r, tread_style, battery_only);
    hw = d[5];
    ex   = is_undef($eb_explode) ? 0 : $eb_explode;
    fn_m = eb_fn("med");
    fn_l = eb_fn("low");

    rotate([90, 0, 0]) {
        eb_color("steel")
        difference() {
            union() {
                cylinder(d = 20.0, h = hw * 1.62, center = true, $fn = fn_m);
                cylinder(d = 14.0, h = 198.0, center = true, $fn = fn_l);
            }
            cylinder(d = 9.0, h = 204.0, center = true, $fn = fn_l);
            for (sy = [-1, 1], sz = [-1, 1]) {
                translate([0, sy * 9.5, sz * 82.0])
                    cube([22.0, 9.0, 36.0], center = true);
            }
        }

        // Flanged M14 hex locknuts
        for (sz = [-1, 1]) {
            translate([0, 0, sz * (94.0 + ex * 30)])
                eb_nut_nyloc(size = "M12", bore_d = 14.2, flats = 22.0, h = 11.0);
        }

        // Dual 6004-2RS hybrid ceramic bearings
        for (sz = [-1, 1]) {
            translate([0, 0, sz * (hw * 0.72 + ex * 45)])
                eb_bearing_ball(spec = "6004-2RS", od = 42.0, id = 20.0, w = 12.0, ceramic = true, n_balls = 9);
        }

        // Waterproof 9-pin Julet connector boot exiting axle end
        translate([20.0, -18.0, -(94.0 + ex * 35)])
            rotate([0, 0, -35])
                eb_julet_9pin(od = 14.0, len = 34.0);
    }
}

// @module eb_sbh_endcaps
// @summary Dual CFRP endcaps with bearing bores, raised left disc boss, 12 SHCS bolts & sliding right cover.
module eb_sbh_endcaps(outer_r = 340, tube_r = 68, tread_style = "street", battery_only = false) {
    d = _eb_sbh_dims(outer_r, tube_r, tread_style, battery_only);
    hub_outer_r = d[16]; endcap_z = d[20];
    ex   = is_undef($eb_explode) ? 0 : $eb_explode;
    opr  = max(0, min(1, is_undef($eb_open) ? 0 : $eb_open));
    fn_f = eb_fn("fine");
    fn_m = eb_fn("med");

    eb_apply_cutaway(step_offset = 10)
    rotate([90, 0, 0]) {
        for (sz = [-1, 1]) {
            // In rotated frame: sz=+1 -> -Y (right/drive side) and sz=-1 -> +Y (left/disc side)
            is_disc_cap = (sz < 0);
            extra_open  = (!is_disc_cap) ? (opr * 95.0) : 0;
            z_pos       = sz * (endcap_z + ex * 165.0) + extra_open;
            translate([0, 0, z_pos]) {
                eb_color("cfrp")
                difference() {
                    union() {
                        linear_extrude(height = 8.5, center = true)
                            difference() {
                                circle(r = hub_outer_r, $fn = fn_f);
                                circle(r = 21.0, $fn = fn_m);
                            }
                        // Raised 6-bolt disc rotor mounting boss on left (+Y SCAD = sz < 0) endcap
                        if (is_disc_cap) {
                            translate([0, 0, -5.5])
                                linear_extrude(height = 6.0, center = true)
                                    difference() {
                                        circle(r = 30.0, $fn = fn_m);
                                        circle(r = 21.0, $fn = fn_m);
                                    }
                        }
                    }
                    for (i = [0 : 5]) {
                        a = i * 60;
                        translate([hub_outer_r * 0.78 * cos(a), hub_outer_r * 0.78 * sin(a), 0])
                            cylinder(d = eb_fastener_spec("M4")[1], h = 14.0, center = true, $fn = 10);
                    }
                }
                // 6 titanium SHCS fasteners per endcap
                for (i = [0 : 5]) {
                    a = i * 60;
                    translate([hub_outer_r * 0.78 * cos(a), hub_outer_r * 0.78 * sin(a), sz * 4.25])
                        rotate([sz > 0 ? 0 : 180, 0, 0])
                            eb_bolt_shcs(size = "M4", shank_len = 8.0);
                }
            }
        }
    }
}

// @module eb_sbh_brake_disc
// @summary Outboard disc brake rotor auto-aligned strictly clear of endcap SHCS bolt heads (>= 72 mm).
module eb_sbh_brake_disc(
    outer_r      = 340,
    tube_r       = 68,
    tread_style  = "street",
    disc_side    = 1,
    disc_r       = 105,
    battery_only = false
) {
    d      = _eb_sbh_dims(outer_r, tube_r, tread_style, battery_only);
    disc_y = d[21];
    ex     = is_undef($eb_explode) ? 0 : $eb_explode;

    eb_assert_clearance(disc_y, 72.0, "eb_sbh_brake_disc outboard_y");
    translate([0, disc_side * (disc_y + ex * 195.0), 0])
        eb_disc_rotor(od = disc_r * 2, thick = 4.0, bcd = 44, style = "drilled", radius = disc_r);
}

// @module eb_sbh_cassette
// @summary 7-speed ISO 606 (12.70 mm pitch) freewheel cassette and splined carrier body.
module eb_sbh_cassette() {
    cog_teeth = [28, 24, 21, 18, 16, 14, 12];
    ex        = is_undef($eb_explode) ? 0 : $eb_explode;
    fn_m      = eb_fn("med");

    translate([0, -(61.0 + ex * 210.0), 0])
    rotate([90, 0, 0]) {
        eb_color("dark_metal")
        translate([0, 0, 15.0])
            difference() {
                cylinder(d = 35.0, h = 34.0, center = true, $fn = fn_m);
                cylinder(d = 21.0, h = 38.0, center = true, $fn = fn_m);
            }
        eb_color("steel")
        for (i = [0 : len(cog_teeth) - 1]) {
            translate([0, 0, i * 4.8])
                _eb_sbh_sprocket_cog(teeth = cog_teeth[i], thick = 2.0, bore_d = 34.0);
        }
    }
}

// @module eb_structural_hub_wheel
// @summary Unified composable 14-subpart CF/Si Structural Battery Hub Motor wheel honoring
//          $eb_subpart, $eb_cutaway, $eb_explode, $eb_open, and $eb_lod.
// @param outer_r Strict outer tire radius in mm (exact Z = 0 grounding).
// @param tube_r Tire cross-section profile radius in mm.
// @param tread_style Tire tread style: "street" | "knobby" | "mx_knobby".
// @param disc_side Side for brake rotor: +1 = left (+Y), -1 = right (-Y).
// @param disc_r Brake rotor outer radius in mm.
// @param battery_only If true, replaces Halbach rotor/stator with 28-cell 21700 battery core.
// @subparts tire_rim, anode, electrolyte, cathode, led_halos, spokes_busbars, hub_barrel,
//           halbach_rotor, stator_coils, battery_21700_core, bms_pcb, bearings_axle,
//           endcaps, brake_disc, cassette
// @anchors axle_center=[0,0,0], disc_plane=[0,disc_side*72,0]
// @print_ready false
module eb_structural_hub_wheel(
    outer_r      = 340,
    tube_r       = 68,
    tread_style  = "street",
    disc_side    = 1,
    disc_r       = 105,
    battery_only = false
) {
    ex       = is_undef($eb_explode) ? 0 : $eb_explode;
    cut      = is_undef($eb_cutaway) ? "none" : $eb_cutaway;
    sp       = is_undef($eb_subpart) ? "all" : $eb_subpart;
    revealed = (ex > 0.01) || (cut != "none");

    if (eb_subpart_enabled("tire_rim"))
        eb_sbh_tire_rim(outer_r, tube_r, tread_style, battery_only);

    // Internal rim-wall battery stack stays sealed inside closed box rim unless cutaway/exploded/selected
    if (revealed || sp == "anode" || (is_list(sp) && eb_subpart_enabled("anode")))
        eb_sbh_anode(outer_r, tube_r, tread_style, battery_only);
    if (revealed || sp == "electrolyte" || (is_list(sp) && eb_subpart_enabled("electrolyte")))
        eb_sbh_electrolyte(outer_r, tube_r, tread_style, battery_only);
    if (revealed || sp == "cathode" || (is_list(sp) && eb_subpart_enabled("cathode")))
        eb_sbh_cathode(outer_r, tube_r, tread_style, battery_only);

    if (eb_subpart_enabled("led_halos"))
        eb_sbh_led_halos(outer_r, tube_r, tread_style, battery_only);
    if (eb_subpart_enabled("spokes_busbars"))
        eb_sbh_spokes_busbars(outer_r, tube_r, tread_style, battery_only);
    if (eb_subpart_enabled("hub_barrel"))
        eb_sbh_hub_barrel(outer_r, tube_r, tread_style, battery_only);

    if (battery_only) {
        if (eb_subpart_enabled("battery_21700_core"))
            eb_sbh_battery_21700_core(outer_r, tube_r, tread_style);
    } else {
        if (eb_subpart_enabled("halbach_rotor"))
            eb_sbh_halbach_rotor(outer_r, tube_r, tread_style, false);
        if (eb_subpart_enabled("stator_coils"))
            eb_sbh_stator_coils(outer_r, tube_r, tread_style, false);
    }

    if (eb_subpart_enabled("bms_pcb"))
        eb_sbh_bms_pcb(outer_r, tube_r, tread_style, battery_only);
    if (eb_subpart_enabled("bearings_axle"))
        eb_sbh_bearings_axle(outer_r, tube_r, tread_style, battery_only);
    if (eb_subpart_enabled("endcaps"))
        eb_sbh_endcaps(outer_r, tube_r, tread_style, battery_only);
    if (eb_subpart_enabled("brake_disc"))
        eb_sbh_brake_disc(outer_r, tube_r, tread_style, disc_side, disc_r, battery_only);
    if (eb_subpart_enabled("cassette"))
        eb_sbh_cassette();
}
