#!/usr/bin/env python3
"""
Standard-library OpenSCAD Manifold validator for the 14 structural battery hub
sub-components (assembled, CUTAWAY=1, EXPLODE=1, and each individual SUBPART)
plus all 4 featured hero bike assemblies (02_cruiser, 06_cruiser_trike,
08_recumbent_trike, 09_hubless_moto).
"""
from __future__ import annotations

import argparse
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCAD_DIR = ROOT / "scad"
OUT_DIR = ROOT / "out" / "subparts"

WHEEL_SUBPARTS = [
    "tire_rim",
    "anode",
    "electrolyte",
    "cathode",
    "led_halos",
    "spokes_busbars",
    "hub_barrel",
    "halbach_rotor",
    "stator_coils",
    "bms_pcb",
    "bearings_axle",
    "endcaps",
    "brake_disc",
    "cassette",
]

FEATURED_BIKES = [
    ("02_cruiser", "bikes/02_cruiser/assembly.scad"),
    ("06_cruiser_trike", "bikes/06_cruiser_trike/assembly.scad"),
    ("09_hubless_moto", "bikes/09_hubless_moto/assembly.scad"),
    ("08_recumbent_trike", "bikes/08_recumbent_trike/assembly.scad"),
]


def run_openscad(scad_file: Path, out_file: Path, defines: list[str], render_png: bool = False, camera: str | None = None) -> tuple[bool, str]:
    out_file.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["openscad", "--backend", "Manifold"]
    if render_png:
        cmd += ["--render", "--imgsize=1024,768"]
        if camera:
            cmd += [f"--camera={camera}"]
    for d in defines:
        cmd += ["-D", d]
    cmd += ["-o", str(out_file), str(scad_file)]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    combined = (proc.stdout or "") + "\n" + (proc.stderr or "")
    ok = proc.returncode == 0 and out_file.exists() and out_file.stat().st_size > 100
    if not render_png and "Status:     NoError" not in combined:
        ok = False
    return ok, combined


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--render-dir", type=Path, default=None, help="Optional directory to emit preview PNGs")
    args = parser.parse_args()

    failures: list[str] = []
    hub_scad = SCAD_DIR / "structural_battery_hub.scad"

    print("=== Validating 14 Structural Battery Hub Sub-Components ===")
    for sp in WHEEL_SUBPARTS:
        stl = OUT_DIR / f"w00_{sp}.stl"
        ok, log = run_openscad(hub_scad, stl, [f'SUBPART="{sp}"', "LOD=0"])
        status = "PASS" if ok else "FAIL"
        print(f"  [{status}] w00_{sp}.stl ({stl.stat().st_size // 1024 if stl.exists() else 0} KB)")
        if not ok:
            failures.append(f"w00_{sp}: {log.strip().splitlines()[-5:]}")

    # Validate assembled, CUTAWAY=1, and EXPLODE=1
    for label, defines in [
        ("hub_assembled", ['SUBPART="all"', "CUTAWAY=0", "EXPLODE=0", "LOD=0"]),
        ("hub_cutaway",   ['SUBPART="all"', "CUTAWAY=1", "EXPLODE=0", "LOD=0"]),
        ("hub_exploded",  ['SUBPART="all"', "CUTAWAY=0", "EXPLODE=1", "LOD=0"]),
    ]:
        stl = OUT_DIR / f"{label}.stl"
        ok, log = run_openscad(hub_scad, stl, defines)
        status = "PASS" if ok else "FAIL"
        print(f"  [{status}] {label}.stl ({stl.stat().st_size // 1024 if stl.exists() else 0} KB)")
        if not ok:
            failures.append(f"{label}: {log.strip().splitlines()[-5:]}")

    print("\n=== Validating 4 Featured Bike Assemblies (LOD=0) ===")
    for name, rel in FEATURED_BIKES:
        scad_path = SCAD_DIR / rel
        stl = OUT_DIR / f"{name}_assembly.stl"
        ok, log = run_openscad(scad_path, stl, ["LOD=0"])
        status = "PASS" if ok else "FAIL"
        print(f"  [{status}] {name}_assembly.stl ({stl.stat().st_size // 1024 if stl.exists() else 0} KB)")
        if not ok:
            failures.append(f"{name}: {log.strip().splitlines()[-5:]}")

    if args.render_dir:
        print(f"\n=== Rendering Preview PNGs to {args.render_dir} ===")
        render_jobs = [
            (hub_scad, args.render_dir / "scad_hub_cutaway.png", ['SUBPART="all"', "CUTAWAY=1", "EXPLODE=0", "LOD=0"], "0,0,0,65,0,32,960"),
            (hub_scad, args.render_dir / "scad_hub_exploded.png", ['SUBPART="all"', "CUTAWAY=0", "EXPLODE=1", "LOD=0"], "0,0,0,66,0,46,1360"),
            (SCAD_DIR / "bikes/02_cruiser/assembly.scad", args.render_dir / "scad_02_cruiser.png", ["LOD=0"], "0,0,580,72,0,32,2750"),
            (SCAD_DIR / "bikes/06_cruiser_trike/assembly.scad", args.render_dir / "scad_06_cruiser_trike.png", ["LOD=0"], "0,0,460,68,0,38,2950"),
            (SCAD_DIR / "bikes/09_hubless_moto/assembly.scad", args.render_dir / "scad_09_hubless_moto.png", ["LOD=0"], "-120,0,540,72,0,32,2750"),
            (SCAD_DIR / "bikes/08_recumbent_trike/assembly.scad", args.render_dir / "scad_08_chill_ride.png", ["LOD=0"], "0,0,450,68,0,38,2950"),
        ]
        for scad_p, png_p, defs, cam in render_jobs:
            ok, log = run_openscad(scad_p, png_p, defs, render_png=True, camera=cam)
            print(f"  [{'PASS' if ok else 'FAIL'}] {png_p.name}")
            if not ok:
                failures.append(f"render {png_p.name}: {log.strip().splitlines()[-4:]}")

    if failures:
        print("\nFAILURES:", file=sys.stderr)
        for f in failures:
            print(" -", f, file=sys.stderr)
        return 1

    print("\nALL OPENSCAD SUB-COMPONENTS & FEATURED BIKES PASSED MANIFOLD CHECK!")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
