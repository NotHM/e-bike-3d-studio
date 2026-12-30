include <params.scad>

// All-Battery Structural Front Wheel: 2.2x thicker 3-layer rim battery stack + enlarged 28-cell pure battery hub (zero motor)
module part_m02_front_wheel() {
    translate(M02_FRONT_AXLE)
        structural_battery_hub_wheel(
            outer_r      = 330,
            tube_r       = 72,
            tread_style  = "street",
            disc_side    = 1,
            disc_r       = 125,
            explode      = EXPLODE,
            battery_only = true
        );
}

if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_front_wheel();
