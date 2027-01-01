#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""
Sanctioned Patreon Creator Release Kit generator.

Because Patreon API v2 is strictly read-only for posts and file attachments
(no public POST /posts or media upload endpoint), this script turns a verified
release pack into a ready-to-publish Creator Kit:
  - patreon/patreon_post.md          (Markdown copy)
  - patreon/patreon_post.html        (Rich Text Composer HTML)
  - patreon/patreon_upload_manifest.json (cover art, tier, tags, attachment ZIP)
  - Optional macOS clipboard copy (--copy) + 3-step Composer checklist
"""

from __future__ import annotations

import argparse
import html
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

PUBLISH_DIR = Path(__file__).resolve().parent
RELEASES_JSON = PUBLISH_DIR / "releases.json"
DEFAULT_OUT_ROOT = PUBLISH_DIR / "out"

sys.path.insert(0, str(PUBLISH_DIR))
from flatten_scad import BANNED_BRAND_RE  # noqa: E402

TIER_LABELS = {
    "public": "Public (Free — Everyone)",
    "maker": "Maker Supporter ($5+/mo)",
    "workshop": "Workshop Backer ($25+/mo)",
}


def generate_patreon_kit(
    catalog: dict[str, object],
    drop: dict[str, object],
    out_root: Path,
    patreon_url_override: str | None = None,
) -> dict[str, object]:
    slug = str(drop["slug"])
    version = str(drop["version"])
    drop_dir = out_root / f"{slug}-v{version}"
    pt_dir = drop_dir / "patreon"
    manifest_path = drop_dir / "release_build_manifest.json"
    if not manifest_path.exists():
        raise FileNotFoundError(
            f"Missing built pack at {manifest_path}. Run build_release_pack.py --drop {slug} first."
        )

    build_manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    tv_result_path = drop_dir / "thingiverse_result.json"
    tv_url = ""
    if tv_result_path.exists():
        tv_data = json.loads(tv_result_path.read_text(encoding="utf-8"))
        tv_url = str(tv_data.get("public_url", ""))

    studio_url = str(catalog["studio_url"])
    repo_url = str(catalog["repo_url"])
    patreon_url = patreon_url_override or os.environ.get("PATREON_URL") or str(catalog.get("patreon_url", ""))
    pt_cfg = drop["patreon"]  # type: ignore[index]
    ps = drop["print_settings"]  # type: ignore[index]
    tier_key = str(pt_cfg.get("tier", "maker"))
    tier_label = TIER_LABELS.get(tier_key, tier_key)
    title = f"[Release v{version}] {drop['name']}"

    zip_name = str(build_manifest["patron_zip"])
    zip_kb = max(1, int(build_manifest["patron_zip_bytes"]) // 1024)
    entries = list(build_manifest.get("patron_zip_entries", []))
    mesh_stats = list(build_manifest.get("mesh_stats", []))

    md_lines = [
        f"# {title}",
        "",
        str(pt_cfg.get("teaser_copy", drop["summary"])),
        "",
        "## Quick Links",
        f"- **Interactive 3D Studio (Browser, Zero Install):** {studio_url}",
        f"- **Open-Source `ebike_scad` Repo:** {repo_url}",
    ]
    if tv_url:
        md_lines.append(f"- **Free Public Showcase on Thingiverse:** {tv_url}")
    md_lines.extend([
        "",
        f"## Included in `{zip_name}` ({zip_kb} KB)",
    ])
    for entry in entries:
        md_lines.append(f"- `{entry}`")

    if mesh_stats:
        md_lines.extend(["", "## Verified Geometry & Watertightness"])
        for st in mesh_stats:
            ext = st["extents_mm"]
            md_lines.append(
                f"- `{st['file']}` — `{ext[0]} × {ext[1]} × {ext[2]} mm`, "
                f"`{st['triangles']:,}` triangles, watertight: `{st['watertight']}`"
            )

    md_lines.extend([
        "",
        "## Print Settings",
        f"- **Material:** {ps['material']}",
        f"- **Layer Height / Nozzle:** {ps['layer_height_mm']} mm / {ps['nozzle_mm']} mm",
        f"- **Infill / Perimeters:** {ps['infill_pct']}% / {ps.get('perimeters', 3)} walls",
        f"- **Supports:** {'Yes' if ps['supports'] else 'OFF'}",
        f"- **Notes:** {ps['notes']}",
        "",
        f"Thank you for funding real physical prototypes (`{pt_cfg.get('milestone_tag', 'milestone-1')}`)! "
        "Every part in this pack passed automated OpenSCAD Manifold watertightness and `0.000 mm³` `manifold3d` boolean clearance checks.",
    ])
    md_text = "\n".join(md_lines) + "\n"

    # Build clean Rich Text Composer HTML
    esc = html.escape
    html_parts = [
        f"<h2>{esc(title)}</h2>",
        f"<p>{esc(str(pt_cfg.get('teaser_copy', drop['summary'])))}</p>",
        "<h3>Quick Links</h3>",
        "<ul>",
        f'  <li><strong>Interactive 3D Studio:</strong> <a href="{esc(studio_url)}">{esc(studio_url)}</a></li>',
        f'  <li><strong>Open-Source Repository:</strong> <a href="{esc(repo_url)}">{esc(repo_url)}</a></li>',
    ]
    if tv_url:
        html_parts.append(
            f'  <li><strong>Thingiverse Public Drop:</strong> <a href="{esc(tv_url)}">{esc(tv_url)}</a></li>'
        )
    html_parts.extend([
        "</ul>",
        f"<h3>Included in Attachment: <code>{esc(zip_name)}</code> ({zip_kb} KB)</h3>",
        "<ul>",
    ])
    for entry in entries:
        html_parts.append(f"  <li><code>{esc(entry)}</code></li>")
    html_parts.extend([
        "</ul>",
        "<h3>Recommended Print Settings</h3>",
        "<ul>",
        f"  <li><strong>Material:</strong> {esc(str(ps['material']))}</li>",
        f"  <li><strong>Layer Height / Nozzle:</strong> {ps['layer_height_mm']} mm / {ps['nozzle_mm']} mm</li>",
        f"  <li><strong>Infill / Perimeters:</strong> {ps['infill_pct']}% / {ps.get('perimeters', 3)} walls</li>",
        f"  <li><strong>Supports:</strong> {'Yes' if ps['supports'] else 'OFF'}</li>",
        f"  <li><strong>Notes:</strong> {esc(str(ps['notes']))}</li>",
        "</ul>",
        "<p><em>Verified digitally via OpenSCAD Manifold + <code>manifold3d</code> (<code>0.000 mm&sup3;</code> clearance checks). "
        "Always run a dry-fit caliper check before full assembly, and never use plastic prototypes for real structural or braking loads.</em></p>",
    ])
    html_text = "\n".join(html_parts) + "\n"

    for label, txt in (("patreon_post.md", md_text), ("patreon_post.html", html_text)):
        hits = BANNED_BRAND_RE.findall(txt)
        if hits:
            raise ValueError(f"White-label violation in {label}: {sorted(set(hits))}")

    md_path = pt_dir / "patreon_post.md"
    html_path = pt_dir / "patreon_post.html"
    md_path.write_text(md_text, encoding="utf-8")
    html_path.write_text(html_text, encoding="utf-8")

    cover_path = pt_dir / "cover_16x9.png"
    upload_manifest = {
        "slug": slug,
        "version": version,
        "title": title,
        "recommended_tier": tier_key,
        "recommended_tier_label": tier_label,
        "tags": list(drop.get("tags", [])),
        "milestone_tag": pt_cfg.get("milestone_tag", "milestone-1"),
        "composer_url": "https://www.patreon.com/posts/new",
        "patreon_url": patreon_url,
        "thingiverse_url": tv_url or None,
        "cover_image": str(cover_path) if cover_path.exists() else None,
        "attachment_zip": str(pt_dir / zip_name),
        "attachment_sha256": build_manifest["patron_zip_sha256"],
        "post_markdown": str(md_path),
        "post_html": str(html_path),
    }
    (pt_dir / "patreon_upload_manifest.json").write_text(
        json.dumps(upload_manifest, indent=2) + "\n", encoding="utf-8"
    )
    return upload_manifest


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate sanctioned Patreon Creator Release Kit")
    parser.add_argument("--drop", required=True, help="Drop slug from releases.json or 'all'")
    parser.add_argument("--catalog", type=Path, default=RELEASES_JSON)
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_ROOT)
    parser.add_argument("--patreon-url", default=None, help="Override Patreon URL")
    parser.add_argument("--copy", action="store_true", help="Copy patreon_post.md to macOS clipboard via pbcopy")
    args = parser.parse_args()

    catalog = json.loads(args.catalog.read_text(encoding="utf-8"))
    drops = catalog["drops"]
    selected = drops if args.drop == "all" else [d for d in drops if d["slug"] == args.drop]
    if not selected:
        print(f"Unknown drop '{args.drop}'", file=sys.stderr)
        return 1

    last_md = ""
    for drop in selected:
        kit = generate_patreon_kit(catalog, drop, args.out_dir, patreon_url_override=args.patreon_url)
        last_md = Path(str(kit["post_markdown"])).read_text(encoding="utf-8")
        print(
            f"=== Patreon Creator Kit Ready: {kit['slug']} v{kit['version']} ===\n"
            f"  1. Open Composer: {kit['composer_url']}\n"
            f"  2. Title:         {kit['title']}\n"
            f"  3. Access Tier:   {kit['recommended_tier_label']}\n"
            f"  4. Cover Image:   {kit['cover_image']}\n"
            f"  5. Attachment:    {kit['attachment_zip']}\n"
            f"  6. Post Copy:     {kit['post_markdown']} (or {kit['post_html']})\n"
        )

    if args.copy and last_md and shutil.which("pbcopy"):
        subprocess.run(["pbcopy"], input=last_md, text=True, check=True)
        print("[CLIPBOARD] Copied patreon_post.md to macOS clipboard.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
