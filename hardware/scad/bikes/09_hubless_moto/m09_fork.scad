include <params.scad>
module part_m09_fork() {
    dual_crown_fork([525, 100, 840], [525, -100, 840], [790, 100, 310], [790, -100, 310],
                    upper_r = 26, lower_r = 19, caliper_pos = [705, 65, 395]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_fork();
