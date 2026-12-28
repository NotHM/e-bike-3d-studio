include <params.scad>
module part_m09_bars() {
    translate([515, 0, 895]) rotate([90, 0, 0]) cylinder(d = 28, h = 720, center = true, $fn = FN_LOW);
    for (s = [-1, 1]) bar_grip_and_lever([515, s * 320, 895], side = s);
    cockpit_lcd([555, 0, 915], tilt_deg = 22, size = [42, 110, 68]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_bars();
