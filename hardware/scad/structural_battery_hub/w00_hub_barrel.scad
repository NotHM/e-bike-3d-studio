// w00_hub_barrel.scad — Filament-Wound CF Rotor Hub Barrel w/ O-Ring Grooves & Bolt Bosses
include <params.scad>

module subpart_w00_hub_barrel() {
    apply_cutaway()
    rotate([90, 0, 0]) {
        color([0.14, 0.16, 0.20])
        difference() {
            union() {
                linear_extrude(height = W00_HW * 1.52, center = true)
                    difference() {
                        circle(r = W00_HUB_OUTER_R, $fn = FN_FINE);
                        circle(r = W00_HUB_INNER_R, $fn = FN_FINE);
                    }
                // 6 internal flange bolt bosses for endcap fasteners
                for (i = [0 : 5]) {
                    a = i * 60;
                    translate([W00_HUB_INNER_R * 0.96 * cos(a), W00_HUB_INNER_R * 0.96 * sin(a), 0])
                        cylinder(d = 8.5, h = W00_HW * 1.50, center = true, $fn = 12);
                }
            }
            // Dual O-ring seal grooves at left and right endcap seating lips
            if (LOD == 0) {
                for (sz = [-1, 1]) {
                    o_ring_groove_cut(
                        r_mid = (W00_HUB_INNER_R + W00_HUB_OUTER_R) / 2,
                        groove_w = 2.4,
                        groove_d = 1.6,
                        z_pos = sz * (W00_HW * 0.76)
                    );
                }
            }
            // M4 tapped endcap fastener bores
            for (i = [0 : 5]) {
                a = i * 60;
                translate([W00_HUB_INNER_R * 0.96 * cos(a), W00_HUB_INNER_R * 0.96 * sin(a), 0])
                    cylinder(d = 3.5, h = W00_HW * 1.60, center = true, $fn = 10);
            }
        }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_hub_barrel();
