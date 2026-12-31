// =============================================================================
// ebike_scad/core/math.scad — Vector Ops, 3D Curves, Frames & 2D Profiles
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (functions only).
// All 2D closed profile generators return CCW-wound point lists with no
// duplicate closing vertex.
// =============================================================================

// -----------------------------------------------------------------------------
// Vector & list utilities
// -----------------------------------------------------------------------------

// @function eb_vlen
// @summary Euclidean norm of a 2D or 3D vector.
// @param v Input vector [x, y] or [x, y, z].
function eb_vlen(v) =
    (len(v) == 2) ? sqrt(v[0]*v[0] + v[1]*v[1])
                  : sqrt(v[0]*v[0] + v[1]*v[1] + v[2]*v[2]);

// @function eb_vnorm
// @summary Unit vector parallel to v (safe fallback for near-zero length).
// @param v Input 2D or 3D vector.
function eb_vnorm(v) =
    let(l = eb_vlen(v))
    (len(v) == 2)
        ? (l > 1e-9 ? [v[0]/l, v[1]/l] : [1, 0])
        : (l > 1e-9 ? [v[0]/l, v[1]/l, v[2]/l] : [0, 0, 1]);

// @function eb_vsub
// @summary Vector difference a - b (2D or 3D).
// @param a First vector.
// @param b Second vector.
function eb_vsub(a, b) =
    (len(a) == 2) ? [a[0] - b[0], a[1] - b[1]]
                  : [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

// @function eb_vadd
// @summary Vector sum a + b (2D or 3D).
// @param a First vector.
// @param b Second vector.
function eb_vadd(a, b) =
    (len(a) == 2) ? [a[0] + b[0], a[1] + b[1]]
                  : [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// @function eb_vscale
// @summary Scalar multiplication v * s (2D or 3D).
// @param v Input vector.
// @param s Scalar multiplier.
function eb_vscale(v, s) =
    (len(v) == 2) ? [v[0] * s, v[1] * s]
                  : [v[0] * s, v[1] * s, v[2] * s];

// @function eb_vdot
// @summary Dot product a . b (2D or 3D).
// @param a First vector.
// @param b Second vector.
function eb_vdot(a, b) =
    (len(a) == 2) ? (a[0]*b[0] + a[1]*b[1])
                  : (a[0]*b[0] + a[1]*b[1] + a[2]*b[2]);

// @function eb_vcross
// @summary 3D cross product a x b.
// @param a First 3D vector.
// @param b Second 3D vector.
function eb_vcross(a, b) = [
    a[1]*b[2] - a[2]*b[1],
    a[2]*b[0] - a[0]*b[2],
    a[0]*b[1] - a[1]*b[0]
];

// @function eb_vlerp
// @summary Linear interpolation between vectors a and b at parameter t.
// @param a Start vector.
// @param b End vector.
// @param t Interpolation factor (0 -> a, 1 -> b).
function eb_vlerp(a, b, t) =
    (len(a) == 2)
        ? [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
        : [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// @function eb_sum
// @summary Recursive sum of a numeric list (0 for empty list).
// @param list List of numbers.
// @param i Internal start index.
function eb_sum(list, i = 0) =
    (i >= len(list)) ? 0 : list[i] + eb_sum(list, i + 1);

// @function eb_cumsum
// @summary Cumulative prefix sum of a numeric list.
// @param list List of numbers.
function eb_cumsum(list) =
    (len(list) == 0) ? [] : _eb_cumsum_acc(list, 0, 0);

function _eb_cumsum_acc(list, i, acc) =
    (i >= len(list)) ? []
                     : let(nxt = acc + list[i])
                       concat([nxt], _eb_cumsum_acc(list, i + 1, nxt));

// @function eb_mod360
// @summary Wrap any angle in degrees into [0, 360).
// @param a Angle in degrees.
function eb_mod360(a) = ((a % 360) + 360) % 360;

// Signed twice-area of a 2D polygon (>0 means CCW).
function _eb_poly_area2(pts) =
    let(n = len(pts))
    (n < 3) ? 0
            : eb_sum([
                for (i = [0 : n - 1])
                    let(j = (i + 1) % n)
                    pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1]
              ]);

// Guarantee a 2D polygon is CCW wound.
function _eb_ensure_ccw(pts) =
    (_eb_poly_area2(pts) < 0)
        ? [for (i = [len(pts) - 1 : -1 : 0]) pts[i]]
        : pts;

// Signed power helper for superellipses.
function _eb_spow(x, e) = (x == 0) ? 0 : (x > 0 ? pow(x, e) : -pow(-x, e));

// -----------------------------------------------------------------------------
// 3D rotations, orthonormal frames & splines
// -----------------------------------------------------------------------------

// @function eb_rot_vec
// @summary Rotate 3D vector v around unit axis by deg degrees (Rodrigues formula).
// @param v 3D vector to rotate.
// @param axis Rotation axis vector (normalized internally).
// @param deg Rotation angle in degrees.
function eb_rot_vec(v, axis, deg) =
    let(
        al = eb_vlen(axis),
        k  = (al > 1e-9) ? eb_vscale(axis, 1 / al) : [0, 0, 1],
        ca = cos(deg),
        sa = sin(deg),
        kv = eb_vdot(k, v)
    )
    eb_vadd(
        eb_vadd(eb_vscale(v, ca), eb_vscale(eb_vcross(k, v), sa)),
        eb_vscale(k, kv * (1 - ca))
    );

// @function eb_frame_from_tangent
// @summary Build a right-handed orthonormal frame [n, b, t_hat] with n x b = t_hat.
// @param t Tangent direction vector.
// @param ref_up Preferred up reference vector.
function eb_frame_from_tangent(t, ref_up = [0, 0, 1]) =
    let(
        t_hat = eb_vnorm(t),
        ru0   = eb_vnorm(ref_up),
        ref   = (abs(eb_vdot(t_hat, ru0)) > 0.96)
                    ? ((abs(eb_vdot(t_hat, [1, 0, 0])) > 0.90) ? [0, 1, 0] : [1, 0, 0])
                    : ru0,
        b_hat = eb_vnorm(eb_vcross(t_hat, ref)),
        n_hat = eb_vnorm(eb_vcross(b_hat, t_hat))
    )
    [n_hat, b_hat, t_hat];

// @function eb_catmull_rom
// @summary Smooth Catmull-Rom spline interpolating 2D or 3D control points.
// @param pts List of control points.
// @param segs_per_span Subdivisions per segment between consecutive control points.
function eb_catmull_rom(pts, segs_per_span = 8) =
    let(n = len(pts))
    (n <= 2) ? pts :
    let(
        p_pre  = eb_vsub(eb_vscale(pts[0], 2), pts[1]),
        p_post = eb_vsub(eb_vscale(pts[n - 1], 2), pts[n - 2]),
        ext    = concat([p_pre], pts, [p_post]),
        segs   = max(1, segs_per_span)
    )
    concat(
        [
            for (s = [0 : n - 2])
                let(
                    p0 = ext[s],
                    p1 = ext[s + 1],
                    p2 = ext[s + 2],
                    p3 = ext[s + 3]
                )
                for (k = [0 : segs - 1])
                    let(
                        t  = k / segs,
                        t2 = t * t,
                        t3 = t2 * t
                    )
                    eb_vscale(
                        eb_vadd(
                            eb_vadd(
                                eb_vscale(p1, 2),
                                eb_vscale(eb_vsub(p2, p0), t)
                            ),
                            eb_vadd(
                                eb_vscale(
                                    eb_vadd(
                                        eb_vsub(eb_vscale(p0, 2), eb_vscale(p1, 5)),
                                        eb_vsub(eb_vscale(p2, 4), p3)
                                    ),
                                    t2
                                ),
                                eb_vscale(
                                    eb_vadd(
                                        eb_vsub(eb_vscale(p1, 3), p0),
                                        eb_vsub(p3, eb_vscale(p2, 3))
                                    ),
                                    t3
                                )
                            )
                        ),
                        0.5
                    )
        ],
        [pts[n - 1]]
    );

// @function eb_bezier_3d
// @summary Evaluate a cubic Bezier curve between p0 and p3 with control handles p1, p2.
// @param p0 Start point.
// @param p1 First control point.
// @param p2 Second control point.
// @param p3 End point.
// @param segs Number of segments (returns segs + 1 points).
function eb_bezier_3d(p0, p1, p2, p3, segs = 12) =
    let(m = max(1, segs))
    [
        for (i = [0 : m])
            let(
                t  = i / m,
                u  = 1 - t,
                b0 = u * u * u,
                b1 = 3 * u * u * t,
                b2 = 3 * u * t * t,
                b3 = t * t * t
            )
            eb_vadd(
                eb_vadd(eb_vscale(p0, b0), eb_vscale(p1, b1)),
                eb_vadd(eb_vscale(p2, b2), eb_vscale(p3, b3))
            )
    ];

// -----------------------------------------------------------------------------
// 2D closed profile generators (guaranteed CCW winding)
// -----------------------------------------------------------------------------

// @function eb_profile_circle
// @summary CCW 2D circle polygon.
// @param r Radius (mm).
// @param n Vertex count.
// @param cx Center X offset.
// @param cy Center Y offset.
function eb_profile_circle(r, n = 24, cx = 0, cy = 0) =
    let(m = max(3, n))
    [for (i = [0 : m - 1]) let(a = i * 360 / m) [cx + r * cos(a), cy + r * sin(a)]];

// @function eb_profile_ellipse
// @summary CCW 2D ellipse polygon.
// @param rx X semi-axis radius (mm).
// @param ry Y semi-axis radius (mm).
// @param n Vertex count.
function eb_profile_ellipse(rx, ry, n = 24) =
    let(m = max(3, n))
    [for (i = [0 : m - 1]) let(a = i * 360 / m) [rx * cos(a), ry * sin(a)]];

// @function eb_profile_rounded_rect
// @summary CCW 2D rounded rectangle centered at origin.
// @param w Width along X (mm).
// @param h Height along Y (mm).
// @param r Corner fillet radius (mm).
// @param segs Arc segments per corner.
function eb_profile_rounded_rect(w, h, r = 4, segs = 4) =
    let(
        hw = w / 2,
        hh = h / 2,
        rr = max(0.01, min(r, hw * 0.94, hh * 0.94)),
        s  = max(1, segs),
        corners = [
            [ hw - rr,  hh - rr,   0],
            [-hw + rr,  hh - rr,  90],
            [-hw + rr, -hh + rr, 180],
            [ hw - rr, -hh + rr, 270]
        ]
    )
    _eb_ensure_ccw([
        for (c = corners)
            for (i = [0 : s])
                let(a = c[2] + i * 90 / s)
                [c[0] + rr * cos(a), c[1] + rr * sin(a)]
    ]);

// @function eb_profile_slot
// @summary CCW 2D oblong slot centered at (cx, cy) aligned with X axis.
// @param cx Center X.
// @param cy Center Y.
// @param len Overall slot length along X.
// @param width Slot width along Y.
// @param segs Arc segments per semicircle end.
function eb_profile_slot(cx, cy, len, width, segs = 6) =
    let(
        r  = width / 2,
        dx = max(0.01, len / 2 - r),
        s  = max(2, segs)
    )
    _eb_ensure_ccw(concat(
        [for (i = [0 : s]) let(a = -90 + i * 180 / s) [cx + dx + r * cos(a), cy + r * sin(a)]],
        [for (i = [0 : s]) let(a =  90 + i * 180 / s) [cx - dx + r * cos(a), cy + r * sin(a)]]
    ));

// @function eb_profile_superellipse
// @summary CCW 2D superellipse profile centered at origin.
// @param hw Half-width along X (mm).
// @param hh Half-height along Y (mm).
// @param e Exponent (1.0=ellipse, 0.52=squircle, <0.3=boxy).
// @param n Vertex count.
function eb_profile_superellipse(hw, hh, e = 0.52, n = 24) =
    let(m = max(8, n))
    _eb_ensure_ccw([
        for (i = [0 : m - 1])
            let(a = i * 360 / m)
            [hw * _eb_spow(cos(a), e), hh * _eb_spow(sin(a), e)]
    ]);

// @function eb_profile_fender_crown
// @summary CCW closed cross-section of a crowned fender arch with uniform wall thickness.
// @param width Overall fender width (mm).
// @param crown_h Outer arch crown height above skirts (mm).
// @param wall Radial wall thickness (mm).
// @param n Number of samples across outer and inner arcs.
function eb_profile_fender_crown(width, crown_h = 12, wall = 3.5, n = 18) =
    let(
        hw = width / 2,
        m  = max(6, n),
        outer = [
            for (i = [0 : m])
                let(
                    t = i / m,
                    x = -hw + t * width,
                    y = crown_h * sin(t * 180)
                )
                [x, y]
        ],
        inner = [
            for (i = [m : -1 : 0])
                let(
                    t   = i / m,
                    ang = t * 180,
                    x0  = -hw + t * width,
                    y0  = crown_h * sin(ang),
                    // Approximate inward normal to arch curve
                    dx  = width,
                    dy  = crown_h * 3.14159265 * cos(ang),
                    nl  = sqrt(dx * dx + dy * dy),
                    nx  =  dy / nl,
                    ny  = -dx / nl,
                    xi  = max(-hw + wall * 0.65, min(hw - wall * 0.65, x0 + nx * wall)),
                    yi  = y0 + ny * wall
                )
                [xi, yi]
        ]
    )
    _eb_ensure_ccw(concat(outer, inner));

// @function eb_profile_hydroform
// @summary CCW tapered hydroformed bicycle tube cross-section.
// @param w Width along X (mm).
// @param h Height along Y (mm).
// @param taper Vertical taper factor [-0.45 .. 0.45].
// @param n Vertex count.
function eb_profile_hydroform(w, h, taper = 0.18, n = 24) =
    let(
        m  = max(8, n),
        tp = max(-0.45, min(0.45, taper)),
        hw = w / 2,
        hh = h / 2
    )
    _eb_ensure_ccw([
        for (i = [0 : m - 1])
            let(
                a = i * 360 / m,
                s = sin(a),
                c = cos(a)
            )
            [hw * _eb_spow(c, 0.80) * (1 - tp * s), hh * _eb_spow(s, 0.86)]
    ]);

// @function eb_profile_waisted_link
// @summary CCW figure-8 waisted roller chain link plate centered at origin.
// @param pitch Pin-to-pin pitch (mm, ISO 12.70).
// @param h_end Outer end boss diameter (mm).
// @param waist_ratio Waist height as fraction of h_end (0.55..0.95).
// @param segs Arc samples per end circle.
function eb_profile_waisted_link(pitch = 12.70, h_end = 10.6, waist_ratio = 0.72, segs = 8) =
    let(
        r_end   = h_end / 2,
        r_waist = r_end * max(0.50, min(0.96, waist_ratio)),
        half_p  = pitch / 2,
        s       = max(4, segs),
        // Transition angle where circle merges into concave waist arc
        a_lim   = 70,
        right_arc = [
            for (i = [0 : s])
                let(a = -a_lim + i * (2 * a_lim) / s)
                [half_p + r_end * cos(a), r_end * sin(a)]
        ],
        top_waist = [
            for (i = [1 : 3])
                let(
                    t = i / 4,
                    x = half_p * (1 - 2 * t),
                    u = abs(x) / half_p,
                    y = r_waist + (r_end * sin(a_lim) - r_waist) * (u * u)
                )
                [x, y]
        ],
        left_arc = [
            for (i = [0 : s])
                let(a = (180 - a_lim) + i * (2 * a_lim) / s)
                [-half_p + r_end * cos(a), r_end * sin(a)]
        ],
        bot_waist = [
            for (i = [1 : 3])
                let(
                    t = i / 4,
                    x = -half_p * (1 - 2 * t),
                    u = abs(x) / half_p,
                    y = -(r_waist + (r_end * sin(a_lim) - r_waist) * (u * u))
                )
                [x, y]
        ]
    )
    _eb_ensure_ccw(concat(right_arc, top_waist, left_arc, bot_waist));
