include <params.scad>
module part_m09_cables() {
    for (dz = [-22, 0, 22])
        curved_tube([
            [-500, -55, 340 + dz], [-380, -95, 325 + dz],
            [-250, -110, 395 + dz], [-140, -75, 480 + dz]
        ], r = 11.5);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_cables();
