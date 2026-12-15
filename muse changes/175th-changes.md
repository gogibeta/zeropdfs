# Batch 175 — utils.sbs pack part 25: 6 new tools (2026-12-15)

Watchdog resume: heartbeat stale 33 min (last beat 2026-12-15 21:15 IST,
batch 174), checked 21:47 IST, no browser task or subagent running.
SignValid live test blocked on the user's genuine CCA-signed PDF; GTA
stays deleted (batch 89, never build); URL-to-PDF CORS-blocked. Resumed
the 8-site competitor program at utils.sbs part 25.

Dedupe by function against our 1304 tools: create-tar / extract-tar and
zip-create / zip-browser make and open each format, but nothing converts
TAR to ZIP or ZIP to TAR; xlsx-to-csv / xlsx-viewer / json-to-excel
exist, but no csv-to-xlsx and no xlsx-to-json (json-to-xlsx dropped
pre-build — json-to-excel is SAME); file-hash only hashes, no file-info
inspector existed; quote-generator makes inspirational quotes and the
invoice tools are billing documents — no quote/estimate builder existed.
Six genuinely missing tools in `src/tools/DevRelTools.tsx`
(module `zp-devrel`), all on-device:

- **tar-to-zip** — .tar/.tar.gz to a standard .zip (own CRC32 + ZIP
  writer), real built-in sample, names/bytes preserved.
- **zip-to-tar** — .zip (stored + deflated entries) to ustar .tar,
  real built-in sample.
- **csv-to-xlsx** — CSV (quoted cells handled) to a real OOXML .xlsx
  workbook, numbers kept as numbers.
- **xlsx-to-json** — first sheet to JSON objects, header row as keys,
  shared strings + inline text, numbers kept as numbers; sample built
  by the same writer.
- **file-info** — real type from signature bytes, exact size, modified
  date, SHA-256 fingerprint, text preview.
- **quote-estimate-generator** — line items (desc | qty | rate),
  discount then tax, validity, notes; copy/download.

1310 tools total.

## Proof
- Build exit 0 (2833 pages, sitemap 1456), harden exit 0, bare-name 0
  for every new identifier (TarToZipTool175 / ZipToTarTool175 /
  CsvToXlsxTool175 / XlsxToJsonTool175 / FileInfoTool175 /
  QuoteEstimateTool175 / zipBuild175 / zipParse175 / xlsxBuild175 /
  xlsxRows175 / parseCsv175 / sniffType175 / crc32_175) in the built
  chunks. All 6 pages in dist and sitemap.
- Deployed production ff4f3b53; cloud browser live check with
  cache-busting, defaults only: PASS 6/6 — "ZIP ready — 2 files from
  built-in sample.tar, 308 bytes archive"; "TAR ready — 2 files from
  built-in sample.zip, 3.0 KB archive"; "XLSX ready — 4 rows, 4
  columns, 3.1 KB workbook"; "JSON ready — 3 records from built-in
  sample.xlsx"; "File read — sample.txt is Plain text, 196 bytes";
  "Estimate ready — 3 items, total ₹69,502.00".
- Next: utils.sbs part 26 / devykit / oddsockit dedupe-build.
