include <../../lib/constants.scad>
include <../../lib/frames_tubes.scad>
include <../../lib/wheels_tires.scad>
include <../../lib/suspension.scad>
include <../../lib/seats_ergo.scad>
include <../../lib/compartments.scad>
include <../../lib/cockpit_lighting.scad>

M05_FRONT_AXLE = [660, 0, 280];
M05_REAR_AXLE  = [-620, 0, 280];
M05_HEAD_TOP   = [420, 0, 960];
M05_HEAD_BOT   = [490, 0, 720];
M05_WHEEL_R    = 280;
M05_TIRE_TUBE  = 64;
M05_DISC_R     = 105;
M05_FORK_Y     = 104;
M05_FENDER_R   = 306;
M05_FENDER_W   = 142;
M05_DOOR_OPEN  = OPEN_RATIO * 78;
M05_HATCH_OPEN = OPEN_RATIO * 72;
M05_SEAT_OPEN  = OPEN_RATIO * 58;
M05_BATT_SLIDE = OPEN_RATIO * 240;
