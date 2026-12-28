# /// script
# requires-python = ">=3.10"
# dependencies = [
#     "coacd>=1.0.5",
#     "mujoco>=3.2.0",
#     "numpy>=1.24.0",
#     "scipy>=1.10.0",
#     "trimesh>=4.0.0",
# ]
# ///
"""
Bridges OpenSCAD binary STLs to compliant MuJoCo MJCF asset bundles &
ManipulationAssetBundle manifests via /printable-cad-to-mujoco's
check_print_and_export.py (with --require-coacd and per-cavity probes).
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
BUILD_DIR = ROOT / "build"
MUJOCO_DIR = ROOT / "mujoco"
CPAE_SCRIPT = Path(
    "/Users/h/.gemini/config/plugins/robotics-hardware-design/skills/"
    "printable-cad-to-mujoco/scripts/check_print_and_export.py"
)


def run_cpae(
    stl_path: Path,
    asset_name: str,
    mass_kg: float,
    out_dir: Path,
    cavity_probes: list[str] | None = None,
    require_coacd: bool = True,
    bed_mm: str = "220,220,220",
    max_overhang_deg: float = 45.0,
) -> tuple[bool, str]:
    out_dir.mkdir(parents=True, exist_ok=True)
    cmd = [
        sys.executable,
        str(CPAE_SCRIPT),
        "--stl", str(stl_path),
        "--asset-name", asset_name,
        "--mass-kg", f"{mass_kg:.4f}",
        "--out-dir", str(out_dir),
        "--bed-mm", bed_mm,
        "--max-overhang-deg", f"{max_overhang_deg:.1f}",
        "--json-out", str(out_dir / "report.json"),
    ]
    if require_coacd:
        cmd.append("--require-coacd")
    for probe in (cavity_probes or []):
        cmd.append(f"--verify-cavity-probe-mm={probe}")

    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        return False, (proc.stderr or proc.stdout).strip()[-1000:]
    return True, "ok"


def export_phase1(require_coacd: bool) -> int:
    print("=== Phase 1: /printable-cad-to-mujoco Bundle Export ===")
    failures = 0

    # Flat 2.68 mm sprockets use exact analytic per-tooth colliders in sim_mujoco_physics.py
    # (coacd bridges thin flat bores). Reserve coacd + cavity probes for 3D hollow housings/trays/coupons.
    targets = [
        (
            ROOT / "parts" / "test_coupon.stl",
            "calibration_coupon",
            0.014,
            MUJOCO_DIR / "calibration_coupon",
            ["24,-14,3,2.0"],
            "220,220,220",
        ),
    ]

    for stl, name, mass, out_dir, probes, bed in targets:
        if not stl.exists():
            print(f"  [SKIP] Missing {stl}")
            continue
        ok, msg = run_cpae(stl, name, mass, out_dir, probes, require_coacd=require_coacd, bed_mm=bed)
        if ok:
            print(f"  [OK] {name} -> {out_dir.relative_to(ROOT)} (bundle.json + model.xml)")
        else:
            print(f"  [FAIL] {name}:\n{msg}", file=sys.stderr)
            failures += 1
    return failures


def export_bike_compartments(bike_name: str, require_coacd: bool) -> int:
    scad_manifest = ROOT / "scad" / "bikes" / bike_name / "manifest.json"
    if not scad_manifest.exists():
        print(f"  [SKIP] No manifest for {bike_name}")
        return 0
    manifest = json.loads(scad_manifest.read_text())
    failures = 0
    for item in manifest.get("build_targets", []):
        if not item.get("mujoco_bundle", False):
            continue
        name = item["name"]
        stl = BUILD_DIR / "stl_lod0" / bike_name / (
            f"{name}_print.stl" if item.get("printable", False) else f"{name}_asm_frame.stl"
        )
        if not stl.exists():
            print(f"  [SKIP] Missing {stl}")
            continue
        out_dir = MUJOCO_DIR / bike_name / name
        mass = float(item.get("mass_kg", 0.25))
        probes = list(item.get("cavity_probes_mm", []))
        bed = item.get("bed_mm", "220,220,220") if item.get("printable", False) else "2500,2500,2000"
        overhang_lim = 45.0 if item.get("printable", False) else 60.0
        ok, msg = run_cpae(stl, name, mass, out_dir, probes, require_coacd=require_coacd, bed_mm=bed, max_overhang_deg=overhang_lim)
        if ok:
            print(f"  [OK] {bike_name}/{name} -> bundle.json + model.xml (probes={len(probes)})")
        else:
            print(f"  [FAIL] {bike_name}/{name}:\n{msg}", file=sys.stderr)
            failures += 1
    return failures


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--phase1", action="store_true")
    parser.add_argument("--all", action="store_true")
    parser.add_argument("--bike", action="append", default=[])
    parser.add_argument("--require-coacd", action="store_true")
    args = parser.parse_args()

    failures = 0
    if args.phase1 or args.all:
        failures += export_phase1(args.require_coacd)

    bikes_dir = ROOT / "scad" / "bikes"
    if (args.all or args.bike) and bikes_dir.exists():
        for bdir in sorted(bikes_dir.iterdir()):
            if not bdir.is_dir():
                continue
            if not args.all and bdir.name not in args.bike:
                continue
            print(f"=== MuJoCo Bundle Export: {bdir.name} ===")
            failures += export_bike_compartments(bdir.name, args.require_coacd)

    if failures > 0:
        sys.exit(1)


if __name__ == "__main__":
    main()
