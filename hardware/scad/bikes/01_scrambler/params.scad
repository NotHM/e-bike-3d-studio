include <../../lib/constants.scad>
include <../../lib/frames_tubes.scad>
include <../../lib/wheels_tires.scad>
include <../../lib/suspension.scad>
include <../../lib/drivetrain_iso127.scad>
include <../../lib/seats_ergo.scad>
include <../../lib/compartments.scad>
include <../../lib/cockpit_lighting.scad>

M01_FRONT_AXLE = [620, 0, 330];
M01_REAR_AXLE  = [-620, 0, 330];
M01_BB         = [-173.958, 0, 314.794];
M01_HEAD_TOP   = [360, 0, 960];
M01_HEAD_BOT   = [430, 0, 740];
M01_N_FRONT    = 46;
M01_N_REAR     = 16;
M01_BATT_SLIDE = OPEN_RATIO * 220;
