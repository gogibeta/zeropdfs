# Gemini Changes — v1 (`changed-v1.md`)

- **Logged At (IST):** `2026-12-07 01:09:34 IST (Asia/Kolkata, UTC+05:30)`
- **Logged At (UTC):** `2026-12-06 19:39:34 UTC`
- **Repository:** `gogibeta/zeropdfs` (branch `main`)
- **Related Commits:** `d794c5f` (editorial design-system upgrade) + this changelog entry
- **Live Site Status:** Commit `d794c5f` is pushed to GitHub `main`, **pending live deploy** to `https://zeropdfs.pages.dev/` until missing `src/components/PdfPreview.tsx` (uncommitted from Muse Batch 14) is restored.

---

## 1. Timeline of Work (IST / UTC+05:30)

| Time (IST, UTC+05:30) | Time (UTC) | Action & Outcome |
| :--- | :--- | :--- |
| `2026-12-07 00:05 IST` | `2026-12-06 18:35 UTC` | Pulled latest `gogibeta/zeropdfs` (`99fc2fa`, Batch 31) and audited all 31 Muse batch logs (`muse changes/1st-changes.md`–`31st-changes.md`), `your-audit.md`, `full-fix-list.md`, and `todo.md`. |
| `2026-12-07 00:27 IST` | `2026-12-06 18:57 UTC` | Ran live headless Chromium CDP audit on **15 pages** of `https://zeropdfs.pages.dev/` (homepage, new flagship tools, and 10 unverified `FIXED` tools). **13/15 PASSED** with 0 console errors; flagged `/sql-insert-generator/` and `/code-point-converter/` for follow-up verification. |
| `2026-12-07 00:50 IST` | `2026-12-06 19:20 UTC` | Ran side-by-side live headless Chromium computed-CSS comparison between `https://backbencher.site/` and `https://zeropdfs.pages.dev/` (homepage, `/merge-pdf/`, `/image-compress/`). Identified the root visual gaps (missing editorial serif font causing bold `700` Georgia fallback, loud `#2563eb` buttons & DropZone icon box, heavy `border-2` controls, mismatched `#fffdf9` vs `#f4f4f2` surfaces). |
| `2026-12-07 00:55 IST` | `2026-12-06 19:25 UTC` | Upgraded all 6 shared design-system files across all **875 tools** and pushed commit `d794c5f` to `gogibeta/zeropdfs` (`main`). |
| `2026-12-07 00:58 IST` | `2026-12-06 19:28 UTC` | Ran `npm run build` on fresh `main` clone and caught build blocker: `src/components/PdfPreview.tsx` is imported by all 6 PDF tool modules but was never committed to GitHub in Muse Batch 14. |
| `2026-12-07 01:09 IST` | `2026-12-06 19:39 UTC` | Created `gemini/changed-v1.md` with full IST (`UTC+05:30`) + UTC audit trail and pushed to `gogibeta/zeropdfs`. |

---

## 2. Exact Files Changed in Commit `d794c5f` (Editorial Design System Upgrade)

All changes were made to shared shell/token files so all **875 tool pages**, category pages, and the homepage upgrade together with zero tool-logic regressions:

1. **`src/layouts/BaseLayout.astro`**
   - Replaced Google Fonts with **`Instrument Serif`** (weight `400`, italic + regular) + **`Inter`** (`400;500;600;700`) + **`JetBrains Mono`** (`400;500`).
   - Unified page canvas to neutral `#f4f4f4` (`dark:bg-[#111113]`), text ink `#1a1a1a` (`dark:text-[#f2f2f2]`), and dark-ink text selection.
   - Refined desktop sidebar to `256px` with `1px` hairline border (`border-black/10 dark:border-white/10`), light editorial `Instrument Serif` brand wordmark, and `tabular-nums` on tool counts.
2. **`src/index.css`**
   - Set body font to `Inter`, `.font-serif` to `'Instrument Serif', Georgia, serif` at `font-weight: 400` (`-0.015em` tracking), and themed `caret-color`.
   - Replaced loud electric-blue `.btn-primary` (`border-2 border-[#2563eb]`) with solid studio-ink `#1a1a1a` (`dark:bg-[#f2f2f2] dark:text-[#111113]`, `1px` border, `rounded-lg`, `font-medium`).
   - Upgraded `.tool-card`, `.btn-secondary`, and `.input-field` from chunky `border-2` / blue hover rings to crisp `1px` hairlines (`border-black/[0.08]` / `border-black/15`) and calm neutral hover elevation.
3. **`src/components/Layout.tsx` (`DropZone`)**
   - Replaced the blue icon square (`bg-blue-100 text-blue-600`) and thick `border-2` dropzone with a calm `1px` dashed architectural dropzone (`border-black/20`), neutral stone icon badge, studio-ink "Choose file" button, and `tabular-nums` file-size readouts.
4. **`src/components/DownloadBar.tsx`**
   - Upgraded to a mobile-safe bottom toast (`bottom-3 inset-x-3 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-96`) with `1px` border and clean shadow so it never clips or overlaps controls on phone widths.
5. **`src/pages/[slug].astro`**
   - Upgraded tool page `<h1>` across all 875 tools to tall editorial `Instrument Serif` (`text-4xl sm:text-6xl font-normal tracking-[-0.02em] leading-[1.04]`).
   - Unified tool workspace and How-To cards from `#fffdf9` to crisp `#ffffff` (`dark:bg-[#18181b]`) with `1px` hairline borders and neutral ink loading spinner.
6. **`src/pages/index.astro`**
   - Removed the redundant eyebrow pill above the hero `<h1>`, upgraded hero `<h1>` to `text-6xl sm:text-[84px] font-normal`, unified section `<h2>` headings to `font-normal`, and removed blue hover accents from the marquee.

---

## 3. Build Blocker & Remaining Work (Honest Status)

- **Blocker before live Cloudflare deploy:** `src/components/PdfPreview.tsx` is imported by `EssentialPdfTools.tsx`, `EditAnnotateTools.tsx`, `SecurityPrivacyTools.tsx`, `ConvertFromPdfTools.tsx`, `ConvertToPdfTools.tsx`, and `AiSmartTools.tsx`, but is missing from git. Restore `src/components/PdfPreview.tsx` → run `npm run build` → deploy `dist/` to Cloudflare Pages.
- **Unverified `FIXED` backlog:** 86 tools marked `FIXED` in `muse changes/full-fix-list.md` still need live browser re-testing (29 Image tools from Batch 27, 32 Dev tools from Batch 7, 2 Calc tools from Batch 8, etc.), plus 36 `UNPROVEN` fixture/hardware tools.
- **Open UI/functional items in `muse changes/todo.md`:** Passport Photo Maker eye-line fix, `JellykitMediaTools` video/capture two-column restyle, `CaptionOverlay` wiring, Manual Eraser 6px checkerboard live check, mobile (`390px`) PDF Editor check, and unbuilt PDF competitor tools (`deskew-pdf`, `grayscale-pdf`, `pdf-bookmarks`, `split-pdf-down-the-middle`, `pdf-forms`, `rename-pdf`, `URL-to-PDF`).

---

## Update — 2026-12-10 05:31 IST (2026-12-10 00:01 UTC)
**Timezone:** Indian Standard Time (IST, `UTC+05:30`) / UTC

### Third-Party Filename & Reference Cleanup (ZeroPDFs Branding)
- **Renamed 8 tool modules to ZeroPDFs naming (`git mv`):**
  - `src/tools/JellykitCalcTimeTools.tsx` → `src/tools/ZeroCalcTimeTools.tsx`
  - `src/tools/JellykitDesignCssTools.tsx` → `src/tools/ZeroDesignCssTools.tsx`
  - `src/tools/JellykitDevDataTools.tsx` → `src/tools/ZeroDevDataTools.tsx`
  - `src/tools/JellykitImageSpecial.tsx` → `src/tools/ZeroImageSpecial.tsx`
  - `src/tools/JellykitImageStudio.tsx` → `src/tools/ZeroImageStudio.tsx`
  - `src/tools/JellykitMediaTools.tsx` → `src/tools/ZeroMediaTools.tsx`
  - `src/tools/JellykitTextTools.tsx` → `src/tools/ZeroTextTools.tsx`
  - `src/tools/PhotoBaerStudio.tsx` → `src/tools/ZeroPhotoStudio.tsx`
- **Renamed route slug:** `photobaer-studio` → `pro-photo-studio` across `src/data/tools.ts`, `public/sitemap.xml`, `public/search-index.json`, and `public/llms.txt`.
- **Renamed internal module IDs:** Migrated all 15 `jk-*` module identifiers (`jk-image`, `jk-design`, `jk-dev`, `jk-text`, `jk-media`, `jk-calc`, `jk-extra`, `jk-viral`, `jk-social`, `jk-hdev`, `jk-hcalc`, `jk-hmedia`, `jk-hmisc`, `jk-studio`, `jk-trends`) to `zp-*` across `src/data/tools.ts`, `src/pages/[slug].astro`, `src/lib/catMeta.ts`, and `src/lib/calcEngine.ts`.
- **Updated build hardening & domain defaults:** Updated `scripts/harden-dist.mjs` (`PhotoBaerStudio.` → `ZeroPhotoStudio.`), `scripts/test-all-tools.mjs`, and replaced stray `zeropdf-jac.pages.dev` / `zeropdf.cv` default URLs with `https://zeropdfs.pages.dev`.
- **Cleaned source comments:** Removed third-party site references (`Jellykit`, `PhotoBaer`, `Toffeekit`, `backbencher`, `Sejda`) from comments across `src/components/`, `src/lib/`, `src/tools/`, and `src/index.css` while preserving intentional SEO comparison pages (`smallpdf-alternative.astro`, `ilovepdf-alternative.astro`, `adobe-acrobat-alternative.astro`).

---

## Update — 2026-12-10 05:45 IST (2026-12-10 00:15 UTC)
**Timezone:** Indian Standard Time (IST, `UTC+05:30`) / UTC

### `/remove-background/` Full Engine & UX Upgrade (Apache-2.0 Unified Stack)
- **`src/lib/imageEngine.ts`:**
  - Replaced global pixel-loop solid color removal with 4-connected **Border-Seeded Flood-Fill** (`removeSolidBackgroundFloodFill`, 0 MB, <10 ms) + 1px anti-aliased edge feathering, preserving white foregrounds on white backgrounds.
  - Replaced `@mediapipe/tasks-vision` and `@imgly/background-removal` (AGPL-3.0) with a single unified **Apache-2.0** COEP-free (`numThreads = 1`) ONNX Runtime Web `1.21.0` stack supporting 3 permanently cached models in `CacheStorage` (`zeropdf-ai-models-v1`):
    - **Fast cutout** (`edgetools/u2netp`, 4.36 MiB): removed per-pass min-max normalization, added 16px-feathered ROI second pass (only when foreground area is 5%–85%), `suppressHaze`, **3-channel RGB Guided Filter** (`rgbGuidedFilter`), and full-res RGB preservation.
    - **Portrait studio** (`Xenova/modnet` `model_fp16.onnx`, 13.0 MiB, WebGPU+WASM): dynamic 512/768 (mult of 32) sizing + enclosed **interior hole-fill** (`fillInteriorHoles`) + RGB Guided Filter.
    - **HD cutout** (`Orangebot/ormbg-ONNX` `model_uint8.onnx`, 42.26 MiB, WebGPU+WASM): `1024×1024` with raw `[0.0, 1.0]` input normalization (`do_normalize: false`).
  - Replaced divide-by-small-alpha decontamination with **local confident-foreground estimation** (`decontaminateSafe`, `a > 0.92`) applied at original full resolution.
  - Added `<15 ms` zero-MB **Automatic Model Router** (`autoSelectBgMethod` + `removeAutoBackground`) classifying solid borders, dark mobile screenshot chrome, portraits, and cluttered scenes.
  - Added explicit `CacheStorage` read/write (`fetchModelCached` + `getCachedBgModels`).
- **`src/lib/bgRemoveClient.ts`:** Added clean client wrapper for background cutout warmup, native `FaceDetector` helper, and fallback execution.
- **`src/tools/ZeroImageStudio.tsx`:**
  - Switched default method on `/remove-background/` to **Auto** and default export format to lossless **PNG**.
  - Updated all 5 method labels and progress messages to clean, jargon-free user copy.
  - Added post-cutout **"Not crisp enough? Re-run with HD Cutout"** quick-action button when Auto picks Fast or Portrait.
- **`scripts/gen-seo-assets.mjs`, `public/sw.js`, `package.json`:** Updated Service Worker `AI_PREFIXES` for the 3 Apache-2.0 model URLs, regenerated SEO/SW assets, added direct `onnxruntime-web@1.21.0` dependency, and removed `@imgly/background-removal` and `@mediapipe/tasks-vision`.

---

### Build Fix, 23 MB Bundle Trim & Full Production Verification
- **IST Time:** 2026-12-10 06:17:48 IST (UTC+05:30)
- **UTC Time:** 2026-12-10 00:47:48 UTC
- **Changes:**
  - Created `src/components/PdfPreview.tsx`: live interactive PDF thumbnail preview component supporting lazy pagination (`maxInitial`, `thumbWidth`), click-to-select page ranges (`selected`, `onToggle`, `onPages`), and page organization controls (`order`, `rotations`, `onMove`, `onRotate`, `onDelete`) across all 6 PDF tool suites.
  - Created `src/lib/passportOutfits.ts`: clean vector SVG outfit overlays (`men`, `women`, `children`) and cached `drawOutfit` canvas renderer for the Passport Photo tool in `src/tools/ViralTrendsTools.tsx`.
  - Added `inspectPemCertificate` in `src/lib/cryptoEngine.ts`: zero-dependency ASN.1 DER X.509 certificate inspector (Subject, Issuer, Serial, Validity, Signature/Key Algorithms, SANs, Basic Constraints, SHA-256/SHA-1 fingerprints) for `pem-cert-inspector`.
  - Updated `src/lib/imageEngine.ts` to dynamically import `onnxruntime-web@1.21.0/dist/ort.webgpu.min.mjs` from jsDelivr on demand, removing the 23 MB `ort-wasm-simd-threaded.jsep.*.wasm` asset from `dist/`.
  - Verified full production build (`npm run build`): **1,854 pages built**, `0` ONNX `.wasm` files in `dist/`, `0` real `.map` leaks (5 intentional Honey SourceMaps attached by `scripts/harden-dist.mjs`), `0` third-party `jellykit`/`photobaer` references in `dist/`, and `dist/remove-background/index.html` + `dist/pro-photo-studio/index.html` verified.

---

### New Page: `/pdf-editor-pro/` (Sejda-Style Client-Side PDF Studio)
- **IST Time:** 2026-12-12 01:48:09 IST (UTC+05:30)
- **UTC Time:** 2026-12-11 20:18:09 UTC
- **Changes:**
  - Created `src/lib/pdfEditorSession.ts`: `DocumentSession` with 20-step undo/redo snapshot history, IndexedDB autosave/recovery, blank PDF creation, permanent content-stream text replacement (`removeTextInDoc`), interactive AcroForm fields, `/Link` annotations, shapes/annotations, destructive redaction, structural page tools (rotate, move, duplicate, delete, insert blank, merge), watermarks, page numbers/Bates, password protection, metadata, flatten/repair/invert, lazy on-demand OCR (`tesseract.js` loaded from CDN on click), and exports (PNG ZIP, Plain Text, DOCX, PPTX).
  - Created `src/tools/PdfEditorPro.tsx`: full Sejda-style studio workspace with clean upload/draft-resume hero, sticky top action ribbon (`Text`, `Links`, `Forms`, `Images`, `Sign`, `Whiteout`, `Annotate`, `Shapes`, `Redact`, `Select`, `More Tools`), contextual formatting bar, clickable inline editing of existing PDF text lines, draggable/resizable overlays, signature pad (draw/type/upload), collapsible page thumbnail rail, and live status bar.
  - Created `src/pages/pdf-editor-pro.astro` and added `/pdf-editor-pro/` to `scripts/gen-seo-assets.mjs` (`sitemap.xml`).
  - Verified clean production build (`npm run build`), `dist/pdf-editor-pro/index.html` generated, `0` real `.map` leaks, and zero internal library/engine jargon in visible UI copy.

---

### Responsive Mobile/Tablet/Desktop Redesign: `/pdf-editor-pro/`
- **IST Time:** 2026-12-12 02:21:19 IST (UTC+05:30)
- **UTC Time:** 2026-12-11 20:51:19 UTC
- **Changes:**
  - Redesigned `src/tools/PdfEditorPro.tsx` for mobile (375px), tablet (768px), and desktop (1024px–1440px+) while preserving 100% of features.
  - Replaced all emoji/Unicode toolbar glyphs with a consistent 1.85px-stroke inline SVG icon system (`Icon`).
  - Added auto-fit-to-viewport zoom calculation on PDF open + floating Page/Zoom/Fit pill accessible on every screen size.
  - Mobile & tablet (`<1024px`): compact single-row 52px top bar (Pages, Open, Undo, Redo, Save), slide-over Pages drawer, fixed bottom thumb-reachable 48px+ tool dock with safe-area padding (`env(safe-area-inset-bottom)`), expandable Tool Options sheet, and bottom-sheet modals for Signature and More Tools.
  - Desktop (`1024px+`): full Sejda-style single-row sticky top ribbon, inline contextual formatting bar, collapsible left thumbnail rail, and bottom status bar.
  - Removed landing hero eyebrow badge, upgraded all tap targets to 40–52px minimum, and added subtle persistent tap-outlines on detected PDF text lines for touch devices.

## 2026-12-12 02:35 IST (2026-12-11 21:05 UTC) — Fix `/pdf-editor-pro/` Text-Editing Bugs & Add GitHub Actions Cloudflare Pages Auto-Deploy
- **Fixed `/pdf-editor-pro/` text editing & rendering (`src/lib/pdfEditorSession.ts`, `src/tools/PdfEditorPro.tsx`):**
  - Stopped `onPointerDown` event bubbling on detected PDF text lines so clicking existing text no longer spawns a duplicate empty `"Type text here"` box.
  - Preserved exact baseline coordinates and applied drag deltas (`origBoxX`/`origBoxY`) when saving edited text, matching CSS ascent (`fontSize * 0.88`) for new text and adding a background-matched cover fallback if content-stream text removal matches 0 operators.
  - Added canvas border/interior color sampling (`sampleLineColors`) so editing text on colored banners (verified against `SATWIKPHYSICS.pdf`) preserves banner background color and contrasting text ink instead of painting white boxes.
  - Wired Font, Size, Bold, Italic, Color, and Permanent/Cover toolbar controls to live-update the selected text element without blurring the active textarea (`onMouseDown` focus preservation) and enabled auto-expanding text boxes.
- **Added GitHub Actions auto-deploy workflow (`.github/workflows/deploy.yml`):**
  - Automatically builds (`npm ci && npm run build`) and deploys `dist/` to Cloudflare Pages (`zeropdfs`) on every push to `main` (and via manual `workflow_dispatch`) using the repository secret `API`.

## 2026-12-12 03:15 IST (2026-12-11 21:45 UTC) — Browser-Verified `/pdf-editor-pro/` Canvas, Detection & Editing Fixes
- **Fixed concurrent PDF canvas render race & mobile DPR clipping (`src/tools/PdfEditorPro.tsx`):**
  - Added `renderTaskRef` cancellation so zooming or auto-fitting never throws a concurrent `pdf.js` canvas render error, eliminating mobile 2x DPR clipping and desktop right-edge gaps.
  - Decoupled `extractPageTextLines` into its own `useEffect` independent of zoom/canvas rendering so all clickable PDF text lines always detect reliably on desktop and mobile.
  - Fixed textarea `onBlur` race condition (`cur === el.id ? null : cur`) so clicking directly from one PDF text line to another never prematurely closes editing.
  - Upgraded `sampleLineColors` to dominant interior histogram sampling + inner-core ink bucketing so stacked colored banners (purple, orange, red, green) preserve exact banner backgrounds and text ink colors without bleeding.
  - Prevented invisible white-on-white new text boxes, eliminated contextual-bar layout jump, hid desktop floating zoom pill (`lg:hidden`), and verified end-to-end in headless Chromium on `SATWIKPHYSICS.pdf` (8/8 lines preserved, 0 console/page errors, 0 mobile overflow).

## 2026-12-12 10:48 IST (2026-12-12 05:18 UTC) — Fix Sejda Comparison Report Bugs (Z-01 to Z-06)
- **Z-01 & Z-05 (`src/lib/pdfEditorSession.ts`, `src/tools/PdfEditorPro.tsx`):** Upgraded `extractPageTextLines` to inspect real PDF font names via `page.commonObjs` and `tc.styles`, accurately mapping Serif (Times/Georgia/Cambria), Sans-Serif (Helvetica/Arial), and Monospace (Courier) fonts plus bold/italic flags, displaying an `Original: <Font>` badge and non-Latin glyph warning in the Text bar.
- **Z-02 (`src/lib/pdfEditorSession.ts`, `src/tools/PdfEditorPro.tsx`):** Fixed stale `version: 1` session collision on document re-open (`version: Date.now()`), added `detectingText` indicator, keyboard-accessible text hit targets (`role="button"`, `tabIndex`, Enter/Space), and guarded `onPointerDown`/`onClick` handlers so repeated opens and clicks always open inline editing reliably.
- **Z-03 (`src/tools/PdfEditorPro.tsx`):** Added single click-to-place default box support for Whiteout, Redact, Shapes, Links, Forms, and Annotations alongside drag-to-draw, plus explicit click-or-drag instructions.
- **Z-04 (`src/tools/PdfEditorPro.tsx`):** Pinned the `More` button on the right edge of the mobile bottom dock with a fade-scroll affordance on the horizontally scrollable tool strip so all tools are reachable with 0px viewport overflow on 393px phones.
- **Z-06 (Verified in real Chromium):** Verified 11/11 checks including real Blob export round-trip (Permanent Replace stripped old text, preserved 4 pages + 90° page rotation, 0 console/page errors).

## 2026-12-12 20:12 IST (UTC+05:30) / 2026-12-12 14:42 UTC — PDF Editor Pro Round 2 Bug Fixes (Z-07, Z-01, Z-03, Z-08, Z-09)
- **Z-07 (Critical Apply/Save Hang & Tab Crash):** Fixed infinite loop in `tokenizeContentStream` (`src/lib/pdfTextEdit.ts`) when encountering stray PDF delimiters (`)`, `]`, `>`, `{`, `}` such as `>>` in `/Artifact << /MCID 0 >> BDC` marked-content dictionaries), preventing renderer OOM crash to `about:blank`. Apply now completes in ~225ms and Save in ~18ms.
- **Z-01 (Embedded Subset Serif & Black Ink):** Updated `classifyFontMetadata` (`src/lib/pdfEditorSession.ts`) to classify stripped PDF BaseFont names (e.g., `AAAAAA+TimesNewRomanPSMT`) independently of browser `sans-serif` style fallbacks; updated `sampleLineColors` (`src/tools/PdfEditorPro.tsx`) to snap near-black ink (`r,g,b < 55`) to `#000000` and near-white (`> 225`) to `#ffffff`.
- **Z-08 & Z-03 (Blank-Area Text Click & Single-Click Whiteout):** Added `e.preventDefault()` on blank-area Text pointerdown so newly opened `<textarea>` is never immediately blurred, plus guarded `onOverlayClick` fallback so both real pointer clicks and synthetic `.click()` place new text boxes and default-sized Whiteout/Redact/Shape/Link/Form/Annotate boxes reliably.
- **Z-09 (Floating Move Handle):** Added visible `⋮⋮ Move` + `✕` drag handle bar (`data-move-handle`) above selected elements so users can drag inline text boxes while editing.
- **Verification:** Clean `npm run build` (`1872` pages, `0` real `.map` leaks), full real-Chromium CDP QA suite (`Z-01`, `Z-03`, `Z-04`, `Z-06`, `Z-07`, `Z-08`, `Z-09` all passed, `0` console/page errors).

## 2026-12-12 20:41 IST (UTC+05:30) / 2026-12-12 15:11 UTC — Deep Audit Engineering Upgrades (Verified Redaction, Lossless Target Compress, Local AVIF WASM, Bundled gifenc, Tesseract 7)
- **Verified Redaction (`src/lib/pdfEditorSession.ts`):** Replaced hardcoded `redactionVerified = true` with a real post-redaction text-extraction verification pass checking that 0 text items intersect any redacted region.
- **Lossless-First Target PDF Compression (`src/lib/pdfEngine.ts`):** Wired self-hosted `qpdf 12.3.2` lossless object-stream compression (`compressPdfLossless`) into `compressPdfToTarget` before any raster fallback, preserving crisp vector text across all 7 target-KB PDF compressors.
- **Self-Hosted Local AVIF WASM (`src/lib/imageEngine.ts`):** Switched `@jsquash/avif` encoder to load the already-bundled local `avif_enc.wasm?url` asset instead of fetching 3.4 MB from jsDelivr at runtime.
- **Bundled `gifenc` Replacing CDN `gif.js@0.2.0` (`src/lib/audioWork.ts`):** Eliminated two jsDelivr runtime fetches (`gif.js` + `gif.worker.js`) with bundled MIT `gifenc` (~6 KB, 5–10x faster, 100% offline).
- **Tesseract 7.0.0 Parity (`src/lib/pdfEditorSession.ts`):** Upgraded the last remaining `tesseract.js@5.1.1` straggler in PDF Editor Pro OCR to `tesseract.js@7.0.0`.

## 2026-12-12 21:39 IST (UTC+05:30) / 2026-12-12 16:09 UTC — Phase 2 Engine Upgrades (hash-wasm bcrypt, Local JXL/AVIF WASMs, Bundled mp4-muxer / gifuct-js / utif / pako)
- **WASM bcrypt (`src/tools/HandoffDataDevTools.tsx`):** Replaced pure-JS `bcryptjs` with lazy-loaded MIT `hash-wasm` (`bcrypt` + `bcryptVerify`, 10–30x faster native WASM hashing).
- **Self-Hosted Local JXL & AVIF WASMs (`src/tools/HandoffMediaViewerTools.tsx`, `src/lib/imageEngine.ts`):** Switched `jxl_enc` and `jxl_dec` to load the already-bundled local `?url` WASM assets and removed the dead jsDelivr fallback in AVIF.
- **Bundled Small Media Codecs (`src/lib/audioWork.ts`):** Bundled MIT `mp4-muxer`, `gifuct-js`, `utif`, and `pako` locally, eliminating 5 jsDelivr runtime fetches so GIF/MP4/TIFF tools work 100% offline.

## 2026-12-12 22:20 IST (UTC+05:30) / 2026-12-12 16:50 UTC — Phase 3 Engine Upgrades (PDFium Web Worker, jose RFC 7519 JWT, culori OKLCH)
- **PDFium Web Worker (`src/lib/pdfiumWorker.ts`, `src/lib/pdfiumEngine.ts`, `Vite-bundled @embedpdf/pdfium/pdfium.wasm?url (single 4.5 MiB hashed asset)`):** Self-hosted MIT/Apache-2.0 `@embedpdf/pdfium@2.15.1` (`4.64 MB` WASM, Cloudflare Pages free-tier safe) in a persistent off-thread Web Worker with zero-copy ArrayBuffer transfer and automatic `pdf.js` fallback, wired into `extractAllPagesText` (`src/lib/pdfEngine.ts`).
- **Standards-Compliant JWT (`src/lib/cryptoEngine.ts`, `src/tools/ExtraWasmSeoTools.tsx`):** Upgraded `decodeJwt` and `jwt-hs256-signer` from hand-rolled base64/HMAC to MIT `jose` (`SignJWT`, `jwtVerify`, `decodeProtectedHeader`) with automatic HS256 signature verification when pasting an existing token.
- **Wide-Gamut OKLCH Color Math (`src/lib/designEngine.ts`):** Upgraded `paletteFrom` to perceptually uniform OKLCH hue rotation and gamut clamping via MIT `culori` and exported `toOklchCss` / `toDisplayP3Css`.

---

## 2026-12-13 00:48 IST (2026-12-12 19:18 UTC) — Site-Wide SEO Architecture & 1,000+ Word Humanized Content System

- **Frameworks Applied:** `claude-seo` (deterministic 45-check `page_checks.py`, `content_quality.py`, `metadata_template.py`, 2026 Schema rules), `seomachine` (H1/H2/H3 hierarchy, natural keyword integration, metadata length discipline), and `humanizer` v4.0 (zero AI tells, zero filler, zero internal engine names).
- **Technical SEO Fixes (`src/layouts/BaseLayout.astro`, `src/pages/index.astro`, `src/pages/[lang]/index.astro`, `src/pages/404.astro`, `src/pages/settings.astro`, `public/og-image.png`, `scripts/gen-seo-assets.mjs`):**
  - Scoped `hreflang` alternates strictly to `/` and `/[lang]/` hubs (fixed `hreflang-missing-self` across all 923 tool pages and 13 category hubs).
  - Generated crisp `1200x630` `public/og-image.png` and wired `og:image:width`, `og:image:height`, `og:image:alt`, and full `twitter:*` card tags.
  - Added `noindex, follow` (and omitted canonical) on `404.astro` and `settings.astro`.
  - Shortened over-length titles (`<= 60` chars) on homepage, comparison pages, and guide pages; added `/tools/` and `/pdf-editor-pro/` to `sitemap.xml`.
- **Rich Linked Schema `@graph`:**
  - Homepage: `Organization` (`#org`) + `WebSite` (`#website` with `SearchAction`).
  - All 923 tool pages + `pdf-editor-pro.astro`: `WebApplication` (category-mapped `applicationCategory`, `isAccessibleForFree: true`, `featureList`, `publisher: #org`) + `WebPage` + `BreadcrumbList` (omitting deprecated `HowTo` and retired `FAQPage` rich-result claims).
  - All 13 category hubs (`src/pages/category/[cat].astro`): `CollectionPage` + `ItemList` + `BreadcrumbList`, fixed H1→H2→H3 hierarchy, and added humanized category overviews.
- **1,000+ Word Humanized Tool Content (`src/lib/toolSeoContent.ts`, `src/pages/[slug].astro`, `src/pages/pdf-editor-pro.astro`):**
  - Built domain-aware SEO content engine covering all 923 tools (1,130–1,566 words per tool page, `filler_score: 0`, `ai_pattern_score: 0`, `templated_ratio: 0.0`), non-templated 32–60 char titles & 130–155 char descriptions, companion workflow internal links, and 5 tool-specific FAQs per page.

## 2026-12-13 02:45 IST (2026-12-12 21:15 UTC) — Handoff Audit, Verification Meta Cleanup & 6 New Student/PDF Tools
- Audited `zeropdf-handoff-guide (2).md` against `origin/main` (`22576c3`, 935 tools); confirmed duplicates/already-shipped items were skipped (`split-pdf-in-half`, `file-hash`, `edit-pdf-metadata`, `gpa-calculator`, `cgpa-calculator`, `attendance-calculator`, `pomodoro-timer`, `citation-generator`, `ai-humanizer`, `flashcard-maker`, `ManualErase`, `html-to-pdf`, `javascript-minifier`, `timer`, `time-calculator`, `markup-calculator`).
- Removed regressed `<meta name="google-site-verification" ... />` from `src/layouts/BaseLayout.astro`.
- Added 6 genuinely missing, zero-duplicate Student + PDF tools (`src/tools/StudentPdfBatchTools.tsx`, wired via `src/tools/ViralTrendsTools.tsx` and registered in `src/data/tools.ts`, bringing total to 941 tools):
  1. `deskew-pdf` — Auto-detect (-15° to +15°) & manual PDF page straightening with live alignment grid preview.
  2. `grayscale-pdf` — Standard Grayscale, High-Contrast Ink Saver, and Pure B&W Print threshold PDF converter with live preview.
  3. `pdf-bookmarks-creator` — 100% lossless structural PDF `/Outlines` bookmark tree editor (reads existing outlines, supports nested chapters/sub-sections, bulk import, and `/PageMode /UseOutlines`).
  4. `study-timetable-builder` — Interactive Mon–Sun weekly study & class timetable grid with localStorage persistence, subject hour summary, PNG export, and print/PDF view.
  5. `spaced-revision-planner` — 1-3-7-14 exam spaced-repetition study planner with live countdown, completion tracking, one-click "I Missed Today" rebalance, and CSV export.
  6. `readability-score-checker` — Real-time Flesch Reading Ease, Flesch-Kincaid, Gunning Fog, SMOG, Coleman-Liau, ARI, reading/speaking time, and long-sentence/passive-voice highlighter.
