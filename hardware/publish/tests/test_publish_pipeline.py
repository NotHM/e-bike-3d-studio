#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = [
#     "httpx>=0.27.0",
#     "manifold3d>=3.0.0",
#     "networkx>=3.0",
#     "numpy>=1.24.0",
#     "scipy>=1.10.0",
#     "trimesh>=4.0.0",
# ]
# ///
"""
Offline unit & integration test suite for the Thingiverse & Patreon publishing pipeline.

Verifies:
1. flatten_scad.py on all 7 ebike_scad/examples/customizer_*.scad files + isolated Manifold compile
2. build_release_pack.py end-to-end on ebike-calibration-coupon (STL, 3MF, PNGs, Patron ZIP, checksums, white-label)
3. publish_thingiverse.py via httpx.MockTransport:
   - --dry-run sends 0 HTTP requests
   - exact 3-step upload (POST /things/{id}/files -> S3 POST exact field order & NO Authorization header -> POST /finalize WITH Authorization)
   - idempotent POST create vs PATCH update + --replace-files deletion
   - draft default vs --publish
   - HTTP 429 / 503 exponential backoff retry
4. publish_patreon.py HTML/Markdown Creator Kit & Thingiverse cross-link injection
5. sync_patreon_supporters.py via httpx.MockTransport (pagination, active_patron filtering, zero PII, README milestone update)
"""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

import httpx

TESTS_DIR = Path(__file__).resolve().parent
PUBLISH_DIR = TESTS_DIR.parent
REPO_ROOT = PUBLISH_DIR.parents[1]
EXAMPLES_DIR = REPO_ROOT / "hardware" / "scad" / "ebike_scad" / "examples"
RELEASES_JSON = PUBLISH_DIR / "releases.json"

sys.path.insert(0, str(PUBLISH_DIR))
from build_release_pack import build_drop  # noqa: E402
from flatten_scad import BANNED_BRAND_RE, flatten_scad, verify_standalone_compile  # noqa: E402
from publish_patreon import generate_patreon_kit  # noqa: E402
from publish_thingiverse import ThingiverseClient, publish_drop  # noqa: E402
from sync_patreon_supporters import END_MARKER, START_MARKER, sync_supporters  # noqa: E402


class TestScadFlattener(unittest.TestCase):
    def test_flatten_all_seven_customizer_examples_standalone_manifold(self) -> None:
        examples = sorted(EXAMPLES_DIR.glob("customizer_*.scad"))
        self.assertEqual(len(examples), 7, f"Expected 7 customizer examples, found {examples}")

        with tempfile.TemporaryDirectory(prefix="ebike_test_flat_") as td:
            out_dir = Path(td)
            for ex in examples:
                with self.subTest(example=ex.name):
                    flat_out = out_dir / f"{ex.stem}_flat.scad"
                    stats = flatten_scad(ex, flat_out)
                    self.assertGreaterEqual(int(stats["inlined_files"]), 15)
                    self.assertGreater(int(stats["param_lines"]), 2)

                    text = flat_out.read_text(encoding="utf-8")
                    # Customizer tab must precede /* [Hidden] */
                    tab_idx = text.find("/* [")
                    hidden_idx = text.find("/* [Hidden] */")
                    self.assertNotEqual(tab_idx, -1)
                    self.assertNotEqual(hidden_idx, -1)
                    self.assertLess(tab_idx, hidden_idx)
                    # Zero leftover include/use directives
                    for line in text.splitlines():
                        self.assertFalse(
                            line.lstrip().startswith(("include <", "use <")),
                            f"Leftover include/use in {ex.name}: {line}",
                        )
                    self.assertEqual(BANNED_BRAND_RE.findall(text), [])

                    ok, log = verify_standalone_compile(flat_out)
                    self.assertTrue(ok, f"Standalone Manifold compile failed for {ex.name}:\n{log}")


class TestBuildAndPublishPipeline(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.tmp = tempfile.TemporaryDirectory(prefix="ebike_test_pack_")
        cls.out_root = Path(cls.tmp.name)
        cls.catalog = json.loads(RELEASES_JSON.read_text(encoding="utf-8"))
        cls.coupon_drop = next(d for d in cls.catalog["drops"] if d["slug"] == "ebike-calibration-coupon")
        cls.manifest = build_drop(cls.catalog, cls.coupon_drop, cls.out_root)

    @classmethod
    def tearDownClass(cls) -> None:
        cls.tmp.cleanup()

    def test_release_pack_outputs_and_zip(self) -> None:
        drop_dir = self.out_root / "ebike-calibration-coupon-v1.0.0"
        tv_dir = drop_dir / "thingiverse"
        pt_dir = drop_dir / "patreon"

        for expected in (
            "test_coupon_print.stl",
            "test_coupon_print.3mf",
            "drivetrain_customizer_flat.scad",
            "hero.png",
            "cover_16x9.png",
            "description.md",
            "instructions.md",
            "SHA256SUMS.txt",
        ):
            self.assertTrue((tv_dir / expected).is_file(), f"Missing Thingiverse file {expected}")
            self.assertGreater((tv_dir / expected).stat().st_size, 100)

        # Verify all STL stats passed watertight + print checks
        self.assertGreaterEqual(len(self.manifest["mesh_stats"]), 3)
        for st in self.manifest["mesh_stats"]:
            self.assertTrue(st["watertight"])
            self.assertTrue(st["pass"])
            self.assertTrue(st["pass_print"])

        zip_path = pt_dir / "ebike-calibration-coupon-v1.0.0-patron.zip"
        self.assertTrue(zip_path.is_file())
        with zipfile.ZipFile(zip_path, "r") as zf:
            names = set(zf.namelist())
            self.assertIn("public_parts/test_coupon_print.stl", names)
            self.assertIn("public_parts/test_coupon_print.3mf", names)
            self.assertIn("patron_extras/sprocket_16t_print.stl", names)
            self.assertIn("patron_extras/sprocket_44t_print.3mf", names)
            self.assertIn("BOM.csv", names)
            self.assertIn("PRINT_SETTINGS.md", names)
            self.assertIn("renders/cover_16x9.png", names)

    def test_thingiverse_dry_run_makes_zero_http_calls(self) -> None:
        calls: list[str] = []

        def fail_handler(request: httpx.Request) -> httpx.Response:
            calls.append(f"{request.method} {request.url}")
            raise AssertionError("Dry run must never invoke HTTP!")

        client = httpx.Client(transport=httpx.MockTransport(fail_handler))
        tv_client = ThingiverseClient("secret-token", client=client, storage_client=client, sleep_fn=lambda _: None)
        plan = publish_drop(self.coupon_drop, self.out_root, execute=False, tv_client=tv_client)
        self.assertTrue(plan["dry_run"])
        self.assertEqual(calls, [])
        self.assertGreaterEqual(len(plan["files"]), 4)

    def test_thingiverse_3step_upload_draft_publish_and_retry(self) -> None:
        api_calls: list[tuple[str, str, str | None]] = []
        s3_calls: list[tuple[str, str | None, bytes]] = []
        retry_counter = {"create": 0, "s3": 0}
        file_seq = {"n": 100}

        def api_handler(request: httpx.Request) -> httpx.Response:
            auth = request.headers.get("Authorization")
            api_calls.append((request.method, str(request.url), auth))
            assert auth == "Bearer test-secret-token", f"Expected Bearer auth on API call, got {auth}"

            path = request.url.path
            if request.method == "POST" and path == "/things":
                retry_counter["create"] += 1
                if retry_counter["create"] == 1:
                    return httpx.Response(429, headers={"Retry-After": "0"}, json={"error": "rate_limit"})
                return httpx.Response(200, json={"id": 987654, "url": "https://www.thingiverse.com/thing:987654"})

            if request.method == "PATCH" and path == "/things/987654":
                return httpx.Response(200, json={"id": 987654})

            if request.method == "GET" and path == "/things/987654/files":
                return httpx.Response(200, json=[{"id": 55, "name": "test_coupon_print.stl"}])

            if request.method == "DELETE" and path == "/things/987654/files/55":
                return httpx.Response(200, json={"ok": True})

            if request.method == "POST" and path == "/things/987654/files":
                file_seq["n"] += 1
                fid = file_seq["n"]
                body = json.loads(request.content.decode("utf-8"))
                return httpx.Response(
                    200,
                    json={
                        "id": fid,
                        "action": "https://storage.example.test/upload-bucket",
                        "fields": {
                            "AWSAccessKeyId": "AKIA_TEST",
                            "key": f"uploads/{fid}/{body['filename']}",
                            "policy": "BASE64_POLICY",
                            "signature": "SIG_123",
                            "success_action_redirect": f"https://api.thingiverse.com/files/{fid}/finalize",
                        },
                    },
                )

            if request.method == "POST" and path.startswith("/files/") and path.endswith("/finalize"):
                return httpx.Response(200, json={"finalized": True})

            if request.method == "POST" and path == "/things/987654/publish":
                return httpx.Response(200, json={"id": 987654, "is_published": 1})

            raise AssertionError(f"Unexpected API request: {request.method} {request.url}")

        def storage_handler(request: httpx.Request) -> httpx.Response:
            auth = request.headers.get("Authorization")
            s3_calls.append((str(request.url), auth, request.content))
            # Crucial Thingiverse rule: S3 storage POST MUST NOT send Thingiverse Authorization header!
            assert auth is None, f"S3 upload leaked Authorization header: {auth}"
            retry_counter["s3"] += 1
            if retry_counter["s3"] == 1:
                return httpx.Response(503, text="transient storage error")
            # Confirm policy fields appear in exact order before file payload
            raw = request.content.decode("latin1")
            idx_key = raw.find('name="AWSAccessKeyId"')
            idx_policy = raw.find('name="policy"')
            idx_sig = raw.find('name="signature"')
            idx_file = raw.find('name="file"')
            assert 0 <= idx_key < idx_policy < idx_sig < idx_file, "S3 multipart field order broken!"
            return httpx.Response(204)

        api_client = httpx.Client(transport=httpx.MockTransport(api_handler))
        storage_client = httpx.Client(transport=httpx.MockTransport(storage_handler))
        sleeps: list[float] = []
        tv = ThingiverseClient(
            "test-secret-token",
            client=api_client,
            storage_client=storage_client,
            sleep_fn=sleeps.append,
        )

        # 1) Create draft (publish=False -> must NOT call /publish)
        res_draft = publish_drop(self.coupon_drop, self.out_root, execute=True, publish=False, tv_client=tv)
        self.assertFalse(res_draft["dry_run"])
        self.assertEqual(res_draft["thing_id"], 987654)
        self.assertFalse(res_draft["published"])
        self.assertFalse(any(u.endswith("/publish") for _, u, _ in api_calls))
        # Retries triggered for both 429 and 503
        self.assertGreaterEqual(len(sleeps), 2)

        # 2) Update existing Thing with replace_files=True and publish=True
        res_pub = publish_drop(
            self.coupon_drop,
            self.out_root,
            execute=True,
            publish=True,
            replace_files=True,
            thing_id_override=987654,
            tv_client=tv,
        )
        self.assertTrue(res_pub["published"])
        self.assertTrue(any(m == "PATCH" and u.endswith("/things/987654") for m, u, _ in api_calls))
        self.assertTrue(any(m == "DELETE" and u.endswith("/things/987654/files/55") for m, u, _ in api_calls))
        self.assertTrue(any(m == "POST" and u.endswith("/things/987654/publish") for m, u, _ in api_calls))

        # 3) Verify Patreon kit automatically injects the Thingiverse public_url!
        kit = generate_patreon_kit(self.catalog, self.coupon_drop, self.out_root)
        self.assertEqual(kit["thingiverse_url"], "https://www.thingiverse.com/thing:987654")
        md_text = Path(str(kit["post_markdown"])).read_text(encoding="utf-8")
        html_text = Path(str(kit["post_html"])).read_text(encoding="utf-8")
        self.assertIn("https://www.thingiverse.com/thing:987654", md_text)
        self.assertIn("https://www.thingiverse.com/thing:987654", html_text)
        self.assertIn("ebike-calibration-coupon-v1.0.0-patron.zip", html_text)
        self.assertEqual(BANNED_BRAND_RE.findall(md_text), [])
        self.assertEqual(BANNED_BRAND_RE.findall(html_text), [])


class TestPatreonApiV2Sync(unittest.TestCase):
    def test_pagination_active_filter_zero_pii_and_readme_update(self) -> None:
        def patreon_handler(request: httpx.Request) -> httpx.Response:
            assert request.headers.get("Authorization") == "Bearer patreon-ro-token"
            url = str(request.url)
            if "/campaigns/424242/members" in url:
                if "cursor=page2" in url:
                    return httpx.Response(
                        200,
                        json={
                            "data": [
                                {
                                    "id": "m3",
                                    "attributes": {
                                        "full_name": "Alex Workshop",
                                        "email": "secret-alex@example.com",
                                        "patron_status": "active_patron",
                                        "currently_entitled_amount_cents": 2500,
                                    },
                                },
                                {
                                    "id": "m4",
                                    "attributes": {
                                        "full_name": "user@private.org",
                                        "patron_status": "active_patron",
                                        "currently_entitled_amount_cents": 500,
                                    },
                                },
                            ],
                            "links": {},
                        },
                    )
                return httpx.Response(
                    200,
                    json={
                        "data": [
                            {
                                "id": "m1",
                                "attributes": {
                                    "full_name": "Sam Hardware",
                                    "email": "sam@example.com",
                                    "patron_status": "active_patron",
                                    "currently_entitled_amount_cents": 10000,
                                },
                            },
                            {
                                "id": "m2",
                                "attributes": {
                                    "full_name": "Former Patron",
                                    "patron_status": "former_patron",
                                    "currently_entitled_amount_cents": 5000,
                                },
                            },
                        ],
                        "links": {"next": "https://www.patreon.com/api/oauth2/v2/campaigns/424242/members?cursor=page2"},
                    },
                )
            if "/campaigns/424242" in url:
                return httpx.Response(
                    200,
                    json={
                        "data": {
                            "id": "424242",
                            "attributes": {
                                "patron_count": 3,
                                "pledge_sum": 13000,
                                "url": "https://www.patreon.com/ebike3dstudio",
                            },
                        }
                    },
                )
            raise AssertionError(f"Unexpected Patreon URL: {url}")

        with tempfile.TemporaryDirectory(prefix="ebike_test_patreon_") as td:
            td_path = Path(td)
            readme = td_path / "README.md"
            backers = td_path / "BACKERS.md"
            readme.write_text(
                f"# Demo\n\n{START_MARKER}\nold\n{END_MARKER}\n\n## Footer\n",
                encoding="utf-8",
            )

            http = httpx.Client(transport=httpx.MockTransport(patreon_handler))
            res = sync_supporters(
                readme_path=readme,
                backers_path=backers,
                access_token="patreon-ro-token",
                campaign_id="424242",
                dry_run=False,
                client=http,
            )
            self.assertEqual(res["patron_count"], 3)
            self.assertEqual(res["pledge_usd"], 130.0)
            self.assertEqual(res["active_named_members"], 3)
            self.assertTrue(res["changed_readme"])
            self.assertTrue(res["changed_backers"])

            backers_text = backers.read_text(encoding="utf-8")
            readme_text = readme.read_text(encoding="utf-8")

            # Active members included in right tiers; former patron & emails strictly excluded!
            self.assertIn("- Sam Hardware", backers_text)
            self.assertIn("- Alex Workshop", backers_text)
            self.assertIn("- Anonymous Supporter", backers_text)
            self.assertNotIn("Former Patron", backers_text)
            self.assertNotIn("secret-alex@example.com", backers_text)
            self.assertNotIn("user@private.org", backers_text)

            # Milestone block updated cleanly while preserving surrounding README content
            self.assertIn("Active Supporters: **3**", readme_text)
            self.assertIn("87%", readme_text)
            self.assertIn("## Footer", readme_text)


if __name__ == "__main__":
    unittest.main(verbosity=2)
