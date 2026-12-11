# 56th changes — Screenshot editor quirks (batch 52 follow-up), live

Date: 2026-12-12 ~03:48–04:20 IST. Deployment `7d663f6e` (production, live on zeropdf.cv).
Watchdog resume: heartbeat stale 03:19 → 03:48 (~29 min), no browser windows, no
active subagents, main-agent work stale (last site touch 02:58 IST, MEMORY.md
03:13 IST). GitHub todo.md re-fetched first (sha 997f501e, identical to local).

## What was wrong (todo line 20, from the batch 52 live check)

1. **Empty-region default size huge (329.17 px).** `analyze()` sets `ink` to the
   WHOLE dragged rect when no ink pixels pass the threshold, and the
   `fontMatch()` fallback sizes from `inkH0 / 0.72` — the rect height, not a
   font size. A loosely dragged box defaulted to a ~329 px font.
2. **Stale status + panel after undo/redo of a region.** Undo of a + Region add
   left the "Added 1 line." status standing; redo brought the region back but
   the panel showed only the status message with no editor fields (nothing
   was re-selected, so `selected && selStyle` was false).
3. **Colour showed as a swatch only, no hex.** The panel's native colour input
   had no hex text next to it, unlike the repo's panel.

## Fixes

### Empty-region size cap (src/lib/photoTextFontMatch.ts, src/components/ScreenshotEditor.tsx)
- `match()` takes an optional `opts.capSize`. The fallback now sizes
  `max(6, min(inkH0 / 0.72, capSize))` — but ONLY for empty text. Real text
  is never capped: if matching fails for a real line, its ink-height size
  stands. The 6 px floor still applies after the cap.
- New `medianSize(except)` in the editor: median of the other lines' sizes
  (matched size, else the ink-height estimate `(ink.y1 - ink.y0) / 0.72` so
  the cap works even before background matching has run). Passed as `capSize`
  from `ensureMatched` and from the "Re-match font" button.

### Undo/redo selection + status (ScreenshotEditor.tsx)
- `restore()` now remembers the selected item it had to drop (e.g. undo of a
  + Region add) in `lastSelectedRef`, and a redo that brings that item back
  re-selects it — re-matching it first if its match/style was cleared — so
  the editor panel returns with its fields. A selection that survives the
  undo/redo is re-matched too if needed.
- `checkpoint()` clears the remembered item: a new edit kills the redo stack,
  so the item can never come back.
- `undo()` / `redo()` now set the status: "Undid the last change — N text
  lines on the image." / "Redid the last change — N text lines on the
  image." — the old "Added 1 line." message can no longer stand after an undo.
- Note: `restore` calls `ensureMatched` (declared below it) in its body only —
  same as the existing `scheduleRender()` call there. The body runs from event
  handlers after the first render, so no TDZ risk; it is deliberately NOT in
  the dep array (dep arrays are evaluated at render time).

### Colour hex (ScreenshotEditor.tsx)
- The hex code is shown next to the colour swatch (`#RRGGBB`, uppercase,
  tabular-nums), updating live as the swatch changes.

## Proof

- Offline `match()` unit test 6/6 (esbuild bundle, stubbed document): 237 px
  empty rect + cap 24 → 24; no cap → 329.17 preserved; small empty rect
  untouched; cap below the floor → 6; real text never capped (329.17 with a
  cap passed); fallback still Arial 400. One test caught a real edge first
  (cap below the floor returned 4) — fixed by applying the floor after the cap.
- Build exit 0 (1872 pages, 1981 dist files, harden 0 leaks). Bare-name chunk
  check: 0 real hits in `ZeroImageStudio.D35vs-jO.js` — the two `restore(`
  hits are `ctx.restore()` calls and the one `select(` is `input.select()`;
  new strings "Undid/Redid the last change" present in the chunk.
- Local CDP verification on the built dist (fixture-driven, 17/19 + 4/4
  re-run, 0 console exceptions): mount; colour hex `#000000` next to the
  swatch; edit undo restores text + "Undid..." status + panel kept; redo
  restores edit + "Redid..." status + panel kept; empty 237 px region capped
  at the live median (28, Size input "28"); undo of the region removes it,
  clears selection/panel, status "Undid..."; redo restores it, re-selects it,
  panel back, size still 28. The two v2 "fails" were the test's own
  stale-median assertion — the background re-match had legitimately changed
  a fixture's size (median 27.97 = (24 + 31.94) / 2), the cap was still
  correct. Local headless Chrome cannot load the Tesseract CDN (same as batch
  52) — real OCR + the real + Region drag were covered by the cloud check.
- Preview `9d715122` live (page 200, new chunk 200 / 345,136 B, both new
  strings in it).
- Cloud live check PASSED 3/3 + sanity (04:11–04:15 IST, Try-a-sample, no
  upload): 12 lines detected, median size 29.77 px (24–56.07); tall empty
  region dragged over the blank bottom area → Size **29.76** (not ~329);
  Ctrl+Z → region gone, status "Undid the last change — 12 text lines on the
  image.", panel closed; Ctrl+Shift+Z → region back, selected, panel with
  fields, status "Redid the last change — 13 text lines on the image.", Size
  still 29.76; hex shown for every line checked (#93C5FD, #FFFFFF, #FDE68A,
  #A7F3D0); edit "Summer Launch 2026" → "Winter Launch 2027" applied on the
  canvas; Download PNG produced a real 689,513-byte 1200×920 PNG, verified
  independently by byte inspection.
- Production `7d663f6e` live-verified by curl: `zeropdf.cv/screenshot-editor/`
  200 with the new chunk `ZeroImageStudio.D35vs-jO.js`, chunk 200 / 345,136 B
  with "Undid the last change" in it. GitHub re-checked before the production
  deploy: `ZeroImageStudio.tsx` sha 59c2e00f94 and `ScreenshotEditor.tsx` sha
  5c4c3ba8 unchanged — no user changes to sync.

## Spotted, not fixed (out of scope for this item)

- The OCR-failure status has a doubled period: "Detection failed: Could not
  load the text-recognition engine (tesseract.js). Check your internet
  connection.. Check your internet connection (the OCR engine loads from a
  CDN)." — the error message already ends with a period and `detectAll` adds
  another. Pre-existing copy nit, one-character fix in `detectAll`'s catch.

## Files changed (7 to push)

Code: `src/components/ScreenshotEditor.tsx`, `src/lib/photoTextFontMatch.ts`.
Docs: `muse changes/56th-changes.md` (this file), `muse changes/todo.md`,
`README.md`, `muse changes/your-audit.md`, `muse changes/full-fix-list.md`.
