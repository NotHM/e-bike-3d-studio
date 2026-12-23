"""
Parametric Build123d CAD: AWW Smooth Organic Lofted White Monocoque Shell.

Matches public/assets/aistudio/Screenshot_2026-11-28_at_1.27.14_PM_397acc98.png
and buildAWWCargoMoped.ts world coordinates (mm, bike X=fwd, Y=width, Z=up):
  - Front arch foot: X in [280, 355], Z(up) = 310 mm
  - Smooth vertical sweep up front leg to shoulder curve around (335, 855)
  - Sleek horizontal cargo crown across X in [20, 210], Z(up) in [815, 892]
  - Flowing rearward taper down to rider saddle nose (-220, 690)
  - Width: ~235 mm max across upper crown, gently sculpted shoulders (lofted sections!)
  - Recessed top coral organizer tray & hinged pearl-white hatch lid at (115, 0, 892)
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
    Locations,
    Mode,
    Plane,
    Pos,
    RectangleRounded,
    Rot,
    Spline,
    Vector,
    export_step,
    export_stl,
    extrude,
    fillet,
    loft,
)

OUT_PARTS = Path(__file__).resolve().parent / "parts"
OUT_PARTS.mkdir(parents=True, exist_ok=True)


def _rounded_section_plane(
    origin: tuple[float, float, float],
    tangent: tuple[float, float, float],
    width_y: float,
    thickness_n: float,
    corner_r: float,
) -> BuildSketch:
    """Create a loft cross-section perpendicular to spine tangent, keeping Y as bike width."""
    tx, ty, tz = tangent
    t_vec = Vector(tx, ty, tz).normalized()
    # Build local plane with x_dir along bike width Y (0, 1, 0) and z_dir along tangent
    plane = Plane(origin=Vector(*origin), x_dir=Vector(0, 1, 0), z_dir=t_vec)
    with BuildSketch(plane) as sk:
        RectangleRounded(width_y, thickness_n, min(corner_r, width_y * 0.35, thickness_n * 0.35))
    return sk.sketch


def build_aww_monocoque_shell() -> Compound:
    """
    True multi-station organic lofted AWW C-arch monocoque shell matching the smooth
    sculptural crown, rounded side shoulders, and tucked rear waist in the reference photo.
    Uses clean, non-crossing tangent-aligned RectangleRounded cross-sections.
    """
    # Spine stations: (center_x, center_y, center_z, tilt_deg_around_Y, width_y, thickness, corner_r)
    # Using Plane.XZ tilted cleanly keeps every cross-section's x_dir strictly (0, 1, 0) -> zero twist!
    stations = [
        (318.0, 0.0, 312.0,   0.0, 224.0, 74.0, 22.0),
        (318.0, 0.0, 360.0,   0.0, 228.0, 75.0, 23.0),
        (318.0, 0.0, 500.0,   0.0, 232.0, 76.0, 24.0),
        (318.0, 0.0, 685.0,  -4.0, 234.0, 76.0, 26.0),
        (304.0, 0.0, 772.0, -24.0, 230.0, 76.0, 27.0),
        (264.0, 0.0, 834.0, -56.0, 228.0, 78.0, 28.0),
        (195.0, 0.0, 855.0, -84.0, 226.0, 78.0, 28.0),
        (100.0, 0.0, 853.0, -93.0, 224.0, 76.0, 28.0),
        ( 15.0, 0.0, 836.0, -112.0, 214.0, 72.0, 26.0),
        (-65.0, 0.0, 790.0, -130.0, 204.0, 66.0, 24.0),
        (-138.0, 0.0, 725.0, -134.0, 198.0, 62.0, 22.0),
        (-196.0, 0.0, 668.0, -134.0, 196.0, 58.0, 20.0),
    ]

    with BuildPart() as bp:
        import math
        sk_list = []
        for (cx, cy, cz, tilt_deg, wy, th, cr) in stations:
            ang = math.radians(tilt_deg)
            # Local z_dir points along spine tangent in XZ plane
            z_dir = Vector(math.sin(ang), 0.0, math.cos(ang))
            plane = Plane(origin=Vector(cx, cy, cz), x_dir=Vector(0.0, 1.0, 0.0), z_dir=z_dir)
            with BuildSketch(plane) as sk:
                RectangleRounded(wy, th, min(cr, wy * 0.35, th * 0.35))
            sk_list.append(sk.sketch)
        # Note: add gentle linear stations at bottom foot + switch smooth loft to avoid cubic overshoot below 310 mm
        loft(sk_list, ruled=False)

        # Recessed top storage organizer hatch cutout seated cleanly on upper crown
        # Use shared rotated local datum frame: crown_frame = Pos(115, 0, 864) * Rot(0, 2.3, 0)
        with Locations(Pos(115.0, 0.0, 864.0) * Rot(0.0, 2.3, 0.0)):
            with Locations(Pos(0.0, 0.0, 0.0)):
                Box(
                    188.0,
                    148.0,
                    40.0,
                    align=(Align.CENTER, Align.CENTER, Align.MIN),
                    mode=Mode.SUBTRACT,
                )

    part = bp.part
    part.label = "aww_monocoque_arch"
    return part


def build_aww_coral_tray() -> Compound:
    """Modular coral-red top organizer tray nested inside the upper arch recess (flush floor contact)."""
    with BuildPart() as bp:
        with Locations(Pos(115.0, 0.0, 864.0) * Rot(0.0, 2.3, 0.0)):
            with BuildSketch(Plane.XY):
                RectangleRounded(182.0, 142.0, 12.0)
            extrude(amount=32.0)
            # Inner compartment pocket
            with Locations(Pos(0.0, 0.0, 32.0)):
                with BuildSketch(Plane.XY):
                    RectangleRounded(162.0, 122.0, 8.0)
                extrude(amount=-24.0, mode=Mode.SUBTRACT)
            # Organizer divider rib
            with Locations(Pos(0.0, 0.0, 8.0)):
                Box(6.0, 124.0, 22.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
    part = bp.part
    part.label = "aww_coral_tray"
    return part


def build_aww_hatch_lid() -> Compound:
    """Flush hinged pearl-white top storage hatch lid seated cleanly over coral tray (exact shared datum)."""
    with BuildPart() as bp:
        with Locations(Pos(115.0, 0.0, 864.0) * Rot(0.0, 2.3, 0.0)):
            with Locations(Pos(0.0, 0.0, 32.0)):
                with BuildSketch(Plane.XY):
                    RectangleRounded(186.0, 146.0, 13.0)
                extrude(amount=11.0)
            fillet([e for e in bp.edges() if e.center().Z > 900.0 and e.length > 80.0], radius=3.5)
    part = bp.part
    part.label = "aww_hatch_lid"
    return part


def main() -> None:
    arch = build_aww_monocoque_shell()
    tray = build_aww_coral_tray()
    lid = build_aww_hatch_lid()

    exports = {
        "aww_monocoque_arch": arch,
        "aww_coral_tray": tray,
        "aww_hatch_lid": lid,
    }
    stats = {}
    import os
    for name, shape in exports.items():
        step_path = OUT_PARTS / f"{name}.step"
        stl_path = OUT_PARTS / f"{name}.stl"
        export_step(shape, os.path.relpath(step_path))
        export_stl(shape, str(stl_path), tolerance=0.3, angular_tolerance=0.45)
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

    asm = Compound(label="aww_body_shell_asm", children=[arch, tray, lid])
    step_path = OUT_PARTS / "aww_body_shell_asm.step"
    stl_path = OUT_PARTS / "aww_body_shell_asm.stl"
    export_step(asm, os.path.relpath(step_path))
    export_stl(asm, str(stl_path), tolerance=0.3, angular_tolerance=0.45)
    bb = asm.bounding_box()
    stats["aww_body_shell_asm"] = {
        "solids": len(asm.solids()),
        "is_valid": bool(asm.is_valid),
        "volume_mm3": round(float(asm.volume), 1),
        "bbox_min_mm": [round(bb.min.X, 2), round(bb.min.Y, 2), round(bb.min.Z, 2)],
        "bbox_max_mm": [round(bb.max.X, 2), round(bb.max.Y, 2), round(bb.max.Z, 2)],
        "step": str(step_path),
        "stl": str(stl_path),
    }
    print(f"  aww_body_shell_asm: valid={stats['aww_body_shell_asm']['is_valid']} solids={stats['aww_body_shell_asm']['solids']} vol={stats['aww_body_shell_asm']['volume_mm3']:.0f} mm3")

    (OUT_PARTS / "aww_metadata.json").write_text(json.dumps({"parts": stats}, indent=2))


if __name__ == "__main__":
    main()
