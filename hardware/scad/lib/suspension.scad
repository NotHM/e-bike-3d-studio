// =============================================================================
// suspension.sc — Dual-Crown & USD Front Forks, Billet Triple Clamps,
//                 Coil-Over Shocks, Piggybacks & Reverse-Trike Double A-Arms
// =============================================================================

include <constants.scad>
include <frames_tubes.scad>
include <wheels_tires.scad>

// Telescopic dual-crown or inverted USD fork assembly
module dual_crown_fork(
    p_top_l, p_top_r,
    p_axle_l, p_axle_r,
    upper_r = 16,
    lower_r = 22,
    clamp_t1 = 0.08,
    clamp_t2 = 0.42,
    caliper_pos = [0, 0, 0],
    has_caliper = true
) {
    split_t = 0.50;
    mid_l = v_lerp(p_top_l, p_axle_l, split_t);
    mid_r = v_lerp(p_top_r, p_axle_r, split_t);

    // Upper stanchions & lower sliders
    tube_between(p_top_l, mid_l, r = upper_r);
    tube_between(p_top_r, mid_r, r = upper_r);
    tube_between(mid_l, p_axle_l, r = lower_r);
    tube_between(mid_r, p_axle_r, r = lower_r);

    // Wiper seal collars at slider junction
    for (m = [mid_l, mid_r])
        translate(m) sphere(r = max(upper_r, lower_r) + 2.5, $fn = FN_LOW);

    // Axle lugs
    for (ax = [p_axle_l, p_axle_r])
        translate(ax) rounded_box([40, 16, 48], r = 7, segs = 2);

    // Upper & lower triple clamps
    for (t = [clamp_t1, clamp_t2]) {
        cl = v_lerp(p_top_l, p_axle_l, t);
        cr = v_lerp(p_top_r, p_axle_r, t);
        mid = v_lerp(cl, cr, 0.5);
        span = abs(cl[1] - cr[1]) + 54;
        translate(mid)
            rounded_box([76, span, 24], r = 10, segs = 3);
    }

    // Steerer shaft between upper & lower triple clamps
    st_top = v_lerp(v_lerp(p_top_l, p_axle_l, clamp_t1), v_lerp(p_top_r, p_axle_r, clamp_t1), 0.5);
    st_bot = v_lerp(v_lerp(p_top_l, p_axle_l, clamp_t2), v_lerp(p_top_r, p_axle_r, clamp_t2), 0.5);
    tube_between(st_top, st_bot, r = 15);

    if (has_caliper) {
        translate(caliper_pos) hydraulic_caliper();
    }
}

// Coil-over hydraulic shock absorber between p_top and p_bot
module coil_shock(p_top, p_bot, piggyback = false) {
    v = v_sub(p_bot, p_top);
    len = v_len(v);
    mid = v_lerp(p_top, p_bot, 0.5);
    vn = v_norm(v);
    ax = v_cross([0, 0, -1], vn);
    ang = acos(max(-1, min(1, v_dot([0, 0, -1], vn))));

    translate(mid)
        rotate(a = ang, v = (v_len(ax) > 1e-5 ? ax : [1, 0, 0])) {
            // Damper body & chrome shaft
            translate([0, 0, len * 0.16]) cylinder(r = 14, h = len * 0.56, center = true, $fn = FN_LOW);
            cylinder(r = 8, h = len * 0.96, center = true, $fn = FN_LOW);
            // Preload collars
            translate([0, 0,  len * 0.36]) cylinder(r = 23, h = 28, center = true, $fn = FN_LOW);
            translate([0, 0, -len * 0.36]) cylinder(r = 22, h = 24, center = true, $fn = FN_LOW);
            // Coils
            for (i = [0 : 7]) {
                zz = -len * 0.28 + i * (len * 0.56 / 7);
                translate([0, 0, zz])
                    rotate_extrude($fn = FN_LOW)
                        translate([22, 0, 0])
                            circle(r = 5.5, $fn = 8);
            }
            // Mounting eyes
            for (sz = [-1, 1])
                translate([0, 0, sz * len * 0.48])
                    rotate([90, 0, 0])
                        cylinder(r = 13, h = 24, center = true, $fn = FN_LOW);
            // Optional external piggyback gas reservoir
            if (piggyback) {
                translate([16, 0, len * 0.34]) rounded_box([34, 24, 24], r = 4, segs = 2);
                translate([32, 0, len * 0.22]) cylinder(r = 16, h = 92, center = true, $fn = FN_LOW);
            }
        }
}
