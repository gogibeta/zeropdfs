"""Post the verified production sitemap to Bing, never to other endpoints.

Only the post-deployment workflow invokes the network entry point. Local
validation and unit tests do not submit URLs. Python 3, standard library only.
"""

import ast
import json
import os
import re
import sys
import time
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from http.client import HTTPException
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import HTTPRedirectHandler, Request, build_opener
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
HOST = "zeropdf.cv"
ORIGIN = f"https://{HOST}"
SITEMAP = f"{ORIGIN}/sitemap.xml"
BING = "https://www.bing.com/indexnow"
BATCH_SIZE = 10_000
NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
MAX_XML = 8 * 1024 * 1024
BACKOFF = (10, 30)  # Three attempts per operation, never a per-URL loop.


class Stop(Exception):
    """Only fixed, non-sensitive messages may be logged."""


def proof(root, override):
    key = override.strip()
    if not key:
        # The existing manual indexing tool also posts to another engine.
        # Read its one configured public proof literal; never import or run it.
        source = (root / "scripts/submit-indexing.py").read_text(encoding="utf-8")
        values = [
            node.value.value
            for node in ast.parse(source).body
            if isinstance(node, ast.Assign)
            and len(node.targets) == 1
            and isinstance(node.targets[0], ast.Name)
            and node.targets[0].id == "KEY"
            and isinstance(node.value, ast.Constant)
            and isinstance(node.value.value, str)
        ]
        if len(values) != 1:
            raise Stop(
                "Configure INDEXNOW_KEY or restore the existing public proof literal."
            )
        key = values[0]
    if not re.fullmatch(r"[a-zA-Z0-9-]{8,128}", key):
        raise Stop("Invalid IndexNow proof format.")
    path = root / "dist" / (key + ".txt")
    if not path.is_file() or path.read_bytes().strip() != key.encode("ascii"):
        raise Stop("IndexNow proof is missing or incorrect in the build.")
    return key


def urls(xml):
    if len(xml) > MAX_XML or b"<!" in xml:
        raise Stop("Sitemap is oversized or contains unsupported declarations.")
    try:
        tree = ET.fromstring(xml.decode("utf-8-sig"))
    except (ET.ParseError, UnicodeError) as exc:
        raise Stop("Sitemap is not valid UTF-8 XML.") from exc
    if tree.tag != NS + "urlset" or not len(tree):
        raise Stop("Expected a nonempty sitemap urlset.")
    unique = {}
    for entry in tree:
        locations = entry.findall(NS + "loc")
        if entry.tag != NS + "url" or len(locations) != 1 or len(locations[0]):
            raise Stop("Each sitemap entry must have a single URL.")
        url = (locations[0].text or "").strip()
        # ZeroPDF uses slash-terminated canonical routes, not query aliases,
        # fragments, arbitrary hosts, redirects, or files in the public root.
        if not re.fullmatch(r"https://zeropdf[.]cv/(?:[A-Za-z0-9_-]+/)*", url):
            raise Stop("Sitemap contains an unexpected origin or non-canonical path.")
        unique[url] = None
    return list(unique)


class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonicals = []
        self.noindex = False

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if tag == "link" and attr.get("rel") == "canonical":
            self.canonicals.append(attr.get("href"))
        if tag == "meta" and attr.get("name") in ("robots", "bingbot"):
            self.noindex |= bool(
                re.search(r"\b(noindex|none)\b", attr.get("content") or "", re.I)
            )


def built_urls(root):
    dist = root / "dist"
    pages = urls((dist / "sitemap.xml").read_bytes())
    for url in pages:
        path = dist / url.removeprefix(ORIGIN + "/") / "index.html"
        head = Head()
        head.feed(path.read_text(encoding="utf-8").partition("</head>")[0])
        if head.noindex or head.canonicals != [url]:
            raise Stop("A sitemap page is noindex or does not self-canonicalize.")
    return pages


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def http(url, payload):
    # No credentials in logs, no redirects with a proof or a POST body.
    headers = {"Cache-Control": "no-cache", "User-Agent": "ZeroPDF-IndexNow/1"}
    if payload is not None:
        headers["Content-Type"] = "application/json; charset=utf-8"
    request = Request(url, data=payload, headers=headers)
    try:
        with build_opener(NoRedirect).open(request, timeout=20) as response:
            data = response.read(MAX_XML + 1) if payload is None else b""
            return response.status, data, response.headers.get("Retry-After")
    except HTTPError as exc:
        exc.close()
        return exc.code, b"", exc.headers.get("Retry-After")
    except (HTTPException, OSError):
        # A lost POST response is ambiguous: avoid duplicating a received batch.
        if payload is not None:
            raise Stop(
                "Bing response unavailable. Check submission history before retrying."
            ) from None
        return 0, b"", None


def delay(value, minimum):
    if not value:
        return minimum
    try:
        seconds = (
            int(value)
            if value.isdecimal()
            else int(parsedate_to_datetime(value).timestamp() - time.time()) + 1
        )
    except (ValueError, TypeError, OverflowError):
        raise Stop("Invalid Retry-After. Retry the workflow later.") from None
    if seconds > 60:
        raise Stop("Retry-After exceeds the retry budget. Retry the workflow later.")
    return max(minimum, seconds)


def run(root, override, transport, sleep):
    key = proof(root, override)
    local = built_urls(root)
    key_url = f"{ORIGIN}/{key}.txt"

    def request(label, url, payload=None):
        for attempt in range(len(BACKOFF) + 1):
            status, data, after = transport(url, payload)
            retry = status == 429 or 500 <= status < 600
            if payload is not None:
                if status in (200, 202):
                    return status
            elif status == 200:
                if url == SITEMAP:
                    live = urls(data)
                    if set(live) == set(local):
                        return live
                elif data.strip() == key.encode("ascii"):
                    return True
                retry = True  # old deploy still visible
            elif status in (0, 404):
                retry = True
            if not retry or attempt == len(BACKOFF):
                if status == 200:
                    raise Stop(f"{label}: deployed data did not match the build.")
                raise Stop(f"{label} failed (status {status}).")
            seconds = delay(after, BACKOFF[attempt])
            print(f"{label}: retry in {seconds}s.")
            sleep(seconds)

    live = request("Sitemap preflight", SITEMAP)
    request("Proof preflight", key_url)
    for offset in range(0, len(live), BATCH_SIZE):
        batch = live[offset : offset + BATCH_SIZE]
        payload = json.dumps(
            {
                "host": HOST,
                "key": key,
                "keyLocation": key_url,
                "urlList": batch,
            }
        ).encode("utf-8")
        status = request("IndexNow", BING, payload)
        detail = "accepted; key validation pending" if status == 202 else "received"
        print(f"Bing IndexNow HTTP {status}: {len(batch)} URLs {detail}.")
    print(f"Submitted {len(live)} canonical URLs. Receipt does not guarantee indexing.")


def main():
    # The workflow keeps manual review-branch runs away from production.
    # Require the same ref here as a second guard before any network request.
    event = os.getenv("GITHUB_EVENT_NAME")
    production = os.getenv("GITHUB_REF") == "refs/heads/main" and event in (
        "push",
        "workflow_dispatch",
    )
    if (
        sys.argv[1:] != ["--deployed"]
        or os.getenv("GITHUB_ACTIONS") != "true"
        or not production
    ):
        print("IndexNow runs only after a production deployment.", file=sys.stderr)
        return 2
    try:
        run(ROOT, os.getenv("INDEXNOW_KEY", ""), http, time.sleep)
    except Stop as exc:
        print(f"IndexNow: {exc}", file=sys.stderr)
        return 1
    except (OSError, SyntaxError, ValueError):
        print(
            "IndexNow: check the local sitemap, public proof and build files.",
            file=sys.stderr,
        )
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
