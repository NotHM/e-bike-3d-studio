"""
Generates bright, clean 2-sheet IKEA-simple assembly manual PNGs for the printable
/hardware-skill-codesign Model 03 Phone Pod + Model 01 Battery Retention Bracket upgrade pack.
Uses real STL mesh projections via matplotlib + trimesh (zero fabricated drawings!).
"""

from __future__ import annotations

from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch
from mpl_toolkits.mplot3d.art3d import Poly3DCollection
import numpy as np
import trimesh

ROOT = Path(__file__).resolve().parent.parent
PARTS = ROOT / "hardware" / "parts"
RENDERS = ROOT / "hardware" / "renders"
RENDERS.mkdir(parents=True, exist_ok=True)


def plot_stl(ax, stl_name: str, color: str, elev: float = 28, azim: float = -48, shift=(0, 0, 0), alpha: float = 0.96, label: str = "") -> None:
    m = trimesh.load_mesh(str(PARTS / stl_name), force="mesh")
    verts = m.vertices + np.array(shift, dtype=float)
    tris = verts[m.faces]
    # Decimate visually only if huge (ours are all < 1.2k tris!)
    coll = Poly3DCollection(tris, facecolor=color, edgecolor="#1e293b", linewidths=0.18, alpha=alpha)
    ax.add_collection3d(coll)
    return verts


def fit_axes(ax, pts: np.ndarray, elev: float = 26, azim: float = -46) -> None:
    mins = pts.min(axis=0)
    maxs = pts.max(axis=0)
    center = 0.5 * (mins + maxs)
    span = float((maxs - mins).max()) * 0.56
    ax.set_xlim(center[0] - span, center[0] + span)
    ax.set_ylim(center[1] - span, center[1] + span)
    ax.set_zlim(center[2] - span, center[2] + span)
    ax.view_init(elev=elev, azim=azim)
    ax.set_axis_off()
    ax.set_facecolor("#f8fafc")


def panel_frame(fig, rect, num: str, title: str, subtitle: str, screw_badge: str | None = None):
    bg = FancyBboxPatch(
        (rect[0], rect[1]), rect[2], rect[3],
        boxstyle="round,pad=0.008,rounding_size=0.015",
        transform=fig.transFigure,
        facecolor="#ffffff", edgecolor="#cbd5e1", linewidth=1.6, zorder=-2,
    )
    fig.patches.append(bg)
    # Step circle badge
    fig.text(
        rect[0] + 0.018, rect[1] + rect[3] - 0.032, num,
        fontsize=14, fontweight="bold", color="#ffffff", ha="center", va="center",
        bbox=dict(boxstyle="circle,pad=0.35", facecolor="#0f172a", edgecolor="none"),
    )
    fig.text(rect[0] + 0.044, rect[1] + rect[3] - 0.025, title, fontsize=11.5, fontweight="bold", color="#0f172a", va="center")
    fig.text(rect[0] + 0.044, rect[1] + rect[3] - 0.052, subtitle, fontsize=8.3, color="#475569", va="center")
    if screw_badge:
        fig.text(
            rect[0] + rect[2] - 0.012, rect[1] + rect[3] - 0.027, screw_badge,
            fontsize=8.2, fontweight="bold", color="#1d4ed8", ha="right", va="center",
            bbox=dict(boxstyle="round,pad=0.28", facecolor="#dbeafe", edgecolor="#60a5fa", linewidth=1.0),
        )


def make_sheet1() -> Path:
    fig = plt.figure(figsize=(11, 7.2), facecolor="#eef2f6")
    fig.text(0.035, 0.945, "E-BIKE 3D STUDIO — PRINTABLE UPGRADE PACK  (SHEET 1 / 2)", fontsize=15.5, fontweight="bold", color="#0f172a")
    fig.text(0.035, 0.914, "Model 03 Locking Phone Pod  +  Model 01 Quick-Lock Battery Bracket  |  Supports OFF  |  1 Screw Size: ISO 4762 M3×12 (BLUE)", fontsize=9.3, color="#334155")

    # Panel 1: Test coupon first
    r1 = (0.03, 0.50, 0.455, 0.39)
    panel_frame(fig, r1, "1", "Print Test Coupon FIRST (~18 min)", "Dry-fit M3×12 screw, snap slot, ISO 12.70 mm arc, and hinge bore first.", "PLA/PETG ≈ 14 g")
    ax1 = fig.add_axes([r1[0] + 0.02, r1[1] + 0.02, r1[2] - 0.04, r1[3] - 0.08], projection="3d")
    pts1 = plot_stl(ax1, "test_coupon.stl", "#fb923c")
    fit_axes(ax1, pts1, elev=30, azim=-40)

    # Panel 2: Parts inventory laid flat
    r2 = (0.515, 0.50, 0.455, 0.39)
    panel_frame(fig, r2, "2", "Lay Out Printed Parts & Fasteners", "GRAY = structural shells (holes pop). ORANGE = clips & visor.", "11× M3×12 BLUE")
    ax2 = fig.add_axes([r2[0] + 0.015, r2[1] + 0.02, r2[2] - 0.03, r2[3] - 0.08], projection="3d")
    p_a = plot_stl(ax2, "s7_pod_body.stl", "#cbd5e1", shift=(-55, 0, 0))
    p_b = plot_stl(ax2, "s7_phone_cradle_visor.stl", "#f97316", shift=(145, 0, -82))
    p_c = plot_stl(ax2, "s7_rail_clamp.stl", "#64748b", shift=(-110, -110, 0))
    p_d = plot_stl(ax2, "s7_keeper_clip.stl", "#fb923c", shift=(-40, -110, 0))
    p_e = plot_stl(ax2, "t73_battery_retention_bracket.stl", "#cbd5e1", shift=(140, -120, 0))
    fit_axes(ax2, np.vstack([p_a, p_b, p_c, p_d, p_e]), elev=42, azim=-68)

    # Panel 3: Seat orange cradle onto S7 pod deck
    r3 = (0.03, 0.055, 0.94, 0.415)
    panel_frame(fig, r3, "3", "Bolt Orange Phone Cradle & Sun Visor onto Model 03 Pod Body", "Align 4 corner ears with pod counterbores. Drive BLUE M3×12 screws straight until snug — do NOT over-torque plastic.", "4× M3×12 BLUE")
    ax3 = fig.add_axes([r3[0] + 0.03, r3[1] + 0.02, r3[2] * 0.62, r3[3] - 0.08], projection="3d")
    p1 = plot_stl(ax3, "s7_pod_body.stl", "#cbd5e1")
    p2 = plot_stl(ax3, "s7_phone_cradle_visor.stl", "#f97316", shift=(0, 0, 26))
    for sx, sy in [(-94, -56), (-94, 56), (78, -56), (78, 56)]:
        ax3.plot([sx, sx], [sy, sy], [122, 86], color="#2563eb", linewidth=2.4, linestyle="--")
    fit_axes(ax3, np.vstack([p1, p2]), elev=24, azim=-48)

    # Color key box on right side of Panel 3
    fig.text(0.66, 0.34, "COLOR & SAFETY KEY", fontsize=10, fontweight="bold", color="#0f172a")
    fig.text(0.66, 0.295, "●  BLUE arrow  =  ISO 4762 M3×12 SHCS", fontsize=8.9, color="#1d4ed8", fontweight="bold")
    fig.text(0.66, 0.255, "●  GREEN arrow =  Linear snap-in direction", fontsize=8.9, color="#15803d", fontweight="bold")
    fig.text(0.66, 0.215, "●  NO glue, inserts, or soldering", fontsize=8.9, color="#334155")
    fig.text(0.66, 0.175, "●  0.4 mm nozzle, 0.2 mm layers,", fontsize=8.8, color="#334155")
    fig.text(0.66, 0.145, "    4 walls, 25–40% gyroid, supports OFF", fontsize=8.8, color="#334155")
    fig.text(0.66, 0.105, "●  PETG / ASA for outdoor UV & heat", fontsize=8.8, color="#b45309", fontweight="bold")

    out = RENDERS / "ikea_manual_sheet1.png"
    fig.savefig(out, dpi=150)
    plt.close(fig)
    return out


def make_sheet2() -> Path:
    fig = plt.figure(figsize=(11, 7.2), facecolor="#eef2f6")
    fig.text(0.035, 0.945, "E-BIKE 3D STUDIO — PRINTABLE UPGRADE PACK  (SHEET 2 / 2)", fontsize=15.5, fontweight="bold", color="#0f172a")
    fig.text(0.035, 0.914, "Steps 4–6: Under-Rail Clamps, Vibration Keeper Clip, Model 01 Battery Strap  +  0a–0f Pre-Ride Checklist", fontsize=9.3, color="#334155")

    # Step 4: Rail clamps under S7 pod
    r4 = (0.03, 0.50, 0.455, 0.39)
    panel_frame(fig, r4, "4", "Attach Twin Under-Rail Clamps (2×)", "Seat saddle notches onto 32 mm sloped top rails; secure from below.", "4× M3×12 BLUE")
    ax4 = fig.add_axes([r4[0] + 0.02, r4[1] + 0.02, r4[2] - 0.04, r4[3] - 0.08], projection="3d")
    q1 = plot_stl(ax4, "s7_rail_clamp.stl", "#64748b", shift=(-40, 0, 0))
    q2 = plot_stl(ax4, "s7_rail_clamp.stl", "#64748b", shift=(40, 0, 0))
    for cx in (-40, 40):
        for cy in (-14.5, 14.5):
            ax4.plot([cx, cx], [cy, cy], [-14, 24], color="#2563eb", linewidth=2.0, linestyle="--")
    fit_axes(ax4, np.vstack([q1, q2]), elev=28, azim=-44)

    # Step 5: Keeper clip snap-in
    r5 = (0.515, 0.50, 0.455, 0.39)
    panel_frame(fig, r5, "5", "Snap In Keeper Clip", "Flex orange cantilever hook straight in; tighten retaining screw.", "SNAP + 1× M3×12")
    ax5 = fig.add_axes([r5[0] + 0.02, r5[1] + 0.02, r5[2] - 0.04, r5[3] - 0.08], projection="3d")
    k1 = plot_stl(ax5, "s7_keeper_clip.stl", "#f97316")
    ax5.quiver(22, 16, 8, -14, -4, 0, color="#16a34a", linewidth=2.8, arrow_length_ratio=0.35)
    fit_axes(ax5, k1, elev=34, azim=-52)

    # Step 6: Model 01 battery retention bracket
    r6 = (0.03, 0.055, 0.455, 0.415)
    panel_frame(fig, r6, "6", "Install Model 01 Battery Bracket", "Drop U-bracket snugly over 140 mm pack; bolt outer ears to tray rails.", "2× M3×12 BLUE")
    ax6 = fig.add_axes([r6[0] + 0.02, r6[1] + 0.02, r6[2] - 0.04, r6[3] - 0.08], projection="3d")
    t1 = plot_stl(ax6, "t73_battery_retention_bracket.stl", "#cbd5e1")
    for sy in (-89.25, 89.25):
        ax6.plot([0, 0], [sy, sy], [-18, 28], color="#2563eb", linewidth=2.2, linestyle="--")
    fit_axes(ax6, t1, elev=26, azim=-36)

    # Checklist panel
    rc = (0.515, 0.055, 0.455, 0.415)
    bg = FancyBboxPatch(
        (rc[0], rc[1]), rc[2], rc[3],
        boxstyle="round,pad=0.008,rounding_size=0.015",
        transform=fig.transFigure,
        facecolor="#fffbeb", edgecolor="#f59e0b", linewidth=1.6, zorder=-2,
    )
    fig.patches.append(bg)
    fig.text(rc[0] + 0.02, rc[1] + rc[3] - 0.036, "PRE-RIDE & ELECTRICAL STOP-GATE CHECKLIST", fontsize=10.5, fontweight="bold", color="#92400e")
    checks = [
        "[  ]  Step 0a: test_coupon.stl dry-fit OK (no cracked snap rib)",
        "[  ]  Step 0b: Check DC-DC label: 39–55 V DC IN -> 12 V / 5 V OUT",
        "[  ]  Step 0c: Inline 5 A fuse within 15 cm of battery positive tap",
        "[  ]  Step 0d: Multimeter: zero V+/GND short; 12.0 V & 5.0 V verified",
        "[  ]  Step 0e: Short 14–16 AWG harness (<= 0.15 Ω, NOT thin 22 AWG!)",
        "[  ]  Step 0f: Bench tug test on phone pod, clip & Model 01 battery strap",
        "[  ]  Honest status: SIM/CAD verified — NOT yet physically ride-tested",
    ]
    for i, line in enumerate(checks):
        fig.text(rc[0] + 0.02, rc[1] + rc[3] - 0.085 - i * 0.042, line, fontsize=8.6, color="#1e293b", fontweight="medium")

    fig.text(rc[0] + 0.02, rc[1] + 0.026, "SCREW TALLY:  4 + 4 + 1 + 2 = 11× M3×12 SHCS (1 size)", fontsize=8.1, fontweight="bold", color="#1d4ed8")

    out = RENDERS / "ikea_manual_sheet2.png"
    fig.savefig(out, dpi=150)
    plt.close(fig)
    return out


if __name__ == "__main__":
    p1 = make_sheet1()
    p2 = make_sheet2()
    print(f"Saved IKEA manuals: {p1}, {p2}")
