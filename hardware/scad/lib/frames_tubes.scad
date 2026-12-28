// =============================================================================
// frames_tubes.scad — Watertight Structural Tubes, Curved Hydroformed Rails,
//                     Laser-Cut Slotted Truss Plates, Dropouts & Stands
// =============================================================================

include <constants.scad>

// Watertight cylinder between 3D points p1 and p2 with spherical miter weld joints
module tube_between(p1, p2, r = 16, cap = true, fn = FN_TUBE) {
    hull() {
        translate(p1) sphere(r = r, $fn = fn);
        translate(p2) sphere(r = r, $fn = fn);
    }
    if (!cap) {
        // cap is implicit with hull of spheres; watertight guaranteed!
    }
}

// Continuous smooth curved tubular rail from polyline of 3D control points
module curved_tube(pts, r = 16, closed = false, fn = FN_TUBE) {
    n = len(pts);
    for (i = [0 : n - 2]) {
        hull() {
            translate(pts[i]) sphere(r = r, $fn = fn);
            translate(pts[i + 1]) sphere(r = r, $fn = fn);
        }
    }
    if (closed && n >= 3) {
        hull() {
            translate(pts[n - 1]) sphere(r = r, $fn = fn);
            translate(pts[0]) sphere(r = r, $fn = fn);
        }
    }
}

// Laser-cut gusset / truss plate in XZ plane (extruded along Y, centered at Y=0)
// outer_pts: [[x, z], ...], holes: [ [[x, z], ...], ... ]
module truss_plate_xz(outer_pts, holes = [], thick_y = 8) {
    rotate([90, 0, 0])
        linear_extrude(height = thick_y, center = true)
            difference() {
                polygon(outer_pts);
                for (h = holes) polygon(h);
            }
}

// Laser-cut plate in XY plane (extruded along Z, centered at Z=0)
module truss_plate_xy(outer_pts, holes = [], thick_z = 8) {
    linear_extrude(height = thick_z, center = true)
        difference() {
            polygon(outer_pts);
            for (h = holes) polygon(h);
        }
}

// Forged axle dropout block with vertical wheel-slot relief centered at origin
module axle_dropout(w = 64, h = 52, t = 14, axle_d = AXLE_M12_D) {
    difference() {
        rotate([90, 0, 0])
            rounded_box([w, h, t], r = 12, segs = 3);
        rotate([90, 0, 0])
            cylinder(d = axle_d, h = t + 4, center = true, $fn = FN_LOW);
        // Anti-rotation slot opening downward for easy wheel removal
        translate([0, 0, -h * 0.25])
            cube([axle_d, t + 4, h * 0.55], center = true);
    }
}

// Bottom bracket shell oriented along Y axis at `pos`
module bb_shell(pos, width = 136, od = 64, id = 38) {
    translate(pos)
        rotate([90, 0, 0])
            difference() {
                cylinder(d = od, h = width, center = true, $fn = FN_MED);
                cylinder(d = id, h = width + 4, center = true, $fn = FN_MED);
            }
}

// Steering headtube between upper & lower bearing cup coordinates
module headtube(p_top, p_bot, od = 56, id = 36) {
    v = v_sub(p_top, p_bot);
    h = v_len(v);
    mid = v_lerp(p_bot, p_top, 0.5);
    ax = v_cross([0, 0, 1], v_norm(v));
    ang = acos(max(-1, min(1, v_dot([0, 0, 1], v_norm(v)))));
    translate(mid)
        rotate(a = ang, v = (v_len(ax) > 1e-5 ? ax : [1, 0, 0]))
            difference() {
                union() {
                    cylinder(d = od, h = h, center = true, $fn = FN_MED);
                    for (sz = [-1, 1])
                        translate([0, 0, sz * (h / 2 - 6)])
                            cylinder(d = od + 8, h = 12, center = true, $fn = FN_MED);
                }
                cylinder(d = id, h = h + 4, center = true, $fn = FN_MED);
            }
}

// Side kickstand reaching cleanly down to Z = 0 floor plane
module side_kickstand(p_mount, p_foot) {
    tube_between(p_mount, [p_foot[0], p_foot[1], p_foot[2] + 6], r = 11);
    translate([p_foot[0], p_foot[1], 5])
        rounded_box([48, 36, 10], r = 6, segs = 2);
}
