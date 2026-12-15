# Batch 174 — utils.sbs pack part 24: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 32 min (last beat 2026-12-15 20:30 IST,
batch 173), checked 21:02 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 24.

Dedupe by function against our 1298 tools: zip-create / zip-browser /
zip-tool cover ZIP only — no gzip compressor or decompressor existed
(the product-events funnel merely reads a gzipped CSV), no TAR creator
or extractor existed, and no generic file splitter or joiner existed
(csv-splitter / subtitle-splitter split their own formats;
merge-text-files joins text only). Directional pairs are different
tools, so each direction ships as its own page. Six genuinely missing
tools in `src/tools/DevRelTools.tsx` (module `zp-devrel`), all on-device:

- **gzip-compress** — text or a file to a real .gz via CompressionStream,
  live size + percent smaller, base64 preview, download.
- **gzip-decompress** — .gz file or base64 back to the original bytes,
  preview + download; invalid streams called out plainly.
- **create-tar** — two text entries plus optional real files into a
  standard ustar archive (512-byte headers, checksums, end blocks).
- **extract-tar** — lists a .tar or .tar.gz (gunzips first), one download
  per file; ships with a real built-in sample archive.
- **file-splitter** — file or sample text into numbered .part001 pieces
  of a chosen byte size, one download per part.
- **file-joiner** — part files joined in numeric name order back into
  the original; sample parts joined on load.

1304 tools total.

## Proof
- Build exit 0 (2821 pages, sitemap 1450), harden exit 0, bare-name 0
  for every new identifier (GzipCompressTool174 / GzipDecompressTool174 /
  CreateTarTool174 / ExtractTarTool174 / FileSplitterTool174 /
  FileJoinerTool174 / gzipBytes174 / gunzipBytes174 / tarBuild174 /
  tarParse174 / fmtBytes174 / bytesToB64_174 / b64ToBytes174) in the
  built chunks. All 6 pages in dist and sitemap.
- Deployed production c83a56a7; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "Gzip ready — 317 bytes
  compressed to 232 bytes (27% smaller)"; "Gzip opened — 139 bytes
  recovered"; "TAR ready — 2 files, 3.0 KB archive"; "TAR read — 2
  files, 124 bytes total (built-in sample.tar)"; "Split ready — 4 parts
  of up to 64 bytes from 228 bytes"; "Joined — 228 bytes from 2 parts".
- Next: utils.sbs part 25 / devykit / oddsockit dedupe-build.
