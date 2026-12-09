# 38th changes — Caption / signature overlay wired everywhere (batch 38)

Ordered 2026-12-05 10:34 IST. Every visual-output tool gets a caption /
signature overlay: live preview, drag anywhere, typed caption, typed
signature in script font, hand-drawn signature pad, size / color / opacity /
font controls, quick-position presets. Overlay OFF by default; existing
export unchanged when off.

## What was built

**Shared component** `src/components/CaptionOverlay.tsx`:

- `CaptionOverlay` + `CaptionControls` + `drawCaptionOnCanvas` +
  `defaultCaption`. Caption text and drawn-signature centres are clamped
  inside the canvas; the drag chip measures itself and clamps by half its
  rendered size (no clipping at edges, incl. bottom-left).
- `burnCaptionIntoBlob` accepts PNG / JPEG / WebP / AVIF; GIF / ICO / ZIP and
  other types pass through unchanged; disabled / empty caption returns the
  original blob.
- Optional `imgClassName` prop so callers can size previews whose source has
  no intrinsic dimensions (added in the re-test fix round).

**Wiring** (16 files carry the controls: the component, GeminiWatermarkRemover,
QrGenerator, and 13 tool files) — main image studio, QR / barcode /
profile-picture branches, background generator, webcam photo, PhotoBaerStudio
export, Gemini watermark remover, five SocialCreatorCalcTools image tools,
StudentGraphStudio PNG export, thumbmark generator, collab whiteboard,
passport photo maker, compress-image tools, safe-zone, image upscaler, photo
collage, PSD-to-PNG, WebP/AVIF optimizer, video frames/thumbnails,
spectrogram/waveform, SVG Export PNG.

**Deliberate exclusions** (unchanged by design): QR codes that must scan,
byte-faithful conversions, animated / video / audio outputs, vector outputs,
PDF / document / text tools, viewers, ZIP outputs, text-favicon.

**Behaviour notes:**

- Main-studio controls render when a file is loaded, before Run; the
  draggable chip appears on the result preview after Run.
- Optimizer controls render before the DropZone (optimisation runs on drop);
  the status line measures optimisation on the pre-caption output and appends
  "Caption added — final file X" when the caption changes the size.
- Safe-zone export burns the caption into the 1080×1920 canvas after drawing
  the zones. Video frames burn it into each captured frame before storing.
- PSD preview stays un-captioned and wrapped; download re-renders from the
  stored PSD canvas and burns on demand. Same for spectrogram.
- If caption text is wider than the whole image it can still clip (tiny PSD
  sample) — clamping cannot make it fit.

## Live verification (deployments `6dad623f` → `c9ad802b`, 2026-12-09)

**First final run (ac7fe618, on `a55f4d80`): 6/8 PASS, 2 FAIL.**

PASS: passport (face detected, caption visible, person_passport_us.jpg 65 KB);
collage (caption exactly once, collage-2x2.png 176 KB); PSD (caption on 101px
preview, converted-psd.png 3 KB); video frames (both frames captioned, 19 KB);
spectrogram (caption on result, 27 KB); optimizer status ("Caption added —
final file 75.1 KB", download 76 KB = rounding).

FAIL 1: svg-tools Export PNG preview collapsed to 0px (raw SVG data URL has
no intrinsic size) — caption unconfirmable on preview.
FAIL 2: /webcam-photo/ showed NO caption controls without a camera — controls
only rendered after a shot existed. Routing lesson: the real /webcam-photo/
is JellykitImageStudio → JellykitImageSpecial WebcamPhoto, NOT the
JellykitMediaTools branch wired earlier — check tools.ts module mapping
before wiring.
EXTRA BUG found in code during the fix: the passport 4×6 sheet was drawn from
the already-captioned canvas, so every sheet copy inherited the caption
despite a comment saying the sheet stayed clean.

**Fixes (deployment `c9ad802b`):** CaptionOverlay gained optional
`imgClassName`; SVG export preview is now a fixed 512×512 box;
WebcamPhoto controls render ALWAYS + drag chip on live video; passport sheet
now drawn from a separate clean re-render.

**Focused re-test (ae0daeb2, on `c9ad802b`, 2026-12-09 11:59–12:10 IST): 3/3 PASS.**

1. SVG export preview: real 512px box, "HELLO TEST" visible on the preview,
   dragged bottom-centre → top-left, Export as 512px PNG downloaded
   svg_export.png 20 KB.
2. Webcam photo: caption checkbox + tabs + text field + Size / Color /
   Opacity / Font controls all visible BEFORE starting the camera; Start
   camera honestly reports "No camera available: Requested device not found"
   (not a fail — no camera in the cloud browser).
3. Passport sheet: face detected, caption visible on the single photo
   (person_passport_us.jpg 65 KB); the 4×6 sheet (passport_4x6_printable_sheet.jpg,
   151,446 bytes, 1800×1200) inspected directly on disk — exactly 2 copies,
   NO "HELLO TEST" anywhere on either copy. Single photo carries the caption;
   the sheet stays clean.

**Earlier runs on the same batch:** 4/4 PASS on `32924ee9` (add-caption drag
clipping + controls-before-Run, optimizer, safe-zone); 6/6 older FIXED PDF
tools re-tested PASS on `6dad623f` (rotate-pdf, delete-pdf-pages, split-pdf,
pdf-to-text, pdf-to-jpg, pdf-to-png — real downloads, flipped to DONE in the
fix list; DONE 410 → 416, FIXED 18 → 12, of 428).

## Scope honesty

Not every wired branch has been individually live-tested: compress-image,
image-upscaler and several watchdog-wired tools (Gemini watermark remover,
QR/barcode/profile-picture branches, background generator, five
SocialCreatorCalcTools tools, StudentGraphStudio PNG export, thumbmark
generator, collab whiteboard) are code/build-verified only. They are wired
with the same shared component that passed live wherever it was tested; a
per-branch live sweep remains open as part of the remaining FIXED re-tests.

## Files changed

- `src/components/CaptionOverlay.tsx` — shared component (+ `imgClassName`).
- `src/tools/JellykitDesignCssTools.tsx` — SVG export preview box.
- `src/tools/JellykitImageSpecial.tsx` — WebcamPhoto always-on controls.
- `src/tools/ViralTrendsTools.tsx` — passport clean-sheet render.
- Plus the earlier wiring across 13 tool files, GeminiWatermarkRemover and
  QrGenerator (deployments `6dad623f`, `32924ee9`, `74bb579d`, `a55f4d80`).
- `muse changes/todo.md` — caption line 31 checked off here.
- `README.md`, `muse changes/your-audit.md`,
  `muse changes/full-fix-list.md` — batch 38 noted; 6 FIXED flipped to DONE.

Deployment: `c9ad802b` (production, via `zeropdf.cv` + `zeropdfs.pages.dev` 301).
