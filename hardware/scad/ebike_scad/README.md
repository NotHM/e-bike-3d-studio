# `ebike_scad` — Parametric E-Bike & Light EV OpenSCAD Library

A standalone, white-labeled, pure-OpenSCAD (Manifold-ready) CAD library powering e-bikes, reverse trikes, hubless direct-drive motorcycles, and structural battery hub wheels.

## Architecture (21 Modules)

| Layer | Modules | Key Capabilities |
| --- | --- | --- |
| `core/` | `config`, `math`, `sweep_loft`, `anchors` | `$eb_*` dynamic state, FDM tolerances, Bishop parallel-transport sweeps, hollow lofts, Boolean cutaways, BOM emission |
| `hardware/` | `fasteners`, `bearings_joints`, `electrical_hardware`, `billet_plates` | ISO 4762/7380/10642 fasteners, 6004/6000/RU slewing bearings, Heim joints, BMS PCB, cooling fins, CNC pocket plates |
| `wheels/` | `tires_rims`, `brakes`, `structural_battery_hub`, `hubless_donut_motor` | Strictly grounded tires, drilled/wave rotors, symmetric slotted 2/4-piston calipers, 14-subpart structural battery hub, hubless donut motor |
| `drivetrain/` | `iso606_sprockets`, `iso606_chain`, `cranks_derailleur` | True chordal-pitch ISO 606 (12.70 mm) sprockets, Newton-Raphson center-distance solver, N-pulley closed loops, waisted figure-8 plates |
| `chassis/` | `frames`, `suspension` | Hydroformed tubes, headtubes, swingarms, dual-crown/USD forks, true helical coil shocks, Ackermann pushrod trike front end |
| `body/` | `fenders_racks`, `seats`, `compartments`, `cockpit_lighting` | Crowned fenders, 3D PALS/MOLLE folding backrest, 7 lofted ergonomic saddles, hollow teardrop tank & monocoque bays, lamps & cockpit |

## Documentation & Examples

- [Visual Component Catalog](docs/CATALOG.md) (10 rendered views)
- [API Reference](docs/API_REFERENCE.md) (`// @module` / `// @param` / `// @anchors` auto-docs)
- [Customizer Examples](examples/): `customizer_wheel.scad`, `customizer_drivetrain.scad`, `customizer_brake_set.scad`, `customizer_compartment.scad`, `customizer_trike_front.scad`
- [Model Specs](../../specs/models.json) → regenerated via `uv run hardware/scad/ebike_scad/scripts/sync_specs_to_scad.py`

## Quickstart & CLI Usage

```bash
# Optionally link into ~/Documents/OpenSCAD/libraries/ebike_scad
bash hardware/scad/ebike_scad/scripts/install_local_lib.sh

# Export a cutaway STL via Manifold backend
openscad --backend Manifold --export-format binstl \
  -D 'cutaway="stepped_90"' -o hub_cut.stl \
  hardware/scad/ebike_scad/examples/customizer_wheel.scad
```
