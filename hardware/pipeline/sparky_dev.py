#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""
Sparky v4 Unified Hardware Developer Orchestrator & Incremental Watch Pipeline.

Pure Python standard-library entrypoint (`uv run hardware/pipeline/sparky_dev.py`)
that chains the full parametric CAD -> Rust generative mesh enrichment -> sub-mm
clearance verification -> exact mass/inertia + MuJoCo sync -> CalculiX/Gmsh FEA
pipeline, with live polling `--watch` mode and structured `--json-report` output.

Stages per target bike:
  1. `build_scad.py`               : SHA-256 cached OpenSCAD Manifold STL build
  2. `sparky-cad enrich`           : Bevel, selective subdiv, knurl, hero `.glb`
  3. `sparky-cad verify`           : Watertightness, clearance & budget check
  4. `sparky-cad mass --sync-mujoco`: Signed-tet SI mass/inertia + MuJoCo XML + TS physics
  5. `sparky-cad fea --run-gmsh`   : C3D10/B31 CalculiX deck generation + Gmsh meshing
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time
from typing import Any

HW_ROOT = Path(__file__).resolve().parent.parent
REPO_ROOT = HW_ROOT.parent
SCAD_DIR = HW_ROOT / "scad"
BIKES_SCAD_DIR = SCAD_DIR / "bikes"
WHEEL00_SCAD_DIR = SCAD_DIR / "structural_battery_hub"
SPECS_DIR = HW_ROOT / "specs"
BUILD_DIR = HW_ROOT / "build"
PIPELINE_DIR = HW_ROOT / "pipeline"

MATERIALS_SPEC_PATH = SPECS_DIR / "materials.json"
GENERATIVE_RULES_PATH = SPECS_DIR / "generative_rules.json"
MODELS_SPEC_PATH = SPECS_DIR / "models.json"
GENERATED_PHYSICS_TS = REPO_ROOT / "src" / "data" / "generatedPhysics.ts"

SHARED_SCAD_DIRS = ("lib", "ebike_scad")


def load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def discover_bike_targets() -> tuple[list[str], dict[str, str]]:
    """Return sorted SCAD target names and alias map (model_id -> scad_target)."""
    targets: list[str] = []
    aliases: dict[str, str] = {}

    if WHEEL00_SCAD_DIR.exists():
        targets.append("wheel_00")
        aliases["wheel_00"] = "wheel_00"
        aliases["structural_battery_hub"] = "wheel_00"

    if BIKES_SCAD_DIR.exists():
        for d in sorted(BIKES_SCAD_DIR.iterdir()):
            if not d.is_dir():
                continue
            targets.append(d.name)
            aliases[d.name] = d.name
            manifest = d / "manifest.json"
            if manifest.exists():
                try:
                    data = load_json(manifest)
                    bid = data.get("bike_id")
                    if isinstance(bid, str):
                        aliases[bid] = d.name
                except Exception:
                    pass

    if MATERIALS_SPEC_PATH.exists():
        try:
            mats = load_json(MATERIALS_SPEC_PATH)
            for scad_key, model_id in mats.get("scad_dir_to_model_id", {}).items():
                canonical = "wheel_00" if scad_key == "structural_battery_hub" else scad_key
                if canonical in targets:
                    aliases.setdefault(model_id, canonical)
                    aliases.setdefault(scad_key, canonical)
        except Exception:
            pass

    return targets, aliases


def resolve_requested_bikes(raw_bikes: list[str]) -> list[str]:
    all_targets, aliases = discover_bike_targets()
    if not raw_bikes or "all" in raw_bikes:
        return all_targets
    resolved: list[str] = []
    unknown: list[str] = []
    for item in raw_bikes:
        for token in item.split(","):
            key = token.strip()
            if not key:
                continue
            if key == "all":
                return all_targets
            mapped = aliases.get(key)
            if mapped is None:
                unknown.append(key)
            elif mapped not in resolved:
                resolved.append(mapped)
    if unknown:
        raise ValueError(
            f"Unknown bike target(s): {', '.join(unknown)}. "
            f"Available: {', '.join(all_targets)}"
        )
    return resolved


def locate_sparky_cad_cli() -> list[str] | None:
    """Find compiled `sparky-cad` Rust CLI binary or cargo-runnable crate."""
    candidates = [
        REPO_ROOT / "rust" / "target" / "release" / "sparky-cad",
        REPO_ROOT / "rust" / "target" / "debug" / "sparky-cad",
    ]
    for cand in candidates:
        if cand.exists() and os.access(cand, os.X_OK):
            return [str(cand)]

    which_bin = shutil.which("sparky-cad")
    if which_bin:
        return [which_bin]

    cli_manifest = REPO_ROOT / "rust" / "sparky-cad-cli" / "Cargo.toml"
    workspace_manifest = REPO_ROOT / "rust" / "Cargo.toml"
    if cli_manifest.exists() and workspace_manifest.exists() and shutil.which("cargo"):
        return [
            "cargo",
            "run",
            "--quiet",
            "--release",
            "--manifest-path",
            str(workspace_manifest),
            "--bin",
            "sparky-cad",
            "--",
        ]
    return None


def run_subprocess(
    cmd: list[str],
    cwd: Path,
    dry_run: bool = False,
) -> dict[str, Any]:
    t0 = time.perf_counter()
    if dry_run:
        return {
            "status": "dry_run",
            "command": cmd,
            "duration_ms": 0,
            "stdout_tail": "",
            "stderr_tail": "",
        }
    proc = subprocess.run(cmd, cwd=str(cwd), capture_output=True, text=True)
    dt_ms = int((time.perf_counter() - t0) * 1000)
    return {
        "status": "ok" if proc.returncode == 0 else "failed",
        "returncode": proc.returncode,
        "command": cmd,
        "duration_ms": dt_ms,
        "stdout_tail": (proc.stdout or "").strip()[-1200:],
        "stderr_tail": (proc.stderr or "").strip()[-1200:],
    }


def build_wheel00_scad(force: bool = False, dry_run: bool = False) -> dict[str, Any]:
    """Compile structural_battery_hub/w00_*.scad targets when `--bike wheel_00` is built."""
    t0 = time.perf_counter()
    out_dir = BUILD_DIR / "stl_lod0" / "wheel_00"
    scad_files = sorted(
        p for p in WHEEL00_SCAD_DIR.glob("w00_*.scad") if p.is_file()
    )
    if dry_run:
        return {
            "status": "dry_run",
            "targets": len(scad_files),
            "duration_ms": 0,
        }
    if not shutil.which("openscad"):
        return {
            "status": "failed",
            "error": "openscad binary not found in PATH",
            "duration_ms": 0,
        }
    out_dir.mkdir(parents=True, exist_ok=True)
    built = 0
    cached = 0
    failures: list[str] = []
    for scad_path in scad_files:
        out_stl = out_dir / f"{scad_path.stem}_asm_frame.stl"
        if (
            not force
            and out_stl.exists()
            and out_stl.stat().st_size > 84
            and out_stl.stat().st_mtime >= scad_path.stat().st_mtime
        ):
            cached += 1
            continue
        cmd = [
            "openscad",
            "--backend",
            "Manifold",
            "--export-format",
            "binstl",
            "-D",
            "LOD=0",
            "-D",
            'MODE="asm"',
            "-o",
            str(out_stl),
            str(scad_path),
        ]
        proc = subprocess.run(cmd, cwd=str(REPO_ROOT), capture_output=True, text=True)
        if proc.returncode != 0:
            failures.append(f"{scad_path.name}: {(proc.stderr or proc.stdout).strip()[:300]}")
        else:
            built += 1
    dt_ms = int((time.perf_counter() - t0) * 1000)
    return {
        "status": "ok" if not failures else "failed",
        "built": built,
        "cached": cached,
        "failures": failures,
        "duration_ms": dt_ms,
    }


def run_pipeline_for_bike(
    bike_target: str,
    *,
    skip_scad: bool = False,
    force_scad: bool = False,
    jobs: int = 4,
    strict_cli: bool = False,
    dry_run: bool = False,
    cli_prefix: list[str] | None = None,
) -> dict[str, Any]:
    """Execute the 5-stage Sparky v4 hardware pipeline for a single bike target."""
    t_start = time.perf_counter()
    stages: dict[str, dict[str, Any]] = {}
    overall_ok = True

    # Stage 1: OpenSCAD Manifold build (build_scad.py or wheel_00 direct)
    if skip_scad:
        stages["build_scad"] = {"status": "skipped", "duration_ms": 0}
    elif bike_target == "wheel_00":
        res = build_wheel00_scad(force=force_scad, dry_run=dry_run)
        stages["build_scad"] = res
        if res["status"] == "failed":
            overall_ok = False
    else:
        cmd = [
            sys.executable,
            str(PIPELINE_DIR / "build_scad.py"),
            "--bike",
            bike_target,
            "--jobs",
            str(max(1, jobs)),
        ]
        if force_scad:
            cmd.append("--force")
        res = run_subprocess(cmd, cwd=REPO_ROOT, dry_run=dry_run)
        stages["build_scad"] = res
        if res["status"] == "failed":
            overall_ok = False

    # Stages 2-5: Rust `sparky-cad` CLI stages
    cli_stages: list[tuple[str, list[str]]] = [
        (
            "enrich",
            [
                "enrich",
                "--bike",
                bike_target,
                "--rules",
                str(GENERATIVE_RULES_PATH),
                "--materials",
                str(MATERIALS_SPEC_PATH),
            ],
        ),
        (
            "verify",
            [
                "verify",
                "--bike",
                bike_target,
                "--rules",
                str(GENERATIVE_RULES_PATH),
            ],
        ),
        (
            "mass",
            [
                "mass",
                "--bike",
                bike_target,
                "--materials",
                str(MATERIALS_SPEC_PATH),
                "--sync-mujoco",
                "--ts-out",
                str(GENERATED_PHYSICS_TS),
            ],
        ),
        (
            "fea",
            [
                "fea",
                "--bike",
                bike_target,
                "--materials",
                str(MATERIALS_SPEC_PATH),
                "--run-gmsh",
            ],
        ),
    ]

    if cli_prefix is None:
        status = "failed" if strict_cli else "skipped_cli_not_built"
        for stage_name, args in cli_stages:
            stages[stage_name] = {
                "status": "dry_run" if dry_run else status,
                "expected_args": ["sparky-cad", *args],
                "note": "Build rust/sparky-cad-cli in Wave 2 to enable native Rust stage",
                "duration_ms": 0,
            }
        if strict_cli and not dry_run:
            overall_ok = False
    else:
        for stage_name, args in cli_stages:
            if not overall_ok and not dry_run:
                stages[stage_name] = {"status": "skipped_after_failure", "duration_ms": 0}
                continue
            res = run_subprocess([*cli_prefix, *args], cwd=REPO_ROOT, dry_run=dry_run)
            stages[stage_name] = res
            if res["status"] == "failed":
                overall_ok = False

    return {
        "bike": bike_target,
        "ok": overall_ok,
        "duration_ms": int((time.perf_counter() - t_start) * 1000),
        "stages": stages,
    }


def snapshot_watch_tree() -> dict[Path, tuple[int, int]]:
    """Collect (mtime_ns, size_bytes) for all watched SCAD & spec files."""
    snap: dict[Path, tuple[int, int]] = {}
    watch_files = [MATERIALS_SPEC_PATH, GENERATIVE_RULES_PATH, MODELS_SPEC_PATH]
    for f in watch_files:
        if f.exists():
            st = f.stat()
            snap[f] = (st.st_mtime_ns, st.st_size)
    if SCAD_DIR.exists():
        for ext in ("*.scad", "manifest.json"):
            for p in SCAD_DIR.rglob(ext):
                if p.is_file():
                    st = p.stat()
                    snap[p] = (st.st_mtime_ns, st.st_size)
    return snap


def map_changed_paths_to_bikes(
    changed_paths: list[Path],
    monitored_bikes: list[str],
) -> list[str]:
    """Resolve modified file paths to the minimal impacted subset of bikes."""
    impacted: set[str] = set()
    for p in changed_paths:
        if p in (MATERIALS_SPEC_PATH, GENERATIVE_RULES_PATH, MODELS_SPEC_PATH):
            return list(monitored_bikes)
        try:
            rel = p.relative_to(SCAD_DIR)
        except ValueError:
            continue
        parts = rel.parts
        if not parts:
            continue
        if parts[0] in SHARED_SCAD_DIRS:
            return list(monitored_bikes)
        if parts[0] == "structural_battery_hub":
            if "wheel_00" in monitored_bikes:
                impacted.add("wheel_00")
        elif parts[0] == "bikes" and len(parts) >= 2:
            if parts[1] in monitored_bikes:
                impacted.add(parts[1])
        else:
            return list(monitored_bikes)
    return [b for b in monitored_bikes if b in impacted]


def file_sha256_short(path: Path) -> str:
    if not path.exists():
        return "missing"
    return hashlib.sha256(path.read_bytes()).hexdigest()[:12]


def emit_report(report: dict[str, Any], as_json: bool, report_out: Path | None) -> None:
    if report_out is not None:
        report_out.parent.mkdir(parents=True, exist_ok=True)
        report_out.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")

    if as_json:
        print(json.dumps(report, indent=2))
        return

    print(
        f"=== Sparky v4 Hardware Pipeline ({len(report['results'])} target(s), "
        f"cli={'available' if report['sparky_cad_cli'] else 'pending'}, "
        f"{report['total_duration_ms']} ms) ==="
    )
    for item in report["results"]:
        badge = "PASS" if item["ok"] else "FAIL"
        stage_bits = ", ".join(
            f"{k}={v.get('status', '?')}" for k, v in item["stages"].items()
        )
        print(f"  [{badge}] {item['bike']:20s} ({item['duration_ms']:5d} ms) -> {stage_bits}")
    if report["generated_physics_ts"]["exists"]:
        print(
            f"  [SYNC] {GENERATED_PHYSICS_TS.relative_to(REPO_ROOT)} "
            f"(sha={report['generated_physics_ts']['sha256']})"
        )


def run_once(
    bikes: list[str],
    *,
    skip_scad: bool,
    force_scad: bool,
    jobs: int,
    strict_cli: bool,
    dry_run: bool,
    json_report: bool,
    report_out: Path | None,
) -> int:
    t0 = time.perf_counter()
    cli_prefix = locate_sparky_cad_cli()
    results = [
        run_pipeline_for_bike(
            bike,
            skip_scad=skip_scad,
            force_scad=force_scad,
            jobs=jobs,
            strict_cli=strict_cli,
            dry_run=dry_run,
            cli_prefix=cli_prefix,
        )
        for bike in bikes
    ]
    all_ok = all(r["ok"] for r in results)
    report: dict[str, Any] = {
        "schema_version": "1.0.0",
        "timestamp_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "ok": all_ok,
        "dry_run": dry_run,
        "sparky_cad_cli": cli_prefix,
        "specs": {
            "materials_sha256": file_sha256_short(MATERIALS_SPEC_PATH),
            "generative_rules_sha256": file_sha256_short(GENERATIVE_RULES_PATH),
        },
        "generated_physics_ts": {
            "path": str(GENERATED_PHYSICS_TS.relative_to(REPO_ROOT)),
            "exists": GENERATED_PHYSICS_TS.exists(),
            "sha256": file_sha256_short(GENERATED_PHYSICS_TS),
        },
        "total_duration_ms": int((time.perf_counter() - t0) * 1000),
        "results": results,
    }
    emit_report(report, as_json=json_report, report_out=report_out)
    return 0 if all_ok else 1


def run_watch_loop(
    bikes: list[str],
    *,
    poll_interval: float,
    skip_scad: bool,
    jobs: int,
    strict_cli: bool,
    dry_run: bool,
    json_report: bool,
    report_out: Path | None,
) -> int:
    if not json_report:
        print(
            f"=== Sparky v4 Watch Mode (polling every {poll_interval:.1f}s across "
            f"{len(bikes)} bike(s); Ctrl+C to exit) ==="
        )
    prev = snapshot_watch_tree()
    try:
        while True:
            time.sleep(max(0.2, poll_interval))
            curr = snapshot_watch_tree()
            changed = [
                p for p, sig in curr.items() if prev.get(p) != sig
            ] + [p for p in prev if p not in curr]
            if not changed:
                continue
            prev = curr
            impacted = map_changed_paths_to_bikes(changed, bikes)
            if not impacted:
                continue
            if not json_report:
                rel_names = [
                    str(p.relative_to(REPO_ROOT)) if p.is_relative_to(REPO_ROOT) else str(p)
                    for p in changed[:4]
                ]
                suffix = f" (+{len(changed) - 4} more)" if len(changed) > 4 else ""
                print(
                    f"\n[WATCH] Detected change in {', '.join(rel_names)}{suffix} "
                    f"-> rebuilding: {', '.join(impacted)}"
                )
            run_once(
                impacted,
                skip_scad=skip_scad,
                force_scad=False,
                jobs=jobs,
                strict_cli=strict_cli,
                dry_run=dry_run,
                json_report=json_report,
                report_out=report_out,
            )
    except KeyboardInterrupt:
        if not json_report:
            print("\n[WATCH] Stopped cleanly.")
        return 0


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Sparky v4 Hardware Pipeline Orchestrator & Live Watch Daemon"
    )
    parser.add_argument(
        "--bike",
        action="append",
        default=[],
        help="Target bike SCAD dir or model ID (repeatable, comma-separated, or 'all').",
    )
    parser.add_argument(
        "--watch",
        action="store_true",
        help="Poll hardware/scad/ & hardware/specs/ every 1.2s and incrementally rebuild.",
    )
    parser.add_argument(
        "--poll-interval",
        type=float,
        default=1.2,
        help="Watch polling interval in seconds (default: 1.2).",
    )
    parser.add_argument(
        "--json-report",
        action="store_true",
        help="Emit machine-readable JSON pipeline report to stdout.",
    )
    parser.add_argument(
        "--report-out",
        type=Path,
        default=None,
        help="Optional path to persist JSON summary report.",
    )
    parser.add_argument(
        "--jobs",
        type=int,
        default=4,
        help="Parallel OpenSCAD build workers (default: 4).",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Bypass OpenSCAD SHA-256 build cache.",
    )
    parser.add_argument(
        "--skip-scad",
        action="store_true",
        help="Skip OpenSCAD compilation and run Rust CAD/FEA stages directly.",
    )
    parser.add_argument(
        "--strict-cli",
        action="store_true",
        help="Treat missing sparky-cad binary as a hard failure instead of skipping.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Resolve targets and print planned commands without executing subprocesses.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    try:
        bikes = resolve_requested_bikes(args.bike)
    except ValueError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2

    if args.watch:
        return run_watch_loop(
            bikes,
            poll_interval=args.poll_interval,
            skip_scad=args.skip_scad,
            jobs=args.jobs,
            strict_cli=args.strict_cli,
            dry_run=args.dry_run,
            json_report=args.json_report,
            report_out=args.report_out,
        )

    return run_once(
        bikes,
        skip_scad=args.skip_scad,
        force_scad=args.force,
        jobs=args.jobs,
        strict_cli=args.strict_cli,
        dry_run=args.dry_run,
        json_report=args.json_report,
        report_out=args.report_out,
    )


if __name__ == "__main__":
    sys.exit(main())
