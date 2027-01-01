#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = [
#     "httpx>=0.27.0",
# ]
# ///
"""
Official Thingiverse REST API publisher (https://api.thingiverse.com).

Features:
- Defaults to --dry-run (pass --execute for live API calls)
- Creates drafts by default (pass --publish to call POST /things/{id}/publish)
- Idempotent create (POST /things) vs update (PATCH /things/{id})
- Exact 3-step cloud storage upload:
    1) POST /things/{id}/files (with Bearer token)
    2) POST <action> multipart/form-data with exact policy field order & NO Authorization header
    3) POST <finalize_url> (with Bearer token)
- Exponential backoff retries on HTTP 429 / 5xx
- Strict white-label payload validation and zero token logging
"""

from __future__ import annotations

import argparse
import json
import mimetypes
import os
import sys
import time
from pathlib import Path
from typing import Callable

import httpx

PUBLISH_DIR = Path(__file__).resolve().parent
RELEASES_JSON = PUBLISH_DIR / "releases.json"
DEFAULT_OUT_ROOT = PUBLISH_DIR / "out"
API_BASE = "https://api.thingiverse.com"

sys.path.insert(0, str(PUBLISH_DIR))
from flatten_scad import BANNED_BRAND_RE  # noqa: E402


class ThingiverseClient:
    def __init__(
        self,
        access_token: str,
        api_base: str = API_BASE,
        client: httpx.Client | None = None,
        storage_client: httpx.Client | None = None,
        sleep_fn: Callable[[float], None] = time.sleep,
        max_retries: int = 3,
    ) -> None:
        self.access_token = access_token
        self.api_base = api_base.rstrip("/")
        self._owns_client = client is None
        self._owns_storage = storage_client is None
        self.client = client or httpx.Client(timeout=60.0)
        self.storage_client = storage_client or httpx.Client(timeout=120.0)
        self.sleep_fn = sleep_fn
        self.max_retries = max_retries

    def close(self) -> None:
        if self._owns_client:
            self.client.close()
        if self._owns_storage:
            self.storage_client.close()

    def _auth_headers(self, json_body: bool = True) -> dict[str, str]:
        headers = {"Authorization": f"Bearer {self.access_token}"}
        if json_body:
            headers["Content-Type"] = "application/json"
        return headers

    def _request_with_retry(
        self,
        http_client: httpx.Client,
        method: str,
        url: str,
        **kwargs: object,
    ) -> httpx.Response:
        last_exc: Exception | None = None
        for attempt in range(self.max_retries + 1):
            try:
                resp = http_client.request(method, url, **kwargs)  # type: ignore[arg-type]
                if resp.status_code in (429, 500, 502, 503, 504) and attempt < self.max_retries:
                    retry_after = resp.headers.get("Retry-After")
                    delay = float(retry_after) if retry_after and retry_after.isdigit() else (1.5 * (2**attempt))
                    self.sleep_fn(delay)
                    continue
                resp.raise_for_status()
                return resp
            except httpx.TransportError as exc:
                last_exc = exc
                if attempt < self.max_retries:
                    self.sleep_fn(1.5 * (2**attempt))
                    continue
                raise
        if last_exc:
            raise last_exc
        raise RuntimeError(f"Request failed after retries: {method} {url}")

    def create_thing(self, payload: dict[str, object]) -> dict[str, object]:
        resp = self._request_with_retry(
            self.client,
            "POST",
            f"{self.api_base}/things",
            headers=self._auth_headers(True),
            json=payload,
        )
        return dict(resp.json())

    def update_thing(self, thing_id: int, payload: dict[str, object]) -> dict[str, object]:
        resp = self._request_with_retry(
            self.client,
            "PATCH",
            f"{self.api_base}/things/{thing_id}",
            headers=self._auth_headers(True),
            json=payload,
        )
        return dict(resp.json())

    def list_files(self, thing_id: int) -> list[dict[str, object]]:
        resp = self._request_with_retry(
            self.client,
            "GET",
            f"{self.api_base}/things/{thing_id}/files",
            headers=self._auth_headers(False),
        )
        data = resp.json()
        return list(data) if isinstance(data, list) else []

    def delete_file(self, thing_id: int, file_id: int) -> None:
        self._request_with_retry(
            self.client,
            "DELETE",
            f"{self.api_base}/things/{thing_id}/files/{file_id}",
            headers=self._auth_headers(False),
        )

    def upload_file_3step(self, thing_id: int, file_path: Path) -> dict[str, object]:
        """
        Execute Thingiverse's exact 3-step file upload protocol:
          1. POST /things/{thing_id}/files -> {action, fields, finalize/id}
          2. POST <action> multipart/form-data (exact field order, NO Authorization header)
          3. POST <finalize_url> (with Authorization: Bearer token)
        """
        # Step 1: Register file upload slot
        init_resp = self._request_with_retry(
            self.client,
            "POST",
            f"{self.api_base}/things/{thing_id}/files",
            headers=self._auth_headers(True),
            json={"filename": file_path.name},
        )
        init_data = dict(init_resp.json())
        action_url = str(init_data["action"])
        raw_fields = init_data.get("fields", {})

        # Preserve exact field order from S3/GCS policy response
        ordered_fields: list[tuple[str, tuple[None, str]]] = []
        if isinstance(raw_fields, dict):
            for k, v in raw_fields.items():
                ordered_fields.append((str(k), (None, str(v))))
        elif isinstance(raw_fields, list):
            for pair in raw_fields:
                ordered_fields.append((str(pair[0]), (None, str(pair[1]))))

        mime_type = mimetypes.guess_type(file_path.name)[0] or "application/octet-stream"
        file_bytes = file_path.read_bytes()

        # Step 2: Upload binary to storage provider WITHOUT Thingiverse Authorization header
        multipart_payload: list[tuple[str, tuple[object, ...]]] = list(ordered_fields)
        multipart_payload.append(("file", (file_path.name, file_bytes, mime_type)))

        self._request_with_retry(
            self.storage_client,
            "POST",
            action_url,
            files=multipart_payload,
        )

        # Step 3: Notify Thingiverse API to finalize/index uploaded file
        finalize_url = (
            init_data.get("finalize")
            or (raw_fields.get("success_action_redirect") if isinstance(raw_fields, dict) else None)
            or (f"{self.api_base}/files/{init_data['id']}/finalize" if "id" in init_data else None)
        )
        if not finalize_url:
            raise RuntimeError(f"Thingiverse init response missing finalize URL: {list(init_data.keys())}")

        fin_resp = self._request_with_retry(
            self.client,
            "POST",
            str(finalize_url),
            headers=self._auth_headers(True),
            json={},
        )
        return dict(fin_resp.json()) if fin_resp.content else {"filename": file_path.name, "finalized": True}

    def publish_thing(self, thing_id: int) -> dict[str, object]:
        resp = self._request_with_retry(
            self.client,
            "POST",
            f"{self.api_base}/things/{thing_id}/publish",
            headers=self._auth_headers(True),
            json={},
        )
        return dict(resp.json()) if resp.content else {"id": thing_id, "published": True}


def build_thing_payload(drop: dict[str, object], tv_dir: Path, publish: bool) -> dict[str, object]:
    desc = (tv_dir / "description.md").read_text(encoding="utf-8")
    instr = (tv_dir / "instructions.md").read_text(encoding="utf-8")
    payload: dict[str, object] = {
        "name": str(drop["name"]),
        "category": str(drop.get("category", "3D Printing")),
        "tags": list(drop.get("tags", [])),
        "description": desc,
        "instructions": instr,
        "license": str(drop.get("license", "cc-sa")),
        "is_wip": not publish,
    }
    serialized = json.dumps(payload)
    hits = BANNED_BRAND_RE.findall(serialized)
    if hits:
        raise ValueError(f"White-label violation in Thingiverse payload: {sorted(set(hits))}")
    return payload


def collect_upload_files(tv_dir: Path, manifest: dict[str, object]) -> list[Path]:
    names = list(manifest.get("thingiverse_files", []))
    paths = [tv_dir / n for n in names if (tv_dir / n).is_file()]
    if not paths:
        raise FileNotFoundError(f"No staged Thingiverse upload files found in {tv_dir}")
    return paths


def publish_drop(
    drop: dict[str, object],
    out_root: Path,
    execute: bool = False,
    publish: bool = False,
    replace_files: bool = True,
    thing_id_override: int | None = None,
    tv_client: ThingiverseClient | None = None,
) -> dict[str, object]:
    slug = str(drop["slug"])
    version = str(drop["version"])
    drop_dir = out_root / f"{slug}-v{version}"
    tv_dir = drop_dir / "thingiverse"
    manifest_path = drop_dir / "release_build_manifest.json"
    if not manifest_path.exists():
        raise FileNotFoundError(
            f"Missing built pack at {manifest_path}. Run build_release_pack.py --drop {slug} first."
        )

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    payload = build_thing_payload(drop, tv_dir, publish=publish)
    files = collect_upload_files(tv_dir, manifest)

    existing_id = thing_id_override or drop.get("thingiverse", {}).get("thing_id")  # type: ignore[union-attr]
    action_mode = "PATCH" if existing_id else "POST"

    if not execute:
        plan = {
            "dry_run": True,
            "slug": slug,
            "version": version,
            "thing_action": f"{action_mode} {API_BASE}/things" + (f"/{existing_id}" if existing_id else ""),
            "publish_after_upload": publish,
            "payload_preview": {
                "name": payload["name"],
                "category": payload["category"],
                "license": payload["license"],
                "tags": payload["tags"],
                "is_wip": payload["is_wip"],
                "description_chars": len(str(payload["description"])),
                "instructions_chars": len(str(payload["instructions"])),
            },
            "files": [{"name": f.name, "bytes": f.stat().st_size} for f in files],
        }
        return plan

    owned_client = tv_client is None
    if tv_client is None:
        token = os.environ.get("THINGIVERSE_ACCESS_TOKEN", "").strip()
        if not token:
            raise RuntimeError(
                "THINGIVERSE_ACCESS_TOKEN environment variable is required for --execute. "
                "Run with --auth-guide for OAuth2 setup instructions."
            )
        tv_client = ThingiverseClient(token)

    try:
        if existing_id:
            resp = tv_client.update_thing(int(existing_id), payload)
            thing_id = int(resp.get("id", existing_id))
        else:
            resp = tv_client.create_thing(payload)
            thing_id = int(resp["id"])

        if replace_files and existing_id:
            remote_files = tv_client.list_files(thing_id)
            local_names = {f.name for f in files}
            for rf in remote_files:
                if rf.get("name") in local_names and "id" in rf:
                    tv_client.delete_file(thing_id, int(rf["id"]))

        uploaded: list[str] = []
        for fpath in files:
            tv_client.upload_file_3step(thing_id, fpath)
            uploaded.append(fpath.name)

        published_flag = False
        if publish:
            tv_client.publish_thing(thing_id)
            published_flag = True

        result = {
            "dry_run": False,
            "slug": slug,
            "version": version,
            "thing_id": thing_id,
            "public_url": f"https://www.thingiverse.com/thing:{thing_id}",
            "published": published_flag,
            "uploaded_files": uploaded,
        }
        (drop_dir / "thingiverse_result.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
        return result
    finally:
        if owned_client:
            tv_client.close()


def print_auth_guide() -> None:
    print(
        """=== Thingiverse OAuth2 Setup Guide ===
1. Register an app at: https://www.thingiverse.com/apps/create
2. Authorize your account in your browser:
   https://www.thingiverse.com/login/oauth/authorize?client_id=<YOUR_CLIENT_ID>&redirect_uri=<YOUR_CALLBACK_URL>
3. Exchange the returned authorization code for an OAuth2 access token.
4. Store the token safely (NEVER commit to git):
   - Local shell/.env:  export THINGIVERSE_ACCESS_TOKEN="<token>"
   - GitHub Actions:    Repository Settings -> Secrets -> Actions -> THINGIVERSE_ACCESS_TOKEN
5. Test safely with --dry-run (default), then --execute (creates Draft), then --execute --publish.
"""
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Publish staged CAD drops to Thingiverse via official REST API")
    parser.add_argument("--drop", help="Drop slug from releases.json or 'all'")
    parser.add_argument("--catalog", type=Path, default=RELEASES_JSON)
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT_ROOT)
    parser.add_argument("--dry-run", action="store_true", help="Print plan without sending network requests (default)")
    parser.add_argument("--execute", action="store_true", help="Execute live Thingiverse API calls")
    parser.add_argument("--publish", action="store_true", help="Call POST /things/{id}/publish (otherwise stays Draft)")
    parser.add_argument("--no-replace-files", action="store_true", help="Keep existing remote files with same name")
    parser.add_argument("--thing-id", type=int, default=None, help="Override Thing ID for PATCH update")
    parser.add_argument("--auth-guide", action="store_true", help="Print OAuth2 setup instructions and exit")
    args = parser.parse_args()

    if args.auth_guide:
        print_auth_guide()
        return 0
    if not args.drop:
        parser.error("--drop is required unless --auth-guide is passed")

    execute = bool(args.execute and not args.dry_run)
    catalog = json.loads(args.catalog.read_text(encoding="utf-8"))
    drops = catalog["drops"]
    selected = drops if args.drop == "all" else [d for d in drops if d["slug"] == args.drop]
    if not selected:
        print(f"Unknown drop '{args.drop}'", file=sys.stderr)
        return 1

    for drop in selected:
        res = publish_drop(
            drop=drop,
            out_root=args.out_dir,
            execute=execute,
            publish=args.publish,
            replace_files=not args.no_replace_files,
            thing_id_override=args.thing_id,
        )
        print(json.dumps(res, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
