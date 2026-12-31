// =============================================================================
// ebike_scad/chassis/suspension.scad — Dual-Crown/USD Forks, Helical Coil Shocks
//                                      & Kinematic Double-A-Arm Trike Suspension
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Strictly acyclic with wheels/: caliper geometry passed via children().
// Canonical frame: mm, +X forward, +Y left (brake disc side), +Z up, ground Z=0.
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <../hardware/fasteners.scad>
use <../hardware/bearings_joints.scad>
use <../hardware/billet_plates.scad>

// @function eb_ackermann_angles
// @summary Compute [left_deg, right_deg] Ackermann wheel yaw angles for a given steering input.
// @param steer_deg Nominal center steering angle (+ = left turn CCW from +Z, - = right turn).
// @param wheelbase Front-to-rear axle distance (mm).
// @param track Front left-to-right kingpin track width (mm).
function eb_ackermann_angles(steer_deg, wheelbase = 1180, track = 840) =
    (abs(steer_deg) < 1e-4) ? [0, 0] :
    let(
        s     = (steer_deg > 0) ? 1 : -1,
        r_cen = wheelbase / tan(abs(steer_deg)),
        r_in  = max(track * 0.25, r_cen - track / 2),
        r_out = r_cen + track / 2,
        a_in  = atan(wheelbase / r_in),
        a_out = atan(wheelbase / r_out)
    )
    (s > 0) ? [a_in, a_out] : [-a_out, -a_in];

// Internal helper: orient local +Z axis along unit vector dir.
module _eb_align_z_to(dir) {
    vn  = eb_vnorm(dir);
    ax  = eb_vcross([0, 0, 1], vn);
    ang = acos(max(-1, min(1, eb_vdot([0, 0, 1], vn))));
    rotate(a = ang, v = (eb_vlen(ax) > 1e-5 ? ax : [1, 0, 0]))
        children();
}

// @module eb_fork_dual_crown
// @summary Telescopic dual-crown or inverted USD fork with CNC-pocketed pinch-slot triple clamps, wiper seals, preload adjusters & optional child caliper.
// @param p_top_l Top center of left fork leg (+Y).
// @param p_top_r Top center of right fork leg (-Y).
// @param p_axle_l Left axle lug center (+Y).
// @param p_axle_r Right axle lug center (-Y).
// @param upper_r Upper stanchion radius (mm). Swapped automatically when usd=true.
// @param lower_r Lower slider radius (mm). Swapped automatically when usd=true.
// @param usd If true, build inverted upside-down fork layout (fat tubes on top).
// @param clamp_style "cnc_pocket" | "billet_solid".
// @param clamp_t1 Fractional height of upper triple clamp along leg [0..1].
// @param clamp_t2 Fractional height of lower triple clamp along leg [0..1].
// @anchors steerer_top, steerer_bot, axle_l = p_axle_l, axle_r = p_axle_r, caliper_boss (left leg +Y)
// @print_ready false
module eb_fork_dual_crown(
    p_top_l,
    p_top_r,
    p_axle_l,
    p_axle_r,
    upper_r     = 16,
    lower_r     = 22,
    usd         = false,
    clamp_style = "cnc_pocket",
    clamp_t1    = 0.08,
    clamp_t2    = 0.42
) {
    r_top = usd ? max(upper_r, lower_r) : min(upper_r, lower_r);
    r_bot = usd ? min(upper_r, lower_r) : max(upper_r, lower_r);
    r_seal = max(r_top, r_bot);
    split_t = usd ? 0.54 : 0.46;

    mid_l = eb_vlerp(p_top_l, p_axle_l, split_t);
    mid_r = eb_vlerp(p_top_r, p_axle_r, split_t);
    fn_t  = eb_fn("tube");
    fn_m  = eb_fn("med");
    fn_l  = eb_fn("low");

    leg_dir = eb_vnorm(eb_vsub(p_top_l, p_axle_l));

    // Upper & lower fork tubes (left + right)
    eb_color(usd ? "anode" : "chrome") {
        eb_tube_between(p_top_l, mid_l, r = r_top, fn = fn_t);
        eb_tube_between(p_top_r, mid_r, r = r_top, fn = fn_t);
    }
    eb_color(usd ? "chrome" : "dark_metal") {
        eb_tube_between(mid_l, p_axle_l, r = r_bot, fn = fn_t);
        eb_tube_between(mid_r, p_axle_r, r = r_bot, fn = fn_t);
    }

    // Stepped wiper dust seals + retaining clip rings at slider junction
    for (m = [mid_l, mid_r]) {
        translate(m)
        _eb_align_z_to(leg_dir) {
            eb_color("tire")
                cylinder(r = r_seal + 2.6, h = 14, center = true, $fn = fn_m);
            eb_color("seal_blue")
                translate([0, 0, usd ? -7.5 : 7.5])
                    cylinder(r = r_seal + 3.2, h = 4, center = true, $fn = fn_m);
            eb_color("chrome")
                translate([0, 0, usd ? 7.5 : -7.5])
                    cylinder(r = r_seal + 1.8, h = 2.5, center = true, $fn = fn_m);
        }
    }

    // Top preload / compression / rebound adjuster caps
    for (i = [0 : 1]) {
        pt = (i == 0) ? p_top_l : p_top_r;
        translate(pt)
        _eb_align_z_to(leg_dir) {
            eb_color("billet")
                cylinder(r = r_top + 1.2, h = 8, center = true, $fn = fn_m);
            eb_color(i == 0 ? "candy_red" : "seal_blue")
                translate([0, 0, 6])
                    cylinder(r = r_top * 0.52, h = 7, center = true, $fn = 6);
        }
    }

    // Machined axle lugs with thru-axle pinch bosses & bolts
    for (i = [0 : 1]) {
        ax = (i == 0) ? p_axle_l : p_axle_r;
        translate(ax) {
            eb_color("billet")
            difference() {
                eb_chamfered_box([42, 22, 50], bevel = 3, r = 7, segs = 2);
                rotate([90, 0, 0])
                    cylinder(d = 15.2, h = 28, center = true, $fn = fn_l);
            }
            // Pinch bolt on front face (+X)
            translate([16, 0, -14])
                rotate([0, 90, 0])
                    eb_bolt_shcs(size = "M5", shank_len = 14);
        }
    }

    // Disc brake caliper mounting boss on left leg (+Y) & optional children()
    cal_boss = eb_vadd(eb_vlerp(mid_l, p_axle_l, 0.72), [-34, 0, 0]);
    eb_color("billet")
    hull() {
        translate(eb_vlerp(mid_l, p_axle_l, 0.62))
            sphere(r = r_bot * 0.65, $fn = fn_l);
        translate(eb_vadd(cal_boss, [0, 0, 18]))
            rotate([90, 0, 0])
                cylinder(d = 14, h = 16, center = true, $fn = fn_l);
        translate(eb_vlerp(mid_l, p_axle_l, 0.88))
            sphere(r = r_bot * 0.65, $fn = fn_l);
        translate(eb_vadd(cal_boss, [0, 0, -18]))
            rotate([90, 0, 0])
                cylinder(d = 14, h = 16, center = true, $fn = fn_l);
    }
    if ($children > 0) {
        translate(cal_boss)
            children();
    } else {
        for (dz = [-18, 18])
            translate(eb_vadd(cal_boss, [-6, 8, dz]))
                rotate([-90, 0, 0])
                    eb_bolt_shcs(size = "M6", shank_len = 12);
    }

    // Upper & lower CNC-pocketed pinch-slot triple clamps
    for (t = [clamp_t1, clamp_t2]) {
        cl   = eb_vlerp(p_top_l, p_axle_l, t);
        cr   = eb_vlerp(p_top_r, p_axle_r, t);
        mid  = eb_vlerp(cl, cr, 0.5);
        span = abs(cl[1] - cr[1]);
        hw   = span / 2 + r_top + 13;
        cx_l = r_top + 16;
        cl_thick = 24;

        translate(mid)
        _eb_align_z_to(leg_dir) {
            difference() {
                if (clamp_style == "cnc_pocket") {
                    eb_cnc_pocket_plate(
                        outer_poly = eb_profile_rounded_rect(cx_l * 2 + 12, hw * 2, r = 12, segs = 3),
                        pockets    = (span > 95) ? [
                            eb_profile_rounded_rect(26, span * 0.28, r = 5, segs = 2),
                            eb_profile_rounded_rect(26, span * 0.28, r = 5, segs = 2)
                        ] : [],
                        bolt_holes = [
                            [0,  span / 2, r_top * 2 + 0.5],
                            [0, -span / 2, r_top * 2 + 0.5]
                        ],
                        thick      = cl_thick,
                        web_thick  = 6,
                        fillet_r   = 3
                    );
                } else {
                    eb_color("billet")
                    difference() {
                        eb_chamfered_box([cx_l * 2 + 12, hw * 2, cl_thick], bevel = 3, r = 10, segs = 3);
                        for (sy = [-1, 1])
                            translate([0, sy * span / 2, 0])
                                cylinder(r = r_top + 0.25, h = cl_thick + 6, center = true, $fn = fn_m);
                    }
                }
                // Steerer bore centered slightly rearward (-X) for positive fork offset
                translate([-24, 0, 0])
                    cylinder(d = 28.8, h = cl_thick + 6, center = true, $fn = fn_m);
                // Pinch expansion slots on outboard rear corners
                for (sy = [-1, 1]) {
                    translate([12, sy * (span / 2 + r_top + 6), 0])
                        cube([34, 3.0, cl_thick + 6], center = true);
                }
            }
            // Pinch bolts across slots
            for (sy = [-1, 1]) {
                translate([cx_l - 2, sy * (span / 2 + r_top + 5), 0])
                    rotate([0, 90, 0])
                        eb_bolt_shcs(size = "M6", shank_len = 16);
            }
        }
    }

    // Steerer shaft connecting upper & lower triple clamps
    st_top = eb_vadd(eb_vlerp(eb_vlerp(p_top_l, p_axle_l, clamp_t1), eb_vlerp(p_top_r, p_axle_r, clamp_t1), 0.5), [-24, 0, 0]);
    st_bot = eb_vadd(eb_vlerp(eb_vlerp(p_top_l, p_axle_l, clamp_t2), eb_vlerp(p_top_r, p_axle_r, clamp_t2), 0.5), [-24, 0, 0]);
    eb_color("steel")
        eb_tube_between(st_top, st_bot, r = 14.3, fn = fn_t);
}

// @module eb_coil_shock
// @summary Coil-over hydraulic shock absorber with true Bishop-swept helical spring, preload collars, eyes & orientable piggyback gas reservoir.
// @param p_top Upper mounting eye center [x, y, z].
// @param p_bot Lower mounting eye center [x, y, z].
// @param spring_r Mean helical coil radius (mm).
// @param wire_r Spring wire radius (mm).
// @param turns Total helical coil turns.
// @param piggyback If true, add external gas reservoir cylinder with manifold bridge.
// @param reservoir_angle_deg Angular orientation of piggyback reservoir around shock axis (deg).
// @anchors top_eye = p_top, bot_eye = p_bot, center = lerp(p_top, p_bot, 0.5)
// @print_ready false
module eb_coil_shock(
    p_top,
    p_bot,
    spring_r            = 22,
    wire_r              = 5.2,
    turns               = 8,
    piggyback           = false,
    reservoir_angle_deg = 0
) {
    v   = eb_vsub(p_bot, p_top);
    len = max(40, eb_vlen(v));
    mid = eb_vlerp(p_top, p_bot, 0.5);
    vn  = eb_vnorm(v);
    ax  = eb_vcross([0, 0, -1], vn);
    ang = acos(max(-1, min(1, eb_vdot([0, 0, -1], vn))));
    fn_m = eb_fn("med");
    fn_l = eb_fn("low");
    sp_len = len * 0.56;

    translate(mid)
    rotate(a = ang, v = (eb_vlen(ax) > 1e-5 ? ax : [1, 0, 0])) {
        // Anodized damper body & hard-chrome shaft
        eb_color("anode")
            translate([0, 0, len * 0.16])
                cylinder(r = max(10, spring_r * 0.62), h = len * 0.54, center = true, $fn = fn_m);
        eb_color("chrome")
            cylinder(r = max(5.5, spring_r * 0.34), h = len * 0.94, center = true, $fn = fn_l);

        // Elastomer bottom-out bumper
        eb_color("tire")
            translate([0, 0, -len * 0.18])
                cylinder(r = max(8, spring_r * 0.50), h = len * 0.08, center = true, $fn = fn_l);

        // Preload adjusting collar + locking ring + lower spring perch
        eb_color("candy_red") {
            translate([0, 0, len * 0.33])
                cylinder(r = spring_r + 1.5, h = 10, center = true, $fn = fn_m);
            translate([0, 0, len * 0.38])
                cylinder(r = spring_r + 2.5, h = 12, center = true, $fn = 12);
        }
        eb_color("billet")
            translate([0, 0, -len * 0.32])
                cylinder(r = spring_r + 1.8, h = 12, center = true, $fn = fn_m);

        // TRUE Bishop-swept helical coil spring
        eb_color("orange")
            translate([0, 0, -0.02 * len])
                eb_helical_spring(
                    coil_r        = spring_r,
                    wire_r        = wire_r,
                    length        = sp_len,
                    turns         = turns,
                    flat_ends     = true,
                    segs_per_turn = ($eb_lod <= 0 ? 14 : ($eb_lod == 1 ? 10 : 7))
                );

        // Upper & lower eyelet mounts with brass spherical bushings
        for (sz = [-1, 1]) {
            translate([0, 0, sz * len * 0.48]) {
                eb_color("billet")
                difference() {
                    rotate([90, 0, 0])
                        cylinder(r = 13, h = 24, center = true, $fn = fn_l);
                    rotate([90, 0, 0])
                        cylinder(d = 10.2, h = 28, center = true, $fn = fn_l);
                }
                eb_color("brass")
                difference() {
                    rotate([90, 0, 0])
                        cylinder(d = 13.5, h = 26, center = true, $fn = fn_l);
                    rotate([90, 0, 0])
                        cylinder(d = 8.2, h = 28, center = true, $fn = fn_l);
                }
            }
        }

        // Optional orientable piggyback gas reservoir
        if (piggyback) {
            res_r = max(12, spring_r * 0.72);
            res_h = max(62, len * 0.36);
            res_x = spring_r + res_r + 8;
            rotate([0, 0, reservoir_angle_deg]) {
                // Machined bridge manifold from upper damper head
                eb_color("billet")
                translate([res_x * 0.5, 0, len * 0.36])
                    eb_chamfered_box([res_x + 12, res_r * 1.4, 22], bevel = 2.5, r = 5, segs = 2);
                // Reservoir canister body + end caps
                eb_color("anode")
                translate([res_x, 0, len * 0.36 - res_h * 0.42])
                    cylinder(r = res_r, h = res_h, center = true, $fn = fn_m);
                eb_color("candy_red")
                translate([res_x, 0, len * 0.36 - res_h * 0.42 + res_h * 0.52])
                    cylinder(r = res_r * 0.72, h = 10, center = true, $fn = 12);
                eb_color("billet")
                translate([res_x, 0, len * 0.36 - res_h * 0.42 - res_h * 0.50])
                    cylinder(r = res_r + 1.0, h = 8, center = true, $fn = fn_m);
            }
        }
    }
}

// @module eb_trike_front_suspension
// @summary Reverse-trike CNC-pocketed bulkhead, double A-arm wishbones, pushrod bellcranks, steering rack & live Ackermann knuckles driven by $eb_steer_deg.
// @param track_half Half track width to wheel centerplane (mm).
// @param bulkhead_x Longitudinal X coordinate of bulkhead plane (mm).
// @param axle_z Front stub-axle center height (mm).
// @param z_out Lateral kingpin pivot offset (mm, positive value mirrored +/-Y).
// @param pushrod If true, use inboard pushrod bellcrank rockers & horizontal coil shocks.
// @param steer_deg Optional override for $eb_steer_deg steering input (deg).
// @anchors bulkhead_center = [bulkhead_x, 0, axle_z], axle_l, axle_r (rotated live with Ackermann steering)
// @print_ready false
module eb_trike_front_suspension(
    track_half = 420,
    bulkhead_x = 480,
    axle_z     = 290,
    z_out      = 340,
    pushrod    = true,
    steer_deg  = undef
) {
    sd  = is_undef(steer_deg) ? $eb_steer_deg : steer_deg;
    ack = eb_ackermann_angles(sd, wheelbase = 1180, track = track_half * 2);
    rack_shift = -sin(sd) * 28; // lateral rack shift corresponding to steering yaw
    fn_t = eb_fn("tube");
    fn_l = eb_fn("low");

    // 1. CNC-pocketed billet aluminum bulkhead + upper bridge + lower skid guard
    translate([bulkhead_x, 0, axle_z - 5])
    rotate([90, 0, 90])
        eb_cnc_pocket_plate(
            outer_poly = [[-72, -82], [72, -82], [68, 82], [-68, 82]],
            pockets    = [
                [[-32, -50], [32, -50], [30, -16], [-30, -16]],
                [[-26,  10], [26,  10], [24,  48], [-24,  48]]
            ],
            bolt_holes = [[-56, 55, 8], [56, 55, 8], [-56, -55, 8], [56, -55, 8]],
            thick      = 22,
            web_thick  = 6,
            fillet_r   = 3
        );

    eb_color("billet")
    translate([bulkhead_x - 10, 0, axle_z + 85])
        eb_chamfered_box([38, 164, 26], bevel = 3, r = 6, segs = 2);

    eb_color("dark_metal")
    translate([bulkhead_x - 30, 0, axle_z - 80])
        eb_chamfered_box([80, 134, 18], bevel = 3, r = 6, segs = 2);

    // 4 bulkhead face SHCS bolts
    for (sy = [-56, 56])
        for (sz = [axle_z - 60, axle_z + 50])
            translate([bulkhead_x + 11, sy, sz])
                rotate([0, 90, 0])
                    eb_bolt_shcs(size = "M6", shank_len = 14);

    // Central steering rack housing & live translating rack rod
    eb_color("dark_metal")
    translate([bulkhead_x - 64, 0, axle_z - 80])
        eb_chamfered_box([58, 22, 18], bevel = 2, r = 4, segs = 2);
    eb_color("billet")
    translate([bulkhead_x - 88, 0, axle_z - 48])
        eb_chamfered_box([18, 24, 66], bevel = 2, r = 4, segs = 2);
    eb_color("chrome")
        eb_tube_between(
            [bulkhead_x - 88, -38 + rack_shift, axle_z - 20],
            [bulkhead_x - 88,  38 + rack_shift, axle_z - 20],
            r = 8, fn = fn_t
        );

    // 2. Left (s=+1) and Right (s=-1) double A-arms, pushrods/shocks, tie-rods & live knuckles
    for (s = [-1, 1]) {
        y_in     = s * 62;
        y_out    = s * z_out;
        kn_ang   = (s > 0) ? ack[0] : ack[1];
        arm_local = [-48, -s * 8, -20]; // relative to kingpin [bulkhead_x, y_out, axle_z]
        // Exact rotated Ackermann arm tip in world coordinates (rot around +Z by kn_ang)
        arm_wx = bulkhead_x + arm_local[0] * cos(kn_ang) - arm_local[1] * sin(kn_ang);
        arm_wy = y_out      + arm_local[0] * sin(kn_ang) + arm_local[1] * cos(kn_ang);
        arm_wz = axle_z + arm_local[2];
        rack_p = [bulkhead_x - 88, s * 36 + rack_shift, axle_z - 20];
        arm_p  = [arm_wx, arm_wy, arm_wz];

        // Double A-arm tubular wishbones
        eb_color("dark_metal") {
            eb_tube_between([bulkhead_x + 30, y_in, axle_z - 70], [bulkhead_x, y_out, axle_z - 60], r = 10, fn = fn_t);
            eb_tube_between([bulkhead_x - 70, y_in, axle_z - 70], [bulkhead_x, y_out, axle_z - 60], r = 10, fn = fn_t);
            eb_tube_between([bulkhead_x + 25, y_in, axle_z + 35], [bulkhead_x, y_out, axle_z + 40], r = 10, fn = fn_t);
            eb_tube_between([bulkhead_x - 65, y_in, axle_z + 35], [bulkhead_x, y_out, axle_z + 40], r = 10, fn = fn_t);
        }

        // Steering tie-rod & Heim joints tracking rotated Ackermann arm live
        eb_color("steel")
            eb_tube_between(rack_p, arm_p, r = 6.5, fn = fn_t);
        translate(rack_p)
            rotate([0, 0, s * 90])
                eb_heim_joint(od = 20, bore_d = 8, thick = 10, shank_d = 9, shank_len = 16);
        translate(arm_p)
            rotate([0, 0, -s * 90 + kn_ang])
                eb_heim_joint(od = 20, bore_d = 8, thick = 10, shank_d = 9, shank_len = 16);

        // Pushrod bellcrank + horizontal inboard coil shock (or direct outboard coil-over)
        if (pushrod) {
            eb_color("dark_metal")
                eb_tube_between([bulkhead_x - 16, s * (z_out - 55), axle_z - 62], [bulkhead_x + 7, s * (z_out - 55), axle_z - 62], r = 8, fn = fn_t);
            eb_color("billet") {
                eb_tube_between([bulkhead_x - 10, s * 75, axle_z + 85], [bulkhead_x - 10, s * 185, axle_z + 78], r = 7.5, fn = fn_t);
                translate([bulkhead_x - 10, s * 185, axle_z + 78])
                    eb_chamfered_box([20, 38, 22], bevel = 3, r = 5, segs = 2);
            }
            translate([bulkhead_x, s * 185, axle_z + 78])
                rotate([0, 90, 0])
                    eb_bolt_shcs(size = "M6", shank_len = 14);
            eb_color("steel")
                eb_tube_between([bulkhead_x - 10, s * 185, axle_z + 78], [bulkhead_x - 10, s * (z_out - 55), axle_z - 58], r = 7, fn = fn_t);
            eb_coil_shock(
                [bulkhead_x - 10, s * 32, axle_z + 92],
                [bulkhead_x - 10, s * 185, axle_z + 78],
                spring_r = 18, wire_r = 4.4, turns = 7, piggyback = false
            );
        } else {
            eb_coil_shock(
                [bulkhead_x - 10, s * 78, axle_z + 92],
                [bulkhead_x - 10, s * (z_out - 70), axle_z - 56],
                spring_r = 20, wire_r = 4.8, turns = 8, piggyback = false
            );
        }

        // Live-steered CNC billet knuckle upright + Ackermann arm + stub axle + caliper boss
        translate([bulkhead_x, y_out, axle_z])
        rotate([0, 0, kn_ang]) {
            eb_color("billet") {
                eb_chamfered_box([44, 32, 125], bevel = 4, r = 6, segs = 2);
                // Ackermann steering arm to tie-rod Heim joint
                eb_tube_between([-18, 0, -20], arm_local, r = 8, fn = fn_t);
                // Caliper mounting stay arm
                eb_tube_between([-18, 0, 45], [-56, s * (track_half - z_out - 8), 65], r = 7.5, fn = fn_t);
            }
            // Kingpin pivot bolts & pinch bolts
            translate([0, 0, 62]) eb_bolt_shcs(size = "M8", shank_len = 14);
            translate([0, 0, -62]) rotate([180, 0, 0]) eb_bolt_shcs(size = "M8", shank_len = 14);
            for (dz = [-35, 35])
                translate([22, 0, dz]) rotate([0, 90, 0]) eb_bolt_shcs(size = "M5", shank_len = 12);

            // Stub axle extending laterally to track_half
            eb_color("steel")
                eb_tube_between([0, 0, 0], [0, s * (track_half - z_out), 0], r = 12, fn = fn_t);

            // Optional child caliper placed cleanly at inward disc mount
            if ($children > 0) {
                translate([-56, s * (track_half - z_out - 8), 65])
                    rotate([0, -40.7, 0])
                        children();
            } else {
                eb_color("gunmetal")
                translate([-56, s * (track_half - z_out - 8), 65])
                    rotate([0, -40.7, 0])
                        eb_chamfered_box([32, 24, 44], bevel = 3, r = 5, segs = 2);
            }
        }
    }
}
