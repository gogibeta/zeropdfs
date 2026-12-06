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
