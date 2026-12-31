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
Independent QA & verification runner for the ebike_scad OpenSCAD library.

Checks:
  1. test_math_and_iso606.scad headless assert() suite (exit 0, 0 warnings/errors).
  2. White-label grep across ALL files in hardware/scad/ebike_scad/.
  3. Watertightness (Status: NoError + trimesh.is_watertight) across representative
     public modules across all 21 library files for LOD=0,1 and modes
     (asm, print, cutaway, exploded).
  4. Exact manifold3d boolean intersection volumes (0.000 mm^3 required) on ALL
     mating solid pairs in test_clearances.scad.
  5. FDM printability checks on test_printability.scad:
     Z_min == 0.000 ± 0.05 mm, bed contact >= 50 mm^2, overhang <= 3.5%,
     fits 220 x 220 x 220 mm build envelope.
  6. Triangle-count summary table saved to JSON.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import manifold3d as m3d
import numpy as np
import trimesh

TESTS_DIR = Path(__file__).resolve().parent
LIB_DIR = TESTS_DIR.parent

BANNED_OEM_RE = re.compile(
    r"tamobyke|bigniu|gekko|verge|\baww\b|schwalbe|ohlins|öhlins|sram|boa-g|bosozoku|\bhp\b",
    re.IGNORECASE,
)

CLEARANCE_PAIRS = [
    ("sprocket_chain_2s", 0.0),
    ("caliper2_rotor", 0.0),
    ("caliper4_rotor", 0.0),
    ("hubless_airgap", 0.0),
    ("hinge_knuckles_0", 0.0),
    ("hinge_knuckles_05", 0.5),
    ("hinge_knuckles_1", 1.0),
    ("fender_tire", 0.0),
    ("sbh_endcaps_disc", 0.0),
    ("sbh_anode_elec", 0.0),
    ("sbh_elec_cathode", 0.0),
    ("sbh_spokes_led", 0.0),
]

PRINT_PARTS = [
    "hollow_box_bay",
    "hinged_lid_flat",
    "sprocket_16t",
    "caliper_2p_half",
    "torque_arm",
]

# Every public library category exercised across LOD=0,1 and modes
MODULE_SMOKE_CASES = [
    # (label, scad_snippet, mode, lod, cutaway, explode)
    ("core_hardware_demo",
     """
     include <core/config.scad>
     use <core/sweep_loft.scad>
     use <hardware/fasteners.scad>
     use <hardware/bearings_joints.scad>
     use <hardware/electrical_hardware.scad>
     use <hardware/billet_plates.scad>
     eb_bolt_shcs(size="M6", shank_len=20);
     translate([40,0,0]) eb_bearing_ball(spec="6004-2RS");
     translate([95,0,0]) eb_charge_port(type="ccs");
     translate([150,0,0]) eb_torque_arm();
     """,
     "asm", 0, "none", 0),
    ("core_hardware_demo_lod1",
     """
     include <core/config.scad>
     use <hardware/fasteners.scad>
     use <hardware/bearings_joints.scad>
     use <hardware/electrical_hardware.scad>
     use <hardware/billet_plates.scad>
     eb_bolt_shcs(size="M6", shank_len=20);
     translate([40,0,0]) eb_bearing_ball(spec="6004-2RS");
     translate([95,0,0]) eb_charge_port(type="ccs");
     translate([150,0,0]) eb_torque_arm();
     """,
     "print", 1, "none", 0),
    ("wheels_fat_brakes",
     """
     include <core/config.scad>
     use <wheels/tires_rims.scad>
     use <wheels/brakes.scad>
     eb_fat_wheel(outer_r=330, tube_r=65, spoke_style="split5", tread_style="knobby");
     translate([0,90,0]) eb_disc_rotor(od=203, thick=4.0, style="drilled");
     translate([0,90,92.5]) eb_caliper_hydraulic(pistons=2, rotor_thick=4.0);
     """,
     "asm", 0, "none", 0),
    ("wheels_sbh_cutaway",
     """
     include <core/config.scad>
     use <wheels/structural_battery_hub.scad>
     eb_structural_hub_wheel();
     """,
     "cutaway", 0, "stepped_90", 0),
    ("wheels_sbh_exploded_lod1",
     """
     include <core/config.scad>
     use <wheels/structural_battery_hub.scad>
     eb_structural_hub_wheel();
     """,
     "exploded", 1, "none", 1),
    ("wheels_hubless_asm",
     """
     include <core/config.scad>
     use <wheels/hubless_donut_motor.scad>
     eb_hubless_donut_motor();
     """,
     "asm", 0, "none", 0),
    ("wheels_hubless_cutaway_lod1",
     """
     include <core/config.scad>
     use <wheels/hubless_donut_motor.scad>
     eb_hubless_donut_motor();
     """,
     "cutaway", 1, "quarter_90", 0),
    ("drivetrain_full_lod0",
     """
     include <core/config.scad>
     use <drivetrain/iso606_sprockets.scad>
     use <drivetrain/iso606_chain.scad>
     use <drivetrain/cranks_derailleur.scad>
     eb_bike_drivetrain_iso606([0,0,310], [-440,0,330], N_front=44, N_rear=16);
     """,
     "asm", 0, "none", 0),
    ("drivetrain_full_lod1",
     """
     include <core/config.scad>
     use <drivetrain/cranks_derailleur.scad>
     eb_bike_drivetrain_iso606([0,0,310], [-440,0,330], N_front=44, N_rear=16);
     """,
     "asm", 1, "none", 0),
    ("chassis_frames_susp",
     """
     include <core/config.scad>
     use <chassis/frames.scad>
     use <chassis/suspension.scad>
     eb_headtube([360,0,860],[410,0,720]);
     eb_swingarm([-120,0,330], -560, 330);
     eb_fork_dual_crown([340,65,860],[340,-65,860],[490,65,330],[490,-65,330]);
     eb_coil_shock([120,0,660],[-200,0,430], piggyback=true);
     eb_trike_front_suspension();
     """,
     "asm", 0, "none", 0),
    ("chassis_trike_steer_lod1",
     """
     include <core/config.scad>
     use <chassis/suspension.scad>
     eb_trike_front_suspension(steer_deg=20);
     """,
     "asm", 1, "none", 0),
    ("body_compartments_seats",
     """
     include <core/config.scad>
     use <body/fenders_racks.scad>
     use <body/seats.scad>
     use <body/compartments.scad>
     use <body/cockpit_lighting.scad>
     eb_fender_crowned(wheel_r=330, tire_hw=65, radial_gap=15);
     translate([0,320,0]) eb_folding_backrest();
     translate([-450,0,0]) eb_seat_tractor_dished();
     translate([450,0,0]) eb_seat_tandem_2p();
     translate([0,-350,0]) eb_hollow_teardrop_tank();
     translate([650,-350,0]) eb_hollow_monocoque_bay();
     translate([-450,-350,0]) eb_slide_battery_pack();
     translate([0,0,700]) eb_handlebars();
     translate([150,0,700]) eb_headlamp(style="halo");
     translate([-150,0,700]) eb_cockpit_display();
     """,
     "asm", 0, "none", 0),
    ("body_cutaway_lod1",
     """
     include <core/config.scad>
     use <body/compartments.scad>
     eb_hollow_teardrop_tank(open_ratio=0.5);
     translate([650,0,0]) eb_hollow_monocoque_bay(open_ratio=0.5);
     """,
     "cutaway", 1, "half_180", 0),
]


def run_openscad(scad_path: Path, out_stl: Path, defines: dict[str, object] | None = None) -> tuple[bool, float, str]:
    import os
    env = os.environ.copy()
    existing_path = env.get("OPENSCADPATH", "")
    env["OPENSCADPATH"] = f"{LIB_DIR}:{existing_path}" if existing_path else str(LIB_DIR)
    cmd = ["openscad", "--backend", "Manifold", "--export-format", "binstl", "-o", str(out_stl)]
    if defines:
        for k, v in defines.items():
            if isinstance(v, str):
                cmd.extend(["-D", f'{k}="{v}"'])
            elif isinstance(v, bool):
                cmd.extend(["-D", f"{k}={'true' if v else 'false'}"])
            else:
                cmd.extend(["-D", f"{k}={v}"])
    cmd.append(str(scad_path))
    t0 = time.perf_counter()
    proc = subprocess.run(cmd, capture_output=True, text=True, env=env)
    dt = time.perf_counter() - t0
    combined = (proc.stdout + "\n" + proc.stderr).strip()
    ok = proc.returncode == 0 and out_stl.exists() and out_stl.stat().st_size > 0
    return ok, dt, combined


def has_warning_or_error(output: str) -> bool:
    for line in output.splitlines():
        if re.search(r"^(WARNING|ERROR):", line.strip()):
            return True
    return False


def has_no_error_status(output: str) -> bool:
    return "Status: NoError" in output or ("ERROR:" not in output and "WARNING:" not in output)


def mesh_to_manifold(tm: trimesh.Trimesh) -> m3d.Manifold:
    mesh = m3d.Mesh(
        vert_properties=np.asarray(tm.vertices, dtype=np.float32),
        tri_verts=np.asarray(tm.faces, dtype=np.uint32),
    )
    return m3d.Manifold(mesh)


def check_white_label() -> list[str]:
    hits: list[str] = []
    for p in sorted(LIB_DIR.rglob("*")):
        if not p.is_file() or p.suffix not in {".scad", ".md", ".py", ".json", ".txt"}:
            continue
        if p.resolve() == Path(__file__).resolve():
            continue
        text = p.read_text(encoding="utf-8", errors="ignore")
        for idx, line in enumerate(text.splitlines(), 1):
            # Ignore the banned-token regex literal inside sync_specs_to_scad.py itself
            if p.name == "sync_specs_to_scad.py" and "BANNED_RE" in line:
                continue
            if p.name == "sync_specs_to_scad.py" and 'r"tamobyke|' in line:
                continue
            m = BANNED_OEM_RE.search(line)
            if m:
                hits.append(f"{p.relative_to(LIB_DIR)}:{idx}: '{m.group(0)}' -> {line.strip()[:90]}")
    return hits


def analyze_print_stl(stl_path: Path, bed_mm: tuple[float, float, float] = (220.0, 220.0, 220.0)) -> dict:
    tm = trimesh.load_mesh(str(stl_path), force="mesh")
    z_min = float(tm.vertices[:, 2].min())
    z_max = float(tm.vertices[:, 2].max())
    tm.fix_normals()
    wt = bool(tm.is_watertight)
    ext = [round(float(x), 2) for x in tm.extents.tolist()]
    area_total = float(tm.area)
    centers = tm.triangles_center
    normals = tm.face_normals
    tri_areas = tm.area_faces
    bed_mask = (centers[:, 2] <= 0.35) & (normals[:, 2] < -0.9)
    bed_area = float(tri_areas[bed_mask].sum())
    over_mask = (~bed_mask) & (centers[:, 2] > 0.5) & (normals[:, 2] < -0.7071)
    over_area = float(tri_areas[over_mask].sum())
    over_pct = (over_area / max(area_total, 1e-6)) * 100.0
    grounded = abs(z_min) <= 0.05
    fits_bed = (
        (ext[0] <= bed_mm[0] and ext[1] <= bed_mm[1] and ext[2] <= bed_mm[2])
        or (ext[1] <= bed_mm[0] and ext[0] <= bed_mm[1] and ext[2] <= bed_mm[2])
    )
    ok = wt and grounded and fits_bed and bed_area >= 50.0 and over_pct <= 3.5
    return {
        "watertight": wt,
        "triangles": int(len(tm.faces)),
        "z_min_mm": round(z_min, 4),
        "z_max_mm": round(z_max, 2),
        "extents_mm": ext,
        "bed_contact_mm2": round(bed_area, 1),
        "overhang_pct": round(over_pct, 2),
        "grounded": grounded,
        "fits_bed_220": fits_bed,
        "pass": ok,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Verify ebike_scad library")
    parser.add_argument("--all", action="store_true", help="Run all checks (default if no subset flag)")
    parser.add_argument("--strict", action="store_true", help="Exit non-zero on any failure")
    parser.add_argument("--math", action="store_true")
    parser.add_argument("--modules", action="store_true")
    parser.add_argument("--clearances", action="store_true")
    parser.add_argument("--printability", action="store_true")
    parser.add_argument("--whitelabel", action="store_true")
    parser.add_argument("--report", type=Path, default=None, help="Optional JSON report path")
    args = parser.parse_args()

    run_all = args.all or not any([args.math, args.modules, args.clearances, args.printability, args.whitelabel])
    failed = 0
    report: dict = {"math": {}, "whitelabel": {}, "modules": [], "clearances": [], "printability": []}

    with tempfile.TemporaryDirectory(prefix="ebike_scad_verify_") as tmp:
        tmp_dir = Path(tmp)

        # 1. Math & ISO 606 unit suite
        if run_all or args.math:
            print("=== [1/5] Math & ISO 606 Headless Assert Suite ===")
            out_stl = tmp_dir / "math_check.stl"
            ok, dt, log = run_openscad(TESTS_DIR / "test_math_and_iso606.scad", out_stl)
            warn_err = has_warning_or_error(log)
            passed = ok and not warn_err
            if not passed:
                failed += 1
            echoes = [ln for ln in log.splitlines() if "ECHO:" in ln]
            report["math"] = {"pass": passed, "time_s": round(dt, 3), "warn_or_err": warn_err, "echo": echoes}
            print(f"  [{'PASS' if passed else 'FAIL'}] test_math_and_iso606.scad ({dt:.3f}s) warn/err={warn_err}")
            for e in echoes:
                print(f"    {e}")
            if not passed:
                print(log)

        # 2. White-label scan
        if run_all or args.whitelabel:
            print("=== [2/5] White-Label Audit ===")
            hits = check_white_label()
            passed = len(hits) == 0
            if not passed:
                failed += 1
            report["whitelabel"] = {"pass": passed, "hits": hits}
            print(f"  [{'PASS' if passed else 'FAIL'}] banned OEM hits = {len(hits)}")
            for h in hits:
                print(f"    {h}")

        # 3. Module watertightness & triangle count table
        if run_all or args.modules:
            print("=== [3/5] Module Watertightness & Triangle Counts ===")
            print(f"  {'Case':30s} {'Mode':9s} {'LOD':3s} {'WT':5s} {'Tris':>8s} {'Time':>7s} {'Status'}")
            for label, snippet, mode, lod, cutaway, explode in MODULE_SMOKE_CASES:
                scad_file = tmp_dir / f"{label}.scad"
                scad_file.write_text(snippet, encoding="utf-8")
                out_stl = tmp_dir / f"{label}.stl"
                ok, dt, log = run_openscad(
                    scad_file,
                    out_stl,
                    defines={
                        "$eb_mode": mode,
                        "$eb_lod": lod,
                        "$eb_colors": False,
                        "$eb_cutaway": cutaway,
                        "$eb_explode": explode,
                    },
                )
                wt = False
                tris = 0
                vol = 0.0
                if ok:
                    tm = trimesh.load_mesh(str(out_stl), force="mesh")
                    tm.fix_normals()
                    wt = bool(tm.is_watertight)
                    tris = int(len(tm.faces))
                    vol = round(abs(float(tm.volume)), 1) if wt else 0.0
                warn_err = has_warning_or_error(log)
                no_err = has_no_error_status(log)
                passed = ok and wt and no_err and not warn_err
                if not passed:
                    failed += 1
                report["modules"].append({
                    "case": label, "mode": mode, "lod": lod, "cutaway": cutaway,
                    "watertight": wt, "triangles": tris, "volume_mm3": vol,
                    "time_s": round(dt, 3), "warn_or_err": warn_err, "pass": passed,
                })
                print(f"  {label:30s} {mode:9s} {lod:<3d} {str(wt):5s} {tris:8d} {dt:6.3f}s {'PASS' if passed else 'FAIL'}")
                if not passed:
                    print(f"    LOG: {log[:400]}")

        # 4. Exact manifold3d mating-pair boolean overlap checks
        if run_all or args.clearances:
            print("=== [4/5] Exact manifold3d Clearance Overlaps (0.000 mm^3 required) ===")
            print(f"  {'Pair':22s} {'Overlap mm^3':>14s} {'VolA mm^3':>14s} {'VolB mm^3':>14s} {'Status'}")
            for pair, open_ratio in CLEARANCE_PAIRS:
                stl_a = tmp_dir / f"{pair}_a.stl"
                stl_b = tmp_dir / f"{pair}_b.stl"
                ok_a, _, log_a = run_openscad(
                    TESTS_DIR / "test_clearances.scad", stl_a,
                    defines={"PAIR": pair, "ROLE": "a", "OPEN_RATIO": open_ratio},
                )
                ok_b, _, log_b = run_openscad(
                    TESTS_DIR / "test_clearances.scad", stl_b,
                    defines={"PAIR": pair, "ROLE": "b", "OPEN_RATIO": open_ratio},
                )
                if not (ok_a and ok_b):
                    failed += 1
                    print(f"  {pair:22s} {'ERR':>14s} {'-':>14s} {'-':>14s} FAIL (compile)")
                    if not ok_a:
                        print(f"    LOG A: {log_a[:300]}")
                    if not ok_b:
                        print(f"    LOG B: {log_b[:300]}")
                    report["clearances"].append({"pair": pair, "pass": False, "error": "compile"})
                    continue
                tma = trimesh.load_mesh(str(stl_a), force="mesh")
                tmb = trimesh.load_mesh(str(stl_b), force="mesh")
                ma = mesh_to_manifold(tma)
                mb = mesh_to_manifold(tmb)
                ov = float(max(0.0, (ma ^ mb).volume()))
                va = float(ma.volume())
                vb = float(mb.volume())
                passed = (ov <= 1e-3) and (va > 1.0) and (vb > 1.0)
                if not passed:
                    failed += 1
                report["clearances"].append({
                    "pair": pair, "overlap_mm3": round(ov, 6),
                    "vol_a_mm3": round(va, 1), "vol_b_mm3": round(vb, 1), "pass": passed,
                })
                print(f"  {pair:22s} {ov:14.6f} {va:14.1f} {vb:14.1f} {'PASS' if passed else 'FAIL'}")

        # 5. FDM printability suite
        if run_all or args.printability:
            print("=== [5/5] FDM Printability Suite (Z_min=0±0.05, bed>=50mm^2, overhang<=3.5%, 220^3) ===")
            print(f"  {'Part':18s} {'WT':5s} {'Z_min':>8s} {'Bed mm^2':>10s} {'Over%':>7s} {'Extents mm':>22s} {'Status'}")
            for part in PRINT_PARTS:
                stl_p = tmp_dir / f"{part}.stl"
                ok, _, log = run_openscad(
                    TESTS_DIR / "test_printability.scad", stl_p,
                    defines={"PART": part},
                )
                if not ok:
                    failed += 1
                    print(f"  {part:18s} FAIL (compile): {log[:250]}")
                    report["printability"].append({"part": part, "pass": False, "error": "compile"})
                    continue
                st = analyze_print_stl(stl_p)
                st["part"] = part
                if not st["pass"]:
                    failed += 1
                report["printability"].append(st)
                print(
                    f"  {part:18s} {str(st['watertight']):5s} {st['z_min_mm']:8.4f} "
                    f"{st['bed_contact_mm2']:10.1f} {st['overhang_pct']:6.2f}% "
                    f"{str(st['extents_mm']):>22s} {'PASS' if st['pass'] else 'FAIL'}"
                )

    report["failed_count"] = failed
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(f"Saved report -> {args.report}")

    print(f"\n=== SUMMARY: failed={failed} ===")
    if args.strict and failed > 0:
        sys.exit(1)


if __name__ == "__main__":
    main()
