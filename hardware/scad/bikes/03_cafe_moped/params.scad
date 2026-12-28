include <../../lib/constants.scad>
include <../../lib/frames_tubes.scad>
include <../../lib/wheels_tires.scad>
include <../../lib/suspension.scad>
include <../../lib/drivetrain_iso127.scad>
include <../../lib/seats_ergo.scad>
include <../../lib/compartments.scad>
include <../../lib/cockpit_lighting.scad>

M03_FRONT_AXLE = [620, 0, 330];
M03_REAR_AXLE  = [-590, 0, 330];
M03_BB         = [-154.407, 0, 264.911];
M03_HEAD_TOP   = [390, 0, 960];
M03_HEAD_BOT   = [450, 0, 740];
M03_N_FRONT    = 44;
M03_N_REAR     = 16;
M03_LID_OPEN   = OPEN_RATIO * 74;
M03_BATT_SLIDE = OPEN_RATIO * 200;
