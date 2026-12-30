include <params.scad>
module part_m09_rear_wheel() {
    translate(M09_REAR_CENTER) {
        apply_cutaway() {
            rotate([90, 0, 0]) {
                // Outer detachable CNC rim (exact inner bore R = 246.5mm -> 1.0mm slip fit over 245.5mm rotor, outer R = 264mm)
                color([0.14, 0.16, 0.20])
                linear_extrude(height = 185, center = true)
                    difference() {
                        circle(r = 264, $fn = FN_FINE);
                        circle(r = 246.5, $fn = FN_FINE);
                    }
                // 200/50R17 sport donut tire (R = 258..340mm)
                color([0.10, 0.10, 0.12])
                rotate_extrude($fn = FN_FINE) {
                    polygon([
                        [258, -95],
                        [285, -118],
                        [318, -112],
                        [336, -65],
                        [340,   0],
                        [336,  65],
                        [318, 112],
                        [285, 118],
                        [258,  95]
                    ]);
                }
                // 3-layer rim-wall structural battery bands & dual crimson COB LED halos (clear of 246.5mm bore!)
                for (sz = [-1, 1]) {
                    // Amber Si/C anode band (R = 255.5..262)
                    color([0.96, 0.62, 0.04])
                    translate([0, 0, sz * (94 + EXPLODE * 90)])
                        linear_extrude(height = 6.0, center = true)
                            difference() {
                                circle(r = 262, $fn = FN_FINE);
                                circle(r = 255.5, $fn = FN_FINE);
                            }
                    // Cyan solid-state electrolyte band (R = 250.5..255)
                    color([0.05, 0.65, 0.91])
                    translate([0, 0, sz * (94 + EXPLODE * 55)])
                        linear_extrude(height = 6.0, center = true)
                            difference() {
                                circle(r = 255.0, $fn = FN_FINE);
                                circle(r = 250.5, $fn = FN_FINE);
                            }
                    // Indigo CF cathode band (R = 246.5..250)
                    color([0.39, 0.40, 0.95])
                    translate([0, 0, sz * (94 + EXPLODE * 25)])
                        linear_extrude(height = 6.0, center = true)
                            difference() {
                                circle(r = 250.0, $fn = FN_FINE);
                                circle(r = 246.5, $fn = FN_FINE);
                            }
                    // Inner-rim crimson COB LED halo ring (R = 242.5)
                    color([0.96, 0.12, 0.20])
                    translate([0, 0, sz * (89 + EXPLODE * 125)])
                        rotate_extrude($fn = FN_FINE)
                            translate([242.5, 0, 0])
                                circle(r = 2.4, $fn = 12);
                }
            }
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_rear_wheel();
