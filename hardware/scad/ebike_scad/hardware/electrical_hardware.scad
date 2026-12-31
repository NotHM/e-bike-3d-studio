// =============================================================================
// ebike_scad/hardware/electrical_hardware.scad — PCB, Connectors, Cells & Seals
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// =============================================================================

include <../core/config.scad>
use <../core/sweep_loft.scad>

// @module eb_pcb_annular
// @summary Annular BMS PCB ring with QFN ICs, MOSFET heatsinks, copper lugs & JST header.
// @param r_in Inner bore radius (mm).
// @param r_out Outer board radius (mm).
// @param pcb_h FR4 substrate thickness (mm).
// @param n_ic Number of QFN balancing IC packages.
// @param n_mosfet Number of aluminum MOSFET heatsink blocks.
// @param n_lugs Number of radial copper power busbar lugs & mount holes.
module eb_pcb_annular(
    r_in     = 22,
    r_out    = 54,
    pcb_h    = 4.0,
    n_ic     = 12,
    n_mosfet = 6,
    n_lugs   = 6
) {
    r_ic  = (r_in + r_out) * 0.52;
    r_mos = r_in + (r_out - r_in) * 0.28;
    r_lug = r_out - 4.5;
    fn    = eb_fn("fine");
    lod   = is_undef($eb_lod) ? 0 : $eb_lod;

    // FR4 substrate ring
    eb_color("pcb")
    difference() {
        linear_extrude(height = pcb_h, center = true)
            difference() {
                circle(r = r_out, $fn = fn);
                circle(r = r_in,  $fn = fn);
            }
        for (i = [0 : n_lugs - 1]) {
            a = (i + 0.5) * 360 / n_lugs;
            translate([(r_out - 3.5) * cos(a), (r_out - 3.5) * sin(a), 0])
                cylinder(d = 3.2, h = pcb_h + 2, center = true, $fn = 10);
        }
    }

    // QFN balancing ICs (-Z face)
    eb_color("dark_metal")
    for (i = [0 : n_ic - 1]) {
        a = i * 360 / n_ic;
        rotate([0, 0, a])
            translate([r_ic, 0, -pcb_h / 2 - 1.4])
                cube([5.8, 7.2, 2.8], center = true);
    }

    // Aluminum MOSFET heatsinks (+Z face)
    eb_color("billet")
    for (i = [0 : n_mosfet - 1]) {
        a = (i + 0.5) * 360 / n_mosfet;
        rotate([0, 0, a])
            translate([r_mos, 0, pcb_h / 2 + 2.0])
                cube([6.8, 8.6, 4.0], center = true);
    }

    // Radial copper busbar lugs
    eb_color("copper")
    for (i = [0 : n_lugs - 1]) {
        a = i * 360 / n_lugs;
        rotate([0, 0, a])
            translate([r_lug, 0, -pcb_h / 2 - 1.6])
                cube([9.0, 4.5, 3.2], center = true);
    }

    // White balance JST header at LOD 0
    if (lod <= 0) {
        eb_color("white_shell")
        translate([r_ic, 0, pcb_h / 2 + 3.0])
            cube([6.5, 14.0, 6.0], center = true);
    }
}

// @module eb_julet_9pin
// @summary Waterproof 9-pin Julet phase & BMS harness connector boot (axis Z).
// @param od Outer coupling collar diameter (mm).
// @param len Overall connector length along Z (mm).
module eb_julet_9pin(od = 14, len = 34) {
    fn  = eb_fn("low");
    lod = is_undef($eb_lod) ? 0 : $eb_lod;

    eb_color("dark_metal")
    union() {
        cylinder(d = od, h = len * 0.45, center = true, $fn = fn);
        translate([0, 0, len * 0.34])
            cylinder(d1 = od * 0.85, d2 = od * 0.62, h = len * 0.38, center = true, $fn = fn);
        if (lod <= 0) {
            for (k = [-1, 0, 1]) {
                translate([0, 0, len * 0.28 + k * 4.2])
                    cylinder(d = od * 0.94, h = 2.0, center = true, $fn = fn);
            }
        }
        translate([0, 0, -len * 0.30])
            cylinder(d = od * 0.72, h = len * 0.25, center = true, $fn = fn);
    }
}

// @module eb_charge_port
// @summary Recessed frame charge port bezel with articulated dust flap ($eb_open).
// @param type Port style: "ccs" | "barrel".
// @param open_ratio Optional flap open ratio [0..1] (defaults to $eb_open).
module eb_charge_port(type = "ccs", open_ratio = undef) {
    opr = max(0, min(1, is_undef(open_ratio) ? (is_undef($eb_open) ? 0 : $eb_open) : open_ratio));
    fn  = eb_fn("low");

    if (type == "barrel") {
        // Circular machined barrel charge jack + hinged silicone cap
        eb_color("dark_metal")
        difference() {
            cylinder(d = 24, h = 10, center = true, $fn = fn);
            translate([0, 0, 2.0])
                cylinder(d = 14, h = 8, center = true, $fn = fn);
        }
        eb_color("brass")
        translate([0, 0, 1.0])
            cylinder(d = 4.2, h = 7.0, center = true, $fn = 12);
        // Articulated flip cap hinged along -X rim
        translate([-11, 0, 5.0])
            rotate([0, -opr * 105, 0])
                translate([11, 0, 1.5])
                    eb_color("orange")
                    cylinder(d = 21, h = 3.0, center = true, $fn = fn);
    } else {
        // Oval CCS-style fast-charge bezel with AC/DC pin wells + hinged door
        eb_color("dark_metal")
        difference() {
            eb_rounded_box([38, 56, 14], r = 14, segs = 4);
            translate([0, 0, 2.5])
                eb_rounded_box([30, 48, 12], r = 11, segs = 4);
        }
        eb_color("copper") {
            // Twin DC fast-charge pins (lower)
            for (sx = [-7, 7]) {
                translate([sx, -12, 1.0])
                    cylinder(d = 6.2, h = 9.0, center = true, $fn = 12);
            }
            // Five compact AC/comms pins (upper)
            for (p = [[-8, 8], [0, 12], [8, 8], [-5, 17], [5, 17]]) {
                translate([p[0], p[1], 1.0])
                    cylinder(d = 3.2, h = 9.0, center = true, $fn = 10);
            }
        }
        // Hinged protective cover
        translate([0, 27, 7.0])
            rotate([opr * 102, 0, 0])
                translate([0, -27, 1.6])
                    eb_color("gunmetal")
                    eb_rounded_box([36, 54, 3.2], r = 13, segs = 4);
    }
}

// @module eb_led_halo_channel
// @summary Recessed aluminum LED heatsink ring with smoked polycarbonate COB diffuser.
// @param r Diffuser centerline radius (mm).
// @param channel_w Radial channel width (mm).
// @param channel_h Axial channel depth (mm).
// @param diffuser_r Diffuser bead cross-section radius (mm).
module eb_led_halo_channel(r = 160, channel_w = 4.0, channel_h = 6.8, diffuser_r = 2.6) {
    fn  = eb_fn("fine");
    fnl = eb_fn("low");

    eb_color("dark_metal")
    rotate_extrude($fn = fn)
        translate([r + channel_w * 0.45, 0, 0])
            square([channel_w, channel_h], center = true);

    eb_color("led_smoked")
    rotate_extrude($fn = fn)
        translate([r, 0, 0])
            circle(r = diffuser_r, $fn = fnl);
}

// @module eb_battery_cell_array
// @summary Matrix of cylindrical lithium cells with terminals and nickel interconnect strips.
// @param cols Number of columns along X.
// @param rows Number of rows along Y.
// @param cell_d Cell outer diameter (mm, 21700 nominal = 21.2).
// @param cell_h Cell height along Z (mm, 21700 nominal = 70.0).
// @param pitch Center-to-center spacing (mm).
module eb_battery_cell_array(cols = 6, rows = 4, cell_d = 21.2, cell_h = 70.0, pitch = 22.2) {
    fn  = eb_fn("low");
    lod = is_undef($eb_lod) ? 0 : $eb_lod;
    ox  = -(cols - 1) * pitch / 2;
    oy  = -(rows - 1) * pitch / 2;

    // Cylindrical cell cans
    eb_color("cathode")
    for (ix = [0 : cols - 1], iy = [0 : rows - 1]) {
        translate([ox + ix * pitch, oy + iy * pitch, 0])
            cylinder(d = cell_d, h = cell_h - 1.5, center = true, $fn = fn);
    }

    // Positive button caps (+Z) & negative flat ends (-Z)
    if (lod <= 1) {
        eb_color("chrome")
        for (ix = [0 : cols - 1], iy = [0 : rows - 1]) {
            translate([ox + ix * pitch, oy + iy * pitch, cell_h / 2 - 0.5])
                cylinder(d = cell_d * 0.46, h = 1.6, center = true, $fn = 10);
            translate([ox + ix * pitch, oy + iy * pitch, -cell_h / 2 + 0.4])
                cylinder(d = cell_d * 0.86, h = 1.0, center = true, $fn = 10);
        }
        // Nickel busbar interconnect strips
        eb_color("billet")
        for (iy = [0 : rows - 1], sz = [-1, 1]) {
            translate([0, oy + iy * pitch, sz * (cell_h / 2 + 0.5)])
                cube([max(cell_d * 0.5, (cols - 1) * pitch + cell_d * 0.5), cell_d * 0.34, 0.8], center = true);
        }
    }
}

// @module eb_cooling_fin_ring
// @summary Radial heat-dissipation cooling fin ring around the Z axis.
// @param r_in Inner fin root radius (mm).
// @param r_out Outer fin tip radius (mm).
// @param h Axial fin height along Z (mm).
// @param n_fins Nominal fin count at LOD 0.
// @param fin_w Tangential fin thickness (mm).
module eb_cooling_fin_ring(r_in = 144, r_out = 158, h = 92, n_fins = 48, fin_w = 3.2) {
    lod = is_undef($eb_lod) ? 0 : $eb_lod;
    cnt = (lod <= 0) ? n_fins : (lod == 1 ? max(12, round(n_fins / 2)) : max(8, round(n_fins / 3)));

    eb_color("dark_metal")
    for (i = [0 : cnt - 1]) {
        rotate([0, 0, i * 360 / cnt])
            translate([(r_in + r_out) / 2, 0, 0])
                cube([r_out - r_in, fin_w, h], center = true);
    }
}

// @module eb_o_ring_groove_cut
// @summary Subtractable annular O-ring gland seal groove cutter (axis Z).
// @param r_mid Groove centerline radius (mm).
// @param groove_w Radial groove width (mm).
// @param groove_d Axial groove half-depth (mm).
// @param z_pos Z center position of groove (mm).
module eb_o_ring_groove_cut(r_mid = 62, groove_w = 2.4, groove_d = 1.8, z_pos = 0) {
    translate([0, 0, z_pos])
        rotate_extrude($fn = eb_fn("med"))
            translate([r_mid, 0, 0])
                square([groove_w, groove_d * 2], center = true);
}
