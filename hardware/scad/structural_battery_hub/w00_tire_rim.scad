// w00_tire_rim.scad — Pneumatic Street Tire, Valve Stem & Double-Wall Rim Bed
include <params.scad>

module subpart_w00_tire_rim() {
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

        // CNC double-wall aluminum rim bed with valve stem bore
        color([0.16, 0.18, 0.22])
        difference() {
            rotate_extrude($fn = FN_FINE) {
                polygon([
                    [W00_RIM_OUTER_R + 3, -W00_HW],
                    [W00_RIM_INNER_R,     -W00_HW * 0.78],
                    [W00_RIM_INNER_R,      W00_HW * 0.78],
                    [W00_RIM_OUTER_R + 3,  W00_HW],
                    [W00_RIM_OUTER_R + 7,  W00_HW * 0.92],
                    [W00_RIM_OUTER_R - 3,  W00_HW * 0.65],
                    [W00_RIM_OUTER_R - 3, -W00_HW * 0.65],
                    [W00_RIM_OUTER_R + 7, -W00_HW * 0.92]
                ]);
            }
            // Presta/Schrader valve stem drilling at -Y_2D (bottom)
            translate([0, -W00_RIM_OUTER_R + 6, 0])
                rotate([90, 0, 0])
                    cylinder(d = 8.4, h = 42, center = true, $fn = 12);
        }

        // Brass valve stem & knurled cap
        color([0.85, 0.58, 0.14])
        translate([0, -(W00_CATH_IN - 6), 0])
            rotate([90, 0, 0]) {
                cylinder(d = 7.2, h = 18, center = true, $fn = 12);
                translate([0, 0, 10])
                    cylinder(d = 9.4, h = 7, center = true, $fn = 10);
            }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_tire_rim();
