# 11th changes — Sejda-style editor UI + drag to move text lines (2026-12-05)

User order 2026-12-05 ~22:57 IST: "in sejda even moving elements and texts elements fully man why do i need to give you prompt each time man also make the ui like sejda way not our current buggy and hard non user friendly i please clean make it lucrative sejda way". Two things to build: (1) drag any text line or element to a new position, like Sejda; (2) a clean Sejda-style layout that explains itself, so no prompt is needed.

## What changed

### 1. Sejda-style UI rebuild (`src/tools/EditAnnotateTools.tsx`, pdf-editor branch only)

The old editor was a stack of four horizontal toolbar rows (tools / options / zoom+page ops / find-replace) above the canvas, plus panels below it. Replaced with Sejda's layout:

- **Top bar** — "PDF Editor" + file name + page count, Undo / Redo, zoom − / % / + / Fit, and a black **Apply changes** button (same Apply as before, now always visible).
- **Page thumbnails** — left rail (desktop, `lg:` up), one small rendered page per page (scale 0.16, capped at 60 pages), click to jump to that page. Built by `buildThumbs()` on file load and after page ops.
- **Tool rail** — vertical on desktop, swipeable row on phones. Icon + label buttons (new `ToolIcon` component, inline stroke SVGs, no emoji), grouped under EDIT (Select, Add text), DRAW (Rectangle, Ellipse, Line, Arrow, Draw, Highlight, Strike, Underline, Whiteout), INSERT (Image, Link, Stamp, Signature, Field: Text/Check/Dropdown/Radio), ERASE (Remove image). Active tool highlighted indigo.
- **Hint bar** — one line above the page, contextual per tool, e.g. Select: "Click any text to rewrite it · Drag any text, image or shape to move it."
- **Properties panel** — right side (below the canvas on phones). Three states:
  - A text line selected: text + original, Size / B / I / colour + swatches, **Position (pt) X / Y** fields, width warning, Revert line.
  - An overlay selected: Duplicate / Delete.
  - Nothing selected: the active tool's settings (text/size/colour, link URL, image picker, stamp/signature, field name/options) + **"How to use"** (4 steps: click text to rewrite it; drag anything to move it; pick a tool on the left; Apply changes downloads a new PDF) + Find & Replace.
- **Footer** — page Prev / Page n / N / Next, Delete / Rotate ← → / Insert blank / Duplicate page, edits count.
- **Removed:** the "Inspect & Load Clickable Text" button (text lines auto-load on upload and on page change — that was already true since batch 10; the button was a leftover that confused people). The four toolbar rows are gone; their contents live in the header / rail / footer / panel.

### 2. Drag to move text lines — a real move in the file

Text lines could be edited in place but not dragged; only overlays (shapes/images) could move. Now:

- **Drag:** in Select mode, pointer-down on a line button starts a drag (pointer capture on the button); >4pt of movement = a drag, the element follows the pointer live via direct DOM updates (no React re-render per move, same pattern as overlay drags); a plain click still opens the in-place editor (suppressed after a drag via `suppressLineClickRef`); `touchAction: none` on the button so touch drags move the line instead of scrolling the page.
- **Store:** `lineMovesByPage` + `lineMovesRef` — per page, line id → new left edge + baseline (PDF points). Clamped inside the page. `commitLineMove()` updates the preview position, marks the line edited, and registers it in `editsByPage` so Apply processes it.
- **Apply (`run()`):** the glyphs are removed at the ORIGINAL box (`removeTextInDoc` at `line.x/y/w/h`) and the replacement is drawn at the MOVED position (`drawX`/`drawBaseline` from the move store, including the non-Latin PNG path). A moved line with unchanged text still goes through remove + redraw.
- **Kept across pages:** `loadEditPage` re-applies stored moves to the runs (like text edits). Revert (per-line, Changes panel, Undo) clears the move and restores the original x/y. Changes list shows moved lines as `p1 — "…" (moved)` with a Revert button. Position X/Y fields in the panel move a selected line precisely.
- **Ghost fix (deployment `7a5a948c`):** after the first live test, the preview showed the old text still sitting at the old spot under the moved line until Apply. Now a patch is rendered over the vacated spot immediately (opaque, colour sampled at the ORIGINAL box via `sampleLineColors` with a synthetic cache key `id + 1000000` so it never pollutes the line's own colours), so the preview shows what the file will look like. Live re-test 2026-12-05 23:16 IST — PASS: old spot empty white space (zoom-verified), moved line clean and bold at its new spot, Apply status `Applied 1 edit(s)… 1 line(s) truly removed from the file and rewritten.` (The ~80px straight-down drag landed the line on the ROLL NO row, so it overlaps that row at the new spot — the offset, not a ghost.)

## Live verification (cloud browser, Environment 1, user's chemistry PDF)

**Move + UI test (deployment `c998ba46`, 2026-12-05 23:09–23:10 IST) — PASS 8/8:**
1. Top bar PASS — "PDF Editor", file name, Undo/Redo, zoom −/100%/+/Fit, black "Apply changes".
2. Left side PASS — "Pages" thumbnail column + vertical rail, all 17 tools, grouped EDIT/DRAW/INSERT/ERASE.
3. Right panel PASS — "Tool settings" + "How to use" with exactly the 4 steps above.
4. Hint line PASS — "Click any text to rewrite it · Drag any text, image or shape to move it."
5. Drag PASS — "COURSE NAME: INORGANIC CHEMISTRY" dragged ~100px down, ~60px right in one motion.
6. After drag PASS — line visibly lower/right; status `Moved "COURSE NAME: INORGANIC CHEMISTRY" — click Apply changes to save it into the file.`; Changes list shows `p1 — "COURSE NAME: INORGANIC CHEMISTRY" (moved)`. Caveat: the original text was still visible at the old spot in the preview (the ghost — fixed in `7a5a948c`, see above); the moved long line ran to the page edge and overlapped the ROLL/REG rows because the test dragged a 459pt-wide line 123pt right — the offset, not a bug.
7. Click moved line PASS — panel shows "Text line", Size 22, B/I, colour, Position (pt) X 309, Y 278.
8. Apply + Download PASS — `Applied 1 edit(s) across 1 page(s). 1 line(s) truly removed from the file and rewritten. Preview refreshed from the edited file.`; original line gone from its box in the refreshed preview, moved line in its new spot.

**Offline proof from the downloaded file (pdftotext -bbox):**
- Original: "COURSE NAME: INORGANIC CHEMISTRY" at x 185.5–645.0, y 656.8–684.2 (top-based).
- Edited: same words at x 309.0–747.9, y 866.5–886.8 — moved ~123pt right, ~202pt down. Old position has NO course-name words left (only "(PRACTICAL)" on the next line, which was always there). The move is real in the file, not a preview trick.

## Sign-PDF re-verification (same night, 2026-12-05 23:15 IST)

User asked again whether the sign-PDF fix (batch 10) really works. Re-proved fresh on the live site with his own files:
- **Sign:** Prantik PDF (unsigned) → type "Prantik Das" → Apply → status `Cryptographically signed (Prantik Das, SHA-256 cert 458F05FE06BA…) + visual stamp on 1 page(s) (1.63 MB).` Green tick panel appeared immediately: "✅ Signed — verified automatically: 1 cryptographic signature(s), integrity intact" + "✅ Prantik Das — Approved and digitally signed · SHA-256 ByteRange digest matches the signed PKCS#7 hash — document has NOT been altered since signing." Download worked.
- **Checker:** his eMudhra-signed Preview PDF → "✅ 1 Cryptographic Digital Signature(s) Found", "All signature hashes are cryptographically intact", Signature #1 eMudhra, "Hash Intact (Untampered)", signer eMudhra, 2026-09-30, SHA-256, cert CN MANIK KARMAKAR (ProDigiSign Sub CA DSC 2022, RSA-2048, valid 2026-08-06 → 2028-08-06). The checker is not broken.

## Deployments

- `c998ba46` — Sejda-style UI + drag-to-move (live-verified PASS).
- `7a5a948c` — ghost patch for moved lines (LIVE; re-test pending).
- Code pushed to GitHub `gogibeta/zeropdfs` (`src/tools/EditAnnotateTools.tsx`).

## Still open (editor)

- Phase 2 TJ-kern rewrite in `pdfTextEdit.ts` for non-Canva files (Word/LaTeX exports).
- Phone-width (390px) layout + touch swipe still unverified — cloud browser cannot test them; user to check on his Android phone.
- Physics PDF (screenshot only) still unproven — user to attach the file.
- Per-page crop, page reorder/move, header/footer/page numbers, metadata/properties, watermark, Insert blank page / Add pages from PDF, recovery copy, thumbnail sidebar was added (this batch) — the rest still owed.

## Totals

Unchanged: DONE 213 · FIXED 55 · UNPROVEN 40 · OPEN 120 (of 428) — the editor tools were already DONE; this batch is a UI + move enhancement to them, not new DONE boxes. Next: batch 10-IMG as originally planned, or batch 12 (PDF remaining / MISC) — user to say.
