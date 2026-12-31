#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""
Sync single-source-of-truth white-labeled geometric specs from
hardware/specs/models.json -> hardware/scad/ebike_scad/presets/bike_presets.scad.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
SPECS_PATH = ROOT / "hardware" / "specs" / "models.json"
OUT_PATH = ROOT / "hardware" / "scad" / "ebike_scad" / "presets" / "bike_presets.scad"

SKIP_KEYS = {"id", "prefix", "scad_dir", "label", "category", "featured"}
BANNED_RE = re.compile(
    r"tamobyke|bigniu|gekko|verge|\baww\b|schwalbe|ohlins|öhlins|sram|boa-g|bosozoku|\bhp\b",
    re.IGNORECASE,
)


def scad_literal(val: object) -> str:
    if isinstance(val, bool):
        return "true" if val else "false"
    if isinstance(val, str):
        return json.dumps(val)
    if isinstance(val, (int, float)):
        return repr(val)
    if isinstance(val, list):
        return "[" + ", ".join(scad_literal(x) for x in val) + "]"
    raise TypeError(f"Unsupported value type for OpenSCAD literal: {type(val)}")


def main() -> int:
    raw = SPECS_PATH.read_text(encoding="utf-8")
    hit = BANNED_RE.search(raw)
    if hit:
        raise SystemExit(f"ERROR: Banned OEM token found in models.json: {hit.group(0)!r}")

    data = json.loads(raw)
    models = data["models"]

    lines: list[str] = [
        "// =============================================================================",
        "// ebike_scad/presets/bike_presets.scad — AUTO-GENERATED from hardware/specs/models.json",
        "// DO NOT EDIT BY HAND. Regenerate with:",
        "//   uv run hardware/scad/ebike_scad/scripts/sync_specs_to_scad.py",
        "// =============================================================================",
        "",
        "// @module bike_presets",
        "// @summary Auto-generated white-labeled geometric constants and lookup presets",
        "//          for all 10 e-bike, reverse-trike, hubless moto, and structural wheel models.",
        "",
        f"EB_SPECS_SCHEMA = {scad_literal(data.get('schema_version', '1.0.0'))};",
        f"EB_SPECS_COUNT  = {len(models)};",
        "",
    ]

    model_ids = [m["id"] for m in models]
    lines.append(f"EB_MODEL_IDS = {scad_literal(model_ids)};")
    lines.append("")

    for m in models:
        prefix = m["prefix"].upper()
        lines.append(f"// --- {m['id']} : {m['label']} ({m['category']}) ---")
        for k, v in m.items():
            if k in SKIP_KEYS:
                continue
            name = f"EB_{prefix}_{k.upper()}"
            lines.append(f"{name} = {scad_literal(v)};")
        # Build association list for dynamic lookup
        pairs = [f"[{scad_literal(k)}, {scad_literal(v)}]" for k, v in m.items() if k not in {"prefix"}]
        lines.append(f"EB_PRESET_{m['id'].upper()} = [")
        lines.append("    " + ",\n    ".join(pairs))
        lines.append("];")
        lines.append("")

    # Helper lookup function
    lines.append("// @function eb_model_preset")
    lines.append("// @summary Retrieve an association-list preset by model id (e.g. \"cruiser_02\").")
    lines.append("function eb_model_preset(id) =")
    for m in models:
        mid = m["id"]
        lines.append(f"    (id == {scad_literal(mid)}) ? EB_PRESET_{mid.upper()} :")
    lines.append("    undef;")
    lines.append("")

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text("\n".join(lines), encoding="utf-8")
    print(f"Wrote {OUT_PATH.relative_to(ROOT)} ({len(models)} models, {len(lines)} lines).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
