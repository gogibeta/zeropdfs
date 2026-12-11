# 52nd Changes — Screenshot Editor Rebuilt from THRISHAL12345/photo-text-editor (2026-12-12)

User order 2026-12-12 00:43 IST: clone https://github.com/THRISHAL12345/photo-text-editor and
rebuild our screenshot editor from it — exact all features, all same logic, more optimised, UI like
our other pages, fully removing the existing editor's code. This supersedes the 2026-12-11 14:25
hands-off order (the user was fixing it with a different agent then); his direct order now is the
rebuild. The repo was cloned to `~/workspace/competitor-research/photo-text-editor/` and read in
full before implementation. Per the standing exact-logic rule, its code is a feature/logic spec:
analysed and reimplemented natively in TypeScript — no repo JS/CSS/files pasted into our repo.

## What was replaced

- **Old editor (batch 43, ClearCrowds-style) fully removed.** `src/components/ScreenshotEditor.tsx`
  rewritten from 58,485 bytes / 1,115 lines to 53,973 bytes. `src/tools/ZeroImageStudio.tsx`
  untouched (111,917 bytes, sha `59c2e00f94…` — it routes to the editor, it is not the editor).
- **Dropped on purpose, because they are not in the repo's feature set:** add-text, shapes,
  blur/pixelate, crop presets, filters, caption overlay, JPG export. If the user wants any of them
  back, that is a follow-up — they were not silently re-added. The tool description in
  `src/data/tools.ts` now advertises the repo's feature set instead of the removed one.
- **New native modules** (ports of the repo's logic, same algorithms, same constants):
  - `src/lib/photoTextOcr.ts` — one serialised Tesseract worker; two detection passes (plain
    grayscale + "region ink": box blur → flat-region detection → union-find over connected flat
    pixels → multi-source BFS from large background regions → ink distance from nearest background
    colour); upscaling (region mode by height, capped 4×; full image 2× to 2.5 MP, 1.5× to 5 MP,
    else 1×); PSM 11 Screenshot/UI, PSM 3 Document, PSM 6 region re-reads;
    `preserve_interword_spaces: '1'`, `thresholding_method: '0'`; word filter (conf ≥ 40,
    non-alphanumeric needs ≥ 85, min height 4 / width 2); cross-pass dedupe by overlap ratio
    > 0.4 keeping higher confidence; line grouping by vertical overlap + height similarity +
    horizontal-gap limits + colour distance; line kept at conf ≥ 55, or length ≥ 4 and conf ≥ 45.
  - `src/lib/photoTextAnalyze.ts` — background = median of a ring around the box; text colour =
    median of pixels ≥ 85% of the 98th-percentile distance from background; low-contrast fallback
    picks black/white; ink coverage by projecting pixels onto the background→text vector; ink box
    from coverage > 0.45; centred-in-shape detection (walks outward in 4 directions, solid edges +
    symmetric margins — centred button/pill text stays centred); erase = flat fill on uniform
    backgrounds, inverse-distance inpainting from nearest clean pixels in 4 directions + sampled
    background grain on varying backgrounds.
  - `src/lib/photoTextFonts.ts` — system candidates (Segoe UI, Arial, Helvetica Neue, Helvetica,
    SF Pro Text, Calibri, Verdana, Tahoma, Trebuchet MS, Times New Roman, Georgia, Consolas,
    Courier New) + Google candidates (Inter, Roboto, Open Sans, Lato, Montserrat, Poppins, Noto
    Sans, Source Sans 3, Nunito Sans, IBM Plex Sans, Merriweather, Playfair Display, Roboto Mono,
    JetBrains Mono); per-family stylesheet links + `document.fonts.load` to force download;
    installed-font probing by probe-string widths; alias dedupe by width signature at weights 400
    and 700; uploaded `.ttf/.otf/.woff/.woff2` parsed from filename (family/weight/italic/variable),
    registered via `FontFace`, "(uploaded)" suffix on name clashes.
  - `src/lib/photoTextFontMatch.ts` — two-stage matching: stage 1 tries every family/weight with
    two hypotheses (size fitted to word widths; size fitted to height with letter spacing filling
    width), rendered in detected colour on detected background, scored by blurred-mask soft IoU +
    height/letter-spacing penalties, shortlist 4; stage 2 refines size + sub-pixel offset on exact
    pixels; long lines match on ~first 220px of words; fallback Arial/first candidate, weight 400,
    size `max(6, inkHeight / 0.72)`.
  - `src/lib/photoTextTesseract.ts` — lazy Tesseract loader (script/worker/core from jsDelivr,
    language data from tessdata.projectnaptha.com). The core path matters: the WASM core is NOT in
    the `tesseract.js` package — pointing at its `dist/` path 404s and kills recognition.
  - `public/screenshot-editor-sample.png` — the repo's own sample (544,419 bytes) for "Try a sample".

## Features (all of the repo's, in our tool-page UI)

Upload, drag-and-drop, paste (Ctrl+V), "Try a sample"; automatic text detection with Tesseract.js;
detection modes Screenshot/UI, sparse text, Document/paragraphs; detected lines as boxes on the
image + a filterable Detected-text list; click a box or list item to edit; per-line editor (original
text + OCR confidence, new text, matched font, weight, size px, letter spacing, colour, left/centre/
right, nudge X/Y, italic, Re-match font, Erase text, Reset line); find & replace across all lines
(match-case toggle, match/line counts, matching boxes highlighted, replace-all); undo/redo for
typing, moves, style changes, replace-all, resets and region replacement (rapid same-kind edits on
the same item merge into one step; 200 deep); + Font (upload fonts for matching, droppable); +
Region (drag a box around missed text; empty editable box if nothing is recognised); Boxes toggle;
Hold to compare; zoom out/fit/zoom in; Reset all; Copy edited image; Download PNG at full
resolution; drag text to move it; arrow-key nudge (Shift = 10px, Alt+arrows while typing);
Enter/Tab next line, Shift+Tab previous; Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y, Ctrl+C copy when not
typing, Escape deselect. Items live in a ref with a version counter (repo's mutable model, no
re-render churn during drags); overlay boxes + list render via Preact, not imperative DOM.

## Bugs found while building (all fixed in this batch)

- **First upload crashed silently and bricked the tool (caught by the cloud-browser check).**
  `loadFile` dereferenced `viewRef.current!` to size/draw the canvas — but the canvas only renders
  once `hasImage` is true, so on the first upload it was null. The throw was outside any try/catch,
  so the load guard stayed `true` forever and every later click returned silently; status never
  moved off "Waiting for an image…". Fixed: the canvas is sized/drawn in a mount effect that runs
  after `hasImage` flips (a `pendingDetectRef` flag + `imageTick` state cover reloads, where
  `hasImage` is already true), and `loadFile` is wrapped in try/finally so the guard always resets
  and failures surface a visible status message. `trySample` now also checks `res.ok`.
- **TDZ error killed hydration (caught by local CDP).** The first fix placed the mount effect
  before `detectAll`/`fitZoom` were defined — its dependency array is evaluated at render time,
  so the first render threw `ReferenceError: Cannot access 'Ee' before initialization` and Astro
  reported `[astro-island] Error hydrating`: 9 buttons, no sample button, no test handle. Fixed by
  moving the effect after the callbacks it depends on. Lesson added to `~/workspace/AGENTS.md`:
  an effect must stay after every callback its dep array names — a bare-name grep cannot catch
  this, because the names ARE bound, just too late. Only the mount CDP check (button count +
  test handle + console errors) catches it.
- **Region drag rectangle used the wrong denominator** (`top` divided `regionRect.y0` by `st.W`
  instead of `st.H`) — the preview box drifted vertically on non-square images. Fixed.
- **Editor panel vanished during font re-matching.** `rematchUnedited` nulled `match` + `style` on
  every unedited line, so a selected line's panel hid until the background pass reached it. The
  selected line is now re-matched immediately in place.

## Proof

- **Offline proof (`/tmp/proof52.mjs`, esbuild bundle of the real modules): 22/22 PASS.**
  overlapRatio (1 / 0 / 0.5), mergeWords (conf + alnum + size filters, cross-pass dedupe),
  groupLines (3 lines, "9 updates available", y-then-x sort), colours/analyse/erase on a
  synthetic image (white bg / black bar: bg white, text black, uniform, ink box covers the bar,
  alpha coverage, autoAlign left, erase fully restores white), font-name parsing (Semibold 600,
  BoldItalic 700 italic, VariableFont, isFontFile).
- **Build: exit 0, 1869 pages, harden 0 real `.map` leaks across 1975 dist files.**
- **Bare-name chunk check: 0 real hits** in `ZeroImageStudio.uGskx9HR.js` for every identifier
  the new code uses (the single `blur(` is the old filter-preset CSS string `"blur(4px)"`, not a
  call).
- **Local CDP mount: 22 buttons, sample + upload buttons present, test handle present, 0 console
  errors.** (The first CDP run after the load fix caught the TDZ hydration failure above — 9
  buttons, no handle — which is why the effect was moved.)
- **Local CDP sample-load regression: 5/5 PASS.** Click "Try a sample" twice: canvas mounts with
  real size, status leaves "Waiting for an image…", retry still works (guard not bricked), 0
  exceptions. Status ends "Detection failed" — the honest offline path (local Chromium cannot reach
  the Tesseract CDN); it proves load + mount, not OCR.
- **First cloud-browser check (deployment `88e4312d`, tasks b2ceecea cloud 1 + cloud 2): FAILED,
  reproduced in both browsers.** "Try a sample" did nothing in 5 clicks / 2+ minutes — the
  first-upload crash above. Nothing else was testable. This is what the fix above addresses.
- **Cloud-browser live check, fixed deployment `bce40c70` (01:06–01:08 IST, task 6d8f0727):
  10/10 PASS.** Page loads clean, no crash. Sample loads, "Detecting text…", "Found 12 text
  lines." — verbatim: "Priya Raman", "10:42 AM", "Deploy finished, see", "build #4821", "for
  logs.", "Alex Chen", "10:45 AM", "before testing.", "Run", "npm run migrate", "Summer Launch
  2026", "Early access starts June 1". Clicking "Summer Launch 2026": Original + "90%
  confident", "Font auto-matched 78%", Poppins, Weight 700, Size 56.07 px, Spacing 0, white
  swatch. Edit to "Winter Launch 2026" redraws the banner immediately; list shows
  "Summer Launch 2026 → Winter Launch 2026". Find & replace "Launch" → "Release": "Replaced 1
  occurrence in 1 line.", banner "Winter Release 2026". + Region: drag over empty area → "No
  text recognized there; added an empty box you can type into.", 13 items. Undo removes the
  region (12 lines), Redo restores it (13); Undo reverts the replacement, Redo restores it.
  Download PNG: toast "Your file is ready" / "sample-edited.png" + a real file downloaded
  (674 KB). Boxes toggle hides/restores outlines; Hold to compare shows the original banner
  while held. No JavaScript errors anywhere.
- **Downloaded file verified independently:** `~/workspace/browser_downloads/sess-2936391896/
  browser-download-20261211T193833.087591778Z-0-sample-edited.png` — PNG image data, 1200×920,
  8-bit/color RGBA, 690,031 bytes.
- **GitHub re-check before deploy:** old editor still on GitHub (58,485 bytes) when the rebuild
  started — the user's other agent had pushed nothing new. `ZeroImageStudio.tsx` MATCH
  (111,917 bytes, sha `59c2e00f94…`).

## Still open (minor quirks from the live check, NOT blockers)

- **Empty-region default size is huge (329.17 px).** A hand-drawn empty box falls back to
  `max(6, inkHeight / 0.72)` where the "ink" is the whole dragged rect — faithful to the repo's
  logic, but typed text renders gigantic until the user sets a size. Follow-up: cap the fallback
  (e.g. median detected size) for empty boxes.
- **Stale status + panel after undo/redo of a region.** The "No text recognized there…" message
  stays in the status line after the empty box is undone away, and after Redo the panel shows
  that message without the editor fields (the restored item's match/style are null until it is
  re-selected). Follow-up: refresh status on undo/redo and re-match a restored selected item.
- **Colour shows as a swatch only, no hex value** — as in the repo. The "Loading OCR engine…"
  status was not directly observed (flashed past between views).

## Files changed

- `src/components/ScreenshotEditor.tsx` — full rewrite (52,466 bytes).
- `src/lib/photoTextOcr.ts`, `src/lib/photoTextAnalyze.ts`, `src/lib/photoTextFonts.ts`,
  `src/lib/photoTextFontMatch.ts`, `src/lib/photoTextTesseract.ts` — new native ports.
- `public/screenshot-editor-sample.png` — repo sample asset (544,419 bytes).
- `src/data/tools.ts` — screenshot-editor description now matches the new feature set.
- `muse changes/52nd-changes.md` (this file), todo.md, README.md, `your-audit.md`,
  `full-fix-list.md`.
- Production deployment id: `bce40c70` (full `bce40c70-41ff-4714-93ef-cb84b8bfbef5`), live on
  zeropdf.cv — tool page 200, sample 200/544419 B, chunk `ZeroImageStudio.uGskx9HR.js` served.
  (First deployment `88e4312d` carried the first-upload crash and was replaced, not patched in place.)
