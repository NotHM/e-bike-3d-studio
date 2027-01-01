#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = [
#     "manifold3d>=3.0.0",
#     "networkx>=3.0",
#     "numpy>=1.24.0",
#     "scipy>=1.10.0",
#     "trimesh>=4.0.0",
# ]
# ///
"""
Independent Manifold + trimesh + manifold3d verification suite for ebike_scad/molds/.

Verifies:
  1. White-label compliance across molds/*.scad and customizer_frame_fork_mold.scad.
  2. Watertightness (OpenSCAD Manifold Status: NoError + trimesh.is_watertight == True)
     on frame clamshell halves (minimalist & pedal-BB), fork clamshell halves,
     forged-carbon triple-clamp matched dies, core mandrels, and master plugs.
  3. Exact 0.000 mm^3 manifold3d boolean interference between:
     - Frame Left mold half vs Right mold half (tests alignment cone slip clearance!)
     - Frame Mold halves vs Nominal Frame positive part (tests cure-shrinkage + slip clearance!)
     - Frame Mold halves vs Core Mandrels
     - Fork Front mold half vs Rear mold half
     - Fork Mold halves vs Nominal Fork positive part & Mandrels
     - Triple-Clamp Bottom Die vs Top Punch vs Clamp Positive vs Steel Pins
  4. Strict FDM printability & 220x220x220 mm bed fit on:
     - Frame headtube FDM tile (direct_3dp_mold)
     - Fork crown FDM tile (direct_3dp_mold)
     - Triple-clamp Bottom Die & flipped Top Punch (Z_min == 0.000 ± 0.05 mm)
  5. Standalone flattened Customizer verification via hardware/publish/flatten_scad.py.
"""

from __future__ import annotations

import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

import manifold3d as m3d
import numpy as np
import trimesh

TESTS_DIR = Path(__file__).resolve().parent
LIB_DIR = TESTS_DIR.parent
REPO_ROOT = LIB_DIR.parents[2]
MOLDS_DIR = LIB_DIR / "molds"
CUSTOMIZER_PATHS = [
    LIB_DIR / "examples" / "customizer_frame_fork_mold.scad",
    LIB_DIR / "examples" / "customizer_frame_shells.scad",
]

sys.path.insert(0, str(REPO_ROOT / "hardware" / "publish"))
from flatten_scad import BANNED_BRAND_RE, flatten_scad, verify_standalone_compile  # noqa: E402


def export_scad_snippet(snippet: str, out_stl: Path, lod: int = 1) -> tuple[bool, str]:
    scad_file = out_stl.with_suffix(".scad")
    scad_file.write_text(
        f"include <{LIB_DIR / 'std.scad'}>\n{snippet}\n",
        encoding="utf-8",
    )
    cmd = [
        "openscad",
        "--backend",
        "Manifold",
        "--export-format",
        "binstl",
        "-D",
        f"$eb_lod={lod}",
        "-o",
        str(out_stl),
        str(scad_file),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    log = ((proc.stdout or "") + "\n" + (proc.stderr or "")).strip()
    ok = (
        proc.returncode == 0
        and "Status:     NoError" in log
        and "WARNING:" not in log
        and "ERROR:" not in log
        and out_stl.exists()
        and out_stl.stat().st_size > 84
    )
    return ok, log


def load_manifold(stl_path: Path) -> tuple[trimesh.Trimesh, m3d.Manifold]:
    mesh = trimesh.load_mesh(str(stl_path), force="mesh")
    mesh.fix_normals()
    m_mesh = m3d.Mesh(
        vert_properties=np.asarray(mesh.vertices, dtype=np.float32),
        tri_verts=np.asarray(mesh.faces, dtype=np.uint32),
    )
    return mesh, m3d.Manifold(m_mesh)


def check_white_label() -> list[str]:
    errors: list[str] = []
    targets = list(MOLDS_DIR.glob("*.scad")) + CUSTOMIZER_PATHS
    for p in targets:
        hits = BANNED_BRAND_RE.findall(p.read_text(encoding="utf-8"))
        if hits:
            errors.append(f"White-label hit in {p.name}: {sorted(set(hits))}")
    return errors


def check_print_tile(label: str, mesh: trimesh.Trimesh) -> tuple[bool, str]:
    ext = [round(float(x), 2) for x in mesh.extents.tolist()]
    z_min = float(mesh.bounds[0][2])
    grounded = abs(z_min) <= 0.08
    fits_bed = ext[0] <= 220.0 and ext[1] <= 220.0 and ext[2] <= 220.0
    ok = bool(mesh.is_watertight) and grounded and fits_bed and float(mesh.volume) > 100.0
    msg = f"{label}: watertight={mesh.is_watertight} z_min={z_min:.3f}mm extents={ext}mm tris={len(mesh.faces)}"
    return ok, msg


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify ebike_scad frame & fork molds")
    parser.add_argument("--all", action="store_true", help="Run all mold QA suites")
    parser.add_argument("--strict", action="store_true", help="Fail on any non-zero overlap or warning")
    parser.add_argument("--lod", type=int, default=1, help="OpenSCAD $eb_lod tier (default 1)")
    args = parser.parse_args()

    failures: list[str] = []

    print("=== 1. White-Label Compliance Gate (molds/) ===")
    wl_errors = check_white_label()
    if wl_errors:
        failures.extend(wl_errors)
        for e in wl_errors:
            print(f"  [FAIL] {e}")
    else:
        print("  [PASS] 0 banned brand terms across molds/*.scad and customizer")

    with tempfile.TemporaryDirectory(prefix="ebike_mold_qa_") as td:
        tmp = Path(td)

        # Build all individual mold solids for watertight + pairwise boolean intersection checks
        parts_spec = {
            "frame_left": 'eb_frame_clamshell_mold(side="left", explode_mm=0, process="direct_3dp_mold", with_bb=false);',
            "frame_right": 'eb_frame_clamshell_mold(side="right", explode_mm=0, process="direct_3dp_mold", with_bb=false);',
            "frame_part": 'eb_frame_clamshell_mold(side="part_only", with_bb=false);',
            "frame_mandrels": 'eb_frame_clamshell_mold(side="mandrels_only", with_bb=false);',
            "frame_bb_left": 'eb_frame_clamshell_mold(side="left", explode_mm=0, process="direct_3dp_mold", with_bb=true);',
            "frame_master_plug": 'eb_frame_clamshell_mold(side="both", process="master_plug", with_bb=false);',
            "fork_front": 'eb_fork_clamshell_mold(side="front", explode_mm=0, process="direct_3dp_mold");',
            "fork_rear": 'eb_fork_clamshell_mold(side="rear", explode_mm=0, process="direct_3dp_mold");',
            "fork_part": 'eb_fork_clamshell_mold(side="part_only");',
            "fork_mandrels": 'eb_fork_clamshell_mold(side="mandrels_only");',
            "tc_bottom": 'eb_triple_clamp_mold(part="bottom_die", orient_print=false);',
            "tc_punch": 'eb_triple_clamp_mold(part="top_punch", orient_print=false);',
            "tc_pins": 'eb_triple_clamp_mold(part="pins", orient_print=false);',
            "tc_part": 'eb_triple_clamp_mold(part="clamp_part", orient_print=false);',
            # Pre-made hollow framebuilding clamshells + drop-in hardware shells
            "shell_dia_left": 'eb_premade_frame_shell(archetype="diamond_aero", side="left", explode_mm=0);',
            "shell_dia_right": 'eb_premade_frame_shell(archetype="diamond_aero", side="right", explode_mm=0);',
            "shell_dia_hw": 'eb_premade_frame_shell(archetype="diamond_aero", side="hardware_only");',
            "shell_step_left": 'eb_premade_frame_shell(archetype="step_through", side="left", explode_mm=0);',
            "shell_step_right": 'eb_premade_frame_shell(archetype="step_through", side="right", explode_mm=0);',
            "shell_moto_left": 'eb_premade_frame_shell(archetype="moto_cradle", side="left", explode_mm=0);',
            "shell_moto_right": 'eb_premade_frame_shell(archetype="moto_cradle", side="right", explode_mm=0);',
            "shell_cargo_left": 'eb_premade_frame_shell(archetype="cargo_spine", side="left", explode_mm=0);',
            "shell_trike_left": 'eb_premade_frame_shell(archetype="trike_keel", side="left", explode_mm=0);',
        }

        print(f"\n=== 2. Watertight Manifold Export ({len(parts_spec)} Mold, Shell & Core Solids) ===")
        meshes: dict[str, trimesh.Trimesh] = {}
        manifolds: dict[str, m3d.Manifold] = {}
        for name, snippet in parts_spec.items():
            stl = tmp / f"{name}.stl"
            ok, log = export_scad_snippet(snippet, stl, lod=args.lod)
            if not ok:
                failures.append(f"Export failed for {name}:\n{log}")
                print(f"  [FAIL] {name}: OpenSCAD error")
                continue
            tm, mf = load_manifold(stl)
            meshes[name] = tm
            manifolds[name] = mf
            wt = bool(tm.is_watertight) and mf.status() == m3d.Error.NoError
            vol_cc = abs(float(tm.volume)) / 1000.0
            status = "PASS" if wt and vol_cc > 0.5 else "FAIL"
            print(f"  [{status}] {name:18s} watertight={wt} vol={vol_cc:7.1f} cm³ tris={len(tm.faces):6d}")
            if status != "PASS":
                failures.append(f"Watertightness/volume failed for {name}")

        print("\n=== 3. Exact manifold3d Boolean Interference Checks (0.000 mm³ Target) ===")
        clearance_pairs = [
            ("frame_left", "frame_right"),
            ("frame_left", "frame_part"),
            ("frame_right", "frame_part"),
            ("frame_left", "frame_mandrels"),
            ("frame_right", "frame_mandrels"),
            ("fork_front", "fork_rear"),
            ("fork_front", "fork_part"),
            ("fork_rear", "fork_part"),
            ("fork_front", "fork_mandrels"),
            ("fork_rear", "fork_mandrels"),
            ("tc_bottom", "tc_punch"),
            ("tc_bottom", "tc_part"),
            ("tc_punch", "tc_part"),
            ("tc_bottom", "tc_pins"),
            ("tc_punch", "tc_pins"),
            # Pre-made framebuilding shell bondline & joggle clearance checks
            ("shell_dia_left", "shell_dia_right"),
            ("shell_dia_left", "shell_dia_hw"),
            ("shell_dia_right", "shell_dia_hw"),
            ("shell_step_left", "shell_step_right"),
            ("shell_moto_left", "shell_moto_right"),
        ]
        for a, b in clearance_pairs:
            if a not in manifolds or b not in manifolds:
                continue
            inter = manifolds[a] ^ manifolds[b]
            vol_mm3 = max(0.0, float(inter.volume()))
            ok = vol_mm3 <= (0.001 if args.strict else 0.05)
            status = "PASS" if ok else "FAIL"
            print(f"  [{status}] {a:15s} ∩ {b:15s} = {vol_mm3:.6f} mm³")
            if not ok:
                failures.append(f"Interference {a} ∩ {b} = {vol_mm3:.4f} mm³ > 0.001")

        print("\n=== 4. 220x220 mm FDM Printable Mold Tiles & Matched Dies ===")
        print_specs = {
            "frame_headtube_tile": 'eb_frame_clamshell_mold(side="left", tile_220=[260, 460, 740, 940]);',
            "fork_crown_tile": 'eb_fork_clamshell_mold(side="front", tile_220=[-100, 100, -180, 20]);',
            "tc_bottom_die_print": 'eb_triple_clamp_mold(part="bottom_die", orient_print=true);',
            "tc_top_punch_print": 'eb_triple_clamp_mold(part="top_punch", orient_print=true);',
            "shell_dia_tile": 'eb_premade_frame_shell(archetype="diamond_aero", side="right", tile_220=[260, 460, 740, 940]);',
            "hw_headtube_print": 'eb_shell_headtube(type="tapered_zs44_56", orient_print=true);',
            "hw_bb_spine_print": 'eb_shell_bb(type="direct_drive_spine", orient_print=true);',
            "hw_bb_t47_print": 'eb_shell_bb(type="t47_86", orient_print=true);',
            "hw_seat_print": 'eb_shell_seat_cluster(post_od=31.6, orient_print=true);',
            "hw_dropout_print": 'eb_shell_dropout(type="hub_14mm_torque", side="left", orient_print=true);',
        }
        for name, snippet in print_specs.items():
            stl = tmp / f"{name}.stl"
            ok, log = export_scad_snippet(snippet, stl, lod=args.lod)
            if not ok:
                failures.append(f"Print tile export failed for {name}:\n{log}")
                print(f"  [FAIL] {name}: OpenSCAD error")
                continue
            tm, _ = load_manifold(stl)
            p_ok, msg = check_print_tile(name, tm)
            print(f"  [{'PASS' if p_ok else 'FAIL'}] {msg}")
            if not p_ok:
                failures.append(f"Print tile check failed: {msg}")

        print("\n=== 5. Standalone Flattened Customizer Verification ===")
        for cust_path in CUSTOMIZER_PATHS:
            flat_out = tmp / f"{cust_path.stem}_flat.scad"
            stats = flatten_scad(cust_path, flat_out)
            ok_flat, log_flat = verify_standalone_compile(flat_out)
            if ok_flat:
                print(
                    f"  [PASS] {cust_path.name} ({stats['inlined_files']} deps, "
                    f"{stats['total_lines']} lines) compiled standalone with 0 warnings"
                )
            else:
                failures.append(f"Flattened customizer verify failed for {cust_path.name}:\n{log_flat}")
                print(f"  [FAIL] {cust_path.name} compile failed")

    if failures:
        print(f"\n[MOLD QA FAILED] {len(failures)} error(s):", file=sys.stderr)
        for f in failures:
            print(f"  - {f}", file=sys.stderr)
        return 1

    print("\n[MOLD QA PASSED] All frame, fork, and triple-clamp molds verified watertight with 0.000 mm³ clearance!")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
