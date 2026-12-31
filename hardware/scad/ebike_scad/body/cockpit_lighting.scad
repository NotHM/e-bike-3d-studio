// =============================================================================
// ebike_scad/body/cockpit_lighting.scad — Handlebars, Grips, Displays, LED
//                                         Head/Tail Lights & Leather Tool Rolls
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Canonical frame: mm, +X forward, +Y left, +Z up.
// =============================================================================

include <../core/config.scad>
use <../core/math.scad>
use <../core/sweep_loft.scad>
use <../hardware/fasteners.scad>
use <../hardware/electrical_hardware.scad>

// @module eb_handlebars
// @summary Bishop-swept smooth handlebars centered at stem clamp [0, 0, 0] in 4 ergonomic styles.
// @param style "riser" | "ape" | "clipon" | "underseat".
// @param width Tip-to-tip handlebar width along Y (mm).
// @param rise Vertical rise from clamp centerline to grip height (mm).
// @param sweep_deg Rearward grip backsweep angle (deg).
// @param tube_r Standard grip tube outer radius (mm, ISO 22.2 mm OD -> 11.1 mm).
// @anchors clamp = [0, 0, 0], grip_l / grip_r at outer bar ends
// @print_ready false
module eb_handlebars(
    style     = "riser",
    width     = 660,
    rise      = 110,
    sweep_deg = 12,
    tube_r    = 11.1
) {
    hw   = width / 2;
    sw_x = -hw * 0.34 * sin(sweep_deg);
    fn_t = eb_fn("tube");
    fn_m = eb_fn("med");

    if (style == "clipon") {
        // Twin low-slung cafe/sport clip-on bars clamped around fork stanchions
        for (s = [-1, 1]) {
            collar_p = [0, s * max(82, hw * 0.32), 0];
            end_p    = [sw_x - 36, s * hw, -max(22, rise * 0.25)];
            eb_color("billet")
            translate(collar_p)
                cylinder(r = tube_r * 1.95, h = 28, center = true, $fn = fn_m);
            eb_color("dark_metal")
                eb_curved_tube(eb_catmull_rom([collar_p, eb_vlerp(collar_p, end_p, 0.5), end_p], segs_per_span = 4), r = tube_r, fn = fn_t);
            translate([16, s * (max(82, hw * 0.32) + 14), 0])
                rotate([0, 90, 0])
                    eb_bolt_shcs(size = "M6", shank_len = 12);
        }
    } else {
        // Center reinforced clamp sleeve (for riser/ape/underseat)
        eb_color("gunmetal")
        rotate([90, 0, 0])
            cylinder(r = tube_r * 1.32, h = (style == "underseat" ? 90 : 72), center = true, $fn = fn_m);

        pts = (style == "ape") ? [
            [sw_x - 56, -hw, rise],
            [sw_x - 16, -hw * 0.72, rise * 0.96],
            [ 10,       -hw * 0.52, rise * 0.45],
            [  0,       -hw * 0.22, 0],
            [  0,        hw * 0.22, 0],
            [ 10,        hw * 0.52, rise * 0.45],
            [sw_x - 16,  hw * 0.72, rise * 0.96],
            [sw_x - 56,  hw, rise]
        ] : (style == "underseat") ? [
            [ 110,      -hw, rise * 0.72],
            [  42,      -hw * 0.88, rise * 0.38],
            [   0,      -hw * 0.52, 0],
            [   0,       hw * 0.52, 0],
            [  42,       hw * 0.88, rise * 0.38],
            [ 110,       hw, rise * 0.72]
        ] : [
            // Default "riser"
            [sw_x,      -hw, rise],
            [sw_x * 0.3,-hw * 0.62, rise * 0.92],
            [  0,       -hw * 0.32, rise * 0.14],
            [  0,       -hw * 0.18, 0],
            [  0,        hw * 0.18, 0],
            [  0,        hw * 0.32, rise * 0.14],
            [sw_x * 0.3, hw * 0.62, rise * 0.92],
            [sw_x,       hw, rise]
        ];

        eb_color("dark_metal")
            eb_curved_tube(eb_catmull_rom(pts, segs_per_span = 5), r = tube_r, fn = fn_t);
    }
}

// @module eb_grip_lever
// @summary Ergonomic ribbed lock-on grip with anodized end caps, perch clamp & 2-finger CNC brake lever.
// @param pos Bar-end mounting center [x, y, z].
// @param side +1 for left side (+Y), -1 for right side (-Y).
// @param grip_len Rubber grip length along Y (mm).
// @anchors mount = pos
// @print_ready false
module eb_grip_lever(pos = [0, 0, 0], side = 1, grip_len = 128) {
    fn_l = eb_fn("low");
    fn_m = eb_fn("med");

    translate(pos) {
        // Textured rubber grip barrel + anodized lock-on collars
        eb_color("tire")
        rotate([90, 0, 0])
            cylinder(r = 16.5, h = grip_len, center = true, $fn = fn_m);
        eb_color("billet")
        for (sy = [-1, 1]) {
            translate([0, sy * (grip_len / 2 - 4), 0])
                rotate([90, 0, 0])
                    cylinder(r = 18.2, h = 8, center = true, $fn = fn_m);
        }
        eb_color("candy_red")
        translate([0, side * (grip_len / 2 + 2), 0])
            rotate([90, 0, 0])
                cylinder(r = 17.0, h = 4, center = true, $fn = fn_m);

        // Brake perch clamp collar inboard of grip
        eb_color("dark_metal")
        translate([0, -side * (grip_len / 2 + 16), 0])
            rotate([90, 0, 0])
                cylinder(r = 16.0, h = 22, center = true, $fn = fn_l);

        // Contoured CNC brake lever blade + pivot bolt
        eb_color("billet")
        translate([38, -side * (grip_len * 0.62), -10])
            rotate([0, 0, -side * 14])
                eb_chamfered_box([24, 92, 9], bevel = 2, r = 4, segs = 2);
        translate([22, -side * (grip_len / 2 + 14), 6])
            eb_bolt_shcs(size = "M5", shank_len = 12);
    }
}

// @module eb_cockpit_display
// @summary Compact waterproof TFT/LCD cockpit display angled toward rider (-X) with bezel, buttons & twin clamp legs.
// @param pos Center position [x, y, z].
// @param tilt_deg Backward viewing tilt angle around Y (deg).
// @param size [depth_x, width_y, height_z] outer housing dimensions (mm).
// @anchors mount_center = pos
// @print_ready false
module eb_cockpit_display(pos = [0, 0, 0], tilt_deg = 22, size = [46, 98, 72]) {
    sx = size[0];
    sy = size[1];
    sz = size[2];

    translate(pos)
    rotate([0, tilt_deg, 0]) {
        // Outer waterproof housing with recessed front screen cavity
        eb_color("cfrp")
        difference() {
            eb_chamfered_box([sx, sy, sz], bevel = 4, r = 8, segs = 3);
            translate([-sx / 2 + 1, 0, 2])
                eb_rounded_box([6, sy - 14, sz - 18], r = 4, segs = 2);
        }
        // Dark TFT glass face + subtle backlit status strip
        eb_color("anode")
        translate([-sx / 2 + 2.5, 0, 2])
            eb_rounded_box([3, sy - 16, sz - 20], r = 3, segs = 2);
        eb_color("electrolyte")
        translate([-sx / 2 + 1.0, 0, sz * 0.24])
            cube([1.2, sy * 0.56, 3.0], center = true);

        // Tactile silicone button pad along bottom rim
        eb_color("gunmetal")
        for (by = [-22, 0, 22]) {
            translate([-sx / 2, by, -sz * 0.36])
                rotate([0, 90, 0])
                    cylinder(d = 6.5, h = 4, center = true, $fn = 10);
        }

        // Twin handlebar clamp brackets underneath
        eb_color("dark_metal")
        for (by = [-sy * 0.28, sy * 0.28]) {
            translate([4, by, -sz / 2 - 12])
                eb_chamfered_box([18, 12, 26], bevel = 2, r = 3, segs = 2);
        }
    }
}

// @module eb_headlamp
// @summary Forward-facing LED headlamp assembly (+X) in "round", "rect" or "halo" styles.
// @param style "round" | "rect" | "halo".
// @param outer_r Outer bucket radius for "round" / "halo" (mm).
// @param depth Housing depth along X for "round" / "halo" (mm).
// @param size [depth_x, width_y, height_z] housing size for "rect" style (mm).
// @anchors mount_center = [0, 0, 0], lens_face = +X
// @print_ready false
module eb_headlamp(style = "round", outer_r = 80, depth = 98, size = [68, 130, 52]) {
    fn_m = eb_fn("med");

    if (style == "rect") {
        sx = size[0];
        sy = size[1];
        sz = size[2];
        eb_color("dark_metal")
        difference() {
            eb_chamfered_box([sx, sy, sz], bevel = 5, r = 9, segs = 3);
            translate([sx / 2 - 2, 0, 0])
                eb_rounded_box([8, sy - 14, sz - 12], r = 5, segs = 2);
        }
        // Twin recessed projector optics
        eb_color("ceramic")
        for (py = [-sy * 0.22, sy * 0.22]) {
            translate([sx / 2 - 4, py, 0])
                rotate([0, 90, 0])
                    cylinder(d = min(sz - 16, sy * 0.30), h = 4, center = true, $fn = fn_m);
        }
        // Rear cooling fins
        eb_color("gunmetal")
        for (fz = [-sz * 0.28, 0, sz * 0.28]) {
            translate([-sx / 2 - 2, 0, fz])
                eb_rounded_box([6, sy * 0.72, 4], r = 1, segs = 2);
        }
    } else {
        // "round" or "halo" projector bucket facing +X
        eb_color("dark_metal")
        rotate([0, 90, 0])
            cylinder(r1 = outer_r * 0.78, r2 = outer_r, h = depth, center = true, $fn = fn_m);

        // Chrome bezel ring around front face
        eb_color("chrome")
        translate([depth * 0.48, 0, 0])
        rotate([0, 90, 0])
        difference() {
            cylinder(r = outer_r + 3, h = 16, center = true, $fn = fn_m);
            cylinder(r = outer_r * 0.86, h = 20, center = true, $fn = fn_m);
        }

        // Recessed projector lens optic
        eb_color("ceramic")
        translate([depth * 0.45, 0, 0])
            rotate([0, 90, 0])
                cylinder(r = outer_r * 0.46, h = 6, center = true, $fn = fn_m);

        // Optional recessed LED halo DRL channel
        if (style == "halo") {
            translate([depth * 0.50, 0, 0])
                rotate([0, 90, 0])
                    eb_led_halo_channel(r = outer_r * 0.72, channel_w = 4.2, channel_h = 7.0, diffuser_r = 2.8);
        }

        // Side mounting ear bosses
        eb_color("billet")
        for (s = [-1, 1]) {
            translate([-depth * 0.08, s * (outer_r + 4), 0])
                rotate([90, 0, 0])
                    cylinder(d = 20, h = 10, center = true, $fn = eb_fn("low"));
        }
    }
}

// @module eb_taillight
// @summary Rearward-facing smoked LED taillight (-X) in "flush_fender" or "under_saddle" styles.
// @param style "flush_fender" | "under_saddle".
// @param width Lamp width along Y (mm).
// @param height Lamp height along Z (mm).
// @param depth Lamp depth along X (mm).
// @anchors mount_center = [0, 0, 0], lens_face = -X
// @print_ready true
module eb_taillight(style = "flush_fender", width = 88, height = 22, depth = 18) {
    if (style == "under_saddle") {
        // Compact angled billet pod with upper mounting ears
        eb_color("dark_metal")
            eb_chamfered_box([depth, width, height], bevel = 3, r = 6, segs = 2);
        eb_color("led_smoked")
        translate([-depth / 2 - 1, 0, 0])
            eb_rounded_box([4, width - 10, height - 6], r = 3, segs = 2);
        eb_color("billet")
        for (s = [-1, 1]) {
            translate([2, s * width * 0.30, height / 2 + 8])
                eb_chamfered_box([16, 10, 18], bevel = 1.5, r = 3, segs = 2);
        }
    } else {
        // Low-profile flush fender-mount strip bar
        eb_color("cfrp")
            eb_chamfered_box([depth, width, height], bevel = 2.5, r = 7, segs = 3);
        eb_color("led_smoked")
        translate([-depth / 2 - 0.8, 0, 0])
            eb_rounded_box([3.5, width - 12, height - 8], r = 3, segs = 2);
        for (s = [-1, 1]) {
            translate([depth / 2, s * width * 0.36, 0])
                rotate([0, 90, 0])
                    eb_bolt_button(size = "M4", shank_len = 8);
        }
    }
}

// @module eb_tool_roll
// @summary Cylindrical stitched leather tool roll oriented along Y with dual buckled straps.
// @param pos Center position [x, y, z].
// @param radius Outer bag radius (mm).
// @param length Overall bag length along Y (mm).
// @anchors center = pos
// @print_ready false
module eb_tool_roll(pos = [0, 0, 0], radius = 66, length = 250) {
    fn_m = eb_fn("med");

    translate(pos) {
        // Main leather barrel + stitched raised end rims
        eb_color("leather")
        rotate([90, 0, 0])
            cylinder(r = radius, h = length, center = true, $fn = fn_m);
        eb_color("dark_metal")
        for (sy = [-1, 1]) {
            translate([0, sy * (length / 2 - 4), 0])
                rotate([90, 0, 0])
                    cylinder(r = radius + 2.5, h = 8, center = true, $fn = fn_m);
        }

        // Dual wrap-around retention straps & brass roller buckles
        for (sy = [-length * 0.28, length * 0.28]) {
            eb_color("cfrp")
            translate([0, sy, 0])
                rotate([90, 0, 0])
                    rotate_extrude($fn = fn_m)
                        translate([radius + 2.2, 0, 0])
                            circle(r = 5.5, $fn = 8);
            eb_color("brass")
            translate([radius + 4, sy, 0])
                eb_chamfered_box([8, 16, 20], bevel = 1.2, r = 2.5, segs = 2);
            // Rear fork-mount strap tab (-X)
            eb_color("cfrp")
            translate([-radius - 6, sy, radius * 0.35])
                eb_rounded_box([14, 14, 24], r = 2, segs = 2);
        }
    }
}
