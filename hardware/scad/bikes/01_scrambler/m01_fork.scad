include <params.scad>
module part_m01_fork() {
    dual_crown_fork([365, 92, 975], [365, -92, 975], [620, 92, 330], [620, -92, 330],
                    upper_r = 22, lower_r = 18, caliper_pos = [545, 72, 402]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m01_fork();
