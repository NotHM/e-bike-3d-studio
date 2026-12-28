include <params.scad>
module m03_pod_housing() {
    hollow_storage_housing(size = [190, 128, 42], wall = 4.0, floor_t = 4.0, corner_r = 14, dividers_x = [10]);
    translate([95, 0, 21]) hinge_knuckle_pair(total_len = 66, knuckle_od = 10, pin_d = 4.0, role = "housing");
}
module part_m03_phone_pod() {
    if (MODE == "print") {
        translate([0, 0, 21]) m03_pod_housing();
    } else {
        translate([135, 0, 895]) rotate([0, 13, 0]) {
            m03_pod_housing();
            translate([95, 0, 21])
                rotate([0, M03_LID_OPEN, 0])
                    hinged_compartment_lid(span_x = 192, width_y = 130, thick_z = 8.0, corner_r = 14, hinge_len = 66);
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_phone_pod();
