include <params.scad>
module part_m09_brake_disc() {
    n_pts = 120;
    // 24-lobe wavy outer radius 238 + 5 = 243mm (cleanly inside 246.5mm rim bore!)
    outer_pts = [
        for (i = [0 : n_pts - 1])
            let(a = i * 360 / n_pts, r = 238 + 5 * sin(a * 24))
            [r * cos(a), r * sin(a)]
    ];
    inner_pts = [
        for (i = [0 : n_pts - 1])
            let(a = i * 360 / n_pts, r = 204 + 4 * cos(a * 24))
            [r * cos(a), r * sin(a)]
    ];
    translate([M09_REAR_CENTER[0], 82, M09_REAR_CENTER[2]]) {
        rotate([90, 0, 0]) {
            color([0.74, 0.77, 0.82])
            linear_extrude(height = 6, center = true)
                difference() {
                    polygon(outer_pts);
                    polygon(inner_pts);
                    for (i = [0 : 23]) {
                        a = i * 15;
                        translate([220 * cos(a), 220 * sin(a)])
                            circle(r = 5.5, $fn = 10);
                    }
                }
            // 12 floating stainless carrier bobbins on wave lobe peaks (R = 240.5 +- 4 => 244.5mm < 245.97mm 48-gon bore chord, h = 8mm clearing 86.6mm LED ring)
            color([0.78, 0.82, 0.88])
            for (i = [0 : 11]) {
                a = i * 30 + 3.75;
                translate([240.5 * cos(a), 240.5 * sin(a), 0])
                    cylinder(d = 8, h = 8, center = true, $fn = 12);
            }
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_brake_disc();
