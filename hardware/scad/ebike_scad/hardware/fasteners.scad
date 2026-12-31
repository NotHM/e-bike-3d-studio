// =============================================================================
// ebike_scad/hardware/fasteners.scad — ISO Metric Fasteners & Hole Cutters
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// Dimensions pulled from eb_fastener_spec() in core/config.scad.
// =============================================================================

include <../core/config.scad>

// @module eb_bolt_shcs
// @summary ISO 4762 socket-head cap screw (axis +Z, underside of head at Z = 0).
// @param size Metric size token ("M3".."M12").
// @param shank_len Shank length extending along -Z (mm).
// @param d Optional nominal diameter override (mm, 0 = table).
// @param head_d Optional head OD override (mm, 0 = table).
// @param head_h Optional head height override (mm, 0 = table).
module eb_bolt_shcs(size = "M4", shank_len = 12, d = 0, head_d = 0, head_h = 0) {
    sp  = eb_fastener_spec(size);
    bd  = (d > 0) ? d : sp[0];
    hd  = (head_d > 0) ? head_d : sp[3];
    hh  = (head_h > 0) ? head_h : sp[4];
    fn  = eb_fn("low");
    lod = is_undef($eb_lod) ? 0 : $eb_lod;

    eb_color("steel")
    union() {
        // Threaded shank downward (-Z)
        translate([0, 0, -shank_len])
            cylinder(d = bd, h = shank_len + 0.4, $fn = fn);
        // Socket head upward (+Z) with top chamfer & hex drive recess at LOD 0
        difference() {
            union() {
                cylinder(d = hd, h = hh * 0.86, $fn = fn);
                translate([0, 0, hh * 0.86])
                    cylinder(d1 = hd, d2 = hd * 0.90, h = hh * 0.14, $fn = fn);
            }
            if (lod <= 0) {
                translate([0, 0, hh * 0.36])
                    cylinder(d = bd * 0.92, h = hh * 0.72, $fn = 6);
            }
        }
    }
}

// @module eb_bolt_button
// @summary ISO 7380 domed button-head socket screw (axis +Z, underside at Z = 0).
// @param size Metric size token ("M3".."M12").
// @param shank_len Shank length extending along -Z (mm).
// @param d Optional nominal diameter override (mm, 0 = table).
// @param head_d Optional head OD override (mm, 0 = ~1.75*d).
// @param head_h Optional head height override (mm, 0 = ~0.55*d).
module eb_bolt_button(size = "M4", shank_len = 10, d = 0, head_d = 0, head_h = 0) {
    sp  = eb_fastener_spec(size);
    bd  = (d > 0) ? d : sp[0];
    hd  = (head_d > 0) ? head_d : bd * 1.75;
    hh  = (head_h > 0) ? head_h : bd * 0.55;
    fn  = eb_fn("low");
    lod = is_undef($eb_lod) ? 0 : $eb_lod;

    eb_color("chrome")
    union() {
        translate([0, 0, -shank_len])
            cylinder(d = bd, h = shank_len + 0.3, $fn = fn);
        difference() {
            // Domed low-profile button head
            union() {
                cylinder(d = hd, h = hh * 0.32, $fn = fn);
                translate([0, 0, hh * 0.32])
                    cylinder(d1 = hd, d2 = hd * 0.58, h = hh * 0.68, $fn = fn);
            }
            if (lod <= 0) {
                translate([0, 0, hh * 0.38])
                    cylinder(d = bd * 0.72, h = hh * 0.75, $fn = 6);
            }
        }
    }
}

// @module eb_bolt_csink
// @summary ISO 10642 90-degree countersunk flat-head screw (flush top at Z = 0).
// @param size Metric size token ("M3".."M12").
// @param shank_len Total length from flush top along -Z (mm).
// @param d Optional nominal diameter override (mm, 0 = table).
// @param head_d Optional countersink head OD override (mm, 0 = ~2.0*d).
// @param head_h Optional cone height override (mm, 0 = (head_d - d)/2).
module eb_bolt_csink(size = "M4", shank_len = 12, d = 0, head_d = 0, head_h = 0) {
    sp  = eb_fastener_spec(size);
    bd  = (d > 0) ? d : sp[0];
    hd  = (head_d > 0) ? head_d : bd * 2.0;
    hh  = (head_h > 0) ? head_h : max(0.8, (hd - bd) / 2);
    fn  = eb_fn("low");
    lod = is_undef($eb_lod) ? 0 : $eb_lod;

    eb_color("chrome")
    difference() {
        union() {
            // Straight shank below cone head
            translate([0, 0, -shank_len])
                cylinder(d = bd, h = max(0.5, shank_len - hh + 0.2), $fn = fn);
            // 90-degree countersunk cone ending flush at Z = 0
            translate([0, 0, -hh])
                cylinder(d1 = bd, d2 = hd, h = hh, $fn = fn);
        }
        if (lod <= 0) {
            translate([0, 0, -hh * 0.68])
                cylinder(d = bd * 0.72, h = hh * 0.78, $fn = 6);
        }
    }
}

// @module eb_nut_nyloc
// @summary DIN 985 / flanged hex nylon-insert locknut centered at Z = 0.
// @param size Metric size token ("M3".."M12").
// @param bore_d Optional bore diameter override (mm, 0 = nominal d).
// @param flats Optional hex across-flats override (mm, 0 = table).
// @param h Optional overall height override (mm, 0 = table * 1.25).
module eb_nut_nyloc(size = "M4", bore_d = 0, flats = 0, h = 0) {
    sp  = eb_fastener_spec(size);
    bd  = (bore_d > 0) ? bore_d : sp[0];
    fl  = (flats > 0) ? flats : sp[7];
    nh  = (h > 0) ? h : sp[8] * 1.25;
    od  = fl / cos(30);
    fn  = eb_fn("low");
    lod = is_undef($eb_lod) ? 0 : $eb_lod;

    difference() {
        union() {
            eb_color("steel") {
                cylinder(d = od, h = nh * 0.72, center = true, $fn = 6);
                translate([0, 0, -nh * 0.36])
                    cylinder(d1 = od * 1.12, d2 = od * 0.98, h = nh * 0.28, center = true, $fn = fn);
                translate([0, 0, nh * 0.38])
                    cylinder(d = fl * 0.94, h = nh * 0.24, center = true, $fn = fn);
            }
            if (lod <= 0) {
                eb_color("seal_blue")
                translate([0, 0, nh * 0.36])
                    cylinder(d = fl * 0.80, h = nh * 0.24, center = true, $fn = fn);
            }
        }
        cylinder(d = bd, h = nh + 4, center = true, $fn = fn);
    }
}

// @module eb_washer
// @summary ISO 7089 flat washer centered at Z = 0.
// @param size Metric size token ("M3".."M12").
// @param od Optional outer diameter override (mm, 0 = ~2.0*d).
// @param id Optional inner diameter override (mm, 0 = clearance d).
// @param t Optional thickness override (mm, 0 = ~0.2*d, min 0.8).
module eb_washer(size = "M4", od = 0, id = 0, t = 0) {
    sp = eb_fastener_spec(size);
    wi = (id > 0) ? id : sp[1];
    wo = (od > 0) ? od : sp[0] * 2.1;
    wt = (t > 0)  ? t  : max(0.8, sp[0] * 0.20);
    fn = eb_fn("low");

    eb_color("steel")
    difference() {
        cylinder(d = wo, h = wt, center = true, $fn = fn);
        cylinder(d = wi, h = wt + 2, center = true, $fn = fn);
    }
}

// @module eb_heatset_insert
// @summary Knurled brass heat-set threaded insert centered at Z = 0.
// @param size Metric size token ("M3".."M12").
// @param od Optional outer body diameter override (mm, 0 = ~1.5*d).
// @param id Optional internal bore override (mm, 0 = pilot d).
// @param len Optional insert length override (mm, 0 = ~1.8*d).
module eb_heatset_insert(size = "M3", od = 0, id = 0, len = 0) {
    sp  = eb_fastener_spec(size);
    bi  = (id > 0)  ? id  : sp[2];
    bo  = (od > 0)  ? od  : sp[0] * 1.55;
    bl  = (len > 0) ? len : max(4.0, sp[0] * 1.85);
    fn  = eb_fn("low");
    lod = is_undef($eb_lod) ? 0 : $eb_lod;

    eb_color("brass")
    difference() {
        union() {
            cylinder(d = bo * 0.92, h = bl, center = true, $fn = fn);
            // Dual barbed retention collars
            if (lod <= 0) {
                for (sz = [-1, 1]) {
                    translate([0, 0, sz * bl * 0.22])
                        cylinder(d = bo, h = bl * 0.24, center = true, $fn = fn);
                }
            }
            // Tapered lead-in pilot ring on bottom
            translate([0, 0, -bl * 0.44])
                cylinder(d1 = bo * 0.80, d2 = bo * 0.92, h = bl * 0.14, center = true, $fn = fn);
        }
        cylinder(d = bi, h = bl + 2, center = true, $fn = fn);
    }
}

// @module eb_hole_cut
// @summary Subtractable fastener clearance hole with optional counterbore or countersink.
// @param size Metric size token ("M3".."M12").
// @param depth Through-hole length along Z (mm).
// @param cbore If true, adds ISO 4762 counterbore at top (+Z) face.
// @param csink If true, adds 90-degree countersink cone at top (+Z) face.
// @param edge_dist Optional edge ligament distance (mm); asserted >= EB_MIN_LIGAMENT if set.
// @param center If true, main hole is centered at Z = 0; else extends downward from Z = 0.
module eb_hole_cut(size = "M4", depth = 20, cbore = false, csink = false, edge_dist = undef, center = true) {
    sp = eb_fastener_spec(size);
    if (!is_undef(edge_dist)) {
        eb_assert_clearance(edge_dist, EB_MIN_LIGAMENT, str("eb_hole_cut ", size, " edge_dist"));
    }
    cd    = sp[1];
    cbd   = sp[5];
    cbh   = sp[6];
    csd   = sp[0] * 2.05;
    csh   = max(0.8, (csd - cd) / 2);
    fn    = eb_fn("low");
    z_top = center ? (depth / 2) : 0;

    union() {
        translate([0, 0, center ? 0 : -depth / 2])
            cylinder(d = cd, h = depth + 0.4, center = true, $fn = fn);
        if (cbore) {
            translate([0, 0, z_top - cbh])
                cylinder(d = cbd, h = cbh + 1.0, $fn = fn);
        }
        if (csink) {
            translate([0, 0, z_top - csh])
                cylinder(d1 = cd, d2 = csd, h = csh + 0.2, $fn = fn);
        }
    }
}
