// w00_cathode.scad — CF Structural Cathode, Aluminum Collar & 6 Copper Collector Tabs
include <params.scad>

module subpart_w00_cathode() {
    apply_cutaway()
    translate([0, EXPLODE * 70, 0])
    rotate([90, 0, 0]) {
        // Indigo-tinted carbon-fiber structural cathode ring
        color([0.39, 0.40, 0.95])
        linear_extrude(height = W00_HW * 1.46, center = true)
            difference() {
                circle(r = W00_CATH_OUT, $fn = FN_FINE);
                circle(r = W00_CATH_IN,  $fn = FN_FINE);
            }

        // Machined aluminum inner seating collar
        color([0.76, 0.80, 0.85])
        linear_extrude(height = W00_HW * 1.18, center = true)
            difference() {
                circle(r = W00_CATH_IN + 1.0, $fn = FN_FINE);
                circle(r = W00_CATH_IN - 2.0, $fn = FN_FINE);
            }

        // 6 radial copper collector tabs with M3 crimp bolt bosses
        color([0.92, 0.49, 0.22])
        for (i = [0 : 5]) {
            rotate([0, 0, i * 60])
                translate([W00_CATH_IN - 3.5, 0, 0])
                    difference() {
                        rounded_box([14, 14, W00_HW * 0.58], r = 2, segs = 2);
                        if (LOD == 0) {
                            translate([-2, 0, 0])
                                rotate([90, 0, 0])
                                    cylinder(d = M3_CLEAR_D, h = 18, center = true, $fn = 10);
                        }
                    }
        }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_cathode();
