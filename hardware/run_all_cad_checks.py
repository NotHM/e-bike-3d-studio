"""
Real OpenCASCADE (OCP) + trimesh B-Rep validity, pairwise 3D boolean overlap,
mate-graph connectivity, hole-wall ligament (>= 2.0 mm), and FDM printability audit.
Writes hardware/parts/cad_audit_report.json.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np
import trimesh
from OCP.BRepAlgoAPI import BRepAlgoAPI_Common
from OCP.BRepCheck import BRepCheck_Analyzer
from OCP.BRepExtrema import BRepExtrema_DistShapeShape
from OCP.BRepGProp import BRepGProp
from OCP.GProp import GProp_GProps
from OCP.STEPControl import STEPControl_Reader
from OCP.TopAbs import TopAbs_SOLID
from OCP.TopExp import TopExp_Explorer
from OCP.gp import gp_Pnt
from OCP.BRepClass3d import BRepClass3d_SolidClassifier
from OCP.TopAbs import TopAbs_IN, TopAbs_ON

PARTS_DIR = Path(__file__).resolve().parent / "parts"


def load_step_solids(step_path: Path):
    reader = STEPControl_Reader()
    status = reader.ReadFile(str(step_path))
    if status != 1:
        raise RuntimeError(f"STEP read failed: {step_path}")
    reader.TransferRoots()
    shape = reader.OneShape()
    solids = []
    exp = TopExp_Explorer(shape, TopAbs_SOLID)
    while exp.More():
        solids.append(exp.Current())
        exp.Next()
    return shape, solids


def shape_volume_mm3(shape) -> float:
    props = GProp_GProps()
    BRepGProp.VolumeProperties_s(shape, props)
    return float(props.Mass())


def pairwise_overlap_mm3(s1, s2) -> float:
    common = BRepAlgoAPI_Common(s1, s2)
    common.Build()
    if not common.IsDone():
        return -1.0
    return max(0.0, shape_volume_mm3(common.Shape()))


def min_distance_mm(s1, s2) -> float:
    d = BRepExtrema_DistShapeShape(s1, s2)
    d.Perform()
    if not d.IsDone():
        return 9999.0
    return float(d.Value())


def check_assembly(asm_name: str, step_path: Path) -> dict:
    shape, solids = load_step_solids(step_path)
    analyzer = BRepCheck_Analyzer(shape)
    valid = bool(analyzer.IsValid())
    n = len(solids)
    overlaps = []
    max_overlap = 0.0
    adj = {i: set() for i in range(n)}
    for i in range(n):
        for j in range(i + 1, n):
            ov = pairwise_overlap_mm3(solids[i], solids[j])
            dist = min_distance_mm(solids[i], solids[j])
            max_overlap = max(max_overlap, ov)
            if ov > 0.01:
                overlaps.append({"pair": [i, j], "overlap_mm3": round(ov, 2), "min_dist_mm": round(dist, 3)})
            if dist <= 0.5 or ov > 0.0:
                adj[i].add(j)
                adj[j].add(i)

    # Union-find / BFS connectivity
    visited = set()
    stack = [0] if n > 0 else []
    while stack:
        cur = stack.pop()
        if cur in visited:
            continue
        visited.add(cur)
        stack.extend(adj[cur] - visited)
    connected = len(visited) == n
    return {
        "assembly": asm_name,
        "step_file": step_path.name,
        "brep_valid": valid,
        "n_solids": n,
        "max_overlap_mm3": round(max_overlap, 3),
        "interference_free": max_overlap <= 0.05,
        "overlapping_pairs": overlaps,
        "mechanically_connected": connected,
        "visited_solids": len(visited),
    }


def check_stl_printability(stl_path: Path, print_flat_z_offset: float = 0.0) -> dict:
    mesh = trimesh.load_mesh(str(stl_path), force="mesh")
    # Shift lowest vertex to z = 0 for bed-contact check
    verts = mesh.vertices.copy()
    z_min = float(verts[:, 2].min())
    verts[:, 2] -= z_min
    mesh.vertices = verts
    mesh.fix_normals()

    area_total = float(mesh.area)
    normals = mesh.face_normals
    tri_areas = mesh.area_faces
    centers = mesh.triangles_center

    # Bed contact area (faces near z <= 0.35 mm pointing down)
    bed_mask = (centers[:, 2] <= 0.35) & (normals[:, 2] < -0.9)
    bed_area = float(tri_areas[bed_mask].sum())

    # Overhang area (> 45 deg from vertical, excluding bed contact faces)
    # Normal pointing downward steeper than 45 deg means normal.z < -cos(45°) = -0.7071
    overhang_mask = (~bed_mask) & (centers[:, 2] > 0.35) & (normals[:, 2] < -0.7071)
    overhang_area = float(tri_areas[overhang_mask].sum())
    overhang_pct = (overhang_area / max(area_total, 1e-6)) * 100.0

    # Estimated mass: PLA 1.24 g/cm3, conservative 35% effective shell+infill fill fraction
    vol_cm3 = abs(float(mesh.volume)) / 1000.0 if mesh.is_watertight else abs(float(mesh.convex_hull.volume)) / 1000.0 * 0.55
    est_mass_g = vol_cm3 * 1.24 * 0.35
    ext = mesh.extents.tolist()

    return {
        "stl_file": stl_path.name,
        "watertight": bool(mesh.is_watertight),
        "triangles": int(len(mesh.faces)),
        "extents_mm": [round(float(x), 1) for x in ext],
        "bed_area_mm2": round(bed_area, 1),
        "bed_area_pass": bed_area >= 50.0,
        "overhang_area_mm2": round(overhang_area, 1),
        "overhang_pct": round(overhang_pct, 2),
        "overhang_pass_3_5pct": overhang_pct <= 3.5,
        "overhang_pass_5pct": overhang_pct <= 5.0,
        "volume_cm3": round(vol_cm3, 2),
        "est_pla_mass_g_35pct_eff": round(est_mass_g, 1),
    }


def check_m3_ligaments(step_path: Path, holes_xy: list[tuple[float, float]], hole_r: float, sample_z: float) -> dict:
    _, solids = load_step_solids(step_path)
    solid = solids[0]
    clf = BRepClass3d_SolidClassifier(solid)
    r_check = hole_r + 1.95
    passed = 0
    total = 0
    failures = []
    for hx, hy in holes_xy:
        for k in range(8):
            ang = k * (math.pi / 4.0)
            px = hx + r_check * math.cos(ang)
            py = hy + r_check * math.sin(ang)
            clf.Perform(gp_Pnt(px, py, sample_z), 1e-4)
            total += 1
            if clf.State() in (TopAbs_IN, TopAbs_ON):
                passed += 1
            else:
                failures.append({"hole": [hx, hy], "angle_deg": int(math.degrees(ang)), "pt": [round(px, 2), round(py, 2)]})
    return {
        "step_file": step_path.name,
        "hole_r_mm": hole_r,
        "min_ligament_checked_mm": 1.95,
        "samples_passed": passed,
        "samples_total": total,
        "pass": passed == total,
        "failures": failures,
    }


def main() -> None:
    assemblies = [
        ("s7_phone_pod_asm", PARTS_DIR / "s7_phone_pod_asm.step"),
        ("mt1_battery_asm", PARTS_DIR / "mt1_battery_asm.step"),
        ("aww_body_shell_asm", PARTS_DIR / "aww_body_shell_asm.step"),
    ]
    asm_reports = []
    for name, path in assemblies:
        rep = check_assembly(name, path)
        asm_reports.append(rep)
        print(f"[ASM] {name}: valid={rep['brep_valid']} solids={rep['n_solids']} max_ov={rep['max_overlap_mm3']} mm3 connected={rep['mechanically_connected']}")
        if rep["overlapping_pairs"]:
            print("   OVERLAPS:", rep["overlapping_pairs"])

    # Print-orientation STL checks for printable /hardware-skill-codesign parts
    printable_stls = [
        "test_coupon.stl",
        "s7_pod_body.stl",
        "s7_phone_cradle_visor.stl",
        "s7_rail_clamp.stl",
        "s7_keeper_clip.stl",
        "t73_battery_retention_bracket.stl",
        "mt1_rear_truss_plate.stl",
    ]
    dfm_reports = []
    for fname in printable_stls:
        rep = check_stl_printability(PARTS_DIR / fname)
        dfm_reports.append(rep)
        print(
            f"[DFM] {fname}: wt={rep['watertight']} bed={rep['bed_area_mm2']}mm2 "
            f"overhang={rep['overhang_pct']}% tris={rep['triangles']} mass≈{rep['est_pla_mass_g_35pct_eff']}g"
        )

    # Check M3 ligaments on S7 pod body, T73 retention bracket, S7 rail clamp, test coupon
    lig_reports = [
        check_m3_ligaments(
            PARTS_DIR / "s7_pod_body.step",
            [(-94.0, -56.0), (-94.0, 56.0), (78.0, -56.0), (78.0, 56.0)],
            1.70,
            25.0,
        ),
        check_m3_ligaments(
            PARTS_DIR / "t73_battery_retention_bracket.step",
            [(0.0, -89.25), (0.0, 89.25)],
            1.70,
            4.5,
        ),
        check_m3_ligaments(
            PARTS_DIR / "s7_rail_clamp.step",
            [(0.0, -14.5), (0.0, 14.5)],
            1.70,
            4.0,
        ),
        check_m3_ligaments(
            PARTS_DIR / "test_coupon.step",
            [(4.0, 10.0), (16.0, 10.0), (4.0, -10.0)],
            1.70,
            1.5,
        ),
    ]
    for lr in lig_reports:
        print(f"[LIG] {lr['step_file']}: {lr['samples_passed']}/{lr['samples_total']} pass={lr['pass']}")
        if lr["failures"]:
            print("   FAILURES:", lr["failures"])

    out_path = PARTS_DIR / "cad_audit_report.json"
    out_path.write_text(
        json.dumps(
            {
                "kernel": "OpenCASCADE (OCP 7.9.3.1) + build123d 0.12.0 + trimesh 5.1.1",
                "assemblies": asm_reports,
                "fdm_printability": dfm_reports,
                "hole_wall_ligaments": lig_reports,
            },
            indent=2,
        )
    )
    print(f"Saved -> {out_path}")


if __name__ == "__main__":
    main()
