# `ebike_scad` Visual Component Catalog

> **Library coverage:** 21 pure-OpenSCAD modules · 165 documented `eb_*` symbols · 10 rendered views (298 KB total PNGs)

- [Full API Reference](API_REFERENCE.md)
- [Library README & Quickstart](../README.md)
- [Interactive Customizer Examples](../examples/)

## Quickstart

```openscad
include <ebike_scad/std.scad>
include <ebike_scad/presets/bike_presets.scad>

// Stepped 90-degree cutaway of the 14-subpart structural battery hub
eb_structural_hub_wheel(
    outer_r     = EB_W00_OUTER_R,
    tube_r      = EB_W00_TUBE_R,
    $eb_cutaway = "stepped_90",
    $eb_explode = 0.0
);
```

## Visual Gallery

### Structural Battery Hub — Sealed Assembly

![Structural Battery Hub — Sealed Assembly](img/structural_hub_sealed.png)

### Structural Battery Hub — Stepped 90° Cutaway

![Structural Battery Hub — Stepped 90° Cutaway](img/structural_hub_cutaway.png)

### Structural Battery Hub — Axial Exploded View

![Structural Battery Hub — Axial Exploded View](img/structural_hub_exploded.png)

### Hubless Direct-Drive Donut Motor (1.0 mm Airgap)

![Hubless Direct-Drive Donut Motor (1.0 mm Airgap)](img/hubless_donut_motor.png)

### Slotted 2- & 4-Piston Calipers + Drilled/Wave Rotors

![Slotted 2- & 4-Piston Calipers + Drilled/Wave Rotors](img/calipers_and_rotors.png)

### ISO 606 (12.70 mm) Multi-Pulley Recumbent Drivetrain

![ISO 606 (12.70 mm) Multi-Pulley Recumbent Drivetrain](img/iso606_drivetrain_multipulley.png)

### Reverse-Trike Pushrod Suspension & Ackermann Knuckles

![Reverse-Trike Pushrod Suspension & Ackermann Knuckles](img/trike_front_suspension.png)

### Hollow Teardrop Tank Shell — Half-Section Cutaway

![Hollow Teardrop Tank Shell — Half-Section Cutaway](img/hollow_teardrop_tank_cutaway.png)

### Folding Chopper Backrest with 3D PALS/MOLLE Webbing

![Folding Chopper Backrest with 3D PALS/MOLLE Webbing](img/folding_molle_backrest.png)

### Ergonomic Lofted Saddles Lineup

![Ergonomic Lofted Saddles Lineup](img/seats_lineup.png)

## Sample BOM Output (`$eb_bom = true` on `eb_structural_hub_wheel()`)

_Enable `$eb_bom = true;` to emit structured `EB_BOM` JSON lines during OpenSCAD Manifold builds._
