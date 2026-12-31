// =============================================================================
// ebike_scad/core/anchors.scad — Poses, Subparts, Cutaways, Print & BOM Helpers
// =============================================================================
// Pure OpenSCAD, zero external dependencies, use-safe (no top-level geometry).
// =============================================================================

// @function eb_pose
// @summary Construct a reusable [position, rotation] pose tuple.
// @param pos Translation vector [x, y, z] in mm.
// @param rot Euler rotation [rx, ry, rz] in degrees.
function eb_pose(pos = [0, 0, 0], rot = [0, 0, 0]) = [pos, rot];

// @module eb_at
// @summary Transform children by an eb_pose([pos, rot]) anchor.
// @param pose Pose list [pos, rot] (or [pos]).
module eb_at(pose) {
    p = (is_list(pose) && len(pose) >= 1) ? pose[0] : [0, 0, 0];
    r = (is_list(pose) && len(pose) >= 2) ? pose[1] : [0, 0, 0];
    translate(p)
        rotate(r)
            children();
}

// @function eb_lookup
// @summary Lookup key in an association list [[k, v], ...].
// @param alist List of [key, value] pairs.
// @param key Key to match.
// @param default Value returned if key is not present.
function eb_lookup(alist, key, default = undef) =
    let(hits = [for (pair = alist) if (is_list(pair) && len(pair) >= 2 && pair[0] == key) pair[1]])
    (len(hits) > 0) ? hits[0] : default;

// @function eb_subpart_enabled
// @summary Test whether a subpart id is active under $eb_subpart ("all", string, or list).
// @param id Subpart identifier string.
function eb_subpart_enabled(id) =
    let(sp = is_undef($eb_subpart) ? "all" : $eb_subpart)
    (sp == "all") ||
    (is_string(sp) && sp == id) ||
    (is_list(sp) && len([for (x = sp) if (x == id) 1]) > 0);

// @module eb_apply_cutaway
// @summary Apply watertight Manifold Boolean section cutaways for inspection renders.
// @param mode Cutaway mode: "none" | "quarter_90" | "stepped_90" | "half_180" (defaults to $eb_cutaway).
// @param box_size Side length of cutting cube (mm).
// @param step_offset Step offset (mm) for "stepped_90": removes x > step_offset && y < -step_offset.
// @param y_shift Y plane offset (mm) for "half_180": removes y < y_shift.
module eb_apply_cutaway(mode = undef, box_size = 1600, step_offset = 0, y_shift = -2) {
    m = is_undef(mode) ? (is_undef($eb_cutaway) ? "none" : $eb_cutaway) : mode;
    if (m == "quarter_90") {
        // Remove front-right camera-facing quadrant: x > 0 && y < 0
        difference() {
            children();
            translate([box_size / 2, -box_size / 2, 0])
                cube([box_size, box_size, box_size], center = true);
        }
    } else if (m == "stepped_90") {
        // Stepped concentric 90-degree slice: removes x > step_offset && y < -step_offset
        difference() {
            children();
            translate([box_size / 2 + step_offset, -box_size / 2 - step_offset, 0])
                cube([box_size, box_size, box_size], center = true);
        }
    } else if (m == "half_180") {
        // Remove -Y half-space: y < y_shift
        difference() {
            children();
            translate([0, -box_size / 2 + y_shift, 0])
                cube([box_size, box_size, box_size], center = true);
        }
    } else {
        children();
    }
}

// @module eb_orient_print
// @summary Orient a part flat onto the Z = 0 build plate for FDM export.
// @param rot Rotation vector [rx, ry, rz] applied before Z translation.
// @param z_shift Vertical shift in mm after rotation.
module eb_orient_print(rot = [0, 0, 0], z_shift = 0) {
    translate([0, 0, z_shift])
        rotate(rot)
            children();
}

// @module eb_bom_emit
// @summary Emit a structured EB_BOM JSON echo line when $eb_bom is true.
// @param id Unique part or SKU identifier string.
// @param material Material token or description.
// @param qty Quantity count.
// @param mass_g Estimated unit mass in grams.
// @param note Optional manufacturing/assembly note.
module eb_bom_emit(id, material, qty = 1, mass_g = 0, note = "") {
    if (!is_undef($eb_bom) && $eb_bom == true) {
        echo(str(
            "EB_BOM {\"id\":\"", id,
            "\",\"material\":\"", material,
            "\",\"qty\":", qty,
            ",\"mass_g\":", mass_g,
            ",\"note\":\"", note, "\"}"
        ));
    }
}
