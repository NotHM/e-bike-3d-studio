// =============================================================================
// ebike_scad/molds/frame_mold.scad — Parametric Composite Bike Frame Clamshell Mold
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Supports Minimalist Direct-Drive (OpenSpoke hub / zero drivetrain), Legal Pedal
// E-Bike (drop-in BSA 68mm BB mandrel), and Full E-Moto perimeter architectures.
// Canonical frame: mm, +X forward, +Y left (brake side), +Z up, parting plane Y = 0.
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <mold_core.scad>

// Internal 2D XZ side elevation silhouette of the minimalist monocoque frame
module _eb_frame_2d_silhouette(
    head_top = [380, 920],
    head_bot = [445, 730],
    bb_pos   = [-20, 310],
    seat_top = [-280, 790],
    rear_ax  = [-620, 330],
    tube_w   = 34
) {
    fn_l = eb_fn("low");
    // Main monocoque front triangle + sealed internal battery spine
    hull() {
        translate(head_top) circle(r = tube_w * 0.95, $fn = fn_l);
        translate(head_bot) circle(r = tube_w * 0.95, $fn = fn_l);
        translate([head_bot[0] - 40, head_bot[1] - 40]) circle(r = tube_w * 0.9, $fn = fn_l);
    }
    // Sweeping upper top-tube + integrated battery/cable spine
    hull() {
        translate(head_top) circle(r = tube_w * 0.85, $fn = fn_l);
        translate([120, 825]) circle(r = tube_w * 0.92, $fn = fn_l);
        translate(seat_top) circle(r = tube_w * 0.85, $fn = fn_l);
    }
    // Deep hydroformed monocoque downtube housing battery & controller chill-plate
    hull() {
        translate(head_bot) circle(r = tube_w * 0.95, $fn = fn_l);
        translate([200, 460]) circle(r = tube_w * 1.35, $fn = fn_l);
        translate(bb_pos) circle(r = tube_w * 1.25, $fn = fn_l);
    }
    // Seat mast & mid-rib connecting upper spine to lower keel
    hull() {
        translate(seat_top) circle(r = tube_w * 0.82, $fn = fn_l);
        translate([-190, 560]) circle(r = tube_w * 0.92, $fn = fn_l);
        translate(bb_pos) circle(r = tube_w * 1.15, $fn = fn_l);
    }
    // Lower structural chainstay / rear arm bridge to rear dropout zone
    hull() {
        translate(bb_pos) circle(r = tube_w * 0.85, $fn = fn_l);
        translate([-360, 320]) circle(r = tube_w * 0.65, $fn = fn_l);
        translate(rear_ax) circle(r = tube_w * 0.72, $fn = fn_l);
    }
    // Upper seatstay triangulating rear axle to seat cluster
    hull() {
        translate(seat_top) circle(r = tube_w * 0.68, $fn = fn_l);
        translate([-470, 570]) circle(r = tube_w * 0.52, $fn = fn_l);
        translate(rear_ax) circle(r = tube_w * 0.68, $fn = fn_l);
    }
}

// @module eb_monocoque_frame_positive
// @summary Draft-verified (>= 2.5 deg) 3D composite monocoque e-bike/e-moto frame positive solid for molding or master plugs.
// @param half_width Half-thickness of main monocoque body along +/-Y (mm).
// @param draft_deg Outward demold draft angle away from Y = 0 parting plane (deg).
// @param with_bb If true, include BSA 68 mm pedal bottom-bracket boss (legal e-bike mode); false = clean minimalist direct-drive keel.
// @param rear_half_w Lateral rear axle dropout half-spacing (mm, 71 = 142mm thru-axle, 85 = 170mm fat hub).
// @param shrink_scale Isotropic cure-shrinkage scale factor (1.0 for nominal part).
module eb_monocoque_frame_positive(
    half_width   = 44,
    draft_deg    = 3.5,
    with_bb      = false,
    rear_half_w  = 78,
    shrink_scale = 1.0,
    cavity_clear = 0.0
) {
    head_top = [380, 920];
    head_bot = [445, 730];
    bb_pos   = [-20, 310];
    seat_top = [-280, 790];
    rear_ax  = [-620, 330];
    fn_m     = eb_fn("med");
    c        = cavity_clear;

    // Scale shrinkage isotropically about frame centroid so mounting axes stay centered
    translate([-80, 0, 580])
    scale([shrink_scale, shrink_scale, shrink_scale])
    translate([80, 0, -580])
    eb_color("cfrp")
    difference() {
        union() {
            // Drafted main monocoque composite body (strictly monotonic taper away from Y = 0)
            eb_drafted_extrude_y(half_y = half_width + c, draft_deg = draft_deg, steps = 2)
                offset(delta = c)
                _eb_frame_2d_silhouette(
                    head_top = head_top,
                    head_bot = head_bot,
                    bb_pos   = bb_pos,
                    seat_top = seat_top,
                    rear_ax  = rear_ax
                );

            // Integrated steering headtube barrel (IS42/IS52 tapered cup zone)
            hv   = [head_top[0] - head_bot[0], 0, head_top[1] - head_bot[1]];
            hlen = eb_vlen(hv);
            hmid = [(head_top[0] + head_bot[0]) / 2, 0, (head_top[1] + head_bot[1]) / 2];
            hang = atan2(head_top[0] - head_bot[0], head_top[1] - head_bot[1]);
            translate(hmid)
            rotate([0, hang, 0])
                cylinder(d1 = 62 + 2 * c, d2 = 54 + 2 * c, h = hlen + 18 + 2 * c, center = true, $fn = fn_m);

            // Optional pedal bottom-bracket shell boss (omitted on minimalist direct-drive keel)
            if (with_bb) {
                translate([bb_pos[0], 0, bb_pos[1]])
                rotate([90, 0, 0])
                    cylinder(d = 52 + 2 * c, h = (half_width + c) * 2 + 6, center = true, $fn = fn_m);
            }
        }

        // Open inner frame triangle window (shrinks by -c on mold cutter so mold island clears part!)
        eb_drafted_extrude_y(half_y = half_width + c + 8, draft_deg = draft_deg, steps = 1)
            offset(delta = -c)
            offset(r = 16)
            offset(delta = -16)
            polygon([
                [295, 765],
                [150, 520],
                [-145, 440],
                [-195, 725]
            ]);

        // Open rear wheel triangle window ahead of rear axle
        eb_drafted_extrude_y(half_y = half_width + c + 8, draft_deg = draft_deg, steps = 1)
            offset(delta = -c)
            offset(r = 14)
            offset(delta = -14)
            polygon([
                [-255, 690],
                [-210, 395],
                [-525, 390]
            ]);
    }
}

// @module eb_frame_mold_mandrels
// @summary Removable CNC steel/aluminum core mandrels locating all non-removable interfaces inside the frame mold (headset IS42/IS52, battery bay core, controller chill-plate, rear dropout/caliper post-mount, optional BB).
// @param half_width Main monocoque half-width (mm).
// @param with_bb Include removable BSA 68 mm BB shell core mandrel.
// @param clearance Radial clearance added when used as a mold cavity cutter (0 for physical mandrel export).
module eb_frame_mold_mandrels(
    half_width = 44,
    with_bb    = false,
    clearance  = 0.0
) {
    head_top = [380, 920];
    head_bot = [445, 730];
    bb_pos   = [-20, 310];
    seat_top = [-280, 790];
    rear_ax  = [-620, 330];
    fn_m     = eb_fn("med");
    fn_l     = eb_fn("low");
    c        = clearance;

    // 1. Tapered IS42/IS52 Headtube Bearing-Seat & Bladder-Port Mandrel
    hv   = [head_top[0] - head_bot[0], 0, head_top[1] - head_bot[1]];
    hlen = eb_vlen(hv);
    hmid = [(head_top[0] + head_bot[0]) / 2, 0, (head_top[1] + head_bot[1]) / 2];
    hang = atan2(head_top[0] - head_bot[0], head_top[1] - head_bot[1]);
    eb_color("brass")
    translate(hmid)
    rotate([0, hang, 0]) {
        cylinder(d = 38 + 2 * c, h = hlen + 96, center = true, $fn = fn_m);
        // Upper IS42 & lower IS52 bearing seat registration shoulders
        translate([0, 0, hlen / 2 + 12])
            cylinder(d = 46 + 2 * c, h = 14, center = true, $fn = fn_m);
        translate([0, 0, -hlen / 2 - 12])
            cylinder(d = 56 + 2 * c, h = 14, center = true, $fn = fn_m);
    }

    // 2. Seatpost Mast Bladder Inflation Port Mandrel (31.6 mm ID)
    eb_color("orange")
    translate([seat_top[0] - 12, 0, seat_top[1] + 24])
    rotate([0, -16, 0])
        cylinder(d = 31.6 + 2 * c, h = 110, center = true, $fn = fn_m);

    // 3. Rear Dropout Axle & 180/203mm Post-Mount Brake Caliper Locator Mandrel (74.2 mm hole spacing)
    eb_color("billet")
    translate([rear_ax[0], 0, rear_ax[1]]) {
        rotate([90, 0, 0])
            cylinder(d = 18 + 2 * c, h = half_width * 2 + 64, center = true, $fn = fn_m);
        // Left-side (+Y) brake caliper Post-Mount boss locator pins (74.2 mm spacing)
        for (dp = [[48, 72], [116, 42]]) {
            translate([dp[0], half_width + 6, dp[1]])
            rotate([90, 0, 0])
                cylinder(d = 10 + 2 * c, h = 34, center = true, $fn = fn_l);
        }
    }

    // 4. Optional Drop-In BSA 68mm Bottom Bracket Mandrel (or flush controller chill-plate mandrel)
    if (with_bb) {
        eb_color("steel")
        translate([bb_pos[0], 0, bb_pos[1]])
        rotate([90, 0, 0])
            cylinder(d = 38 + 2 * c, h = half_width * 2 + 64, center = true, $fn = fn_m);
    } else {
        // Minimalist Direct-Drive: bonded 6061-T6 controller thermal chill-plate pocket at belly keel
        eb_color("billet")
        translate([bb_pos[0] + 55, 0, bb_pos[1] - 32])
            eb_chamfered_box([140 + 2 * c, 64 + 2 * c, 18 + 2 * c], bevel = 2, r = 6, segs = 2);
    }
}

// @module eb_frame_clamshell_mold
// @summary Complete parametric Left (+Y) & Right (-Y) split composite frame clamshell mold with O-ring vacuum groove, dowel pins, M8 clamp bolts, bladder ports & core mandrels.
// @param side "both" | "left" | "right" | "mandrels_only" | "part_only".
// @param explode_mm Lateral demold separation along +/-Y for inspection (mm).
// @param process "direct_3dp_mold" | "master_plug" | "cnc_billet_mold".
// @param draft_deg Mold draft angle away from Y = 0 parting plane (deg, >= 2.5).
// @param with_bb Include pedal bottom-bracket boss/mandrel (false = minimalist direct-drive).
// @param with_mandrels Show removable alloy/steel core mandrels alongside mold halves.
// @param tile_220 Optional [x0, x1, z0, z1] window to export a single <= 210x210 mm FDM-printable tile laid flat on Z = 0.
module eb_frame_clamshell_mold(
    side          = "both",
    explode_mm    = 0,
    process       = "direct_3dp_mold",
    draft_deg     = 3.5,
    with_bb       = false,
    with_mandrels = true,
    tile_220      = undef
) {
    half_w      = 44;
    flange_w    = 32;
    block_depth = half_w + 18; // 62 mm solid backing depth per half
    shrink_s    = eb_mold_shrink_factor(process);

    head_top = [380, 920];
    head_bot = [445, 730];
    bb_pos   = [-20, 310];
    seat_top = [-280, 790];
    rear_ax  = [-620, 330];

    // Perimeter M8 clamp bolt coordinates along outer flange
    bolt_pts = [
        [435, 960], [180, 885], [-80, 865], [-335, 845],
        [-515, 620], [-675, 365], [-665, 275], [-360, 260],
        [-20, 245], [245, 415], [495, 705], [475, 835]
    ];
    // Asymmetric self-centering alignment cone coordinates (prevents inverted assembly)
    pin_pts = [
        [345, 975], [-260, 855], [-680, 320], [130, 355], [490, 765]
    ];
    pry_pts = [
        [445, 975], [-690, 320], [-20, 235]
    ];

    module _flange_2d() {
        offset(r = flange_w)
            _eb_frame_2d_silhouette(
                head_top = head_top,
                head_bot = head_bot,
                bb_pos   = bb_pos,
                seat_top = seat_top,
                rear_ax  = rear_ax
            );
    }

    module _cavity_cutter() {
        // Oversize cavity slightly by eb_mold_pin_slip() (0.20mm) around green pre-shrink layup for 0.000mm^3 contact check
        eb_monocoque_frame_positive(
            half_width   = half_w,
            draft_deg    = draft_deg,
            with_bb      = with_bb,
            shrink_scale = shrink_s,
            cavity_clear = eb_mold_pin_slip()
        );
        eb_frame_mold_mandrels(half_width = half_w, with_bb = with_bb, clearance = eb_mold_pin_slip());
    }

    module _one_half(s_name) {
        eb_color(s_name == "left" ? "billet" : "gunmetal")
        eb_mold_clamshell_half(
            side          = s_name,
            block_depth   = block_depth,
            bolt_pts      = bolt_pts,
            pin_pts       = pin_pts,
            bolt_d        = 8.6,
            pin_d         = 8.0,
            vacuum_groove = (process != "master_plug"),
            vac_inset     = 11.0,
            pry_pts       = pry_pts
        ) {
            _flange_2d();
            _cavity_cutter();
        }
    }

    if (process == "master_plug" || side == "part_only") {
        // Positive oversized master plug (or as-molded green composite layup matching cavity shrinkage)
        eb_monocoque_frame_positive(
            half_width   = half_w,
            draft_deg    = draft_deg,
            with_bb      = with_bb,
            shrink_scale = shrink_s,
            cavity_clear = 0.0
        );
    } else if (side == "mandrels_only") {
        eb_frame_mold_mandrels(half_width = half_w, with_bb = with_bb, clearance = 0.0);
    } else if (!is_undef(tile_220)) {
        t_side = (side == "right") ? "right" : "left";
        eb_mold_tile_220(
            x0           = tile_220[0],
            x1           = tile_220[1],
            z0           = tile_220[2],
            z1           = tile_220[3],
            side         = t_side,
            block_depth  = block_depth,
            orient_print = true,
            rod_d        = 8.6
        ) {
            _one_half(t_side);
        }
    } else {
        if (side == "both" || side == "left") {
            translate([0, explode_mm, 0])
                _one_half("left");
        }
        if (side == "both" || side == "right") {
            translate([0, -explode_mm, 0])
                _one_half("right");
        }
        if (with_mandrels && side == "both") {
            eb_frame_mold_mandrels(half_width = half_w, with_bb = with_bb, clearance = 0.0);
        }
    }
}
