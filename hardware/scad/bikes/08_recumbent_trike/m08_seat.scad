include <params.scad>
TWO_SEATER = is_undef(TWO_SEATER) ? 0 : TWO_SEATER;

module part_m08_seat() {
    if (TWO_SEATER > 0) {
        // 2P Extended rear tandem carrier struts (widened to ±112mm at rear dropouts, clear of 26" wheel & side battery)
        color([0.16, 0.18, 0.22]) {
            tube_between([-200, -90, 295], [-200, 90, 295], r = 11);
            for (s = [-1, 1]) {
                tube_between([-200, s * 90, 295], [-200, s * 90, 445], r = 11);
                tube_between([-780, s * 112, 330], [-780, s * 112, 742], r = 11);
                tube_between([-780, s * 112, 742], [-780, s * 90, 742], r = 11);
                tube_between([-420, s * 55, 560], [-720, s * 90, 742], r = 11);
                tube_between([-420, s * 55, 560], [-480, s * 90, 742], r = 11);
                tube_between([-500, s * 86, 336], [-500, s * 135, 340], r = 11);
            }
        }
    } else {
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
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m08_seat();
