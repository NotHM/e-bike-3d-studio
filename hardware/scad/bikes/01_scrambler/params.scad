include <../../lib/constants.scad>
include <../../lib/frames_tubes.scad>
include <../../lib/wheels_tires.scad>
include <../../lib/suspension.scad>
include <../../lib/drivetrain_iso127.scad>
include <../../lib/seats_ergo.scad>
include <../../lib/compartments.scad>
include <../../lib/cockpit_lighting.scad>

M01_FRONT_AXLE        = [620, 0, 330];
M01_REAR_AXLE         = [-620, 0, 330];
M01_BB                = [-173.958, 0, 314.794];
M01_HEAD_TOP          = [360, 0, 960];
M01_HEAD_BOT          = [430, 0, 740];
M01_N_FRONT           = 46;
M01_N_REAR            = 16;
M01_BATT_SLIDE        = OPEN_RATIO * 220;

// Widened fork, raised arch bridge, mudguard clearance & caliper parity (mm)
M01_FORK_HALF_W       = 104;
M01_FORK_ARCH_POS     = [495, 0, 688];
M01_FENDER_RADIUS     = 356;
M01_FENDER_WIDTH      = 136;
M01_FENDER_TAB_BOT    = [505, 0, 665];
M01_FRONT_FENDER_DEG  = [64.8, 122.4];
M01_REAR_FENDER_DEG   = [50.4, 169.2];
M01_DISC_R            = 110;
M01_CALIPER_Y         = 74;
M01_FRONT_CALIPER_POS = [550, 74, 400];
M01_REAR_CALIPER_POS  = [-567.3, 74, 413.8];
