include <../../lib/constants.scad>
include <../../lib/frames_tubes.scad>
include <../../lib/wheels_tires.scad>
include <../../lib/suspension.scad>
include <../../lib/seats_ergo.scad>
include <../../lib/compartments.scad>
include <../../lib/cockpit_lighting.scad>

M04_FRONT_AXLE = [640, 0, 340];
M04_REAR_AXLE  = [-560, 0, 250];
M04_HEAD_TOP   = [330, 0, 990];
M04_HEAD_BOT   = [400, 0, 770];
M04_DOOR_OPEN  = OPEN_RATIO * 78;
