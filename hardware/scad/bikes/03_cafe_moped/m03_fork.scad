include <params.scad>
module part_m03_fork() {
    // Widened ±104mm stance (clears 136mm-wide front mudguard cleanly); caliper at y=+74mm on r=0.90*disc_r track
    dual_crown_fork([390, 104, 980], [390, -104, 980], [620, 104, 330], [620, -104, 330],
                    upper_r = 18, lower_r = 22, caliper_pos = [557, 74, 400]);
    // Billet post-mount caliper bracket bridging left lower slider to outer caliper body
    tube_between([592, 102, 400], [562, 84, 400], r = 7.5);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_fork();
