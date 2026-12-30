include <params.scad>
module part_m09_cables() {
    for (dz = [-22, 0, 22])
        curved_tube([
            [-578, -48, 340 + dz], [-578, -126, 340 + dz],
            [-400, -132, 382 + dz], [-250, -105, 405 + dz],
            [-140, -75, 480 + dz]
        ], r = 11.5);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_cables();
