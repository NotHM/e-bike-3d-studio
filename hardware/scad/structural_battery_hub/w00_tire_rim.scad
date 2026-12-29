// w00_tire_rim.scad — Pneumatic Street Tire, Centered Valve Stem & Sealed Box-Section CF Rim
include <params.scad>

module subpart_w00_tire_rim() {
    liner_r = W00_CATH_IN - 4.5;
    cheek_z = W00_HW * 0.96;

    apply_cutaway()
    rotate([90, 0, 0]) {
        // Multi-point revolved street tire carcass (exact outer radius W00_OUTER_R)
        color([0.10, 0.10, 0.12])
        rotate_extrude($fn = FN_FINE) {
            polygon([
                [W00_RIM_OUTER_R - 2, -W00_HW * 0.86],
                [W00_RIM_OUTER_R + (W00_CROWN_R - W00_RIM_OUTER_R) * 0.36, -W00_TIRE_HW * 0.96],
                [W00_RIM_OUTER_R + (W00_CROWN_R - W00_RIM_OUTER_R) * 0.74, -W00_TIRE_HW * 0.90],
                [W00_CROWN_R - W00_TUBE_R * 0.08, -W00_TIRE_HW * 0.50],
                [W00_CROWN_R, 0],
                [W00_CROWN_R - W00_TUBE_R * 0.08,  W00_TIRE_HW * 0.50],
                [W00_RIM_OUTER_R + (W00_CROWN_R - W00_RIM_OUTER_R) * 0.74,  W00_TIRE_HW * 0.90],
                [W00_RIM_OUTER_R + (W00_CROWN_R - W00_RIM_OUTER_R) * 0.36,  W00_TIRE_HW * 0.96],
                [W00_RIM_OUTER_R - 2,  W00_HW * 0.86]
            ]);
        }

        // Closed box-section monocoque CF rim sealing the rim-wall battery stack cavity
        color([0.16, 0.18, 0.22])
        difference() {
            rotate_extrude($fn = FN_FINE) {
                polygon([
                    [liner_r,             -cheek_z * 0.92],
                    [liner_r + 3.0,       -cheek_z],
                    [W00_RIM_OUTER_R + 3, -W00_HW],
                    [W00_RIM_OUTER_R + 7, -W00_HW * 0.92],
                    [W00_RIM_OUTER_R - 3, -W00_HW * 0.65],
                    [W00_RIM_OUTER_R - 3,  W00_HW * 0.65],
                    [W00_RIM_OUTER_R + 7,  W00_HW * 0.92],
                    [W00_RIM_OUTER_R + 3,  W00_HW],
                    [liner_r + 3.0,        cheek_z],
                    [liner_r,              cheek_z * 0.92]
                ]);
            }
            // Hollow internal battery cavity (exposed cleanly when CUTAWAY=1)
            rotate_extrude($fn = FN_FINE) {
                polygon([
                    [W00_CATH_IN - 0.5, -W00_HW * 0.78],
                    [W00_ANODE_OUT + 1, -W00_HW * 0.78],
                    [W00_ANODE_OUT + 1,  W00_HW * 0.78],
                    [W00_CATH_IN - 0.5,  W00_HW * 0.78]
                ]);
            }
            // Schrader valve stem bore centered at 270 deg (-Y_2D, 30 deg clear of 240/300 deg spokes)
            translate([0, -(liner_r + 12), 0])
                rotate([90, 0, 0])
                    cylinder(d = 8.4, h = 42, center = true, $fn = 12);
        }

        // Rubber grommet, brass valve stem & knurled cap centered midway between bottom spokes
        color([0.10, 0.11, 0.13])
        translate([0, -(liner_r - 1.5), 0])
            rotate([90, 0, 0])
                cylinder(d = 12.0, h = 5.0, center = true, $fn = 12);

        color([0.85, 0.58, 0.14])
        translate([0, -(liner_r - 11.0), 0])
            rotate([90, 0, 0]) {
                cylinder(d = 6.8, h = 18, center = true, $fn = 12);
                translate([0, 0, 10])
                    cylinder(d = 8.8, h = 6.5, center = true, $fn = 10);
            }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_tire_rim();
