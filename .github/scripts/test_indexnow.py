"""Offline tests only. No live keys, search submissions, or deployment APIs."""

import contextlib
import io
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import indexnow as ci

FAKE = "sample-proof-123"
ROOT = ci.ORIGIN + "/"
PAGES = [ROOT, ROOT + "help/"]


def xml(pages):
    entries = "".join(f"<url><loc>{p}</loc></url>" for p in pages)
    return f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{entries}</urlset>'.encode()


class Notifications(unittest.TestCase):
    def setUp(self):
        # Protect against accidental real requests even on a regression.
        self.enterContext(
            patch("indexnow.build_opener", side_effect=AssertionError("No network"))
        )
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.dist = self.root / "dist"
        self.dist.mkdir()
        (self.root / "scripts").mkdir()
        self.legacy = self.root / "scripts/submit-indexing.py"
        self.legacy.write_text(
            f'KEY = "{FAKE}"\nraise AssertionError("Never execute this file")\n'
        )
        (self.dist / (FAKE + ".txt")).write_text(FAKE + "\n")
        (self.dist / "sitemap.xml").write_bytes(xml(PAGES))
        for url in PAGES:
            directory = self.dist / url.removeprefix(ROOT)
            directory.mkdir(exist_ok=True)
            (directory / "index.html").write_text(
                f'<head><link href="{url}" rel="canonical"></head>'
            )
        self.sitemap = [(200, xml(PAGES), None)]
        self.key = [(200, FAKE.encode(), None)]
        self.replies = [(200, b"", None)]
        self.posts = []
        self.waits = []
        self.log = self.enterContext(contextlib.redirect_stdout(io.StringIO()))

    def fake(self, url, body):
        if url == ci.SITEMAP:
            self.assertIsNone(body)
            return self.sitemap.pop(0)
        if url == ROOT + FAKE + ".txt":
            self.assertIsNone(body)
            return self.key.pop(0)
        self.assertEqual(url, "https://www.bing.com/indexnow")
        self.posts.append(json.loads(body))
        return self.replies.pop(0)

    def deploy(self):
        ci.run(self.root, "", self.fake, self.waits.append)

    def test_deduplicates_in_live_order_and_does_not_log_the_key(self):
        self.sitemap = [(200, xml([PAGES[1], ROOT, ROOT]), None)]
        self.deploy()
        self.assertEqual(
            self.posts,
            [
                {
                    "host": "zeropdf.cv",
                    "key": FAKE,
                    "keyLocation": ROOT + FAKE + ".txt",
                    "urlList": PAGES[::-1],
                }
            ],
        )
        self.assertNotIn(FAKE, self.log.getvalue())
        self.assertIn("HTTP 200", self.log.getvalue())

    def test_pending_is_not_retried(self):
        self.replies = [(202, b"", None)]
        self.deploy()
        self.assertIn("pending", self.log.getvalue())
        self.assertFalse(self.waits)

    def test_invalid_or_out_of_scope_url_rejected(self):
        for bad in [
            "https://other.invalid/",
            "http://zeropdf.cv/",
            "https://zeropdf.cv.other.invalid/",
            ROOT + "../",
            ROOT + "x/?ref=demo",
            ROOT + "#x",
            ROOT + "index.html",
            ROOT + "%2e%2e/",
            ROOT + "/hidden/",
            "https://user@zeropdf.cv/",
        ]:
            with self.subTest(url=bad), self.assertRaises(ci.Stop):
                ci.urls(xml([ROOT, bad]))

    def test_malformed_empty_or_unsupported_xml(self):
        for doc in (
            b"",
            b"<html></html>",
            xml([]),
            xml([ROOT])[:-3],
            b"<!DOCTYPE yes>" + xml([ROOT]),
            xml([ROOT]).replace(b"loc>", b"bad>"),
        ):
            with self.subTest(doc=doc[:10]), self.assertRaises(ci.Stop):
                ci.urls(doc)

    def test_noindex_page_fails_before_submission(self):
        (self.dist / "index.html").write_text(
            f'<meta name="robots" content="noindex"><link href="{ROOT}" rel="canonical">'
        )
        with self.assertRaises(ci.Stop):
            self.deploy()
        self.assertFalse(self.posts)

    def test_canonical_mismatch_fails_before_submission(self):
        (self.dist / "index.html").write_text(
            '<link rel="canonical" href="https://other.invalid/">'
        )
        with self.assertRaises(ci.Stop):
            self.deploy()
        self.assertFalse(self.posts)

    def test_missing_proof_and_bad_override_fail_closed(self):
        for value in ["bad", "../bad.txt", "unmatched-override"]:
            with self.subTest(proof=value), self.assertRaises(ci.Stop):
                ci.proof(self.root, value)
        self.legacy.write_text("KEY = some_function()")
        with self.assertRaises(ci.Stop):
            ci.proof(self.root, "")
        self.assertEqual(ci.proof(self.root, FAKE), FAKE)

    def test_propagation_then_matching_document(self):
        self.sitemap = [(404, b"", None), (200, xml([ROOT]), None), *self.sitemap]
        self.key.insert(0, (200, b"old proof", None))
        self.deploy()
        self.assertEqual(self.waits, [10, 30, 10])
        self.assertEqual(len(self.posts), 1)

    def test_stale_sitemap_never_posts(self):
        self.sitemap = [(200, xml([ROOT]), None)] * 3
        with self.assertRaises(ci.Stop):
            self.deploy()
        self.assertEqual(self.waits, [10, 30])
        self.assertFalse(self.posts)

    def test_stale_proof_never_posts(self):
        self.key = [(200, b"wrong", None)] * 3
        with self.assertRaises(ci.Stop):
            self.deploy()
        self.assertFalse(self.posts)

    def test_retry_after_and_transient_server_failure(self):
        self.replies = [(429, b"ignored", "20"), (503, b"", None), (200, b"", None)]
        self.deploy()
        self.assertEqual(self.waits, [20, 30])
        self.assertEqual(len(self.posts), 3)

    def test_do_not_retry_early_on_long_retry_after(self):
        self.replies = [(429, b"ignored", "900")]
        with self.assertRaises(ci.Stop):
            self.deploy()
        self.assertFalse(self.waits)
        self.assertEqual(len(self.posts), 1)

    def test_do_not_retry_terminal_http_status_or_log_response(self):
        for status in (301, 400, 403, 422):
            with self.subTest(status=status), self.assertRaises(ci.Stop) as error:
                self.sitemap = [(200, xml(PAGES), None)]
                self.key = [(200, FAKE.encode(), None)]
                self.replies = [(status, FAKE.encode(), None)]
                self.deploy()
            self.assertNotIn(FAKE, str(error.exception))
        self.assertFalse(self.waits)

    def test_10001_urls_batched_once_each(self):
        urls = [ROOT + f"p{n}/" for n in range(10001)]
        self.sitemap = [(200, xml(urls), None)]
        self.replies = [(200, b"", None), (202, b"", None)]
        with patch.object(ci, "built_urls", return_value=urls):
            self.deploy()
        self.assertEqual([len(p["urlList"]) for p in self.posts], [10000, 1])
        self.assertEqual(self.posts[0]["urlList"] + self.posts[1]["urlList"], urls)

    def test_ambiguous_post_timeout_not_retried(self):
        with patch.object(ci, "build_opener") as opener:
            opener.return_value.open.side_effect = TimeoutError()
            with self.assertRaises(ci.Stop):
                ci.http(ci.BING, b"{}")
            self.assertEqual(opener.return_value.open.call_count, 1)

    def test_event_gate_and_offline_default(self):
        self.enterContext(contextlib.redirect_stderr(io.StringIO()))
        for event, ref, expected in [
            ("push", "refs/heads/main", 0),
            ("push", "refs/heads/other", 2),
            ("workflow_dispatch", "refs/heads/main", 0),
            ("workflow_dispatch", "refs/heads/release", 2),
            ("pull_request", "refs/heads/main", 2),
        ]:
            env = {
                "GITHUB_ACTIONS": "true",
                "GITHUB_EVENT_NAME": event,
                "GITHUB_REF": ref,
            }
            with (
                self.subTest(event=event, ref=ref),
                patch.dict(os.environ, env, clear=True),
                patch.object(ci, "run") as run,
                patch.object(ci.sys, "argv", ["indexnow.py", "--deployed"]),
            ):
                self.assertEqual(ci.main(), expected)
                self.assertEqual(run.called, expected == 0)
        with patch.dict(os.environ, {}, clear=True), patch.object(ci, "run") as run:
            self.assertEqual(ci.main(), 2)
            run.assert_not_called()


if __name__ == "__main__":
    unittest.main()
