include <params.scad>
module part_m09_caliper() {
    // Slotted 4-piston radial body at r = 218mm ([-200, +82, +86] relative to rearCenter => [-940, 82, 426]) straddling 6mm wave disc (7mm slot, zero rim bore overlap)
    translate([M09_REAR_CENTER[0] - 200, 82, M09_REAR_CENTER[2] + 86])
        rotate([0, -atan2(86, -200), 0]) {
            for (sy = [-1, 1]) {
                color([0.14, 0.16, 0.20])
                translate([-9.5, sy * 11, 0])
                    rounded_box([47, 15, 70], r = 4, segs = 2);
                // Orange anodized caliper accent plate (outside rotor slot)
                color([0.97, 0.45, 0.09])
                translate([-4, sy * 19.5, 0])
                    cube([15, 4, 44], center = true);
                // 4 opposed piston bosses & pad retaining bolts
                color([0.82, 0.86, 0.90])
                for (sz = [-17, 17]) {
                    translate([-4, sy * 19.5, sz])
                        rotate([90, 0, 0])
                            cylinder(d = 20, h = 4, center = true, $fn = 12);
                }
            }
            // Inner structural bridge joining both halves cleanly inside inner wave radius (< 199mm)
            color([0.14, 0.16, 0.20])
            translate([-27.5, 0, 0])
                rounded_box([11, 37, 64], r = 3, segs = 2);
            // Bleed nipple on inner bridge
            color([0.82, 0.86, 0.90])
            translate([-31, 0, 34]) cylinder(d = 7, h = 10, center = true, $fn = 10);
        }
    // Stator anchor stay (r <= 197mm, cleanly clear of 200mm inner wave edge)
    color([0.24, 0.27, 0.33])
    tube_between([M09_REAR_CENTER[0] - 156, 58, M09_REAR_CENTER[2] + 67],
                 [M09_REAR_CENTER[0] - 172, 80, M09_REAR_CENTER[2] + 74], r = 10);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_caliper();
