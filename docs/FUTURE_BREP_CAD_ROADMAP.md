# Future CAD & Analytic B-Rep Roadmap (`Rust-build123D` / OCCT)

This document records the architectural evaluation of integrating an analytic Boundary Representation (B-Rep) kernel—specifically [`Rust-build123D`](https://github.com/NotHM/Rust-build123D) (`OCCT 8.0.2` via `cxx` C++17 bindings)—into `e-bike-3d-studio`, why it is **not** required today, and **where selective integration would make high-value engineering sense in the future**.

---

## Why It Is Deferred Today

The current production stack (**procedural Three.js WebGL** + **OpenSCAD `--backend Manifold`** + **headless geometry/clearance CI**) already satisfies all studio and printable prototyping goals:

- **Interactive WebGL Studio**: Renders all 10 models (`01 Wheel` + 9 white-labeled bikes/trikes) at 60 FPS with live 90° quarter-section clipping cutaways, 2-stage exploded views, live steering (`±25°`), moving ISO 606 chains, hinged/sliding compartments, switchable PBR LEDs, and strict triangle ceilings (`avg ~69.6k`, `max 81,660 <= 85,000` tris on `phone-edge`).
- **Fast Polygonal CAD**: OpenSCAD `Manifold` compiles all 163 `.scad` modules to watertight STLs ~6.8× faster than OCCT B-Rep (`0.557 s` vs `3.822 s` on a 220 mm high-detail wheel benchmark) with zero C++/Rust build overhead.
- **Zero-Friction CI**: GitHub Actions (`ubuntu-latest`) builds and deploys GitHub Pages cleanly with Bun/Node only. System `OCCT 8.0.2` is not packaged by default on Ubuntu CI runners and adds a ~174 s initial Rust/C++ release compile.
- **Upstream Maturity**: `Rust-build123D` is experimental/unmaintained with known assembly-transform and joint-reparenting edge cases (`KNOWN_ISSUES.md`).

---

## Where Analytic B-Rep (`Rust-build123D` / OCCT) Would Make Sense in the Future

A **full rewrite** of all 163 OpenSCAD files or interactive Three.js builders is **not recommended**. Instead, an opt-in **Hybrid Precision Sub-Part Pipeline** (`hardware/cad_rs/` generating local artifacts alongside OpenSCAD) makes strong sense when the project moves from visual/FDM prototyping into **CNC machining, injection molding, FEA, or hollow high-detail WebGL hero overrides**:

### 1. Precision CNC Billet & Hydraulic Sub-Parts (True 3D Edge Fillets & Chamfers)
OpenSCAD cannot compute true topological 3D edge fillets (`fillet(edges, r)`) or chamfers across complex boolean junctions without slow/faceted `minkowski()` or `hull()` approximations. Analytic B-Rep delivers major quality gains on:
- **Slotted Twin-Piston Hydraulic Calipers**: real internal fluid galleries, recessed piston bores, chamfered pad bridges, and smooth external body fillets.
- **CNC Billet Triple Clamps, Steering Knuckles & Folding Backrest Clevises**: realistic `R3–R6 mm` endmill pocket fillets, countersunk SHCS seats, and pinch-bolt relief slots.
- **ISO 606 (`12.70 mm`) Sprockets & Cross-Drilled Brake Rotors**: exact analytic circular roller-seating arcs, 45° chamfered tooth lead-ins, and chamfered cooling vents.

### 2. True Constant-Wall Hollow Enclosures & Openable Bays (`offset_3d` Shelling)
When upgrading openable compartments from solid shells to realistic hollow interiors with uniform wall thickness (`2.5–3.0 mm`), ribs, gasket channels, and snap bosses:
- **`02 Cruiser`**: hollowed teardrop fuel tank with recessed interior glovebox bay under the hinged filler cap.
- **`09 Utility Cargo`**: constant-wall satin-white monocoque arch, gull-wing side doors, and under-seat storage tub.
- **`08 Pit Bike`**: hollow hinged side storage/speaker pod.

### 3. Manufacturing-Grade STEP AP214/AP242 & Direct FEA Interchange
OpenSCAD outputs faceted meshes (`~0.50%` polygonal chord volume error at `$fn=144` vs `0.001%` in OCCT). Analytic B-Rep becomes essential when:
- Exporting **STEP AP214/AP242** files directly to CNC machine shops, sheet-metal fabricators, or injection-molding vendors.
- Meshing directly into **Gmsh / CalculiX (`hardware/fea/`)** on exact cylindrical bearing seats (`01 Wheel`, `04 Hubless Moto` donut bore) without STL surface reconstruction.
- Running exact **`0.000 mm³` B-Rep boolean interference checks** (`intersect().volume()`) on tight slip fits (e.g., `04 Hubless Moto`'s `1.00 mm` rotor-to-rim bore clearance).

### 4. Replacing Headless Blender `DECIMATE` for Selective WebGL Hero Overrides
`Rust-build123D`'s `b123d-io` natively exports colored, Y-up SI-meter glTF 2.0 PBR `.glb` files (`export_gltf_nodes` with `pbrMetallicRoughness`, `KHR_materials_ior`, and curvature-adaptive OCCT tessellation) plus pure-Rust `.3mf` files—eliminating headless Blender 5.3 + destructive mesh decimation (`hardware/pipeline/export_studio_glbs.py`).

`EBikeSceneEngine.ts` already includes a non-blocking `registerCadGlbOverride` / `tryLoadCadGlbOverride` hook (currently unused). In the future, static hero sub-parts could opt in to curvature-adaptive B-Rep `.glb` overrides while falling back silently to procedural Three.js offline.

---

## Where It Does *Not* Make Sense

- **Tubular steel frames, straight brackets, simple fenders, and fast bulk FDM prints**: OpenSCAD `Manifold` remains dramatically faster and simpler to iterate.
- **Animated / live-shader WebGL assemblies**: Spinning wheels with 90° quarter-section cutaways, Stage-2 axial layer explosion, moving 318-link ISO chains, switchable PBR LEDs, and Ackermann steering rigs should remain native procedural Three.js.
- **Mandatory GitHub Actions CI step**: Any future `hardware/cad_rs/` generator must remain a local/opt-in offline pipeline so web builds and GitHub Pages CI never depend on compiling OCCT 8.0.2.

---

## Implementation Guardrails If Adopted Later

1. **Single Source of Truth**: Drive shared dimensions (axles, rotor Z offsets `±72/74 mm`, caliper throats, bolt circles) from `hardware/specs/*.json` consumed by Three.js, Rust, and OpenSCAD alike.
2. **Work Around `Rust-build123D` `KNOWN_ISSUES.md`**:
   - Assemble and export hierarchies via explicit `ExportNode` trees (`export_step_nodes`, `export_gltf_nodes`) instead of transforming nested `Compound` shapes (`Shape::with_meta_from` drops `children`).
   - Compute placements explicitly from JSON coordinates instead of `RevoluteJoint` / `RigidJoint` reparenting.
   - Keep `fillet()` radii strictly `< 0.45 × min_edge_length` with chamfer fallback.
3. **Strict WebGL Triangle Cap**: Enforce `<= 3,500–4,500` triangles per optional `.glb` override (via `GltfExportOptions` deflection tuning) and propagate `clippingPlanes` / subgroup pivots inside `tryLoadCadGlbOverride` so `phone-edge` budgets (`<= 85,000` tris/bike) and 90° cutaways stay unbroken.
4. **Alternative to Consider at Adoption Time**: If GitHub Actions CI portability outweighs compiled multi-threaded speed and native PBR `.glb` export, upstream Python [`build123d`](https://github.com/gumyr/build123d) (already proven with `OCP` in `hardware/run_all_cad_checks.py`) installs directly via `uv` without custom OCCT 8.0.2 system builds.
