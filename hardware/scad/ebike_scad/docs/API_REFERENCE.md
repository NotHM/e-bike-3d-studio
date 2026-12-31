# `ebike_scad` API Reference

Auto-generated from `// @module`, `// @function`, `// @summary`, `// @param`, `// @subparts`, `// @anchors`, and `// @print_ready` docstrings.

Include everything in one line:

```openscad
include <ebike_scad/std.scad>
```

---

## `core/`

### `core/anchors.scad`

#### `eb_pose` (`function`)

Construct a reusable [position, rotation] pose tuple.

**Parameters:**
- `pos Translation vector [x, y, z] in mm.`
- `rot Euler rotation [rx, ry, rz] in degrees.`

#### `eb_at` (`module`)

Transform children by an eb_pose([pos, rot]) anchor.

**Parameters:**
- `pose Pose list [pos, rot] (or [pos]).`

#### `eb_lookup` (`function`)

Lookup key in an association list [[k, v], ...].

**Parameters:**
- `alist List of [key, value] pairs.`
- `key Key to match.`
- `default Value returned if key is not present.`

#### `eb_subpart_enabled` (`function`)

Test whether a subpart id is active under $eb_subpart ("all", string, or list).

**Parameters:**
- `id Subpart identifier string.`

#### `eb_apply_cutaway` (`module`)

Apply watertight Manifold Boolean section cutaways for inspection renders.

**Parameters:**
- `mode Cutaway mode: "none" | "quarter_90" | "stepped_90" | "half_180" (defaults to $eb_cutaway).`
- `box_size Side length of cutting cube (mm).`
- `step_offset Step offset (mm) for "stepped_90": removes x > step_offset && y < -step_offset.`
- `y_shift Y plane offset (mm) for "half_180": removes y < y_shift.`

#### `eb_orient_print` (`module`)

Orient a part flat onto the Z = 0 build plate for FDM export.

**Parameters:**
- `rot Rotation vector [rx, ry, rz] applied before Z translation.`
- `z_shift Vertical shift in mm after rotation.`

#### `eb_bom_emit` (`module`)

Emit a structured EB_BOM JSON echo line when $eb_bom is true.

**Parameters:**
- `id Unique part or SKU identifier string.`
- `material Material token or description.`
- `qty Quantity count.`
- `mass_g Estimated unit mass in grams.`
- `note Optional manufacturing/assembly note.`

### `core/config.scad`

#### `eb_fn` (`function`)

Return LOD-scaled curve/cylinder tessellation count for a named tier.

**Parameters:**
- `tier "fine" | "med" | "low" | "tube"`

#### `eb_fastener_spec` (`function`)

ISO 4762 metric socket-head fastener dimension table (mm).

**Parameters:**
- `size "M3" | "M4" | "M5" | "M6" | "M8" | "M10" | "M12"`

**Returns:** [d, clear_d, pilot_d, head_d, head_h, cbore_d, cbore_h, nut_flats, nut_h]

#### `eb_material_rgb` (`function`)

Lookup normalized RGB triple for a semantic white-label material token.

**Parameters:**
- `mat Material name string or explicit [r, g, b] triple.`

#### `eb_color` (`module`)

Apply semantic white-label material color when $eb_colors is true.

**Parameters:**
- `mat Semantic material token or explicit [r, g, b] color list.`
- `alpha Opacity in [0, 1].`

#### `eb_assert_wall` (`module`)

Assert structural wall thickness meets EB_MIN_WALL (2.0 mm).

**Parameters:**
- `w Wall thickness in mm.`
- `ctx Optional context label for diagnostics.`

#### `eb_assert_clearance` (`module`)

Assert clearance/ligament meets a specified minimum threshold (mm).

**Parameters:**
- `c Measured clearance in mm.`
- `min_c Minimum allowed clearance in mm.`
- `ctx Optional context label for diagnostics.`

#### `eb_three_to_scad` (`function`)

Convert Three.js coordinates (m: +X fwd, +Y up, +Z right) to OpenSCAD (mm: +X fwd, +Y left, +Z up).

**Parameters:**
- `p 3D point [x, y, z] in meters.`

#### `eb_scad_to_three` (`function`)

Convert OpenSCAD coordinates (mm: +X fwd, +Y left, +Z up) to Three.js (m: +X fwd, +Y up, +Z right).

**Parameters:**
- `p 3D point [x, y, z] in millimeters.`

### `core/math.scad`

#### `eb_vlen` (`function`)

Euclidean norm of a 2D or 3D vector.

**Parameters:**
- `v Input vector [x, y] or [x, y, z].`

#### `eb_vnorm` (`function`)

Unit vector parallel to v (safe fallback for near-zero length).

**Parameters:**
- `v Input 2D or 3D vector.`

#### `eb_vsub` (`function`)

Vector difference a - b (2D or 3D).

**Parameters:**
- `a First vector.`
- `b Second vector.`

#### `eb_vadd` (`function`)

Vector sum a + b (2D or 3D).

**Parameters:**
- `a First vector.`
- `b Second vector.`

#### `eb_vscale` (`function`)

Scalar multiplication v * s (2D or 3D).

**Parameters:**
- `v Input vector.`
- `s Scalar multiplier.`

#### `eb_vdot` (`function`)

Dot product a . b (2D or 3D).

**Parameters:**
- `a First vector.`
- `b Second vector.`

#### `eb_vcross` (`function`)

3D cross product a x b.

**Parameters:**
- `a First 3D vector.`
- `b Second 3D vector.`

#### `eb_vlerp` (`function`)

Linear interpolation between vectors a and b at parameter t.

**Parameters:**
- `a Start vector.`
- `b End vector.`
- `t Interpolation factor (0 -> a, 1 -> b).`

#### `eb_sum` (`function`)

Recursive sum of a numeric list (0 for empty list).

**Parameters:**
- `list List of numbers.`
- `i Internal start index.`

#### `eb_cumsum` (`function`)

Cumulative prefix sum of a numeric list.

**Parameters:**
- `list List of numbers.`

#### `eb_mod360` (`function`)

Wrap any angle in degrees into [0, 360).

**Parameters:**
- `a Angle in degrees.`

#### `eb_rot_vec` (`function`)

Rotate 3D vector v around unit axis by deg degrees (Rodrigues formula).

**Parameters:**
- `v 3D vector to rotate.`
- `axis Rotation axis vector (normalized internally).`
- `deg Rotation angle in degrees.`

#### `eb_frame_from_tangent` (`function`)

Build a right-handed orthonormal frame [n, b, t_hat] with n x b = t_hat.

**Parameters:**
- `t Tangent direction vector.`
- `ref_up Preferred up reference vector.`

#### `eb_catmull_rom` (`function`)

Smooth Catmull-Rom spline interpolating 2D or 3D control points.

**Parameters:**
- `pts List of control points.`
- `segs_per_span Subdivisions per segment between consecutive control points.`

#### `eb_bezier_3d` (`function`)

Evaluate a cubic Bezier curve between p0 and p3 with control handles p1, p2.

**Parameters:**
- `p0 Start point.`
- `p1 First control point.`
- `p2 Second control point.`
- `p3 End point.`
- `segs Number of segments (returns segs + 1 points).`

#### `eb_profile_circle` (`function`)

CCW 2D circle polygon.

**Parameters:**
- `r Radius (mm).`
- `n Vertex count.`
- `cx Center X offset.`
- `cy Center Y offset.`

#### `eb_profile_ellipse` (`function`)

CCW 2D ellipse polygon.

**Parameters:**
- `rx X semi-axis radius (mm).`
- `ry Y semi-axis radius (mm).`
- `n Vertex count.`

#### `eb_profile_rounded_rect` (`function`)

CCW 2D rounded rectangle centered at origin.

**Parameters:**
- `w Width along X (mm).`
- `h Height along Y (mm).`
- `r Corner fillet radius (mm).`
- `segs Arc segments per corner.`

#### `eb_profile_slot` (`function`)

CCW 2D oblong slot centered at (cx, cy) aligned with X axis.

**Parameters:**
- `cx Center X.`
- `cy Center Y.`
- `len Overall slot length along X.`
- `width Slot width along Y.`
- `segs Arc segments per semicircle end.`

#### `eb_profile_superellipse` (`function`)

CCW 2D superellipse profile centered at origin.

**Parameters:**
- `hw Half-width along X (mm).`
- `hh Half-height along Y (mm).`
- `e Exponent (1.0=ellipse, 0.52=squircle, <0.3=boxy).`
- `n Vertex count.`

#### `eb_profile_fender_crown` (`function`)

CCW closed cross-section of a crowned fender arch with uniform wall thickness.

**Parameters:**
- `width Overall fender width (mm).`
- `crown_h Outer arch crown height above skirts (mm).`
- `wall Radial wall thickness (mm).`
- `n Number of samples across outer and inner arcs.`

#### `eb_profile_hydroform` (`function`)

CCW tapered hydroformed bicycle tube cross-section.

**Parameters:**
- `w Width along X (mm).`
- `h Height along Y (mm).`
- `taper Vertical taper factor [-0.45 .. 0.45].`
- `n Vertex count.`

#### `eb_profile_waisted_link` (`function`)

CCW figure-8 waisted roller chain link plate centered at origin.

**Parameters:**
- `pitch Pin-to-pin pitch (mm, ISO 12.70).`
- `h_end Outer end boss diameter (mm).`
- `waist_ratio Waist height as fraction of h_end (0.55..0.95).`
- `segs Arc samples per end circle.`

### `core/sweep_loft.scad`

#### `eb_sweep` (`module`)

Sweep a 2D closed profile along a 3D path using rotation-minimizing Bishop frames.

**Parameters:**
- `path List of 3D points [[x,y,z], ...].`
- `profile Closed 2D polygon [[u,v], ...] (auto-oriented CCW).`
- `closed If true, close path into a seamless loop without twist jump.`
- `caps If true and not closed, cap start and end faces watertight.`
- `scale_list Optional per-station scale (scalar or [sx, sy] per point).`
- `twist_deg Total progressive twist angle along the path (degrees).`

#### `eb_tube_between` (`module`)

Watertight swept cylindrical tube between 3D endpoints p1 and p2.

**Parameters:**
- `p1 Start point [x, y, z].`
- `p2 End point [x, y, z].`
- `r Tube radius (mm).`
- `fn Optional radial tessellation count (defaults to eb_fn("tube")).`

#### `eb_curved_tube` (`module`)

Watertight swept tube along a 3D polyline (zero sphere-hull artifacts).

**Parameters:**
- `pts List of 3D polyline vertices.`
- `r Tube radius (mm).`
- `closed If true, close loop seamlessly.`
- `fn Optional radial tessellation count (defaults to eb_fn("tube")).`

#### `eb_loft_skin` (`module`)

Watertight polyhedron skinning an ordered list of equal-count 3D rings.

**Parameters:**
- `stations List of 3D point rings [ring_0, ring_1, ...].`
- `close_caps If true, cap front and rear station faces.`

#### `eb_station_superellipse` (`function`)

Build a 3D superellipse cross-section ring in the YZ plane at X = x.

**Parameters:**
- `x Longitudinal X station coordinate (mm).`
- `hw Half-width in Y (mm).`
- `z_bot Bottom Z coordinate (mm).`
- `z_top Top Z coordinate (mm).`
- `crown Optional top crown bulge added over +Z arch (mm).`
- `groove_d Optional central bottom/top longitudinal groove depth (mm).`
- `n Number of ring vertices.`

#### `eb_loft_shell` (`module`)

Watertight constant-wall hollow lofted shell from outer station rings.

**Parameters:**
- `outer_stations List of 3D point rings defining the exterior loft.`
- `wall_mm Minimum side wall thickness (mm, asserted >= EB_MIN_WALL).`
- `floor_t Minimum bottom floor thickness (mm).`
- `open_top If true, opens the top face cleanly for tray/tub enclosures.`
- `cap_front If true, retains solid front end wall of thickness wall_mm.`
- `cap_rear If true, retains solid rear end wall of thickness wall_mm.`

#### `eb_helical_spring` (`module`)

Watertight helical coil spring swept via Bishop frames around the Z axis.

**Parameters:**
- `coil_r Mean coil radius (mm).`
- `wire_r Wire cross-section radius (mm).`
- `length Overall spring length along Z (mm).`
- `turns Total active + end coil turns.`
- `flat_ends If true, smoothly tapers pitch at ends for flat perch seating.`
- `segs_per_turn Path samples per full 360-degree turn.`

#### `eb_rounded_box` (`module`)

Watertight rounded-corner box centered at origin.

**Parameters:**
- `size [sx, sy, sz] outer dimensions (mm).`
- `r Vertical corner fillet radius (mm).`
- `segs Arc subdivisions per corner.`

#### `eb_chamfered_box` (`module`)

Watertight beveled/chamfered rounded box centered at origin.

**Parameters:**
- `size [sx, sy, sz] outer dimensions (mm).`
- `bevel Top/bottom 45-degree chamfer height (mm).`
- `r Vertical corner fillet radius (mm).`
- `segs Arc subdivisions per corner.`

---

## `hardware/`

### `hardware/bearings_joints.scad`

#### `eb_bearing_spec` (`function`)

Lookup standard deep-groove ball bearing dimensions [od, id, w, n_balls].

**Parameters:**
- `spec Bearing code ("608-2RS" | "6000-2RS" | "6004-2RS" | "6805-2RS").`

#### `eb_bearing_ball` (`module`)

Deep-groove sealed ball bearing (axis Z, centered at Z = 0).

**Parameters:**
- `spec Standard bearing designation ("608-2RS", "6000-2RS", "6004-2RS", "6805-2RS").`
- `od Optional OD override (mm, 0 = spec).`
- `id Optional ID override (mm, 0 = spec).`
- `w Optional width override (mm, 0 = spec).`
- `ceramic If true, uses white silicon-nitride balls; else chrome steel balls.`
- `n_balls Optional ball count override (0 = spec).`

#### `eb_bearing_slewing_ru` (`module`)

Crossed-roller RU-style slewing ring bearing (axis Z, centered at Z = 0).

**Parameters:**
- `r_in Inner bore radius (mm).`
- `r_out Outer rim radius (mm).`
- `height Axial thickness (mm).`
- `roller_d Crossed cylindrical roller diameter (mm).`
- `n_rollers Total alternating +45/-45 degree roller count.`
- `race_clear Radial clearance gap between inner and outer race rings (mm).`

#### `eb_heim_joint` (`module`)

Spherical rod-end heim joint (eyelet axis along Z, threaded shank along +X).

**Parameters:**
- `od Outer eyelet diameter (mm).`
- `bore_d Spherical inner bore diameter (mm).`
- `thick Eyelet housing thickness along Z (mm).`
- `shank_d Threaded shank diameter (mm).`
- `shank_len Shank length extending along +X (mm).`

#### `eb_folding_clevis` (`module`)

Machined twin-ear folding clevis yoke with optional quick-release lock pin.

**Parameters:**
- `width Overall width across both ears along Y (mm).`
- `height Vertical ear height along Z (mm).`
- `depth Depth along X from base face to ear tip (mm).`
- `pin_d Pivot/lock pin bore diameter (mm).`
- `with_qr_pin If true, includes stainless pivot pin and folding cam lever.`

#### `eb_folding_frame_clamp` (`module`)

Split CNC frame folding hinge clamp with knuckle barrel & QR cam lever (tube along X).

**Parameters:**
- `tube_d Main frame tube diameter (mm).`
- `len Clamp axial length along X (mm).`
- `flange_h Height of latch clasp ear along Z (mm).`

### `hardware/billet_plates.scad`

#### `eb_cnc_pocket_plate` (`module`)

Double-sided CNC billet plate with rounded endmill-filleted lightening pockets.

**Parameters:**
- `outer_poly 2D polygon points [[x, y], ...] defining plate perimeter.`
- `pockets List of 2D pocket polygons (each filleted internally by fillet_r).`
- `bolt_holes List of [x, y, d] through-hole specs.`
- `thick Overall plate thickness along Z (mm).`
- `web_thick Center structural web thickness between pockets (mm, asserted >= EB_MIN_WALL).`
- `fillet_r Internal CNC endmill corner radius (mm).`

#### `eb_axle_dropout` (`module`)

Forged axle dropout block in XZ plane (thickness t along Y) with downward wheel slot.

**Parameters:**
- `w Dropout width along X (mm).`
- `h Dropout height along Z (mm).`
- `t Thickness along Y (mm).`
- `axle_d Axle clearance bore / slot width (mm).`

#### `eb_torque_arm` (`module`)

Slotted billet anti-rotation torque arm plate centered at axle bore [0, 0, 0].

**Parameters:**
- `arm_len Arm reach along +X (mm).`
- `thick Plate thickness along Z (mm).`
- `axle_flat_w Anti-rotation flat-to-flat slot width (mm).`
- `axle_d Axle bore major diameter (mm).`

#### `eb_truss_plate_xz` (`module`)

Laser-cut gusset / truss plate in XZ plane (extruded along Y, centered at Y = 0).

**Parameters:**
- `outer_pts 2D polygon vertices [[x, z], ...].`
- `holes List of 2D cutout polygon vertex lists.`
- `thick_y Plate thickness along Y (mm).`

#### `eb_truss_plate_xy` (`module`)

Laser-cut gusset / truss plate in XY plane (extruded along Z, centered at Z = 0).

**Parameters:**
- `outer_pts 2D polygon vertices [[x, y], ...].`
- `holes List of 2D cutout polygon vertex lists.`
- `thick_z Plate thickness along Z (mm).`

### `hardware/electrical_hardware.scad`

#### `eb_pcb_annular` (`module`)

Annular BMS PCB ring with QFN ICs, MOSFET heatsinks, copper lugs & JST header.

**Parameters:**
- `r_in Inner bore radius (mm).`
- `r_out Outer board radius (mm).`
- `pcb_h FR4 substrate thickness (mm).`
- `n_ic Number of QFN balancing IC packages.`
- `n_mosfet Number of aluminum MOSFET heatsink blocks.`
- `n_lugs Number of radial copper power busbar lugs & mount holes.`

#### `eb_julet_9pin` (`module`)

Waterproof 9-pin Julet phase & BMS harness connector boot (axis Z).

**Parameters:**
- `od Outer coupling collar diameter (mm).`
- `len Overall connector length along Z (mm).`

#### `eb_charge_port` (`module`)

Recessed frame charge port bezel with articulated dust flap ($eb_open).

**Parameters:**
- `type Port style: "ccs" | "barrel".`
- `open_ratio Optional flap open ratio [0..1] (defaults to $eb_open).`

#### `eb_led_halo_channel` (`module`)

Recessed aluminum LED heatsink ring with smoked polycarbonate COB diffuser.

**Parameters:**
- `r Diffuser centerline radius (mm).`
- `channel_w Radial channel width (mm).`
- `channel_h Axial channel depth (mm).`
- `diffuser_r Diffuser bead cross-section radius (mm).`

#### `eb_battery_cell_array` (`module`)

Matrix of cylindrical lithium cells with terminals and nickel interconnect strips.

**Parameters:**
- `cols Number of columns along X.`
- `rows Number of rows along Y.`
- `cell_d Cell outer diameter (mm, 21700 nominal = 21.2).`
- `cell_h Cell height along Z (mm, 21700 nominal = 70.0).`
- `pitch Center-to-center spacing (mm).`

#### `eb_cooling_fin_ring` (`module`)

Radial heat-dissipation cooling fin ring around the Z axis.

**Parameters:**
- `r_in Inner fin root radius (mm).`
- `r_out Outer fin tip radius (mm).`
- `h Axial fin height along Z (mm).`
- `n_fins Nominal fin count at LOD 0.`
- `fin_w Tangential fin thickness (mm).`

#### `eb_o_ring_groove_cut` (`module`)

Subtractable annular O-ring gland seal groove cutter (axis Z).

**Parameters:**
- `r_mid Groove centerline radius (mm).`
- `groove_w Radial groove width (mm).`
- `groove_d Axial groove half-depth (mm).`
- `z_pos Z center position of groove (mm).`

### `hardware/fasteners.scad`

#### `eb_bolt_shcs` (`module`)

ISO 4762 socket-head cap screw (axis +Z, underside of head at Z = 0).

**Parameters:**
- `size Metric size token ("M3".."M12").`
- `shank_len Shank length extending along -Z (mm).`
- `d Optional nominal diameter override (mm, 0 = table).`
- `head_d Optional head OD override (mm, 0 = table).`
- `head_h Optional head height override (mm, 0 = table).`

#### `eb_bolt_button` (`module`)

ISO 7380 domed button-head socket screw (axis +Z, underside at Z = 0).

**Parameters:**
- `size Metric size token ("M3".."M12").`
- `shank_len Shank length extending along -Z (mm).`
- `d Optional nominal diameter override (mm, 0 = table).`
- `head_d Optional head OD override (mm, 0 = ~1.75*d).`
- `head_h Optional head height override (mm, 0 = ~0.55*d).`

#### `eb_bolt_csink` (`module`)

ISO 10642 90-degree countersunk flat-head screw (flush top at Z = 0).

**Parameters:**
- `size Metric size token ("M3".."M12").`
- `shank_len Total length from flush top along -Z (mm).`
- `d Optional nominal diameter override (mm, 0 = table).`
- `head_d Optional countersink head OD override (mm, 0 = ~2.0*d).`
- `head_h Optional cone height override (mm, 0 = (head_d - d)/2).`

#### `eb_nut_nyloc` (`module`)

DIN 985 / flanged hex nylon-insert locknut centered at Z = 0.

**Parameters:**
- `size Metric size token ("M3".."M12").`
- `bore_d Optional bore diameter override (mm, 0 = nominal d).`
- `flats Optional hex across-flats override (mm, 0 = table).`
- `h Optional overall height override (mm, 0 = table * 1.25).`

#### `eb_washer` (`module`)

ISO 7089 flat washer centered at Z = 0.

**Parameters:**
- `size Metric size token ("M3".."M12").`
- `od Optional outer diameter override (mm, 0 = ~2.0*d).`
- `id Optional inner diameter override (mm, 0 = clearance d).`
- `t Optional thickness override (mm, 0 = ~0.2*d, min 0.8).`

#### `eb_heatset_insert` (`module`)

Knurled brass heat-set threaded insert centered at Z = 0.

**Parameters:**
- `size Metric size token ("M3".."M12").`
- `od Optional outer body diameter override (mm, 0 = ~1.5*d).`
- `id Optional internal bore override (mm, 0 = pilot d).`
- `len Optional insert length override (mm, 0 = ~1.8*d).`

#### `eb_hole_cut` (`module`)

Subtractable fastener clearance hole with optional counterbore or countersink.

**Parameters:**
- `size Metric size token ("M3".."M12").`
- `depth Through-hole length along Z (mm).`
- `cbore If true, adds ISO 4762 counterbore at top (+Z) face.`
- `csink If true, adds 90-degree countersink cone at top (+Z) face.`
- `edge_dist Optional edge ligament distance (mm); asserted >= EB_MIN_LIGAMENT if set.`
- `center If true, main hole is centered at Z = 0; else extends downward from Z = 0.`

---

## `wheels/`

### `wheels/brakes.scad`

#### `brakes` (`module` · print-ready: `true`)

Disc brake rotors (ISO 6-bolt drilled/wave), perimeter wave rings, and symmetric slotted twin/quad-piston hydraulic brake calipers.

#### `eb_disc_rotor` (`module` · print-ready: `true`)

ISO 6-bolt cross-drilled or wave disc brake rotor in XZ plane (normal +Y).

**Parameters:**
- `od Rotor outer diameter in mm (160/180/203/220/250 supported; overridden if radius > 0).`
- `thick Friction track thickness along Y (mm).`
- `bcd Mounting bolt-circle diameter in mm (ISO 6-bolt = 44 mm).`
- `style Rotor profile style: "drilled" | "wave".`
- `radius Optional outer radius override in mm (0 = use od / 2).`

**Subparts:** `friction_track, spider_carrier, mount_flange, carrier_bobbins`

**Anchors:** `axle_center=[0,0,0]`

#### `eb_perimeter_wave_rotor` (`module` · print-ready: `true`)

Multi-lobe wavy perimeter brake ring in XZ plane (normal +Y) for hubless drives.

**Parameters:**
- `r_in Nominal inner wave radius (mm).`
- `r_out Nominal outer wave radius (mm).`
- `lobes Number of perimeter sinusoidal wave lobes.`
- `thick Axial ring thickness along Y (mm).`

**Subparts:** `wave_ring`

**Anchors:** `axle_center=[0,0,0]`

#### `eb_caliper_hydraulic` (`module` · print-ready: `true`)

True symmetric slotted twin/quad-piston hydraulic brake caliper straddling Y = 0. Guarantees throat_w = rotor_thick + 2 * throat_clear (>= 6 mm), >= 7 mm wall per piston half, and strict inboard/outboard envelope |Y| <= body_d / 2.

**Parameters:**
- `pistons Opposed piston count: 2 (twin) or 4 (quad).`
- `body_w Tangential caliper length along X (mm).`
- `body_h Radial caliper height along Z (mm).`
- `body_d Total axial caliper thickness along Y (mm); max |Y| strictly <= body_d / 2.`
- `rotor_thick Target disc rotor thickness (mm).`
- `throat_clear Per-side running clearance between rotor face and caliper throat wall (mm).`
- `mount Mounting flange style: "post" | "radial".`
- `accent_mat Semantic material token for anodized piston/side accent plates.`

**Subparts:** `housing, piston_bosses, accent_plates, bridge, pad_bolts, banjo, bleed_nipple, mount_ears`

**Anchors:** `rotor_plane=[0,0,0], banjo_port=[body_w*0.36,0,body_h*0.44]`

### `wheels/hubless_donut_motor.scad`

#### `hubless_donut_motor` (`module` · print-ready: `false`)

Parameterized hubless direct-drive donut motor wheel with exact radial airgap verification, crossed-roller RU slewing ring, perimeter wave brake rotor, and radial-mount 4-piston hydraulic caliper.

#### `eb_hubless_stator` (`module`)

Stationary stator ring with internal passive cooling fins, laminated poles, copper winding blocks, outer shoes at r_stator_out, and forward terminal block.

#### `eb_hubless_slewing_bearing` (`module`)

Crossed-roller RU-style slewing ring bearing seated axially clear of stator coils.

#### `eb_hubless_rotor` (`module`)

Rotating back-iron rotor carrier with L-flange and N/S arc magnets strictly at r_magnet_in.

#### `eb_hubless_rim_tire` (`module`)

Detachable outer CNC rim ring and wide sport donut tire (strictly max_r <= tire_od / 2).

#### `eb_hubless_wave_disc` (`module`)

24-lobe wavy perimeter brake ring mounted on the left (+Y) side of the hubless wheel.

#### `eb_hubless_radial_caliper` (`module`)

Radial-mount 4-piston hydraulic caliper straddling the perimeter wave disc at Y = +76 mm.

#### `eb_hubless_donut_motor` (`module` · print-ready: `false`)

Complete parameterized hubless direct-drive donut motor wheel assembly with strict radial airgap assertion (r_magnet_in - r_stator_out == airgap_mm).

**Parameters:**
- `bore_r Inner open bore radius (mm).`
- `airgap_mm Exact magnetic radial airgap clearance (mm, asserted >= 0.5 mm).`
- `n_stator Number of laminated stator poles/windings.`
- `n_magnets Number of alternating N/S rotor neodymium magnets.`
- `n_fins Number of internal passive air-cooling fins.`
- `tire_od Strict maximum outer tire diameter (mm).`
- `tire_w Overall tire section width along Y (mm).`

**Subparts:** `stator, slewing_bearing, rotor, rim_tire, wave_disc, radial_caliper`

**Anchors:** `axle_center=[0,0,0], disc_plane=[0,76,0]`

### `wheels/structural_battery_hub.scad`

#### `structural_battery_hub` (`module` · print-ready: `false`)

14-subpart carbon/silicon structural battery hub motor wheel with sealed box-section rim cavity, concentric solid-state stack, LED halos, busbar aero spokes, 24-pole Halbach rotor, 18-slot stator, BMS PCB, ceramic bearings, ISO 606 7-speed cassette, and auto-aligned outboard disc rotor.

#### `eb_sbh_tire_rim` (`module`)

Pneumatic tire, sealed box-section monocoque CFRP rim, and centered valve stem.

#### `eb_sbh_anode` (`module`)

Rim-wall Si/C structural anode ring with 24 axial cooling/busbar grooves & copper trim.

#### `eb_sbh_electrolyte` (`module`)

Solid-state polymer electrolyte separator ring with dual anti-flashover edge flanges.

#### `eb_sbh_cathode` (`module`)

CFRP structural cathode ring, aluminum seating collar & 6 copper collector tabs.

#### `eb_sbh_led_halos` (`module`)

Dual recessed inner-rim LED halo tracks axially clear of the aero spokes.

#### `eb_sbh_spokes_busbars` (`module`)

Six filleted monocoque CFRP aero spokes with optional exposed internal copper busbars.

#### `eb_sbh_hub_barrel` (`module`)

Filament-wound CFRP hub barrel with dual O-ring seal grooves and 6 bolt bosses.

#### `eb_sbh_halbach_rotor` (`module`)

Silicon-steel back-iron ring and 24 alternating N/S Halbach neodymium magnets.

#### `eb_sbh_stator_coils` (`module`)

18-tooth T-shaped silicon-steel laminated stator core with copper bobbins & tie rings.

#### `eb_sbh_battery_21700_core` (`module`)

All-battery hub core: concentric anode/electrolyte sleeves, 28 blue 21700 cells, and dual radial copper collector busbar rings (active when battery_only = true).

#### `eb_sbh_bms_pcb` (`module`)

Annular FR4 BMS PCB ring with 12 ICs, 6 MOSFET heatsinks & radial copper lugs.

#### `eb_sbh_bearings_axle` (`module`)

Dual 6004-2RS ceramic ball bearings, hollow chromoly torque axle, M14 locknuts & Julet 9-pin.

#### `eb_sbh_endcaps` (`module`)

Dual CFRP endcaps with bearing bores, raised left disc boss, 12 SHCS bolts & sliding right cover.

#### `eb_sbh_brake_disc` (`module`)

Outboard disc brake rotor auto-aligned strictly clear of endcap SHCS bolt heads (>= 72 mm).

#### `eb_sbh_cassette` (`module`)

7-speed ISO 606 (12.70 mm pitch) freewheel cassette and splined carrier body.

#### `eb_structural_hub_wheel` (`module` · print-ready: `false`)

Unified composable 14-subpart CF/Si Structural Battery Hub Motor wheel honoring $eb_subpart, $eb_cutaway, $eb_explode, $eb_open, and $eb_lod.

**Parameters:**
- `outer_r Strict outer tire radius in mm (exact Z = 0 grounding).`
- `tube_r Tire cross-section profile radius in mm.`
- `tread_style Tire tread style: "street" | "knobby" | "mx_knobby".`
- `disc_side Side for brake rotor: +1 = left (+Y), -1 = right (-Y).`
- `disc_r Brake rotor outer radius in mm.`
- `battery_only If true, replaces Halbach rotor/stator with 28-cell 21700 battery core.`

**Subparts:** `tire_rim, anode, electrolyte, cathode, led_halos, spokes_busbars, hub_barrel, halbach_rotor, stator_coils, battery_21700_core, bms_pcb, bearings_axle, endcaps, brake_disc, cassette`

**Anchors:** `axle_center=[0,0,0], disc_plane=[0,disc_side*72,0]`

### `wheels/tires_rims.scad`

#### `tires_rims` (`module` · print-ready: `true`)

Pneumatic tire carcasses (street/knobby/mx_knobby/donut), double-wall and sealed box-section CFRP rims, 3-cross wire / split-5 / aero-disc / monocoque CFRP busbar spokes, and composable fat wheel assembly.

#### `eb_tire_carcass` (`module` · print-ready: `true`)

Watertight revolved pneumatic tire carcass (axle along Y, strictly max_r <= outer_r).

**Parameters:**
- `outer_r Maximum outer tire radius in mm (strict Z = 0 grounding cap).`
- `tube_r Nominal tire cross-section radius / profile height in mm.`
- `tread Tread style: "street" | "knobby" | "mx_knobby" | "donut".`

**Subparts:** `carcass, tread_lugs`

**Anchors:** `axle_center=[0,0,0]`

#### `eb_rim_double_wall` (`module` · print-ready: `true`)

Watertight double-wall bicycle/moto wheel rim revolved around the Y axle.

**Parameters:**
- `rim_outer_r Outer rim bead seat radius (mm).`
- `rim_inner_r Inner rim spoke-bed radius (mm).`
- `hw Rim axial half-width along Y (mm).`

#### `eb_rim_monocoque_sealed` (`module` · print-ready: `true`)

Closed box-section monocoque CFRP rim sealing an internal rim-battery cavity.

**Parameters:**
- `rim_outer_r Outer rim bead seat radius (mm).`
- `liner_r Inner carbon liner wall radius (mm).`
- `cheek_z Axial half-width of the inner rim cheek (mm).`
- `cavity_r_in Inner radius of sealed internal battery cavity (mm).`
- `cavity_r_out Outer radius of sealed internal battery cavity (mm).`
- `cavity_h Full axial height of internal battery cavity along Y (mm).`

#### `eb_spokes_wire_3cross` (`module` · print-ready: `false`)

Tangential 3-cross wire spoke lacing built with eb_tube_between (axle along Y).

**Parameters:**
- `flange_r Hub flange spoke-hole circle radius (mm).`
- `flange_z Axial half-spacing of hub flanges along Y (mm).`
- `rim_inner_r Inner rim spoke-bed radius (mm).`
- `n_spokes Total alternating left/right spoke count.`

#### `eb_spokes_split5` (`module` · print-ready: `true`)

Cast alloy split-5 mag wheel spokes (axle along Y).

**Parameters:**
- `rim_inner_r Inner rim radius where spokes terminate (mm).`
- `thick Axial spoke thickness along Y (mm).`

#### `eb_spokes_aero_disc` (`module` · print-ready: `true`)

Full solid aero-disc wheel cover with 5 recessed mounting bosses (axle along Y).

**Parameters:**
- `rim_inner_r Inner rim radius joined by aero disc (mm).`
- `thick Axial thickness across Y (mm).`

#### `eb_spokes_cfrp_busbar` (`module` · print-ready: `true`)

Sculpted filleted monocoque CFRP aero blades with optional internal copper busbars, axially narrow enough to remain clear of dual inner-rim LED halo channels.

**Parameters:**
- `hub_outer_r Hub barrel outer radius where spokes root (mm).`
- `liner_r Inner rim liner radius where spokes terminate (mm).`
- `thick Axial thickness of the CF aero blades along Y (mm).`
- `n_spokes Number of evenly spaced radial spokes.`
- `show_busbars If true, renders enclosed radial copper busbars inside each spoke.`
- `busbar_w Tangential width of copper power busbar (mm).`

**Subparts:** `hub_collar, aero_blades, copper_busbars`

#### `eb_fat_wheel` (`module` · print-ready: `false`)

Composable fat-tire wheel assembly with selectable tread, spoke architecture, optional hub motor drum, chromoly axle, locknuts, and ISO disc brake rotor.

**Parameters:**
- `outer_r Strict outer tire radius in mm (exact Z = 0 grounding).`
- `tube_r Tire cross-section profile radius in mm.`
- `spoke_style Spoke geometry: "split5" | "wire" | "aero_disc" | "cfrp_busbar".`
- `tread_style Tire tread: "knobby" | "mx_knobby" | "street" | "donut".`
- `has_motor If true, installs enlarged brushless hub motor drum.`
- `disc_side Side for brake rotor: +1 = left (+Y), -1 = right (-Y).`
- `disc_r Brake rotor outer radius in mm.`

**Subparts:** `tire, rim, spokes, hub, axle, disc_rotor`

**Anchors:** `axle_center=[0,0,0], disc_plane=[0,disc_side*68,0]`

---

## `drivetrain/`

### `drivetrain/cranks_derailleur.scad`

#### `eb_bb_shell` (`module` · print-ready: `false`)

Bottom bracket shell (axis along Y) with chamfered bearing-cup shoulders.

**Parameters:**
- `pos Center position [x, y, z] in mm.`
- `width Overall shell width along Y (mm).`
- `od Outer shell diameter (mm).`
- `id Inner bearing bore diameter (mm).`

#### `eb_crankset` (`module` · print-ready: `false`)

Twin sculpted alloy crank arms, BB spindle, and wide platform pedals.

**Parameters:**
- `pos Bottom bracket center [x, y, z] in mm.`
- `arm_len Center-to-center crank arm length (mm).`
- `q_factor Lateral spacing between crank-arm centers (mm).`
- `pedal_w Pedal length along X (mm).`
- `pedal_l Pedal width along Y (mm).`

#### `eb_derailleur_rear` (`module` · print-ready: `false`)

Rear derailleur hanger link, parallelogram body, cage plates, and twin toothed jockey pulleys positioned beneath the active rear cassette cog.

**Parameters:**
- `rx Rear axle X coordinate (mm).`
- `rz Rear axle Z coordinate (mm).`
- `chain_y Active chainline Y coordinate (mm, < 0 for right drive side).`
- `N_rear Active rear cog tooth count.`
- `cage_len Vertical spacing between guide and tension jockey pulleys (mm).`
- `jockey_teeth Tooth count for both jockey pulleys.`
- `b1 Chain inner width (mm).`

#### `eb_chain_guide_tube` (`module` · print-ready: `false`)

Low-friction PTFE chain guide tube between 3D endpoints p1 and p2 with flared entry collars and optional inboard billet support clip to a frame spine.

**Parameters:**
- `p1 Start point [x, y, z] in mm.`
- `p2 End point [x, y, z] in mm.`
- `r Outer tube radius (mm).`
- `clip_y Optional Y plane of inboard support arm (undef = no bracket).`
- `spine_z Optional Z coordinate of frame spine mounting point (undef = no bracket).`

#### `eb_bike_drivetrain_iso606` (`module` · print-ready: `false`)

Complete canonical-frame ISO 606 bike drivetrain assembly: BB shell, crankset, front chainring, multi-speed cassette, closed roller chain, and rear derailleur.

**Parameters:**
- `bb_scad Bottom bracket center [x, y, z] in mm.`
- `rear_scad Rear axle center [x, y, z] in mm.`
- `N_front Front chainring tooth count.`
- `N_rear Active rear cog tooth count (used for exact tangent chain wrapping).`
- `cassette_list Cassette cog tooth counts ordered inboard -> outboard.`
- `active_cog_idx Index in cassette_list aligned at chain_y_scad.`
- `chain_y_scad Active chainline Y coordinate in mm (< 0 right drive side).`
- `arm_len Crank arm length (mm).`
- `b1 Chain inner width (mm).`

### `drivetrain/iso606_chain.scad`

#### `eb_iso606_plate_2d` (`module`)

True concave figure-8 waisted ISO 606 link plate 2D profile with pins at (0, 0) and (EB_ISO_PITCH, 0), built via eb_profile_waisted_link().

**Parameters:**
- `h Outer end-boss plate height (mm).`

#### `eb_chain_inner_link` (`module` · print-ready: `false`)

Watertight inner roller link (pin-0 at origin, pin-1 at +EB_ISO_PITCH X). Includes twin waisted inner plates, pressed bushings, and free-spinning rollers.

**Parameters:**
- `b1 Chain inner width (mm).`
- `include_rollers If true, includes outer cylindrical rollers with axial clearance.`

#### `eb_chain_outer_link` (`module` · print-ready: `false`)

Watertight outer pin link (pin-0 at origin, pin-1 at +EB_ISO_PITCH X). Includes twin waisted outer plates and twin hardened steel pins.

**Parameters:**
- `b1 Chain inner width (mm).`

#### `eb_chain_length_2s` (`function`)

Exact closed-loop tangent chain length (mm) wrapping two ISO 606 sprockets.

**Parameters:**
- `c Center-to-center distance (mm).`
- `N1 First sprocket tooth count.`
- `N2 Second sprocket tooth count.`

#### `eb_chain_solve_center_dist` (`function`)

Solve exact sprocket center distance matching the nearest even integer ISO 606 link count via pure-SCAD Newton-Raphson iteration.

**Parameters:**
- `N1 First sprocket tooth count.`
- `N2 Second sprocket tooth count.`
- `approx_c Approximate desired center-to-center distance (mm).`
- `iters Maximum Newton-Raphson iterations.`

**Returns:** [exact_c, even_links, length_err_mm] with abs(length_err_mm) < 0.001 mm.

#### `eb_chain_path_info_2s` (`function`)

Compute exact external-tangent closed-loop geometry for two sprockets.

**Parameters:**
- `x1, y1 Center of sprocket 1 (mm).`
- `N1 Tooth count of sprocket 1.`
- `x2, y2 Center of sprocket 2 (mm).`
- `N2 Tooth count of sprocket 2.`

**Returns:** [r1, r2, dist, baseA, a_top, a_bot, wrap1, wrap2, t_len, arc1, arc2, total_len, links_even]

#### `eb_chain_sample_2s` (`function`)

Sample [x, y] point along the 2-sprocket closed loop at arc length u (mm).

**Parameters:**
- `info Output tuple of eb_chain_path_info_2s().`
- `x1, y1 Center of sprocket 1 (mm).`
- `x2, y2 Center of sprocket 2 (mm).`
- `u Arc-length position (wrapped modulo total_len).`

#### `eb_chain_loop_2s` (`module` · print-ready: `false`)

Render a full closed ISO 606 roller chain loop in the XY plane around two sprockets.

**Parameters:**
- `x1, y1 Center of sprocket 1 (mm).`
- `N1 Tooth count of sprocket 1.`
- `x2, y2 Center of sprocket 2 (mm).`
- `N2 Tooth count of sprocket 2.`
- `b1 Chain inner width (mm).`
- `phase_mm Arc-length phase shift along the loop (mm).`

#### `eb_chain_multipulley_segments` (`function`)

Build alternating arc/line segment records for an N-pulley closed loop.

**Parameters:**
- `pulleys List of [cx, cy, r, dir] where dir = -1 (CW) or +1 (CCW).`

**Returns:** List of [type (0=arc, 1=line), p0, p1, p2, p3, p4, len].

#### `eb_chain_multipulley_length` (`function`)

Total closed-loop arc length (mm) across all segments.

**Parameters:**
- `segs Segment list returned by eb_chain_multipulley_segments().`

#### `eb_chain_sample_multipulley` (`function`)

Sample [x, y] at arc length s_raw along an N-pulley closed chain loop. Accepts either exclusive prefix sums [0, s0, ...] or inclusive sums (eb_cumsum).

**Parameters:**
- `segs Segment list from eb_chain_multipulley_segments().`
- `cums Cumulative length list (exclusive or inclusive).`
- `total Total loop length (mm).`
- `s_raw Arc-length query (wrapped modulo total).`

#### `eb_chain_loop_multipulley` (`module` · print-ready: `false`)

Render a full closed ISO 606 roller chain loop around an arbitrary N-pulley layout. Enforces even link count and exact loop-closure phase alignment.

**Parameters:**
- `pulleys List of [cx, cy, r, dir] where dir = -1 (CW) or +1 (CCW).`
- `b1 Chain inner width (mm).`
- `phase_mm Arc-length phase shift along the loop (mm).`

### `drivetrain/iso606_sprockets.scad`

#### `eb_iso606_rp` (`function`)

Exact chordal pitch circle radius (mm) for an N-tooth ISO 606 sprocket.

**Parameters:**
- `N Tooth count (integer >= 8).`

#### `eb_iso606_root_r` (`function`)

ISO 606 seating curve radius r_i around each roller center (mm).

**Parameters:**
- `c Radial roller-to-pocket seating clearance (mm).`

#### `eb_iso606_od_r` (`function`)

Nominal outer tip circle radius of an N-tooth ISO 606 sprocket (mm).

**Parameters:**
- `N Tooth count.`

#### `eb_iso606_root_circle_r` (`function`)

Root circle radius measured from sprocket center (mm).

**Parameters:**
- `N Tooth count.`
- `c Radial roller-to-pocket seating clearance (mm).`

#### `eb_iso606_tooth_t` (`function`)

Axial tooth thickness giving per-side running clearance inside chain inner width.

**Parameters:**
- `b1 Chain inner width (mm).`

#### `eb_iso606_sprocket_profile_2d` (`function`)

Build 2D ISO 606 sprocket polygon centered at origin with tooth valley at angle 0. Polar angle is strictly monotonic around origin for all N >= 8 (zero self-intersections).

**Parameters:**
- `N Tooth count (integer >= 8).`
- `c Radial roller-to-pocket seating clearance (mm).`

#### `eb_sprocket` (`module` · print-ready: `true`)

Watertight 3D ISO 606 sprocket lying flat on the XY plane (centered at Z = 0). Tooth valley centers sit at angles k * (360 / teeth), starting at 0 deg.

**Parameters:**
- `teeth Tooth count (must be >= 8).`
- `thickness Axial thickness override in mm (0 = auto from eb_iso606_tooth_t(b1)).`
- `b1 Chain inner width in mm.`
- `bore_d Center bore diameter in mm.`
- `bcd_holes Number of lightening holes for larger chainrings (0 disables).`
- `bcd_d Lightening-hole bolt-circle diameter in mm (0 = auto).`
- `hole_d Lightening-hole diameter in mm (0 = auto).`
- `bevel_tips If true, applies chamfered tooth-tip relief on thick sprockets.`

#### `eb_cassette` (`module` · print-ready: `false`)

Multi-speed ISO 606 toothed cassette stack with active cog centered at Z = 0. Positive Z steps outward from largest (inboard) to smallest (dropout-side) cog.

**Parameters:**
- `cog_teeth List of tooth counts ordered inboard -> outboard.`
- `pitch_z Center-to-center axial cog pitch (mm; 7s=4.80, 10s=3.95).`
- `active_idx Zero-based index of the cog aligned with the Z = 0 chainline plane.`
- `bore_d Freehub spline bore diameter (mm).`

#### `eb_chain_idler` (`module` · print-ready: `false`)

Toothed ISO 606 chain idler pulley (XZ plane, axle along Y) with optional twin chain-keeper flanges, sealed ball bearing, and inboard spine bracket.

**Parameters:**
- `teeth Idler tooth count (>= 8).`
- `b1 Chain inner width (mm).`
- `bore_d Axle bore diameter (mm).`
- `keeper_flanges If true, adds twin anodized side keeper plates.`
- `spine_bracket If true, adds inboard CNC billet bracket stepping to +Y/+Z.`
- `spine_z Vertical offset to frame spine clamp center (+Z, mm).`
- `offset_y Inboard lateral offset from chainline plane to spine (+Y, mm).`

---

## `chassis/`

### `chassis/frames.scad`

#### `eb_frame_tube` (`module` · print-ready: `false`)

Bishop-swept smooth structural frame tube with circular or custom 2D profile.

**Parameters:**
- `pts List of 3D path vertices [[x,y,z], ...].`
- `r Outer tube radius (mm) used when profile is undef.`
- `profile Optional closed 2D cross-section polygon (CCW, centered).`
- `closed If true, close path into a seamless twist-free loop.`
- `smooth If true, interpolate sparse control points via Catmull-Rom spline.`
- `segs_per_span Spline subdivisions per segment when smooth is true.`

**Anchors:** `path start = pts[0], path end = pts[len(pts)-1]`

#### `eb_headtube` (`module` · print-ready: `false`)

Machined steering headtube with stepped bearing cups oriented between p_bot and p_top.

**Parameters:**
- `p_top Upper headset bearing cup center [x, y, z].`
- `p_bot Lower headset bearing cup center [x, y, z].`
- `od Main headtube outer diameter (mm).`
- `id Inner steerer bore diameter (mm).`

**Anchors:** `top_cup = p_top, bottom_cup = p_bot, center = lerp(p_bot, p_top, 0.5)`

#### `eb_swingarm` (`module` · print-ready: `false`)

Symmetric double-sided bowed rear swingarm with pivot sleeve, braces and optional dropouts.

**Parameters:**
- `pivot_p Swingarm pivot axis center [x, y, z] (typically [px, 0, pz]).`
- `axle_x Rear axle X coordinate (mm).`
- `axle_z Rear axle Z coordinate (mm).`
- `half_width Lateral half-width at rear axle Y = +/-half_width (mm).`
- `bow_out_mm Additional outboard clearance bow near tire mid-span (mm).`
- `tube_r Main arm tube radius (mm).`
- `with_dropouts If true, add forged eb_axle_dropout blocks at both axle ends.`

**Anchors:** `pivot = pivot_p, axle_l = [axle_x, half_width, axle_z], axle_r = [axle_x, -half_width, axle_z]`

#### `eb_kickstand` (`module` · print-ready: `false`)

Side kickstand with frame mounting tab, pivot boss, return spring and foot pad strictly grounded at Z = 0.000.

**Parameters:**
- `p_mount Upper frame attachment point [x, y, z].`
- `p_foot Ground contact center [x, y, z] (foot pad always clamped to Z = 0.000 bottom).`

**Anchors:** `mount = p_mount, foot_ground = [p_foot[0], p_foot[1], 0]`

### `chassis/suspension.scad`

#### `eb_ackermann_angles` (`function`)

Compute [left_deg, right_deg] Ackermann wheel yaw angles for a given steering input.

**Parameters:**
- `steer_deg Nominal center steering angle (+ = left turn CCW from +Z, - = right turn).`
- `wheelbase Front-to-rear axle distance (mm).`
- `track Front left-to-right kingpin track width (mm).`

#### `eb_fork_dual_crown` (`module` · print-ready: `false`)

Telescopic dual-crown or inverted USD fork with CNC-pocketed pinch-slot triple clamps, wiper seals, preload adjusters & optional child caliper.

**Parameters:**
- `p_top_l Top center of left fork leg (+Y).`
- `p_top_r Top center of right fork leg (-Y).`
- `p_axle_l Left axle lug center (+Y).`
- `p_axle_r Right axle lug center (-Y).`
- `upper_r Upper stanchion radius (mm). Swapped automatically when usd=true.`
- `lower_r Lower slider radius (mm). Swapped automatically when usd=true.`
- `usd If true, build inverted upside-down fork layout (fat tubes on top).`
- `clamp_style "cnc_pocket" | "billet_solid".`
- `clamp_t1 Fractional height of upper triple clamp along leg [0..1].`
- `clamp_t2 Fractional height of lower triple clamp along leg [0..1].`

**Anchors:** `steerer_top, steerer_bot, axle_l = p_axle_l, axle_r = p_axle_r, caliper_boss (left leg +Y)`

#### `eb_coil_shock` (`module` · print-ready: `false`)

Coil-over hydraulic shock absorber with true Bishop-swept helical spring, preload collars, eyes & orientable piggyback gas reservoir.

**Parameters:**
- `p_top Upper mounting eye center [x, y, z].`
- `p_bot Lower mounting eye center [x, y, z].`
- `spring_r Mean helical coil radius (mm).`
- `wire_r Spring wire radius (mm).`
- `turns Total helical coil turns.`
- `piggyback If true, add external gas reservoir cylinder with manifold bridge.`
- `reservoir_angle_deg Angular orientation of piggyback reservoir around shock axis (deg).`

**Anchors:** `top_eye = p_top, bot_eye = p_bot, center = lerp(p_top, p_bot, 0.5)`

#### `eb_trike_front_suspension` (`module` · print-ready: `false`)

Reverse-trike CNC-pocketed bulkhead, double A-arm wishbones, pushrod bellcranks, steering rack & live Ackermann knuckles driven by $eb_steer_deg.

**Parameters:**
- `track_half Half track width to wheel centerplane (mm).`
- `bulkhead_x Longitudinal X coordinate of bulkhead plane (mm).`
- `axle_z Front stub-axle center height (mm).`
- `z_out Lateral kingpin pivot offset (mm, positive value mirrored +/-Y).`
- `pushrod If true, use inboard pushrod bellcrank rockers & horizontal coil shocks.`
- `steer_deg Optional override for $eb_steer_deg steering input (deg).`

**Anchors:** `bulkhead_center = [bulkhead_x, 0, axle_z], axle_l, axle_r (rotated live with Ackermann steering)`

---

## `body/`

### `body/cockpit_lighting.scad`

#### `eb_handlebars` (`module` · print-ready: `false`)

Bishop-swept smooth handlebars centered at stem clamp [0, 0, 0] in 4 ergonomic styles.

**Parameters:**
- `style "riser" | "ape" | "clipon" | "underseat".`
- `width Tip-to-tip handlebar width along Y (mm).`
- `rise Vertical rise from clamp centerline to grip height (mm).`
- `sweep_deg Rearward grip backsweep angle (deg).`
- `tube_r Standard grip tube outer radius (mm, ISO 22.2 mm OD -> 11.1 mm).`

**Anchors:** `clamp = [0, 0, 0], grip_l / grip_r at outer bar ends`

#### `eb_grip_lever` (`module` · print-ready: `false`)

Ergonomic ribbed lock-on grip with anodized end caps, perch clamp & 2-finger CNC brake lever.

**Parameters:**
- `pos Bar-end mounting center [x, y, z].`
- `side +1 for left side (+Y), -1 for right side (-Y).`
- `grip_len Rubber grip length along Y (mm).`

**Anchors:** `mount = pos`

#### `eb_cockpit_display` (`module` · print-ready: `false`)

Compact waterproof TFT/LCD cockpit display angled toward rider (-X) with bezel, buttons & twin clamp legs.

**Parameters:**
- `pos Center position [x, y, z].`
- `tilt_deg Backward viewing tilt angle around Y (deg).`
- `size [depth_x, width_y, height_z] outer housing dimensions (mm).`

**Anchors:** `mount_center = pos`

#### `eb_headlamp` (`module` · print-ready: `false`)

Forward-facing LED headlamp assembly (+X) in "round", "rect" or "halo" styles.

**Parameters:**
- `style "round" | "rect" | "halo".`
- `outer_r Outer bucket radius for "round" / "halo" (mm).`
- `depth Housing depth along X for "round" / "halo" (mm).`
- `size [depth_x, width_y, height_z] housing size for "rect" style (mm).`

**Anchors:** `mount_center = [0, 0, 0], lens_face = +X`

#### `eb_taillight` (`module` · print-ready: `true`)

Rearward-facing smoked LED taillight (-X) in "flush_fender" or "under_saddle" styles.

**Parameters:**
- `style "flush_fender" | "under_saddle".`
- `width Lamp width along Y (mm).`
- `height Lamp height along Z (mm).`
- `depth Lamp depth along X (mm).`

**Anchors:** `mount_center = [0, 0, 0], lens_face = -X`

#### `eb_tool_roll` (`module` · print-ready: `false`)

Cylindrical stitched leather tool roll oriented along Y with dual buckled straps.

**Parameters:**
- `pos Center position [x, y, z].`
- `radius Outer bag radius (mm).`
- `length Overall bag length along Y (mm).`

**Anchors:** `center = pos`

### `body/compartments.scad`

#### `eb_hinge_knuckles` (`module` · print-ready: `true`)

Interleaving 5-segment knuckle hinge pair centered along Y axis at [0, 0, 0].

**Parameters:**
- `total_len Total hinge barrel length along Y (mm).`
- `knuckle_od Outer knuckle diameter (mm).`
- `pin_d Hinge pin diameter (mm).`
- `clearance Radial pin clearance for moving "lid" knuckles (mm).`
- `axial_clear Axial gap between alternating knuckles (mm).`
- `role "housing" (outer + center 3 knuckles) | "lid" (inner 2 knuckles).`

**Anchors:** `hinge_axis = Y through [0, 0, 0]`

#### `eb_snap_catch_tab` (`module` · print-ready: `true`)

Gravity-safe cantilever snap-fit catch tab with chamfered entry tooth.

**Parameters:**
- `width Tab width along Y (mm).`
- `height Vertical cantilever arm length along -Z (mm).`
- `thick Arm thickness along X (mm).`
- `tooth_depth Catch barb protrusion along +X (mm).`

**Anchors:** `root = [0, 0, 0]`

#### `eb_hollow_box_bay` (`module` · print-ready: `true`)

True hollow rectangular storage enclosure with bottom flush at Z = 0, dividers & M3 bosses.

**Parameters:**
- `size [len_x, width_y, height_z] outer dimensions (mm).`
- `wall Side wall thickness (mm, asserted >= EB_MIN_WALL).`
- `floor_t Bottom floor thickness (mm).`
- `corner_r Outer vertical corner fillet radius (mm).`
- `dividers_x Optional interior divider wall X offsets.`
- `bosses_xy Optional M3 mounting boss [x, y] positions inside floor.`

**Anchors:** `bottom = [0, 0, 0], rim_top = [0, 0, size[2]], rear_hinge_edge = [size[0]/2, 0, size[2]]`

#### `eb_hinged_lid` (`module` · print-ready: `true`)

Flat-bottomed hinged lid matching eb_hollow_box_bay; hinge pivot strictly at [0, 0, 0], lid extends -X.

**Parameters:**
- `span_x Lid length along -X from pivot (mm).`
- `width_y Lid width along Y (mm).`
- `thick_z Lid thickness along Z (mm).`
- `corner_r Outer corner fillet radius (mm).`
- `hinge_len Total knuckle hinge span along Y (mm).`
- `with_snap If true, include cantilever snap-catch tooth at front edge (-X).`
- `with_pull If true, include flush finger pull lip at front edge (-X).`

**Anchors:** `hinge_pivot = [0, 0, 0], center = [-span_x/2, 0, thick_z/2]`

#### `eb_hollow_teardrop_tank` (`module` · print-ready: `false`)

True hollow interior teardrop tank bay via eb_loft_shell with recessed CNC billet filler collar, 6 countersunk M3 bolts & hinged knurled cap.

**Parameters:**
- `stations Optional list of 3D superellipse station rings (defaults to classic cruiser teardrop geometry).`
- `wall_mm Tank shell wall thickness (mm, asserted >= EB_MIN_WALL).`
- `floor_t Tank bottom floor thickness (mm).`
- `filler_pos [x, y, z] center of filler collar mounting flange on top roof.`
- `open_ratio Optional override for $eb_open [0=closed, 1=filler cap open 75 deg].`

**Anchors:** `filler = filler_pos, front_nose = [355, 0, 868]`

#### `eb_hollow_monocoque_bay` (`module` · print-ready: `false`)

Hollow composite monocoque arch bay with optional gullwing side doors and top organizer bay + hinged lid.

**Parameters:**
- `spine_pts Optional list of XZ [[x,z],...] or 3D [[x,y,z],...] arch spine stations.`
- `wall_mm Composite wall thickness (mm, asserted >= EB_MIN_WALL).`
- `width Overall arch lateral width along Y (mm).`
- `gullwing_doors If true, mount articulated left/right gullwing side doors driven by $eb_open.`
- `open_ratio Optional override for $eb_open [0=closed, 1=open].`

**Anchors:** `top_bay_center = [125, 0, 892] (for default spine)`

#### `eb_slide_battery_pack` (`module` · print-ready: `false`)

Removable slide-in lithium battery enclosure with keyed rail grooves (bottom at Z = 0), cooling louvers, charge port & carry handle.

**Parameters:**
- `size [len_x, width_y, height_z] outer casing dimensions (mm).`
- `r Vertical corner fillet radius (mm).`
- `rail_clear Keyed rail slide clearance (mm, asserted >= EB_FDM_SLIP).`
- `with_handle If true, include top carry handle bar.`
- `louvers Number of recessed cooling louver slots per side.`
- `open_ratio Optional override for $eb_open controlling charge port dust flap.`
- `slide_travel Optional explicit slide-out travel distance along +Z when open_ratio > 0 (mm).`

**Anchors:** `bottom = [0, 0, 0], charge_port = [size[0]*0.34, -size[1]/2, size[2]*0.74]`

### `body/fenders_racks.scad`

#### `eb_fender_crowned` (`module` · print-ready: `false`)

Bishop-swept crowned U-profile mudguard centered at origin in XZ plane (width along Y).

**Parameters:**
- `wheel_r Outer tire radius (mm).`
- `tire_hw Half-width of tire cross-section (mm); overall fender width = 2*tire_hw + 14.`
- `radial_gap Minimum radial clearance from tire OD to inner fender skirt (mm, asserted >= EB_FENDER_MIN_GAP).`
- `start_deg Starting sweep angle in XZ plane from +X toward +Z (deg).`
- `end_deg Ending sweep angle in XZ plane from +X toward +Z (deg).`
- `crown_h Crown arch rise above skirt edges (mm).`
- `wall Radial shell thickness (mm, asserted >= EB_MIN_WALL).`

**Anchors:** `wheel_center = [0, 0, 0], inner_r = wheel_r + radial_gap`

#### `eb_fender_stays` (`module` · print-ready: `false`)

Outboard-bowed tubular mudguard stay strut between axle boss and fender mount with billet tabs.

**Parameters:**
- `axle_p Axle-side mounting coordinate [x, y, z].`
- `fender_p Fender-side mounting coordinate [x, y, z].`
- `bow_out_mm Lateral outboard bow clearance away from tire sidewall (mm).`
- `r Stay tube radius (mm).`
- `with_tabs If true, add machined mounting eyelet tabs and M5 bolts at both ends.`

**Anchors:** `axle_mount = axle_p, fender_mount = fender_p`

#### `eb_cargo_rack` (`module` · print-ready: `false`)

Rear tubular cargo rack deck centered at Z = 0 with optional laser-cut strap slots and 4 support legs.

**Parameters:**
- `size [len_x, width_y, thick_z] deck plate dimensions (mm).`
- `tube_r Perimeter rail & support leg tube radius (mm).`
- `leg_h Vertical drop of support legs below rack underside (mm).`
- `slots If true, machine bungee/strap slots into deck plate.`

**Anchors:** `deck_top = [0, 0, size[2]/2], foot_fl/fr/rl/rr at Z = -leg_h`

#### `eb_molle_panel` (`module` · print-ready: `true`)

Laser-cut PALS/MOLLE slotted backplate with 3D arched webbing loops and contrast bar-tacks (rear face normal -X).

**Parameters:**
- `rows Number of horizontal webbing rows.`
- `cols Number of webbing loop columns per row.`
- `pitch_y Horizontal center-to-center loop pitch (mm).`
- `pitch_z Vertical row-to-row pitch (mm).`
- `with_webbing If true, generate genuine 3D raised arched webbing straps.`
- `with_bartacks If true, add contrast crimson bar-tack stitch bands.`

**Anchors:** `center = [0, 0, 0], back_face_normal = [-1, 0, 0]`

#### `eb_folding_backrest` (`module` · print-ready: `false`)

Handlebar-height chopper sissy-bar backrest with CNC billet folding clevises, QR pins, quilted pad & optional 3D MOLLE panel driven by $eb_open.

**Parameters:**
- `height Vertical upright arch height above hinge pivot (mm).`
- `width Center-to-center width between tubular uprights (mm).`
- `rake_deg Rearward tilt angle of backrest pad (deg).`
- `fold_angle_deg Forward fold sweep when open_ratio = 1 (deg).`
- `open_ratio Optional override for $eb_open [0=upright, 1=folded].`
- `molle If true, include rear PALS/MOLLE panel and side webbing loops.`

**Anchors:** `hinge_pivot = [0, 0, 0] (axis along Y), top_arch = [-height*tan(rake_deg), 0, height]`

### `body/seats.scad`

#### `eb_seat_bench` (`module` · print-ready: `false`)

Trail/scrambler bench saddle with molded ABS pan at Z = 0 and recessed transverse stitch channels.

**Parameters:**
- `len Overall saddle length along X (mm).`
- `width Maximum cushion width along Y (mm).`
- `h Overall cushion top height above Z = 0 (mm).`
- `grooves Number of recessed transverse stitch channels.`

**Anchors:** `pan_bottom = [0, 0, 0], front_tip = [len/2, 0, h*0.75], rear_tip = [-len/2, 0, h*0.78]`

#### `eb_seat_cruiser_solo` (`module` · print-ready: `false`)

Wide dished cruiser solo saddle with lumbar kick-up and recessed diagonal diamond quilting.

**Parameters:**
- `len Overall saddle length along X (mm).`
- `width Maximum rear wing width along Y (mm).`
- `h Maximum crown height above pan bottom Z = 0 (mm).`

**Anchors:** `pan_bottom = [0, 0, 0], nose = [len/2, 0, h*0.75]`

#### `eb_seat_tractor_dished` (`module` · print-ready: `false`)

Compound-dished tractor/bobber bucket saddle with pan bottom at Z = 0 and twin swept helical coil springs.

**Parameters:**
- `len Overall seat length along X (mm).`
- `width Overall rear pan width along Y (mm).`
- `with_springs If true, include twin Bishop-swept helical coil springs underneath rear pan.`

**Anchors:** `pan_bottom = [0, 0, 0], front_pivot = [len*0.22, 0, -14]`

#### `eb_seat_mx_tapered` (`module` · print-ready: `false`)

Narrow tapered electric moto-cross saddle with base pan at Z = 0 and recessed traction ribs.

**Parameters:**
- `len Overall length along X (mm).`
- `width Maximum mid-width along Y (mm).`
- `h Overall top height above Z = 0 (mm).`

**Anchors:** `pan_bottom = [0, 0, 0]`

#### `eb_seat_mtb_perineal` (`module` · print-ready: `false`)

Anatomically tapered MTB saddle with central perineal relief channel, Ø7.2 mm rails & CNC clamp.

**Parameters:**
- `len Overall length along X (mm).`
- `width Rear sit-bone width along Y (mm).`
- `with_rails If true, include twin chromoly saddle rails, receiver cups & CNC billet clamp.`

**Anchors:** `pan_bottom = [0, 0, 0], clamp_center = [-len*0.036, 0, -4]`

#### `eb_seat_recumbent_shell` (`module` · print-ready: `false`)

Continuous S-curve mesh/composite recumbent seat shell with side bolsters & neutral headrest (zero brand text).

**Parameters:**
- `spine Optional list of [x, z, half_w] stations (defaults to local datum Z = 0 lowest point).`
- `rail_d Outer diameter of Bishop-swept perimeter aluminum side rails (mm).`

**Anchors:** `pan_bottom = [0, 0, 0]`

#### `eb_seat_tandem_2p` (`module` · print-ready: `false`)

Extended stepped 2-person tandem saddle with recessed stitch channels, carrier rails at Z = 0 & lumbar backrest.

**Parameters:**
- `rider_len Front rider section length along +X (mm).`
- `pass_len Rear passenger section length along -X (mm).`
- `step_z Passenger elevation step height (mm).`
- `back_h Rear lumbar backrest cushion height (mm).`
- `strut_half_w Lateral half-width of carrier rails and backrest struts (mm).`

**Anchors:** `pan_bottom = [0, 0, 0]`

---

## `presets/bike_presets.scad`

Auto-generated from `hardware/specs/models.json` via `sync_specs_to_scad.py`. Exposes `EB_MODEL_IDS`, `EB_<PREFIX>_*` constants, and `eb_model_preset(id)`.
