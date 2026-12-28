include <params.scad>
module part_m05_fork() {
    dual_crown_fork([355, 92, 960], [355, -92, 960], [580, 92, 280], [580, -92, 280],
                    upper_r = 22, lower_r = 24, caliper_pos = [510, 72, 345]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_fork();
