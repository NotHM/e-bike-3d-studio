// =============================================================================
// ebike_scad/hardware/billet_plates.scad — CNC Pocket Plates, Dropouts & Trusses
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// =============================================================================

include <../core/config.scad>
use <../core/sweep_loft.scad>

// @module eb_cnc_pocket_plate
// @summary Double-sided CNC billet plate with rounded endmill-filleted lightening pockets.
// @param outer_poly 2D polygon points [[x, y], ...] defining plate perimeter.
// @param pockets List of 2D pocket polygons (each filleted internally by fillet_r).
// @param bolt_holes List of [x, y, d] through-hole specs.
// @param thick Overall plate thickness along Z (mm).
// @param web_thick Center structural web thickness between pockets (mm, asserted >= EB_MIN_WALL).
// @param fillet_r Internal CNC endmill corner radius (mm).
module eb_cnc_pocket_plate(
    outer_poly,
    pockets    = [],
    bolt_holes = [],
    thick      = 22,
    web_thick  = 5,
    fillet_r   = 3
) {
    eb_assert_wall(web_thick, "eb_cnc_pocket_plate web_thick");
    fn = eb_fn("low");
    fr = max(0, fillet_r);

    eb_color("billet")
    difference() {
        linear_extrude(height = thick, center = true)
            polygon(outer_poly);

        // Symmetric recessed pockets on both +Z and -Z faces with rounded endmill corners
        if (len(pockets) > 0 && thick > web_thick + 0.4) {
            pocket_d = (thick - web_thick) / 2;
            for (sz = [-1, 1]) {
                translate([0, 0, sz * (web_thick / 2 + pocket_d / 2 + 0.2)])
                    linear_extrude(height = pocket_d + 0.6, center = true)
                        for (p = pockets) {
                            if (fr > 0.05) {
                                offset(r = fr, $fn = 12)
                                    offset(r = -fr, $fn = 12)
                                        polygon(p);
                            } else {
                                polygon(p);
                            }
                        }
            }
        }

        // Through bolt/pivot holes
        for (h = bolt_holes) {
            translate([h[0], h[1], 0])
                cylinder(d = h[2], h = thick + 4, center = true, $fn = fn);
        }
    }
}

// @module eb_axle_dropout
// @summary Forged axle dropout block in XZ plane (thickness t along Y) with downward wheel slot.
// @param w Dropout width along X (mm).
// @param h Dropout height along Z (mm).
// @param t Thickness along Y (mm).
// @param axle_d Axle clearance bore / slot width (mm).
module eb_axle_dropout(w = 64, h = 52, t = 14, axle_d = 12.2) {
    fn = eb_fn("low");

    eb_color("billet")
    difference() {
        rotate([90, 0, 0])
            eb_rounded_box([w, h, t], r = 12, segs = 3);
        rotate([90, 0, 0])
            cylinder(d = axle_d, h = t + 4, center = true, $fn = fn);
        // Anti-rotation downward wheel entry slot
        translate([0, 0, -h * 0.25])
            cube([axle_d, t + 4, h * 0.56], center = true);
    }
}

// @module eb_torque_arm
// @summary Slotted billet anti-rotation torque arm plate centered at axle bore [0, 0, 0].
// @param arm_len Arm reach along +X (mm).
// @param thick Plate thickness along Z (mm).
// @param axle_flat_w Anti-rotation flat-to-flat slot width (mm).
// @param axle_d Axle bore major diameter (mm).
module eb_torque_arm(arm_len = 56, thick = 8, axle_flat_w = 10.2, axle_d = 14.2) {
    fn = eb_fn("low");

    eb_color("steel")
    difference() {
        union() {
            cylinder(d = 30, h = thick, center = true, $fn = fn);
            translate([arm_len / 2, 0, 0])
                eb_rounded_box([arm_len, 18, thick], r = 4, segs = 2);
        }
        // D-flatted anti-rotation axle cutout
        intersection() {
            cylinder(d = axle_d, h = thick + 4, center = true, $fn = fn);
            cube([axle_d + 4, axle_flat_w, thick + 4], center = true);
        }
        // Pinch bolt hole at arm tip
        translate([arm_len - 10, 0, 0])
            cylinder(d = 6.4, h = thick + 4, center = true, $fn = 12);
    }
}

// @module eb_truss_plate_xz
// @summary Laser-cut gusset / truss plate in XZ plane (extruded along Y, centered at Y = 0).
// @param outer_pts 2D polygon vertices [[x, z], ...].
// @param holes List of 2D cutout polygon vertex lists.
// @param thick_y Plate thickness along Y (mm).
module eb_truss_plate_xz(outer_pts, holes = [], thick_y = 8) {
    eb_color("billet")
    rotate([90, 0, 0])
        linear_extrude(height = thick_y, center = true)
            difference() {
                polygon(outer_pts);
                for (h = holes) polygon(h);
            }
}

// @module eb_truss_plate_xy
// @summary Laser-cut gusset / truss plate in XY plane (extruded along Z, centered at Z = 0).
// @param outer_pts 2D polygon vertices [[x, y], ...].
// @param holes List of 2D cutout polygon vertex lists.
// @param thick_z Plate thickness along Z (mm).
module eb_truss_plate_xy(outer_pts, holes = [], thick_z = 8) {
    eb_color("billet")
    linear_extrude(height = thick_z, center = true)
        difference() {
            polygon(outer_pts);
            for (h = holes) polygon(h);
        }
}
