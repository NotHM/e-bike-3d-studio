================================================================================
E-BIKE 3D STUDIO — WHITE-LABELED MODULAR COMPARTMENT & UPGRADE PACK
Models 01–09  |  Printer-Agnostic /hardware-skill-codesign Build Guide
================================================================================

START HERE — HONEST STATUS
  - Digital verification: Parametric OpenSCAD (Manifold backend) STLs for all
    9 white-labeled models (119 parts), exact ISO 606 / ANSI #410 (12.70 mm
    pitch) chain-sprocket meshing verified in MuJoCo, CoACD convex hull
    decomposition with cavity probes, ngspice-47 48V->12V/5V DC-DC buck &
    harness-drop simulation, and Gmsh C3D10 structural mesh on the Model 04
    slotted truss plate.
  - NOT physically verified yet: Print test_coupon.stl FIRST before full plates.
  - CalculiX FEA solver (ccx) is NOT installed on this build host; stress bounds
    in fea/README.md are strictly labeled ANALYTICAL hand calculations.

PRINT SETTINGS (PRINTER-AGNOSTIC — SUPPORTS OFF)
  - Minimum bed size:   220 x 220 mm
  - Nozzle diameter:    0.4 mm
  - Layer height:       0.20 mm (0.24 mm draft ok for test_coupon.stl)
  - Walls / perimeters: 4 walls (1.6 mm shell thickness)
  - Infill:             25% gyroid (compartments) / 40% gyroid (lids & clamps)
  - Supports:           OFF (flat bed pose at Z = 0, <= 3.5% overhang target)
  - Material:           PETG or ASA recommended for outdoor UV & heat resistance
                        (PLA acceptable for indoor dry-fit test_coupon.stl only!)
  - Color key:          LIGHT GRAY = main structural shells & trays
                        ORANGE     = test_coupon.stl, clips, knobs & latches

FASTENER SIMPLICITY
  - Single screw size:  ISO 4762 M3 x 12 mm stainless (A2-70) SHCS (11 pcs)
  - Heat-set inserts:   0 required (direct clearance + optional nylon locknuts)
  - Glue / solder:      0 required for mechanical assembly
  - Plastic-thread tip: Turn screws straight in and stop the moment they seat snug.

0a–0f FAIL-EARLY CHECKLIST (BEFORE RIDING OR ENERGIZING)
  [0a] Print parts/test_coupon.stl first (~18 min, ~14 g). Dry-fit an M3x12
       screw, check snap-slot flex, verify the vertical hinge bore goes cleanly
       through, and gauge ISO 12.70 mm chain roller seating on the 16T arc.
  [0b] Check PSU / DC-DC converter label sticker (must accept 39-55 V DC input!).
       Verify fuse holder has a 5 A blade fuse inline within 15 cm of battery tap.
  [0c] Post-print check: Lay all printed parts flat on a bright desk. Confirm zero
       warped corners, clear counterbores, clean stringing removal, and crisp holes.
  [0d] Multimeter check before energizing: (1) V+/GND continuity (no short!),
       (2) confirm 12.0 V (+/-0.5 V) on aux rail, (3) confirm 5.0 V (+/-0.25 V) on
       USB-C output, (4) verify polarity (+ red / - black) before plugging lights.
  [0e] Harness gauge rule: Use short thick >=14-16 AWG wire (<= 0.15 ohm) from
       48 V pack to buck input. Avoid thin 22 AWG cords (>= 0.65 ohm) which cause
       significant IR drop & heat under full beam + horn + USB surge.
  [0f] Bench shake test: Gently tug hinged lids, snap latches, and slide-out
       battery locks before first road test. Re-check fasteners after 50 km.

MODULAR REPAIR MAP (OPENSCAD PRINTABLE PARTS)
  - Model 05 top organizer tray:   build/stl_lod0/05_utility_cargo/m05_body_shell_print.stl
  - Model 05 organizer hatch lid:  build/stl_lod0/05_utility_cargo/m05_top_hatch_lid_print.stl
  - Model 03 top-tube phone pod:   build/stl_lod0/03_cafe_moped/m03_phone_pod_print.stl
  - Model 03 rear utility basket:  build/stl_lod0/03_cafe_moped/m03_basket_print.stl
  - Model 02 battery service lid:  build/stl_lod0/02_cruiser/m02_battery_print.stl
  - Model 04 side pod door:        build/stl_lod0/04_pit_bike/m04_side_pod_print.stl
  - Model 06 battery service lid:  build/stl_lod0/06_cruiser_trike/m06_battery_print.stl
  - Model 07 battery access lid:   build/stl_lod0/07_trail_trike/m07_battery_print.stl
  - Model 09 CCS charge cap:       build/stl_lod0/09_hubless_moto/m09_tank_print.stl
================================================================================
