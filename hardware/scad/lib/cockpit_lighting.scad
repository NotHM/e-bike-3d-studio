// =============================================================================
// cockpit_lighting.scad — Handlebars, Stems, Displays, LED Head/Tail Lights,
//                         Beveled Mudguards & Slotted Cargo Racks
// =============================================================================

include <constants.scad>
include <frames_tubes.scad>

// Continuous extruded mudguard arc centered at [cx, 0, cz] in XZ plane (width along Y)
module fender_arc(cx, cz, radius, width, start_deg, end_deg, thick = 11) {
    r_in = radius - thick / 2;
    r_out = radius + thick / 2;
    segs = (LOD == 0) ? 28 : 16;
    pts = concat(
        [for (i = [0 : segs])
            let(a = start_deg + (end_deg - start_deg) * i / segs)
            [cx + r_out * cos(a), cz + r_out * sin(a)]],
        [for (i = [segs : -1 : 0])
            let(a = start_deg + (end_deg - start_deg) * i / segs)
            [cx + r_in * cos(a), cz + r_in * sin(a)]]
    );
    rotate([90, 0, 0])
        linear_extrude(height = width, center = true)
            polygon(pts);
}

// Knurled grip + brake lever mounted at bar end
module bar_grip_and_lever(pos, side = 1, grip_len = 128) {
    translate(pos)
        rotate([90, 0, 0])
            cylinder(r = 17, h = grip_len, center = true, $fn = FN_LOW);
    translate([pos[0] + 40, pos[1] - side * 78, pos[2] - 14])
        rotate([0, 0, -side * 14])
            rounded_box([40, 88, 10], r = 3, segs = 2);
}

// Round LED projector headlamp housing centered at `pos`, facing +X
module round_headlamp(pos, outer_r = 80, depth = 98) {
    translate(pos) {
        rotate([0, 90, 0])
            cylinder(r1 = outer_r * 0.80, r2 = outer_r, h = depth, center = true, $fn = FN_MED);
        translate([depth * 0.52, 0, 0])
            rotate([0, 90, 0])
                cylinder(r = outer_r * 0.90, h = 12, center = true, $fn = FN_MED);
    }
}

// Rectangular LED flood headlamp housing centered at `pos`, facing +X
module rect_headlamp(pos, size = [68, 130, 52]) {
    translate(pos)
        chamfered_box(size, bevel = 5, r = 9, segs = 3);
}

// Compact LCD/TFT cockpit display box angled toward rider (-X)
module cockpit_lcd(pos, tilt_deg = 22, size = [46, 98, 72]) {
    translate(pos)
        rotate([0, tilt_deg, 0])
            chamfered_box(size, bevel = 4, r = 8, segs = 3);
}

// Twin-buckle cylindrical stitched tool roll along Y axis
module tool_roll_bag(pos, radius = 66, length = 250) {
    translate(pos) {
        rotate([90, 0, 0])
            cylinder(r = radius, h = length, center = true, $fn = FN_MED);
        for (sy = [-length * 0.28, length * 0.28]) {
            translate([0, sy, 0])
                rotate([90, 0, 0])
                    rotate_extrude($fn = FN_MED)
                        translate([radius + 2, 0, 0])
                            circle(r = 6, $fn = 8);
        }
    }
}
