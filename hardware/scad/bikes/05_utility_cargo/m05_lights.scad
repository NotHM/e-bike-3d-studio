include <params.scad>
module part_m05_lights() {
    // Frame-mounted front rack nose integrated twin-projector LED headlamp shroud
    translate([896, 0, 728]) chamfered_box([68, 194, 56], bevel = 5, r = 14);
    translate([926, 0, 728]) chamfered_box([16, 174, 44], bevel = 2, r = 10);
    // Flush rear rack LED tail/brake bar & tucked neutral tag bracket
    translate([-946, 0, 718]) chamfered_box([24, 196, 32], bevel = 3, r = 8);
    for (sy = [-42, 42])
        tube_between([-938, sy, 712], [-945, sy, 648], r = 6);
    translate([-954, 0, 608]) rotate([0, 13.8, 0]) rounded_box([8, 136, 95], r = 3, segs = 2);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_lights();
