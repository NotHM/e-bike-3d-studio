#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""
Generate API_REFERENCE.md, 10 compact 640x480 PNG renders, CATALOG.md, and
README.md for ebike_scad.
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

LIB_DIR = Path(__file__).resolve().parents[1]
DOCS_DIR = LIB_DIR / "docs"
IMG_DIR = DOCS_DIR / "img"

CATEGORIES = ["core", "hardware", "wheels", "drivetrain", "chassis", "body"]

DOC_TAG_RE = re.compile(r"^\s*//\s*@(module|function|summary|param|returns|subparts|anchors|print_ready)\s*(.*)$")
SIG_RE = re.compile(r"^\s*(module|function)\s+(eb_[a-zA-Z0-9_]+)\s*\(")


def parse_scad_docs(path: Path) -> list[dict[str, object]]:
    lines = path.read_text(encoding="utf-8").splitlines()
    entries: list[dict[str, object]] = []
    cur: dict[str, object] | None = None
    last_key: str | None = None

    for line in lines:
        m = DOC_TAG_RE.match(line)
        if m:
            tag, val = m.group(1), m.group(2).strip()
            if tag in ("module", "function"):
                if cur:
                    entries.append(cur)
                cur = {
                    "kind": tag,
                    "name": val.split()[0] if val else "",
                    "summary": "",
                    "params": [],
                    "returns": "",
                    "subparts": "",
                    "anchors": "",
                    "print_ready": "",
                    "sig": "",
                }
                last_key = tag
            elif cur is not None:
                if tag == "param":
                    cur["params"].append(val)  # type: ignore[union-attr]
                elif tag in ("summary", "returns", "subparts", "anchors", "print_ready"):
                    prev = str(cur.get(tag, ""))
                    cur[tag] = (prev + " " + val).strip()
                last_key = tag
            continue

        stripped = line.strip()
        if cur is not None and stripped.startswith("//") and last_key in ("summary", "subparts", "anchors"):
            cont = stripped.lstrip("/").strip()
            if cont and not cont.startswith("="):
                cur[last_key] = (str(cur[last_key]) + " " + cont).strip()
            continue

        if cur is not None:
            sm = SIG_RE.match(line)
            if sm:
                cur["sig"] = sm.group(2)
                if not cur["name"]:
                    cur["name"] = sm.group(2)
                entries.append(cur)
                cur = None
                last_key = None
            elif stripped and not stripped.startswith("//"):
                # File-level @module header before includes
                if cur["name"]:
                    entries.append(cur)
                cur = None
                last_key = None

    if cur and cur["name"]:
        entries.append(cur)
    return entries


def write_api_reference() -> tuple[int, int]:
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    lines: list[str] = [
        "# `ebike_scad` API Reference",
        "",
        "Auto-generated from `// @module`, `// @function`, `// @summary`, `// @param`, `// @subparts`, `// @anchors`, and `// @print_ready` docstrings.",
        "",
        "Include everything in one line:",
        "",
        "```openscad",
        "include <ebike_scad/std.scad>",
        "```",
        "",
        "---",
        "",
    ]
    file_count = 0
    sym_count = 0

    for cat in CATEGORIES:
        cat_dir = LIB_DIR / cat
        scad_files = sorted(cat_dir.glob("*.scad"))
        if not scad_files:
            continue
        lines.append(f"## `{cat}/`")
        lines.append("")
        for sf in scad_files:
            file_count += 1
            rel = sf.relative_to(LIB_DIR).as_posix()
            entries = parse_scad_docs(sf)
            lines.append(f"### `{rel}`")
            lines.append("")
            if not entries:
                lines.append("_No documented symbols found._")
                lines.append("")
                continue
            for e in entries:
                name = str(e["name"])
                kind = str(e["kind"])
                summary = str(e["summary"])
                if kind in ("module", "function") and name.startswith("eb_"):
                    sym_count += 1
                badge = f"`{kind}`"
                pr = str(e.get("print_ready", "")).strip()
                if pr:
                    badge += f" · print-ready: `{pr}`"
                lines.append(f"#### `{name}` ({badge})")
                if summary:
                    lines.append("")
                    lines.append(summary)
                params: list[str] = e.get("params", [])  # type: ignore[assignment]
                if params:
                    lines.append("")
                    lines.append("**Parameters:**")
                    for p in params:
                        lines.append(f"- `{p}`")
                if e.get("returns"):
                    lines.append("")
                    lines.append(f"**Returns:** {e['returns']}")
                if e.get("subparts"):
                    lines.append("")
                    lines.append(f"**Subparts:** `{e['subparts']}`")
                if e.get("anchors"):
                    lines.append("")
                    lines.append(f"**Anchors:** `{e['anchors']}`")
                lines.append("")
        lines.append("---")
        lines.append("")

    # Also document generated presets file
    preset_file = LIB_DIR / "presets" / "bike_presets.scad"
    if preset_file.exists():
        lines.append("## `presets/bike_presets.scad`")
        lines.append("")
        lines.append("Auto-generated from `hardware/specs/models.json` via `sync_specs_to_scad.py`. Exposes `EB_MODEL_IDS`, `EB_<PREFIX>_*` constants, and `eb_model_preset(id)`.")
        lines.append("")

    out = DOCS_DIR / "API_REFERENCE.md"
    out.write_text("\n".join(lines), encoding="utf-8")
    return file_count, sym_count


def render_png(scad_code: str, out_png: Path, camera: str, imgsize: str = "640,480") -> bool:
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", suffix=".scad", dir=LIB_DIR, delete=False) as tf:
        tf.write(scad_code)
        tmp_path = Path(tf.name)
    try:
        cmd = [
            "openscad",
            "--backend", "Manifold",
            "--render",
            "--colorscheme=Tomorrow Night",
            f"--imgsize={imgsize}",
            f"--camera={camera}",
            "--projection=p",
            "-o", str(out_png),
            str(tmp_path),
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True)
        ok = proc.returncode == 0 and out_png.exists() and out_png.stat().st_size > 500
        if not ok:
            print(f"  [FAIL] {out_png.name}: {(proc.stderr or proc.stdout).strip()[-400:]}", file=sys.stderr)
        else:
            kb = out_png.stat().st_size / 1024.0
            print(f"  [OK] {out_png.name} ({kb:.1f} KB)")
        return ok
    finally:
        tmp_path.unlink(missing_ok=True)


def render_catalog_images() -> tuple[list[tuple[str, str]], bool]:
    header = "include <std.scad>\n$eb_lod = 0;\n"
    jobs: list[tuple[str, str, str, str]] = [
        (
            "structural_hub_sealed.png",
            "Structural Battery Hub — Sealed Assembly",
            header + "eb_structural_hub_wheel(outer_r=340, tube_r=68, disc_r=105, $eb_cutaway=\"none\", $eb_explode=0);",
            "0,0,0,66,0,34,980",
        ),
        (
            "structural_hub_cutaway.png",
            "Structural Battery Hub — Stepped 90° Cutaway",
            header + "eb_structural_hub_wheel(outer_r=340, tube_r=68, disc_r=105, $eb_cutaway=\"stepped_90\", $eb_explode=0);",
            "0,0,0,65,0,34,1160",
        ),
        (
            "structural_hub_exploded.png",
            "Structural Battery Hub — Axial Exploded View",
            header + "eb_structural_hub_wheel(outer_r=340, tube_r=68, disc_r=105, $eb_cutaway=\"none\", $eb_explode=1.0);",
            "0,0,0,66,0,46,1620",
        ),
        (
            "hubless_donut_motor.png",
            "Hubless Direct-Drive Donut Motor (1.0 mm Airgap)",
            header + "eb_hubless_donut_motor(bore_r=150, airgap_mm=1.0);",
            "0,0,0,68,0,34,1260",
        ),
        (
            "calipers_and_rotors.png",
            "Slotted 2- & 4-Piston Calipers + Drilled/Wave Rotors",
            header + (
                "translate([-140, 0, 0]) { eb_disc_rotor(od=203, style=\"drilled\"); translate([84,0,0]) eb_caliper_hydraulic(pistons=2, body_w=56, body_h=40, body_d=27); }\n"
                "translate([140, 0, 0]) { eb_disc_rotor(od=203, style=\"wave\"); translate([84,0,0]) eb_caliper_hydraulic(pistons=4, body_w=62, body_h=48, body_d=29, accent_mat=\"candy_red\"); }"
            ),
            "0,0,0,68,0,28,900",
        ),
        (
            "iso606_drivetrain_multipulley.png",
            "ISO 606 (12.70 mm) Multi-Pulley Recumbent Drivetrain",
            header + (
                "$eb_lod = 1;\n"
                "r_f = eb_iso606_rp(48); r_r = eb_iso606_rp(16); r_i = eb_iso606_rp(10); r_j = eb_iso606_rp(8);\n"
                "pulleys = [[520,180,r_f,-1],[140,-40,r_j,-1],[-360,-100,r_j,-1],[-380,-30,r_j,1],[-400,40,r_r,-1],[-120,20,r_i,1],[220,25,r_i,1]];\n"
                "rotate([90,0,0]) {\n"
                "  eb_color(\"dark_metal\") translate([520,180,0]) eb_sprocket(teeth=48, b1=EB_ISO_B1_MULTI, bore_d=24);\n"
                "  eb_color(\"steel\") translate([-400,40,0]) eb_cassette(active_idx=4);\n"
                "  eb_color(\"gunmetal\") eb_chain_loop_multipulley(pulleys, b1=EB_ISO_B1_MULTI);\n"
                "}\n"
                "for (p=[[220,25],[-120,20]]) translate([p[0],0,p[1]]) eb_chain_idler(teeth=10, b1=EB_ISO_B1_MULTI, bore_d=10);\n"
                "for (p=[[140,-40],[-360,-100],[-380,-30]]) translate([p[0],0,p[1]]) eb_chain_idler(teeth=8, b1=EB_ISO_B1_MULTI, bore_d=8);"
            ),
            "60,0,30,82,0,12,2100",
        ),
        (
            "trike_front_suspension.png",
            "Reverse-Trike Pushrod Suspension & Ackermann Knuckles",
            header + (
                "eb_trike_front_suspension(track_half=420, bulkhead_x=0, axle_z=0, z_out=340, pushrod=true, steer_deg=14) {\n"
                "  eb_caliper_hydraulic(pistons=2, body_w=56, body_h=40, body_d=27);\n"
                "}"
            ),
            "0,0,40,64,0,38,1420",
        ),
        (
            "hollow_teardrop_tank_cutaway.png",
            "Hollow Teardrop Tank Shell — Half-Section Cutaway",
            header + "eb_apply_cutaway(mode=\"half_180\", box_size=2400, y_shift=0) eb_hollow_teardrop_tank(wall_mm=3.0, floor_t=3.5, open_ratio=0.45);",
            "80,0,820,66,0,22,1020",
        ),
        (
            "folding_molle_backrest.png",
            "Folding Chopper Backrest with 3D PALS/MOLLE Webbing",
            header + "eb_folding_backrest(height=525, width=184, rake_deg=12.8, open_ratio=0.0, molle=true);",
            "-40,0,260,72,0,235,1260",
        ),
        (
            "seats_lineup.png",
            "Ergonomic Lofted Saddles Lineup",
            header + (
                "translate([-900,0,0]) eb_seat_bench();\n"
                "translate([-350,0,0]) eb_seat_cruiser_solo();\n"
                "translate([140,0,0])  eb_seat_tractor_dished();\n"
                "translate([560,0,0])  eb_seat_mx_tapered();\n"
                "translate([980,0,0])  eb_seat_mtb_perineal();"
            ),
            "40,0,40,66,0,22,3800",
        ),
    ]

    all_ok = True
    rendered: list[tuple[str, str]] = []
    print("=== Rendering 10 Catalog PNGs (640x480, Manifold) ===")
    for fname, caption, code, cam in jobs:
        out_png = IMG_DIR / fname
        ok = render_png(code, out_png, cam)
        if not ok:
            all_ok = False
        rendered.append((fname, caption))
    return rendered, all_ok


def collect_bom_summary() -> list[dict[str, object]]:
    with tempfile.NamedTemporaryFile("w", suffix=".scad", dir=LIB_DIR, delete=False) as tf:
        tf.write("include <std.scad>\n$eb_bom = true;\n$eb_lod = 2;\neb_structural_hub_wheel();\n")
        tmp_path = Path(tf.name)
    try:
        proc = subprocess.run(
            ["openscad", "--backend", "Manifold", "--export-format", "binstl", "-o", "/dev/null", str(tmp_path)],
            capture_output=True,
            text=True,
        )
        items: list[dict[str, object]] = []
        for line in (proc.stdout + "\n" + proc.stderr).splitlines():
            if "EB_BOM " in line:
                jstr = line.split("EB_BOM ", 1)[1].strip().rstrip('"').replace('\\"', '"')
                try:
                    items.append(json.loads(jstr))
                except json.JSONDecodeError:
                    pass
        return items
    finally:
        tmp_path.unlink(missing_ok=True)


def write_catalog_and_readme(rendered: list[tuple[str, str]], file_count: int, sym_count: int, bom_items: list[dict[str, object]]) -> None:
    total_bytes = sum((IMG_DIR / f).stat().st_size for f, _ in rendered if (IMG_DIR / f).exists())
    total_kb = total_bytes / 1024.0

    cat_lines: list[str] = [
        "# `ebike_scad` Visual Component Catalog",
        "",
        f"> **Library coverage:** {file_count} pure-OpenSCAD modules · {sym_count} documented `eb_*` symbols · {len(rendered)} rendered views ({total_kb:.0f} KB total PNGs)",
        "",
        "- [Full API Reference](API_REFERENCE.md)",
        "- [Library README & Quickstart](../README.md)",
        "- [Interactive Customizer Examples](../examples/)",
        "",
        "## Quickstart",
        "",
        "```openscad",
        "include <ebike_scad/std.scad>",
        "include <ebike_scad/presets/bike_presets.scad>",
        "",
        "// Stepped 90-degree cutaway of the 14-subpart structural battery hub",
        "eb_structural_hub_wheel(",
        "    outer_r     = EB_W00_OUTER_R,",
        "    tube_r      = EB_W00_TUBE_R,",
        "    $eb_cutaway = \"stepped_90\",",
        "    $eb_explode = 0.0",
        ");",
        "```",
        "",
        "## Visual Gallery",
        "",
    ]
    for fname, caption in rendered:
        cat_lines.extend([
            f"### {caption}",
            "",
            f"![{caption}](img/{fname})",
            "",
        ])

    cat_lines.extend([
        "## Sample BOM Output (`$eb_bom = true` on `eb_structural_hub_wheel()`)",
        "",
    ])
    if bom_items:
        cat_lines.append("| Part ID | Material | Qty | Mass (g) | Notes |")
        cat_lines.append("| --- | --- | ---: | ---: | --- |")
        for item in bom_items:
            cat_lines.append(
                f"| `{item.get('id','')}` | {item.get('material','')} | {item.get('qty',1)} | {item.get('mass_g',0)} | {item.get('note','')} |"
            )
    else:
        cat_lines.append("_Enable `$eb_bom = true;` to emit structured `EB_BOM` JSON lines during OpenSCAD Manifold builds._")
    cat_lines.append("")

    (DOCS_DIR / "CATALOG.md").write_text("\n".join(cat_lines), encoding="utf-8")

    readme_lines = [
        "# `ebike_scad` — Parametric E-Bike & Light EV OpenSCAD Library",
        "",
        "A standalone, white-labeled, pure-OpenSCAD (Manifold-ready) CAD library powering e-bikes, reverse trikes, hubless direct-drive motorcycles, and structural battery hub wheels.",
        "",
        "## Architecture (21 Modules)",
        "",
        "| Layer | Modules | Key Capabilities |",
        "| --- | --- | --- |",
        "| `core/` | `config`, `math`, `sweep_loft`, `anchors` | `$eb_*` dynamic state, FDM tolerances, Bishop parallel-transport sweeps, hollow lofts, Boolean cutaways, BOM emission |",
        "| `hardware/` | `fasteners`, `bearings_joints`, `electrical_hardware`, `billet_plates` | ISO 4762/7380/10642 fasteners, 6004/6000/RU slewing bearings, Heim joints, BMS PCB, cooling fins, CNC pocket plates |",
        "| `wheels/` | `tires_rims`, `brakes`, `structural_battery_hub`, `hubless_donut_motor` | Strictly grounded tires, drilled/wave rotors, symmetric slotted 2/4-piston calipers, 14-subpart structural battery hub, hubless donut motor |",
        "| `drivetrain/` | `iso606_sprockets`, `iso606_chain`, `cranks_derailleur` | True chordal-pitch ISO 606 (12.70 mm) sprockets, Newton-Raphson center-distance solver, N-pulley closed loops, waisted figure-8 plates |",
        "| `chassis/` | `frames`, `suspension` | Hydroformed tubes, headtubes, swingarms, dual-crown/USD forks, true helical coil shocks, Ackermann pushrod trike front end |",
        "| `body/` | `fenders_racks`, `seats`, `compartments`, `cockpit_lighting` | Crowned fenders, 3D PALS/MOLLE folding backrest, 7 lofted ergonomic saddles, hollow teardrop tank & monocoque bays, lamps & cockpit |",
        "",
        "## Documentation & Examples",
        "",
        "- [Visual Component Catalog](docs/CATALOG.md) (10 rendered views)",
        "- [API Reference](docs/API_REFERENCE.md) (`// @module` / `// @param` / `// @anchors` auto-docs)",
        "- [Customizer Examples](examples/): `customizer_wheel.scad`, `customizer_drivetrain.scad`, `customizer_brake_set.scad`, `customizer_compartment.scad`, `customizer_trike_front.scad`",
        "- [Model Specs](../../specs/models.json) → regenerated via `uv run hardware/scad/ebike_scad/scripts/sync_specs_to_scad.py`",
        "",
        "## Quickstart & CLI Usage",
        "",
        "```bash",
        "# Optionally link into ~/Documents/OpenSCAD/libraries/ebike_scad",
        "bash hardware/scad/ebike_scad/scripts/install_local_lib.sh",
        "",
        "# Export a cutaway STL via Manifold backend",
        "openscad --backend Manifold --export-format binstl \\",
        "  -D 'cutaway=\"stepped_90\"' -o hub_cut.stl \\",
        "  hardware/scad/ebike_scad/examples/customizer_wheel.scad",
        "```",
        "",
    ]
    (LIB_DIR / "README.md").write_text("\n".join(readme_lines), encoding="utf-8")


def main() -> int:
    file_count, sym_count = write_api_reference()
    print(f"Wrote docs/API_REFERENCE.md ({file_count} files, {sym_count} eb_* symbols).")
    rendered, all_ok = render_catalog_images()
    bom_items = collect_bom_summary()
    write_catalog_and_readme(rendered, file_count, sym_count, bom_items)
    total_kb = sum((IMG_DIR / f).stat().st_size for f, _ in rendered if (IMG_DIR / f).exists()) / 1024.0
    print(f"Wrote docs/CATALOG.md and README.md (images total: {total_kb:.1f} KB, BOM items: {len(bom_items)}).")
    return 0 if all_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
