include <../../lib/constants.scad>
include <../../lib/hardware_details.scad>
include <../../lib/frames_tubes.scad>
include <../../lib/wheels_tires.scad>
include <../../lib/suspension.scad>
include <../../lib/drivetrain_iso127.scad>
include <../../lib/seats_ergo.scad>
include <../../lib/compartments.scad>
include <../../lib/cockpit_lighting.scad>

M02_FRONT_AXLE = [760, 0, 330];
M02_REAR_AXLE  = [-660, 0, 320];
M02_BB         = [39.916, 0, 260.007];
M02_HEAD_TOP   = [340, 0, 970];
M02_HEAD_BOT   = [430, 0, 770];
M02_N_FRONT    = 44;
M02_N_REAR     = 18;
M02_LID_OPEN   = OPEN_RATIO * 82;
M02_TANK_OPEN  = OPEN_RATIO * 65;
