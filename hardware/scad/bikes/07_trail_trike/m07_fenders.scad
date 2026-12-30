include <params.scad>
module part_m07_fenders() {
    rear_r = 348;
    fender_arc(M07_REAR_AXLE[0], M07_REAR_AXLE[2], rear_r, 118, 46.8, 131.4);
    // Outboard-bowed rear stays anchored at dropout eyelets bowing past knobby tire to 0.70*PI (126 deg) lip
    rear_lip_x = M07_REAR_AXLE[0] + cos(126) * rear_r;
    rear_lip_z = M07_REAR_AXLE[2] + sin(126) * rear_r;
    for (s = [-1, 1]) {
        curved_tube([
            [M07_REAR_AXLE[0] - 20,  s * 114, M07_REAR_AXLE[2] + 16],
            [M07_REAR_AXLE[0] - 88,  s * 112, M07_REAR_AXLE[2] + 105],
            [M07_REAR_AXLE[0] - 168, s * 106, M07_REAR_AXLE[2] + 215],
            [M07_REAR_AXLE[0] - 212, s * 88,  M07_REAR_AXLE[2] + 278],
            [rear_lip_x,             s * 55,  rear_lip_z]
        ], r = 5.5);
    }
    // Front bridge tab anchored cleanly to upper swingarm crossbar (zero upper-strut crossing)
    front_lip_x = M07_REAR_AXLE[0] + cos(46.8) * rear_r;
    front_lip_z = M07_REAR_AXLE[2] + sin(46.8) * rear_r;
    for (sy = [-18, 18]) {
        curved_tube([
            [-358, sy, 498],
            [-398, sy, 542],
            [front_lip_x, sy, front_lip_z]
        ], r = 5);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m07_fenders();
