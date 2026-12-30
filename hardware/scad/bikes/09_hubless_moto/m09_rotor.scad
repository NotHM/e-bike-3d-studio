include <params.scad>
module part_m09_rotor() {
    translate(M09_REAR_CENTER) {
        rotate([90, 0, 0]) {
            // Back-iron rotor carrier (R = 236..245.5mm, exact 1.0mm slip fit inside 246.5mm rim bore) + bearing-side flange (R = 220..245.5mm, z = +54..+64 -> y_scad = -54..-64)
            color([0.45, 0.48, 0.54])
            rotate_extrude($fn = FN_FINE)
                polygon([
                    [236,  -57.5],
                    [245.5, -57.5],
                    [245.5,  64],
                    [220,    64],
                    [220,    54],
                    [236,    54]
                ]);
            // 48 alternating N/S neodymium arc magnets (R = 224.5..236.5mm, 4.2mm airgap to stator shoes)
            for (i = [0 : 47]) {
                color(i % 2 == 0 ? [0.86, 0.15, 0.15] : [0.15, 0.39, 0.92])
                rotate([0, 0, i * 7.5])
                    translate([230.5, 0, 0])
                        cube([12, 22, 98], center = true);
            }
            // 12 lateral rim-mounting fasteners at R = 239mm (cleanly outside 232mm bearing outer race)
            color([0.78, 0.82, 0.88])
            for (i = [0 : 11]) {
                a = i * 30;
                translate([239 * cos(a), 239 * sin(a), 64])
                    shcs_bolt(d = 5, shank_len = 12);
            }
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_rotor();
