// =============================================================================
// ebike_scad/tests/test_math_and_iso606.scad — Headless Math & ISO 606 Unit Suite
// =============================================================================
// Run: openscad --backend Manifold -o /tmp/ebike_math_check.stl \
//          hardware/scad/ebike_scad/tests/test_math_and_iso606.scad
// Exits 0 with ZERO warnings/errors and produces a tiny sentinel cube.
// =============================================================================

include <../core/config.scad>
include <../drivetrain/iso606_sprockets.scad>
use <../core/math.scad>
use <../drivetrain/iso606_chain.scad>
use <../chassis/suspension.scad>

// Helper: unwrap angles into strictly increasing sequence starting from first element
function _unwrapped_delta_ok(pts) =
    let(
        n = len(pts),
        angs = [for (p = pts) eb_mod360(atan2(p[1], p[0]))],
        deltas = [for (i = [0 : n - 1])
            eb_mod360(angs[(i + 1) % n] - angs[i])
        ],
        min_d = min(deltas),
        max_d = max(deltas)
    )
    (min_d > 0.001 && max_d < 180.0);

function _assert_near(actual, expected, tol, label) =
    let(_ok = assert(abs(actual - expected) <= tol,
        str("FAIL ", label, ": got ", actual, ", expected ", expected, " (tol ", tol, ")")) 1)
    true;

function _assert_vec_near(actual, expected, tol, label) =
    let(
        err = eb_vlen(eb_vsub(actual, expected)),
        _ok = assert(err <= tol,
            str("FAIL ", label, ": err=", err, " got=", actual, " exp=", expected)) 1
    )
    true;

function _assert_cond(cond, msg) =
    let(_ok = assert(cond, msg) 1)
    true;

// 1. Exact chordal PCD eb_iso606_rp(N)
_pcd_ns = [8, 10, 16, 18, 42, 44, 46, 48];
_pcd_ok = [
    for (N = _pcd_ns)
        let(
            rp_fn  = eb_iso606_rp(N),
            rp_ref = EB_ISO_PITCH / (2 * sin(180 / N)),
            chord  = 2 * rp_fn * sin(180 / N)
        )
        _assert_near(rp_fn, rp_ref, 1e-9, str("iso606_rp(", N, ")")) &&
        _assert_near(chord, EB_ISO_PITCH, 1e-9, str("iso606_chord(", N, ")"))
];

// 2. Newton/bisection eb_chain_solve_center_dist (abs(err) < 0.001 mm)
_chain_cases = [
    [44, 18, 430.0],
    [44, 18, 702.57],
    [46, 16, 440.0],
    [42, 16, 500.1],
    [48, 16, 1703.55]
];
_chain_ok = [
    for (tc = _chain_cases)
        let(
            sol     = eb_chain_solve_center_dist(tc[0], tc[1], tc[2]),
            c_exact = sol[0],
            n_links = sol[1],
            err_mm  = sol[2]
        )
        _assert_cond(n_links % 2 == 0, str("FAIL even links ", tc, ": ", n_links)) &&
        _assert_cond(abs(err_mm) < 0.001, str("FAIL chain err ", tc, ": ", err_mm)) &&
        _assert_near(
            eb_chain_length_2s(c_exact, tc[0], tc[1]),
            n_links * EB_ISO_PITCH,
            0.001,
            str("chain_len_2s(", tc[0], "->", tc[1], ")")
        )
];

// 3. 6-pulley closed-loop segment continuity & even-link parity
_recumbent_pulleys = [
    [   0,  120, eb_iso606_rp(48), -1],  // front chainring CW
    [ 420,  210, eb_iso606_rp(12),  1],  // upper idler CCW
    [ 880,  195, eb_iso606_rp(12), -1],  // mid power idler CW
    [1360,  135, eb_iso606_rp(16), -1],  // rear cassette CW
    [1320,   45, eb_iso606_rp(11),  1],  // derailleur jockey CCW
    [ 680,   55, eb_iso606_rp(11), -1]   // return idler CW
];
_mp_segs = eb_chain_multipulley_segments(_recumbent_pulleys);
_mp_len  = eb_chain_multipulley_length(_mp_segs);
_mp_n_links = 2 * round(_mp_len / (2 * EB_ISO_PITCH));
_mp_cums_excl = concat([0], [for (i = [0 : len(_mp_segs) - 2]) eb_sum([for (j = [0 : i]) _mp_segs[j][6]])]);
_mp_cums_incl = eb_cumsum([for (s = _mp_segs) s[6]]);

_mp_cont_ok = [
    for (i = [0 : len(_mp_segs) - 1])
        let(
            s_cur = _mp_segs[i],
            s_nxt = _mp_segs[(i + 1) % len(_mp_segs)],
            p_end = (s_cur[0] == 0)
                ? [s_cur[1] + s_cur[3] * cos(s_cur[4] + s_cur[5]),
                   s_cur[2] + s_cur[3] * sin(s_cur[4] + s_cur[5])]
                : [s_cur[3], s_cur[4]],
            p_beg = (s_nxt[0] == 0)
                ? [s_nxt[1] + s_nxt[3] * cos(s_nxt[4]),
                   s_nxt[2] + s_nxt[3] * sin(s_nxt[4])]
                : [s_nxt[1], s_nxt[2]]
        )
        _assert_vec_near(p_end, p_beg, 0.01, str("multipulley_seg_cont[", i, "]"))
];
_mp_parity_ok = _assert_cond(_mp_n_links % 2 == 0 && _mp_len > 2000,
    str("FAIL multipulley parity/len: n=", _mp_n_links, " len=", _mp_len));
_mp_cumsum_ok = [
    for (k = [0 : 12])
        let(
            sq = k * (_mp_len / 13),
            pa = eb_chain_sample_multipulley(_mp_segs, _mp_cums_excl, _mp_len, sq),
            pb = eb_chain_sample_multipulley(_mp_segs, _mp_cums_incl, _mp_len, sq)
        )
        _assert_vec_near(pa, pb, 1e-4, str("mp_cumsum_eq[", k, "]"))
];

// 4. Frame unit orthogonality & Catmull-Rom / Bezier 3D endpoint accuracy
_tangents = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 2, -0.5], [-0.3, 0.7, 1.2], [0, 0, -1]];
_frame_ok = [
    for (t = _tangents)
        let(
            fr = eb_frame_from_tangent(t),
            n = fr[0], b = fr[1], th = fr[2]
        )
        _assert_near(eb_vlen(n),  1.0, 1e-9, "frame_len_n") &&
        _assert_near(eb_vlen(b),  1.0, 1e-9, "frame_len_b") &&
        _assert_near(eb_vlen(th), 1.0, 1e-9, "frame_len_t") &&
        _assert_near(eb_vdot(n, b),  0.0, 1e-9, "frame_dot_nb") &&
        _assert_near(eb_vdot(n, th), 0.0, 1e-9, "frame_dot_nt") &&
        _assert_near(eb_vdot(b, th), 0.0, 1e-9, "frame_dot_bt") &&
        _assert_vec_near(eb_vcross(n, b), th, 1e-9, "frame_right_hand")
];

_cr_pts = [[0, 0, 0], [100, 40, 20], [220, -30, 80], [340, 10, 50]];
_cr_out = eb_catmull_rom(_cr_pts, segs_per_span = 8);
_cr_ok  = _assert_vec_near(_cr_out[0], _cr_pts[0], 1e-6, "catmull_rom_start") &&
          _assert_vec_near(_cr_out[len(_cr_out) - 1], _cr_pts[len(_cr_pts) - 1], 1e-6, "catmull_rom_end");

_bz_p0 = [10, -5, 20];
_bz_p1 = [80, 30, 90];
_bz_p2 = [150, -40, 60];
_bz_p3 = [260, 12, -10];
_bz_out = eb_bezier_3d(_bz_p0, _bz_p1, _bz_p2, _bz_p3, segs = 12);
_bz_ok  = _assert_vec_near(_bz_out[0], _bz_p0, 1e-6, "bezier_start") &&
          _assert_vec_near(_bz_out[len(_bz_out) - 1], _bz_p3, 1e-6, "bezier_end");

// 5. Ackermann angles: inner-wheel magnitude > outer-wheel magnitude at -25, -15, 0, +15, +25 deg
_ack_degs = [-25, -15, 0, 15, 25];
_ack_ok = [
    for (d = _ack_degs)
        let(
            ang = eb_ackermann_angles(d, wheelbase = 1180, track = 840),
            l = ang[0],
            r = ang[1]
        )
        (d == 0)
            ? (_assert_near(l, 0, 1e-6, "ack_0_l") && _assert_near(r, 0, 1e-6, "ack_0_r"))
            : (d > 0)
                ? _assert_cond(l > r && r > 0, str("FAIL ack(", d, "): L=", l, " R=", r))
                : _assert_cond(abs(r) > abs(l) && l < 0, str("FAIL ack(", d, "): L=", l, " R=", r))
];

// 6. Waisted link concave waist invariant & sprocket profile polar monotonicity
_waist_prof = eb_profile_waisted_link(pitch = 12.70, h_end = 10.6, waist_ratio = 0.72, segs = 8);
_waist_mid_y = max([for (p = _waist_prof) if (abs(p[0]) < 1.0) abs(p[1])]);
_waist_end_y = max([for (p = _waist_prof) if (abs(p[0]) > 4.0) abs(p[1])]);
_waist_ok = _assert_cond(_waist_mid_y < _waist_end_y - 0.5,
    str("FAIL waist concavity: mid_y=", _waist_mid_y, " end_y=", _waist_end_y));

_sproc_ok = [
    for (N = _pcd_ns)
        let(prof = eb_iso606_sprocket_profile_2d(N))
        _assert_cond(_unwrapped_delta_ok(prof),
            str("FAIL sprocket polar monotonicity N=", N))
];

echo(str(
    "MATH_ISO606_PASS: pcd=", len(_pcd_ns),
    " chain_cases=", len(_chain_cases),
    " mp_links=", _mp_n_links,
    " mp_len=", _mp_len,
    " waist_mid=", _waist_mid_y, " waist_end=", _waist_end_y
));

// Minimal watertight sentinel solid so Manifold STL export succeeds
cube([1, 1, 1], center = true);
