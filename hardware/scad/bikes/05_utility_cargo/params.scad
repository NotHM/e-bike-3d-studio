include <../../lib/constants.scad>
include <../../lib/frames_tubes.scad>
include <../../lib/wheels_tires.scad>
include <../../lib/suspension.scad>
include <../../lib/seats_ergo.scad>
include <../../lib/compartments.scad>
include <../../lib/cockpit_lighting.scad>

// Ground-up Utility Cargo E-Moped (`cargo_05`) authoritative CAD datums (mm)
// Coordinate frame: +X forward, +Y left (-Z_three), +Z up (+Y_three)
M05_FRONT_AXLE = [680, 0, 305];
M05_REAR_AXLE  = [-680, 0, 305];
M05_HEAD_TOP   = [415, 0, 920];
M05_HEAD_BOT   = [505, 0, 680];
M05_WHEEL_R    = 305;
M05_TIRE_TUBE  = 56;
M05_DISC_R     = 90;
M05_FORK_Y     = 98;
M05_FENDER_R   = 326;
M05_FENDER_W   = 132;
M05_DOOR_OPEN  = OPEN_RATIO * 75;
M05_HATCH_OPEN = OPEN_RATIO * 75;
M05_SEAT_OPEN  = OPEN_RATIO * 58;
M05_BATT_SLIDE = OPEN_RATIO * 260;
