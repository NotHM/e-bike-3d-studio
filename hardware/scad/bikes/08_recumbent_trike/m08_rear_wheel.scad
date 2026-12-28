include <params.scad>
module part_m08_rear_wheel() {
    translate(M08_REAR_AXLE) {
        structural_battery_hub_wheel(
            outer_r     = 330,
            tube_r      = 32,
            tread_style = "street",
            disc_side   = 1,
            disc_r      = 95,
            explode     = EXPLODE
        );
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m08_rear_wheel();
