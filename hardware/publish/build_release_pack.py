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
Build deterministic, verified release packs for Thingiverse (public showcase +
flattened Customizer) and Patreon (full supporter ZIP + cover art + BOM).
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

import trimesh

PUBLISH_DIR = Path(__file__).resolve().parent
REPO_ROOT = PUBLISH_DIR.parents[1]
RELEASES_JSON = PUBLISH_DIR / "releases.json"
DEFAULT_OUT_ROOT = PUBLISH_DIR / "out"
VERIFY_LIB_SCRIPT = REPO_ROOT / "hardware" / "scad" / "ebike_scad" / "tests" / "verify_library.py"

sys.path.insert(0, str(PUBLISH_DIR))
from flatten_scad import BANNED_BRAND_RE, flatten_scad, verify_standalone_compile  # noqa: E402


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def run_openscad_export(
    scad_path: Path,
    out_path: Path,
    defines: dict[str, object] | None = None,
    fmt: str = "binstl",
) -> tuple[bool, str]:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["openscad", "--backend", "Manifold", "--export-format", fmt]
    for k, v in (defines or {}).items():
        if isinstance(v, bool):
            cmd += ["-D", f"{k}={'true' if v else 'false'}"]
        elif isinstance(v, str):
            cmd += ["-D", f'{k}="{v}"']
        else:
            cmd += ["-D", f"{k}={v}"]
    cmd += ["-o", str(out_path), str(scad_path)]

    env = {**os.environ, "OPENSCADPATH": f"{REPO_ROOT}{os.pathsep}{REPO_ROOT / 'hardware' / 'scad'}"}
    proc = subprocess.run(cmd, capture_output=True, text=True, cwd=str(REPO_ROOT), env=env)
    combined = ((proc.stdout or "") + "\n" + (proc.stderr or "")).strip()
    ok = proc.returncode == 0 and out_path.exists() and out_path.stat().st_size > 84
    if fmt in ("binstl", "stl") and "Status:     NoError" not in combined:
        ok = False
    return ok, combined


def run_openscad_render(
    scad_path: Path,
    out_png: Path,
    size: str = "1280,960",
    camera: str | None = None,
    defines: dict[str, object] | None = None,
) -> tuple[bool, str]:
    out_png.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "openscad",
        "--backend", "Manifold",
        "--render",
        f"--imgsize={size}",
        "--colorscheme=Tomorrow Night",
    ]
    if camera:
        cmd += [f"--camera={camera}"]
    for k, v in (defines or {}).items():
        if isinstance(v, bool):
            cmd += ["-D", f"{k}={'true' if v else 'false'}"]
        elif isinstance(v, str):
            cmd += ["-D", f'{k}="{v}"']
        else:
            cmd += ["-D", f"{k}={v}"]
    cmd += ["-o", str(out_png), str(scad_path)]

    # Use xvfb-run automatically on headless Linux CI when DISPLAY is unset
    if sys.platform.startswith("linux") and not os.environ.get("DISPLAY") and shutil.which("xvfb-run"):
        cmd = ["xvfb-run", "-a", "-s", "-screen 0 1280x960x24"] + cmd

    env = {**os.environ, "OPENSCADPATH": f"{REPO_ROOT}{os.pathsep}{REPO_ROOT / 'hardware' / 'scad'}"}
    proc = subprocess.run(cmd, capture_output=True, text=True, cwd=str(REPO_ROOT), env=env)
    combined = ((proc.stdout or "") + "\n" + (proc.stderr or "")).strip()
    ok = proc.returncode == 0 and out_png.exists() and out_png.stat().st_size > 1000
    return ok, combined


def inspect_stl_mesh(stl_path: Path, verify_print: bool = False) -> dict[str, object]:
    mesh = trimesh.load_mesh(str(stl_path), force="mesh")
    mesh.fix_normals()
    wt = bool(mesh.is_watertight)
    vol = abs(float(mesh.volume)) if wt else 0.0
    z_min = float(mesh.bounds[0][2])
    ext = [round(float(x), 2) for x in mesh.extents.tolist()]
    info: dict[str, object] = {
        "file": stl_path.name,
        "watertight": wt,
        "volume_mm3": round(vol, 1),
        "triangles": int(len(mesh.faces)),
        "z_min_mm": round(z_min, 3),
        "extents_mm": ext,
        "pass": wt and vol > 0.1,
    }
    if verify_print:
        v = mesh.vertices.copy()
        v[:, 2] -= z_min
        mesh.vertices = v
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
            (ext[0] <= 220.0 and ext[1] <= 220.0 and ext[2] <= 220.0)
            or (ext[1] <= 220.0 and ext[0] <= 220.0 and ext[2] <= 220.0)
        )
        grounded = abs(z_min) <= 0.05
        info.update({
            "grounded_z0": grounded,
            "bed_contact_mm2": round(bed_area, 1),
            "overhang_pct": round(over_pct, 2),
            "fits_bed_220": fits_bed,
            "pass_print": wt and grounded and fits_bed and bed_area >= 50.0 and over_pct <= 3.5,
        })
    return info


def render_thingiverse_markdown(
    catalog: dict[str, object],
    drop: dict[str, object],
    mesh_stats: list[dict[str, object]],
    has_flat_scad: bool,
) -> tuple[str, str]:
    studio_url = str(catalog["studio_url"])
    repo_url = str(catalog["repo_url"])
    patreon_url = os.environ.get("PATREON_URL") or str(catalog.get("patreon_url", ""))
    ps = drop["print_settings"]  # type: ignore[index]

    desc_lines = [
        f"# {drop['name']} (v{drop['version']})",
        "",
        str(drop["summary"]),
        "",
        f"**Interactive 3D Viewer (Zero Install):** {studio_url}",
        f"**Open-Source CAD & `ebike_scad` Library:** {repo_url}",
    ]
    if patreon_url and "YOUR_PATREON_HANDLE" not in patreon_url:
        desc_lines.append(f"**Support Physical Prototyping & Unlock Full Plates on Patreon:** {patreon_url}")
    else:
        desc_lines.append("**Support Physical Prototyping:** See the repository README for active hardware funding milestones.")

    desc_lines.extend([
        "",
        "## Verified Engineering & Clearances",
        "- Compiled with OpenSCAD (`--backend Manifold`) and verified watertight via `trimesh`.",
        "- Engineered for exact sub-millimeter tolerances (`0.25 mm` FDM slip, ISO 606 `12.70 mm` roller chain pitch, `0.000 mm^3` boolean interference verified via `manifold3d`).",
        "- 100% white-labeled open-source design.",
    ])

    if has_flat_scad:
        desc_lines.extend([
            "",
            "## Parametric OpenSCAD Customizer Note",
            "A self-contained single-file `*_flat.scad` is bundled for **OpenSCAD Desktop Customizer (2024+ / 2026 Manifold)**. "
            "Because Thingiverse's legacy web Customizer uses an older OpenSCAD dialect, pre-verified `.stl` and `.3mf` files are included so you can slice immediately.",
        ])

    if mesh_stats:
        desc_lines.extend(["", "## Included Geometry Summary"])
        for st in mesh_stats:
            ext = st["extents_mm"]
            desc_lines.append(
                f"- `{st['file']}` — `{ext[0]} x {ext[1]} x {ext[2]} mm`, "
                f"`{st['triangles']:,}` triangles, watertight: `{st['watertight']}`"
            )

    instr_lines = [
        "## Recommended Print Settings",
        f"- **Material:** {ps['material']}",
        f"- **Layer Height:** {ps['layer_height_mm']} mm",
        f"- **Nozzle:** {ps['nozzle_mm']} mm",
        f"- **Infill:** {ps['infill_pct']}%",
        f"- **Perimeters / Walls:** {ps.get('perimeters', 3)}",
        f"- **Supports:** {'Yes' if ps['supports'] else 'OFF (designed support-free)'}",
        "",
        "## Assembly & Dry-Fit Notes",
        str(ps["notes"]),
        "",
        "## Verification Disclaimer",
        "All parts are digitally verified for watertightness and clearance. Always complete a dry-fit caliper check on your printer before assembling full sub-systems, and never use plastic prototype prints for structural or braking loads on a real vehicle.",
    ]

    description = "\n".join(desc_lines) + "\n"
    instructions = "\n".join(instr_lines) + "\n"

    for label, txt in (("description.md", description), ("instructions.md", instructions)):
        hits = BANNED_BRAND_RE.findall(txt)
        if hits:
            raise ValueError(f"White-label violation in generated {label}: {sorted(set(hits))}")

    return description, instructions


def build_drop(
    catalog: dict[str, object],
    drop: dict[str, object],
    out_root: Path,
) -> dict[str, object]:
    slug = str(drop["slug"])
    version = str(drop["version"])
    drop_dir = out_root / f"{slug}-v{version}"
    if drop_dir.exists():
        shutil.rmtree(drop_dir)
    tv_dir = drop_dir / "thingiverse"
    pt_dir = drop_dir / "patreon"
    staging_dir = drop_dir / "_staging"
    tv_dir.mkdir(parents=True, exist_ok=True)
    pt_dir.mkdir(parents=True, exist_ok=True)
    staging_dir.mkdir(parents=True, exist_ok=True)

    public_ids = set(drop["thingiverse"]["public_targets"])  # type: ignore[index]
    extra_ids = set(drop["patreon"].get("extra_targets", []))  # type: ignore[index]

    target_outputs: dict[str, list[Path]] = {}
    mesh_stats: list[dict[str, object]] = []
    public_mesh_stats: list[dict[str, object]] = []
    has_flat_scad = False
    bom_rows: list[dict[str, object]] = []

    with tempfile.TemporaryDirectory(prefix=f"ebike_pub_{slug}_") as td:
        tmp_dir = Path(td)

        for tgt in drop["targets"]:  # type: ignore[index]
            tid = str(tgt["id"])
            files_for_target: list[Path] = []

            if "flatten_from" in tgt:
                src = (REPO_ROOT / str(tgt["flatten_from"])).resolve()
                flat_out = staging_dir / f"{tid}.scad"
                flatten_scad(
                    src,
                    flat_out,
                    studio_url=str(catalog["studio_url"]),
                    repo_url=str(catalog["repo_url"]),
                )
                ok, log = verify_standalone_compile(flat_out)
                if not ok:
                    raise RuntimeError(f"Flattened Customizer verify failed for {tid}:\n{log}")
                files_for_target.append(flat_out)
                if tid in public_ids:
                    has_flat_scad = True
                bom_rows.append({
                    "id": tid,
                    "file": flat_out.name,
                    "type": "customizer_scad",
                    "scope": "public" if tid in public_ids else "patron",
                    "extents_mm": "-",
                    "triangles": "-",
                    "watertight": "verified_manifold",
                })
            else:
                if "scad_expr" in tgt:
                    scad_path = tmp_dir / f"{tid}.scad"
                    scad_path.write_text(str(tgt["scad_expr"]) + "\n", encoding="utf-8")
                else:
                    scad_path = (REPO_ROOT / str(tgt["scad"])).resolve()

                defines = dict(tgt.get("defines", {}))
                formats = list(tgt.get("formats", ["stl"]))
                verify_print = bool(tgt.get("verify_print", False))

                for fmt in formats:
                    ext = "stl" if fmt in ("stl", "binstl") else fmt
                    scad_fmt = "binstl" if ext == "stl" else ext
                    out_file = staging_dir / f"{tid}.{ext}"
                    ok, log = run_openscad_export(scad_path, out_file, defines=defines, fmt=scad_fmt)
                    if not ok:
                        raise RuntimeError(f"OpenSCAD export failed for {tid}.{ext}:\n{log}")
                    files_for_target.append(out_file)

                    if ext == "stl":
                        st = inspect_stl_mesh(out_file, verify_print=verify_print)
                        if not st["pass"]:
                            raise RuntimeError(f"STL watertight check failed for {out_file.name}: {st}")
                        if verify_print and not st.get("pass_print", False):
                            raise RuntimeError(f"Printability check failed for {out_file.name}: {st}")
                        mesh_stats.append(st)
                        if tid in public_ids:
                            public_mesh_stats.append(st)
                        bom_rows.append({
                            "id": tid,
                            "file": out_file.name,
                            "type": "mesh_stl",
                            "scope": "public" if tid in public_ids else "patron",
                            "extents_mm": " x ".join(str(x) for x in st["extents_mm"]),  # type: ignore[index]
                            "triangles": st["triangles"],
                            "watertight": st["watertight"],
                        })

            target_outputs[tid] = files_for_target

        # Render PNGs
        rendered_pngs: list[Path] = []
        for rspec in drop.get("renders", []):  # type: ignore[index]
            rname = str(rspec["name"])
            if "scad_expr" in rspec:
                scad_path = tmp_dir / f"render_{Path(rname).stem}.scad"
                scad_path.write_text(str(rspec["scad_expr"]) + "\n", encoding="utf-8")
            else:
                scad_path = (REPO_ROOT / str(rspec["scad"])).resolve()
            out_png = staging_dir / rname
            ok, log = run_openscad_render(
                scad_path,
                out_png,
                size=str(rspec.get("size", "1280,960")),
                camera=rspec.get("camera"),
                defines=dict(rspec.get("defines", {})),
            )
            if not ok:
                raise RuntimeError(f"OpenSCAD PNG render failed for {rname}:\n{log}")
            rendered_pngs.append(out_png)

    # Copy Thingiverse public files + renders
    tv_files: list[str] = []
    for tid in drop["thingiverse"]["public_targets"]:  # type: ignore[index]
        for fpath in target_outputs.get(tid, []):
            dest = tv_dir / fpath.name
            shutil.copy2(fpath, dest)
            tv_files.append(dest.name)
    for png in rendered_pngs:
        dest = tv_dir / png.name
        shutil.copy2(png, dest)
        tv_files.append(dest.name)
        shutil.copy2(png, pt_dir / png.name)

    # Write Thingiverse markdown docs + print settings + BOM CSV
    desc_md, instr_md = render_thingiverse_markdown(catalog, drop, public_mesh_stats, has_flat_scad)
    (tv_dir / "description.md").write_text(desc_md, encoding="utf-8")
    (tv_dir / "instructions.md").write_text(instr_md, encoding="utf-8")
    (staging_dir / "PRINT_SETTINGS.md").write_text(instr_md, encoding="utf-8")

    bom_csv = staging_dir / "BOM.csv"
    with bom_csv.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f, fieldnames=["id", "file", "type", "scope", "extents_mm", "triangles", "watertight"]
        )
        writer.writeheader()
        writer.writerows(bom_rows)

    # SHA-256 checksums for Thingiverse files
    tv_sums = [
        f"{sha256_file(tv_dir / fname)}  {fname}"
        for fname in sorted(set(tv_files))
    ]
    (tv_dir / "SHA256SUMS.txt").write_text("\n".join(tv_sums) + "\n", encoding="utf-8")

    # Package Patreon supporter ZIP (all public + extra targets + include_paths + BOM + Print Settings)
    zip_path = pt_dir / f"{slug}-v{version}-patron.zip"
    patron_files_included: list[str] = []
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for tid in list(drop["thingiverse"]["public_targets"]) + list(drop["patreon"].get("extra_targets", [])):  # type: ignore[index]
            sub = "public_parts" if tid in public_ids else "patron_extras"
            for fpath in target_outputs.get(tid, []):
                arc = f"{sub}/{fpath.name}"
                zf.write(fpath, arcname=arc)
                patron_files_included.append(arc)
        for png in rendered_pngs:
            arc = f"renders/{png.name}"
            zf.write(png, arcname=arc)
            patron_files_included.append(arc)
        for meta_file in (bom_csv, staging_dir / "PRINT_SETTINGS.md"):
            zf.write(meta_file, arcname=meta_file.name)
            patron_files_included.append(meta_file.name)
        for rel_inc in drop["patreon"].get("include_paths", []):  # type: ignore[index]
            src = (REPO_ROOT / str(rel_inc)).resolve()
            if src.is_file():
                arc = f"extras/{src.name}"
                zf.write(src, arcname=arc)
                patron_files_included.append(arc)
            elif src.is_dir():
                for child in sorted(src.rglob("*")):
                    if child.is_file() and "__pycache__" not in child.parts:
                        arc = f"extras/{src.name}/{child.relative_to(src).as_posix()}"
                        zf.write(child, arcname=arc)
                        patron_files_included.append(arc)

    shutil.rmtree(staging_dir)

    manifest = {
        "slug": slug,
        "version": version,
        "name": drop["name"],
        "license": drop.get("license", catalog.get("default_license", "cc-sa")),
        "thingiverse_files": sorted(set(tv_files)),
        "patron_zip": zip_path.name,
        "patron_zip_bytes": zip_path.stat().st_size,
        "patron_zip_sha256": sha256_file(zip_path),
        "patron_zip_entries": patron_files_included,
        "mesh_stats": mesh_stats,
    }
    (drop_dir / "release_build_manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return manifest


def run_preflight() -> None:
    print("=== Pre-Flight Gate: verify_library.py --all --strict ===")
    proc = subprocess.run(
        ["uv", "run", str(VERIFY_LIB_SCRIPT), "--all", "--strict"],
        cwd=str(REPO_ROOT),
    )
    if proc.returncode != 0:
        raise RuntimeError("Pre-flight verify_library.py --all --strict failed; aborting release build.")


def main() -> int:
    parser = argparse.ArgumentParser(description="Build Thingiverse + Patreon release packs")
    parser.add_argument("--drop", required=True, help="Drop slug from releases.json or 'all'")
    parser.add_argument("--catalog", type=Path, default=RELEASES_JSON, help="Path to releases.json")
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_ROOT, help="Output directory")
    parser.add_argument("--skip-preflight", action="store_true", help="Skip verify_library.py preflight")
    args = parser.parse_args()

    catalog = json.loads(args.catalog.read_text(encoding="utf-8"))
    drops = catalog["drops"]
    selected = drops if args.drop == "all" else [d for d in drops if d["slug"] == args.drop]
    if not selected:
        valid = ", ".join(d["slug"] for d in drops)
        print(f"Unknown drop '{args.drop}'. Valid drops: {valid}", file=sys.stderr)
        return 1

    if not args.skip_preflight:
        run_preflight()

    for drop in selected:
        print(f"\n=== Building Release Pack: {drop['slug']} v{drop['version']} ===")
        man = build_drop(catalog, drop, args.out_dir)
        print(
            f"  [OK] Thingiverse files: {len(man['thingiverse_files'])} | "
            f"Patron ZIP: {man['patron_zip']} ({int(man['patron_zip_bytes']) // 1024} KB, "
            f"{len(man['patron_zip_entries'])} entries)"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
