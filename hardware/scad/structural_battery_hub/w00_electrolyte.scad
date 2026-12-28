// w00_electrolyte.scad — Solid-State Polymer Electrolyte Separator w/ Edge Flanges
include <params.scad>

module subpart_w00_electrolyte() {
    apply_cutaway()
    translate([0, -EXPLODE * 145, 0])
    rotate([90, 0, 0]) {
        color([0.05, 0.65, 0.91, 0.85])
        union() {
            // Core solid-state polymer separator annulus
            linear_extrude(height = W00_HW * 1.38, center = true)
                difference() {
                    circle(r = W00_ELEC_OUT, $fn = FN_FINE);
                    circle(r = W00_ELEC_IN,  $fn = FN_FINE);
                }
            // Dual edge isolation flanges preventing anode-to-cathode flashover
            for (sz = [-1, 1]) {
                translate([0, 0, sz * W00_HW * 0.67])
                    linear_extrude(height = 2.6, center = true)
                        difference() {
                            circle(r = W00_ELEC_OUT + 1.2, $fn = FN_FINE);
                            circle(r = W00_ELEC_IN  - 1.2, $fn = FN_FINE);
                        }
            }
        }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_electrolyte();
