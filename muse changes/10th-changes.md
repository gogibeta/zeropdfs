# 10th changes — editor arc: dedupe, true-edit rebuild, sign fix, Sejda parity, mobile, in-place editing (2026-12-05)

Tenth batch. This one is not a family batch — it is the whole PDF-editor arc,
driven by the user testing the editor on his own files on his phone and
reporting what was wrong, plus the sign-PDF bugs he reported the same day.
Deployments: `e274e4bc` → `e8809b33` → `bc1079fa` → `222a0bab` → `d306b3fe` →
`f520c957` → `014cc529` → `c9086b31` (LIVE).

## What changed

### 1. Dedupe — 931 → 872 tools
59 duplicate listings removed from `src/data/tools.ts` (the real count was 59,
not the 11 pairs the audit first listed). `DEAD_SLUG_REDIRECTS` extended to 62
entries so every old URL renders the canonical tool. The editor was
canonicalised to `pdf-editor` (aliases, synonyms, component branches and the
SEO link updated). Live-verified 3/3 alias URLs (`/edit-pdf-text/` → PDF
Editor, `/pdf-merge/` → Merge PDF, `/pdf-sign/` → Sign PDF). The GST-invoice
cluster and `bill-generator` listings were removed too — batch 12 rebuilds
them as REAL document tools.

### 2. Editor rebuild — true line removal (not whiteout)
New `src/lib/pdfTextEdit.ts`: `groupTextItemsIntoLines` groups pdf.js glyph
fragments back into clickable lines by baseline; `removeTextInDoc` / 
`removeTextInStream` walk the page content stream (tracking `q/Q`, `cm`,
`BT/ET`, `Tf`, `Tm`, `Td`, `TL`), find the `Tj`/`TJ`/`'`/`"` ops whose glyphs
fall inside a line's box, and splice them out — whole `BT..ET` blocks go out
as one range when every glyph belongs to the line; Form XObjects get a
best-effort pass too. The caller then draws the replacement with pdf-lib.
Also: per-change Revert panel, Find & Replace, non-Latin replacements drawn
as a PNG (never silently replaced with spaces), preview refreshed from the
edited file after Apply, honest status ("N line(s) truly removed …" or a
whiteout fallback that SAYS it is a cover). Node-proven on the user's
chemistry PDF (exactly 32 glyphs / 1 BT block removed; pdftotext: CHEMISTRY
1×, PHYSICS 1×, all other lines intact). Live-verified 6/6 + preview
re-test PASS.

### 3. Sign-PDF bugs (user report 2026-12-05 20:34 IST)
- Sign tool never re-verified its output — now auto-verifies and shows a
  green tick panel after signing.
- Checker silently undercounted re-signed files: signing rewrites the whole
  file, breaking a pre-existing signature's ByteRange — checker now reports
  stale signature dicts as broken ("Tampered / Invalid Hash") and the
  heading turns amber "⚠️ N … — M Invalid" when any signature is invalid.
- Sign tool warns on upload when the file already has digital signatures.
Verified live on the user's three PDFs: checker shows 1 valid eMudhra sig on
the original, 2 sigs (ours valid + eMudhra broken) on the signed output; sign
flow on the unsigned Prantik PDF shows the tick + Download. Accepted
limitation: signing still breaks earlier signatures (no incremental-update
signer); mitigation is the warning + honest verification.

### 4. Sejda-parity expansion
Zoom, page ops (delete / rotate / insert / duplicate), 20 tools incl.
shapes / annotate / links / forms / image insert + delete existing image /
stamps / signature stamp, styled line text, drag placement, move / duplicate /
delete, redo. Delete-image bug fixed (`removeImageAtPoint` read the subtype
via `.get()` on a `PDFRawStream` — the dict is at `.dict`); node test removed
X4 at (400,600) on the chemistry PDF, text intact.

### 5. Link Apply crash + style-only edits lost + swatches (deployment `d306b3fe`)
- Link Apply crash: pdf-lib's `PDFDict.lookup(key, Type)` THROWS when the
  key is missing (fresh pages carry an empty /Annots array, loaded pages
  don't). Fix: `lookupMaybe` in the link branch + the two XObject lookups in
  pdfTextEdit.ts. Live-verified 5/5 (duplicate / delete / rotate + link +
  field → Apply OK); offline: page 2 has a real /Link → https://example.com
  + AcroForm field 'Field 1'.
- Style-only line edits lost: a size/bold/colour change with no text change
  never reached the file. Fix: `setLineStyle` registers the line in
  editsByPage; `run()` removes + redraws when a style exists. Live-verified:
  red swatch + Size 30 + Bold → "1 line(s) truly removed"; offline: red
  rgb(0.863, 0.149, 0.149) = #dc2626 + Helvetica-Bold in the file.
- Colour swatches next to every colour picker (line style + text / shape /
  stamp / signature overlays): 6 colours, plain buttons, reliable under
  automation.

### 6. Mobile optimisation (deployment `d306b3fe`)
Toolbar / zoom / find rows are one horizontally swipeable row below 640px
(wrap restored on desktop), buttons min 36px tall, drags write straight to
the DOM via refs (no React re-render per pointermove; state committed once on
pointerup), canvas touch-action `pan-y` in select / delete-image modes and
`none` in drawing modes, page bitmap renders at 1.0× on <640px screens (was
1.35×). Live test at desktop width: drag smooth, move + Apply PASS, red
restyle PASS. **NOT verified: phone-width layout (cloud browser cannot set a
390px viewport) and touch swipe-to-scroll — user to check on his Android
phone.**

### 7. In-place text editing — the user's complaint, researched first (deployments `f520c957` → `014cc529` → `c9086b31`)
User tested on his phone (2026-12-05 22:20 IST, physics certificate) and
reported the edited text still sat ON TOP of the original, with no true
in-place/layout editing like Sejda, and typing happened in a box below the
page. Diagnosis: the FILE side was correct (removal + redraw); the bug was
the PREVIEW — the edited-text span used raw PDF points as CSS pixels (~2.2×
too big on a phone, ~0.66× on desktop) inside a translucent button, so old
glyphs showed around it.

Per his order ("do deepresearch first on it then make"), deep research ran
first (report:
`~/workspace/research_notes/sejda-inplace-pdf-text-editing-20261205-1654/report.md`).
Findings: two kinds of edit exist — overlay/whiteout (old text stays in the
file; most free editors) vs true content-stream rewrite (Sejda, Apryse /
Nutrient, Edit My PDF, Aivdo). Sejda's internals are a black box (no public
source); closest working references are Edit My PDF
(github.com/vr-patel/editmypdf) and Aivdo (dev.to, exactly pdf.js 3.11 +
pdf-lib 1.17 + fontkit). Key rules applied: CSS px = points × display scale
(never DPR); preview cover must sample the background colour from the canvas
(Aivdo's method, not assumed white); true removal = TJ-kern replacement
(replace the string with a kern equal to its advance) so following text
doesn't slide left — our current deletion is safe on Canva per-glyph files
but a TJ array spanning a row loses strings outside the box (Phase 2, still
owed); never reuse a subset font for new glyphs.

What was built (Phase 0 + Phase 1 of the research plan):
- Click a text line → an editable input opens RIGHT ON THE PAGE over that
  line, pre-filled, caret at the end (so appending like "ji" works), sized
  by `dispScale` (CSS px per PDF point, updated on load / zoom / resize).
- The input IS the patch: opaque background sampled from the rendered page
  (most-common colour in the line's box — red on a red banner, white on
  white), so old glyphs never show through while typing.
- No line is auto-selected on load, so the keyboard never pops up uninvited
  on a phone. Enter commits and closes, Esc reverts and closes, clicking
  empty page space (Select tool) closes.
- Unselected edited lines render on an opaque sampled patch at the right
  display size, widened when the text grew longer; a width warning appears
  when the replacement is wider than the original line.
- The text box below the page is GONE — the panel keeps only Size / B / I /
  colour + swatches + Revert + the "Type on the page" hint.
- Bold/italic now default to the original line's face: font-name detection
  in `pdfTextEdit.ts` (works for Word/LaTeX PDFs) + ink-density detection
  (Canva files report the font as `g_d0_f2`, no weight info, and the line is
  wider than Helvetica in either weight — but bold strokes cover ~1.4× more
  of the box; page ink fraction vs the same string in regular Helvetica at
  the same display size, threshold 1.25×). The panel's B/I buttons override.

Live-verified (chemistry PDF, cloud Env 1):
- Round 1 (`f520c957`): click line → input on the page, right size, no
  glyphs peeking (2× zoom); typed "ji" → box grows; Apply → "1 line(s)
  truly removed"; offline pdftotext: new text 1×, old line 0×. Two gaps
  found: Enter / click-empty didn't close the editor; replacement rendered
  regular weight.
- Round 2 (`014cc529`): bold box text matches the original weight (strokes
  as thick as neighbouring bold lines); Enter closes editor + panel;
  empty-click closes with Select active (with Highlight armed the click
  draws — correct, not a bug). **Offline proof: the replacement is drawn
  with `/Helvetica-Bold-7098480789` at 21.945pt** (content stream:
  `/Helvetica-Bold-7098480789 21.944999085625 Tf` + hex for "COURSE NAME:
  INORGANIC CHEMISTRYji"). One new bug found: "Preview load failed: p is
  not defined" after Apply — the cache-clear loop in `loadEditPage` used
  `${p}:` but the parameter is named `pageNum`; it only threw once the
  caches were populated (after Apply). Fixed.
- Round 3 (`c9086b31`): post-Apply preview reloads cleanly — no red error
  anywhere, preview shows "COURSE NAME: INORGANIC CHEMISTRYji", old line
  gone from the clickable-text list. PASS.

## Still open (editor)
- Phase 2 (research plan): TJ-kern rewrite in `pdfTextEdit.ts` — replace
  deletion with kern-replacement + partial TJ-array handling, so removal is
  correct on non-Canva files (multi-string TJ arrays, Word/InDesign
  exports). Current deletion is proven only on Canva per-glyph files.
- The Inspect step is still required: click-to-edit needs "Inspect & Load
  Clickable Text" first; Sejda loads text automatically. Auto-load on
  upload is the remaining UX gap.
- Phone-width layout (390px toolbar swipe / fit / button size) and touch
  swipe-to-scroll are still unverified — cloud browser can't test them;
  user to check on his Android phone.
- The physics PDF from the user's screenshot was never sent as a file, so
  removal is proven on the chemistry PDF only (same Canva template family,
  but the exact file is unverified).

## Fix-list effect
- `pdf-editor` + `edit-pdf-text` DONE (verified live 2026-12-05) — true
  line-removal rebuild + dedupe + in-place editing + bold matching + preview
  reload, all live re-tested PASS. Totals: DONE 213 · FIXED 55 · UNPROVEN 40
  · OPEN 120 (of 428). Site now lists **872 tools** (was 931).
