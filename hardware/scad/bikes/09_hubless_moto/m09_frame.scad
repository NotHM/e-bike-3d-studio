include <params.scad>
module part_m09_frame() {
    // Angular monocoque battery chassis (pulled ~70mm rearward for >=42mm static & >=22mm ±25deg front tire/fork clearance)
    truss_plate_xz([[-340, 220], [370, 220], [455, 560], [290, 840], [-180, 780], [-380, 460]], [], thick_y = 280);
    // Hinged hexagonal carbon side armor panels w/ hinge barrels, 7 M5 perimeter bolts & billet rearset footpegs
    panel_bolts = [[-220, 370], [20, 360], [260, 370], [340, 540], [190, 690], [-140, 650], [-250, 480]];
    for (s = [-1, 1]) {
        translate([280, s * 160, 520])
            rotate([0, 0, s * M09_PANEL_OPEN])
                translate([-280, 0, -520]) {
                    truss_plate_xz([[-240, 340], [280, 340], [380, 540], [200, 720], [-160, 680], [-280, 480]], [], thick_y = 24);
                    // 7 M5 perimeter SHCS fasteners on panel face
                    color([0.78, 0.82, 0.88])
                    for (bp = panel_bolts)
                        translate([bp[0], s * 14, bp[1]]) rotate([-s * 90, 0, 0]) shcs_bolt(d = 5, shank_len = 10);
                }
        // Forward cooling intake louver scoop flush along revised monocoque cheek
        translate([370, s * 168, 550]) rotate([0, 22, 0]) rounded_box([36, 16, 140], r = 4, segs = 2);
        // Billet rearset footpeg bracket & knurled peg
        color([0.78, 0.82, 0.88])
        translate([-210, s * 168, 285]) chamfered_box([90, 14, 52], bevel = 2, r = 6);
        color([0.14, 0.16, 0.20])
        translate([-210, s * 205, 275]) rotate([90, 0, 0]) cylinder(d = 24, h = 75, center = true, $fn = FN_LOW);
    }
    // Cantilevered rear tail subframe
    truss_plate_xz([[-150, 720], [-740, 895], [-760, 830], [-420, 650], [-150, 640]], [], thick_y = 170);
    // Steering headtube & forward neck gussets (solidly embedded into revised monocoque, zero air gap)
    headtube([515, 0, 855], [605, 0, 655], od = 64, id = 40);
    tube_between([340, 0, 780], [535, 0, 810], r = 26);
    tube_between([400, 0, 600], [580, 0, 690], r = 28);
    // Ribbed trellis under-belly skid plate
    translate([40, 0, 200]) rounded_box([680, 240, 35], r = 10, segs = 2);
    for (i = [-3 : 3])
        translate([40 + i * 90, 0, 195]) rotate([0, 0, 20]) cube([16, 250, 40], center = true);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m09_frame();
