# Batch 61 — PDF tools improvement II: merge queue, crop, organize (2026-12-12)

Audit items 5–7 from the 18:55 IST PDF improvement audit:

1. **Merge queue**: drag-to-reorder rows (⠿ handle), remove-file ✕ per
   row, and page ranges/page counts now follow their file when reordering
   (previously ranges stuck to the position, so ↑↓ silently reassigned
   them to a different file).
2. **Crop**: per-side margins (top/right/bottom/left, was one margin for
   all sides) + **auto-trim white margins** — renders each page, finds
   the ink bounding box, sets CropBox/MediaBox to content + 12pt pad.
   Lossless: only page boxes change. (`autoTrimPdf` in pdfEngine.)
3. **Organize pages**: duplicate page (⧉) and insert blank page (+▭)
   buttons per thumbnail. Organize callbacks are now position-based
   (duplicates/blanks have no unique source index); blank pages are
   inserted at the first page's size.

## Proof
- Build exit 0 (1872 pages), harden 0 leaks. CDP mount: /merge-pdf/,
  /organize-pages/, /crop-resize-pdf/ mount, 0 JS exceptions.
- Deployed production 6e443a36. Live check 2/2 (19:04–19:05 IST):
  organize duplicate + insert blank → "Saved 5 organized pages (1.7 KB)"
  (order p.1/blank/p.1/p.2/p.3); crop auto-trim → "Auto-trimmed white
  margins on 1 page(s) (737 B)". Downloads verified: organized PDF
  5 pages with page 2 blank; trimmed page 612×792 → 244×41 pts, text
  intact.
