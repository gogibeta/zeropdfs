# Batch 59 — Lossless by default, every tool (2026-12-12)

User order 18:48 IST: "We have huge pdf tools also all other images all
every tools make sure all should be loss less until if there is option and
select it man" — every tool outputs lossless by default; lossy only when
the user selects a lossy format/quality/compression option.

## Audit + fixes
Defaults that were silently lossy:
- Image tools (ZeroImageStudio): default output format WebP quality 0.84
  → PNG lossless; quality default 0.98 (applies only if user picks JPG/WebP).
- imageEngine.processImageCanvas: default format WebP → PNG; default
  quality 0.85 → 0.98.
- Photo Studio export quality 92 → 98 (default format already PNG).
- Video tools: default quality Medium (60% bitrate) → High (full bitrate,
  capped 95% of source); re-encode audio 128k → 256k.
- JPG→PDF (imagesToPdf): JPEG inputs were decoded + re-encoded at 0.92 →
  original JPEG bytes embedded byte-for-byte (lossless passthrough).
- JPG→JXL: quality passed as 0.85 on @jsquash/jxl's 0–100 scale (near
  worst quality!) → lossless JXL encode.

JPEG replaced with lossless PNG in generated outputs:
- Searchable PDF page image, PPTX→PDF slide images, HTML/EPUB→PDF slices,
  Word→PDF and EPUB→PDF page images, PDF→DOCX page images, PDF→PPTX slide
  images, handwriting→PDF pages.
- Instagram carousel slides and 3×3 grid tiles (were JPEG 0.92).
- Scan-to-PDF camera captures (were JPEG 0.9).

Max quality (0.98) where the user selects a lossy format:
- Caption/signature burn re-encode, JXL→JPG, image converters
  (heic-to-jpg, generic converters), passport photo JPG (portals require
  JPG), graph JPEG export, profile-picture WebP, Telegram sticker WebP.
- MP3 encodes 128/192 kbps → 320 kbps (ffmpeg VBR -q:a 2 → 0).

Already lossless / user-selected lossy (no change): compress-image-to-*KB
and image optimizer (compression is the selected option), PDF compress
(quality option, quality-first defaults from batch 58), audio converter
default WAV, screenshot editor PNG, background remover PNG, video
converter stream-copy, preview/thumbnail images (not downloads).

## Proof
- Build exit 0 (1872 pages), harden 0 leaks. CDP mount check:
  /image-resize/, /image-to-pdf/, /passport-photo-maker/,
  /audio-converter/, /image-upscaler/ all mount, 0 JS exceptions.
- Deployed production e2ab59b4. Live check 2/2 (18:53–18:54 IST):
  image-resize with defaults → photo_image-resize.png, "Done! 18.0 KB →
  65.5 KB (800×600)", default format shown PNG; image-to-pdf →
  "Converted 1 image(s) to PDF (19.0 KB)." Downloads verified: PNG
  800×600, pixels match the source JPEG within ±1 (JPEG decoder
  rounding; PNG encode lossless); PDF contains the original photo.jpg
  bytes byte-for-byte (18,476 B passthrough proven).
