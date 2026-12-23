================================================================================
E-BIKE 3D STUDIO — PRINTABLE UPGRADE PACK (S7 Phone Pod + T73 Battery Bracket)
Printer-Agnostic /hardware-skill-codesign Build Guide
================================================================================

START HERE — HONEST STATUS
  - Digital verification: Build123d B-Rep solids, OpenCASCADE overlap & mate
    checks, FDM overhang/bed-area checks, ngspice-47 48V->12V/5V DC-DC buck &
    harness-drop simulation, Gmsh C3D10 structural mesh on MT1 truss plate.
  - NOT physically verified yet: Print test_coupon.stl FIRST before full plates.
  - CalculiX FEA solver (ccx) is NOT installed on this build host; stress bounds
    in fea/README.md are strictly labeled ANALYTICAL hand calculations.

PRINT SETTINGS (PRINTER-AGNOSTIC — SUPPORTS OFF)
  - Minimum bed size:   220 x 220 mm
  - Nozzle diameter:    0.4 mm
  - Layer height:       0.20 mm (0.24 mm draft ok for test_coupon.stl)
  - Walls / perimeters: 4 walls (1.6 mm shell thickness)
  - Infill:             25% gyroid (main pod) / 40% gyroid (clamps & T73 bracket)
  - Supports:           OFF (flat bed pose at Z = 0)
  - Material:           PETG or ASA recommended for outdoor UV & heat resistance
                        (PLA acceptable for indoor dry-fit test_coupon.stl only!)
  - Color key:          LIGHT GRAY = main structural shells (holes pop clearly)
                        ORANGE     = s7_phone_cradle_visor & keeper clip

FASTENER SIMPLICITY
  - Single screw size:  ISO 4762 M3 x 12 mm stainless (A2-70) SHCS (11 pcs)
  - Heat-set inserts:   0 required (direct clearance + optional nylon locknuts)
  - Glue / solder:      0 required for mechanical assembly
  - Plastic-thread tip: Turn screws straight in and stop the moment they seat snug.

0a–0f FAIL-EARLY CHECKLIST (BEFORE RIDING OR ENERGIZING)
  [0a] Print plates/plate_01_test_coupon.stl first (~12 min, ~7-9 g). Dry-fit an
       M3x12 screw, check snap-rib flex, and confirm T73 battery wall slot fit.
       If tight, adjust FDM_SLIP in s7_phone_pod_and_t73_cradle.py by +0.10 mm.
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
  [0f] Bench shake test: Gently tug phone pod, keeper clip, and T73 battery strap
       before first road test. Check screw tightness again after 50 km.

MODULAR REPAIR MAP
  - Cracked clip or thicker phone case? Reprint only parts/s7_keeper_clip.stl (~12 min).
  - Different frame tube diameter? Adjust radius in build_s7_rail_clamp() and reprint
    only parts/s7_rail_clamp.stl (~20 min each).
  - High-glare ride? Swap parts/s7_phone_cradle_visor.stl without touching main body.
================================================================================
