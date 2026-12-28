include <params.scad>
module part_m09_caliper() {
    translate([-945, 82, 415])
        rotate([0, 20, 0]) {
            hydraulic_caliper(w = 55, h = 88, d = 44);
            // Orange anodized caliper accent plate, pad retaining pins & bleed nipple
            color([0.97, 0.45, 0.09])
            cube([15, 48, 45], center = true);
            color([0.82, 0.86, 0.90]) {
                for (sz = [-22, 22])
                    translate([0, 22, sz]) rotate([-90, 0, 0]) shcs_bolt(d = 5, shank_len = 14);
                translate([-14, 0, 48]) cylinder(d = 8, h = 14, center = true, $fn = 10);
            }
        }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_caliper();
