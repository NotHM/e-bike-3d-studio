include <../../lib/constants.scad>
include <../../lib/hardware_details.scad>
include <../../lib/frames_tubes.scad>
include <../../lib/wheels_tires.scad>
include <../../lib/suspension.scad>
include <../../lib/drivetrain_iso127.scad>
include <../../lib/seats_ergo.scad>
include <../../lib/compartments.scad>
include <../../lib/cockpit_lighting.scad>

M06_FRONT_X        = 840;
M06_FRONT_Z        = 270;
M06_TRACK_HALF     = 455;
M06_Z_OUT          = 350;
M06_REAR_DROPOUT_Y = 114;
M06_REAR_AXLE      = [-798.899, 0, 340.163];
M06_DIFF           = [-360, 0, 405];
M06_BB             = [85.776, 0, 227.703];
M06_HATCH_OPEN     = OPEN_RATIO * 68;
