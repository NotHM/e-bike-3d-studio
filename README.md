# Sparky

**Live 3D Studio (GitHub Pages):** **[https://nothm.github.io/e-bike-3d-studio/](https://nothm.github.io/e-bike-3d-studio/)**

**Sparky** is an interactive white-labeled Three.js 3D studio spanning **3 curated collections** — **Classics** (pure non-electric pedal bikes & trikes), **E-Bikes**, and **E-Motos & Velomobiles** (`01 Wheel` structural battery hub showcase + 12 full vehicles). It features **reusable pre-made Frame & Fork shells** (thick e-bike monocoque clamshells + steering-synced fork armor shrouds + drop-in CNC hardware shells), **3D composite frame & fork clamshell molds**, an **8-subsystem minimalist BOM reducer**, **9 swappable handlebars** with twist-throttle support, **bike-specific openable Bays**, live **Rider Fit IK**, parametric OpenSCAD (`--backend Manifold`) solid tooling, sub-millimeter ISO 606 / ANSI #410 (`12.70 mm` pitch) roller chain & sprocket verification, and MuJoCo physics validation.

## Showcase Gallery (Live Interactive 3D Models)

Click any render below to launch that exact model live on **[Sparky GitHub Pages](https://nothm.github.io/e-bike-3d-studio/)**:

| **01 Wheel — Structural Battery Hub** | **Cruiser E-Bike — Mid-Drive & Smart Teardrop Tank** |
| :---: | :---: |
| [![01 Wheel — Structural Battery Hub](docs/screenshots/01_wheel_structural_hub.png)](https://nothm.github.io/e-bike-3d-studio/?model=wheel_00)<br>[Launch `wheel_00` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=wheel_00) | [![Cruiser E-Bike — Mid-Drive & Smart Tank](docs/screenshots/02_cruiser_chopper.png)](https://nothm.github.io/e-bike-3d-studio/?model=cruiser_02)<br>[Launch `cruiser_02` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=cruiser_02) |

| **Hubless Moto — Standalone Trellis & Hollow Cargo Core** | **Hubless Velomobile — 1P Solo & 2P Inline Tandem** |
| :---: | :---: |
| [![Hubless Moto — Hollow Cargo Core](docs/screenshots/08_hubless_moto.png)](https://nothm.github.io/e-bike-3d-studio/?model=hubless_09)<br>[Launch `hubless_09` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=hubless_09) | [![Hubless Velomobile — 2P Tandem](docs/screenshots/09_hubless_velomobile.png)](https://nothm.github.io/e-bike-3d-studio/?model=velomobile_10)<br>[Launch `velomobile_10` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=velomobile_10) |

| **Classic: Long-John Cargo (Front-Loader Pedal)** | **Classic: Inline Tandem (Dual Gold Chains)** |
| :---: | :---: |
| [![Long-John Cargo Classic](docs/screenshots/10_long_john_cargo.png)](https://nothm.github.io/e-bike-3d-studio/?model=cargo_front_11)<br>[Launch `cargo_front_11` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=cargo_front_11) | [![Classic Tandem Pedal](docs/screenshots/11_classic_tandem.png)](https://nothm.github.io/e-bike-3d-studio/?model=tandem_12)<br>[Launch `tandem_12` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=tandem_12) |

| **Model 01 — Trail Scrambler** | **Model 03 — Cafe Cargo Moped** |
| :---: | :---: |
| [![Model 01 — Trail Scrambler](docs/screenshots/03_trail_scrambler.png)](https://nothm.github.io/e-bike-3d-studio/?model=scrambler_01)<br>[Launch `scrambler_01` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=scrambler_01) | [![Model 03 — Cafe Cargo Moped](docs/screenshots/04_cafe_moped.png)](https://nothm.github.io/e-bike-3d-studio/?model=moped_03)<br>[Launch `moped_03` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=moped_03) |

| **Model 05 — Modular Utility Moped** | **Model 04 — Electric Pit Bike** |
| :---: | :---: |
| [![Model 05 — Modular Utility Moped](docs/screenshots/05_utility_cargo.png)](https://nothm.github.io/e-bike-3d-studio/?model=cargo_05)<br>[Launch `cargo_05` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=cargo_05) | [![Model 04 — Electric Pit Bike](docs/screenshots/07_electric_pit_bike.png)](https://nothm.github.io/e-bike-3d-studio/?model=pitbike_04)<br>[Launch `pitbike_04` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=pitbike_04) |

| **03 Cruiser Trike — Pushrod Tadpole** | **9-Type Handlebar Studio & 3×3 Gallery (`G`)** |
| :---: | :---: |
| [![03 Cruiser Trike — Pushrod Tadpole](docs/screenshots/06_cruiser_trike.png)](https://nothm.github.io/e-bike-3d-studio/?model=rtrike_06)<br>[Launch `rtrike_06` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=rtrike_06) | [![9-Type Handlebar Studio & 3x3 Gallery](docs/screenshots/feature_9_handlebars.png)](https://nothm.github.io/e-bike-3d-studio/?model=scrambler_01)<br>Live-swappable 9 handlebar types (BMX, Flat, Road/Classic Drop, Riser, V High-Rise, Goat-Horn, Butterfly, Bullhorn) with Rider IK & STL export |

### Composite Mold Tooling, BOM Reducer & Pre-Made Framebuilding Shells

| **3D Clamshell Molds & 8-Subsystem BOM Reducer (`M`)** | **Pre-Made Framebuilding Shells & Drop-In Hardware Kit (`S`)** |
| :---: | :---: |
| [![3D Clamshell Molds & BOM Reducer](docs/screenshots/feature_clamshell_molds.png)](https://nothm.github.io/e-bike-3d-studio/?model=cruiser_02)<br>Translucent Left/Right frame & Front/Rear fork molds, 220 mm FDM tiles, silicone bladder cores & `-60%` BOM reducer | [![Pre-Made Frame & Fork Shells](docs/screenshots/feature_frame_shells.png)](https://nothm.github.io/e-bike-3d-studio/?model=scrambler_01)<br>Reusable thick e-bike Frame + USD Fork armor shells (including dedicated Scrambler shell) with steering sync & STL export |

## White-Labeled Lineup (01 Structural Wheel + 12 Vehicles Across 3 Views)

| ID | Collection | Display Name | Parts | Drivetrain | Key Articulated Bays | Live 3D |
| --- | --- | --- | ---: | --- | --- | --- |
| `cargo_front_11` | Classics | Long-John Cargo — Front-Loader Pedal | 7 | Pure pedal `46T→16T` gold ISO chain + indirect steering linkage | Center double-leg cargo kickstand | [Open](https://nothm.github.io/e-bike-3d-studio/?model=cargo_front_11) |
| `tandem_12` | Classics | Classic Tandem — Twin-Rider Pedal | 7 | Synchronized Captain/Stoker cranks + dual gold timing & drive chains | Boom parking kickstand | [Open](https://nothm.github.io/e-bike-3d-studio/?model=tandem_12) |
| `rtrike_08` | Classics | The Recumbent — Folding Tadpole | 9 | Dual-idler under-seat ISO 12.70 mm `48T→16T` (`318` links) | Frame fold hinge | [Open](https://nothm.github.io/e-bike-3d-studio/?model=rtrike_08) |
| `rtrike_07` | Classics | The Trail Trike — Dual-A-Arm | 13 | ISO 12.70 mm `42T→16T` (`L=108`) | Hinged backbone access hatch | [Open](https://nothm.github.io/e-bike-3d-studio/?model=rtrike_07) |
| `cruiser_02` | Classics / E-Bikes | The Cruiser / Cruiser E-Bike | 13 | Classic Pedal, Hub Chain, BB 1000W Mid-Drive, or Chainless Direct | Smart Candy-Red Tank (Battery/Storage, Qi/USB-C, OLED) & flush folding backrest | [Open](https://nothm.github.io/e-bike-3d-studio/?model=cruiser_02) |
| `rtrike_06` | E-Bikes | Cruiser Trike — Electric Tadpole | 10 | Electric-only 1500W direct-drive hub | Hinged battery/controller service hatch | [Open](https://nothm.github.io/e-bike-3d-studio/?model=rtrike_06) |
| `scrambler_01` | E-Bikes | Model 01 — Trail Scrambler | 13 | ISO 12.70 mm `46T→16T` (`L=102`) | Slide-out battery pack + dedicated Scrambler Frame/Fork Shell | [Open](https://nothm.github.io/e-bike-3d-studio/?model=scrambler_01) |
| `moped_03` | E-Bikes | Model 03 — Cafe Cargo Moped | 14 | ISO 12.70 mm `44T→16T` (`L=100`) | Hinged top-tube phone pod & slide-out battery | [Open](https://nothm.github.io/e-bike-3d-studio/?model=moped_03) |
| `pitbike_04` | E-Bikes | Model 04 — Electric Pit Bike | 13 | Rear hub motor | Hinged side storage/speaker pod hatch | [Open](https://nothm.github.io/e-bike-3d-studio/?model=pitbike_04) |
| `cargo_05` | E-Bikes | Model 05 — Modular Utility Moped | 13 | Rear hub motor (`1.28 m` wheelbase) | Hinged cargo doors, top organizer hatch, two-up seat & slide-out battery | [Open](https://nothm.github.io/e-bike-3d-studio/?model=cargo_05) |
| `wheel_00` | E-Bikes | 01 Wheel — Structural Battery Hub Motor | 14 | Direct-drive 18-slot Halbach hub + 3-layer solid-state rim battery | Sealed-by-default layers, 90° stepped quarter cutaway, hinged hub cover | [Open](https://nothm.github.io/e-bike-3d-studio/?model=wheel_00) |
| `hubless_09` | E-Motos & Velo | Hubless Moto — Direct-Drive Donut | 19 | Standalone trellis + shared 7-layer Hubless Donut Motor | See-through Hollow Cargo Core (gullwing side doors + top lid) & CCS hatch | [Open](https://nothm.github.io/e-bike-3d-studio/?model=hubless_09) |
| `velomobile_10` | E-Motos & Velo | Hubless Velomobile — 1P Solo & 2P Tandem | 14 | Shared 7-layer Hubless Donut Motor + billet swingarm + 400V keel pack | Fighter-jet canopy (twin independent canopies in 2P) & rear trunk lid | [Open](https://nothm.github.io/e-bike-3d-studio/?model=velomobile_10) |

### Studio Shortcuts & Interactive Tools

- **`G` — 9-Type Handlebar Studio & 3×3 Gallery:** Swap any of 9 classic & modern handlebars onto the active bike with live steering, bar-width tuning, Rider IK hand tracking, and STL export.
- **`S` — Pre-Made Framebuilding Shells:** Snap 6 pre-made monocoque clamshell & machined hardware shell kits (`Diamond`, `Step-Thru`, `Moto Cradle`, `Cargo Spine`, `Trike Keel`, `HW Shells`) onto any bike with bond-split preview and STL export.
- **`M` — 3D Clamshell Molds & BOM Reducer:** Inspect split composite frame/fork molds, 220 mm FDM tiles, silicone bladder cores, alloy mandrels, and the 8-subsystem minimalist BOM reducer (`-60%` part count).
- **`R` / `F` / `B` / `D` / `L` / `H`:** Toggle Rider Fit IK mannequin (`R`), Workshop Alignment Fixtures (`F`), Bespoke Frame Bags (`B`), 3D CAD Dimensions (`D`), Part Callout Labels (`L`), and clean HUD hide (`H`).

## Pipeline & Verification Commands

All TypeScript commands use **`bun`** and all Python CAD/MuJoCo commands use **`uv run`**:

```bash
# OpenSCAD Manifold build (all 9 bikes + test coupon + chain rig)
uv run hardware/pipeline/build_scad.py --all --jobs 4

# Watertightness, exact ISO 12.70 mm chain solver & strict FDM printability
uv run hardware/pipeline/verify_cad_and_chain.py --all --strict

# CoACD convex hull decomposition + cavity clearance probes
uv run hardware/pipeline/export_mujoco_bundles.py --all --require-coacd

# MuJoCo dynamic chain meshing, hubless airgap spin, cavity drops & grounding
uv run hardware/pipeline/sim_mujoco_physics.py --all --seconds 2.0

# Electrical (ngspice-47)
ngspice -b hardware/electrical/ebike_48v_aux_dcdc.cir

# Structural battery hub 14 sub-parts + 4 featured bike Manifold validation
uv run python hardware/pipeline/verify_subparts.py

# Web studio typecheck, unit tests, hardware triangle budgets & production build
bun ./node_modules/typescript/bin/tsc --noEmit
bun run test:unit
bun run orchestrate -- --profile phone-edge --verify
bun run orchestrate -- --profile macbook-pro
bun run orchestrate -- --profile hybrid-cluster
GITHUB_PAGES=true bun ./node_modules/vite/bin/vite.js build

# Pure-OpenSCAD ebike_scad library, frame/fork molds & pre-made framebuilding shells QA
uv run hardware/scad/ebike_scad/tests/verify_molds.py --all --strict
uv run hardware/scad/ebike_scad/tests/verify_library.py --all --strict
uv run hardware/publish/tests/test_publish_pipeline.py
uv run hardware/publish/build_release_pack.py --drop ebike-calibration-coupon
uv run hardware/publish/publish_thingiverse.py --drop ebike-calibration-coupon --dry-run
uv run hardware/publish/publish_patreon.py --drop ebike-calibration-coupon
```

## Future CAD / Analytic B-Rep Roadmap (`Rust-build123D` / OCCT)

We intentionally stay on **procedural Three.js + OpenSCAD `Manifold`** today (fastest STL iteration, 60 FPS live cutaways/kinematics, zero native C++/OCCT dependencies on GitHub Actions CI). Selective opt-in integration of an analytic B-Rep kernel such as [`Rust-build123D`](https://github.com/NotHM/Rust-build123D) (`OCCT 8.0.2`) or upstream Python `build123d` makes sense in the future specifically for:

- **CNC billet & hydraulic sub-parts** needing true 3D topological edge fillets, chamfers, and internal pockets (slotted calipers, triple clamps, steering knuckles, folding clevises, chamfered ISO 606 sprockets).
- **Hollow constant-wall enclosures & openable bays** (`offset_3d` shelling for the Cruiser teardrop tank, Utility Cargo monocoque & gull-wing doors, and Pit Bike side pod).
- **Manufacturing STEP AP214/AP242 exports** (`0.001%` analytic volume accuracy vs OpenSCAD's `0.50%` polygonal chord error) feeding CNC machining, injection molding, and Gmsh/CalculiX FEA directly.
- **Direct curvature-adaptive PBR `.glb` + pure-Rust `.3mf` export** (`export_gltf_nodes`) as a future option for loading optional WebGL hero overrides if a B-Rep CAD pipeline is introduced.

See [`docs/FUTURE_BREP_CAD_ROADMAP.md`](docs/FUTURE_BREP_CAD_ROADMAP.md) for the full technical evaluation, benchmark numbers, non-goals, and guardrails.

## Hardware Prototyping Milestones

<!-- PATREON_MILESTONES_START -->
Active Supporters: **0** · Monthly Hardware Prototyping Pool: **\$0/mo**

| Milestone | Target | Progress | Unlocks |
| --- | ---: | --- | --- |
| Milestone 1 — Dry-Fit & Bench Kit | \$150 | `[----------------]` 0% | PETG/PA-CF filament, ISO 4762 M3–M12 kit, 6004-2RS bearings & #410 roller chain to physically print & caliper-verify every `ebike_scad` fit. |
| Milestone 2 — Scale Hub & Drivetrain Rig | \$500 | `[----------------]` 0% | Printed structural battery hub cutaway demonstrator + dynamic chain/sprocket torque test rig. |
| Milestone 3 — CNC Billet Sub-Parts & Prototype | \$2,000 | `[----------------]` 0% | CNC-machined 6061-T6 hydraulic calipers, triple clamps, and knuckles + physical test build. |

See [BACKERS.md](BACKERS.md) and [`hardware/publish/README.md`](hardware/publish/README.md) to configure Patreon milestone sync.
<!-- PATREON_MILESTONES_END -->

## Honest Verification Status

- **Digitally / Sim-Verified**: All 13 models (`wheel_00` + 12 full vehicles across Classics, E-Bikes, and E-Motos & Velomobiles) pass `scripts/geometryAudit.ts` grounding, connectivity, steering-sweep, compartment-ROM, chainline, rider-fit IK, and white-label audits plus triangle-budget verification (`avg 71,608`, `standardMax 83,642 <= 85,000` on `phone-edge`, `showcaseMax 96,378 <= 250,000` on `macbook-pro`), `40/40` unit tests across 8 suites, OpenSCAD Manifold watertight checks (`23/23` molds & pre-made framebuilding shells with `20/20` exact `0.000000 mm³` boolean clearances + full `ebike_scad` library + `7/7` standalone Customizers), ISO 606 `12.70 mm` dynamic chain-sprocket meshing, `m09_hubless` `1.0 mm` slip fit, CoACD hollow compartment cavity drops, `ngspice-47` auxiliary rail sim, and `Gmsh` `C3D10` mesh on the Model 04 slotted truss plate.
- **Not Installed**: CalculiX (`ccx`) FEA solver is not installed on this host; structural stress bounds in `hardware/fea/README.md` are analytical hand calculations.
- **Not Physically Verified Yet**: Print `hardware/parts/test_coupon.stl` first and complete the `0a–0f` dry-fit/caliper/multimeter checklist in `hardware/PRINT_AND_BUILD_README.txt` before printing full plates or energizing hardware.
