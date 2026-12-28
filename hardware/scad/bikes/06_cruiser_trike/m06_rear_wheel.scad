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
        // Heavy-duty slotted billet steel torque arms & dropout pinch bolts
        color([0.74, 0.78, 0.84])
        for (s = [-1, 1]) {
            translate([0, s * 98, 0])
                rotate([90, 0, 0]) {
                    torque_arm_plate(arm_len = 56, thick = 8.0);
                    translate([44, 0, s * 6]) shcs_bolt(d = 6, shank_len = 14);
                }
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m06_rear_wheel();
