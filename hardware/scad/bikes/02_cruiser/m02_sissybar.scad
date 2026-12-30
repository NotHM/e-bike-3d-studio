include <params.scad>

// Fold-Down Handlebar-Height (z = 1340 mm) Chopper Sissy Bar Backrest with CNC Billet Hinges & 32 3D MOLLE Loops
// Driven cleanly by OPEN_RATIO (0 = upright handlebar height, 1 = folded 96 deg forward into flat MOLLE cargo deck)
module part_m02_sissybar() {
    fold_z = 815;

    // Stationary under-seat truss & CNC billet folding hinge clevises w/ red quick-release lock pins
    for (s = [-1, 1]) {
        tube_between([-640, s * 88, 696], [-1000, s * 92, 746], r = 11);
        tube_between([-1000, s * 92, 746], [-1000, s * 92, fold_z], r = 14);
        color([0.78, 0.82, 0.88])
            translate([-1000, s * 92, fold_z])
                chamfered_box([36, 32, 42], bevel = 3, r = 8, segs = 2);
        color([0.85, 0.14, 0.14])
            translate([-986, s * 118, fold_z - 18])
                rotate([90, 0, 0])
                    cylinder(r = 9, h = 22, center = true, $fn = FN_LOW);
        translate([-640, s * 88, 696]) rotate([90, 0, 0]) shcs_bolt(d = 6, shank_len = 14);
    }
    color([0.92, 0.94, 0.97])
        tube_between([-1000, -114, fold_z], [-1000, 114, fold_z], r = 8.5);

    // Folding backrest pivot group (+96 deg around +Y tilts +Z forward toward +X onto overhanging seat!)
    translate([-1000, 0, fold_z])
        rotate([0, 96 * OPEN_RATIO, 0])
            translate([1000, 0, -fold_z]) {
                // Tall tubular chopper uprights rising straight past MOLLE rack before arching to handlebar height (z = 1340 mm)
                curved_tube([
                    [-1000, -92, fold_z],
                    [-1045, -92, 960],
                    [-1092, -92, 1150],
                    [-1118, -90, 1265],
                    [-1132, -48, 1325],
                    [-1140,   0, 1340],
                    [-1132,  48, 1325],
                    [-1118,  90, 1265],
                    [-1092,  92, 1150],
                    [-1045,  92, 960],
                    [-1000,  92, fold_z]
                ], r = 13);

                // Horizontal tie bars
                for (hz = [850, 1040, 1240]) {
                    hx = -1000 - ((hz - fold_z) / (1340 - fold_z)) * 140;
                    tube_between([hx, -88, hz], [hx, 88, hz], r = 9);
                }

                // Coplanar raked backrest assembly (12.8 deg rearward tilt = -12.8 deg around +Y in OpenSCAD)
                translate([-1067, 0, 1048])
                    rotate([0, -12.8, 0]) {
                        // Front rider-facing diamond-quilted backrest cushion (+X)
                        color([0.14, 0.14, 0.16])
                            translate([22, 0, 0])
                                chamfered_box([36, 166, 420], bevel = 7, r = 16, segs = 3);
                        color([0.78, 0.12, 0.10])
                            translate([6, 0, 0])
                                chamfered_box([12, 174, 430], bevel = 3, r = 14, segs = 3);

                        // Rear laser-cut anodized gunmetal PALS/MOLLE slotted backplate (-X)
                        color([0.22, 0.25, 0.29])
                            translate([-6, 0, 0])
                                difference() {
                                    rounded_box([8, 168, 440], r = 4, segs = 2);
                                    for (r = [0 : 5])
                                        for (c = [0 : 3])
                                            translate([0, -58 + c * 38.7, -175 + r * 70])
                                                cube([14, 27, 22], center = true);
                                }

                        // 24 genuine 3D raised arched rear MOLLE webbing loops (6 rows x 4 loops) + crimson bar-tacks
                        for (r = [0 : 5]) {
                            rz = -175 + r * 70;
                            color([0.24, 0.26, 0.30])
                                translate([-11.5, 0, rz])
                                    cube([3, 168, 24], center = true);
                            color([0.12, 0.13, 0.15])
                                for (c = [0 : 3])
                                    translate([-19.5, -58 + c * 38.7, rz])
                                        cube([5, 31, 24], center = true);
                            color([0.78, 0.12, 0.10])
                                for (b = [0 : 4])
                                    translate([-15.5, -77.4 + b * 38.7, rz])
                                        cube([12, 5.5, 25], center = true);
                        }

                        // 8 side MOLLE webbing loops along left & right edges
                        for (s = [-1, 1]) {
                            y_edge = s * 94;
                            for (r = [0 : 3]) {
                                rz = -140 + r * 95;
                                color([0.12, 0.13, 0.15])
                                    translate([-6, y_edge + s * 9, rz])
                                        cube([26, 5, 26], center = true);
                                color([0.78, 0.12, 0.10])
                                    for (dz = [-15, 15])
                                        translate([-6, y_edge + s * 4, rz + dz])
                                            cube([22, 12, 10], center = true);
                            }
                        }
                    }
            }
}

if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_sissybar();
