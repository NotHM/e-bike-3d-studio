// w00_anode.scad — Rim-Wall Si/C Structural Anode Ring w/ 24 Axial Grooves & Copper Trim
include <params.scad>

module subpart_w00_anode() {
    apply_cutaway()
    translate([0, -EXPLODE * 75, 0])
    rotate([90, 0, 0]) {
        // Si/C structural composite anode body with 24 axial cooling/busbar grooves
        color([0.96, 0.62, 0.04])
        difference() {
            linear_extrude(height = W00_HW * 1.46, center = true)
                difference() {
                    circle(r = W00_ANODE_OUT, $fn = FN_FINE);
                    circle(r = W00_ANODE_IN,  $fn = FN_FINE);
                }
            if (LOD == 0) {
                for (i = [0 : 23]) {
                    a = i * 15;
                    rotate([0, 0, a])
                        translate([W00_ANODE_IN + 1.5, 0, 0])
                            cube([3.2, 4.2, W00_HW * 1.52], center = true);
                }
            }
        }
        // Dual copper collector trim rings seated along both axial faces
        color([0.92, 0.49, 0.22])
        for (sz = [-1, 1]) {
            translate([0, 0, sz * W00_HW * 0.73])
                rotate_extrude($fn = FN_FINE)
                    translate([(W00_ANODE_IN + W00_ANODE_OUT) / 2, 0, 0])
                        circle(r = 2.2, $fn = 10);
        }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_anode();
