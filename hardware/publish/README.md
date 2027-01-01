# Thingiverse & Patreon Release Publishing Pipeline

Automated, white-labeled CAD release pipeline turning verified `ebike_scad` modules into public **Thingiverse** drops (via Thingiverse's official OAuth2 REST API) and tiered **Patreon** Creator Release Kits + official read-only Patreon API v2 milestone/backer sync.

## Architecture Overview

1. **Declarative Catalog (`releases.json`)**: Lists 5 curated drops (`ebike-calibration-coupon`, `slotted-hydraulic-brake-set`, `structural-battery-hub-wheel`, `folding-molle-backrest-kit`, `hubless-donut-motor-demo`), each separating free public showcase files (Thingiverse) from full supporter print plates, 14-subpart kits, and MuJoCo physics bundles (Patreon ZIP).
2. **Single-File OpenSCAD Flattener (`flatten_scad.py`)**: Transitively inlines `include`/`use` dependencies into one standalone `.scad` file with `/* [Tab] */` Customizer sliders hoisted above `/* [Hidden] */`, verified in an empty `/tmp` folder via `openscad --backend Manifold`.
3. **Deterministic Packager (`build_release_pack.py`)**: Runs `verify_library.py --all --strict`, exports binary `.stl` + `.3mf`, validates watertightness + print-bed grounding/overhangs (`Z = 0`, overhang `<= 3.5%`), renders `1280×960` gallery + `1280×640` 16:9 cover PNGs, generates `BOM.csv`, `SHA256SUMS.txt`, Thingiverse Markdown, and the Patron ZIP.
4. **Thingiverse Official API Publisher (`publish_thingiverse.py`)**: Idempotent `POST`/`PATCH /things`, exact 3-step cloud storage upload (`POST /things/{id}/files` → multipart `POST` to storage without `Authorization` header → `POST /finalize`), exponential backoff, strict `--dry-run` default, and draft-first (`--publish` opt-in).
5. **Patreon Sanctioned Hybrid Pipeline (`publish_patreon.py` + `sync_patreon_supporters.py`)**:
   - Because Patreon's official API v2 is strictly **read-only for posts and file attachments** (no public `POST /posts` endpoint), `publish_patreon.py` builds a Composer-ready Creator Kit (`patreon_post.md`, `patreon_post.html`, `cover_16x9.png`, `<slug>-v<ver>-patron.zip`, and `patreon_upload_manifest.json`) with the live Thingiverse cross-link pre-injected.
   - `sync_patreon_supporters.py` queries Patreon's official read-only API v2 (`GET /campaigns/{id}` + `/members`) to update `BACKERS.md` (zero PII) and the `README.md` Hardware Prototyping Milestones bar automatically.

---

## Local Usage

```bash
# 1. Run offline unit & flattener verification tests (no network/tokens needed)
uv run hardware/publish/tests/test_publish_pipeline.py

# 2. Build a verified release pack (runs verify_library.py --all --strict first)
uv run hardware/publish/build_release_pack.py --drop ebike-calibration-coupon

# 3. Preview Thingiverse API upload plan safely (zero network mutations)
uv run hardware/publish/publish_thingiverse.py --drop ebike-calibration-coupon --dry-run

# 4. Generate Patreon Creator Kit (use --copy on macOS to copy post text to clipboard)
uv run hardware/publish/publish_patreon.py --drop ebike-calibration-coupon --copy

# 5. Live Thingiverse upload (creates Draft first; add --publish to go live)
export THINGIVERSE_ACCESS_TOKEN="<your-oauth2-token>"
uv run hardware/publish/publish_thingiverse.py --drop ebike-calibration-coupon --execute
# Inspect draft on Thingiverse, then publish live:
uv run hardware/publish/publish_thingiverse.py --drop ebike-calibration-coupon --execute --publish --thing-id <ID>
```

---

## Credential & GitHub Secrets Setup

Never commit API tokens to git. Set these in **GitHub Repository Settings → Secrets and variables → Actions** (or local shell environment):

| Secret / Env Var | Purpose | Setup Link |
| --- | --- | --- |
| `THINGIVERSE_ACCESS_TOKEN` | Official OAuth2 Bearer token for `api.thingiverse.com` | Run `uv run hardware/publish/publish_thingiverse.py --auth-guide` |
| `PATREON_CREATOR_ACCESS_TOKEN` | Official Patreon API v2 Creator Access Token (read-only) | https://www.patreon.com/portal/registration/register-clients |
| `PATREON_CAMPAIGN_ID` | Numeric Patreon Campaign ID for milestone & backer sync | Patreon API `GET /api/oauth2/v2/campaigns` |
| `PATREON_URL` | Public Patreon creator page URL embedded in footers | e.g. `https://www.patreon.com/<handle>` |

Also uncomment your handle in [`.github/FUNDING.yml`](../../.github/FUNDING.yml) to activate GitHub's native ❤️ **Sponsor** button.
