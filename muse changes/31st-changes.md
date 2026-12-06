# 31st changes — Gemini Watermark Remover (new tool, 875th)

2026-12-06 ~23:02–23:50 IST. User: "add this tool to our site" — https://geminiwatermarkremover.io/,
repo https://github.com/GargantuaX/gemini-watermark-remover. Deployment `5b5b8d4d` LIVE, verified.

## What it is

New tool **Gemini Watermark Remover** (`/gemini-watermark-remover/`, category Image & Design,
module `jk-image`). Removes the visible Gemini logo watermark (semi-transparent white logo,
bottom-right corner) from AI-generated images by **reverse alpha blending** — the original
pixels are restored mathematically (`original = (watermarked − α·255) / (1 − α)`), no AI
inpainting, no blur. Only the visible watermark; SynthID and other invisible marks are NOT
removed. 100% local, no upload. Tool count 874 → **875** (sitemap 909 → 910 URLs).

## The WASM question (user asked)

User: "if they use python code then we can use wasm of c++ binary gpu in browser to make it done
super fast". Answer, verified from the repo: it is **not Python — it is already pure
JavaScript**, MIT licensed, built for the browser. The default image path has zero ONNX and
zero WASM (grepped `watermarkProcessor.js`). The math is 3 float ops per pixel over a 96×96
corner — microseconds; the ~1s/1MP they quote is image decode + PNG encode. No C++/GPU would
speed that up. Speed instead comes from: a **Web Worker** (UI never freezes), one reused
engine instance (calibrated alpha maps cached), batch queue with per-file progress.

## Engine integration (not a hand port)

- Dependency `@pilio/gemini-watermark-remover` **1.0.47** added to `package.json`. (npm install
  failed on permissions in this container, so the 1.0.47 tarball was fetched from the npm
  registry and copied into `node_modules/@pilio/` by hand; `package.json` carries the dep.)
- Browser bundle check: the `image-data` entry bundles clean under esbuild (861 KB, loads
  only on this tool's page).
- New `src/lib/geminiWorker.ts`: runs `createWatermarkEngine` + `removeWatermarkFromImageData`
  (`adaptiveMode: 'auto'`) off the main thread, one engine reused.
- New `src/components/GeminiWatermarkRemover.tsx`: batch DropZone (JPG/PNG/WebP), per-file
  queue with status lines, before / after / side-by-side preview, detection report (logo
  size, position, time), per-file PNG download, "Download all clean images" (see below).
- Hooked into `JellykitImageStudio.tsx` as an early return (same pattern as video-to-gif);
  `tools.ts` entry added (slug `gemini-watermark-remover`).

## The false positive — and the verification gate (the important fix)

First live run (deployment `559aa66e`) was MIXED: the 3 real Gemini samples cleaned perfectly
(localised to the logo box, rest pixel-identical), but a clean photo with no watermark was
falsely reported as "Watermark removed — 32×32 logo". Root cause, from the engine's own
decision data (node reproduction on all 4 images): the false candidate was 32×32 at 21px
margins with **weak** evidence (score 0.18) from the engine's loose preview-anchor/local-shift
path; the real ones are all 48×48 at 96px margins with medium/strong evidence (scores
0.40 / 0.84 / 1.05). The engine's own "validated-match" tier accepts both.

Fix — `isVerifiedRemoval` in `geminiWorker.ts`: accept only a logo size of **36 / 48 / 96 px**
AND evidence tier **medium or strong** with score **≥ 0.3** (evidence block missing → size
alone decides). Anything else is reported as no watermark and the image is left untouched —
a false negative leaves the photo alone, a false positive damages it. Gate verified 4/4 in
node before redeploy.

## UI fixes from the user's own testing + the live checks

- **Loading animation while cleaning** (user order): big spinner + "Removing the watermark…
  this usually takes under a second." in the preview pane, small spinner next to the queue
  entry, spinner in the side-by-side cleaned pane. Before this the preview sat empty and
  looked broken.
- **Output as images, not ZIP** (user order): "Download all clean images (N)" downloads each
  cleaned image as its own `*_clean.png`, sequentially with a 300 ms gap (one user gesture);
  JSZip removed from the component. Note shown when >1 file: the browser may ask to allow
  multiple downloads.
- **Queue dimensions showed 0×0**: `ImageBitmap.close()` zeroes width/height — w/h are now
  captured BEFORE `close()`.
- **✕ remove button did nothing + file list duplicated on second upload**: the upload
  handler treated DropZone's full selection as new files every time. It now syncs to the
  full selection — removed files drop out of queue/files/URLs, only genuinely new files
  are processed.

## Verification (live, browser)

- Node first: synthetic 256×256 round-trip — detection at the exact position, pure math
  max error 1; clean synthetic image → `applied=false`, `no-watermark-detected`. The full
  pipeline's repair stages add up to ~2 mean error on synthetic stripes (natural photos
  are what the stages are tuned for); the real test is the samples below.
- Deployment `559aa66e`: 3/3 samples PASS (48×48, 96px margins, 0.3–0.8s, logo gone, rest
  pixel-identical per pixel-diff; 2.2 MB PNG downloaded). Clean photo FAIL (false positive).
- Deployment `b90ad1fe` (gate added): OVERALL PASS — 3/3 still cleaned, photo.jpg now
  "No confident Gemini watermark found — left unchanged", no download button for it,
  counts "3 cleaned · 1 had no watermark". Dims real (1024×1024 etc.).
- Deployment `5b5b8d4d` (spinner + image downloads + remove fix): all 4 steps PASS —
  spinner seen mid-processing in preview + queue; "Download all clean images (3)" gave
  separate PNGs, no ZIP (toasts cycled through all three filenames); ✕ removed the entry
  from file list + queue and the count updated to (2); second upload left exactly 3
  entries, no duplicates; photo.jpg still correctly clean.
- Fixtures: `~/workspace/zeropdfs-audit/fixtures/gemini-1-1.png` (1024×1024),
  `gemini-16-9.png` (1376×768), `gemini-3-2.png` (1264×848) — the repo's own regression
  samples; `photo.jpg` (800×600, clean control).

## Files changed

- `package.json` — `@pilio/gemini-watermark-remover: 1.0.47`
- `src/data/tools.ts` — new `gemini-watermark-remover` entry
- `src/tools/JellykitImageStudio.tsx` — import + early return
- `src/components/GeminiWatermarkRemover.tsx` (new)
- `src/lib/geminiWorker.ts` (new, incl. `isVerifiedRemoval` gate)
- `README.md` — 874 → 875 tools, 909 → 910 pages
- `muse changes/31st-changes.md`, `todo.md`, `your-audit.md` — this entry

## Post-launch edit (2026-12-07 ~01:13 IST, user order)

- The **"How it works" info box was removed** from the tool page (the whole explainer
  block: reverse-blend description, SynthID note, Engine MIT attribution link).
  Source has 0 "How it works" refs; bundle-check clean; rebuilt + redeployed
  (`b8d60af8`, 970 pages). Live chunk check on production: 0 "How it works" refs,
  new "Download all clean images" button still present, verification gate intact.

---

## Part 2 — Final-sweep Phase 1: the 12 OPEN tools (watchdog batch 31)

2026-12-06 22:47–23:59 IST. The 15-minute watchdog found the heartbeat stale
(~25 min, last beat batch 30 closeout) and resumed the top unchecked todo item,
the final re-test sweep — Phase 1 is the 12 OPEN tools. Deployment `d3d02aa7`
LIVE, verified 8/8. Fix-list recount from the file: DONE 303 · FIXED 86 ·
UNPROVEN 36 · OPEN 0 (of 425).

### What each tool was, and the fix

1. **jpg-to-avif / png-to-avif / webp-to-avif** — the generic branch in
   `ViralTrendsTools.tsx` fell through to `image/webp`, so all three emitted
   WebP. Fixed: `-avif` slugs map to `image/avif`; `processImageCanvas` in
   `imageEngine.ts` accepts `'image/avif'`.
2. **webp-avif-optimizer** — a single WebP pass at q0.8 whose output could
   exceed the input. Reworked in `ExtraWasmSeoTools.tsx`: format toggle (AVIF
   default / WebP), quality ladder 0.9→0.18 stopping at the first result
   smaller than the input, honest status when nothing beats the original,
   result preview + download.
3. **punycode-converter** — echoed its input (no branch in `run()`). Full
   RFC 3492 implementation (`punyAdapt`, per-label encode/decode,
   `domainToAscii`/`domainToUnicode`) in `ExtraWasmSeoTools.tsx`, Encode/
   Decode toggle, default input `münchen.de`. Verified in node 11/11
   against `node:punycode` (münchen.de→xn--mnchen-3ya.de, bücher.de,
   Cyrillic, emoji, ASCII passthrough, invalid input throws).
4. **tiff-to-jpg / tiff-to-png** — `detectImageFormat` never detected TIFF
   (`unknown` → "Could not identify the image format"). Fixed in
   `imageEngine.ts`: TIFF magic bytes (`II*\0` / `MM\0*`) → `'tiff'`;
   `fileToImage` decodes via the existing `decodeTiffPages`/`rgbaToCanvas`
   from `audioWork.ts` (zero imports, no cycle) → PNG → image element.
   First page of multi-page TIFFs.
5. **reels-tiktok-shorts-safe-zone** — preview only, no export; landscape
   silently centre-cropped. Added `exportSafeZone` in `TrendsGlobalTools.tsx`:
   cover-fit image + overlay zones + labels drawn to a 1080×1920 canvas,
   PNG download; honest note that preview/export is a 9:16 centre-crop.
6. **stereo-to-mono** — the generic 3-input calculator (`jk-calc`) while a
   real implementation already existed unreachable in `JellykitMediaTools.tsx`
   (`processAudio`, outCh=1, L+R×0.5 mix, WAV export). Fixed by changing the
   tool's module in `tools.ts` from `jk-calc` to `jk-media`, category
   `Calculators & Time` → `Audio & Video`, desc updated; button now
   "Convert to Mono & Export WAV".
7. **barcode-scanner** — native `BarcodeDetector` only, no fallback. Added
   ZXing fallback in `HandoffMediaViewerTools.tsx`: native first; if absent
   or finds nothing, dynamic `import('@zxing/browser')`
   `BrowserMultiFormatReader.decodeFromImageElement`. Result now prints the
   format NAME (`EAN_13`) via `BarcodeFormat[result.getBarcodeFormat()]`,
   not the numeric code (`7`).
8. **geojson-editor** — drew one polyline only, so a Point rendered as an
   empty black map. Rewrote `renderGeoSvgFeatures` in
   `HandoffMediaViewerTools.tsx`: Points/MultiPoint as circles, LineString/
   MultiLineString as polylines, Polygon/MultiPolygon as filled shapes;
   a single Point gets a small span so it centres.
9. **jpg-to-jxl** — emitted WebP with a `.webp` extension. Rewrote the shared
   branch in `HandoffMediaViewerTools.tsx` to use the real `@jsquash/jxl`
   WASM encoder (single-thread factory via `initEmscriptenModule`,
   `mod.encode(imageData.data, w, h, {...defaultOptions, quality: 0.85,
   effort: 7})`, Blob `image/jxl`, `.jxl` download; preview shown as JPEG
   since browsers here can't display `.jxl`). Bonus in the same branch:
   `jxl-to-jpg` falls back to the WASM decoder when native `Image` decode
   fails.

### The first live run caught 2 real bugs (deployment `91456fb6`)

The first verification (23:10–23:21 IST) reported 9 PASS, 1 conditional PASS,
2 FAIL — and local inspection of the downloaded files overturned two of the
"passes":

- **All four `.avif` downloads were actually PNG** (`file` + PIL: `PNG image
  data, 800 x 600`, all exactly 683,027 bytes). Root cause: this browser's
  `canvas.toBlob('image/avif')` **silently falls back to PNG** where AVIF
  encoding is unsupported (per spec), and PNG ignores the quality parameter —
  which is why every quality gave identical 683,027-byte files. The
  browser-reported AVIF "passes" were wrong; the tools were emitting
  mislabeled PNGs. The optimizer "FAIL" was the same bug.
- **JXL wasm URLs returned the homepage HTML with HTTP 200** (351,206 bytes,
  `text/html`, identical to `/`): `/jxl/jxl_enc.wasm`, `jxl_dec.wasm`, and
  `/_astro/jxl_enc.Brgqtac1.wasm`. Root cause in `cf_pages.py`
  `collect_files()`: **the deploy script deliberately skips every `.wasm`
  file** because the Pages direct-upload API only carries UTF-8 string
  values. A same-origin wasm path can never work with this deploy pipeline.
  (The ONNX runtime WASM is served from the jsDelivr CDN instead —
  `ort.env.wasm.wasmPaths` in `imageEngine.ts` — the established pattern.)

### Round-2 fixes (deployment `d3d02aa7`)

- **AVIF: real encoder `@jsquash/avif@2.1.1`** (`mod.encode(data, w, h,
  options)`, quality 0–100). New `encodeAvif(imageData, quality)` helper in
  `imageEngine.ts` (dynamic imports of `@jsquash/avif/utils.js`,
  `codec/enc/avif_enc.js`, `meta.js`; `initEmscriptenModule` with
  `locateFile` → `https://cdn.jsdelivr.net/npm/@jsquash/avif@2.1.1/codec/enc/`;
  module promise cached, reset on failure; quality 0–1 mapped to 0–100).
  `processImageCanvas` now branches: `image/avif` → WASM encode (never
  `canvas.toBlob`); other formats use `toBlob` with a new guard that
  **rejects when `blob.type !== fmt`** — a mislabeled PNG is worse than an
  error — as well as on null.
- **JXL: `locateFile` → jsDelivr** for both encoder and decoder
  (`https://cdn.jsdelivr.net/npm/@jsquash/jxl@1.3.0/codec/enc/${p}` /
  `.../codec/dec/${p}`); comment updated to explain the deploy-skips-`.wasm`
  reason. The dead `public/jxl/` copies (1.36 MB + 849 KB) deleted.
- **Barcode:** imports `BarcodeFormat` from `@zxing/browser` alongside
  `BrowserMultiFormatReader`; prints `(BarcodeFormat as any)[fmtNum]`.

Dependencies installed the npm-pack way (plain `npm install` fails in this VM
with `EPERM: chown`): `@jsquash/jxl@1.3.0`, `@zxing/browser@0.2.1`,
`@zxing/library@0.23.0`, `wasm-feature-detect@1.10.1`,
`ts-custom-error@3.3.1` (transitive dep of `@zxing/library`, found only after
the first build failed resolving it), `@jsquash/avif@2.1.1` — all in
`package.json` + lockfile-verified (resolved + integrity present).

Build note: the first round-2 build was killed mid route-generation (the exec
session was SIGTERM'd at ~2m28s); rebuilt detached with nohup — exit 0, 969
pages, 1072 assets. Built-chunk check: 0 bare/unbound references for
`encodeAvif`, `initEmscriptenModule`, `BrowserMultiFormatReader`,
`punycodeEncodeLabel`, `domainToAscii`, `decodeTiffPages` (the 2
`BarcodeFormat(` hits are `getBarcodeFormat()` method calls inside ZXing
itself — bound library code, not unbound globals).

### Verification (live, cloud browser, deployment `d3d02aa7`)

Re-verification 23:40–23:59 IST, fresh tab per tool, fixtures granted —
**8/8 PASS**. Downloads checked locally with `file`/PIL afterwards; filename
and MIME status alone are NOT trusted (that is what the first round proved).

1. jpg-to-avif — "Converted 18.0 KB → 6.8 KB (image/avif)." File: real AVIF,
   6,969 bytes.
2. png-to-avif — "Converted 42.5 KB → 6.8 KB (image/avif)." File: real AVIF,
   6,969 bytes.
3. webp-to-avif — "Converted 6.1 KB → 6.6 KB (image/avif)." File: real AVIF,
   6,717 bytes.
4. webp-avif-optimizer — "Optimized 18.0 KB → 7.7 KB AVIF at quality 0.9 —
   saved 10.3 KB (57% smaller, 800×600, EXIF stripped)." File: real AVIF,
   7,897 bytes — smaller than the 18 KB original.
5. jpg-to-jxl — "Exported 800×600px real JPEG XL (2.2 KB, jxl — JXL
   codestream, not WebP)." File: real JXL codestream, 2,217 bytes. No
   WASM/CompileError.
6. jxl-to-jpg — the step-5 `.jxl` decoded via the WASM decoder fallback:
   "Exported 800×600px (31.0 KB)." File: real JPEG 800×600, 31,759 bytes.
   (The browser upload tool first refused the raw download reference; the
   file was re-granted from `~/workspace/browser_downloads/`.)
7. barcode-scanner — status reads exactly `EAN_13: 5901234123457`.
8. tiff-to-jpg (regression — the shared image engine changed) — "Converted
   1.37 MB → 22.9 KB (image/jpeg)." File: real JPEG 800×600, 23,445 bytes.

Earlier-round passes that still stand (deployment `91456fb6`, files checked
locally): punycode true round-trip both directions; tiff-to-png → 733.0 KB
real PNG 800×600; stereo-to-mono "Exported 2.00s (48000 Hz, 1 ch) → 187.5 KB
WAV" (file: 1 channel, 48000 Hz — `decodeAudioData` resamples to the
AudioContext rate, expected); reels export 1080×1920 PNG (2,912,865 bytes);
geojson Point visible orange dot + Polygon filled rectangle.

Fixtures: `~/workspace/zeropdfs-audit/fixtures/batch31/` — `test.tiff`
(800×600 uncompressed, 1.44 MB) + `test-lzw.tiff` (LZW, 103 KB) from
photo.jpg via PIL; `ean13.png` (EAN-13 `5901234123457`, drawn per spec);
`stereo.wav` (ffmpeg, 2ch, 44100 Hz, 2s, 440 Hz left / 880 Hz right);
`test.png`, `test.webp` (converted from photo.jpg).

## Files changed (Part 2)

- `src/lib/imageEngine.ts` — `encodeAvif` helper, `image/avif` WASM branch,
  `toBlob` type guard, TIFF magic-byte detection + decode
- `src/tools/ViralTrendsTools.tsx` — `-avif` slugs → `image/avif`
- `src/tools/ExtraWasmSeoTools.tsx` — optimizer rework, punycode RFC 3492
- `src/tools/HandoffMediaViewerTools.tsx` — jpg-to-jxl / jxl-to-jpg WASM
  branch (jsDelivr locateFile), barcode ZXing fallback + format name,
  geojson rendering rewrite
- `src/tools/TrendsGlobalTools.tsx` — reels `exportSafeZone` (1080×1920)
- `src/tools/JellykitMediaTools.tsx` — stereo-to-mono button label
- `src/data/tools.ts` — stereo-to-mono module `jk-calc` → `jk-media`,
  category → Audio & Video; webp-avif-optimizer desc
- `package.json` / `package-lock.json` — `@jsquash/jxl`, `@zxing/browser`,
  `@zxing/library`, `wasm-feature-detect`, `ts-custom-error`, `@jsquash/avif`
- `public/jxl/` — deleted (dead weight; deploy skips `.wasm`)
- `README.md`, `muse changes/todo.md`, `your-audit.md`, `full-fix-list.md` —
  this entry; counts DONE 303 · FIXED 86 · UNPROVEN 36 · OPEN 0
