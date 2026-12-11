# 43rd changes — Screenshot Editor (new tool, todo line 13)

Ordered 2026-12-11 02:48 IST, built by the watchdog resume 2026-12-11 04:03–04:10 IST.
Top PENDING NOW item: a ClearCrowds-like screenshot editor.

## What was built

New tool `screenshot-editor` (Image & Design, module `zp-image`), tool count 878 → 879.

- `src/components/ScreenshotEditor.tsx` (new, ~700 lines) — the whole editor.
- `src/data/tools.ts` — new ToolDef entry (`screenshot-editor`, "Screenshot Editor").
- `src/tools/ZeroImageStudio.tsx` — `if (s === 'screenshot-editor') return <ScreenshotEditor tool={tool} />;` branch, same pattern as `gemini-watermark-remover`.

Research base (spec only, no copied files): `~/workspace/competitor-research/clearcrowds.com/EDITOR-SPEC.md` — live browser run 2026-12-11 02:51–03:01 IST on the user's own screenshot, plus page + 87/88 resources downloaded. Dedupe check first: our existing `screenshot-studio` is a mockup/window-frame tool, NOT an editor — `screenshot-editor` is a genuinely new function, not a duplicate.

## Features (ClearCrowds logic, reimplemented natively, fully local)

- **Edit existing text in a screenshot (the core mechanic).** Upload → Tesseract.js (lazy-loaded from jsDelivr on demand, same CDN lazy-load pattern as `imageEngine`'s onnxruntime) OCRs the image; words on the same line are grouped into fragments ("9 updates available" is one fragment, not three words). Each fragment becomes a clickable blue box on the canvas. Click → "Edit text" dialog ("Replace with" pre-filled, font/size/weight/colour/italic/underline/align). Apply erases the original glyphs by inpainting the box with the median colour sampled from its border ring, then draws the replacement at the matched size/colour. Replaced fragments turn green and stay re-editable.
- **Add text** — centred "Your text" element (Inter, bold), draggable, with the same font/size/colour panel.
- **Shapes** — rectangle, ellipse, line, arrow; fill/border colour, border width, draggable, resizable via the panel.
- **Privacy blur / pixelate** — drag a blur or pixelate area over anything to hide; mode switchable afterwards.
- **Crop** — drag a rect on the image, or presets: Square 1:1, Portrait 4:5, Story 9:16, Wide 16:9, ID 35×45, US passport 51×51, Full image. Crop is a render transform, so every overlay stays in image coordinates and undo works.
- **Filters** — brightness / contrast / saturation / grayscale / sepia sliders + Grayscale / Sepia one-tap presets.
- **Undo/redo** (60-deep, covers edits/texts/shapes/blurs/filters/crop), zoom 0.5–2×, live interactive preview canvas below the upload.
- **Export** — PNG (lossless) or JPG, free, **no watermark**, nothing leaves the browser. Caption/signature overlay supported via the shared `CaptionOverlay` (off by default).
- **Honest limits, stated in the tool itself:** OCR is English-only and on-device; font matching is approximate (size/weight/colour sampled, family picked from Roboto/Inter/system); inpainting fills flat backgrounds cleanly and only approximates busy ones. ClearCrowds does server-side AI inpainting; a browser-only tool cannot do that.

## Build / deploy

- Build: `node scripts/gen-seo-assets.mjs && astro build && node scripts/harden-dist.mjs` — exit 0, **1856 pages** (was 1854), sitemap 914 URLs.
- Chunk check: `ZeroImageStudio.DbiIv0CQ.js` contains the editor strings ("Drop a screenshot here", "Crop presets", "Download edited image", "tesseract"); **0 bare names** for every imported helper (`fileToImage`, `downloadBlob`, `formatBytes`, `stripExt`, `DropZone`, `LoadingState`, `CaptionControls`, `defaultCaption`, `drawCaptionOnCanvas`) — no unbound-global risk.
- Harden: 0 real .map leaks across 1955 dist files.
- Deployed via `cf_pages.py`: deployment **`c9dbbca8`** — https://c9dbbca8.zeropdfs.pages.dev. Curl-verified live: `/screenshot-editor/` 200, chunk 200, Tesseract CDN (`tesseract.min.js` @5.1.1) 200.

## Live verification — PENDING (browser task running)

- Browser task `9de0c61e` dispatched 2026-12-11 ~04:10 IST with the user's screenshot (`1000203206_0_wncf.jpg`, phone notification shade): page load → OCR detect → click fragment → replace text → add text / blur area → crop preset → download PNG. 25-min limit, report-partial, stop-not-hang if the upload approval blocks.
- Result: _to be filled in when the task returns._
- Todo line 13 stays unchecked until this verification passes; README / your-audit.md / full-fix-list.md updates and the GitHub push wait on it too.

## OCR fix — root cause found by live verification (2026-12-11 07:00–07:10 IST)

Live check on preview c9dbbca8: 4 of 6 steps passed in THREE browsers (device, cloud 1, cloud 2) — load, upload, all editing controls, PNG export all PASS. OCR text detection FAILED reproducibly every time: the engine showed "Loading the text-recognition engine…" stuck at 0%, then "Text detection failed", "Select text (0)" disabled. The text-edit step could not be tested.

Root cause (verified by curl): `corePath` pointed at `https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract-core.wasm.js`, which returns **404** — the WASM core is NOT in the tesseract.js package. The correct file lives in the separate package `tesseract.js-core@5.1.0/tesseract-core.wasm.js` (200, 4.7 MB). The worker loaded, then failed fetching the core, so every recognition threw. The correct pattern already existed in the codebase (`src/tools/ConvertFromPdfTools.tsx:161`, a live-verified OCR tool).

Fix in `src/components/ScreenshotEditor.tsx`:
- New `TESSERACT_CORE` constant = `https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0/tesseract-core.wasm.js`; `corePath` now uses it.
- Logger now maps the load phases to progress (loading core 5–25%, initializing 25–40%, loading language data 40–70%, preparing 70%) so the bar no longer sits at 0% while loading.
- On OCR failure the footer status now says "Text detection failed." instead of contradicting the banner with "Detecting text…".

Build: exit 0, 1856 pages, harden 0 leaks. Fixed chunk `ZeroImageStudio.D2FtOJae.js` contains `tesseract.js-core@5.1.0`; 0 refs to the old wrong URL in dist; 0 bare names for loadTesseract/medianColor/groupWords/runOcr.
New preview: `0a06c02b` — https://0a06c02b.zeropdfs.pages.dev/screenshot-editor/ (200, serves the fixed chunk). Re-verification dispatched 07:10 IST on the new preview (browser-task:90768aca), same screenshot, OCR-first. A fresh upload card for the 0a06c02b origin needs the user's approval within minutes. Closeout (todo line 13, docs, push, production deploy) waits on that result.

Re-verification attempt 2 TIMED OUT (2026-12-11 09:19 IST): browser task 90768aca ended after ~2h09m waiting on the upload-approval card for the 0a06c02b origin (requested 07:11 IST, never approved). Page load confirmed on the new preview (H1, dropzone, "Choose file", no visible errors), but the screenshot upload never completed (stale reference / aborted transfer errors), so OCR and the edit/export checks were NOT reached. The OCR fix itself is still unverified — a fresh check needs the user present to approve the card within minutes.

## Text-colour bug — replacement renders invisible on dark screenshots (found 2026-12-11 11:32 IST)

Focused re-test (60773065) on preview 0a06c02b: the "9"→"12" edit applied and persisted, the old "9" was erased cleanly, but NO "12" was visible — the export's title read just "updates available". I verified it myself by cropping the exported PNG: the "9" is gone, nothing in its place. (The browser wrongly claimed the title had no "9" — the original crop proves "9 updates available" is really there; the "9" clicked WAS the title digit.)

Root cause: `sampleTextColor` always took the DARKEST third of pixels inside the fragment box, assuming dark text on light. On a dark notification shade the text is white on near-black, so it returned the BACKGROUND (#1f2124) and the replacement was drawn near-black on near-black. Reproduced offline on the real screenshot pixels: old rule → (29,30,32) on the "9" box; new rule → (224,225,229).

Fix in `src/components/ScreenshotEditor.tsx`:
- `sampleTextColor` now takes the colour most different from the surrounding background (border-ring median = inpaint fill), thresholded at half the max distance so loose boxes around small words still work (a "farthest third" fails there — proven by a synthetic test). Fallback is max-contrast black/white by background luminance. Verified offline: real "9" box tight AND loose → near-white; synthetic white-on-black → light, black-on-white → dark.
- Fragment boxes are outline-only now (the 14% blue fill dimmed small text underneath).
- Fragment tooltip shows the replacement after an edit ("12" (was "9") — click to edit).
- "Add text" default colour is now max-contrast against the background where it lands (same invisible-on-dark bug class).

Build: exit 0, 1856 pages, harden 0 leaks. Fixed chunk `ZeroImageStudio.vC378z3o.js`, 0 bare names. New preview: `c4becffd` — https://c4becffd.zeropdfs.pages.dev/screenshot-editor/ (200, serves the fixed chunk). Verification dispatched 11:36 IST on the new preview (browser-task:8b5bac5a), same "9"→"12" test with the colour explicitly checked. A fresh upload card for the c4becffd origin needs the user's approval within minutes. Closeout (todo line 13, docs, push, production deploy) waits on that result.

## Phrase-grouping bug — "9" stayed a lone fragment, replacement too small (found 2026-12-11 12:15 IST)

Colour-fix verification (8b5bac5a) on preview c4becffd: ALL CHECKS PASSED — dialog colour #e0e1e5 (exactly the offline prediction 224/225/229), "12 updates available" visible in white bold in place, old "9" erased, PNG downloaded (738 KB), no watermark, OCR 70 fragments. One cosmetic note: the "12" rendered slightly smaller than the surrounding title (dialog Size 20).

Root cause: `groupWords` only merged a word into the LAST fragment and only to its right. Words sort by y0, and the digit "9" sorts AFTER "updates" (its y0 is a few px lower), so when "9" arrived it sat to the LEFT of the "updates available" fragment and the `w.x0 >= last._x1 - 2` test rejected the merge. "9" stayed a lone fragment with a short box → fontPx 20 instead of ~29.

Fix: the merge now scans recent fragments and merges on either side, keeping reading order (prepend when the word sits left). Verified offline with realistic Tesseract boxes: fragments are now "Silent", "9 updates available" (h=42, fontPx=33), "16 minutes ago", "Google, Brave".

Build: exit 0, 1856 pages, harden 0 leaks. Fixed chunk `ZeroImageStudio.BoFwO4mP.js`, 0 bare names (groupWords, sampleTextColor, sampleBorderColor, medianColor, openEditDialog, applyEditDraft). New preview: `18c873e8` — https://18c873e8.zeropdfs.pages.dev/screenshot-editor/ (200, serves the fixed chunk). Verification dispatched 12:19 IST on the new preview (browser-task:df077285), whole-phrase edit "9 updates available" → "12 updates available" with size-match checked. A fresh upload card for the 18c873e8 origin needs the user's approval within minutes. Closeout (todo line 13, docs, push, production deploy) waits on that result.

## Grouping over-merge — junk "GC" joined the title, size blew up to 80px (found 2026-12-11 12:24 IST)

Verification (df077285) on preview 18c873e8: grouping improved (no lone "9") but FAILED — the fragment read "GC 9 updates available" (a junk word misread from the Play icon / "2" badge area merged in), dialog Size showed 80px, and the replacement rendered 2.5–3x too large, running off the image edge and overlapping the body line below. Earlier fixes held (OCR loads, white colour). PNG export passed.

Root cause: the scan-back merge had no height check — the "GC" word's box is ~100px tall (icon area) vs the ~40px title line, and the 1.4×h gap tolerance scaled with that tall box, so it merged. The merged box height (~102px) then set fontPx = 80.

Fix in `src/components/ScreenshotEditor.tsx`:
- Merge guard: a word joins a fragment only if its height is within 0.45×–2.2× of the fragment's median word height (a ~100px icon misread can't join a ~40px line).
- Font size now comes from `medH` (median word height, stored on the fragment) instead of the merged box height, so one tall outlier can never inflate it.
- Verified offline with realistic Tesseract boxes incl. the junk "GC": fragments are "Silent", "GC" (separate), "9 updates available" (medH=40, fontPx=31), "16 minutes ago", "Google, Brave".

Build: exit 0, 1856 pages, harden 0 leaks. Fixed chunk `ZeroImageStudio.Cg40d5kP.js`, 0 bare names (groupWords, medianNums, sampleTextColor, sampleBorderColor, medianColor, openEditDialog). New preview: `f9cb9b93` — https://f9cb9b93.zeropdfs.pages.dev/screenshot-editor/ (200, serves the fixed chunk). Verification dispatched 12:28 IST on the new preview (browser-task:928b7fb2), whole-phrase edit with the fragment text and size explicitly checked. A fresh upload card for the f9cb9b93 origin needs the user's approval within minutes. Closeout (todo line 13, docs, push, production deploy) waits on that result.

## Font-size factor — 0.78x undershoots, live medH 26 vs true ~31px (found 2026-12-11 12:33 IST)

Verification (928b7fb2) on preview f9cb9b93: grouping guard PASSED (fragment exactly "9 updates available", "GC" separate) but the dialog showed Size 20px and the replacement rendered visibly smaller than the neighbouring titles "Altare"/"ChatGPT" and even its own body line. PNG export passed.

Root cause: the 0.78x factor assumed the OCR word-box height equals the real glyph height. It doesn't — Tesseract's boxes run ~0.84x the visual span (they clip anti-aliased edges). Proof: the deployed chunk was verified to contain `Math.round(.78*(e.medH??e.h))` (so medH was live), the dialog's 20px implies live medH ≈ 26, and PIL measurement of the screenshot's own pixels puts the title glyphs at 31px tall (rows 915–945) — ClearCrowds measured the same title as Roboto 33. (The Node Tesseract.js replication was abandoned: the browser bundle needs a Web Worker, not available in plain Node.)

Fix: factor 0.78 → 1.2 in `openEditDialog` (`fontPx = max(10, round(medH * 1.2))` → 26 × 1.2 ≈ 31px for this title).

Build: exit 0, 1856 pages, harden 0 leaks. Fixed chunk `ZeroImageStudio.DfOh1UZg.js`, 0 bare names. The build+deploy command was interrupted by a VM restart after the build (deploy never ran); recovered by deploying the already-built dist — verified the chunk contains `Math.round(1.2*(e.medH??e.h))` before deploying. New preview: `498a5090` — https://498a5090.zeropdfs.pages.dev/screenshot-editor/ (200, serves the fixed chunk). Verification dispatched 12:40 IST on the new preview (browser-task:d6bf1e03), same whole-phrase edit with the dialog size and size-match explicitly checked. A fresh upload card for the 498a5090 origin needs the user's approval within minutes. Closeout (todo line 13, docs, push, production deploy) waits on that result.

## FINAL VERIFICATION — all checks passed on preview 498a5090 (2026-12-11 12:40–12:58 IST)

Browser task d6bf1e03, 18m: (a) fragment exactly "9 updates available" — PASS (51 fragments, no GC, no lone 9); (b) dialog Size **31px** — PASS (Roboto, weight 700, colour #dfe0e4; inside the 29–33px target); (c) "12 updates available" visible in place, size-matched to the neighbouring titles "Altare" and "ChatGPT", clearly larger than its own body line, fully inside the image, old title fully erased, no overlap — PASS; (d) PNG export 730 KB, free, no watermark — PASS; (e) page loads clean, OCR normal.

Independent check by the main agent on the exported PNG (`browser-download-20261211T072800..._edited.png`, 746,977 bytes): the Play Store card crop shows "12 updates available" in white bold at the right size in place; the replacement glyph span measures 30px tall vs the original's 31px — essentially identical. No ghosting.

One cosmetic note from the run: in a 1920×959 browser window the editor canvas is wider than the viewport, so long body lines run past the visible edge while scrolling (page-layout overflow in the editor view, not the image — the replacement title itself is fully visible). Left as a follow-up, not a blocker.

CLOSEOUT: todo line 13 ticked; README.md (879 tools, 1856 pages, batch-43 section), your-audit.md (batch-43 entry), full-fix-list.md (batch-43 totals line + new-tool entry; counts unchanged DONE 416 · FIXED 12 of 428 — the screenshot editor is a new tool outside the 428 counted region) and MEMORY.md updated together; all pushed to gogibeta/zeropdfs; production deployed and verified on zeropdf.cv/screenshot-editor/ with the fixed chunk `ZeroImageStudio.DfOh1UZg.js`.
