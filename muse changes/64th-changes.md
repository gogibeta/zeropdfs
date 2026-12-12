# Batch 64 — Audit fixes I: self-hosted qpdf, Tesseract 7, lossless compress (2026-12-12)

User-supplied full audit verified claim by claim; real problems fixed:

- **pdfstudio self-hosted**: vendored pdfstudio@0.4.0 under
  public/vendor/pdfstudio/ (index/runner/errors/images + wasm/qpdf.js
  62,770 B + qpdf.wasm 2,244,725 B, sizes match jsDelivr listing).
  qpdfDecrypt loads same-origin — no CDN, no supply-chain risk.
- **Tesseract.js 5.1 → 7.0.0**: loader, worker and core
  (tesseract.js-core@7.0.0) URLs bumped in photoTextTesseract.ts,
  photoTextOcr.ts, AiSmartTools.tsx, ConvertFromPdfTools.tsx; all
  three 7.0.0 files verified HTTP 200 before shipping.
  pdfEditorSession.ts (other agent) still on 5.1.1 — left for them.
- **Compress**: compressPdf now also tries qpdf compress() (zlib 9 +
  object streams, images never resampled) and keeps the smallest
  lossless candidate before any raster fallback.
- **Duplicate pdfEngine bundles**: not real — one chunk in dist; the
  audit crawled two deployments mixed by the 24h HTML edge cache.
- Logged NOT DONE in todo: pdf.js 6.5 (batch 65), PDFium editor/
  redaction, MuPDF AGPL decision, ZetaOffice, PaddleOCR, Download
  button check.
- Build exit 0, 1890 pages, harden 0 leaks (2005 files).
- First deploy b96309de FAILED live check: cf_pages.py skipped .wasm
  files (old CDN assumption) so qpdf.wasm 404'd and the engine never
  loaded. Fixed the deploy script to upload wasm as binary, redeployed
  c914ee9c, wasm verified 200 application/wasm + magic bytes.
- Live check PASS (19:35–19:37 IST): restrictions-only banner, no
  password field, "Auto-unblocked (935 B → 707 B)", download 707 B.
