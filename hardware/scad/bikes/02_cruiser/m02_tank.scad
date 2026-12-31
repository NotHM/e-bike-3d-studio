include <params.scad>
use <../../ebike_scad/body/compartments.scad>

// Hollow Teardrop Fuel/Storage Tank Shell with Billet Filler Collar & Hinged Chrome Cap
// Delegates directly to eb_hollow_teardrop_tank() (true hollow loft shell!).
// box_size = 2400 ensures the cutaway cube reaches tank elevation Z = 684..946 mm.
module part_m02_tank() {
    apply_cutaway(box_size = 2400, y_shift = 0) {
        if (subpart_enabled("shell") || subpart_enabled("mounts") || subpart_enabled("hatch")) {
            eb_hollow_teardrop_tank(
                wall_mm    = 3.0,
                floor_t    = 3.5,
                filler_pos = [255, 0, 938],
                open_ratio = OPEN_RATIO,
                $eb_lod    = LOD
            );
        }
    }
}

if (is_undef(SUPPRESS_TOPLEVEL)) part_m02_tank();
