include <params.scad>
module part_m02_rear_wheel() {
    translate(M02_REAR_AXLE) {
        structural_battery_hub_wheel(
            outer_r     = 320,
            tube_r      = 72,
            tread_style = "street",
            disc_side   = 1,
            disc_r      = 105,
            explode     = EXPLODE
        );
        // Slotted billet torque arm plates on both dropouts
        for (s = [-1, 1]) {
            translate([0, s * 96, 0])
                rotate([90, 0, 0])
                    torque_arm_plate(arm_len = 52, thick = 7.5);
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_rear_wheel();
