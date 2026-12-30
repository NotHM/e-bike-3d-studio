include <params.scad>
module part_m01_fork() {
    dual_crown_fork(
        [380,  M01_FORK_HALF_W, 1000], [380, -M01_FORK_HALF_W, 1000],
        [620,  M01_FORK_HALF_W,  330], [620, -M01_FORK_HALF_W,  330],
        upper_r = 16, lower_r = 22, has_caliper = false
    );
    // Raised tubular fork arch bridge (r = 379 mm, 49 mm over tire crown)
    tube_between(
        [M01_FORK_ARCH_POS[0], -M01_FORK_HALF_W, M01_FORK_ARCH_POS[2]],
        [M01_FORK_ARCH_POS[0],  M01_FORK_HALF_W, M01_FORK_ARCH_POS[2]],
        r = 11
    );
    // Downward CNC billet arch clevis ear anchoring front mudguard crown
    translate(M01_FORK_ARCH_POS)
        rotate([90, 0, 0])
            cylinder(r = 13, h = 32, center = true, $fn = FN_LOW);
    translate([497.6, 0, 682.0])
        rotate([0, -23.5, 0])
            cube([9, 28, 13], center = true);
    // Tangentially aligned front hydraulic brake caliper on outer rotor track (r = 99 mm, y = +74 mm)
    translate(M01_FRONT_CALIPER_POS)
        rotate([0, -45, 0])
            hydraulic_caliper();
    tube_between([592, M01_FORK_HALF_W, 408], [558, 85, 405], r = 7);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m01_fork();
