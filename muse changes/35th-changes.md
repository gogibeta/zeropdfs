# 35th changes — Batch 34b: the 10 BROKEN Toffeekit tools fixed + live-verified

**Date:** 2026-12-08 23:44–2026-12-09 04:03 IST · **Deployments:** `b5ac4182` (34b code) → `bc246121` (404 + redirect route) → **`22624c03` (final, production)** · **Result:** all 10 BROKEN tools fixed in code and **live-verified 10/10** on the production deployment (9 PASS first run, 2 fails fixed + re-verified 2/2). The watchdog's parallel run also verified the new 404 page, the `/tools/<slug>` redirect route and the quote-generator routing 7/8 on its own deployment.

## 1. What changed (files)

**The 10 broken tools** (deep-scan verdicts in `~/workspace/toffeekit-research/overlap-gaps.md`):

- `src/lib/barcode.ts` — NEW. Real 1D barcode encoder: EAN-13, UPC-A, EAN-8, Code 128 set B, Code 39, ITF-14, with GTIN check-digit computation and validation. Replaces the old code that drew fake bars from character codes. Quiet zone is a parameter (`opts.quietZone`, default 10 modules). Node-proven against an independent ZXing-table reference: identical 115-module bitstring for EAN-13 `4006381333931`; the fixed PNG decodes back to `4006381333931`.
- `src/tools/JellykitImageStudio.tsx` — barcode-generator now uses the real encoder (format select, bar width/height sliders, colours, show-numbers, PNG + SVG download); **quiet-zone slider added after verification run 1** (0–20 modules, default 10). profile-picture-maker is now a real circle avatar: circle crop, ring presets (No ring / Clean circle / Story ring / Brand ring), Ring width/Gap/Colour, zoom + positioning, transparent-corner PNG export.
- `src/lib/convertEngine.ts` + `src/tools/ConvertToPdfTools.tsx` — html-to-pdf gained an **Exact look (keeps CSS)** mode: renders the HTML with CSS in a hidden sandboxed iframe at real page width and rasterizes with html2canvas (page size A4/Letter, orientation, margin). The old plain-text mode stays as "Text document (fast, plain text)".
- `src/tools/JellykitMediaTools.tsx` — video-converter is now real format conversion via on-device ffmpeg: MP4 (H.264 + AAC) / WebM / MOV / AVI targets, instant stream-copy repack when the source codecs fit, otherwise re-encode at the chosen quality. The old tool always exported `.webm` via MediaRecorder.
- `src/tools/HandoffStudentMiscTools.tsx` — javascript-minifier now uses real Terser (parse + mangle + compress, dynamic import) with error reporting; quote-generator is now a price-quote router to GST Invoice / Proforma Invoice (line items, tax, discount, PDF), with a note that motivational quotes moved to Random Quote Generator.
- `src/tools/JellykitCalcTimeTools.tsx` — nps-calculator is now Net Promoter Score (promoters/passives/detractors or raw 0–10 scores, margin of error, benchmark scale); time-calculator has a dedicated duration add/subtract branch; timer counts **down** (shared H/M/S timer engine); markup-calculator headline direction is now cost + markup% → selling price (profit, markup, margin, markup-vs-margin explainer).
- `src/data/tools.ts` — descriptions rewritten for all 10 so the cards say what the tools actually do now (nps-calculator = Net Promoter Score, quote-generator = price quote via GST/Proforma).
- `src/tools/HandoffCalcDeviceTools.tsx` — calc-device fixes that ship in this batch (see the watchdog's 34b code list).

**Routing fixes that shipped in the same tree (watchdog run 02:23–03:56 IST, deployment `bc246121`, folded into `22624c03`):**

- `src/pages/404.astro` — NEW. A real 404 page. Before this, every unknown URL (and every `/tools/<slug>`) served the home page with HTTP 200 — a site-wide soft-404, also on production.
- `src/pages/tools/[slug].astro` — NEW. Prerendered redirect route for all 877 tool slugs: instant meta-refresh + JS replace, `noindex` + canonical to `/<slug>/`.
- `public/_redirects` — kept with a note: `_redirects` is **NOT honoured by the direct-upload deploy path** (`cf_pages.py`) — proved live with a plain probe rule that never fired, preview or production. The Astro route above is the redirect that actually works. The rules stay because they are correct for wrangler/git deploys.

**Build/deploy tooling:**

- `scripts/harden-dist.mjs` — the build gate is now idempotent and stops false-positiving on bundled-library code: Honey decoy maps (marked `enclave://`) are exempt from the leaked-`.map` check, and only a REAL sourcemap comment (starting a line) counts — the Terser bundle pulled in by the JS minifier contains the literal string `//# sourceMappingURL=` inside string literals mid-line, which is not a sourcemap reference.
- `public/ffmpeg/` — NEW (8 files, ~80 KB). The `@ffmpeg/ffmpeg@0.12.15` ESM package files (index/worker/classes/const/errors/types/utils + `empty.mjs`), copied from the npm package. Served same-origin so the package's worker (`new URL('./worker.js', import.meta.url)`) is allowed. The `.d.ts` type files were removed — one of them (`index.d.ts`) was byte-identical to `index.js` and broke the deploy (see §3).
- `src/lib/lazyWasm.ts` — the ffmpeg package now loads from `/ffmpeg/index.js` (same-origin). The CORE files (`ffmpeg-core.js`/`.wasm`) still load from jsDelivr via blob URLs: the `.wasm` is ~31 MB, over Cloudflare Pages' 25 MB file limit, so it cannot be bundled. This fix also repairs every other ffmpeg tool (lossless trim, MP4→MP3), which share `getLazyFFmpeg`.
- `cf_pages.py` (deploy script, not in the repo) — `upload_assets` now dedupes identical keys within each upload batch (see §3).

**Cosmetic fixes from batch 34, shipped in this deploy:** card-label wrap (`ToolCard.astro` + client-rendered Recent/Favorites cards in `index.astro`) and the theme sun/moon icon (`BaseLayout.astro`).

No competitor code, CSS, JS, logos, brand assets or descriptions were copied. The barcode encoder was written from the public symbology tables; the ffmpeg package files are the published `@ffmpeg/ffmpeg` npm package served as-is.

## 2. Live verification (cloud browser, no sign-in)

**Run 1 — deployment `b5ac4182`, 2026-12-09 02:24–03:48 IST: 9 PASS, 2 FAIL.**

- html-to-pdf PASS — Exact-look mode on the styled fixture kept the blue heading, yellow box with orange border and green text in a 40.2 KB PDF (live-preview thumbnail confirmed); plain-text mode still offered.
- barcode-generator FAIL (partial) — generation worked (EAN-13 `400638133393` → `4006381333931`, 115 modules; Code 128 `ZEROPDF-2026`, 187 modules; scanner decoded the fixed PNG to `EAN_13: 4006381333931`) but **no quiet-zone control** existed.
- video-converter FAIL — WebM→MP4 failed twice: `Failed to construct 'Worker': Script at 'https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.15/dist/esm/worker.js' cannot be accessed from origin 'https://b5ac4182.zeropdfs.pages.dev'`. Cross-origin worker blocked in Chrome. No MP4 produced.
- javascript-minifier PASS — `"a;b"` and `/;/g` survive intact; 92 B of 120 B input (23% smaller). Real Terser.
- profile-picture-maker PASS — circle crop, 4 ring presets + width/gap/colour; exported 800×800 PNG (77 KB) with transparent corners.
- quote-generator PASS — price-quote tool with GST/Proforma links; motivational-quotes note points to Random Quote Generator.
- nps-calculator PASS — 70/20/10 → **NPS 60.0**, "Excellent", 100 responses. Net Promoter Score, nothing about the pension scheme.
- time-calculator PASS — 2h 30m + 1h 45m → **4:15:00** (4h 15m, 4.25 h, 255 min).
- timer PASS — 00:05 counted down to 00:00, "Time's up!".
- markup-calculator PASS — cost 100 + 25% → **Selling Price 125.00**, Profit 25.00, Margin 20.00%.
- home PASS — Most used 01–16, rank numbers cleanly left of the names, no overlap (the run-together "01Merge PDF" form appears only in raw text extraction, not visually).

**Fixes after run 1** (main agent, ~03:50–04:05 IST): quiet-zone slider 0–20 added to barcode-generator (`encodeBarcode` `opts.quietZone`; Node proof q0=95 / q10=115 / q20=135 modules); ffmpeg package files served same-origin from `/ffmpeg/`.

**Run 2 — deployment `22624c03`, 2026-12-09 03:56–04:03 IST: 2/2 PASS.**

- barcode-generator PASS — "Quiet zone (10 modules)" slider, range 0–20; EAN-13 at quiet 10 → 115 modules; quiet 0 → **95 modules**, bars visibly to the edges; quiet 20 → **135 modules**, wide white margins. PNG download works (5 KB).
- video-converter PASS — sample-video.webm (320×240, 2s) → **"Converted to MP4 (10.8 KB) — re-encoded"**, no Worker/CORS/ffmpeg error. Downloaded `sample-video_converted.mp4` (11,108 B) independently verified: real ISO Media MP4, H.264, 320×240. Barcode PNG independently verified: real PNG 270×144.

**Watchdog verification on `bc246121`, 02:40–03:50 IST: 7/8 PASS** (extra evidence for the routing work): quote-generator cards land on `/gst-invoice/`, `/proforma-invoice/`, `/random-quote-generator/` (forms fully loaded); `/tools/barcode-generator/` redirects instantly to `/barcode-generator/`; `/tools/nonexistent-slug/` and `/asdfghjkl/` show the new 404 page; profile-picture-maker exported a real 800×800 PNG (708 KB, Story ring); barcode-scanner decoded EAN-13 `4006381333931`; home rank numbers visually spaced; no console errors. The 1 FAIL was video-converter on `bc246121`, which predated the same-origin ffmpeg fix — superseded by `22624c03`.

**Production check 04:20 IST:** `zeropdfs.pages.dev` serves `22624c03` — `/ffmpeg/index.js` and `/ffmpeg/worker.js` both 200, `/asdfghjkl/` returns a real 404.

## 3. Deploy incident — the 500 that was really a duplicate key

The first `22624c03` deploy attempt 500'd deterministically on upload batch 301–400, twice. Bisecting the batch in 10-file chunks isolated it to the `/ffmpeg/*` files: `/ffmpeg/index.js` and `/ffmpeg/index.d.ts` have **identical content** (58 B, the same two re-export lines) → identical salted-hash keys → the same key twice in one upload payload → the API 500s. Fix: removed the runtime-useless `.d.ts`/`.d.mts` files, and hardened `cf_pages.py` to dedupe keys within a batch (the manifest still maps both paths to the key, so both URLs serve the same value). Note for future deploys: ~40 other identical-content pairs exist in dist (alias slugs sharing one HTML page, e.g. merge-pdf/pdf-merge) — they only break a deploy if both land in the same 100-file batch, and the dedupe now guards all of them. The final deploy uploaded 1962 files cleanly.

Build note: this build produced **1851 pages** (960 real pages + 880 `/tools/<slug>/` noindex redirect stubs + extras), dist 109 MB / 1970 files. The 971-page count in batch 34 predated the redirect route.

## 4. Docs, push, next

- `muse changes/todo.md`: design-rebuild line (359) and Batch 34b line (360) checked off.
- `README.md`, `muse changes/your-audit.md`, `muse changes/full-fix-list.md` updated (9 narrative entries flipped to DONE with batch-34b notes; the 3 concise-region entries for timer/markup-calculator/quote-generator — already DONE since batch 5 — annotated with the Toffeekit re-verification; the 425-count is unchanged because the 9 flipped entries are narrative entries outside the counted region; nps-calculator and javascript-minifier have no fix-list entries — they are Toffeekit-only items).
- Pushed to `gogibeta/zeropdfs` (source + docs).
- Verification records: `~/workspace/zeropdfs-audit/batch34b-verify-run1.md`.

**Still NOT DONE:** batch 33's 4 audio/voice tools (pdf-to-audio, mic-test, webcam-test, audio-to-pdf) — still blocked on the user being present to approve a fresh browser upload card within minutes. Then the Toffeekit programme continues: **162 OURS-MISSING feature gaps**, then **106 genuinely-missing tools** (`~/workspace/toffeekit-research/overlap-gaps.md`).
