// =============================================================================
// ebike_scad/body/compartments.scad — Hollow Bays, Knuckle Hinges, Teardrop
//                                     Tanks, Monocoque Arches & Slide Batteries
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Hinged lids have pivot axis centered strictly on Y through [0, 0, 0].
// Hollow enclosures enforce wall >= EB_MIN_WALL and FDM clearances.
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <../hardware/fasteners.scad>
use <../hardware/electrical_hardware.scad>

// @module eb_hinge_knuckles
// @summary Interleaving 5-segment knuckle hinge pair centered along Y axis at [0, 0, 0].
// @param total_len Total hinge barrel length along Y (mm).
// @param knuckle_od Outer knuckle diameter (mm).
// @param pin_d Hinge pin diameter (mm).
// @param clearance Radial pin clearance for moving "lid" knuckles (mm).
// @param axial_clear Axial gap between alternating knuckles (mm).
// @param role "housing" (outer + center 3 knuckles) | "lid" (inner 2 knuckles).
// @anchors hinge_axis = Y through [0, 0, 0]
// @print_ready true
module eb_hinge_knuckles(
    total_len   = 72,
    knuckle_od  = 11,
    pin_d       = 4.0,
    clearance   = EB_HINGE_RADIAL,
    axial_clear = EB_HINGE_AXIAL,
    role        = "housing"
) {
    n_seg = 5;
    seg_w = total_len / n_seg;
    y0    = -total_len / 2;
    fn    = eb_fn("low");

    eb_color(role == "housing" ? "gunmetal" : "billet")
    for (i = [0 : n_seg - 1]) {
        is_housing = (i % 2 == 0);
        if ((role == "housing" && is_housing) || (role == "lid" && !is_housing)) {
            w  = is_housing ? seg_w - 0.1 : seg_w - 2 * axial_clear;
            yc = y0 + (i + 0.5) * seg_w;
            translate([0, yc, 0])
                rotate([90, 0, 0])
                    difference() {
                        cylinder(d = knuckle_od, h = w, center = true, $fn = fn);
                        cylinder(d = pin_d + (is_housing ? 0.15 : 2 * clearance), h = w + 1.0, center = true, $fn = fn);
                    }
        }
    }
}

// @module eb_snap_catch_tab
// @summary Gravity-safe cantilever snap-fit catch tab with chamfered entry tooth.
// @param width Tab width along Y (mm).
// @param height Vertical cantilever arm length along -Z (mm).
// @param thick Arm thickness along X (mm).
// @param tooth_depth Catch barb protrusion along +X (mm).
// @anchors root = [0, 0, 0]
// @print_ready true
module eb_snap_catch_tab(width = 24, height = 10, thick = 2.6, tooth_depth = 1.4) {
    eb_color("dark_metal") {
        translate([0, 0, -height / 2])
            eb_rounded_box([thick, width, height], r = 0.8, segs = 2);
        translate([thick / 2, 0, -height + 3.0])
            rotate([90, 0, 0])
                linear_extrude(height = max(2, width - 4), center = true)
                    polygon([
                        [0, -2.5],
                        [tooth_depth, -0.5],
                        [tooth_depth,  1.2],
                        [0,  2.2]
                    ]);
    }
}

// @module eb_hollow_box_bay
// @summary True hollow rectangular storage enclosure with bottom flush at Z = 0, dividers & M3 bosses.
// @param size [len_x, width_y, height_z] outer dimensions (mm).
// @param wall Side wall thickness (mm, asserted >= EB_MIN_WALL).
// @param floor_t Bottom floor thickness (mm).
// @param corner_r Outer vertical corner fillet radius (mm).
// @param dividers_x Optional interior divider wall X offsets.
// @param bosses_xy Optional M3 mounting boss [x, y] positions inside floor.
// @anchors bottom = [0, 0, 0], rim_top = [0, 0, size[2]], rear_hinge_edge = [size[0]/2, 0, size[2]]
// @print_ready true
module eb_hollow_box_bay(
    size       = [180, 120, 68],
    wall       = 3.0,
    floor_t    = 3.5,
    corner_r   = 12,
    dividers_x = [],
    bosses_xy  = []
) {
    eb_assert_wall(wall, "eb_hollow_box_bay");
    w = size[0];
    d = size[1];
    h = size[2];
    fn = eb_fn("low");
    sp_m3 = eb_fastener_spec("M3");

    translate([0, 0, h / 2]) {
        eb_color("cfrp")
        difference() {
            union() {
                eb_rounded_box([w, d, h], r = corner_r, segs = 4);
                // Upper gasket lip collar
                translate([0, 0, h / 2 - 2.0])
                    eb_rounded_box([w + 4, d + 4, 4.0], r = corner_r + 2, segs = 4);
            }
            // Carve true hollow cavity open through +Z face
            translate([0, 0, floor_t / 2 + 2.0])
                eb_rounded_box(
                    [w - 2 * wall, d - 2 * wall, h - floor_t + 4.0],
                    r = max(2, corner_r - wall), segs = 4
                );
        }

        // Optional interior compartment divider walls
        eb_color("gunmetal")
        for (dx = dividers_x) {
            translate([dx, 0, -h / 2 + floor_t + (h - floor_t) * 0.42])
                eb_rounded_box([2.8, d - 2 * wall + 0.4, (h - floor_t) * 0.84], r = 1, segs = 2);
        }

        // Optional internal M3 mounting bosses (guaranteed >= EB_MIN_LIGAMENT)
        eb_color("gunmetal")
        for (bp = bosses_xy) {
            translate([bp[0], bp[1], -h / 2 + floor_t + 9])
                difference() {
                    cylinder(d = sp_m3[2] + 2 * (EB_MIN_LIGAMENT + 0.6), h = 18, center = true, $fn = fn);
                    cylinder(d = sp_m3[2], h = 20, center = true, $fn = fn);
                }
        }
    }
}

// @module eb_hinged_lid
// @summary Flat-bottomed hinged lid matching eb_hollow_box_bay; hinge pivot strictly at [0, 0, 0], lid extends -X.
// @param span_x Lid length along -X from pivot (mm).
// @param width_y Lid width along Y (mm).
// @param thick_z Lid thickness along Z (mm).
// @param corner_r Outer corner fillet radius (mm).
// @param hinge_len Total knuckle hinge span along Y (mm).
// @param with_snap If true, include cantilever snap-catch tooth at front edge (-X).
// @param with_pull If true, include flush finger pull lip at front edge (-X).
// @anchors hinge_pivot = [0, 0, 0], center = [-span_x/2, 0, thick_z/2]
// @print_ready true
module eb_hinged_lid(
    span_x    = 184,
    width_y   = 124,
    thick_z   = 8.0,
    corner_r  = 12,
    hinge_len = 72,
    with_snap = true,
    with_pull = true
) {
    translate([-span_x / 2, 0, thick_z / 2]) {
        eb_color("cfrp") {
            eb_chamfered_box([span_x, width_y, thick_z], bevel = 2.0, r = corner_r, segs = 4);
            // Perimeter inner dust lip extending into cavity
            translate([0, 0, -thick_z / 2 - 2.2])
                difference() {
                    eb_rounded_box([span_x - 10, width_y - 10, 4.4], r = max(2, corner_r - 5), segs = 3);
                    eb_rounded_box([span_x - 15, width_y - 15, 6.0], r = max(1.5, corner_r - 7.5), segs = 3);
                }
            if (with_pull) {
                translate([-span_x / 2 - 4.0, 0, 0])
                    eb_rounded_box([12, 38, thick_z], r = 3, segs = 2);
            }
        }
        if (with_snap) {
            translate([-span_x / 2 + 6.5, 0, -thick_z / 2])
                rotate([0, 0, 180])
                    eb_snap_catch_tab(width = 22, height = 9.0, thick = 2.4, tooth_depth = 1.2);
        }
    }
    // Knuckle hinge centered strictly at [0, 0, 0] along Y
    eb_hinge_knuckles(total_len = hinge_len, knuckle_od = 10, pin_d = 4.0, role = "lid");
}

// @module eb_hollow_teardrop_tank
// @summary True hollow interior teardrop tank bay via eb_loft_shell with recessed CNC billet filler collar, 6 countersunk M3 bolts & hinged knurled cap.
// @param stations Optional list of 3D superellipse station rings (defaults to classic cruiser teardrop geometry).
// @param wall_mm Tank shell wall thickness (mm, asserted >= EB_MIN_WALL).
// @param floor_t Tank bottom floor thickness (mm).
// @param filler_pos [x, y, z] center of filler collar mounting flange on top roof.
// @param open_ratio Optional override for $eb_open [0=closed, 1=filler cap open 75 deg].
// @anchors filler = filler_pos, front_nose = [355, 0, 868]
// @print_ready false
module eb_hollow_teardrop_tank(
    stations   = undef,
    wall_mm    = 3.0,
    floor_t    = 3.5,
    filler_pos = [255, 0, 938],
    open_ratio = undef
) {
    eb_assert_wall(wall_mm, "eb_hollow_teardrop_tank");
    op = is_undef(open_ratio) ? $eb_open : open_ratio;
    n  = ($eb_lod <= 0) ? 24 : 16;
    fn_m = eb_fn("med");

    outer = is_undef(stations) ? [
        eb_station_superellipse(-190, 72,  684, 740, crown = 5,  n = n),
        eb_station_superellipse( -80, 104, 702, 808, crown = 8,  n = n),
        eb_station_superellipse(  40, 122, 736, 892, crown = 12, n = n),
        eb_station_superellipse( 160, 122, 774, 946, crown = 12, n = n),
        eb_station_superellipse( 260, 98,  810, 942, crown = 10, n = n),
        eb_station_superellipse( 330, 62,  836, 908, crown = 6,  n = n),
        eb_station_superellipse( 355, 48,  846, 890, crown = 4,  n = n)
    ] : stations;

    // True hollow interior teardrop shell with filler access opening bored into roof
    eb_color("candy_red")
    difference() {
        eb_loft_shell(outer_stations = outer, wall_mm = wall_mm, floor_t = floor_t, open_top = false);
        translate(eb_vadd(filler_pos, [0, 0, -4]))
            cylinder(d = 46, h = 42, center = true, $fn = fn_m);
    }

    // Welded twin-rail mounting gussets & M6 bolts (when using default cruiser station frame)
    if (is_undef(stations)) {
        eb_color("dark_metal")
        for (s = [-1, 1]) {
            eb_tube_between([ 240, s * 53, 807], [ 240, s * 49, 828], r = 7.5);
            eb_tube_between([ -80, s * 87, 704], [ -80, s * 80, 728], r = 7.5);
            eb_tube_between([-175, s * 88, 687], [-175, s * 60, 704], r = 7.0);
        }
        for (s = [-1, 1]) {
            translate([240, s * 53, 807]) rotate([-s * 90, 0, 0]) eb_bolt_shcs(size = "M5", shank_len = 12);
            translate([-80, s * 87, 704]) rotate([-s * 90, 0, 0]) eb_bolt_shcs(size = "M5", shank_len = 12);
        }
    }

    // Fixed recessed CNC billet aluminum filler collar with 6 countersunk M3 bolts
    translate(filler_pos) {
        eb_color("billet")
        difference() {
            cylinder(d = 78, h = 14, center = true, $fn = fn_m);
            cylinder(d = 46, h = 18, center = true, $fn = fn_m);
        }
        for (i = [0 : 5]) {
            a = i * 60;
            translate([31 * cos(a), 31 * sin(a), 7.0])
                eb_bolt_csink(size = "M3", shank_len = 8);
        }

        // Rear hinge ear on filler collar (+X side) -> hinged knurled chrome cap
        translate([40, 0, 7])
        rotate([0, 75 * op, 0])
        translate([-40, 0, 0]) {
            // Knurled chrome crown cap
            eb_color("chrome")
            translate([0, 0, 7])
                cylinder(d = 64, h = 14, center = true, $fn = fn_m);
            eb_color("billet")
            if ($eb_lod <= 0) {
                for (i = [0 : 17]) {
                    a = i * 20;
                    translate([31.5 * cos(a), 31.5 * sin(a), 7])
                        cylinder(d = 3.2, h = 12, center = true, $fn = 6);
                }
            }
            // Finger latch tab (-X)
            eb_color("dark_metal")
            translate([-34, 0, 5])
                eb_rounded_box([14, 18, 8], r = 2, segs = 2);
            // Hinge barrel
            eb_color("billet")
            translate([40, 0, 0])
                rotate([90, 0, 0])
                    cylinder(d = 10, h = 24, center = true, $fn = eb_fn("low"));
        }
    }
}

// @module eb_hollow_monocoque_bay
// @summary Hollow composite monocoque arch bay with optional gullwing side doors and top organizer bay + hinged lid.
// @param spine_pts Optional list of XZ [[x,z],...] or 3D [[x,y,z],...] arch spine stations.
// @param wall_mm Composite wall thickness (mm, asserted >= EB_MIN_WALL).
// @param width Overall arch lateral width along Y (mm).
// @param gullwing_doors If true, mount articulated left/right gullwing side doors driven by $eb_open.
// @param open_ratio Optional override for $eb_open [0=closed, 1=open].
// @anchors top_bay_center = [125, 0, 892] (for default spine)
// @print_ready false
module eb_hollow_monocoque_bay(
    spine_pts      = undef,
    wall_mm        = 3.5,
    width          = 224,
    gullwing_doors = true,
    open_ratio     = undef
) {
    eb_assert_wall(wall_mm, "eb_hollow_monocoque_bay");
    op = is_undef(open_ratio) ? $eb_open : open_ratio;

    raw_sp = is_undef(spine_pts) ? [
        [282, 296], [285, 560], [282, 785], [200, 858], [60, 852], [-70, 815], [-190, 675]
    ] : spine_pts;
    sp3 = [for (p = raw_sp) (len(p) == 2 ? [p[0], 0, p[1]] : p)];

    // Hollowed composite monocoque arch shell (outer Bishop sweep minus inner core sweep)
    eb_color("white_shell")
    difference() {
        eb_sweep(
            sp3,
            eb_profile_rounded_rect(80, width, r = 24, segs = 3),
            caps = true
        );
        eb_sweep(
            sp3,
            eb_profile_rounded_rect(80 - 2 * wall_mm, width - 2 * wall_mm, r = max(4, 24 - wall_mm), segs = 3),
            caps = true
        );
        // Side access apertures when gullwing doors are enabled
        if (gullwing_doors) {
            translate([284, 0, 560])
                eb_rounded_box([54, width + 12, 240], r = 14, segs = 3);
        }
    }

    // Articulated gullwing side doors pivoting outward from upper horizontal edge
    if (gullwing_doors) {
        for (s = [-1, 1]) {
            translate([284, s * (width / 2 - 2), 682])
            rotate([s * 72 * op, 0, 0]) {
                eb_color("cfrp")
                translate([0, s * 2, -120])
                    eb_chamfered_box([58, 6, 244], bevel = 1.5, r = 14, segs = 3);
                // Flush latch handle
                eb_color("candy_red")
                translate([0, s * 6, -210])
                    eb_rounded_box([24, 5, 16], r = 2, segs = 2);
                // Hinge barrel
                eb_color("billet")
                    rotate([0, 90, 0])
                        cylinder(d = 9, h = 42, center = true, $fn = eb_fn("low"));
            }
        }
    }

    // Top hollow 3-compartment organizer bay + hinged lid
    top_pos = is_undef(spine_pts) ? [125, 0, 892] : eb_vadd(sp3[floor(len(sp3) / 2)], [0, 0, 42]);
    translate(top_pos)
    rotate([0, 2.3, 0]) {
        eb_hollow_box_bay(size = [196, 140, 36], wall = max(wall_mm, 3.5), floor_t = 4.0, corner_r = 14, dividers_x = [-28, 32]);
        translate([98, 0, 36]) {
            eb_hinge_knuckles(total_len = 72, knuckle_od = 10, pin_d = 4.0, role = "housing");
            rotate([0, 68 * op, 0])
                eb_hinged_lid(span_x = 198, width_y = 142, thick_z = 8.0, corner_r = 14, hinge_len = 72, with_snap = true, with_pull = true);
        }
    }
}

// @module eb_slide_battery_pack
// @summary Removable slide-in lithium battery enclosure with keyed rail grooves (bottom at Z = 0), cooling louvers, charge port & carry handle.
// @param size [len_x, width_y, height_z] outer casing dimensions (mm).
// @param r Vertical corner fillet radius (mm).
// @param rail_clear Keyed rail slide clearance (mm, asserted >= EB_FDM_SLIP).
// @param with_handle If true, include top carry handle bar.
// @param louvers Number of recessed cooling louver slots per side.
// @param open_ratio Optional override for $eb_open controlling charge port dust flap.
// @param slide_travel Optional explicit slide-out travel distance along +Z when open_ratio > 0 (mm).
// @anchors bottom = [0, 0, 0], charge_port = [size[0]*0.34, -size[1]/2, size[2]*0.74]
// @print_ready false
module eb_slide_battery_pack(
    size         = [260, 148, 120],
    r            = 18,
    rail_clear   = EB_SLIDE_CLEAR,
    with_handle  = true,
    louvers      = 4,
    open_ratio   = undef,
    slide_travel = 0
) {
    eb_assert_clearance(rail_clear, EB_FDM_SLIP, "battery_rail_clear");
    op = is_undef(open_ratio) ? $eb_open : open_ratio;
    sx = size[0];
    sy = size[1];
    sz = size[2];
    fn = eb_fn("low");

    translate([0, 0, sz / 2 + slide_travel * op]) {
        eb_color("anode")
        difference() {
            eb_chamfered_box([sx, sy, sz], bevel = 7, r = r, segs = 4);
            // Keyed bottom slide-rail channels incorporating FDM rail_clear
            for (side = [-1, 1]) {
                translate([0, side * (sy / 2 - 1), -sz / 2 + 6])
                    cube([sx + 4, 8.6 + rail_clear * 2, 9.6 + rail_clear * 2], center = true);
            }
            // Side cooling louvers
            if (louvers > 0) {
                for (side = [-1, 1])
                    for (i = [0 : louvers - 1]) {
                        zz = -sz * 0.24 + (louvers == 1 ? 0 : i * sz * 0.48 / (louvers - 1));
                        translate([0, side * (sy / 2), zz])
                            eb_rounded_box([sx * 0.56, 5.0, 5.5], r = 2.0, segs = 2);
                    }
            }
            // Charge port socket pocket
            translate([sx * 0.34, -sy / 2, sz * 0.24])
                rotate([90, 0, 0])
                    cylinder(d = 24, h = 10, center = true, $fn = fn);
        }

        // Charge port assembly with articulated dust cover driven by $eb_open
        translate([sx * 0.34, -sy / 2 - 1.0, sz * 0.24])
            rotate([90, 0, 0])
                eb_charge_port(type = "barrel", open_ratio = op);

        // Keylock cylinder bezel on front corner
        eb_color("chrome")
        translate([-sx * 0.32, -sy / 2 - 1.5, sz * 0.24])
            rotate([90, 0, 0])
                cylinder(d = 12, h = 4, center = true, $fn = fn);

        // Integrated carry handle bar on top face
        if (with_handle) {
            eb_color("dark_metal") {
                for (hx = [-52, 52])
                    translate([hx, 0, sz / 2 + 11])
                        cylinder(d = 12, h = 22, center = true, $fn = fn);
                translate([0, 0, sz / 2 + 22])
                    rotate([0, 90, 0])
                        cylinder(d = 14, h = 116, center = true, $fn = fn);
            }
        }
    }
}
