"""
Parametric Build123d CAD: MT1 Rounded Chamfered U-Loop Battery Case,
Recessed RGB Light-Pipe Channels, CNC Frame Clamps & Slotted Laser-Cut Rear Truss Plate.

Matches buildMT1DirtBike.ts world coordinates (mm, bike X=fwd, Y=width, Z=up):
  - Battery profile: X in [156, 278], Z(up) in [292, 782], depth Y in [-66, +66] (+bevels -> +-74)
  - Front RGB vertical light-pipe channels along X=278, Z in [460, 750], Y = +-65 mm
  - Rear slotted truss gusset plate: 180 x 78 x 8 mm, centered at (-390, +-97, 710), rot -0.30 rad
"""

from __future__ import annotations

import json
from pathlib import Path
from build123d import (
    Align,
    Box,
    BuildLine,
    BuildPart,
    BuildSketch,
    Compound,
    Cylinder,
    Locations,
    Mode,
    Plane,
    Polygon,
    Polyline,
    Rectangle,
    RectangleRounded,
    SlotCenterToCenter,
    export_step,
    export_stl,
    extrude,
    fillet,
    make_face,
    Pos,
    Rot,
    Spline,
)

OUT_PARTS = Path(__file__).resolve().parent / "parts"
OUT_PARTS.mkdir(parents=True, exist_ok=True)


def build_mt1_battery_case() -> Compound:
    """Sculpted chamfered U-loop vertical battery case with recessed side access ribs & RGB grooves."""
    with BuildPart() as bp:
        # Side silhouette matching buildMT1DirtBike.ts batShape (in bike X, Z_up plane = Build123d XZ)
        with BuildSketch(Plane.XZ):
            with BuildLine():
                l1 = Polyline(
                    (156.0, 294.0),
                    (230.0, 296.0),
                    (256.0, 322.0),
                    (272.0, 385.0),
                    (278.0, 460.0),
                    (278.0, 774.0),
                    (156.0, 782.0),
                    close=True,
                )
            make_face()
        extrude(amount=64.0, both=True)

        # Round outer perimeter edges for sleek sculpted look (match reference photo!)
        outer_edges = [
            e for e in bp.edges()
            if e.length > 100.0 and abs(e.center().Y) > 60.0
        ]
        if outer_edges:
            fillet(outer_edges, radius=8.5)

        # Subtract twin vertical RGB light-pipe channels on front chamfer edge
        for sy in (-1.0, 1.0):
            with Locations(Pos(277.5, sy * 53.0, 608.0)):
                Box(
                    12.0,
                    9.5,
                    298.0,
                    align=(Align.CENTER, Align.CENTER, Align.CENTER),
                    mode=Mode.SUBTRACT,
                )
            # Side recessed industrial access panel groove
            with Locations(Pos(213.0, sy * 64.5, 536.0)):
                Box(
                    86.0,
                    4.0,
                    368.0,
                    align=(Align.CENTER, Align.CENTER, Align.CENTER),
                    mode=Mode.SUBTRACT,
                )
            # 4x horizontal cooling louvers near upper section
            for lz in (695.0, 712.0, 729.0, 746.0):
                with Locations(Pos(213.0, sy * 63.0, lz)):
                    Box(58.0, 4.0, 6.0, mode=Mode.SUBTRACT)

        # 6x ISO 4762 M4 counterbored side fastener pockets
        for sy in (-1.0, 1.0):
            for fz in (385.0, 535.0, 668.0):
                with Locations(Pos(213.0, sy * 64.0, fz)):
                    Cylinder(
                        radius=4.0,
                        height=6.0,
                        rotation=(90, 0, 0),
                        align=(Align.CENTER, Align.CENTER, Align.CENTER),
                        mode=Mode.SUBTRACT,
                    )

        # Top recessed handle pocket
        with Locations(Pos(216.0, 0.0, 780.0)):
            Box(84.0, 78.0, 12.0, align=(Align.CENTER, Align.CENTER, Align.MAX), mode=Mode.SUBTRACT)

    part = bp.part
    part.label = "mt1_battery_case"
    return part


def build_mt1_rgb_light_pipes() -> list:
    """Pair of frosted polycarbonate RGB light-pipe diffusers nested cleanly inside front grooves."""
    pipes = []
    for idx, sy in enumerate((-1.0, 1.0)):
        with BuildPart() as bp:
            # Groove back wall is at X = 277.5 - 6 = 271.5 mm; place diffuser flush starting at X = 271.5 mm!
            with Locations(Pos(275.5, sy * 53.0, 608.0)):
                Box(8.0, 7.6, 288.0, align=(Align.CENTER, Align.CENTER, Align.CENTER))
            # Soft front chamfer on diffuser lens
            fillet([e for e in bp.edges() if e.length > 200.0 and e.center().X > 277.0], radius=1.8)
        p = bp.part
        p.label = f"mt1_rgb_pipe_{'R' if sy > 0 else 'L'}"
        pipes.append(p)
    return pipes


def build_mt1_battery_tray_and_clamps() -> Compound:
    """Lower steel/billet cradle tray + CNC side clamping brackets seating flush outside Y=+-64 mm (0.0 mm3 overlap!)."""
    with BuildPart() as bp:
        # Lower base cradle bridging strictly below battery bottom (Z <= 294.0 mm -> top face flush at 294.0!)
        with Locations(Pos(194.0, 0.0, 288.0)):
            Box(92.0, 156.0, 12.0, align=(Align.CENTER, Align.CENTER, Align.CENTER))
        # Twin lower CNC billet clamp ears flush against outer battery faces Y = +-64.0 mm
        for sy in (-1.0, 1.0):
            with Locations(Pos(168.0, sy * 71.0, 303.0)):
                Box(22.0, 14.0, 18.0)
            with Locations(Pos(218.0, sy * 71.0, 303.0)):
                Box(22.0, 14.0, 18.0)
            # Continuous vertical side tie rib connecting tray up to front downtube clamp ear (strictly Y >= 64.0)
            with Locations(Pos(234.0, sy * 70.0, 353.0)):
                Box(14.0, 12.0, 118.0)
            with Locations(Pos(252.0, sy * 71.0, 396.0)):
                Box(40.0, 14.0, 30.0)
    part = bp.part
    part.label = "mt1_battery_cradle"
    return part


def build_mt1_rear_truss_plate() -> Compound:
    """
    Laser-cut 6061-T6 aluminum slotted rear subframe truss gusset plate (8 mm thick).
    Designed in XY plane centered at origin so Gmsh C3D10 FEA and Blender can orient cleanly.
    Real MT1 silhouette: 180 mm length x 78 mm height x 8 mm thickness with 3 triangular/slotted cutouts
    and 4x M6 (6.4 mm dia) subframe mounting holes.
    """
    with BuildPart() as bp:
        with BuildSketch(Plane.XY):
            # Tapered trapezoidal gusset plate
            with BuildLine():
                Polyline(
                    (-90.0, -39.0),
                    (90.0, -31.0),
                    (86.0, 31.0),
                    (-90.0, 39.0),
                    close=True,
                )
            make_face()

            # 3 machined lightening slot cutouts leaving >= 10 mm ribs
            with Locations((-48.0, 0.0)):
                SlotCenterToCenter(28.0, 26.0, rotation=90.0, mode=Mode.SUBTRACT)
            with Locations((0.0, 0.0)):
                RectangleRounded(42.0, 30.0, 6.0, mode=Mode.SUBTRACT)
            with Locations((48.0, 0.0)):
                SlotCenterToCenter(22.0, 22.0, rotation=90.0, mode=Mode.SUBTRACT)

            # 4x M6 (6.6 mm normal clearance) mounting holes near corners
            for hx, hy in [(-78.0, -26.0), (-78.0, 26.0), (74.0, -20.0), (74.0, 20.0)]:
                with Locations((hx, hy)):
                    from build123d import Circle
                    Circle(radius=3.3, mode=Mode.SUBTRACT)
        extrude(amount=8.0)
        # Subtle edge deburring chamfer
        outer_top = [e for e in bp.edges() if abs(e.center().Z - 8.0) < 0.1 and e.length > 50.0]
        if outer_top:
            from build123d import chamfer
            chamfer(outer_top, length=0.8)

    part = bp.part
    part.label = "mt1_rear_truss_plate"
    return part


def main() -> None:
    bat_case = build_mt1_battery_case()
    pipes = build_mt1_rgb_light_pipes()
    tray = build_mt1_battery_tray_and_clamps()
    truss = build_mt1_rear_truss_plate()

    exports = {
        "mt1_battery_case": bat_case,
        "mt1_battery_cradle": tray,
        "mt1_rgb_pipe_L": pipes[0],
        "mt1_rgb_pipe_R": pipes[1],
        "mt1_rear_truss_plate": truss,
    }
    stats = {}
    import os
    for name, shape in exports.items():
        step_path = OUT_PARTS / f"{name}.step"
        stl_path = OUT_PARTS / f"{name}.stl"
        export_step(shape, os.path.relpath(step_path))
        export_stl(shape, str(stl_path), tolerance=0.25, angular_tolerance=0.45)
        bb = shape.bounding_box()
        stats[name] = {
            "solids": len(shape.solids()),
            "is_valid": bool(shape.is_valid),
            "volume_mm3": round(float(shape.volume), 1),
            "bbox_min_mm": [round(bb.min.X, 2), round(bb.min.Y, 2), round(bb.min.Z, 2)],
            "bbox_max_mm": [round(bb.max.X, 2), round(bb.max.Y, 2), round(bb.max.Z, 2)],
            "step": str(step_path),
            "stl": str(stl_path),
        }
        print(f"  {name}: valid={stats[name]['is_valid']} solids={stats[name]['solids']} vol={stats[name]['volume_mm3']:.0f} mm3")

    bat_asm = Compound(label="mt1_battery_asm", children=[bat_case, tray, *pipes])
    step_path = OUT_PARTS / "mt1_battery_asm.step"
    stl_path = OUT_PARTS / "mt1_battery_asm.stl"
    export_step(bat_asm, os.path.relpath(step_path))
    export_stl(bat_asm, str(stl_path), tolerance=0.25, angular_tolerance=0.45)
    bb = bat_asm.bounding_box()
    stats["mt1_battery_asm"] = {
        "solids": len(bat_asm.solids()),
        "is_valid": bool(bat_asm.is_valid),
        "volume_mm3": round(float(bat_asm.volume), 1),
        "bbox_min_mm": [round(bb.min.X, 2), round(bb.min.Y, 2), round(bb.min.Z, 2)],
        "bbox_max_mm": [round(bb.max.X, 2), round(bb.max.Y, 2), round(bb.max.Z, 2)],
        "step": str(step_path),
        "stl": str(stl_path),
    }
    print(f"  mt1_battery_asm: valid={stats['mt1_battery_asm']['is_valid']} solids={stats['mt1_battery_asm']['solids']} vol={stats['mt1_battery_asm']['volume_mm3']:.0f} mm3")

    (OUT_PARTS / "mt1_metadata.json").write_text(json.dumps({"parts": stats}, indent=2))


if __name__ == "__main__":
    main()
