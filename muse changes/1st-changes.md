# 1st Changes — ZeroPDF fixes, 2026-12-05

Batch 1 of Muse's fixes for the ZeroPDF audit of 2026-12-04
(`~/workspace/zeropdfs-audit/ZeroPDF-Audit-Report-2026-12-04.md`).
Every change below is against the code as it was in `gogibeta/zeropdfs` on
2026-12-05 before this batch. Build verified locally
(`node scripts/gen-seo-assets.mjs` + `astro build` + `harden-dist.mjs`:
964 pages, 0 map leaks). Deploy to Cloudflare Pages and live browser
testing are the next steps after this commit — the "Live test" section at
the bottom records their outcome once they run.

## P0 — fixed

### 1. Missing Download button on 15 file tools (the systemic bug)
**Was:** tools ran, showed a success message, but offered no Download
button. The code called `downloadBlob()` from inside an async job after
`await`s — with no user gesture left, the browser dropped the automatic
download. Tools with a real button you click (QR, OCR .txt, invoice)
always worked; every tool that relied on auto-download failed.
**Now:**
- `src/lib/sanitize.ts` — every `downloadBlob()`/`downloadBytes()` call
  also broadcasts the finished file (`zeropdf-download-ready` event +
  `getLastDownload()`/`onDownloadReady()`).
- `src/components/DownloadBar.tsx` (new) + mounted in
  `src/layouts/BaseLayout.astro` — a global "Your file is ready" bar with
  a real Download button appears on every tool page after any download.
  The click is a genuine user gesture, so the download fires, and the
  file can be re-downloaded until dismissed.
- Inline Download buttons added next to the success status in the seven
  flagship components, storing the output blob in state:
  `ConvertFromPdfTools.tsx` (pdf-to-word/excel/jpg/png/csv/pptx/html/epub,
  handwriting), `EssentialPdfTools.tsx` (merge/compress/split/delete/
  rotate/organize/workflow…), `ConvertToPdfTools.tsx` (images-to-pdf…),
  `EditAnnotateTools.tsx` (sign/redact/watermark/editor Apply…),
  `JellykitImageStudio.tsx` (image-compress, icons, mockups…),
  `SecurityPrivacyTools.tsx` (unlock/protect/metadata…),
  `AiSmartTools.tsx` (OCR searchable PDF, repair…). The automatic
  download is kept as a bonus; the button is the primary path.

### 2. PDF editor (`/pdf-editor/` ≡ `/edit-pdf-text/`)
**Was:** a text-run replacer with no toolbar; edits were silently
discarded on page change; Apply produced no downloadable file; image-only
pages were a dead end ("place an overlay below" with no overlay control).
**Now (`src/tools/EditAnnotateTools.tsx`):**
- Edits are kept per page (`editsByPage`) — changing pages no longer
  discards them; Apply applies all kept edits across all pages.
- Apply saves a real edited PDF and shows the Download button (see §1).
- Toolbar added: Select / Add text / Rectangle / Highlight / Whiteout,
  plus Undo and an "N edit(s) kept across pages" counter. Click a tool,
  then click on the page to place it.
- Image-only pages are editable: Add text places a text overlay on the
  page, baked into the PDF on Apply.
- Edited runs now show their edited text on the canvas overlay (was:
  overlay showed the original text). The "Applied…" message clears when
  you Revert a run or start a new edit.
- Search-and-redact added to redact-pdf: type text, Find Text lists
  every match, click one to load its page and box, then Apply.
- Redact no longer bloats the file: `applyDestructiveRedaction`
  (`src/lib/pdfEngine.ts`) now re-renders ONLY the redacted pages and
  copies all other pages vectorially (was: every page rasterized —
  2.75 MB → 5.91 MB for one redaction).

### 3. Case Converter (`/case-converter/`) — was a FAIL
**Was:** no case controls at all, echoed its input.
**Now (`src/tools/JellykitTextTools.tsx`):** buttons for Upper, Lower,
Title, Sentence, Camel, Pascal, Snake, Kebab, Constant, Dot and Path
case, wired to the working case transforms already in the file, plus a
Download .txt button for the output.

### 4. Unit Converter (`/unit-converter/`) — was a FAIL
**Was:** a generic calculator template (Primary Input / Rate / Term),
no units.
**Now (`src/tools/JellykitCalcTimeTools.tsx`):** a real converter —
category selector (Length, Mass, Temperature, Time, Data, Volume) plus
From/To unit dropdowns and live result (temperature via a Celsius pivot).

### 5. YAML → JSON (`/yaml-json/`) — was a FAIL
**Was:** echoed its input unchanged.
**Now:** a real YAML subset parser (`src/lib/yamlMini.ts`, new — no new
dependency): mappings, nested maps, lists, lists of maps, quoted/plain
scalars, numbers, booleans, null, flow collections, block scalars. Wired
into `JellykitDevDataTools.tsx` (`yaml-json`, `yaml-formatter`,
`yaml-viewer`) and `ExtraWasmSeoTools.tsx` (`yaml-to-json`, which also
had only a flat one-line regex). `json-to-yaml` now emits real nested
YAML instead of a flat dump.

### 6. JWT HS256 Signer (`/jwt-hs256-signer/`)
**Was:** the user's JSON payload was stringified into a single `sub`
claim, losing every field.
**Now (`src/tools/ExtraWasmSeoTools.tsx`):** the JSON is parsed and used
as the payload object itself (`iat` added only if absent); plain text is
still accepted as `sub`. Base64url encoding is now Unicode-safe.

### 7. PDF to Word (`/pdf-to-word/`) — layout
**Was:** text-only export — an 11.5 KB .docx out of a 2.75 MB slide deck,
every image/diagram dropped, image-only pages empty.
**Now (`src/lib/convertEngine.ts`, `pdfToDocx`):** each page's extracted
text is kept in reading order AND the page is rendered and embedded as
an image, so diagrams and image-only slides survive in the .docx.

### 8. Remove Background (`/remove-background/`) — was a FAIL
**Was:** assumed a pure-white background; on a photo with no white
background it returned the original image unchanged (and bigger, as PNG).
**Now (`src/lib/imageEngine.ts`, `src/tools/JellykitImageStudio.tsx`):**
background colour is auto-detected from the image corners (or picked:
White / Green screen / custom colour), the status reports the actual
percentage of pixels removed, and warns when under 1% was removed
("raise Tolerance or pick the background color") instead of silently
returning the original.

### 9. Dead slugs (`/qr-code-generator/`, `/image-to-pdf/`)
**Was:** both 404'd / bounced home; site search for "qr code generator"
returned "No tools matched".
**Now:**
- `public/_redirects` (new): 301s to `/qr-generator/` and
  `/images-to-pdf/` (Cloudflare Pages).
- `src/lib/slugAliases.ts`: `image-to-pdf` → `images-to-pdf` added to
  `PDF_TO_ALIAS`; `DEAD_SLUG_REDIRECTS` and `SEARCH_SYNONYMS` added.
- Search (`scripts/gen-seo-assets.mjs` + `src/components/SearchIsland.tsx`):
  the search index now carries synonym phrases, so "qr code generator",
  "image to pdf", "pdf editor", "remove bg" and more find their tools.

## P1 — fixed

- **Percentage Calculator:** the Compare Value field was ignored — the
  second clause reused the Percentage value. Now it uses Compare Value
  (`src/tools/JellykitCalcTimeTools.tsx`).
- **Duplicate slugs:** the 11 duplicate pairs plus `gradient-generator` ≡
  `color-tools` and `pdf-editor` ≡ `edit-pdf-text` still both work, but
  the sitemap now lists only the canonical slug of each pair
  (`scripts/gen-seo-assets.mjs` parses `slugAliases.ts` and excludes
  alias slugs whose canonical tool exists). Sitemap: 905 URLs, 0 alias
  slugs listed.
- **Stub descriptions:** all 45 `pdf-*` tools shared near-identical
  generic descriptions. Each now has a distinct, accurate one-line
  description in `src/data/tools.ts` (e.g. pdf-editor describes the
  editor, pdf-redact describes search-and-redact).
- **BMI Age default:** was 5; now 30 for BMI / calorie calculators
  (`src/tools/JellykitCalcTimeTools.tsx`).

## P2 — fixed

- **Loading skeleton:** tool pages first showed an empty white box while
  the Preact island hydrated. `src/pages/[slug].astro` now renders a
  spinner skeleton that is removed once the island mounts.
- **Paste collapses newlines:** pasting multi-line text into CSV tools
  collapsed newlines → output `[]`. The CSV textareas in
  `JellykitDevDataTools.tsx` and `HandoffDataDevTools.tsx` now paste
  verbatim (custom `onPaste` inserts clipboard text as-is), and the CSV
  parsers also accept literal `\n` sequences as line breaks.
- **Password Generator:** no length/charset options, Copy showed no
  confirmation. Now has length (8–128) + A–Z / a–z / 0–9 / Symbols
  options and a "Copied!" confirmation
  (`src/tools/JellykitDevDataTools.tsx`).
- **Photo Editor status bar:** still showed 800×600 after a 90° rotation,
  and the rotation itself cropped the image. `renderComposite` in
  `src/tools/PhotoBaerStudio.tsx` now swaps the canvas dimensions on
  90°/270° turns and draws in document coordinates (no cropping); the
  status bar and export report the real dimensions. Export also goes
  through `downloadBlob` now (Download bar fallback).

## Already present, no change needed

- **Sign PDF progress:** the crypto-sign step already sets
  "Generating cryptographic digital signature & certificate…" while the
  certificate generates.
- **Date fields:** native `<input type="date">` accepts typed input in
  modern browsers; kept as-is.
- **Merge PDF:** skipped per the user's word — it already works.

## Not fixed in this batch (honest limits)

- **OCR accuracy on image/diagram slides** is still limited by the
  on-device Tesseract engine (prose slides are clean; diagram slides
  produce garbage). The "Searchable PDF" the tool promises is now
  actually delivered (it goes through the Download button/bar), but the
  underlying OCR quality is unchanged.
- **Chat with PDF** still needs the user's own Gemini API key.
- **PDF editor forms:** no form-field designer yet (Sejda has one; this
  batch adds the text/shape/highlight/whiteout toolbar, not forms).
- **Audio & Video tools (59) and Convert-to-PDF tools (24)** were not
  live-tested in the audit and are not live-tested in this batch either;
  they all benefit from the global Download bar (§1) since they share
  the same download path.

## Live test

- Build: `node scripts/gen-seo-assets.mjs` + `astro build` +
  `harden-dist.mjs` — 964 pages, 0 real .map leaks, 5 honey decoys.
  (Verified 2026-12-05.)
- Deploy + live browser test: **ran 2026-12-05 03:35–03:45 IST** (cloud
  browser, Environment 1, deployment 1cb62edd for batch 1 + 19e9fab5 for
  batch 2). Results, per item:
  - PDF-to-Word: **PASS** — Polymers deck (34 pp, 2.75 MB) → 1.63 MB
    .docx with Download button (old broken version: 11.5 KB). The user's
    own 14.68 MB Polymers file → 2.95 MB .docx on his phone.
  - PDF Compress: **PASS** — 2.75 MB → 1.93 MB (-30%), Download button,
    1.9 MB file downloaded.
  - PDF Editor: **PASS** — "HELLO-TEST-1" added on page 1, survived a
    switch to page 2 and back, Apply returned a 3 KB edited PDF.
    Quirk found: the canvas stayed blank until "Inspect & Load Clickable
    Text" was clicked — fixed in batch 3 (page 1 auto-loads).
  - Dead slugs: **PASS** — `/qr-code-generator/` serves QR Generator,
    `/image-to-pdf/` serves Images to PDF (as real pages, batch 2 —
    the batch-1 `_redirects` alone did not take effect live).
  - Download bar: **FAIL on phones** — the bar rendered as a
    one-letter-wide vertical strip (invalid `calc()` width); fixed in
    batch 3. The Download buttons themselves worked everywhere.
  - OCR: **PASS** — test.pdf, mean confidence 93%, SECRET-12345 found,
    searchable PDF 314 KB downloaded.
  - Remove Background (batch 2): **FAIL — mask inverted** — the man came
    out as a transparent silhouette, background kept. Fixed in batch 3
    (centre-vote mask mapping).
  - Case/unit/YAML/JWT outputs were verified by code review + build,
    not re-run in this browser pass.

## Files changed (27)

`public/_redirects` (new), `public/llms.txt`, `public/search-index.json`,
`public/sitemap.xml`, `scripts/gen-seo-assets.mjs`,
`src/components/DownloadBar.tsx` (new), `src/components/SearchIsland.tsx`,
`src/data/tools.ts`, `src/layouts/BaseLayout.astro`,
`src/lib/convertEngine.ts`, `src/lib/imageEngine.ts`,
`src/lib/pdfEngine.ts`, `src/lib/sanitize.ts`, `src/lib/slugAliases.ts`,
`src/lib/yamlMini.ts` (new), `src/pages/[slug].astro`,
`src/tools/AiSmartTools.tsx`, `src/tools/ConvertFromPdfTools.tsx`,
`src/tools/ConvertToPdfTools.tsx`, `src/tools/EditAnnotateTools.tsx`,
`src/tools/EssentialPdfTools.tsx`, `src/tools/ExtraWasmSeoTools.tsx`,
`src/tools/HandoffDataDevTools.tsx`,
`src/tools/JellykitCalcTimeTools.tsx`,
`src/tools/JellykitDevDataTools.tsx`,
`src/tools/JellykitImageStudio.tsx`, `src/tools/JellykitTextTools.tsx`,
`src/tools/PhotoBaerStudio.tsx`, `src/tools/SecurityPrivacyTools.tsx`,
plus `README.md` (changelog pointer) and this file.
