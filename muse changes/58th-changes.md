# Batch 58 — PDF quality: lossless unlock + no quality drop across PDF tools (2026-12-12)

User defect report 18:35 IST: "Password remover of pdf has issues which
issue is it works but the quality of pdf drops man fix for all PDFs tools
man all means pdf quality should be same not drop please all fix".

## Root cause (password remover)
`remove-password` / `unlock-pdf` re-rendered every page of an encrypted
file to a canvas at scale 1.5, encoded JPEG quality 0.85 and embedded the
images — visible quality drop, text layer destroyed, file often bigger.

## Fixes
1. **Lossless unlock (new `src/lib/qpdfDecrypt.ts`)** — QPDF compiled to
   WASM (@neslinesli93/qpdf-wasm 0.3.1, Apache-2.0, lazy-loaded from
   jsDelivr with 30s timeout + retry) decrypts the file structure itself:
   output quality, text, vectors and images are the original content,
   unencrypted. Owner-password-only files (restrictions, empty user
   password) now unlock with no password prompt. Wrong password gives a
   clear error. Raster fallback only if the engine cannot load, now at
   scale 3 / JPEG 0.95 with an honest status line.
2. **Flip PDF structural** (`flipPdf`) — was rasterising at scale 2 /
   JPEG 0.92; now wraps each page content stream in a mirror matrix
   (lossless). Annotations dropped (rectangles would misalign).
3. **Repair PDF** — new middle strategy: QPDF structural rewrite
   (lossless) before the raster fallback; raster fallback raised to
   scale 3 / JPEG 0.95.
4. **Pixel-transform tools raised to scale 3 / JPEG 0.95** (raster is
   inherent): invert/dark/sepia/grayscale (`invertPdfColors`, was
   1.8/0.9), destructive redaction boxed pages (was 2.0/0.92),
   flatten rasterize-all (was 2.0/0.92), zero-ink-pdf (was 1.8/0.88).
5. **Convert outputs raised**: PDF→DOCX page images scale 1.0→2.0,
   JPEG 0.82→0.92; PDF→PPTX 1.5→2.5, 0.88→0.92; searchable-PDF page
   image 0.88→0.92; PPTX→PDF slide images 0.88→0.92; PDF→images JPEG
   0.92→0.95; annotated-PDF raster fallback scale 2→3 (1.25→2 over
   50 pages), JPEG 0.92→0.95.
6. **Compress defaults quality-first**: default quality 0.72→0.85,
   render scale 1.25→1.6 (engine already returned the lossless
   structural result whenever raster was not smaller).

Audited and already lossless (no change): merge, split, rotate,
organize, crop/resize, n-up, watermark, page numbers, Bates, booklet,
alternate mix, metadata edit, privacy clean, form flatten, image
embedding tools, OCR scales (2–3x).

## Proof
- Offline QPDF test (node, same WASM): encrypted fixture (password
  secret123) decrypts exit 0, output has no /Encrypt, text layer intact
  (pdftotext); wrong password exit 2 "invalid password"; owner-only
  fixture decrypts with empty password exit 0.
- Build exit 0 (1872 pages), harden 0 leaks. CDP mount check on
  /remove-password/, /unlock-pdf/, /flip-pdf/, /compress-pdf/,
  /pdf-reader/: all mount, 0 JS exceptions.
- Deployed production 8c747aed. Live cloud check 3/3 (18:44–18:45 IST):
  locked file + password → "Unlocked losslessly (934 B → 707 B) — original
  quality, text layer and vectors kept exactly."; restrictions-only file,
  no password → same lossless status (935 B → 707 B); flip horizontal →
  "Mirrored PDF (horizontal, 978 B)." Downloads byte-verified: unlocked
  files 707 B, no /Encrypt, pdftotext reads the original text; flipped
  file content stream is `q -1 0 0 1 612 0 cm` + untouched original stream.
