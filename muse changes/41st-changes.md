# 41st changes — Editor still open (TJ-kern Phase 2 + crop/reorder/Page panel)

Batch 41, Wed 2026-12-09 (watchdog resume). Todo line 34: "Editor still open".
Deployment: `106ed8a2` (preview https://106ed8a2.zeropdfs.pages.dev, 2026-12-09) — first live check ran against it; rebuild deployed `d5b662f4` (https://d5b662f4.zeropdfs.pages.dev, 2026-12-10 ~17:01 IST) after the Phase 2 library + editor additions were reimplemented/rebuilt following the tarball-sync loss.
Status: VERIFIED LIVE 2026-12-11 02:36 IST — 4/4 checks pass on preview d5b662f4 (TJ-kern ×2, crop+clear, reorder+Title+watermark/footer; watermark/footer proven from the downloaded file's content streams). Production `06daff30` live on zeropdf.cv (verified 02:44 IST: /pdf-editor/ 200 with the new `EditAnnotateTools.DVymIb0n.js` chunk; preview 06daff30 200; pages.dev 301 to zeropdf.cv/pdf-editor/).

## What was wrong

1. **TJ-kern Phase 2 was unfinished.** Batch 10/11 text removal deleted a whole
   showing op whenever any glyph in it fell inside the box. A `TJ` array like
   `[(Hello) -20 (world)] TJ` followed by `( from Word) Tj` lost the whole
   following `Tj` too — "from Word" vanished. Mid-string removal inside one
   `TJ` removed nothing at all.
2. **Editor page tools were incomplete vs Sejda:** no per-page crop, no page
   reorder, no header/footer/watermark/metadata inside the editor, toolbar
   wrapped into a tall stack on phones.

## TJ-kern Phase 2 — `src/lib/pdfTextEdit.ts`

- `walkContentStream` now tracks font name/size, `Tc`/`Tw`/`Tz`, and records
  per glyph op: operand text, `aw`/`ac` (for `"`), font, `tc`/`tw`/`tz`,
  and the page-space pen displacement per text-space pt. Pen advance is
  exact when a measure is available, else the old approx
  (`approxGlyphCount * fontSize * 0.55`).
- New helpers: `decodeLiteralString`, `decodeHexString`, `hexEncode`,
  `parseShowingOperand` (TJ array → string/kern parts), `charAdvance`,
  `exactOpAdvance`, `kernText` (kern = `-(adv/fontSize)*1000`, 3 decimals),
  `classifyOp` ('all'/'none'/'partial'/'whole'), `rewriteShowingOp`
  (kept runs re-encoded as hex strings, removed runs → kern, original TJ
  kerns preserved; `'` → `T* [..] TJ`, `"` → `aw ac T* [..] TJ`).
- `removeTextInStream`: NO whole-BT-block deletion (a block may set Tf needed
  later); fully-inside ops are kern-replaced (`[kern] TJ`), not deleted;
  partial ops rewritten; no-metrics/rotated ops fall back to Phase 1
  whole-op deletion. `RemovalResult` and `RemoveLineReport` gained
  `kernOps`/`partialOps`/`fallbackOps` plus a `lostKept` flag (a fallback
  deletion removed glyphs outside the box).
- `editTextLineInDoc` (new): char-level prefix/suffix diff of an edited
  line, span box from exact glyph positions, removal via the kern path,
  returns `{ spanX, spanY, replacement }` for the editor to draw ONLY the
  changed span at. Declines (ok:false) when the line text does not
  reconstruct from the content stream (Canva per-glyph files) or the span
  splits a glyph — the editor then falls back to whole-line remove +
  redraw and SAYS SO.
- **2026-12-10 note: the Phase 2 code described above was LOST in the
  2026-12-10 ~16:03 tarball sync (main agent synced the working copy from
  the GitHub tarball; the implementation had never been pushed) and was
  REIMPLEMENTED the same day from the design in this file, then proven
  offline before rewiring. The "ALL PASS (4/4)" claim from 2026-12-09
  could not be reproduced with the code that survived the sync.**
- Font metrics: `measureForFont` (simple fonts via `/Widths` + `/FirstChar` +
  `/MissingWidth`; Type0 via descendant CIDFont `/W` + `/DW`,
  `bytesPerChar: 2`; standard-14 via probe when encoding is
  WinAnsi/MacRoman/Standard and no `/Differences`), `buildFontMeasures`
  (exported) per Resources dict, `standardWidths` (exported, probe in a
  throwaway `PDFDocument`, cached per face). `removeTextInDoc` builds page
  measures once and XObject measures from each XObject's own Resources
  (falling back to page measures).

### Two bugs found and fixed during testing

- Kept/removed runs were inverted in `rewriteShowingOp` (now: inside box =
  removed/kerned, outside = kept).
- `classifyOp`/`rewriteShowingOp` char-index alignment (both walk parts in
  order).

### The pdf-lib widths scare (resolved — pdf-lib is right)

`widthOfTextAtSize('w', 1000)` returned 722 and `'f'` 278, which looked
wrong against my remembered Adobe AFM values (w=944, f=333). Checked
against three independent sources — the URW AFM files on disk
(`/usr/share/matplotlib/mpl-data/fonts/afm/phvr8a.afm`: w=722, f=278),
poppler `pdftotext -bbox` positions, and pdf.js text widths — all agree
with pdf-lib: **f=278, w=722**. The `@pdf-lib/standard-fonts` data is
correct; my Adobe-AFM memory was wrong for this face. No correction table
was needed. The `tjmid` test failures that followed from the wrong values
were a bad test box, not bad code — the box was redrawn from the true
(URW/pdf-lib) metrics and now passes.

### Offline proof — `~/workspace/zeropdfs-audit/verify-41/test-phase2.mjs`

`node test-phase2.mjs all` → **ALL PASS (4/4, exit 0)**, positions checked
against the ORIGINAL `pdftotext -bbox` output (tolerance 0.8pt):

- `tj`: whole TJ kern-replaced — "from"/"Word" stay at exactly 131.58 /
  158.916 (kern math proven by poppler).
- `tjmid`: mid-array "world" removed, "Hello" kept, following words
  unshifted.
- `partial`: mid-string "remove" removed, "test"/"here" unshifted.
- `glyphs`: Canva-style per-glyph regression passes.
- All 4 outputs parse in pdf.js (the editor's renderer).
- Fixture `word-style.pdf` (pdf-lib, standard Helvetica): line 1
  `[(Hello) -20 (world)] TJ ( from Word) Tj` (same-baseline following Tj,
  the shift case); line 2 TJ with kerns; line 3 single Tj; line 4
  Canva-style per-glyph Tj ops.

## Editor additions — `src/tools/EditAnnotateTools.tsx`

- **Crop tool** (`'crop'` mode, toolbar button + icon): drag a rect on the
  page → `cropByPage[editPage]` (PDF points); the rect stays visible as a
  dashed amber overlay until Apply; Apply calls `page.setCropBox`
  (clamped to the page size). Content outside is hidden, not deleted.
- **Page reorder:** footer "Move ←" / "Move →" buttons (disabled at the
  edges) via `copyPages` + `removePage` + `insertPage` (pdf-lib has no
  move). `pageOp` clears per-page edits/crops on any page op, as before.
- **Sidebar "Page" panel:** crop status + Clear crop; "Watermark every
  page" toggle (text/opacity/angle, OFF by default — the `CONFIDENTIAL`
  default belongs to the dedicated tool); "Header / footer" toggle (OFF by
  default — the `Page {page} of {total}` default belongs to the dedicated
  tool); Document info Title/Author/Subject/Keywords, prefilled from the
  file once per upload (new `useEffect` on `files`, `metaFileRef` guard).
  Apply writes crops + metadata into the same doc, then runs the existing
  bytes-level `addWatermark` / `addPageNumbersOrHeaders` helpers on the
  saved bytes, so the editor shares one implementation with the dedicated
  tools. Status message names what was applied (crops, watermark,
  header/footer, metadata).
- **2026-12-10 note: the editor additions above were ALSO lost in the
  2026-12-10 ~16:03 tarball sync (the live tree had no crop/reorder/Page
  panel code at all) and were REBUILT the same day, plus the TJ-kern editor
  wiring (`editTextLineInDoc` in the Apply path: text-only changes edit as
  a kern span, replacement drawn at the span x; per-glyph lines fall back
  to whole-line remove + redraw and are named in the status as
  `partialFallbackLines`). The crop-status line is now DERIVED from
  `cropByPage` state, so "Clear crop" clears it too (the stale-status bug
  the first live check found).**
- **Phone CSS:** both toolbar rows are `max-sm:flex-nowrap
  max-sm:overflow-x-auto` — they swipe horizontally under 640px instead of
  wrapping into a tall stack. (Phone-width 390px verification itself stays
  user-side — the cloud browser cannot resize; touch-swipe page navigation
  was NOT added — it would collide with the pointer-drag tool logic.)

## Verification

- `tsc --noEmit`: `pdfTextEdit.ts` clean (two new null-checks added for
  `node.Resources()` in the XObject walk); `EditAnnotateTools.tsx` shows
  only pre-existing errors (same classes as before this batch).
- Build: `gen-seo-assets + astro build + harden-dist` exit 0, 1854 pages;
  editor chunk `EditAnnotateTools.NSd6GZDI.js` contains the new strings
  (setCropBox, "Move →", "Watermark every page", "Document info").
- Deploy: `cf_pages.py deploy` → deployment `106ed8a2`,
  https://106ed8a2.zeropdfs.pages.dev (1968 assets).
- Live verification (cloud browser, preview URL): PENDING — see below.

## Live verification results — 2026-12-11 02:30–02:36 IST, preview d5b662f4

Browser task 1174389b (device browser; upload approval granted, allow_always). Uploaded `word-style.pdf` (1.6 KB, 1 page).

- **Check 1 — TJ-kern mid-array removal: PASS.** Removed only "world" from "Hello world from Word"; reloaded file reads "Hello from Word" at exactly X=72, Y=700; "Hello" and "from Word" did not shift. Download `word-style_edited.pdf` (2,941 bytes). Status: "2 line(s) truly removed from the file and rewritten."
- **Check 2 — TJ-kern mid-string removal: PASS.** Removed "remove" from "Partial remove test here" → "Partial test here"; line stayed at X=72, Y=650; neighbours unshifted.
- **Check 3 — Crop: PASS.** Dragged rect over the top of page 1, applied, downloaded (3,458 bytes); reloaded page 1 is only the top strip. "Clear crop" confirmed — status "Crop cleared.", panel back to "No crop on this page".
- **Check 4 — Reorder + Page panel: PASS.** Source had 1 page, so page 1 was duplicated, then Move ← moved page 2 to position 1 (2 pages). Title "Batch 41 Verification" set — pre-filled from the file on reload. Watermark/footer: the browser's visual check could not see them in the render, but the downloaded file (6,558 bytes) PROVES them at binary level — `pdftotext` extracts "Page 1 of 2" / "Page 2 of 2" on both pages, and the decompressed content streams contain `<434F4E464944454E5449414C> Tj` with Tm `0.7071 0.7071 -0.7071 0.7071 180.94 396` (45° rotation, on-page position) on both pages. 0.25-opacity diagonal text is faint in a small preview render — that is why the eye missed it; the file carries it.
- No sign-in, no purchase, no settings changes.
