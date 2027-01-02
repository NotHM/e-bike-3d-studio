# Sparky

**Live 3D Studio (GitHub Pages):** **[https://nothm.github.io/e-bike-3d-studio/](https://nothm.github.io/e-bike-3d-studio/)**

**Sparky v5** is an interactive white-labeled **Rust + WebAssembly + Three.js** 3D studio spanning **3 curated collections** — **Classics** (pure non-electric `0W` pedal bikes & trikes), **E-Bikes** (`Model H`, `Model O`, `Model T`, rebuilt `Utility Cargo`, and the **`Model Y` 1P/2P Electric Aeromobile**), and **E-Motos & Velomobiles** — plus a persistent **"One Last Thing"** TopBar dropdown unlocking the standalone **Structural Battery Wheel** (`wheel_00`) and **Hubless Moto Wheel Design** (`?showcase=hubless_wheel`) interactive showcases.

It combines real-time **Rust/WASM procedural PBR textures (bent-normal, 8-direction cavity AO, Laplacian edge-wear & physical `Ra` calibration)**, **automatic world-space texel-density normalization**, **3-tier camera-distance LOD (`5 m` / `12 m`)**, **1-click Class-A Zebra curvature reflection inspection**, **Fresnel planar epoxy floor reflections**, **selective HDR bloom & GTAO**, **GLSL volumetric headlights**, live **3D CoG / real SI weights**, and a **3D 6-DOF Space-Frame DSM structural + Basquin S-N fatigue solver (StW ratio, vertical compliance, weld HAZ & T6 aging)** — backed by a native multi-threaded **`sparky-cad-cli`** (`enrich`, `verify`, `mass`, `fea`, `qa`, `pipeline`) enforcing watertight CAD, mold draft/wall-thickness/GD&T, and shop-floor bike manufacturing tolerances (butted tubes, carbon layup, stem/bar kink radii, 3D wheel ERD spoke-lengths, dish equilibrium, ISO 286 bearing fits, and SHA-256 BOM revisions) with a **zero-bloat Studio UI**.

## Sparky v4 Visual & Engineering Showcase (Rust/WASM + Three.js)

| **Ultra PBR & Planar Reflections — Road Bike (`road_aero_13`)** | **Selective HDR Bloom & Volumetric Beam — Model Y (`model_y_14`)** |
| :---: | :---: |
| [![Road Bike Ultra PBR and Planar Reflections](docs/screenshots/v4_reflections_pbr_road_bike.png)](https://nothm.github.io/e-bike-3d-studio/?model=road_aero_13)<br>WASM UD carbon PBR, automotive softbox IBL & Fresnel-blurred epoxy floor | [![Model Y Selective Bloom and Volumetric Headlight](docs/screenshots/v4_bloom_volumetric_modely.png)](https://nothm.github.io/e-bike-3d-studio/?model=model_y_14)<br>GLSL Fresnel volumetric cone, selective HDR bloom (`threshold 1.28`) & crisp pearl fairing |

| **Candy-Red Clearcoat & Volumetric Cone — Model H (`cruiser_02`)** | **HDR Emissive Bloom — Hubless Moto Wheel Design** |
| :---: | :---: |
| [![Model H Volumetric Headlight and Clearcoat Reflections](docs/screenshots/v4_bloom_volumetric_modelh.png)](https://nothm.github.io/e-bike-3d-studio/?model=cruiser_02)<br>Automotive softbox ribbons, clearcoat floor reflection & glowing volumetric headlamp | [![Hubless Moto Wheel Design Bloom](docs/screenshots/v4_bloom_hubless_wheel.png)](https://nothm.github.io/e-bike-3d-studio/?showcase=hubless_wheel)<br>400V Donut Motor `45%` auto-explode with glowing LED halos & PBR tire micro-grain |

| **Live WASM 3D CoG, Real Weights & 3D DSM Frame Stress FEA** | **WASM PBR Normals, Instanced SHCS & Enriched CAD (`Model T`)** |
| :---: | :---: |
| [![Utility Cargo 3D CoG and DSM Stress Heatmap](docs/screenshots/v4_cog_stress_heatmap.png)](https://nothm.github.io/e-bike-3d-studio/?model=cargo_05)<br>`RUST WASM ACTIVE`: `30.4 kg` (`48% F / 52% R`), 3D CoG reticle & `2.5g Bump` FoS sleeves | [![Model T PBR and Enriched CAD Close-Up](docs/screenshots/v4_brake_pbr_closeup.png)](https://nothm.github.io/e-bike-3d-studio/?model=scrambler_01)<br>CNC billet swirl, floating rotor, knobby rubber grain, leather pebble & hero `.glb` |

## Showcase Gallery (Live Interactive 3D Models)

Click any render below to launch that exact model live on **[Sparky GitHub Pages](https://nothm.github.io/e-bike-3d-studio/)**:

| **Road Bike (`road_aero_13`) — Default #1 Classic** | **Utility Cargo (`cargo_05`) — Ground-Up Rebuild** |
| :---: | :---: |
| [![Road Bike — Aero Beam Classic](docs/screenshots/v3_road_bike_hero.png)](https://nothm.github.io/e-bike-3d-studio/?model=road_aero_13)<br>[Launch `road_aero_13` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=road_aero_13) | [![Utility Cargo — Step-Through Keel](docs/screenshots/v3_utility_cargo_hero.png)](https://nothm.github.io/e-bike-3d-studio/?model=cargo_05)<br>[Launch `cargo_05` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=cargo_05) |

| **Model T (`scrambler_01`) — `Cafe Cargo` Harvest Trim** | **Model Y (`model_y_14`) — 1P Solo Electric Aeromobile** |
| :---: | :---: |
| [![Model T — Cafe Cargo Trim](docs/screenshots/v3_model_t_cafe_cargo.png)](https://nothm.github.io/e-bike-3d-studio/?model=scrambler_01)<br>[Launch `scrambler_01` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=scrambler_01) | [![Model Y — 1P Solo Aeromobile](docs/screenshots/v3_model_y_1p.png)](https://nothm.github.io/e-bike-3d-studio/?model=model_y_14)<br>[Launch `model_y_14` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=model_y_14) |

| **Model Y (`model_y_14`) — 2P Inline Tandem (Open Canopies)** | **Recumbent (`rtrike_08`) — Shared 2P Inline Tandem Core** |
| :---: | :---: |
| [![Model Y — 2P Double Open Canopy](docs/screenshots/v3_model_y_2p_open.png)](https://nothm.github.io/e-bike-3d-studio/?model=model_y_14)<br>Dual flip-up canopies, carbon targa hoop & reused Recumbent core | [![Recumbent — 2P Inline Tandem](docs/screenshots/v3_recumbent_2p.png)](https://nothm.github.io/e-bike-3d-studio/?model=rtrike_08)<br>[Launch `rtrike_08` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=rtrike_08) |

| **2-Piece Floating Rotor, Caliper & Clamped Hose Close-Up** | **One Last Thing — Hubless Moto Wheel Design** |
| :---: | :---: |
| [![Floating Rotor and Hydraulic Brake Close-Up](docs/screenshots/v3_brake_detail_closeup.png)](https://nothm.github.io/e-bike-3d-studio/?model=scrambler_01)<br>6-bobbin floating disc, banjo/crush-washer caliper, P-clamped hose & valve locknut | [![Hubless Moto Wheel Design Showcase](docs/screenshots/v3_hubless_wheel_showcase.png)](https://nothm.github.io/e-bike-3d-studio/?showcase=hubless_wheel)<br>[Launch `hubless_wheel` Showcase →](https://nothm.github.io/e-bike-3d-studio/?showcase=hubless_wheel) |

| **5-Zone Stepped Molds & Shared Recumbent ↔ Model Y Tooling** | **15-Archetype Handlebar Library & Pairing Badges** |
| :---: | :---: |
| [![5-Zone Composite Molds on Model Y](docs/screenshots/v3_molds_modely.png)](https://nothm.github.io/e-bike-3d-studio/?model=model_y_14)<br>T1–T4 mold materials, cyan O-ring, amber moat, 220 mm dovetail tiles & shared die summary | [![15-Bar Library with Pairing Badges](docs/screenshots/v3_library_bars_pairing.png)](https://nothm.github.io/e-bike-3d-studio/?model=road_aero_13)<br>106 open-source white-label parts with Recommended / Avoid pairing badges |

| **01 Wheel — Structural Battery Hub** | **Model H (`cruiser_02`) — Smart Teardrop Tank & Mid-Drive** |
| :---: | :---: |
| [![01 Wheel — Structural Battery Hub](docs/screenshots/01_wheel_structural_hub.png)](https://nothm.github.io/e-bike-3d-studio/?model=wheel_00)<br>[Launch `wheel_00` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=wheel_00) | [![Model H — Cruiser E-Bike](docs/screenshots/02_cruiser_chopper.png)](https://nothm.github.io/e-bike-3d-studio/?model=cruiser_02)<br>[Launch `cruiser_02` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=cruiser_02) |

| **Hubless Moto — Standalone Trellis & Hollow Cargo Core** | **Hubless Velomobile — 1P Solo & 2P Inline Tandem** |
| :---: | :---: |
| [![Hubless Moto — Hollow Cargo Core](docs/screenshots/08_hubless_moto.png)](https://nothm.github.io/e-bike-3d-studio/?model=hubless_09)<br>[Launch `hubless_09` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=hubless_09) | [![Hubless Velomobile — 2P Tandem](docs/screenshots/09_hubless_velomobile.png)](https://nothm.github.io/e-bike-3d-studio/?model=velomobile_10)<br>[Launch `velomobile_10` in 3D →](https://nothm.github.io/e-bike-3d-studio/?model=velomobile_10) |

## Streamlined Lineup (12 Vehicles + 2 "One Last Thing" Wheel Showcases)

| Collection | Display Name | ID | Tris (1P) | Drivetrain / Spec | Key Articulated Bays | Live 3D |
| --- | --- | --- | ---: | --- | --- | --- |
| **Classics** (`0W`) | **Road Bike** *(default)* | `road_aero_13` | 31,368 | Pure pedal `52/36T` 2×11 aero beam, solid carbon rear disc, 80 mm front aero wheel | Orange top bento pod (`68°`) & rear seat-tower tool bay (`85°`) | [Open](https://nothm.github.io/e-bike-3d-studio/?model=road_aero_13) |
| **Classics** (`0W`) | **Recumbent** (`1P` / `2P`) | `rtrike_08` | 53,616 | Shared folding tadpole core (`+620 mm` 2P stretch), dual-idler ISO `48T→16T` | Left-stay touring tool box (1P & 2P) | [Open](https://nothm.github.io/e-bike-3d-studio/?model=rtrike_08) |
| **Classics** (`0W`) | **Long-John** | `cargo_front_11` | 41,440 | Pure pedal `46T→16T` gold ISO chain + indirect steering linkage | Center double-leg cargo stand | [Open](https://nothm.github.io/e-bike-3d-studio/?model=cargo_front_11) |
| **Classics** (`0W`) | **Tandem** (`2P`) | `tandem_12` | 42,564 | Twin cranks + dual gold timing & drive chains + clamped hydraulic hoses | Boom parking stand | [Open](https://nothm.github.io/e-bike-3d-studio/?model=tandem_12) |
| **Classics** (`0W`) | **Trail Trike** | `rtrike_07` | 58,336 | Dual-A-arm reverse trike, ISO `42T→16T` | Hinged backbone access hatch | [Open](https://nothm.github.io/e-bike-3d-studio/?model=rtrike_07) |
| **E-Bikes** | **Model H** | `cruiser_02` | 64,876 | Rear hub chain, BB `1000W` mid-drive, or chainless direct-drive | Smart candy-red teardrop tank (`720Wh`/storage, Qi2, USB-C, OLED) & folding backrest | [Open](https://nothm.github.io/e-bike-3d-studio/?model=cruiser_02) |
| **E-Bikes** | **Model O** | `rtrike_06` | 54,120 | Electric-only `1500W` direct-drive pushrod tadpole | Hinged battery/controller service hatch | [Open](https://nothm.github.io/e-bike-3d-studio/?model=rtrike_06) |
| **E-Bikes** | **Model T** (`3` trims) | `scrambler_01` | 65,212 | `Standard`, `MX Trail` (mid-pegs/beak fender) & `Cafe Cargo` (tracker bars/basket) | Slide-out battery, hinged tank phone pod & side speaker/storage pod | [Open](https://nothm.github.io/e-bike-3d-studio/?model=scrambler_01) |
| **E-Bikes** | **Utility Cargo** | `cargo_05` | 50,274 | Rebuilt step-through keel, `1000W` / `1440Wh` dual keel packs, `16"×3.5"` cast street | Dual 28 L rear panniers, flush top glovebox, seat hatch, keel battery slide & grounded stand | [Open](https://nothm.github.io/e-bike-3d-studio/?model=cargo_05) |
| **E-Bikes** | **Model Y** (`1P` / `2P`) | `model_y_14` | 69,528 | Electric Aeromobile reusing `rtrike_08` 1P/2P core + `48V 20Ah (960Wh)` keel pack | Flip-up fighter canopy (twin canopies in 2P), rear trunk hatch & keel battery slide | [Open](https://nothm.github.io/e-bike-3d-studio/?model=model_y_14) |
| **E-Motos & Velo** | **Hubless Moto** | `hubless_09` | 73,074 | Standalone trellis + shared 7-layer 400V Donut Motor | See-through Hollow Cargo Core (gullwing doors + top lid) & CCS hatch | [Open](https://nothm.github.io/e-bike-3d-studio/?model=hubless_09) |
| **E-Motos & Velo** | **Hubless Velomobile** (`1P` / `2P`) | `velomobile_10` | 85,710 | Shared 7-layer 400V Donut Motor + billet swingarm + clamped hydraulic hoses | Fighter-jet canopy (twin independent canopies in 2P) & rear trunk lid | [Open](https://nothm.github.io/e-bike-3d-studio/?model=velomobile_10) |
| **One Last Thing** | **Structural Battery Wheel** | `wheel_00` | — | Direct-drive Halbach hub + 3-layer solid-state rim battery + 90° cutaway | Hinged hub cover & wheel mold mode | [Open](https://nothm.github.io/e-bike-3d-studio/?model=wheel_00) |
| **One Last Thing** | **Hubless Moto Wheel Design** | `hubless_wheel` | 27,404 | Isolated 7-layer 400V Donut Motor showcase (`45%` auto-explode) | Full layer picking, drive spin & wheel mold mode | [Open](https://nothm.github.io/e-bike-3d-studio/?showcase=hubless_wheel) |

*Note: Retired `moped_03` & `pitbike_04` URLs redirect cleanly to **Model T** (`scrambler_01`), and **100% of their 31 `.scad` & 55 `.stl` hardware files + FEA meshes remain preserved on disk** and referenced by Model T's `manifest.json` & the Part Library.*

## Key Engineering Highlights in Sparky v3

- **Shared 1P/2P Recumbent ↔ Model Y Platform:** A single modular tadpole core (`recumbentCoreModule.ts`, `recumbentPlatformSpecs.ts`, `recumbent_aeromobile_mold.scad`) drives both the Classic **Recumbent** (`rtrike_08`) and **Model Y Electric Aeromobile** (`model_y_14`) in **1P Solo (`1,140 mm` WB)** and **2P Inline Tandem (`+620 mm` stretch, `1,760 mm` WB)** with 6 exact bolt-on fairing hardpoints, matching mesh bucket seats, and shared mold/shell overlays (`14/14` OpenSCAD Manifold exports with `0.000000 mm³` overlap).
- **5-Zone DFM Molds & Wheel Molds (`Build` Tab):** `≥3.0°` / `4.0°` FDM draft, 58 mm 5-zone flange stack (pinch-off land → resin moat → strictly inboard O-ring → outboard M8 bolts & asymmetric dowels → R6 vac-bag skirt), `15°` X/Z dovetail 220 mm interlocking FDM tiles, AN-4 bladder stems & washout ports, `T1–T4` mold material selector, plus new **`wheel_mold.scad`** (`wheel_00` & `hubless_wheel` 1.00 mm airgap potting fixture).
- **8 Reusable Frame/Fork Shell Families & 15 Handlebars:** Graduated 3-zone wall schedules (`joint / tube / fairing`), 18° alloy scarf sleeves + `0.15 mm` E-glass galvanic isolation veils, internal cable tunnels, EPDM battery/canopy seals, and ESC chill-plate louvers — paired with **15 swappable handlebar archetypes** (`aero_tt_basebar`, `swept_cruiser_ape`, `moto_fatbar`, `clip_on_sport`, `uss_twinstick`, `velo_tiller`, etc.) and live `Recommended` / `Avoid` badges inside the **106-part white-label Library**.
- **Global Mechanical Fidelity:** 2-piece floating rotors (12 angled radial slots, dark 6-arm carrier spider, 6 steel bobbins), detailed hydraulic calipers (banjo eyelet, twin copper crush washers, bleed dust cap, pad retaining pin), continuous P-clamped lever-to-banjo hydraulic brake lines across every vehicle (including newly routed Tandem & Velomobile hoses), and bead-step tires with threaded valve locknuts — while **saving >111,000 triangles across existing builders**.

### Inspector & Studio Controls

- **Unified 4-Tab Inspector:** `Bike Fit` (height/inseam IK solver & live boom slide) · `Parts` (visibility, cost & drag physics) · `Library` (106 open-source parts, compatibility & pairing badges) · `Build` (Paint Shop, `T1–T4` 3D Molds, Pre-Made Shells, BOM Reducer, Blueprint & STL Export).
- **Adaptive TopBar & Shortcuts:** `Classics` · `E-Bikes` · `E-Motos & Velomobiles` + persistent **`One Last Thing`** wheel showcase dropdown. Shortcuts: `R` (Rider Fit), `G` (15-Bar Gallery), `S` (Frame Shells), `M` (Molds), `F` (Fixtures), `B` (Bags), `D` (CAD Dimensions), `L` (Callouts), `H` (Clean HUD).

## Pipeline & Verification Commands

All Rust/WASM commands use **`cargo` / `wasm-pack`**, TypeScript commands use **`bun`**, and Python CAD/MuJoCo commands use **`uv run`**:

```bash
# Rust workspace unit tests (29/29: CAD draft/wall-T/GD&T, DSM StW/compliance/Basquin S-N + HAZ, 3D wheel ERD/dish/ISO 286, BVH, PBR)
npm run test:rust

# Rebuild WebAssembly module (rust/sparky-wasm -> src/wasm/pkg/, ~154 KB gzipped)
npm run build:wasm

# Cross-discipline CAD, structural & shop-floor bike manufacturing QA (all 14 models, --strict fails on hard defects)
npm run cad:qa

# Generative OpenSCAD backend pipeline (enrich -> 0.05mm BVH verify -> exact weights/MuJoCo -> 3D DSM + Gmsh C3D10 -> qa)
npm run cad:pipeline -- --bike 05_utility_cargo --bike 01_scrambler --bike wheel_00

# Live developer watch mode (re-enriches changed SCAD/rules & refreshes Studio physics/GLBs)
npm run cad:watch

# Typecheck, 15 unit test suites (79 tests incl. live WASM, Maker.js 2D fab & Red/Yellow cues), 17-gate geometry audit, budgets & build
npm run lint
npm run test:unit
bun scripts/geometryAudit.ts
npm run orchestrate -- --profile phone-edge --verify
npm run orchestrate -- --profile macbook-pro
npm run orchestrate -- --profile hybrid-cluster
GITHUB_PAGES=true npm run build

# Lazy-loaded Maker.js 2D laser/waterjet/CNC flat-pack exporter (true ARC/CIRCLE DXF, SVG cut sheet, dogbone weld jigs & OpenSCAD 2.5D)
npm run export:2d -- --model road_aero_13

# Real-browser Chrome GPU E2E user-flow test suite & 19-target × 8-angle automated visual QA contact-sheet gallery
npm run test:e2e
npm run qa:visual -- --angles full

# Optional Docker runner for real CalculiX (ccx) 3D solid FEA on generated hardware/fea/generated/*.inp decks
docker build -f hardware/fea/Dockerfile.ccx -t sparky-ccx .
docker run --rm -v "$PWD/hardware/fea:/work/fea" sparky-ccx /work/fea/generated/05_utility_cargo_m05_top_hatch_lid_c3d10.inp

# Pure-OpenSCAD ebike_scad library, 5-zone molds, wheel molds & framebuilding shells QA
uv run hardware/scad/ebike_scad/tests/verify_molds.py --all --strict
uv run hardware/scad/ebike_scad/tests/verify_library.py --all --strict
```

## Future CAD / Analytic B-Rep Roadmap (`Rust-build123D` / OCCT)

See [`docs/FUTURE_BREP_CAD_ROADMAP.md`](docs/FUTURE_BREP_CAD_ROADMAP.md) for the evaluation of optional future analytic B-Rep STEP exports alongside the procedural Three.js + OpenSCAD `Manifold` pipeline.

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

- **Digitally / Sim-Verified (Sparky v5):** **`29/29` Rust workspace tests** (`24/24 sparky-core`, `5/5 sparky-cad-cli`: watertight/draft/BVH wall-thickness/GD&T flatness & Kåsa bore concentricity, analytical DSM cantilever `<0.01%` + StW/compliance + Basquin S-N fatigue/HAZ/T6 aging, exact 3D wheel ERD spoke-length & dish equilibrium, ISO 286 `H7/k6`–`H7/p6` fits, carbon bar kink rejection, RSS/worst-case stack-ups, SHA-256 BOM revision stamps, `Ra`-calibrated bent-normal/cavity-AO/edge-wear PBR bakes, signed-tet inertia `<1e-5`, `0.04 mm` BVH collision), **`153.7 KB` gzipped WASM bundle**, **`14/14` strict `sparky-cad qa --bike all --strict`** (`0` hard defects, **`47/47` real OpenSCAD STLs 100% watertight**, Grades `A` / `A+`), `npm run lint` (`0` errors), **`71/71` unit tests across 13 suites** (incl. `10/10` live WASM tests & `6/6` v5 texel/LOD/Zebra runtime tests), **`13/13` 16-gate `geometryAudit.ts`** (`0` criticals across fleet, `11/13` `0` warnings, `0.000 mm` rigging drift, `0.6–12.6%` background tris, `1.00–2.02×` texel adjacent ratio, `0..2` stacked overdraw, OBB steered cable clearance), **`phone-edge`** (`standardMax = 63,516` tris / `85,000` cap, `75%`), **`macbook-pro`** (`25%` std / `34%` showcase), **`hybrid-cluster`** (`16%` / `34%`), **3 genuine `Gmsh 5.0` quadratic `C3D10` CalculiX `.inp` solid meshes** (`hardware/fea/generated/`), **6 enriched hero PBR `.glb` overrides** (`132 KB` under `public/models/enriched/`), **14/14** OpenSCAD Manifold Recumbent/Model Y mold exports + **23/23** mold/shell QA (`0.000000 mm³` interference), and `GITHUB_PAGES=true npm run build` green (`248 ms`).
- **Not Installed Locally:** CalculiX (`ccx`) solid continuum solver is not installed on this host; 3D Space-Frame DSM stresses, StW, vertical compliance, and Basquin S-N fatigue are genuinely solved, while solid `C3D10` `.inp` decks report `mesh_and_deck_ready_ccx_not_installed` until run via `hardware/fea/Dockerfile.ccx` or local `ccx`.
- **Not Physically Verified Yet:** Print `hardware/parts/test_coupon.stl` first and complete the `0a–0f` dry-fit/caliper/multimeter checklist in `hardware/PRINT_AND_BUILD_README.txt` before printing full plates or energizing hardware.
