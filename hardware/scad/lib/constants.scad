// =============================================================================
// constants.scad — Global Tolerances, Dual-Mode Control & Coordinate Helpers
// =============================================================================
// Units: millimeters (mm).
// Canonical Frame (OpenSCAD & MuJoCo): +X forward, +Y left, +Z up.
// Three.js Studio Frame (meters):      +X forward, +Y up,   +Z right.
// Mapping: (x_3, y_3, z_3)_m  <->  (x_3*1000, -z_3*1000, y_3*1000)_mm.
// Note: Right-side chain (z_3 > 0) sits at y_scad < 0!
//       Left-side disc rotor (z_3 < 0) sits at y_scad > 0!
// =============================================================================

MODE = is_undef(MODE) ? "asm" : MODE; // "asm" | "print"
LOD = is_undef(LOD) ? 0 : LOD;        // 0 = CAD/Print/MuJoCo, 1 = Web Studio GLB
EXPLODE = is_undef(EXPLODE) ? 0 : EXPLODE;
OPEN_RATIO = is_undef(OPEN_RATIO) ? 0 : OPEN_RATIO; // 0.0 closed .. 1.0 open
SUBPART = is_undef(SUBPART) ? "all" : SUBPART;       // "all" or individual subpart id
CUTAWAY = is_undef(CUTAWAY) ? 0 : CUTAWAY;           // 0 = full solid, 1 = half-section cutaway

function subpart_enabled(name) = (SUBPART == "all" || SUBPART == name);

// Clean watertight Boolean half-section cutaway slicing -Y (camera-facing right side in Three.js)
module apply_cutaway(box_size = 1600, y_shift = -4) {
    if (CUTAWAY > 0) {
        difference() {
            children();
            translate([0, -box_size / 2 + y_shift, 0])
                cube([box_size, box_size, box_size], center = true);
        }
    } else {
        children();
    }
}

// Tessellation driven by LOD
FN_FINE = (LOD == 0) ? 48 : 20;
FN_MED  = (LOD == 0) ? 32 : 16;
FN_LOW  = (LOD == 0) ? 20 : 12;
FN_TUBE = (LOD == 0) ? 16 : 10;

// Manufacturing & FDM / Mechanical Tolerances (mm)
FDM_SLIP             = 0.25;
HINGE_RADIAL_CLEAR   = 0.25;
HINGE_AXIAL_CLEAR    = 0.30;
SLIDE_RAIL_CLEAR     = 0.30;
MIN_WALL_MM          = 2.00;
MIN_LIGAMENT_MM      = 2.00;
SNAP_FLEX_OVERLAP    = 0.35; // <= 6 mm^3 flex tooth overlap

// Standardized Fastener Dimensions (ISO 4762 M3x12 primary structural screw)
M3_CLEAR_D           = 3.40;
M3_PILOT_D           = 2.85;
M3_CBORE_D           = 6.20;
M3_CBORE_DEPTH       = 3.20;
M3_HEAD_H            = 3.00;
M4_CLEAR_D           = 4.50;
M6_CLEAR_D           = 6.60;
M8_CLEAR_D           = 8.60;
AXLE_M12_D           = 12.20;

// Coordinate conversion helper: Three.js [x, y, z] meters -> OpenSCAD [x, y, z] mm
function three_to_scad(p) = [p[0] * 1000, -p[2] * 1000, p[1] * 1000];

// Vector math helpers
function v_len(v) = sqrt(v[0]*v[0] + v[1]*v[1] + v[2]*v[2]);
function v_norm(v) = let(l = v_len(v)) (l > 1e-6 ? [v[0]/l, v[1]/l, v[2]/l] : [0, 0, 1]);
function v_sub(a, b) = [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
function v_add(a, b) = [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
function v_scale(a, s) = [a[0]*s, a[1]*s, a[2]*s];
function v_dot(a, b) = a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
function v_cross(a, b) = [
    a[1]*b[2] - a[2]*b[1],
    a[2]*b[0] - a[0]*b[2],
    a[0]*b[1] - a[1]*b[0]
];
function v_lerp(a, b, t) = [
    a[0] + (b[0]-a[0])*t,
    a[1] + (b[1]-a[1])*t,
    a[2] + (b[2]-a[2])*t
];

// Place child geometry on Z = 0 flat print bed at origin
module orient_for_print(rot_vec = [0, 0, 0], z_shift = 0) {
    translate([0, 0, z_shift])
        rotate(rot_vec)
            children();
}

// Compute 2D rounded rectangle polygon points
function rounded_rect_2d(w, h, r, segs = 4) =
    let(
        hw = w / 2,
        hh = h / 2,
        rr = min(r, hw * 0.92, hh * 0.92),
        corners = [
            [ hw - rr,  hh - rr,   0],
            [-hw + rr,  hh - rr,  90],
            [-hw + rr, -hh + rr, 180],
            [ hw - rr, -hh + rr, 270]
        ]
    )
    [
        for (c = corners)
            for (i = [0 : segs])
                let(a = c[2] + i * 90 / segs)
                [c[0] + rr * cos(a), c[1] + rr * sin(a)]
    ];

// Compute 2D oblong slot polygon points
function slot_2d(cx, cy, len, width, segs = 6) =
    let(
        r = width / 2,
        dx = max(0.01, len / 2 - r)
    )
    concat(
        [for (i = [0 : segs]) let(a = -90 + i * 180 / segs) [cx + dx + r*cos(a), cy + r*sin(a)]],
        [for (i = [0 : segs]) let(a =  90 + i * 180 / segs) [cx - dx + r*cos(a), cy + r*sin(a)]]
    );

// Compute 2D circle polygon points
function circle_2d(r, n = 24, cx = 0, cy = 0) =
    [for (i = [0 : n - 1]) let(a = i * 360 / n) [cx + r * cos(a), cy + r * sin(a)]];

// 3D rounded box centered at origin
module rounded_box(size, r = 4, segs = 4) {
    sx = size[0]; sy = size[1]; sz = size[2];
    rr = min(r, min(sx, sy, sz) * 0.42);
    linear_extrude(height = sz, center = true)
        polygon(rounded_rect_2d(sx, sy, rr, segs));
}

// 3D chamfered/beveled box centered at origin (manifold hull of inset slabs)
module chamfered_box(size, bevel = 3, r = 8, segs = 4) {
    sx = size[0]; sy = size[1]; sz = size[2];
    b = min(bevel, min(sx, sy, sz) * 0.25);
    rr = min(r, min(sx, sy) * 0.42);
    hull() {
        linear_extrude(height = max(0.2, sz - 2 * b), center = true)
            polygon(rounded_rect_2d(sx, sy, rr, segs));
        linear_extrude(height = sz, center = true)
            polygon(rounded_rect_2d(max(1, sx - 2 * b), max(1, sy - 2 * b), max(0.5, rr - b), segs));
    }
}
