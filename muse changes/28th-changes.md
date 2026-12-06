# 28th changes — PDF batch: 25 fix-list items, live-verified 19/19

Deployment chain: `a24e94dc` (first pass, 15/19) → `ae467e25` (4 fixes) → `12d5a03d` (render nudge + diagnostics) → `aceb44ea` (bitmap fix — extract-images PASS). Final verification 2026-12-06 21:32–21:34 IST.

## What was wrong

25 open fix-list PDF items. Most were aliases in `src/lib/slugAliases.ts` that made distinct tools render as one canonical page, plus several tools whose engines were stubs or broken.

## Fixed in this batch

- **pdf-size-analyzer** (hosts pdf-page-dimensions, pdf-version, pdf-word-counter, pdf-attachments, pdf-color-space, pdf-fonts, pdf-structure): new `analyzePdfFull` in `src/lib/pdfEngine.ts` — version, metadata, per-page dimensions (pt/in/mm) + rotation + word counts, total words, fonts via pdf.js `setFont` ops + commonObjs real names + raw subtype/embedded scan, attachments, colour-space raw counts, outline with page numbers, size breakdown. Verified on inspector.pdf: PDF 1.7, 29 words, Helvetica + Helvetica-Bold not embedded, attachment note.txt 16 B, bookmarks Chapter One p.1 / Chapter Two p.2.
- **delete-blank-pages**: `detectBlankPages` (0.5-scale render, ink < 0.2% = blank). Verified: blank p.2 found, 3 → 2 pages.
- **extract-pdf-pages**: odd/even split ZIP (`splitOddEvenPdf`).
- **multiple-pages-per-sheet / pdf-booklet**: `bookletPdf` (pad to ×4, imposition order, dashed fold line).
- **pdf-to-tiff**: `encodeTiff` in `convertEngine.ts` (hand-written uncompressed little-endian TIFF, 10 IFD entries). Verified: real TIFFs, 33.17 MB for test.pdf at 200 DPI.
- **pdf-unlock**: vector re-save when the file has no /Encrypt (3.2 KB → 2.4 KB, NOT a ~195 KB raster); raster only for genuinely encrypted files.
- **redact-pdf**: redact-all-matches button (SECRET-12345, 3 matches on 3 pages, destructive raster re-render 42.6 KB). Caveat: text layer not byte-inspected — the browser can't re-upload downloads.
- **fill-pdf-form**: real AcroForm fill via PDFCheckBox (fillable.pdf: full_name + email + subscribe checkbox, flattened, 3.8 KB). Caveat: not visually re-opened.
- **chat-with-pdf**: local mode `localPdfAnswer` (extractive Q&A, word-overlap scoring, top-5 passages with page numbers). "What is this document about?" honestly returned no-match.
- **pdf-to-pdfa**: XMP stream via `doc.context.flateStream`, OutputIntent GTS_PDFA1 + embedded sRGB ICC (`src/lib/srgbIcc.ts`, minimal 600-byte profile). Honestly reports 2 unembedded fonts, so NOT strictly compliant — said so on the page.
- **split-by-bookmarks**: bookmark list + 2-part split.
- **compress-to-50kb**: `compressPdfToTarget` (lossless first, 8-rung ladder to [0.35, 0.15, grayscale], honest `{reachedTarget, smallestBytes, attempts}`). test.pdf already under; Polymers deck honestly "NOT reachable: smallest achievable 136.3 KB after 8 passes".
- **pdf-viewer**: renders Organize PDF Pages with real thumbnails.
- **pdf-to-webp** (was FAIL, fixed): `/pdf-to-webp/` was aliased to `pdf-to-png` in BOTH `PDF_FROM_ALIAS` and `DEAD_SLUG_REDIRECTS`, so the page never existed. Removed both alias lines, added a real tools.ts entry (module `from-pdf`), added the slug to the DPI-controls list. Verified: real WebP ZIP, 130.1 KB at 200 DPI.
- **handwriting-to-pdf** (was FAIL, fixed): OCR died at "loading tesseract core (0%)" — `tesseract.js-core@5/dist/tesseract-core.wasm.js` 404s; the core files live at the package ROOT, not /dist/. Pinned corePath to `tesseract.js-core@5.1.0/tesseract-core.wasm.js` (verified 200) and tesseract.js script + worker to `@5.1.0`. Verified: all 4 handwritten lines recognised, OCR confidence 95%, typed PDF downloaded.
- **pdf-restrict** (was FAIL, fixed): `/pdf-restrict/` was aliased to `encrypt-pdf` in BOTH `PDF_SECURITY_ALIAS` and `DEAD_SLUG_REDIRECTS`, so `isRestrict` was always false and the empty-open-password rule fired. Removed both alias lines, added a real tools.ts entry (module `security`), extended the encrypt branch and UI conditions to include `pdf-restrict`, output named `*_restricted.pdf`. Verified: owner-only password, "printing allowed, copying blocked, editing blocked; opens without a prompt".
- **extract-images** (was FAIL, fixed in three rounds — see below): real embedded-image extraction via pdf.js, PNG output in a ZIP, deduplicated by name+size.

## extract-images: the three-round fix (worth remembering)

Round 1 — the throw. `extractEmbeddedImages` called `page.objs.get(name) || page.commonObjs.get(name)` synchronously. pdf.js `PDFObjects.get()` THROWS when the object isn't resolved yet, and `page.objs.get()` throws for global (`g_*`) images before the `||` fallback can even run. Node probe on the Polymers deck reproduced it exactly (`g_d0_img_p2_1`). Fix: commonObjs first, try/catch, else await via the callback form of `get()` with a 5 s timeout. The throw was gone — but the tool still returned 0 images.

Round 2 — the silent zero. The worker decodes image XObjects ASYNCHRONOUSLY (`buildPaintImageXObject` schedules the decode in a `.then()` after `addImageOps`), so `getOperatorList()` resolves before images arrive. Added a per-page render nudge (0.5-scale render forces the worker to load every image) + retry, plus diagnostics in the status (`[checked 34 pages, 77 image ops, 0 resolved, 77 unresolved]`). Still 0 resolved — the diagnostics proved the ops were found but nothing resolved, which ruled out "no images" and pointed at the image objects themselves.

Round 3 — the bitmap. In a real browser pdf.js decodes images to an **ImageBitmap** (`createImageData(false, isOffscreenCanvasSupported=true)`), with NO `.data` array; in node (fake worker) it decodes to a `Uint8ClampedArray` in `.data`. The code required `img.data`, so every browser image was skipped. Fix: accept `img.bitmap` too and `drawImage` it straight to canvas. Verified: **"Extracted 47 embedded image(s) as PNGs (9.34 MB)"**, ZIP `polymers_compress_0_6ivn_embedded_images.zip`, files named `page_001_img_p0_1_743x234.png` etc.

Why 47 and not 77: the 77 ops deduplicate to 47 unique images — one global image (`g_d0_img_p2_1`, the deck's repeated header/logo) appears on 31 of the 34 pages. Verified in node: distinct name|size keys = 47. The tool is correct; 47 is the right count.

## Files changed

- `src/lib/pdfEngine.ts` — `analyzePdfFull`, `detectBlankPages`, `bookletPdf`, `extractEmbeddedImages` (awaitable resolve + render nudge + bitmap path + diag), `splitOddEvenPdf`, `compressPdfToTarget`, `localPdfAnswer`.
- `src/lib/convertEngine.ts` — `encodeTiff`, webp/tiff in `pdfToImagesZip`.
- `src/lib/srgbIcc.ts` — new, minimal sRGB ICC.
- `src/lib/pdfCryptoSign.ts` — `encryptPdfWithPassword` with 8 permission flags.
- `src/lib/slugAliases.ts` — `pdf-to-webp` and `pdf-restrict` un-aliased (both maps each).
- `src/data/tools.ts` — real entries for `pdf-to-webp` and `pdf-restrict` (874 tools total).
- `src/tools/ConvertFromPdfTools.tsx` — extract-images, pdf-to-webp/tiff, handwriting OCR paths (tesseract 5.1.0).
- `src/tools/SecurityPrivacyTools.tsx` — pdf-restrict branch + UI.
- `src/tools/EssentialPdfTools.tsx` — inspector panel, blank-detect, odd/even, booklet, compress honesty.
- `src/tools/EditAnnotateTools.tsx` — redact-all, fill-form.
- `src/tools/AiSmartTools.tsx` — chat-with-pdf local fallback.
- `src/tools/HandoffMediaViewerTools.tsx` — pdf-to-pdfa rewrite.

## Verification

19/19 PASS across three live runs (deployments `a24e94dc`, `ae467e25`, `aceb44ea`), fixtures in `~/workspace/zeropdfs-audit/fixtures/` (blank-pages.pdf, secret-3pp.pdf, fillable.pdf, inspector.pdf, handwriting.png) + the Polymers deck. IMG fix re-checks in the same runs: image-effects Cinematic preset works, image-crop output named `photo_cropped.webp`.
