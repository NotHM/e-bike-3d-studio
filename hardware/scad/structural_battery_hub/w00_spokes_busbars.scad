// w00_spokes_busbars.scad — 6 Twin-Rib CFRP Spokes & Recessed Copper Power Busbars
include <params.scad>

module subpart_w00_spokes_busbars() {
    spoke_len = (W00_CATH_IN + 6) - (W00_HUB_OUTER_R - 5);
    spoke_mid = (W00_HUB_OUTER_R + W00_CATH_IN) * 0.5;

    rotate([90, 0, 0]) {
        // Center CF spider tie ring
        color([0.14, 0.16, 0.20])
        linear_extrude(height = 22, center = true)
            difference() {
                circle(r = W00_HUB_OUTER_R + 4, $fn = FN_MED);
                circle(r = W00_HUB_OUTER_R - 4, $fn = FN_MED);
            }

        for (i = [0 : 5]) {
            rotate([0, 0, i * 60]) {
                // Twin beveled carbon-fiber structural spoke ribs
                color([0.14, 0.16, 0.20])
                for (lat = [-11.5, 11.5]) {
                    translate([spoke_mid, lat, 0])
                        rounded_box([spoke_len, 9.5, 17], r = 2.5, segs = 2);
                }
                // Embedded high-current copper radial power busbar + terminal clamp collars
                color([0.92, 0.49, 0.22]) {
                    translate([spoke_mid, 0, 0])
                        cube([spoke_len, 5.8, 19.5], center = true);
                    for (rx = [W00_HUB_OUTER_R + 10, W00_CATH_IN - 12]) {
                        translate([rx, 0, 0])
                            rounded_box([10, 12, 22], r = 2, segs = 2);
                    }
                }
            }
        }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_spokes_busbars();
