include <params.scad>
module part_m04_fork() {
    dual_crown_fork([340, 102, 1020], [340, -102, 1020], [640, 102, 340], [640, -102, 340],
                    upper_r = 22, lower_r = 16, caliper_pos = [562, 74, 420]);
    // CNC billet radial caliper bracket connecting widened left USD lower leg (y=+102) to outboard caliper half (y=+85)
    tube_between([604, 102, 420], [572, 85, 420], r = 6.5);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_fork();
