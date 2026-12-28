include <params.scad>

module m02_batt_lid() {
    // Flat-printing hinged lid for battery pod (<= 220x220 mm, supports OFF!)
    hinged_compartment_lid(span_x = 172, width_y = 136, thick_z = 14, corner_r = 16, hinge_len = 72, with_snap = true, with_pull = true);
}

module m02_batt_clamps_and_ports() {
    // Lower cradle base tray + spine-gripping U-clamp jaws + keyswitch & charge bezel
    color([0.14, 0.16, 0.19])
    translate([-148, 0, 268]) chamfered_box([142, 134, 14], bevel = 3, r = 6);

    color([0.78, 0.82, 0.88])
    for (cx = [-190, -110]) {
        for (cy = [-33, 33]) {
            translate([cx, cy, 255]) cube([24, 10, 30], center = true);
        }
        translate([cx, 0, 246]) rotate([90, 0, 0]) cylinder(d = 8, h = 80, center = true, $fn = 12);
    }
    // Keyswitch barrel (-Y right) & charge port bezel (+Y left)
    color([0.85, 0.88, 0.92])
    translate([-90, -68, 542]) rotate([90, 0, 0]) cylinder(d = 16, h = 12, center = true, $fn = 14);
    color([0.22, 0.25, 0.30])
    translate([-90,  68, 542]) rotate([90, 0, 0]) cylinder(d = 16, h = 12, center = true, $fn = 14);
}

module part_m02_battery() {
    if (MODE == "print") {
        translate([86, 0, 14]) rotate([180, 0, 0]) m02_batt_lid();
    } else {
        apply_cutaway() {
            translate([-145, 0, 422]) {
                if (subpart_enabled("case"))
                    removable_battery_pack(size = [164, 132, 286], r = 24, with_handle = false, with_louvers = 3);
                if (subpart_enabled("lid"))
                    translate([-85, 0, 146])
                        rotate([0, 0, 180])
                            rotate([0, M02_LID_OPEN, 0])
                                m02_batt_lid();
            }
            if (subpart_enabled("clamps")) m02_batt_clamps_and_ports();
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_battery();
