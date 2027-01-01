#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""
Pure-Python single-file OpenSCAD flattener for Thingiverse & Desktop Customizer.

Resolves `include <...>` and `use <...>` directives transitively in topological
post-order, hoists the entry file's `/* [Tab] */` Customizer parameter block to
the top of the single output `.scad` file above `/* [Hidden] */`, enforces
white-label compliance, and optionally compiles the flattened output standalone
in an isolated temporary directory via `openscad --backend Manifold`.
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
import tempfile
from pathlib import Path

INCLUDE_USE_RE = re.compile(r"^\s*(include|use)\s*<([^>]+)>\s*(?://.*)?$")
TAB_HEADER_RE = re.compile(r"^\s*/\*\s*\[[^\]]+\]\s*\*/\s*$")
CUSTOMIZER_ASSIGN_RE = re.compile(
    r"^\s*([a-zA-Z][a-zA-Z0-9_]*)\s*=\s*([^;]+);\s*(?://.*)?$"
)
SUPPRESS_GUARD_RE = re.compile(r"^\s*if\s*\(\s*is_undef\s*\(\s*SUPPRESS_TOPLEVEL\s*\)\s*\)")
BANNED_BRAND_RE = re.compile(
    r"\b(tamobyke|bigniu|gekko|verge|aww|schwalbe|ohlins|öhlins|sram|boa-g|bosozoku|hp)\b",
    re.IGNORECASE,
)


def _resolve_dep(current_file: Path, raw_ref: str, search_roots: list[Path]) -> Path:
    candidate = (current_file.parent / raw_ref).resolve()
    if candidate.exists():
        return candidate
    for root in search_roots:
        alt = (root / raw_ref).resolve()
        if alt.exists():
            return alt
    raise FileNotFoundError(f"Could not resolve OpenSCAD dependency <{raw_ref}> from {current_file}")


def _split_entry_customizer(lines: list[str]) -> tuple[list[str], list[str], list[str]]:
    """Split entry file into (directives, customizer_param_lines, body_lines)."""
    directives: list[str] = []
    param_lines: list[str] = []
    body_lines: list[str] = []

    in_params = False
    params_done = False

    for line in lines:
        if INCLUDE_USE_RE.match(line):
            directives.append(line)
            continue

        stripped = line.strip()

        if not params_done:
            if TAB_HEADER_RE.match(line):
                in_params = True
                param_lines.append(line)
                continue
            if in_params:
                if not stripped or stripped.startswith("//"):
                    param_lines.append(line)
                    continue
                m = CUSTOMIZER_ASSIGN_RE.match(line)
                # Keep public Customizer variables (do not hoist _private computed vars)
                if m and not m.group(1).startswith("_"):
                    param_lines.append(line)
                    continue
                # First non-Customizer statement ends the parameter block
                params_done = True
                body_lines.append(line)
                continue
            else:
                # Leading file banner comments before first /* [Tab] */
                if not stripped or stripped.startswith("//"):
                    continue
                params_done = True
                body_lines.append(line)
                continue
        else:
            body_lines.append(line)

    # Trim trailing blank lines from param_lines
    while param_lines and not param_lines[-1].strip():
        param_lines.pop()

    return directives, param_lines, body_lines


def _collect_deps_postorder(
    file_path: Path,
    search_roots: list[Path],
    visited: set[Path],
    ordered: list[Path],
    is_entry: bool = False,
) -> None:
    resolved = file_path.resolve()
    if resolved in visited:
        return
    visited.add(resolved)

    text = resolved.read_text(encoding="utf-8")
    for line in text.splitlines():
        m = INCLUDE_USE_RE.match(line)
        if m:
            dep_path = _resolve_dep(resolved, m.group(2).strip(), search_roots)
            _collect_deps_postorder(dep_path, search_roots, visited, ordered, is_entry=False)

    if not is_entry:
        ordered.append(resolved)


def _strip_dep_body(file_path: Path) -> str:
    kept: list[str] = []
    for line in file_path.read_text(encoding="utf-8").splitlines():
        if INCLUDE_USE_RE.match(line):
            continue
        if SUPPRESS_GUARD_RE.match(line):
            continue
        kept.append(line)
    return "\n".join(kept).strip()


def flatten_scad(
    entry_path: Path,
    output_path: Path,
    search_roots: list[Path] | None = None,
    studio_url: str = "https://nothm.github.io/e-bike-3d-studio/",
    repo_url: str = "https://github.com/NotHM/e-bike-3d-studio",
    license_label: str = "CC BY-SA 4.0",
) -> dict[str, object]:
    entry_resolved = entry_path.resolve()
    roots = list(search_roots or [])
    for parent in entry_resolved.parents:
        if (parent / "ebike_scad").is_dir() and parent not in roots:
            roots.append(parent)
        if (parent / "hardware" / "scad").is_dir() and (parent / "hardware" / "scad") not in roots:
            roots.append(parent / "hardware" / "scad")

    entry_lines = entry_resolved.read_text(encoding="utf-8").splitlines()
    _, param_lines, body_lines = _split_entry_customizer(entry_lines)

    visited: set[Path] = set()
    ordered_deps: list[Path] = []
    _collect_deps_postorder(entry_resolved, roots, visited, ordered_deps, is_entry=True)

    # Guarantee core/config.scad appears first if present
    ordered_deps.sort(key=lambda p: (0 if p.name == "config.scad" else 1))

    sections: list[str] = [
        "// =============================================================================",
        f"// Self-Contained Flattened OpenSCAD Customizer — {entry_resolved.name}",
        "// Generated automatically by hardware/publish/flatten_scad.py",
        f"// Live 3D Studio: {studio_url}",
        f"// Source Repo:    {repo_url}",
        f"// License:        {license_label}",
        "// Compatibility:  OpenSCAD 2024+ / 2026 (--backend Manifold recommended).",
        "//                 Note: Thingiverse's legacy web Customizer uses OpenSCAD 2015",
        "//                 and may reject modern syntax; open in desktop OpenSCAD Customizer",
        "//                 or slice the bundled pre-verified STL / 3MF files directly.",
        "// =============================================================================",
        "",
    ]

    if param_lines:
        sections.extend(param_lines)
        sections.append("")

    sections.extend([
        "/* [Hidden] */",
        "// --- Begin Inlined ebike_scad Dependencies ---",
        "",
    ])

    for dep in ordered_deps:
        label = dep.name
        try:
            label = dep.relative_to(entry_resolved.parents[1]).as_posix()
        except ValueError:
            pass
        sections.append(f"// >>> INLINED: {label}")
        sections.append(_strip_dep_body(dep))
        sections.append("")

    sections.extend([
        "// --- End Inlined Dependencies / Entry Geometry ---",
        "",
    ])
    sections.extend(body_lines)
    sections.append("")

    flattened = "\n".join(sections)

    hits = BANNED_BRAND_RE.findall(flattened)
    if hits:
        raise ValueError(f"White-label violation in flattened output: {sorted(set(hits))}")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(flattened, encoding="utf-8")

    return {
        "entry": str(entry_resolved),
        "output": str(output_path.resolve()),
        "inlined_files": len(ordered_deps),
        "param_lines": len(param_lines),
        "total_lines": len(flattened.splitlines()),
        "bytes": len(flattened.encode("utf-8")),
    }


def verify_standalone_compile(flat_path: Path, extra_defines: list[str] | None = None) -> tuple[bool, str]:
    """Copy ONLY the single flattened .scad into an empty temp dir and compile via Manifold."""
    with tempfile.TemporaryDirectory(prefix="ebike_flat_verify_") as td:
        tmp_dir = Path(td)
        isolated_scad = tmp_dir / flat_path.name
        isolated_stl = tmp_dir / "verify.stl"
        isolated_scad.write_text(flat_path.read_text(encoding="utf-8"), encoding="utf-8")

        cmd = [
            "openscad",
            "--backend", "Manifold",
            "--export-format", "binstl",
            "-D", "lod=1",
        ]
        for d in extra_defines or []:
            cmd += ["-D", d]
        cmd += ["-o", str(isolated_stl), str(isolated_scad)]

        proc = subprocess.run(cmd, capture_output=True, text=True)
        combined = ((proc.stdout or "") + "\n" + (proc.stderr or "")).strip()
        has_warn = "WARNING:" in combined or "ERROR:" in combined
        ok = (
            proc.returncode == 0
            and "Status:     NoError" in combined
            and not has_warn
            and isolated_stl.exists()
            and isolated_stl.stat().st_size > 84
        )
        return ok, combined


def main() -> int:
    parser = argparse.ArgumentParser(description="Flatten an OpenSCAD Customizer file into a single standalone .scad")
    parser.add_argument("input", type=Path, help="Input OpenSCAD file")
    parser.add_argument("-o", "--output", type=Path, required=True, help="Output flattened .scad file")
    parser.add_argument("--verify", action="store_true", help="Compile flattened output standalone in empty /tmp dir")
    args = parser.parse_args()

    stats = flatten_scad(args.input, args.output)
    print(
        f"[FLATTEN] {Path(stats['output']).name}: "
        f"{stats['inlined_files']} deps inlined, {stats['param_lines']} param lines, "
        f"{stats['total_lines']} total lines ({int(stats['bytes']) // 1024} KB)"
    )

    if args.verify:
        ok, log = verify_standalone_compile(args.output)
        if not ok:
            print(f"[FAIL] Standalone Manifold verify failed for {args.output}:\n{log}", file=sys.stderr)
            return 1
        print(f"[VERIFY] Standalone isolated Manifold compile PASS (Status: NoError, 0 warnings)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
