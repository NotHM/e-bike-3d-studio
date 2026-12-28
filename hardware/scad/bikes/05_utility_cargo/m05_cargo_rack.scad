include <params.scad>
module part_m05_cargo_rack() {
    // Slotted rear utility cargo deck
    translate([-725, 0, 705])
        truss_plate_xy(
            rounded_rect_2d(270, 224, 18, 3),
            [
                slot_2d(-70, -55, 64, 18), slot_2d(70, -55, 64, 18),
                slot_2d(-70,   0, 64, 18), slot_2d(70,   0, 64, 18),
                slot_2d(-70,  55, 64, 18), slot_2d(70,  55, 64, 18)
            ],
            thick_z = 12
        );
    for (sy = [-95, 95])
        tube_between([-545, sy, 620], [-780, sy, 705], r = 10);
    // Rear mudguard
    fender_arc(M05_REAR_AXLE[0], M05_REAR_AXLE[2], 308, 148, 40, 165);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_cargo_rack();
