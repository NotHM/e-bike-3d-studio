include <params.scad>
module part_m09_stator() {
    translate(M09_REAR_CENTER) {
        rotate([90, 0, 0]) {
            // Inner structural stator ring (R = 156..186mm, h = 124mm)
            linear_extrude(height = 124, center = true)
                difference() {
                    circle(r = 186, $fn = FN_FINE);
                    circle(r = 156, $fn = FN_FINE);
                }
            // 48 radial inner bore passive cooling fins (R = 142..160mm)
            color([0.78, 0.82, 0.88])
            cooling_fin_ring(r_in = 142, r_out = 160, h = 118, n_fins = 48, fin_w = 4.5);
            // 36 laminated silicon-steel stator poles + copper winding blocks (outer shoe R = 220mm)
            for (i = [0 : 35])
                rotate([0, 0, i * 10]) {
                    color([0.45, 0.48, 0.54]) translate([201, 0, 0]) cube([32, 12, 92], center = true);
                    color([0.85, 0.47, 0.21]) translate([200, 0, 0]) cube([22, 20, 104], center = true);
                    color([0.45, 0.48, 0.54]) translate([217, 0, 0]) cube([6, 24, 92], center = true);
                }
            // Forward terminal junction block (outer X = 218mm <= 224mm, corner R = 220.2mm clearing 224.5mm magnet airgap, axial +-53mm clearing bearing)
            color([0.24, 0.27, 0.33])
            translate([184, 0, 0]) rounded_box([68, 62, 106], r = 6, segs = 3);
            color([0.78, 0.82, 0.88])
            translate([146, 0, 0]) cube([16, 52, 96], center = true);
            // Potted phase-lead exit collar tucked inside stationary bore (R <= 180mm)
            color([0.96, 0.45, 0.09])
            translate([162, 0, 52])
                rotate([0, 90, 0])
                    julet_9pin_connector(od = 16, len = 30);
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_stator();
