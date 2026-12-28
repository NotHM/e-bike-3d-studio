include <params.scad>
module part_m04_fork() {
    dual_crown_fork([340, 90, 1020], [340, -90, 1020], [640, 90, 340], [640, -90, 340],
                    upper_r = 22, lower_r = 16, caliper_pos = [565, 70, 412]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m04_fork();
