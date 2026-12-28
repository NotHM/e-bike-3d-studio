// w00_brake_disc.scad — 200mm Cross-Drilled Floating Brake Rotor & 6 Carrier Bobbins
include <params.scad>

module subpart_w00_brake_disc() {
    translate([0, W00_DISC_Y + EXPLODE * 195, 0]) {
        color([0.74, 0.77, 0.82])
        disc_brake_rotor(radius = W00_DISC_R, thick = 4.0);
        // 6 CNC stainless floating carrier bobbins
        color([0.30, 0.34, 0.40])
        rotate([90, 0, 0])
        for (i = [0 : 5]) {
            a = i * 60;
            translate([W00_DISC_R * 0.64 * cos(a), W00_DISC_R * 0.64 * sin(a), 0])
                cylinder(d = 12.0, h = 6.2, center = true, $fn = 14);
        }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_brake_disc();
