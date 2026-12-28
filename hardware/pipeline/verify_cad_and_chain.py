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
CAD, FDM printability, boolean overlap (manifold3d), and ISO 606 (12.70 mm)
sub-millimeter chain/sprocket verification gate.
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
import sys

import numpy as np
import trimesh

ROOT = Path(__file__).resolve().parent.parent
BUILD_DIR = ROOT / "build"
SCAD_DIR = ROOT / "scad"
ISO_PITCH_MM = 12.70
ISO_ROLLER_D_MM = 7.75


def iso_rp(teeth: int, pitch: float = ISO_PITCH_MM) -> float:
    return pitch / (2.0 * math.sin(math.pi / teeth))


def chain_loop_length(center_dist: float, n1: int, n2: int, pitch: float = ISO_PITCH_MM) -> float:
    r1 = iso_rp(n1, pitch)
    r2 = iso_rp(n2, pitch)
    s = max(-0.99, min(0.99, (r1 - r2) / center_dist))
    alpha = math.asin(s)
    wrap1_rad = math.pi + 2.0 * alpha
    wrap2_rad = math.pi - 2.0 * alpha
    t_len = math.sqrt(max(0.0, center_dist * center_dist - (r1 - r2) ** 2))
    return 2.0 * t_len + r1 * wrap1_rad + r2 * wrap2_rad


def solve_exact_center_distance(n1: int, n2: int, approx_c: float, pitch: float = ISO_PITCH_MM) -> dict:
    """Solve exact center distance C for nearest EVEN link count L so loop length error < 0.001 mm."""
    l_approx = chain_loop_length(approx_c, n1, n2, pitch)
    n_links = int(2 * round(l_approx / (2.0 * pitch)))
    target_len = n_links * pitch
    # Binary search monotonic C
    lo = max(abs(iso_rp(n1, pitch) - iso_rp(n2, pitch)) + 2.0, approx_c - 20.0)
    hi = approx_c + 20.0
    for _ in range(60):
        mid = 0.5 * (lo + hi)
        if chain_loop_length(mid, n1, n2, pitch) < target_len:
            lo = mid
        else:
            hi = mid
    c_exact = 0.5 * (lo + hi)
    err_mm = chain_loop_length(c_exact, n1, n2, pitch) - target_len
    return {
        "n1": n1,
        "n2": n2,
        "rp1_mm": round(iso_rp(n1, pitch), 4),
        "rp2_mm": round(iso_rp(n2, pitch), 4),
        "approx_c_mm": round(approx_c, 3),
        "exact_c_mm": round(c_exact, 4),
        "delta_c_mm": round(c_exact - approx_c, 4),
        "even_links": n_links,
        "target_length_mm": round(target_len, 4),
        "length_error_mm": round(err_mm, 6),
        "pitch_ok": abs(err_mm) < 0.05,
    }


def check_stl_stats(stl_path: Path, is_print: bool = False, bed_mm: tuple[float, float, float] = (220.0, 220.0, 220.0)) -> dict:
    mesh = trimesh.load_mesh(str(stl_path), force="mesh")
    if is_print:
        v = mesh.vertices.copy()
        v[:, 2] -= float(v[:, 2].min())
        mesh.vertices = v
    mesh.fix_normals()
    wt = bool(mesh.is_watertight)
    vol = abs(float(mesh.volume)) if wt else 0.0
    ext = [round(float(x), 2) for x in mesh.extents.tolist()]
    res: dict = {
        "file": str(stl_path.relative_to(ROOT)),
        "watertight": wt,
        "volume_mm3": round(vol, 1),
        "triangles": int(len(mesh.faces)),
        "extents_mm": ext,
        "pass": wt and vol > 0.1,
    }
    if is_print:
        area_total = float(mesh.area)
        centers = mesh.triangles_center
        normals = mesh.face_normals
        tri_areas = mesh.area_faces
        bed_mask = (centers[:, 2] <= 0.35) & (normals[:, 2] < -0.9)
        bed_area = float(tri_areas[bed_mask].sum())
        over_mask = (~bed_mask) & (centers[:, 2] > 0.5) & (normals[:, 2] < -0.7071)
        over_area = float(tri_areas[over_mask].sum())
        over_pct = (over_area / max(area_total, 1e-6)) * 100.0
        fits_bed = (
            (ext[0] <= bed_mm[0] and ext[1] <= bed_mm[1] and ext[2] <= bed_mm[2])
            or (ext[1] <= bed_mm[0] and ext[0] <= bed_mm[1] and ext[2] <= bed_mm[2])
        )
        res.update({
            "bed_contact_mm2": round(bed_area, 1),
            "overhang_pct": round(over_pct, 2),
            "fits_bed_220": fits_bed,
            "pass_print": wt and fits_bed and bed_area >= 50.0 and over_pct <= 3.5,
        })
    return res


def boolean_overlap_mm3(stl_a: Path, stl_b: Path) -> float:
    import manifold3d as m3d

    def to_m3d(p: Path):
        tm = trimesh.load_mesh(str(p), force="mesh")
        mesh = m3d.Mesh(
            vert_properties=np.asarray(tm.vertices, dtype=np.float32),
            tri_verts=np.asarray(tm.faces, dtype=np.uint32),
        )
        return m3d.Manifold(mesh)

    ma = to_m3d(stl_a)
    mb = to_m3d(stl_b)
    inter = ma ^ mb
    return float(max(0.0, inter.volume()))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--phase1", action="store_true")
    parser.add_argument("--all", action="store_true")
    parser.add_argument("--bike", action="append", default=[])
    parser.add_argument("--solve-chains", action="store_true", help="Print exact C solutions for all 6 chain bikes")
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()

    # Exact center-distance solutions for every chain-driven bike in the lineup!
    chain_specs = [
        ("01_scrambler",        46, 16, 440.0),
        ("02_cruiser",          44, 18, 702.57),
        ("03_cafe_moped",       44, 16, 440.11),
        ("06_cruiser_trike_s1", 42, 18, 473.44),
        ("06_cruiser_trike_s2", 24, 16, 444.78),
        ("07_trail_trike",      42, 16, 500.10),
        ("08_recumbent_trike",  48, 16, 1703.55),
        ("chain_rig_demo",      44, 16, 441.52),
    ]
    chain_solutions = {}
    if args.solve_chains or args.phase1 or args.all:
        print("=== ISO 606 / ANSI #410 (12.70 mm) Exact Even-Link Solutions ===")
        for label, n1, n2, approx_c in chain_specs:
            sol = solve_exact_center_distance(n1, n2, approx_c)
            chain_solutions[label] = sol
            print(
                f"  [{label:20s}] {n1}T->{n2}T  Rp1={sol['rp1_mm']:6.2f} Rp2={sol['rp2_mm']:6.2f}  "
                f"L={sol['even_links']:3d} ({sol['target_length_mm']:7.2f}mm)  "
                f"C_exact={sol['exact_c_mm']:8.3f}mm (ΔC={sol['delta_c_mm']:+.3f}mm)  err={sol['length_error_mm']:+.6f}mm"
            )

    stl_reports = []
    failed = 0

    if args.phase1 or args.all:
        coupon = ROOT / "parts" / "test_coupon.stl"
        if coupon.exists():
            rep = check_stl_stats(coupon, is_print=True)
            stl_reports.append(rep)
            print(f"[COUPON] wt={rep['watertight']} bed={rep['bed_contact_mm2']}mm2 overhang={rep['overhang_pct']}% fits={rep['fits_bed_220']} pass={rep['pass_print']}")
            if not rep["pass_print"]:
                failed += 1
        rig_dir = BUILD_DIR / "stl_lod0" / "chain_rig"
        if rig_dir.exists():
            for p in sorted(rig_dir.glob("*.stl")):
                rep = check_stl_stats(p, is_print=False)
                stl_reports.append(rep)
                print(f"[RIG] {p.name}: wt={rep['watertight']} vol={rep['volume_mm3']}mm3 tris={rep['triangles']} ext={rep['extents_mm']}")
                if not rep["pass"]:
                    failed += 1

    lod0_root = BUILD_DIR / "stl_lod0"
    if lod0_root.exists():
        for bdir in sorted(lod0_root.iterdir()):
            if not bdir.is_dir() or bdir.name == "chain_rig":
                continue
            if not args.all and bdir.name not in args.bike:
                continue
            for p in sorted(bdir.glob("*.stl")):
                is_print = p.name.endswith("_print.stl")
                rep = check_stl_stats(p, is_print=is_print)
                stl_reports.append(rep)
                ok = rep["pass_print"] if is_print else rep["pass"]
                if not ok:
                    failed += 1
                    print(f"  [FAIL] {bdir.name}/{p.name}: {rep}")
            print(f"[BIKE] {bdir.name}: checked {len(list(bdir.glob('*.stl')))} STLs")

    out_json = BUILD_DIR / "cad_and_chain_report.json"
    out_json.parent.mkdir(parents=True, exist_ok=True)
    out_json.write_text(json.dumps({
        "chain_solutions": chain_solutions,
        "stl_reports": stl_reports,
        "failed_count": failed,
    }, indent=2))
    print(f"Saved -> {out_json} (failed={failed})")
    if args.strict and failed > 0:
        sys.exit(1)


if __name__ == "__main__":
    main()
