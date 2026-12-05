# 13th changes — incremental signing: earlier signatures survive + one persistent certificate (2026-12-06)

User question 2026-12-05 23:54 IST: he signed his eMudhra-signed Preview PDF with our sign tool twice, and the viewer still showed "?" — "why is the ? mark still ? not getting ticked automatically why?" Two separate problems, both real:

1. **The "?" is Adobe's trust model, not a broken signature.** Our certificate is self-signed (fresh cert generated per signing, CN = the signer name, issuer == subject). Adobe/any viewer shows "?" = "validity unknown" for ANY self-signed signature. The green tick needs a certificate Adobe already trusts (his eMudhra DSC) or the user trusting our certificate once in Adobe. Our site's green panel only proves the hash is intact — it never proved trust, and the old copy didn't say so.
2. **Signing destroyed the eMudhra signature.** `signPdfCryptographically` (and the visual-stamp step before it) does a full pdf-lib rewrite, so every earlier signature's ByteRange offsets go stale → digest mismatch. Only the newest signature survived each signing. Verified offline before fixing: original file 1 sig valid; after our 1st signing eMudhra BROKEN, ours intact; after 2nd signing eMudhra + ours #1 BROKEN, ours #2 intact. (The tool's amber warning already disclosed this; the user signed anyway, twice.)

## What changed

### 1. Incremental (append-only) signing — `src/lib/pdfCryptoSign.ts`

New `signPdfIncrementally(pdfBytes, opts)` — nothing is rewritten, the new signature is appended to the file, exactly like Adobe does it:

- Parses the trailer (last `startxref`, `/Size`, `/Root`, `/ID`; throws on `/Encrypt`), reads the structure via pdf-lib WITHOUT saving (AcroForm + page dict text via `toString()`, `/Fields` and `/Annots` resolved via `lookupMaybe`).
- Appends: updated page dict + updated AcroForm (same object numbers), new signature dict (fixed-width 10-digit ByteRange placeholder, 16,384-hex Contents placeholder), new widget (field name `Signature_<ts36><rand>`), `/AP` Form XObject appearance (white box + border; text lines name/date/reason; optional drawn-signature image as RGB XObject + `/DeviceGray` SMask from `opts.appearanceImage {width,height,rgba}`), classic xref append with `/Prev` + copied `/ID`, then ByteRange patched in place (same length) and the PKCS#7 filled via the shared `createDetachedP7Hex` helper (extracted from `signPdfCryptographically`; `signPdfCryptographically` now accepts `PdfSignOptions.identity` too).
- Returns `{signedBytes, certFingerprint, signerCN, preservedSignatures, totalSignatures}`.
- **Direct-AcroForm case (the blocker):** the eMudhra original stores its AcroForm as a DIRECT dict inside the catalog (`14 0 obj <</Names 13 0 R/Type/Catalog/AcroForm<</SigFlags 3/Fields[25 0 R]...>>`), so there is no AcroForm object number to reuse — the first node test threw "this PDF has no AcroForm to extend". Fixed: when the AcroForm is direct, it becomes a NEW object and the catalog gets a new version (same object number, from trailer `/Root`) whose inline `/AcroForm` is replaced by a ref to it (`replaceDirectDict`, nested `<< >>` depth-aware). Indirect AcroForms keep the old same-number path.
- `signPdfIncrementally` also accepts `opts.identity` (persistent cert) or `p12Bytes` (real DSC).

### 2. One persistent signing identity per browser

New `getStoredSigningIdentity` / `createStoredSigningIdentity` / `getOrCreateSigningIdentity` / `loadStoredIdentity` / `storedIdentityCertDer` + `certFingerprint` — one RSA-2048 self-signed certificate per browser, stored in localStorage key `zeropdf.signingIdentity.v1` (PEM pair). The same certificate signs every file from that browser, so trusting it once in Adobe makes every later file tick green. Previously a fresh cert was generated per signing, so even a trusted cert would only cover one file.

### 3. Component wiring — `src/tools/EditAnnotateTools.tsx` (sign-pdf branch)

- If the file already has cryptographic signature(s) AND crypto is ON: the **incremental path** runs on the ORIGINAL `bytes0` — the pdf-lib visual stamp is skipped entirely (the visual rides in the widget's `/AP` appearance, built from the same typed/drawn/photo signature, downscaled to ≤400px via `createImageBitmap` + canvas). Status: "Signed incrementally (Satwik, SHA-256 cert BE1BD278B06B…) — the 1 earlier signature(s) still verify, and your new one is on page 1."
- Unsigned files keep the old path, but now also use the persistent identity.
- Amber already-signed warning rewritten: with crypto ON the existing signature(s) keep verifying; only visual-stamp-only (crypto OFF) still rewrites and breaks them.
- Post-sign box (new, shown when a self-signed identity was used): **"Why does Adobe show '?' on my signature?"** — explains Adobe only ticks certificates it trusts, the site signs with your own certificate (CN shown), and the one-time trust steps (Acrobat → Preferences → Signatures → Identities & Trusted Certificates → Import the .cer, trust for certified documents). Includes a **Download my signing certificate (.cer)** button (`storedIdentityCertDer` → Blob). Also notes signing with a DSC .p12 ticks immediately (Adobe already trusts it).
- The checker needs NO changes — it correctly reports stale dicts as broken and intact ones as intact; `coversWholeDocument` is false for older sigs in an incrementally-signed file, which is correct per spec (they cover the document as it was when signed).

## Verification (deployment `a218be1a`)

- **Node tests (`sign-inc-test.mjs`, T1–T4, all pass):** T1 incremental-sign original → eMudhra + new sig both intact; T2 sign T1 output again → all 3 intact; T3 rewrite path on unsigned Prantik file still works; T4 incremental + appearance image works. Verified a second way with the independent digest checker (`verify-final.mjs`, manual DER OID hunt + SHA-256 over ByteRange bytes): inc1.pdf both digests match, inc2.pdf all three match.
- **Live test (cloud browser, sign-pdf, 7/7 PASS):** uploaded the original eMudhra Preview file, amber warning shown, TYPE mode "Satwik", crypto ON, Apply → status "Signed incrementally (Satwik, SHA-256 cert BE1BD278B06B…) — the 1 earlier signature(s) still verify, and your new one is on page 1 (401.8 KB)." Verification panel: "✅ Signed — verified automatically: 2 cryptographic signature(s), integrity intact" — eMudhra ✅ and Satwik ✅. The "Why does Adobe show '?'" box + Download certificate button appear. Downloaded file verified offline: SIG 1 (eMudhra) ByteRangeEnd=210379/411445 digestMatch=true; SIG 2 (Satwik) ByteRangeEnd=411445/411445 digestMatch=true.
- **Do NOT use `openssl cms -verify`** (fails even on the valid original) and do NOT trust node-forge's `rawCapture.authenticatedAttributes` (empty/garbage) — the manual OID-hunt digest compare is the ground truth.

## Still open

- Drag-to-position the signature on a live preview (user asked 2026-12-06 00:03, next batch) — the incremental path already takes a `rect`, so the drag UI just feeds it.
- The user's twice-signed file (`Preview__1__signed__1__signed_0_2gni.pdf`) still has its eMudhra + first Satwik signatures broken — that damage is in the file itself and cannot be undone; re-sign the ORIGINAL Preview file with the fixed tool instead.
