// w00_cassette.scad — 7-Speed ISO 606 (12.70 mm Pitch) Freewheel Cassette & Splined Carrier
include <params.scad>

module subpart_w00_cassette() {
    cog_teeth = [28, 24, 21, 18, 16, 14, 12];
    translate([0, -(61 + EXPLODE * 210), 0])
    rotate([90, 0, 0]) {
        // Splined freewheel carrier body & lockring
        color([0.24, 0.27, 0.33])
        translate([0, 0, -15])
            difference() {
                cylinder(d = 35.0, h = 34.0, center = true, $fn = FN_MED);
                cylinder(d = 21.0, h = 38.0, center = true, $fn = FN_MED);
            }
        // 7 individual ISO 606 tooth-accurate steel cogs
        color([0.72, 0.75, 0.80])
        for (i = [0 : len(cog_teeth) - 1]) {
            translate([0, 0, -i * 4.8])
                iso127_sprocket(teeth = cog_teeth[i], thickness = 2.0, bore_d = 34.0, lighten_holes = false, bevel_tips = false);
        }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) subpart_w00_cassette();
