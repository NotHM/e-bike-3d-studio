include <params.scad>
module m04_pod_door() {
    hinged_compartment_lid(span_x = 160, width_y = 96, thick_z = 12, corner_r = 16, hinge_len = 52);
}
module part_m04_side_pod() {
    if (MODE == "print") {
        translate([80, 0, 12]) rotate([180, 0, 0]) m04_pod_door();
    } else {
        translate([-20, 0, 718]) chamfered_box([320, 182, 168], bevel = 24, r = 38);
        // Right side hinged access door
        translate([80, -92, 718])
            rotate([0, 0, -M04_DOOR_OPEN])
                rotate([90, 0, 0])
                    m04_pod_door();
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_side_pod();
