include <params.scad>
module part_m05_cargo_rack() {
    // Slotted rear utility cargo deck aligned with stretched rear axle
    translate([-815, 0, 682])
        truss_plate_xy(
            rounded_rect_2d(256, 190, 18, 3),
            [
                slot_2d(-68, -56, 44, 18), slot_2d(0, -56, 44, 18), slot_2d(68, -56, 44, 18),
                slot_2d(-68,   0, 44, 18), slot_2d(0,   0, 44, 18), slot_2d(68,   0, 44, 18),
                slot_2d(-68,  56, 44, 18), slot_2d(0,  56, 44, 18), slot_2d(68,  56, 44, 18)
            ],
            thick_z = 12
        );
    // Horizontal rack rails & chassis diagonal struts clear of rear wheel-well & shocks
    for (sy = [-95, 95]) {
        tube_between([-510, sy, 680], [-820, sy, 680], r = 9);
        tube_between([-480, sy, 645], [-790, sy, 676], r = 8);
    }
    // Side MOLLE pannier plates & rail standoffs
    for (s = [-1, 1]) {
        translate([-660, s * 132, 615])
            rotate([0, -4.6, 0])
                truss_plate_xz(
                    [[-100, -45], [110, -25], [95, 55], [-85, 45]],
                    [
                        slot_2d(-48, 14, 44, 16), slot_2d(16, 18, 44, 16),
                        slot_2d(68, 20, 30, 14), slot_2d(-44, -14, 40, 14),
                        slot_2d(22, -10, 44, 14)
                    ],
                    thick_y = 8
                );
        tube_between([-730, s * 95, 676], [-720, s * 132, 625], r = 7);
        tube_between([-570, s * 95, 676], [-580, s * 132, 625], r = 7);
    }
    // Front & rear mudguards (radius = 306 mm, width = 142 mm)
    fender_arc(M05_FRONT_AXLE[0], M05_FRONT_AXLE[2], M05_FENDER_R, M05_FENDER_W, 63, 151);
    fender_arc(M05_REAR_AXLE[0],  M05_REAR_AXLE[2],  M05_FENDER_R, M05_FENDER_W, 43, 166);
    // Outboard-bowed front & rear fender stays clearing tires, discs, and calipers
    for (s = [-1, 1]) {
        curved_tube([
            [580, s * M05_FORK_Y, 477],
            [548, s * 102, 532],
            [M05_FRONT_AXLE[0] + M05_FENDER_R * cos(118), s * 67, M05_FRONT_AXLE[2] + M05_FENDER_R * sin(118)]
        ], r = 6.5);
        curved_tube([
            [648, s * M05_FORK_Y, 309],
            [540, s * 112, 380],
            [455, s * 104, 435],
            [M05_FRONT_AXLE[0] + M05_FENDER_R * cos(144), s * 67, M05_FRONT_AXLE[2] + M05_FENDER_R * sin(144)]
        ], r = 6.5);
        curved_tube([
            [M05_REAR_AXLE[0], s * 114, M05_REAR_AXLE[2]],
            [M05_REAR_AXLE[0] - 110, s * 114, M05_REAR_AXLE[2] + 70],
            [M05_REAR_AXLE[0] - 200, s * 106, M05_REAR_AXLE[2] + 150],
            [M05_REAR_AXLE[0] + M05_FENDER_R * cos(140), s * 67, M05_REAR_AXLE[2] + M05_FENDER_R * sin(140)]
        ], r = 6.5);
        curved_tube([
            [-700, s * 95, 676],
            [-700, s * 96, 625],
            [M05_REAR_AXLE[0] + M05_FENDER_R * cos(105), s * 67, M05_REAR_AXLE[2] + M05_FENDER_R * sin(105)]
        ], r = 6.5);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_cargo_rack();
