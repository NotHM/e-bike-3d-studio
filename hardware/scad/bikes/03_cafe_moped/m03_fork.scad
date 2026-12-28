include <params.scad>
module part_m03_fork() {
    dual_crown_fork([390, 96, 980], [390, -96, 980], [620, 96, 330], [620, -96, 330],
                    upper_r = 18, lower_r = 22, caliper_pos = [545, 72, 405]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_fork();
