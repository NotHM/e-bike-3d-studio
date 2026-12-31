# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""
Parallel OpenSCAD (--backend Manifold --export-format binstl) compiler with
SHA-256 caching. Compiles:
  - Phase 1 standalone chain rig & test coupon
  - Per-bike assemblies (LOD0 asm_frame + print, LOD1 web)
"""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import hashlib
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
SCAD_DIR = ROOT / "scad"
BUILD_DIR = ROOT / "build"
CACHE_PATH = BUILD_DIR / ".scad_cache.json"


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    h.update(path.read_bytes())
    return h.hexdigest()


def run_openscad(
    scad_file: Path,
    out_stl: Path,
    defines: dict[str, object],
    cache: dict[str, str],
    lib_hash: str,
    force: bool = False,
) -> tuple[Path, bool, str]:
    out_stl.parent.mkdir(parents=True, exist_ok=True)
    key = f"{scad_file.relative_to(ROOT)}::{out_stl.relative_to(ROOT)}::{json.dumps(defines, sort_keys=True)}"
    sig = f"{sha256_file(scad_file)}:{lib_hash}"
    if not force and out_stl.exists() and cache.get(key) == sig and out_stl.stat().st_size > 84:
        return out_stl, True, "cached"

    cmd = [
        "openscad",
        "--backend", "Manifold",
        "--export-format", "binstl",
        "-o", str(out_stl),
    ]
    for k, v in defines.items():
        if isinstance(v, str):
            cmd.extend(["-D", f'{k}="{v}"'])
        else:
            cmd.extend(["-D", f"{k}={v}"])
    cmd.append(str(scad_file))

    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        return out_stl, False, (proc.stderr or proc.stdout).strip()[:800]
    cache[key] = sig
    kb = out_stl.stat().st_size / 1024.0
    return out_stl, True, f"built ({kb:.1f} KB)"


def compute_lib_hash() -> str:
    h = hashlib.sha256()
    lib_dir = SCAD_DIR / "lib"
    if lib_dir.exists():
        for p in sorted(lib_dir.glob("*.scad")):
            h.update(p.relative_to(SCAD_DIR).as_posix().encode())
            h.update(p.read_bytes())
    eb_dir = SCAD_DIR / "ebike_scad"
    if eb_dir.exists():
        for p in sorted(eb_dir.rglob("*.scad")):
            h.update(p.relative_to(SCAD_DIR).as_posix().encode())
            h.update(p.read_bytes())
    return h.hexdigest()[:16]


def load_cache() -> dict[str, str]:
    if CACHE_PATH.exists():
        try:
            return json.loads(CACHE_PATH.read_text())
        except Exception:
            return {}
    return {}


def save_cache(cache: dict[str, str]) -> None:
    BUILD_DIR.mkdir(parents=True, exist_ok=True)
    CACHE_PATH.write_text(json.dumps(cache, indent=2, sort_keys=True))


def collect_jobs(targets: list[str]) -> list[tuple[Path, Path, dict[str, object]]]:
    jobs: list[tuple[Path, Path, dict[str, object]]] = []

    if "phase1" in targets or "all" in targets:
        coupon = SCAD_DIR / "test_coupon.scad"
        if coupon.exists():
            jobs.append((coupon, ROOT / "parts" / "test_coupon.stl", {"LOD": 0, "MODE": "print"}))
        rig = SCAD_DIR / "chain_rig_demo.scad"
        if rig.exists():
            for part in ("front_sprocket", "rear_sprocket", "inner_link", "outer_link"):
                jobs.append((
                    rig,
                    BUILD_DIR / "stl_lod0" / "chain_rig" / f"{part}.stl",
                    {"LOD": 0, "RIG_PART": part},
                ))
            jobs.append((
                rig,
                BUILD_DIR / "stl_lod0" / "chain_rig" / "chain_rig_asm.stl",
                {"LOD": 0, "RIG_PART": "all"},
            ))

    bikes_dir = SCAD_DIR / "bikes"
    if bikes_dir.exists():
        for bdir in sorted(bikes_dir.iterdir()):
            if not bdir.is_dir():
                continue
            if "all" not in targets and bdir.name not in targets:
                continue
            manifest_path = bdir / "manifest.json"
            if manifest_path.exists():
                manifest = json.loads(manifest_path.read_text())
                for item in manifest.get("build_targets", []):
                    scad_path = bdir / item["scad"]
                    base_defines = dict(item.get("defines", {}))
                    name = item["name"]
                    # LOD0 assembly frame
                    jobs.append((
                        scad_path,
                        BUILD_DIR / "stl_lod0" / bdir.name / f"{name}_asm_frame.stl",
                        {**base_defines, "LOD": 0, "MODE": "asm"},
                    ))
                    # LOD0 flat print pose (for printable modular parts)
                    if item.get("printable", False):
                        jobs.append((
                            scad_path,
                            BUILD_DIR / "stl_lod0" / bdir.name / f"{name}_print.stl",
                            {**base_defines, "LOD": 0, "MODE": "print"},
                        ))
                    # LOD1 web studio mesh
                    if item.get("web_glb", True):
                        jobs.append((
                            scad_path,
                            BUILD_DIR / "stl_lod1" / bdir.name / f"{name}_web.stl",
                            {**base_defines, "LOD": 1, "MODE": "asm"},
                        ))
            else:
                for p in sorted(bdir.glob("*.scad")):
                    if p.name in ("params.scad", "assembly.scad"):
                        continue
                    stem = p.stem
                    jobs.append((
                        p,
                        BUILD_DIR / "stl_lod0" / bdir.name / f"{stem}_asm_frame.stl",
                        {"LOD": 0, "MODE": "asm"},
                    ))
                    jobs.append((
                        p,
                        BUILD_DIR / "stl_lod1" / bdir.name / f"{stem}_web.stl",
                        {"LOD": 1, "MODE": "asm"},
                    ))
    return jobs


def main() -> None:
    parser = argparse.ArgumentParser(description="Compile OpenSCAD targets via Manifold backend")
    parser.add_argument("--all", action="store_true", help="Build Phase 1 + all bikes")
    parser.add_argument("--phase1", action="store_true", help="Build chain rig + test coupon")
    parser.add_argument("--bike", action="append", default=[], help="Specific bike dir name(s)")
    parser.add_argument("--jobs", type=int, default=4, help="Parallel OpenSCAD workers")
    parser.add_argument("--force", action="store_true", help="Ignore SHA-256 build cache")
    args = parser.parse_args()

    targets: list[str] = []
    if args.all:
        targets.append("all")
    if args.phase1:
        targets.append("phase1")
    targets.extend(args.bike)
    if not targets:
        targets = ["phase1"]

    jobs = collect_jobs(targets)
    if not jobs:
        print("No OpenSCAD build targets found.")
        return

    cache = load_cache()
    lib_hash = compute_lib_hash()
    failures: list[tuple[Path, str]] = []
    built = 0
    cached = 0

    print(f"=== OpenSCAD Manifold Build ({len(jobs)} targets, {args.jobs} workers) ===")
    with ThreadPoolExecutor(max_workers=max(1, args.jobs)) as pool:
        futs = [pool.submit(run_openscad, s, o, d, cache, lib_hash, args.force) for s, o, d in jobs]
        for f in as_completed(futs):
            out_path, ok, msg = f.result()
            if ok:
                if msg == "cached":
                    cached += 1
                else:
                    built += 1
                    print(f"  [OK] {out_path.relative_to(ROOT)} -> {msg}")
            else:
                failures.append((out_path, msg))
                print(f"  [FAIL] {out_path.relative_to(ROOT)}:\n    {msg}", file=sys.stderr)

    save_cache(cache)
    print(f"Done: {built} built, {cached} cached, {len(failures)} failed.")
    if failures:
        sys.exit(1)


if __name__ == "__main__":
    main()
