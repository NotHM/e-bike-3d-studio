"""
Parametric Build123d CAD: S7 Locking Handlebar Smartphone Pod + T73 Quick-Lock
Battery Retention Bracket + Calibration Test Coupon (/hardware-skill-codesign).

Units in Build123d: millimeters (mm).
Assembly frames match Three.js Y-up SI meters when scaled by 0.001:
  Three.js (x, y, z) = Build123d (X, Z, -Y) * 0.001  (or exported via Y-up transform)
Here we author each part in clean CAD millimeters (Z-up inside Build123d for
natural FDM bed pose at Z=0), then transform the S7 pod assembly explicitly
into Three.js Y-up world coordinates during Blender GLB export.

Design principles (hardware-skill-codesign):
  - Single structural screw size: ISO 4762 M3x12 SHCS (3.4 mm normal clearance,
    6.5 mm counterbore, >= 2.0 mm radial wall ligament everywhere)
  - Supports-OFF flat bed poses (z = 0) with <= 3.5% overhang
  - Modular small reprintable keeper clips (1-15 g)
  - Fast calibration test_coupon.stl (M3 clearance + pilot holes, snap rib, rail slot)
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from build123d import (
    Align,
    Axis,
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
    Rectangle,
    RectangleRounded,
    Rot,
    Pos,
    chamfer,
    export_step,
    export_stl,
    extrude,
    fillet,
    make_face,
)

OUT_PARTS = Path(__file__).resolve().parent / "parts"
OUT_PLATES = Path(__file__).resolve().parent / "plates"
OUT_PARTS.mkdir(parents=True, exist_ok=True)
OUT_PLATES.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# Named parametric constants (mm)
# ---------------------------------------------------------------------------
FDM_SLIP = 0.25                # single global calibration clearance (mm)
WALL = 3.2                     # nominal structural wall thickness (>= 2.0 mm)
M3_CLR_R = 1.70                # ISO 273 normal M3 clearance hole radius (3.4 mm dia)
M3_PILOT_R = 1.25              # self-tapping pilot hole radius in PLA/PETG
M3_CBORE_R = 3.25              # ISO 4762 M3 SHCS head clearance radius (6.5 mm dia)
M3_CBORE_DEPTH = 3.4           # recessed flush socket head depth
LIGAMENT_MIN = 2.0             # hardware-skill-codesign minimum hole-wall ligament

# S7 Pod envelope matches buildS7Moped.ts (in mm, local frame before railSlope +0.2304 rad)
# Local buildS7Moped.ts: X in [-120, +116], Y(up) in [-40, +44], Z(width) in [-77, +77]
# In Build123d local pod frame: X = bike X (forward), Y = bike Z (width), Z = bike Y (up)
POD_LEN = 240.0                # X: [-120, +120]
POD_WIDTH = 152.0              # Y: [-76, +76]
POD_HEIGHT = 82.0              # Z: [0, 82] (shifted -40 in Z when placed in bike frame)
POD_CORNER_R = 18.0

# Phone cavity sized for modern 6.7" phone with slim case (166 x 82 x 12 mm max)
# Wait: bike S7 top pod X length is 240 mm, width 152 mm -> phone lies lengthwise along X!
PHONE_LEN = 128.0              # matches S7 builder phoneBody (128 x 76 x 12 mm)
PHONE_WID = 76.0
PHONE_THK = 12.0
VISOR_LEN = 46.0
VISOR_H = 30.0

# T73 Battery retention bracket matches buildTamobykeT73.ts
# Battery body: 410 x 166 x 140 mm (X x Y_up x Z_width), centered at X=20, Y=651 mm
# Tray top at Y=569 mm, rails z = +-84 mm
T73_BAT_W = 140.0              # battery width (mm)
T73_BAT_H = 166.0              # battery height (mm)
T73_CRADLE_THK = 24.0          # bracket strap width along X (mm)
T73_ARM_T = 7.0                # wall thickness (mm)


def build_s7_pod_body() -> Compound:
    """Sculpted aerodynamic S7 top-tube storage pod shell (flat bottom on Z=0)."""
    with BuildPart() as bp:
        # Side-profile extruded horizontally then centered on Y=0
        with BuildSketch(Plane.XZ):
            with BuildLine():
                p0 = (-118.0, 0.0)
                p1 = (114.0, 0.0)
                p2 = (120.0, 26.0)
                p3 = (106.0, 66.0)
                p4 = (82.0, 82.0)
                p5 = (-88.0, 82.0)
                p6 = (-114.0, 60.0)
                p7 = (-120.0, 22.0)
                from build123d import Polyline
                Polyline(p0, p1, p2, p3, p4, p5, p6, p7, close=True)
            make_face()
        extrude(amount=POD_WIDTH / 2.0, both=True)

        # Round longitudinal edges gracefully (safe radius < min edge)
        top_side_edges = [
            e for e in bp.edges()
            if e.center().Z > 6.0 and abs(e.length) > 100.0
        ]
        if top_side_edges:
            fillet(top_side_edges, radius=12.0)

        # Recessed phone bay pocket on top deck (offset -12 mm toward rider)
        with Locations(Pos(-12.0, 0.0, 82.0)):
            Box(
                PHONE_LEN + 2.0 * (4.0 + FDM_SLIP),
                PHONE_WID + 2.0 * (4.0 + FDM_SLIP),
                12.0,
                align=(Align.CENTER, Align.CENTER, Align.MAX),
                mode=Mode.SUBTRACT,
            )

        # Inner waterproof storage cavity accessible from top deck (leaves >= 4 mm walls)
        with Locations(Pos(-12.0, 0.0, 70.0)):
            Box(
                148.0,
                92.0,
                46.0,
                align=(Align.CENTER, Align.CENTER, Align.MAX),
                mode=Mode.SUBTRACT,
            )

        # Side accent flute recesses (chamfered top roof avoids >45 deg print overhang!)
        for sy in (-1.0, 1.0):
            with Locations(Pos(0.0, sy * (POD_WIDTH / 2.0 - 0.5), 38.0)):
                Box(
                    168.0,
                    3.0,
                    18.0,
                    align=(Align.CENTER, Align.CENTER, Align.CENTER),
                    mode=Mode.SUBTRACT,
                )

        # 4x ISO 4762 M3x12 counterbored mount holes to attach cradle + lower rail clamps
        # Keep >= 4 mm radial ligament from pocket edge
        for sx in (-94.0, 78.0):
            for sy in (-56.0, 56.0):
                with Locations(Pos(sx, sy, 82.0)):
                    Cylinder(
                        radius=M3_CLR_R,
                        height=90.0,
                        align=(Align.CENTER, Align.CENTER, Align.MAX),
                        mode=Mode.SUBTRACT,
                    )
                    Cylinder(
                        radius=M3_CBORE_R,
                        height=M3_CBORE_DEPTH,
                        align=(Align.CENTER, Align.CENTER, Align.MAX),
                        mode=Mode.SUBTRACT,
                    )

        # Bottom rail seating channel ribs removed -> flat bottom rests cleanly on Z=0 for supports-OFF printing
        # (rail alignment handled by modular s7_rail_clamp saddles bolted underneath!)

        # Front USB-C cable pass-through slot (open-top channel, zero internal ceiling overhang!)
        with Locations(Pos(62.0, 0.0, 82.0)):
            Box(18.0, 14.0, 18.0, align=(Align.CENTER, Align.CENTER, Align.MAX), mode=Mode.SUBTRACT)

    part = bp.part
    part.label = "s7_pod_body"
    return part


def build_s7_phone_cradle_and_visor() -> Compound:
    """Removable top smartphone cradle bezel + glare-reducing sun visor (orange accent)."""
    with BuildPart() as bp:
        # Base frame seated cleanly on pod deck at Z=82 mm
        with BuildSketch(Plane.XY.offset(82.0)):
            with Locations((-12.0, 0.0)):
                RectangleRounded(PHONE_LEN + 20.0, PHONE_WID + 20.0, 10.0)
            with Locations((-12.0, 0.0)):
                RectangleRounded(PHONE_LEN - 10.0, PHONE_WID - 10.0, 5.0, mode=Mode.SUBTRACT)
        extrude(amount=6.0)

        # Side retaining rails holding phone firmly
        for sy in (-1.0, 1.0):
            with Locations(Pos(-12.0, sy * (PHONE_WID / 2.0 + 4.5), 88.0)):
                Box(
                    PHONE_LEN - 12.0,
                    9.0,
                    12.0,
                    align=(Align.CENTER, Align.CENTER, Align.MIN),
                )
            # Inward anti-drop snap lip (2.5 mm overhang, printable on side or small chamfer)
            with Locations(Pos(-12.0, sy * (PHONE_WID / 2.0 + 0.5), 98.5)):
                Box(
                    44.0,
                    5.0,
                    3.0,
                    align=(Align.CENTER, Align.CENTER, Align.MIN),
                )

        # Rear bumper stop
        with Locations(Pos(-12.0 - PHONE_LEN / 2.0 - 4.5, 0.0, 88.0)):
            Box(
                9.0,
                48.0,
                12.0,
                align=(Align.CENTER, Align.CENTER, Align.MIN),
            )

        # Angled sun visor hood at forward edge (X = +62 to +96 mm)
        with BuildSketch(Plane.XZ):
            with BuildLine():
                from build123d import Polyline
                Polyline(
                    (52.0, 82.0),
                    (78.0, 82.0),
                    (98.0, 114.0),
                    (86.0, 118.0),
                    (66.0, 92.0),
                    (52.0, 88.0),
                    close=True,
                )
            make_face()
        extrude(amount=58.0, both=True)

        # Engrave subtle 0.6 mm "S7" alignment groove on rear stop? Keep visor clean & rigid.
        # 2x rear mounting tabs aligned to pod body holes (at X=-94, Y=+-56) — wait:
        # frame edge X = -12 - 74 = -86; add gusseted side bolt ears so M3x12 seats cleanly
        for sy in (-56.0, 56.0):
            with Locations(Pos(78.0, sy, 82.0)):
                Cylinder(radius=8.0, height=6.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
            with Locations(Pos(-94.0, sy, 82.0)):
                Cylinder(radius=8.0, height=6.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
            # Bridge ribs from frame to ears
            with Locations(Pos(65.0, sy * 0.90, 82.0)):
                Box(28.0, 12.0, 6.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
            with Locations(Pos(-86.0, sy * 0.90, 82.0)):
                Box(20.0, 12.0, 6.0, align=(Align.CENTER, Align.CENTER, Align.MIN))

        # Subtract M3 clearance holes through all 4 ears
        for sx in (-94.0, 78.0):
            for sy in (-56.0, 56.0):
                with Locations(Pos(sx, sy, 81.0)):
                    Cylinder(
                        radius=M3_CLR_R,
                        height=14.0,
                        align=(Align.CENTER, Align.CENTER, Align.MIN),
                        mode=Mode.SUBTRACT,
                    )

    part = bp.part
    part.label = "s7_phone_cradle_visor"
    return part


def build_s7_rail_clamp() -> Compound:
    """Modular under-rail clamp saddle (2x needed, ~11 g each, prints flat Z=0)."""
    with BuildPart() as bp:
        with BuildSketch(Plane.XY):
            RectangleRounded(36.0, 40.0, 5.0)
        extrude(amount=22.0)
        # Tube saddle notch (fits 32 mm dia tube / 16 mm radius; leaves 5.75 mm solid floor web)
        with Locations(Pos(0.0, 0.0, 22.0)):
            Cylinder(
                radius=16.0 + FDM_SLIP,
                height=42.0,
                rotation=(0, 90, 0),
                mode=Mode.SUBTRACT,
            )
        # 2x M3 through-holes outside the tube cradle (Y = +-14.5 mm -> ligament >= 3.8 mm)
        for sy in (-14.5, 14.5):
            with Locations(Pos(0.0, sy, -1.0)):
                Cylinder(
                    radius=M3_CLR_R,
                    height=26.0,
                    align=(Align.CENTER, Align.CENTER, Align.MIN),
                    mode=Mode.SUBTRACT,
                )
    part = bp.part
    part.label = "s7_rail_clamp"
    return part


def build_s7_keeper_clip() -> Compound:
    """Small gravity-safe spring keeper clip locking phone against vibration (~2 g, side-printable 0% overhang!)."""
    with BuildPart() as bp:
        # Build flat L-hook profile in XY so printing flat on Z=0 yields 0.0% overhang AND max layer strength!
        with BuildSketch(Plane.XY):
            with BuildLine():
                from build123d import Polyline
                Polyline(
                    (-22.0, -4.0),
                    (22.0, -4.0),
                    (22.0, 14.0),
                    (8.0, 14.0),
                    (8.0, 10.0),
                    (16.0, 10.0),
                    (16.0, 0.0),
                    (-22.0, 0.0),
                    close=True,
                )
            make_face()
        extrude(amount=16.0)
        # M3 mounting hole through horizontal base arm (along Y)
        with Locations(Pos(-12.0, -2.0, 8.0)):
            Cylinder(
                radius=M3_CLR_R,
                height=12.0,
                rotation=(90, 0, 0),
                align=(Align.CENTER, Align.CENTER, Align.CENTER),
                mode=Mode.SUBTRACT,
            )
    part = bp.part
    part.label = "s7_keeper_clip"
    return part


def build_s7_phone_mock() -> Compound:
    """Reference phone dummy block for assembly render / clearance verification only."""
    with BuildPart() as bp:
        with BuildSketch(Plane.XY.offset(88.0)):
            with Locations((-12.0, 0.0)):
                RectangleRounded(PHONE_LEN - 2.0, PHONE_WID - 2.0, 8.0)
        extrude(amount=9.5)
    part = bp.part
    part.label = "s7_phone_ref"
    return part


def build_t73_battery_retention_bracket() -> Compound:
    """
    T73 quick-lock battery retention U-bracket (prints flat on its back face).
    Clamps around T73 140 mm wide battery body and bolts to tray rails with M3x12.
    """
    inner_w = T73_BAT_W + 2.0 * FDM_SLIP  # 140.5 mm
    outer_w = inner_w + 2.0 * T73_ARM_T   # 154.5 mm
    flange_w = 24.0
    total_w = outer_w + 2.0 * flange_w    # 202.5 mm

    with BuildPart() as bp:
        # Base strap resting on top face of battery (flat on bed Z=0 when printed)
        with Locations(Pos(0.0, 0.0, 0.0)):
            Box(T73_CRADLE_THK, outer_w, T73_ARM_T, align=(Align.CENTER, Align.CENTER, Align.MIN))

        # Twin vertical side arms gripping battery sides
        for sy in (-1.0, 1.0):
            with Locations(Pos(0.0, sy * (inner_w / 2.0 + T73_ARM_T / 2.0), T73_ARM_T)):
                Box(
                    T73_CRADLE_THK,
                    T73_ARM_T,
                    58.0,
                    align=(Align.CENTER, Align.CENTER, Align.MIN),
                )
            # Outer stiffening gusset flange + M3 bolt tab at base
            with Locations(Pos(0.0, sy * (outer_w / 2.0 + flange_w / 2.0 - 0.5), 0.0)):
                Box(
                    T73_CRADLE_THK,
                    flange_w + 1.0,
                    9.0,
                    align=(Align.CENTER, Align.CENTER, Align.MIN),
                )
            # Subtract M3x12 mounting hole (>= 4 mm radial ligament!)
            with Locations(Pos(0.0, sy * (outer_w / 2.0 + flange_w / 2.0), -1.0)):
                Cylinder(
                    radius=M3_CLR_R,
                    height=14.0,
                    align=(Align.CENTER, Align.CENTER, Align.MIN),
                    mode=Mode.SUBTRACT,
                )
            # Chamfer rib along inner lead-in for smooth drop-in battery swap
            with Locations(Pos(0.0, sy * (inner_w / 2.0 + 1.2), 62.5)):
                Box(
                    T73_CRADLE_THK + 1.0,
                    3.0,
                    6.0,
                    rotation=(sy * 35.0, 0.0, 0.0),
                    mode=Mode.SUBTRACT,
                )

        # Lightening pocket on flat top bar (leaves >= 4 mm walls)
        with Locations(Pos(0.0, 0.0, T73_ARM_T - 2.5)):
            Box(12.0, 88.0, 4.0, align=(Align.CENTER, Align.CENTER, Align.MIN), mode=Mode.SUBTRACT)

        # Recessed zip-tie / cable routing slots on side arms
        for sy in (-1.0, 1.0):
            with Locations(Pos(0.0, sy * (inner_w / 2.0 + T73_ARM_T / 2.0), 34.0)):
                Box(10.0, T73_ARM_T + 2.0, 4.5, mode=Mode.SUBTRACT)

    part = bp.part
    part.label = "t73_battery_retention_bracket"
    return part


def build_test_coupon() -> Compound:
    """
    Fast calibration test_coupon.stl (~12 min print, ~9 g PLA/PETG).
    Validates:
      - ISO 4762 M3 clearance hole (3.4 mm) + counterbore (6.5 mm)
      - Self-tapping M3 pilot hole (2.5 mm)
      - S7 pod edge rail snap rib & FDM_SLIP fit
      - T73 battery corner channel clearance
    """
    with BuildPart() as bp:
        with BuildSketch(Plane.XY):
            RectangleRounded(56.0, 38.0, 4.0)
        extrude(amount=6.0)

        # Sample snap-fit retention rib
        with Locations(Pos(16.0, -10.0, 6.0)):
            Box(14.0, 6.0, 9.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
        with Locations(Pos(16.0, -7.2, 13.5)):
            Box(14.0, 3.0, 2.5, align=(Align.CENTER, Align.CENTER, Align.MIN))

        # Sample T73 battery wall corner gauge slot (7.0 + FDM_SLIP gap)
        with Locations(Pos(-16.0, 0.0, 6.0)):
            Box(16.0, 22.0, 10.0, align=(Align.CENTER, Align.CENTER, Align.MIN))
        with Locations(Pos(-16.0, 0.0, 6.5)):
            Box(18.0, T73_ARM_T + 2.0 * FDM_SLIP, 12.0, align=(Align.CENTER, Align.CENTER, Align.MIN), mode=Mode.SUBTRACT)

        # Test holes: clearance+cbore, normal clearance, pilot hole (all >= 3.0 mm ligament)
        hole_specs = [
            (4.0, 10.0, M3_CLR_R, True),
            (16.0, 10.0, M3_CLR_R, False),
            (4.0, -10.0, M3_PILOT_R, False),
        ]
        for hx, hy, hr, cbore in hole_specs:
            with Locations(Pos(hx, hy, -1.0)):
                Cylinder(
                    radius=hr,
                    height=10.0,
                    align=(Align.CENTER, Align.CENTER, Align.MIN),
                    mode=Mode.SUBTRACT,
                )
            if cbore:
                with Locations(Pos(hx, hy, 6.0)):
                    Cylinder(
                        radius=M3_CBORE_R,
                        height=M3_CBORE_DEPTH,
                        align=(Align.CENTER, Align.CENTER, Align.MAX),
                        mode=Mode.SUBTRACT,
                    )

        # Engraved 0.6 mm calibration marker grooves (never raised on bed face!)
        with Locations(Pos(0.0, 14.0, -0.05)):
            Box(30.0, 1.2, 0.65, align=(Align.CENTER, Align.CENTER, Align.MIN), mode=Mode.SUBTRACT)

    part = bp.part
    part.label = "test_coupon"
    return part


def main() -> None:
    pod = build_s7_pod_body()
    cradle = build_s7_phone_cradle_and_visor()
    clamp = build_s7_rail_clamp()
    keeper = build_s7_keeper_clip()
    phone_mock = build_s7_phone_mock()
    t73_brk = build_t73_battery_retention_bracket()
    coupon = build_test_coupon()

    # Export individual STEP & print-pose STL files
    exports = {
        "s7_pod_body": pod,
        "s7_phone_cradle_visor": cradle,
        "s7_rail_clamp": clamp,
        "s7_keeper_clip": keeper,
        "t73_battery_retention_bracket": t73_brk,
        "test_coupon": coupon,
    }
    stats = {}
    for name, shape in exports.items():
        step_path = OUT_PARTS / f"{name}.step"
        stl_path = OUT_PARTS / f"{name}.stl"
        export_step(shape, str(step_path))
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

    # Export combined S7 phone pod assembly (cradle + body) for Three.js GLB export
    # Note: keep cradle + body in local pod frame; exclude dummy phone mock from print kit
    # Offset cradle cleanly by +0.0 mm seated flush on Z=82 mm deck
    s7_asm = Compound(label="s7_phone_pod_asm", children=[pod, cradle])
    s7_asm_step = OUT_PARTS / "s7_phone_pod_asm.step"
    export_step(s7_asm, str(s7_asm_step))
    export_step(Compound(label="s7_phone_pod_with_mock", children=[pod, cradle, phone_mock]), str(OUT_PARTS / "s7_phone_pod_with_mock.step"))

    # Export print plates (flat at Z=0, supports OFF)
    export_stl(coupon, str(OUT_PLATES / "plate_01_test_coupon.stl"), tolerance=0.2, angular_tolerance=0.4)

    # Arrange upgrade kit cleanly on 220x220 mm printer bed
    cradle_bed = Pos(-20.0, 45.0, -82.0) * cradle
    clamp_a = Pos(-60.0, -55.0, 0.0) * clamp
    clamp_b = Pos(-15.0, -55.0, 0.0) * clamp
    keeper_a = Pos(35.0, -55.0, 0.0) * keeper
    t73_bed = Pos(0.0, -90.0, 0.0) * Rot(0, 0, 90) * t73_brk
    plate2 = Compound(children=[cradle_bed, clamp_a, clamp_b, keeper_a, t73_bed])
    export_stl(plate2, str(OUT_PLATES / "plate_02_s7_t73_upgrade_kit.stl"), tolerance=0.25, angular_tolerance=0.45)

    # Write hole/screw manifest for automated audit script
    meta_path = OUT_PARTS / "s7_t73_metadata.json"
    meta_path.write_text(
        json.dumps(
            {
                "parts": stats,
                "s7_pod_transform_to_threejs": {
                    "rail_slope_rad": round(math.atan2(0.19, 0.81), 6),
                    "origin_m": [0.168, 0.914, 0.0],
                    "local_z_shift_mm": -40.0,
                },
                "fastener_spec": "ISO 4762 M3x12 SHCS",
                "m3_hole_centers_mm": [
                    [-94.0, -56.0],
                    [-94.0, 56.0],
                    [78.0, -56.0],
                    [78.0, 56.0],
                ],
                "fdm_slip_mm": FDM_SLIP,
            },
            indent=2,
        )
    )
    print(f"Saved S7/T73 metadata -> {meta_path}")


if __name__ == "__main__":
    main()
