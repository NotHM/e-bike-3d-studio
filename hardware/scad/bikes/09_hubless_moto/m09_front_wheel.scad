include <params.scad>
module part_m09_front_wheel() {
    translate(M09_FRONT_AXLE) {
        rotate([90, 0, 0]) {
            // 120/70-17 sport front tire (outer_r = 310mm, tube_r = 65mm -> major_r = 245mm)
            color([0.10, 0.10, 0.12])
            rotate_extrude($fn = FN_FINE)
                translate([245, 0, 0])
                    circle(r = 65, $fn = FN_LOW);
            // Cast alloy sport rim (major_r = 185mm, tube_r = 14mm)
            color([0.14, 0.16, 0.20])
            rotate_extrude($fn = FN_FINE)
                translate([185, 0, 0])
                    circle(r = 14, $fn = FN_LOW);
            // Split-5 twin cast Y-spokes
            color([0.24, 0.27, 0.33])
            for (i = [0 : 4]) {
                base_a = i * 72;
                for (off = [-5.73, 5.73])
                    rotate([0, 0, base_a + off])
                        translate([95, 0, 0])
                            rounded_box([180, 12, 18], r = 3, segs = 2);
            }
            // Front hub & hollow steel axle
            color([0.14, 0.16, 0.20])
            cylinder(r = 35, h = 165, center = true, $fn = FN_MED);
            color([0.65, 0.68, 0.72])
            cylinder(d = 24, h = 216, center = true, $fn = FN_LOW);
        }
        // Dual 290mm ventilated floating steel rotors at y = +-64mm (centered cleanly inside 6mm radial caliper slots)
        color([0.74, 0.77, 0.82])
        for (s = [-1, 1])
            translate([0, s * 64, 0])
                disc_brake_rotor(radius = 145, thick = 4.0);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_front_wheel();
