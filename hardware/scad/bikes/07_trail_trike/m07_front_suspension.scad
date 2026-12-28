include <params.scad>
module part_m07_front_suspension() {
    for (s = [-1, 1]) {
        tube_between([580, s * 68, 250], [M07_FRONT_X, s * 390, 240], r = 12);
        tube_between([500, s * 68, 250], [M07_FRONT_X, s * 390, 240], r = 12);
        tube_between([580, s * 68, 380], [M07_FRONT_X, s * 390, 380], r = 12);
        tube_between([500, s * 68, 380], [M07_FRONT_X, s * 390, 380], r = 12);
        coil_shock([540, s * 65, 450], [600, s * 270, 255], piggyback = false);
        translate([M07_FRONT_X, s * 390, M07_FRONT_Z]) rounded_box([50, 32, 144], r = 6, segs = 2);
        tube_between([M07_FRONT_X, s * 390, M07_FRONT_Z], [M07_FRONT_X, s * M07_TRACK_HALF, M07_FRONT_Z], r = 12);
    }
}
if (is_undef(SUPPRESS_TOPLEVEL)) part_m07_front_suspension();
