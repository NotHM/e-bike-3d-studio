// w00_stator_coils.scad — 18-Tooth Laminated Silicon-Steel Stator Core & 18 Copper Bobbins
include <params.scad>

module subpart_w00_stator_coils() {
    stator_h = W00_HW * 0.92;
    core_in  = 11.2;
    core_out = W00_STATOR_R * 0.72;
    tooth_r  = W00_STATOR_R * 0.98;

    rotate([90, 0, 0]) {
        // Laminated 18-tooth silicon-steel stator core with axle keyway slot
        color([0.30, 0.35, 0.42])
        difference() {
            union() {
                // Inner back-iron hub & cooling cutouts
                linear_extrude(height = stator_h, center = true)
                    difference() {
                        circle(r = core_out, $fn = FN_FINE);
                        circle(r = core_in,  $fn = FN_MED);
                        for (k = [0 : 5]) {
                            a = k * 60;
                            translate([(core_in + core_out) * 0.52 * cos(a), (core_in + core_out) * 0.52 * sin(a)])
                                circle(d = 6.2, $fn = 12);
                        }
                    }
                // 18 radial T-shaped stator teeth
                for (i = [0 : 17]) {
                    rotate([0, 0, i * 20]) {
                        translate([(core_out + tooth_r) * 0.48, 0, 0])
                            cube([tooth_r - core_out, 4.4, stator_h], center = true);
                        // Flared T-tooth shoe facing air gap
                        translate([tooth_r - 1.5, 0, 0])
                            cube([2.6, 10.2, stator_h], center = true);
                    }
                }
            }
            // Anti-rotation keyway groove on axle bore
            translate([core_in, 0, 0])
                cube([4.0, 4.2, stator_h + 4], center = true);
        }

        // 18 individual 3-phase copper bobbin windings + end-turn tie rings
        color([0.86, 0.46, 0.20]) {
            for (i = [0 : 17]) {
                rotate([0, 0, i * 20])
                    translate([(core_out + tooth_r) * 0.48, 0, 0])
                        rounded_box([tooth_r - core_out - 4.2, 8.6, stator_h - 3.0], r = 2.0, segs = 2);
            }
            for (sz = [-1, 1]) {
                translate([0, 0, sz * (stator_h / 2 - 1.5)])
                    rotate_extrude($fn = FN_MED)
                        translate([(core_out + tooth_r) * 0.48, 0, 0])
                            circle(r = 2.2, $fn = 8);
            }
        }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_stator_coils();
