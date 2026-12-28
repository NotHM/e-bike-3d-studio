include <params.scad>
module part_m09_rear_wheel() {
    translate(M09_REAR_CENTER) {
        apply_cutaway() {
            hubless_rim_and_tire();
            // 3-layer rim-wall structural battery bands & dual crimson COB LED halos (clear of hollow bore!)
            rotate([90, 0, 0]) {
                for (sz = [-1, 1]) {
                    // Amber Si/C anode band (R = 255..262)
                    color([0.96, 0.62, 0.04])
                    translate([0, 0, sz * (94 + EXPLODE * 90)])
                        linear_extrude(height = 6.0, center = true)
                            difference() {
                                circle(r = 262, $fn = FN_FINE);
                                circle(r = 255, $fn = FN_FINE);
                            }
                    // Cyan solid-state electrolyte band (R = 250..254.5)
                    color([0.05, 0.65, 0.91])
                    translate([0, 0, sz * (94 + EXPLODE * 55)])
                        linear_extrude(height = 6.0, center = true)
                            difference() {
                                circle(r = 254.5, $fn = FN_FINE);
                                circle(r = 250.0, $fn = FN_FINE);
                            }
                    // Indigo CF cathode band (R = 245..249.5)
                    color([0.39, 0.40, 0.95])
                    translate([0, 0, sz * (94 + EXPLODE * 25)])
                        linear_extrude(height = 6.0, center = true)
                            difference() {
                                circle(r = 249.5, $fn = FN_FINE);
                                circle(r = 245.0, $fn = FN_FINE);
                            }
                    // Inner-rim crimson COB LED halo ring (R = 242)
                    color([0.96, 0.12, 0.20])
                    translate([0, 0, sz * (89 + EXPLODE * 125)])
                        rotate_extrude($fn = FN_FINE)
                            translate([242, 0, 0])
                                circle(r = 3.2, $fn = 12);
                }
            }
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_rear_wheel();
