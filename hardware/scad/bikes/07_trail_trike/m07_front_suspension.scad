include <params.scad>
module part_m07_front_suspension() {
    for (s = [-1, 1]) {
        // Lower & upper fabricated A-arms meeting red anodized upright at y = +/-385 mm
        tube_between([580, s * 68, 250], [M07_FRONT_X, s * M07_KNUCKLE_Y, 240], r = 12);
        tube_between([500, s * 68, 250], [M07_FRONT_X, s * M07_KNUCKLE_Y, 240], r = 12);
        tube_between([580, s * 68, 380], [M07_FRONT_X, s * M07_KNUCKLE_Y, 380], r = 12);
        tube_between([500, s * 68, 380], [M07_FRONT_X, s * M07_KNUCKLE_Y, 380], r = 12);
        // Tie-rod & steering arm tab
        tube_between([490, s * 40, 290], [M07_FRONT_X - 50, s * M07_KNUCKLE_Y, 290], r = 7);
        tube_between([M07_FRONT_X - 22, s * M07_KNUCKLE_Y, 290], [M07_FRONT_X - 50, s * M07_KNUCKLE_Y, 290], r = 8);
        // Twin diagonal coil-over shocks
        coil_shock([540, s * 65, 450], [600, s * 270, 255], piggyback = false);
        // Red anodized billet steering knuckle at y = +/-385 mm (105 mm inboard of wheel center +/-490 mm)
        translate([M07_FRONT_X, s * M07_KNUCKLE_Y, M07_FRONT_Z]) rounded_box([50, 32, 144], r = 6, segs = 2);
        // Stub axle spindle engaging wheel axle cleanly inboard of disc rotor
        tube_between([M07_FRONT_X, s * M07_KNUCKLE_Y, M07_FRONT_Z], [M07_FRONT_X, s * (M07_TRACK_HALF - 78), M07_FRONT_Z], r = 12);
        // CNC caliper post-mount ears & inward hydraulic caliper at r = 90 mm, y = +/-418 mm
        tube_between([M07_FRONT_X - 20, s * M07_KNUCKLE_Y, M07_FRONT_Z + 56], [M07_FRONT_X - 56, s * (M07_TRACK_HALF - 86), M07_FRONT_Z + 68], r = 6.5);
        tube_between([M07_FRONT_X - 20, s * M07_KNUCKLE_Y, M07_FRONT_Z + 24], [M07_FRONT_X - 72, s * (M07_TRACK_HALF - 86), M07_FRONT_Z + 42], r = 6.5);
        translate([M07_FRONT_X - 72, s * (M07_TRACK_HALF - 72), M07_FRONT_Z + 54])
            rotate([0, -53.13, 0])
                hydraulic_caliper();
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m07_front_suspension();
