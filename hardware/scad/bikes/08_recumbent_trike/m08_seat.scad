include <params.scad>
module part_m08_seat() {
    seat_recumbent_mesh();
    // Padded adjustable headrest & twin quick-release folding lock pins
    color([0.16, 0.18, 0.22]) {
        translate([-472, 0, 790]) rotate([0, -28, 0]) chamfered_box([52, 165, 92], bevel = 8, r = 18);
        for (s = [-1, 1]) {
            tube_between([-445, s * 48, 725], [-465, s * 48, 775], r = 8);
            // Quick-release folding latch pin & knob at seat-stay junction
            color([0.92, 0.35, 0.12])
            translate([-420, s * 68, 560]) rotate([90, 0, 0]) cylinder(d = 22, h = 16, center = true, $fn = FN_LOW);
        }
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m08_seat();
