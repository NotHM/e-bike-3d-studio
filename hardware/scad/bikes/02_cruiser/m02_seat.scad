include <params.scad>

// Extended overhanging diamond-quilted chopper saddle (hangs 80 mm past rear wheel above fender)
module part_m02_seat() {
    // Extended sculpted lofted saddle sweeping cleanly above rear fender (z=670) past rear wheel (x=-980) to x=-1060
    difference() {
        loft_rings([
            saddle_section_yz(-1060, 102, 740, 804, crown = 7,  n = (LOD==0)?28:18),
            saddle_section_yz(-960,  114, 726, 798, crown = 8,  n = (LOD==0)?28:18),
            saddle_section_yz(-820,  122, 710, 782, crown = 9,  n = (LOD==0)?28:18),
            saddle_section_yz(-660,  126, 696, 764, crown = 9,  n = (LOD==0)?28:18),
            saddle_section_yz(-520,  134, 670, 742, crown = 10, n = (LOD==0)?28:18),
            saddle_section_yz(-360,  126, 664, 732, crown = 9,  n = (LOD==0)?28:18),
            saddle_section_yz(-220,  82,  680, 736, crown = 6,  n = (LOD==0)?28:18)
        ]);
        // Recessed diamond-quilt grooves along top cushion
        for (i = [-6 : 2]) {
            xp = -440 + i * 75;
            zp = (xp < -660) ? 785 : 748;
            translate([xp, 0, zp]) {
                rotate([90, 0,  34]) cylinder(d = 4.2, h = 230, center = true, $fn = 10);
                rotate([90, 0, -34]) cylinder(d = 4.2, h = 230, center = true, $fn = 10);
            }
        }
    }

    // Twin cantilevered under-seat support rails & gusset posts clearing raised crossbar & rear fender cleanly
    for (s = [-1, 1]) {
        curved_tube([
            [-320,  s * 88, 684],
            [-500,  s * 88, 690],
            [-640,  s * 88, 698],
            [-820,  s * 88, 718],
            [-1020, s * 88, 746]
        ], r = 12.5);
        tube_between([-640, s * 88, 692], [-640, s * 88, 710], r = 11);
        tube_between([-500, s * 88, 684], [-500, s * 88, 698], r = 10);
    }
    tube_between([-820,  -88, 718], [-820,  88, 718], r = 11);
    tube_between([-1020, -88, 746], [-1020, 88, 746], r = 12);
}

if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_seat();
