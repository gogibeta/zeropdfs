# 2nd changes — 2026-12-05 (Muse, batch 2)

Second fix batch. Batch 1 fixed everything in the 2026-12-04 audit
(`1st-changes.md`) and was deployed. This batch is from the user's own live
testing of batch 1: he tried Remove Background with a real person photo from
the internet ("does not work properly man lot of bugs there"), tried
PDF-to-Word, and asked for PDF OCR optimisation. All three are addressed
below, plus one deploy problem found while verifying batch 1 live.

## What was wrong before, and what changed

### 1. Remove Background — real person photos failed (the big one)
- **Before:** only colour-distance removal. It auto-sampled the corner colour
  and cut pixels close to it. On a real photo (person against a busy room,
  street, or sky) there is no single background colour, so it removed almost
  nothing — or chewed holes in the person. The status even said so: "Only
  0.0% of pixels removed — no solid background detected."
- **Now:** a real AI person cutout. `src/lib/imageEngine.ts` gained
  `removePersonBackground()`, which loads MediaPipe's selfie-segmentation
  model (Google's `@mediapipe/tasks-vision`, new dependency in
  `package.json` / `package-lock.json`) in the browser, segments the person
  from the background, and writes the mask as the PNG alpha channel with a
  3×3 feather so edges are not jagged. The model + WASM runtime download
  from CDN on first use (~2 MB) and are cached; segmentation itself runs
  100% locally, nothing is uploaded.
- **UI (`src/tools/JellykitImageStudio.tsx`):** Remove Background now has a
  **Method** selector — "AI person cutout — real photos, any background"
  (default) or "Solid color — logos, products, green screen". When AI is
  chosen, Tolerance / Background-colour controls are hidden (they do not
  apply). If the AI model cannot load, or no person is found in the image,
  the tool falls back to the colour method automatically and says so in the
  status instead of failing.
- **Not changed:** green-screen remover, remove-white and signature
  extractor still use the colour method — they are solid-background tools
  by nature.

### 2. PDF OCR — optimised
- **Before (`src/tools/AiSmartTools.tsx`):** pages rendered at 2.0× (2.5×
  with the contrast boost), Tesseract ran with its default automatic page
  segmentation (PSM 3), no binarise option, no confidence shown, and the
  "searchable PDF" was a text-only re-typeset PDF — it did not look like
  the original document.
- **Now:**
  - Render at **3.0× (~300 DPI)** with the contrast boost on, 2.5× without
    — the single biggest accuracy win for Tesseract.
  - **Page Layout selector:** "Single text block" (PSM 6, default — best
    for slides and documents) or "Automatic" (PSM 3, for mixed layouts).
    `preserve_interword_spaces` is also set so word spacing survives.
  - **Binarize checkbox:** Otsu thresholding to pure black-on-white
    (`preprocessScanCanvas` in the same file) — best for clean typed scans;
    off by default because it hurts photos/diagrams.
  - **Confidence reported:** every page header in the text output shows
    its confidence (`--- Page 1 (confidence 87%) ---`), and the status
    shows the mean. Below 70% it suggests trying the other layout mode or
    Binarize.
  - **True searchable PDF** (`buildSearchablePdf()` in
    `src/lib/convertEngine.ts`): each page is the original rendered page
    image with the OCR words drawn on top as an invisible text layer
    (opacity 0, positioned from each word's bounding box). The PDF looks
    identical to the scan and is fully searchable/selectable in any reader.
    The old text-only PDF is gone from this tool.

### 3. Dead slugs — now real pages (deploy problem found live)
- **Before:** batch 1 added `public/_redirects` with 301s
  `/qr-code-generator/ → /qr-generator/` and
  `/image-to-pdf/ → /images-to-pdf/`. After deploying batch 1 and checking
  live, both URLs still returned the **homepage with HTTP 200** — the
  `_redirects` file was deployed but Cloudflare Pages did not apply it
  (and any unknown path on this project serves the homepage with 200).
- **Now (`src/pages/[slug].astro`):** `getStaticPaths()` also generates a
  real static page for each alias in `DEAD_SLUG_REDIRECTS`, rendering the
  canonical tool with its canonical URL. `/qr-code-generator/` now serves
  the QR Generator tool and `/image-to-pdf/` serves Images to PDF, no
  redirect needed. `_redirects` stays in place as a backup. Build went
  from 964 to **966 pages**.

### 4. PDF-to-Word — checked, no code change in this batch
- The user tried it after batch 1. Batch 1 already made `pdfToDocx` embed
  each page's rendered image alongside its extracted text, so image-only
  pages survive. No further code change was made here; it is being
  live-tested in this batch on the user's Polymers deck (34 pages,
  2.8 MB) and the result is recorded in the Live test section below.

## Files changed (batch 2)
- `src/lib/imageEngine.ts` — `removePersonBackground()` + lazy MediaPipe
  segmenter (GPU delegate, CPU fallback).
- `src/tools/JellykitImageStudio.tsx` — Method selector, AI path with
  automatic colour fallback, status messages.
- `src/tools/AiSmartTools.tsx` — OCR: 3× render, PSM selector, Otsu
  binarise, confidence reporting, true searchable PDF output.
- `src/lib/convertEngine.ts` — new `buildSearchablePdf()` (+ `OcrPage` /
  `OcrWord` types).
- `src/pages/[slug].astro` — alias slugs generate real static pages.
- `package.json`, `package-lock.json` — added
  `@mediapipe/tasks-vision@^0.10.14` (resolved 0.10.35; lockfile grew by
  exactly 1 package, 638 → 639).
- `README.md` — batch 2 summary section.
- `public/search-index.json`, `public/sitemap.xml` — regenerated (still
  905 sitemap URLs; alias slugs stay out of the sitemap by design).
- This file: `muse changes/2nd-changes.md`.

## Build
- `npm install` (mediapipe added), `gen-seo-assets.mjs` → 905 sitemap
  URLs, `astro build` → **966 pages, exit 0**, `harden-dist.mjs` → 0 real
  .map leaks across 1034 dist files. MediaPipe bundles as a separate
  code-split chunk (`vision_bundle.*.js`) loaded only when Remove
  Background runs the AI method.

## Deploy
- Direct upload of `dist/` to Cloudflare Pages project `zeropdfs`
  (Ahanmishra07 account), deployment id — _PENDING, filled in after the
  deploy runs._

## Live test
**Ran 2026-12-05 03:35–03:45 IST** (cloud browser, Environment 1,
deployment 19e9fab5):
- Remove Background (person photo, AI method): **FAIL — mask inverted.**
  The AI ran ("Person cut out with AI, 55.8% transparent, 86.4 KB →
  192.9 KB, 800×1200") and the PNG downloaded fine, but the man was a
  transparent silhouette and the background was kept. Root cause: the
  MediaPipe mask emits 0 = person, the opposite of what batch 2 assumed.
  Fixed in batch 3 (centre-vote mapping).
- PDF-to-Word (Polymers deck): **PASS** — 1.63 MB .docx, Download button,
  file downloaded (user's own 14.68 MB file → 2.95 MB .docx).
- OCR (test.pdf): **PASS** — mean confidence 93% (93/93/93 per page),
  SECRET-12345 recognised, searchable PDF 314 KB downloaded. Note: this
  PDF has a text layer, so batch 3's Smart OCR would skip OCR on it
  entirely.
- Dead slugs: **PASS** — both serve their tools, not the homepage.
- Compress (batch-1 recheck): **PASS** — 2.75 MB → 1.93 MB (-30%).
- Editor (batch-1 recheck): **PASS** — edit survived page change, Apply
  returned the edited PDF. Quirk: blank canvas until "Inspect & Load
  Clickable Text" — fixed in batch 3.

## Not fixed / still limited
- OCR accuracy on diagram-heavy slides is still bounded by Tesseract
  itself — the optimiser reports confidence honestly instead of promising
  perfect text. Image-only diagram pages will still OCR poorly; that is a
  Tesseract limit, not a site bug.
- AI person cutout needs internet once (model + WASM download, ~2 MB),
  then works offline. It segments people — not pets, products, or cars.
  For those, the solid-colour method is the right tool.
- Chat-with-PDF still needs the user's own Gemini key (by design — the key
  stays in their browser).
