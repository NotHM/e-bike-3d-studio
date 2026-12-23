# E-Bike 3D Studio

Interactive Three.js industrial-design CAD workbench featuring **9 articulated e-bikes & reverse trikes** (1P Solo + 2P Extended seating, damped steering, exploded view with physics collision & magnetic socket snapping, GLB/STL export), backed by parametric **Build123d** CAD upgrade kits, real **ngspice-47** auxiliary DC-DC verification, **Gmsh** C3D10 structural meshing, and automated headless geometry/visual QA.

**Live Demo:** https://nothm.github.io/e-bike-3d-studio/

## Key Capabilities

- **9 Multi-Part 3D Models** (`55k–80k` tris 1P, within `phone-edge` 85k / `macbook-pro` 250k / `hybrid-cluster` 400k budgets):
  - **TAMOBYKE T73**, **BIGNIU Chopper**, **S7 Cargo Moped**, **MT1 Pit Bike**, **AWW Modular Cargo**, **AV Reverse Cruiser**, **Stealth Dual-A-Arm Trike**, **HP Gekko Recumbent**, and **Verge TS Hubless**.
- **Industrial-Design Procedural Geometry & PBR**:
  - Multi-point `LatheGeometry` tire carcasses + instanced tread patterns (`ZYX` tangent chevron sipes & chunky staggered knobbies), 3-cross spoked wheels with brass nipples, `createLoftedHull`, `createChamferedEnclosure`, `createConformalDecal` (`DecalGeometry` zero Z-fighting), `createCableHarness` with P-clamps, toothed `createRollerChainLoop`, instanced `SHCS` fasteners, and `createTrussPlateWithCutouts`.
  - Procedural Canvas PBR bump/roughness maps (tire rubber, 2×2 carbon twill weave, pebbled leather, diamond-knurled aluminum, powder-coat steel), `RoomEnvironment` IBL, and `2048×2048` soft shadows.
- **Hybrid CAD, Printable Hardware & Multi-Physics (`hardware/`)**:
  - Parametric `Build123d` hero shells & printable `/hardware-skill-codesign` S7/T73 upgrade pack (`parts_manifest.json`, `test_coupon.stl`, supports-off STLs with `0.0%–1.65%` overhangs, 2-sheet IKEA assembly manual, `0.0 mm³` B-Rep overlaps).
  - Compact Y-up Blender 5.3 `.glb` exports under `public/models/` (`aww_body_shell.glb`, `mt1_battery.glb`, `s7_phone_pod.glb`) with `GLTFLoader` hybrid override support and one-click GLB/STL browser export.
  - Real **`ngspice-47`** 48V→12V/5V DC-DC buck + harness wire-drop simulation (`0.302 V` @ 14 AWG vs `0.812 V` @ 22 AWG) and **`Gmsh`** `C3D10` mesh (`5,070` quadratic elements; `ccx` FEA skipped honestly pending local CalculiX installation — analytical bounds documented in `hardware/fea/README.md`).
- **Automated Audits**:
  - Dual-mode **1P + 2P** connectivity, grounding, decal Z-fighting, and **`-28°/+28°` steering-sweep clearance** checks across all 9 models (`0` critical / `0` warning).

## Local Development & Verification

```bash
npm install
npm run dev

# Full quality gates
npm run lint
npm run test:unit
npm run agent:audit -- --strict
npm run orchestrate -- --profile phone-edge --verify
npm run orchestrate -- --profile macbook-pro --verify
GITHUB_PAGES=true npm run build
```

> **Note:** Set `GEMINI_API_KEY` in `.env.local` only if running the optional server-side live Gemini visual repair loop (`npm run agent:audit -- --gemini`). The published GitHub Pages site runs completely client-side.
