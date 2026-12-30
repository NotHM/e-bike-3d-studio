include <params.scad>
module part_m06_rear_wheel() {
    translate(M06_REAR_AXLE) {
        structural_battery_hub_wheel(
            outer_r     = 340,
            tube_r      = 60,
            tread_style = "street",
            disc_side   = 1,
            disc_r      = 110,
            explode     = EXPLODE
        );
        // Extended chromoly axle shaft, billet dropout spacers & outer locknuts spanning ±114mm dropouts
        color([0.65, 0.68, 0.72])
        rotate([90, 0, 0]) cylinder(d = 21, h = M06_REAR_DROPOUT_Y * 2 + 24, center = true, $fn = FN_LOW);
        for (s = [-1, 1]) {
            color([0.78, 0.82, 0.88])
            translate([0, s * 102, 0]) rotate([90, 0, 0]) cylinder(d = 28, h = 16, center = true, $fn = FN_LOW);
            color([0.85, 0.87, 0.90])
            translate([0, s * (M06_REAR_DROPOUT_Y + 10), 0]) rotate([90, 0, 0]) cylinder(d = 33, h = 10, center = true, $fn = 6);
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m06_rear_wheel();
