include <params.scad>

module m02_tank_shell() {
    // Smooth candy-red teardrop tank seated flush along twin backbone rails (zero brand decals!)
    color([0.78, 0.11, 0.09])
    loft_rings([
        saddle_section_yz(-190, 72,  684, 740, crown = 5,  n = (LOD==0)?24:16),
        saddle_section_yz( -80, 104, 702, 808, crown = 8,  n = (LOD==0)?24:16),
        saddle_section_yz(  40, 122, 736, 892, crown = 12, n = (LOD==0)?24:16),
        saddle_section_yz( 160, 122, 774, 946, crown = 12, n = (LOD==0)?24:16),
        saddle_section_yz( 260, 98,  810, 942, crown = 10, n = (LOD==0)?24:16),
        saddle_section_yz( 330, 62,  836, 908, crown = 6,  n = (LOD==0)?24:16),
        saddle_section_yz( 355, 48,  846, 890, crown = 4,  n = (LOD==0)?24:16)
    ]);
}

module m02_tank_mounts() {
    // Welded twin-rail saddle mounting gussets + M6 fasteners at exact rail centerlines
    color([0.14, 0.16, 0.19])
    for (s = [-1, 1]) {
        tube_between([ 240, s * 53, 807], [ 240, s * 49, 828], r = 7.5);
        tube_between([ -80, s * 87, 701], [ -80, s * 80, 728], r = 7.5);
        tube_between([-175, s * 88, 681], [-175, s * 60, 704], r = 7.0);
        translate([240, s * 53, 807]) rotate([s * 90, 0, 0]) shcs_bolt(d = 5, shank_len = 12);
        translate([-80, s * 87, 701]) rotate([s * 90, 0, 0]) shcs_bolt(d = 5, shank_len = 12);
    }
}

module m02_tank_filler_hatch() {
    // Recessed billet filler neck + hinged knurled chrome cap & latch
    translate([255, 0, 938])
        rotate([0, M02_TANK_OPEN, 0])
            translate([-60, 0, 10]) {
                // Billet aluminum filler collar with 6 countersunk perimeter bolts
                color([0.78, 0.82, 0.88]) {
                    cylinder(d = 76, h = 12, center = true, $fn = FN_MED);
                    if (LOD == 0) {
                        for (i = [0 : 5]) {
                            a = i * 60;
                            translate([31 * cos(a), 31 * sin(a), 5.5])
                                shcs_bolt(d = 3.2, shank_len = 6);
                        }
                    }
                }
                // Knurled chrome crown cap
                color([0.92, 0.94, 0.97])
                translate([0, 0, 10])
                    cylinder(d = 64, h = 14, center = true, $fn = FN_MED);
                // Rear finger latch tab
                color([0.16, 0.18, 0.22])
                translate([-34, 0, 8])
                    rounded_box([14, 18, 8], r = 2, segs = 2);
            }
}

module part_m02_tank() {
    apply_cutaway() {
        if (subpart_enabled("shell"))  m02_tank_shell();
        if (subpart_enabled("mounts")) m02_tank_mounts();
        if (subpart_enabled("hatch"))  m02_tank_filler_hatch();
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_tank();
