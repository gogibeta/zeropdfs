# Batch 90 — Verified display copy for password-protected PDFs (2026-12-13)

Watchdog resume: heartbeat stale 22 min (last beat 12:25 IST, batch 89
GTA deletion), no browser task or subagent running. GitHub todo matched
local exactly (45 unchecked). Top item (SignValid live positive test)
is blocked on the user's genuine CCA-signed PDF — cannot be fabricated
— so resumed the next buildable item, todo line 33. GTA not touched
(deleted batch 89, user order).

## Before

`createVerifiedDisplayCopy()` threw on any encrypted file: "Remove the
password with the Unlock PDF tool, then re-check." That refused exactly
the documents SignValid exists for — e-Aadhaar / e-PAN / ITR-V are
encrypted first and signed afterwards.

## Change

- `src/lib/pdfCryptoSign.ts`: `createVerifiedDisplayCopy(bytes, report,
  password?)` — encrypted files are decrypted LOSSLESSLY with the qpdf
  engine (`decryptPdfLossless`, lazy dynamic import, engine loads only
  for encrypted files) using the password the user entered, then the
  green stamp is drawn on the decrypted structure. Text/vectors/images
  stay the original — no rasterisation (better than the todo's original
  pdf.js-raster plan, which predated the batch 63 qpdf engine).
  Restrictions-only files (empty user password) decrypt with no
  password. Missing password → clear "enter its password in the box
  above" error; wrong password → clear error, no copy made.
  Verification always ran on the original signed bytes; only the
  display copy is built from the decrypted rendering. Returns
  `wasEncrypted`.
- `src/tools/SecurityPrivacyTools.tsx`: passes the entered password to
  the copy builder; success message notes "password removed losslessly
  for the copy"; password box text now says the password also unlocks
  the verified display copy download; verified-copy panel warns when
  the file is encrypted and not yet unlocked.

## Proof

- GitHub copies of both edited files matched local before editing
  (blob SHA identical) — no other-agent work regressed.
- Build exit 0 (1882 pages, sitemap 933 URLs), harden exit 0, bare-name
  check 0 for createVerifiedDisplayCopy / decryptPdfLossless /
  PdfPasswordRequiredError / WrongPdfPasswordError in built chunks;
  new strings present in SecurityPrivacyTools.Sz_hgXkB.js +
  pdfCryptoSign.A2lGG3hp.js; dynamic import resolves to the pdfEngine
  chunk that carries qpdfDecrypt.
- Deployed production f980c2be; zeropdf.cv/pdf-signature-checker/
  ?v=batch90check serves the new chunk (HTTP 200).
- Cloud browser live check 5/5 PASS with a real password-protected
  test PDF (open password test1234): page loads; password box appears
  mentioning the verified display copy download; unsigned file gets
  NO tick and NO download button ("No digital signature was found in
  this file — there is nothing to verify… no tick, ever" — gate
  intact); correct password → "Password accepted — preview unlocked",
  preview renders; no errors / "[object Object]".
- Still unproven (same blocker as todo line 32): the all-pass →
  stamped-copy download on a genuine CCA-signed encrypted PDF needs
  the user's own e-Aadhaar/e-PAN. The decrypt engine itself is the
  batch 63–65 proven unlock path; the stamp path is batch 51 proven.
