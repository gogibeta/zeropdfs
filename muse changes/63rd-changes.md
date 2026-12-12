# Batch 63 — PDF password unblocker rebuilt on pdfstudio qpdf WASM (2026-12-12)

User supplied deep-research report (browser-pdf-unblock-deep-research):
fayazara/pdfstudio (qpdf 12.3.2 → WASM, Apache-2.0) is the engine that
actually works end-to-end (R2 RC4-40 → R6 AES-256 verified). Rebuilt:

- src/lib/qpdfDecrypt.ts rewritten on pdfstudio@0.4.0 (jsDelivr ESM +
  wasmUrl, lazy load, 30 s timeout, cached promise cleared on failure).
  Same exports for existing callers (decryptPdfLossless, ensureDecrypted,
  isPdfEncrypted sync pre-check, qpdfRewrite now via repair()).
- New probePdfEncryption(): isEncrypted + requiresPassword + getInfo
  (only when no password needed — getInfo throws on user-password
  files). Wrong password vs damaged file vs engine-load failure are
  three distinct errors (PdfPasswordError / PdfError / load error).
- Remove Password / Unlock PDF: file is probed on select. Banner says
  not-encrypted / restrictions-only auto-unblock (password field
  hidden) / open password required (field shown). Never asks before
  trying empty password. Raster fallback kept only for engine-load
  failure, with honest status.
- Encrypt PDF / PDF Restrict: now qpdf lock() AES-256 R6 with
  permissions (print/modify/annotate/extract) instead of the custom
  encryptor; old engine only as load-failure fallback.
- Verified CDN: pdfstudio@0.4.0 dist/index.js 200, dist/wasm/qpdf.wasm
  2,244,725 B. Build exit 0, 1890 pages, harden 0 leaks; pdfstudio URL
  present in built chunk (runtime import, not bundled).
- Deployed production 2ed745fc. Live check 2/2 (19:18–19:20 IST):
  locked fixture → banner "needs its open password", field shown,
  secret123 → "Unlocked losslessly (934 B → 707 B)"; restrictions-only
  fixture → banner "auto-unblock, no password needed", NO password
  field, run → "Auto-unblocked (935 B → 707 B)". Both downloads
  byte-verified: 707 B, no /Encrypt, original text stream intact.
- Note: in-page Download button did not start a download in the cloud
  browser (toast button worked) — logged in todo to check.
