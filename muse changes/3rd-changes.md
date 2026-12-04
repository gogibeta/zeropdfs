# 3rd changes — 2026-12-05 (Muse, batch 3)

Third fix batch. Batch 1 fixed the audit (`1st-changes.md`), batch 2 added
the AI person cutout and OCR optimisation (`2nd-changes.md`). This batch is
from live testing of batch 2 — a cloud-browser test of all six headline
items, plus the user's own testing on his phone (including a screenshot of
the broken Download bar). One batch-2 fix turned out to be wrong in a way
only a live test could show.

## What was wrong before, and what changed

### 1. AI person cutout shipped its mask INVERTED (the big one)
- **Before:** `removePersonBackground()` assumed the MediaPipe mask means
  `0 = background, non-zero = person`. The live browser test proved the
  opposite for this exact model: the man came out as a white, transparent
  silhouette while the photographic background was kept. The status even
  reported "55.8% of pixels transparent" — the person's share of the
  frame — while the preview showed the background retained.
- **Now (`src/lib/imageEngine.ts`):** the code no longer trusts any fixed
  mapping. It takes a vote of the centre of the frame (portraits are
  centre-framed) — whichever mask value wins the centre vote is the
  person — and falls back to `0 = person` when the centre is mixed. The
  mask is resampled and feathered exactly as before. This works whatever
  values the model emits (0/1 or 0/255, either polarity).

### 2. Download bar was a one-letter-wide vertical strip on phones
- **Before (`src/components/DownloadBar.tsx`):** the bar used
  `w-[calc(100%-2rem)]`. That is invalid CSS — `calc()` requires spaces
  around `-` — so the browser dropped the width entirely, the fixed bar
  shrink-wrapped to ~150 px, and the text wrapped one letter per line.
  The user's screenshot showed it exactly like that.
- **Now:** `fixed inset-x-4 bottom-4 mx-auto max-w-xl` (left/right set,
  centred by auto margins — the standard pattern, no calc). On mobile
  the bar stacks vertically with a full-width Download button; on desktop
  it is the old horizontal row.

### 3. Images that would not decode — real diagnosis + HEIC support
- **Before:** any undecodable file failed twice with the same bare
  message — first the AI path mislabelled it ("AI cutout could not
  load"), then the colour fallback threw "Failed to decode …". The user
  hit this with a `ca4d033a-…-1_all_5129.jpg` file.
- **Now (`fileToImage()` in `src/lib/imageEngine.ts`, used by every image
  tool):** the file is identified by its magic bytes, not its extension.
  HEIC (iPhone photos, often saved with a .jpg name) converts to PNG on
  the fly via the libheif WASM decoder loaded from CDN only when needed.
  JPEG XL gets a clear "not supported by this browser yet — convert to
  JPG/PNG" message. Unidentified/corrupt files say so. A second decoder
  (`createImageBitmap`) is tried before giving up. And in
  `JellykitImageStudio.tsx` a decode error now stops with that message
  instead of falling back to colour removal, which would fail on the
  same file — while a genuine model-load failure still falls back, now
  naming the real reason.

### 4. OCR is now smart — pages with text are skipped (the speed win)
- **Before:** every page was rendered at 3× and OCR'd, even pages that
  already had a perfectly good text layer (a 34-page deck took minutes).
- **Now (`src/tools/AiSmartTools.tsx`):** each page's embedded text is
  read first (the Docling approach — OCR only what has no text). Pages
  with ≥ 50 characters of embedded text are used as-is and never OCR'd;
  only image pages go through Tesseract. The searchable PDF still gets
  an invisible text layer for those pages, built from the text-layer
  items' own positions (`textItemsToCanvasWords()`). The status reports
  how many pages were OCR'd vs skipped, and the mean confidence covers
  only OCR'd pages.

### 5. Second AI cutout — any object (the model other sites use)
- **New (`removeGeneralBackground()` in `src/lib/imageEngine.ts`):**
  ISNet via `@imgly/background-removal` (ONNX Runtime Web — the C++
  runtime compiled to WASM), smallest quantized model `isnet_quint8`
  (~30 MB download once, cached after), for products, pets, cars and
  anything that is not a person. The Method selector in Remove
  Background now has three choices: AI person cutout (fastest, ~2 MB
  once), AI general cutout (~30 MB once), solid colour. The ONNX runtime
  (~23 MB of WASM) is a separate code-split chunk — it is only
  downloaded when this method runs, never on page load.

### 6. PDF editor loads its first page on file arrival
- **Before:** after uploading a PDF the editor canvas stayed blank and
  the page counter showed "/1" until "Inspect & Load Clickable Text"
  was clicked (found by the batch-2 browser test).
- **Now (`src/tools/EditAnnotateTools.tsx`):** `onFileLoad` auto-loads
  page 1 and clears any edits/overlays left over from a previous file.

### 7. Speed: segmentation runs at most 1024 px on the long side
- **Before:** MediaPipe segmented the full-resolution photo (phone
  photos are 3000–4000 px), which is slow on mobile.
- **Now:** the mask is computed at ≤ 1024 px and resampled back to full
  size — the mask does not need full resolution, and this is the biggest
  speed win for the person cutout on phones.

## Research behind this batch (user asked for the best way other sites / GitHub do it)
- **Background removal:** MediaPipe Selfie Segmentation (~2–5 MB) is the
  fastest and sharpest for portraits — it is what other browser tools
  use for people. @imgly/background-removal (ISNet, ONNX) is the
  general-purpose standard for any object (~30 MB quantized, ~4–6 s on
  an old laptop). BiRefNet via Transformers.js is 224 MB — too heavy.
  The site now offers both, each where it wins.
- **OCR:** Docling's Nov 2026 benchmark (4-vCPU cloud, scanned paper):
  Tesseract 5 was fastest AND most accurate on clean typeset pages
  (4.6 s/page, 96.1% of words); RapidOCR/onnxruntime 5.2 s/page, 93.3%;
  EasyOCR 23.7 s/page. Tesseract stays — but the real speed win is not
  switching engines, it is not OCRing pages that already have text
  (Docling: "Do you need OCR at all?"). That is what Smart OCR does.
- **PDF rendering (MuPDF, C → WASM):** genuinely faster at rendering
  huge PDFs, but the WASM takes ~5 s to load on a mid-range Samsung
  phone and MuPDF is AGPL (commercial licence is expensive). pdf.js
  (worker-based, no 5 s load) stays; WASM is used where it wins without
  that cost — MediaPipe, ONNX Runtime, Tesseract's WASM core.
- **Image processing:** the heavy pixel work already runs in WASM
  (see `src/lib/wasmAccel.ts`); the remaining wins were the 1024 px
  segmentation cap and lazy loading (all AI engines are dynamic imports,
  loaded only when their tool runs).

## Files changed (batch 3)
- `src/components/DownloadBar.tsx` — width fix + mobile stacking.
- `src/lib/imageEngine.ts` — centre-vote mask fix, 1024 px segmentation
  cap, magic-byte format detection, HEIC conversion, robust `fileToImage`,
  new `removeGeneralBackground()` (imgly ISNet).
- `src/tools/JellykitImageStudio.tsx` — third method, honest error
  handling (decode errors stop, model-load errors name the reason).
- `src/tools/AiSmartTools.tsx` — Smart OCR + text-layer word boxes +
  status counts.
- `src/tools/EditAnnotateTools.tsx` — editor auto-loads page 1 on file
  arrival, clears previous-file edits.
- `package.json`, `package-lock.json` — added
  `@imgly/background-removal@^1.7.0` (resolved 1.7.0).
- `README.md` — batch 3 summary section.
- `public/search-index.json`, `public/sitemap.xml` — regenerated (still
  905 sitemap URLs).
- This file: `muse changes/3rd-changes.md`.

## Build
- `npm install` (imgly added), `gen-seo-assets.mjs` → 905 sitemap URLs,
  `astro build` → **966 pages, exit 0**, `harden-dist.mjs` → 0 real .map
  leaks across 1040 dist files. ONNX runtime ships as separate code-split
  chunks (`ort.*.js` + a 23 MB WASM) fetched only when the general
  cutout runs. `dist/` grew 29 MB → 54 MB for that reason; page load is
  unaffected (nothing new in the initial bundle).

## Deploy
- Direct upload of `dist/` to Cloudflare Pages project `zeropdfs`
  (Ahanmishra07 account), deployment id `f2ec9f61-e5e8-492a-a0b1-613cee4f71bc`
  (1044 files, live at https://zeropdfs.pages.dev).
- Deploy gotcha found and fixed in this batch: the ONNX runtime's 24 MB
  `.wasm` file is binary and the assets/upload API only carries UTF-8
  string values, so the first deploy crashed with a UnicodeDecodeError.
  `cf_pages.py` now skips `.wasm` files, and `removeGeneralBackground()`
  points the ONNX runtime's WASM at the jsDelivr CDN
  (`onnxruntime-web@1.21.0/dist/`) instead.

## Live test
**Ran 2026-12-05 03:53–04:03 IST** (cloud browser, Environment 1,
deployment f2ec9f61):
- Remove Background, person cutout: **PASS** — the man is in colour
  (skin tones, dark shirt, hat, curly hair), background removed,
  43.5% of pixels transparent, 86.4 KB → 679.7 KB PNG (800×1200),
  Download button present. The inverted bug is gone. Minor note: after
  the first Run click there was no visible status for ~15 s (the click
  likely landed before the island finished hydrating); a second click
  started it and it completed.
- Remove Background, general cutout: **PASS** — the yellow oval subject
  kept, background removed, 89.7% transparent, 5.2 KB → 36.8 KB PNG
  (800×600), under ~60 s including the ~30 MB model + 24 MB WASM
  download from CDN. The CDN WASM path works.
- Download bar at 390 px: **NOT VERIFIED** — the cloud browser window
  is fixed at 1920 px and cannot be resized or put into phone mode
  (DevTools/zoom/window-menu keys all swallowed). At desktop width the
  bar reads normally with a full Download button. The invalid
  `w-[calc(100%-2rem)]` class is confirmed gone from the built bundle;
  the user verifies the bar on his own Android phone.
- Smart OCR (Polymers deck, 34 pp): **PASS** — "8 page(s) OCR'd, 26
  used their text layer. Mean confidence 68%." Whole run under ~60 s
  (batch 2 took ~2 min for 3 pages — the skip is the speed win).
  Searchable PDF 6.0 MB downloaded. Confidence is low on the image
  slides (p1 53%) — Tesseract's limit on diagrams, and the status
  correctly suggests the other layout mode or Binarize.
- PDF editor auto-load: **PASS** — page 1 renders immediately on
  upload, counter "1 / 3", "Loaded page 1/3 with 5 clickable text
  runs", title run pre-selected with its edit box.

## Not fixed / still limited
- AI model downloads need internet once (person ~2 MB, general ~30 MB)
  and are cached after. On a very slow connection (the user's phone
  showed 5.3 KB/s during testing) the first load can take minutes — the
  status now says the size up front instead of failing silently.
- The user's `ca4d033a-…-1_all_5129.jpg` file itself was never sent to
  Muse, so its exact format is still unknown — the new code now names
  the format it finds (or that it is corrupt) instead of a bare decode
  error. If it still fails, send the file and it can be diagnosed
  directly.
- OCR accuracy on diagram-heavy slides is still bounded by Tesseract
  itself; Smart OCR only skips pages that do not need OCR at all.
