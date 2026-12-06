# 19th changes — UI overhaul part 3: image tools two-column shell + a real bug the restyle exposed

Design source: the backbencher image-tool pattern (photo-editor,
image-resize, grayscale-image — see `~/workspace/zeropdfs-audit/backbencher-design-study.md`):
left ~320px settings panel with grouped controls, right preview/result
card on a checkerboard, solid blue full-width Download with live size +
white Copy button, live updates.

## Image tools two-column shell (`src/tools/JellykitImageStudio.tsx`, main return — all 153 image tools)

- The main return is now a two-column grid (`lg:grid-cols-[320px_minmax(0,1fr)]`):
  - LEFT — white "SETTINGS" panel: format dropdown, Width/Height,
    Quality slider, Rotate, Flip, text overlays, remove-background
    Method/Tolerance/Background controls — same elements, stacked
    vertically instead of a 4-column grid. Below them an "EXPORT"
    section: full-width blue "Run {tool}" button, full-width blue
    "Download {name}" button (when a result exists), full-width white
    "Copy image" button (new — copies the preview to the clipboard via
    ClipboardItem; falls back to an error, never a lie), status and
    error text.
  - RIGHT — white "PREVIEW" card: "PREVIEW" eyebrow + "Result" pill,
    the result image on a checkerboard background (`max-h-[480px]`),
    an empty-state message ("Upload an image and press Run — the
    preview appears here.") before the first run, LoadingState while
    busy, and the remove-background touch-up / ManualErase / metadata /
    ASCII / palette outputs below the image.
- `.checkerboard` utility added to `src/index.css` (conic-gradient
  16px tiles, dark-mode aware) so transparency is visible in previews.
- image-compare keeps its before/after slider full-width above the grid
  (its Run row stays hidden, as before). The QR/barcode/favicon early
  returns are untouched (separate small layouts).

## Bug found by the verification — missing imports (pre-existing, NOT caused by the restyle)

- Image Resize's Run failed live with "processImageCanvas is not defined".
  Root cause: `JellykitImageStudio.tsx` CALLED `processImageCanvas`
  (3×), `fileToImage` (6×) and `downloadBytes` (1×) but its import lines
  did not list them — the build has NO type-check and Rollup leaves
  unbound identifiers as runtime globals with only a warning, so the
  broken bundle shipped. The minified chunk proved it: bare
  `processImageCanvas(` / `fileToImage(` calls, not bound to the
  imageEngine import. Affected: image-resize, batch resize, exif/metadata
  tools (processImageCanvas), favicon/app-icon/mockup/meme/stitch/combine
  tools (fileToImage), and the saveBytes path (downloadBytes).
- Fix: added all three to the imports (imageEngine + sanitize). After
  rebuilding, the chunk has ZERO bare references to any of them (fully
  bound to minified imports).

## Live verification (deployment `8463e191`, then fix `0d20cf3f`)

- 2026-12-06 18:39–18:44 IST: remove-background PASS — two-column layout,
  AI fast cutout in ~15 s ("Subject (fast) cut out with AI (31.3% of
  pixels transparent). 91.7 KB → 992.3 KB (800×1200)."), person on a
  checkerboard, touch-up panel, full-width blue Download + Copy image,
  download confirmed (toast "Your file is ready:
  person2_remove-background.png"). Image-resize LAYOUT PASS (two columns,
  ~305px SETTINGS panel, empty-state preview) but Run FAILED with the
  import bug above (retried once, same error).
- 2026-12-06 18:48–18:49 IST (re-test, fresh tab, `0d20cf3f`): image-resize
  PASS — no error, "Done! 18.0 KB → 3.9 KB (400×600).", resized image in
  the PREVIEW card with a "Result" badge, full-width blue "Download
  photo_image-resize.webp" + "Copy image", download confirmed (toast).
- Note: a tab loaded before a deploy keeps the old layout/bundle until a
  fresh load — that is caching, not a second failure.

## Still pending (unchanged — next in line)

- Per-family shells: PDF file-bar + toolbar rows for the other PDF
  components (EssentialPdfTools etc.), audio waveform layout, no-file
  "VALUES panel" pattern for dev/text tools.
- DownloadBar / "Your file is ready" toast redesign.
- Schema rebuild, GTA ×6, Discord, IMG batch, PDF/MISC, final sweep —
  all in todo.md.
