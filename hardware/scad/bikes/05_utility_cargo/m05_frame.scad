include <params.scad>
module part_m05_frame() {
    // Tapered ZS44/56 steering headtube & CNC front-face rack mounting boss
    headtube(M05_HEAD_TOP, M05_HEAD_BOT, od = 62, id = 42);
    translate([492, 0, 796]) rotate([0, -20.6, 0]) chamfered_box([44, 46, 104], bevel = 3, r = 8);

    // Hydroformed step-through front downtube spine (headtube -> front keel bulkhead)
    hull() {
        translate([470, 0, 755]) rounded_box([70, 96, 120], r = 14, segs = 3);
        translate([345, 0, 465]) rounded_box([86, 152, 130], r = 16, segs = 3);
    }
    hull() {
        translate([345, 0, 465]) rounded_box([86, 152, 130], r = 16, segs = 3);
        translate([255, 0, 325]) rounded_box([72, 208, 196], r = 18, segs = 3);
    }

    // Structural low-CG battery keel floor, top deck, rear swingarm bulkhead & 4 mm bash skid (Z_min = 195 mm)
    translate([-232, 0, 312]) chamfered_box([74, 212, 208], bevel = 8, r = 14);
    translate([15, 0, 215])   chamfered_box([460, 214, 22], bevel = 4, r = 12);
    translate([15, 0, 406])   chamfered_box([460, 212, 24], bevel = 4, r = 14);
    translate([15, 98, 310])  chamfered_box([420, 14, 172], bevel = 3, r = 10);
    translate([12, 0, 200])   chamfered_box([490, 186, 10], bevel = 2, r = 10);
    translate([10, 0, 420])   chamfered_box([420, 188, 10], bevel = 2, r = 12);

    // Cantilevered rider floorboards, open twin-spar cast rear subframe & folding passenger pegs
    for (s = [-1, 1]) {
        translate([80, s * 148, 244]) chamfered_box([285, 88, 18], bevel = 3, r = 12);
        tube_between([-205, s * 92, 400], [-170, s * 94, 702], r = 19);
        tube_between([-170, s * 94, 702], [-860, s * 94, 706], r = 17);
        tube_between([-250, s * 96, 310], [-470, s * 102, 655], r = 15);
        tube_between([-470, s * 102, 655], [-560, s * 94, 704], r = 14);
        tube_between([-245, s * 96, 365], [-485, s * 98, 365], r = 12);
        tube_between([-485, s * 98, 365], [-470, s * 102, 655], r = 12);
        tube_between([-260, s * 96, 310], [-440, s * 118, 315], r = 11);
        translate([-440, s * 166, 315]) rotate([90, 0, 0]) cylinder(d = 24, h = 72, center = true, $fn = FN_LOW);
    }
    for (cx = [-175, -490, -840])
        tube_between([cx, -94, 704], [cx, 94, 704], r = 14);
    translate([-330, 0, 674]) chamfered_box([280, 168, 58], bevel = 4, r = 12);

    // Grounded 304 mm splayed double-leg cargo center stand resting cleanly on Z = 0
    tube_between([-215, -100, 205], [-215, 100, 205], r = 10);
    for (s = [-1, 1]) {
        tube_between([-215, s * 96, 205], [-335, s * 152, 14], r = 11.5);
        translate([-335, s * 152, 6]) chamfered_box([58, 44, 10], bevel = 1.5, r = 6);
    }
    tube_between([-312, -140, 50], [-312, 140, 50], r = 10);
    tube_between([-312, 140, 50], [-355, 215, 112], r = 8.5);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m05_frame();
