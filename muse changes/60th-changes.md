# Batch 60 — PDF tools improvement I: encrypted inputs, split modes, batch fixes (2026-12-12)

User order 18:55 IST: audit merge/split and all PDF tools for
improvements, add to todo, continue. Findings logged in todo.md
(7 items). This batch fixes 1–4:

1. **Encrypted PDFs no longer silently break tools.** Merge, split,
   extract, delete, rotate, organize, compress, flip, crop, n-up,
   workflow and alternate-mix loaded files with ignoreEncryption and
   copied pages from the encrypted source — blank/corrupt output, no
   warning. Now inputs are decrypted losslessly first (QPDF): 
   restrictions-only files unlock automatically, password-protected
   files use the new "PDF password" field, and a missing/wrong password
   gives a clear error instead of a broken file.
   (`ensureDecrypted`/`isPdfEncrypted` in src/lib/qpdfDecrypt.ts;
   wired into EssentialPdfTools + pdfEngine merge/alternate-mix.)
2. **Split PDF modes**: every page (existing), every N pages, custom
   ranges separated by semicolons (one PDF per range), into equal parts.
3. **Rotate PDF batch**: multiple files now all rotate into a ZIP
   (previously only the first file was processed).
4. **Compress batch target**: batch mode now honours target-KB per file
   via compressPdfToTarget (previously ignored).

Still open from the audit (next batches): merge queue drag-reorder +
remove-file + ranges following the file; crop per-side/visual/auto-trim;
organize duplicate/insert-blank/drag.

## Proof
- Build exit 0 (1872 pages), harden 0 leaks. CDP mount: /merge-pdf/,
  /split-pdf/, /rotate-pdf/ mount, 0 JS exceptions.
- Deployed production 15601e4d. Live check 2/2 (18:59–19:00 IST):
  merge locked-secret123.pdf (password entered) + test-upload.pdf →
  "Merged 2 PDFs (2 pages, 932 B)"; split secret-3pp.pdf every 2 pages →
  "Split complete — 2 part(s) from 3 pages." Downloads verified: merged
  PDF 2 pages, no /Encrypt, both pages' text intact; split ZIP parts are
  2 pages + 1 page.
