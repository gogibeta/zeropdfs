# Batch 66 — pdf.js 3.11.174 → 6.5.438 (2026-12-12)

Audit P0: rendering/text engine was from 2023.

- pdfjs-dist 6.5.438 (npm tarball extracted manually — npm install
  hits FS permission errors in this VM; package.json pinned exact).
  ESM-only build: worker import updated to pdf.worker.min.mjs.
  canvasContext render param still supported in v6 — no call-site
  changes needed (reader, preview, editor, annotate all unchanged).
- Build exit 0, 1890 pages, harden 0 leaks; worker emitted as
  pdf.worker.min.<hash>.mjs. Deployed production f31b5e48.
- Live regression 2/2 (20:11 IST): PDF Reader renders the page with
  "Hello PDF Editor Pro" visible, Page 1/1, controls present;
  PDF-to-Text extracts "=== Page 1 === Hello PDF Editor Pro".
  No errors either page.
