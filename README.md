# E-Bike 3D Studio

Interactive white-labeled Three.js CAD configurator, parametric OpenSCAD (`--backend Manifold`) 119-part solid suite, sub-millimeter ISO 606 / ANSI #410 (`12.70 mm` pitch) roller chain & sprocket verification suite, MuJoCo physics validation, and `/hardware-skill-codesign` modular printable compartment pack.

## White-Labeled 9-Model Lineup (119 Top-Level Parts)

| ID | Display Name | Parts | Drivetrain | Key Articulated Compartments |
| --- | --- | ---: | --- | --- |
| `scrambler_01` | Model 01 — Trail Scrambler | 13 | ISO 12.70 mm `46T→16T` (`L=102`, `C=446.301 mm`) | Slide-out battery pack |
| `cruiser_02` | Model 02 — Fat-Tire Cruiser | 14 | ISO 12.70 mm `44T→18T` (`L=142`, `C=702.482 mm`) | Hinged tank hatch & battery lid |
| `moped_03` | Model 03 — Cafe Cargo Moped | 14 | ISO 12.70 mm `44T→16T` (`L=100`, `C=440.429 mm`) | Hinged top-tube phone pod & slide-out battery |
| `pitbike_04` | Model 04 — Electric Pit Bike | 13 | Rear hub motor | Hinged side storage/speaker pod hatch |
| `cargo_05` | Model 05 — Modular Utility Moped | 13 | Rear hub motor | Hinged cargo doors, top organizer hatch, hinged two-up seat, slide-out dual battery |
| `rtrike_06` | Model 06 — Cruiser Reverse Trike | 10 | Dual-stage ISO 12.70 mm (`42T→18T`, `24T→16T`) | Hinged battery/controller service hatch |
| `rtrike_07` | Model 07 — Trail Reverse Trike | 13 | ISO 12.70 mm `42T→16T` (`L=108`, `C=498.438 mm`) | Hinged lower-backbone battery access hatch |
| `rtrike_08` | Model 08 — Folding Recumbent Trike | 9 | ISO 12.70 mm `48T→16T` (`L=300`, `C=1700.138 mm`) | Slide-out side-rail battery pack |
| `hubless_09` | Model 09 — Hubless Supermoto | 18 | Direct-drive donut motor (`1.0 mm` radial airgap) | Hinged CCS charge hatch & carbon side service panels |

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

# Blender 5.3 headless GLB export (Y-up SI m) & Cycles CPU studio renders
blender --background --python hardware/pipeline/export_studio_glbs.py -- --all

# Electrical (ngspice-47), IKEA manual, and unified report
ngspice -b hardware/electrical/ebike_48v_aux_dcdc.cir
uv run hardware/render_ikea_manual.py
uv run hardware/build_unified_report.py

# Web studio typecheck, tests, strict geometry/white-label audit, budgets & build
bun ./node_modules/typescript/bin/tsc --noEmit
bun test src/logic/studioMath.test.ts
bun test src/logic/partPhysics.test.ts
bun test src/logic/swarmOrchestrator.test.ts
bun test server/agent/geometryAudit.test.ts
bun test server/agent/debugWatch.test.ts
bun scripts/run-model-agent.ts --strict
bun scripts/orchestrate-swarm.ts --profile phone-edge --verify
bun scripts/orchestrate-swarm.ts --profile macbook-pro --verify
GITHUB_PAGES=true bun run build
```

## Honest Verification Status

- **Digitally / Sim-Verified**: All 119 OpenSCAD Manifold parts, ISO 606 `12.70 mm` dynamic chain-sprocket meshing, `m09_hubless` `1.0 mm` airgap spin, CoACD hollow compartment cavity drops, `ngspice-47` auxiliary rail sim, `Gmsh` `C3D10` mesh on the Model 04 slotted truss plate, and headless Three.js geometry/white-label audits.
- **Not Installed**: CalculiX (`ccx`) FEA solver is not installed on this host; structural stress bounds in `hardware/fea/README.md` are analytical hand calculations.
- **Not Physically Verified Yet**: Print `hardware/parts/test_coupon.stl` first and complete the `0a–0f` dry-fit/caliper/multimeter checklist in `hardware/PRINT_AND_BUILD_README.txt` before printing full plates or energizing hardware.
