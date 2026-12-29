// w00_spokes_busbars.scad — 6 Filleted Monocoque CFRP Aero Spokes & Internal Copper Busbars
include <params.scad>

module subpart_w00_spokes_busbars() {
    r0 = W00_HUB_OUTER_R - 4.0;
    r3 = W00_CATH_IN - 2.0;
    span = r3 - r0;
    r1 = r0 + span * 0.20;
    r2 = r3 - span * 0.18;
    spoke_mid = (r0 + r3) * 0.5;

    rotate([90, 0, 0]) {
        // Molded carbon-fiber hub-spider collar seamlessly joining all 6 spokes onto the hub barrel
        color([0.14, 0.16, 0.20])
        linear_extrude(height = 24, center = true)
            difference() {
                circle(r = W00_HUB_OUTER_R + 7.5, $fn = FN_MED);
                circle(r = W00_HUB_OUTER_R - 4.5, $fn = FN_MED);
            }

        for (i = [0 : 5]) {
            rotate([0, 0, i * 60]) {
                // Sculpted filleted tapered monocoque CF aero-blade spoke (axially clear of LED tracks!)
                color([0.14, 0.16, 0.20])
                linear_extrude(height = 21, center = true)
                    polygon([
                        [r0, -18.5],
                        [r0 + span * 0.08, -14.5],
                        [r1, -9.2],
                        [r2, -8.2],
                        [r3 - span * 0.07, -13.5],
                        [r3, -17.0],
                        [r3,  17.0],
                        [r3 - span * 0.07,  13.5],
                        [r2,  8.2],
                        [r1,  9.2],
                        [r0 + span * 0.08,  14.5],
                        [r0,  18.5]
                    ]);

                // Internal high-current copper radial power busbar enclosed inside CF spoke core
                color([0.92, 0.49, 0.22])
                translate([spoke_mid, 0, 0])
                    cube([span, 5.2, 10.5], center = true);
            }
        }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_spokes_busbars();
