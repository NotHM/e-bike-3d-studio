#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = [
#     "httpx>=0.27.0",
# ]
# ///
"""
Official Patreon API v2 (read-only) supporter & hardware milestone syncer.

Reads active patron counts and monthly pledge sum from:
  - GET https://www.patreon.com/api/oauth2/v2/campaigns/{campaign_id}
  - GET https://www.patreon.com/api/oauth2/v2/campaigns/{campaign_id}/members

Strictly filters `patron_status == "active_patron"` and strips all PII
(stores ONLY display name and tier bucket — never emails or addresses).
Updates BACKERS.md and the delimited `<!-- PATREON_MILESTONES_START -->` block
inside README.md.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path

import httpx

PUBLISH_DIR = Path(__file__).resolve().parent
REPO_ROOT = PUBLISH_DIR.parents[1]
PATREON_API_BASE = "https://www.patreon.com/api/oauth2/v2"

START_MARKER = "<!-- PATREON_MILESTONES_START -->"
END_MARKER = "<!-- PATREON_MILESTONES_END -->"

MILESTONES = [
    ("Milestone 1 — Dry-Fit & Bench Kit", 150, "PETG/PA-CF filament, ISO 4762 M3–M12 kit, 6004-2RS bearings & #410 roller chain to physically print & caliper-verify every `ebike_scad` fit."),
    ("Milestone 2 — Scale Hub & Drivetrain Rig", 500, "Printed structural battery hub cutaway demonstrator + dynamic chain/sprocket torque test rig."),
    ("Milestone 3 — CNC Billet Sub-Parts & Prototype", 2000, "CNC-machined 6061-T6 hydraulic calipers, triple clamps, and knuckles + physical test build."),
]


def fetch_campaign_and_members(
    access_token: str,
    campaign_id: str,
    api_base: str = PATREON_API_BASE,
    client: httpx.Client | None = None,
) -> tuple[dict[str, object], list[dict[str, object]]]:
    owns_client = client is None
    http = client or httpx.Client(timeout=30.0)
    headers = {"Authorization": f"Bearer {access_token}"}

    try:
        camp_url = f"{api_base.rstrip('/')}/campaigns/{campaign_id}"
        camp_resp = http.get(
            camp_url,
            headers=headers,
            params={"fields[campaign]": "patron_count,pledge_sum,creation_name,url"},
        )
        camp_resp.raise_for_status()
        camp_attrs = dict(camp_resp.json().get("data", {}).get("attributes", {}))

        members: list[dict[str, object]] = []
        next_url: str | None = f"{camp_url}/members"
        params: dict[str, str] | None = {
            "fields[member]": "full_name,patron_status,currently_entitled_amount_cents",
            "page[count]": "100",
        }
        while next_url:
            m_resp = http.get(next_url, headers=headers, params=params)
            m_resp.raise_for_status()
            payload = m_resp.json()
            for item in payload.get("data", []):
                attrs = item.get("attributes", {})
                if attrs.get("patron_status") != "active_patron":
                    continue
                # Zero-PII projection: ONLY display name & entitled cents
                raw_name = str(attrs.get("full_name") or "").strip()
                if not raw_name or "@" in raw_name:
                    raw_name = "Anonymous Supporter"
                members.append({
                    "name": raw_name,
                    "cents": int(attrs.get("currently_entitled_amount_cents") or 0),
                })
            next_url = payload.get("links", {}).get("next")
            params = None  # next link already carries query params

        return camp_attrs, members
    finally:
        if owns_client:
            http.close()


def _progress_bar(current_usd: float, target_usd: float, width: int = 16) -> str:
    ratio = max(0.0, min(1.0, current_usd / max(1.0, target_usd)))
    filled = int(round(ratio * width))
    pct = int(round(ratio * 100))
    return f"`[{'#' * filled}{'-' * (width - filled)}]` {pct}%"


def render_milestones_block(pledge_usd: float, patron_count: int, patreon_url: str = "") -> str:
    lines = [
        START_MARKER,
        f"Active Supporters: **{patron_count}** · Monthly Hardware Prototyping Pool: **\\${pledge_usd:,.0f}/mo**",
        "",
        "| Milestone | Target | Progress | Unlocks |",
        "| --- | ---: | --- | --- |",
    ]
    for name, target, unlocks in MILESTONES:
        lines.append(f"| {name} | \\${target:,} | {_progress_bar(pledge_usd, float(target))} | {unlocks} |")

    if patreon_url and "YOUR_PATREON_HANDLE" not in patreon_url:
        lines.extend(["", f"Support physical verification on Patreon: {patreon_url} · See [BACKERS.md](BACKERS.md)."])
    else:
        lines.extend(["", "See [BACKERS.md](BACKERS.md) and [`hardware/publish/README.md`](hardware/publish/README.md) to configure Patreon milestone sync."])
    lines.append(END_MARKER)
    return "\n".join(lines)


def render_backers_md(members: list[dict[str, object]], pledge_usd: float, patron_count: int) -> str:
    sponsors = sorted([m["name"] for m in members if int(m["cents"]) >= 10000])
    workshop = sorted([m["name"] for m in members if 2500 <= int(m["cents"]) < 10000])
    makers = sorted([m["name"] for m in members if 0 < int(m["cents"]) < 2500])

    lines = [
        "# Backers & Hardware Prototyping Supporters",
        "",
        "Thank you to everyone helping fund physical filament, fasteners, ceramic bearings, ISO 606 chains, composite molds, and CNC billet prototypes for **Sparky** (`ebike_scad`)!",
        "",
        f"- **Active Patrons:** {patron_count}",
        f"- **Monthly Hardware Pool:** \\${pledge_usd:,.0f}/mo",
        "",
    ]
    for heading, group in (
        ("## Hardware Sponsors (\\$100+/mo)", sponsors),
        ("## Workshop Backers (\\$25+/mo)", workshop),
        ("## Maker Supporters (\\$5+/mo)", makers),
    ):
        lines.append(heading)
        lines.append("")
        if group:
            for name in group:
                lines.append(f"- {name}")
        else:
            lines.append("_Be the first supporter in this tier!_")
        lines.append("")
    return "\n".join(lines)


def update_readme_milestones(readme_path: Path, block: str) -> bool:
    text = readme_path.read_text(encoding="utf-8")
    pattern = re.compile(
        re.escape(START_MARKER) + r".*?" + re.escape(END_MARKER),
        re.DOTALL,
    )
    if pattern.search(text):
        updated = pattern.sub(lambda _: block, text, count=1)
    else:
        updated = text.rstrip() + "\n\n## Hardware Prototyping Milestones\n\n" + block + "\n"
    if updated == text:
        return False
    readme_path.write_text(updated, encoding="utf-8")
    return True


def sync_supporters(
    readme_path: Path,
    backers_path: Path,
    access_token: str | None = None,
    campaign_id: str | None = None,
    mock_data: dict[str, object] | None = None,
    dry_run: bool = False,
    client: httpx.Client | None = None,
) -> dict[str, object]:
    if mock_data is not None:
        camp_attrs = dict(mock_data.get("campaign", {}))  # type: ignore[arg-type]
        members = [
            {"name": str(m["name"]), "cents": int(m["cents"])}
            for m in mock_data.get("members", [])  # type: ignore[union-attr]
        ]
    else:
        if not access_token or not campaign_id:
            raise RuntimeError("PATREON_CREATOR_ACCESS_TOKEN and PATREON_CAMPAIGN_ID are required.")
        camp_attrs, members = fetch_campaign_and_members(access_token, campaign_id, client=client)

    pledge_cents = int(camp_attrs.get("pledge_sum") or sum(int(m["cents"]) for m in members))
    pledge_usd = pledge_cents / 100.0
    patron_count = int(camp_attrs.get("patron_count") or len(members))
    patreon_url = str(camp_attrs.get("url") or os.environ.get("PATREON_URL") or "")

    block = render_milestones_block(pledge_usd, patron_count, patreon_url=patreon_url)
    backers_md = render_backers_md(members, pledge_usd, patron_count)

    changed_readme = False
    changed_backers = False
    if not dry_run:
        if readme_path.exists():
            changed_readme = update_readme_milestones(readme_path, block)
        prev_backers = backers_path.read_text(encoding="utf-8") if backers_path.exists() else ""
        if prev_backers != backers_md:
            backers_path.write_text(backers_md, encoding="utf-8")
            changed_backers = True

    return {
        "dry_run": dry_run,
        "patron_count": patron_count,
        "pledge_usd": round(pledge_usd, 2),
        "active_named_members": len(members),
        "changed_readme": changed_readme,
        "changed_backers": changed_backers,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync Patreon API v2 supporter counts & milestones")
    parser.add_argument("--dry-run", action="store_true", help="Compute summary without modifying files")
    parser.add_argument("--mock-json", type=Path, default=None, help="Optional mock campaign/members JSON")
    parser.add_argument("--readme", type=Path, default=REPO_ROOT / "README.md")
    parser.add_argument("--backers", type=Path, default=REPO_ROOT / "BACKERS.md")
    args = parser.parse_args()

    mock_data = json.loads(args.mock_json.read_text(encoding="utf-8")) if args.mock_json else None
    token = os.environ.get("PATREON_CREATOR_ACCESS_TOKEN", "").strip()
    campaign_id = os.environ.get("PATREON_CAMPAIGN_ID", "").strip()

    if mock_data is None and (not token or not campaign_id):
        if args.dry_run:
            mock_data = {"campaign": {"patron_count": 0, "pledge_sum": 0}, "members": []}
        else:
            print(
                "Skipping Patreon sync: set PATREON_CREATOR_ACCESS_TOKEN and PATREON_CAMPAIGN_ID.",
                file=sys.stderr,
            )
            return 1

    res = sync_supporters(
        readme_path=args.readme,
        backers_path=args.backers,
        access_token=token or None,
        campaign_id=campaign_id or None,
        mock_data=mock_data,
        dry_run=args.dry_run,
    )
    print(json.dumps(res, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
