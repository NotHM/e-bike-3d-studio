// =============================================================================
// lib/seats_ergo.scad — Backward-Compatible Forwarding Shim -> ebike_scad/body/seats.scad
// =============================================================================

include <constants.scad>
use <../ebike_scad/core/math.scad>
use <../ebike_scad/core/sweep_loft.scad>
use <../ebike_scad/body/seats.scad>

module loft_rings(stations, close_caps = true) {
    eb_loft_skin(stations, close_caps = close_caps);
}

function _sum(v, i = 0) = eb_sum(v, i);

function saddle_section_yz(x, hw, z_bot, z_top, crown = 10, groove_d = 0, edge_r = 14, n = 24) =
    eb_station_superellipse(x, hw, z_bot, z_top, crown = crown, groove_d = groove_d, n = n);

module seat_scrambler_bench(ox = -440, oz = 834) {
    translate([ox, 0, oz]) eb_seat_bench(len = 540, width = 200, h = 85, grooves = 7, $eb_lod = LOD);
}

module seat_cruiser_solo(ox = -440, oz = 682) {
    translate([ox, 0, oz]) eb_seat_cruiser_solo(len = 420, width = 280, h = 70, $eb_lod = LOD);
}

module seat_cafe_moped(ox = -260, oz = 788, slope_deg = -13.2) {
    translate([ox, 0, oz])
        rotate([0, slope_deg, 0])
            eb_seat_bench(len = 486, width = 204, h = 86, grooves = 7, $eb_lod = LOD);
}

module seat_mx_pit(ox = -440, oz = 752, slope_deg = 16.6) {
    translate([ox, 0, oz])
        rotate([0, slope_deg, 0])
            eb_seat_mx_tapered(len = 515, width = 188, h = 60, $eb_lod = LOD);
}

// Preserves exact front hinge pivot at [-65, 0, 728] for legacy cargo model
module seat_cargo_two_up(hinge_angle_deg = 0) {
    translate([-65, 0, 728]) {
        rotate([0, -hinge_angle_deg, 0]) {
            translate([-255, 0, -4])
                eb_rounded_box([490, 204, 14], r = 28, segs = 4);
            eb_loft_skin([
                eb_station_superellipse(-515, 102, 0, 62, crown = 9,  n = (LOD == 0) ? 30 : 18),
                eb_station_superellipse(-420, 114, 0, 72, crown = 11, n = (LOD == 0) ? 30 : 18),
                eb_station_superellipse(-280, 114, 0, 72, crown = 11, n = (LOD == 0) ? 30 : 18),
                eb_station_superellipse(-195, 110, 0, 58, crown = 10, n = (LOD == 0) ? 30 : 18),
                eb_station_superellipse( -85, 104, 0, 54, crown = 9,  n = (LOD == 0) ? 30 : 18),
                eb_station_superellipse( -12,  86, 4, 48, crown = 7,  n = (LOD == 0) ? 30 : 18)
            ]);
            translate([-478, 0, -18])
                eb_rounded_box([18, 28, 20], r = 3, segs = 2);
        }
        for (sy = [-52, 52])
            translate([0, sy, -8])
                rotate([90, 0, 0])
                    cylinder(d = 18, h = 24, center = true, $fn = FN_LOW);
    }
}

module seat_bobber_tractor(ox = -460, oz = 682) {
    translate([ox, 0, oz]) eb_seat_tractor_dished(len = 303, width = 272, with_springs = true, $eb_lod = LOD);
}

module seat_trail_mtb(ox = -280, oz = 768) {
    translate([ox, 0, oz]) eb_seat_mtb_perineal(len = 278, width = 152, with_rails = true, $eb_lod = LOD);
}

module seat_recumbent_mesh() {
    eb_seat_recumbent_shell($eb_lod = LOD);
}

module seat_supermoto(ox = -260, oz = 775, slope_deg = 14.3) {
    translate([ox, 0, oz])
        rotate([0, slope_deg, 0])
            eb_seat_mx_tapered(len = 437, width = 184, h = 74, $eb_lod = LOD);
}

module seat_extended_2p(ox, oz, rider_len = 260, pass_len = 420, step_z = 48, back_h = 240) {
    translate([ox, 0, oz])
        eb_seat_tandem_2p(rider_len = rider_len, pass_len = pass_len, step_z = step_z, back_h = back_h, $eb_lod = LOD);
}
