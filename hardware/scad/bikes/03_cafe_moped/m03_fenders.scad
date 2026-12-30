include <params.scad>
module part_m03_fenders() {
    // Front fat-tire mudguard (radius=354mm, width=136mm, clear of ±104mm fork sliders)
    fender_arc(M03_FRONT_AXLE[0], M03_FRONT_AXLE[2], 354, 136, 76, 158);
    for (s = [-1, 1]) {
        // Horizontal billet fork-slider mounting tab at fender mid-crown
        translate([502, s * 74.5, 664])
            rounded_box([20, 16, 10], r = 2, segs = 2);
        // Lower 4-point outboard-bowed stay from front axle lug clear of fork slider, tire & caliper
        curved_tube([
            [597, s * 110, 314],
            [475, s * 108, 365],
            [300, s * 102, 487],
            [310, s * 68,  501]
        ], r = 4.8);
    }

    // Rear fat-tire mudguard (radius=346mm, width=136mm, lip at y=±68mm)
    fender_arc(M03_REAR_AXLE[0], M03_REAR_AXLE[2], 346, 136, 50, 169);
    for (s = [-1, 1]) {
        // Smooth 4-point outboard-bowed rear stay bowing past tire/rim (±112mm) and turning inward outside r=352mm
        curved_tube([
            [-625, s * 114, 338],
            [-755, s * 112, 420],
            [-880, s * 104, 547],
            [-857, s * 68,  551]
        ], r = 5.2);
    }

    side_kickstand([-215, 86, 286], [-360, 195, 0]);
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m03_fenders();
