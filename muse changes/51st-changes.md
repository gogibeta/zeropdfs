# 51st Changes — SignValid Parts 2–4: Verified Display Copy, Password Support, Document Recognition, Guide Pages (2026-12-12)

Closes the SignValid todo item (ordered 2026-12-11 03:12 IST). Batch 49 part 1 wired the five-check
validation; this batch builds everything else the comparison found missing: a verified display copy on a
full pass, password-protected signed PDFs, document-type recognition, and the three highest-value guide
pages — all natively, in the browser, from the downloaded SignValid pages as a feature spec (read, never
copied).

## What was added

- **Verified display copy — `src/lib/pdfCryptoSign.ts` (`verifiedCopyEligibility` + `createVerifiedDisplayCopy`).**
  Only ever produced on a full pass of the four checks a browser can run — integrity, CCA India chain, no
  changes after signing, certificate valid at signing time. Revocation is NOT checked in the browser (it
  needs a network lookup to the issuing CA); the stamp says so in plain words instead of pretending.
  The copy is a flattened rendering with a green verification banner drawn on the first page (vector
  circle + tick, signer, signing date, CCA root, "Verified by ZeroPDF against CCA India roots on <date>
  — revocation not checked"). Signature fields are removed and the Producer metadata records
  "carries no signature by design — validate the original PDF instead". Cap: 50 pages, like theirs.
  If anything fails you get the exact failing check and no copy, ever. The checker UI shows the
  eligibility verdict with a "Download verified display copy" button (busy state "Preparing your copy…").
- **Password-protected signed PDFs — checker UI + `isPdfEncrypted`.** Proven first: a PDF encrypted
  first and signed afterwards (how UIDAI/e-Aadhaar and most issuers produce these files) verifies
  directly from the stored bytes — no password needed for the signature itself. A file signed first
  and encrypted afterwards has a broken ByteRange and is reported honestly as such. When the file is
  encrypted the checker shows a password box ("Unlock & validate") with the common formats
  (e-Aadhaar: first 4 name letters in CAPITALS + birth year; e-PAN: DOB as DDMMYYYY; ITR-V: PAN in
  small letters + DOB). The password only opens the preview (pdf.js) and the text layer for
  recognition — it is never stored or uploaded. Wrong password → "That password didn't open the file."
- **Document-type recognition — `recognizePdfDocument`.** "Recognised as:" card with the issuing
  organisation ("Signed for …") and how it was recognised. From the signature and file structure,
  never from what is printed on the page alone: the signer/issuer certificate names the authority
  (UIDAI → e-Aadhaar; Income Tax Department → e-PAN / ITR-V / Form 16; GSTN → GST certificate;
  CoWIN, Election Commission → EPIC, Udyam, eCourts, CRS, DigiLocker, e-District portals, ration,
  Maharashtra board); the text layer is only ever used to tell apart documents from the SAME issuer.
  Unknown government signature → "Indian government document" (medium confidence) with the issuer
  named; self-signed / unsigned → no card.
- **Guide pages (own words, our structure) — `src/pages/guides/`.** `fix-validity-unknown-pdf`
  (the three reader states, why Adobe abstains, why a local Adobe fix doesn't travel, what a display
  copy is/isn't), `digilocker-pdf-signature-verify` (Issued vs Uploaded, invisible signatures, who
  signed it, IT Act Rule 9A, when a DigiLocker PDF fails), `certificate-authorities` (the 7 roots
  rendered from the live `CCA_ROOTS` trust store with fingerprints, licensed authorities, how the
  chain check works). All three added to the sitemap (926 URLs).
- **Tool description updated** (`src/data/tools.ts`): the checker now advertises CCA roots,
  recognition, password unlock and the verified copy.

## Bugs found while building (fixed in this batch)

- **pdf-lib overwrites /Producer on LOAD, not on save.** The first proof run reported the display-copy
  Producer as the pdf-lib default — the saved file was correct all along (pdf.js metadata proved it).
  Cause: `PDFDocument.load` defaults `updateMetadata: true`, which stamps ModDate=now and
  Producer=pdf-lib on load. The proof now loads with `updateMetadata: false`.
- **ASCII spaces inside a PDF hex string decode as NULs in pdf-lib.** The in-place Producer patch
  padded with literal spaces; pdf-lib read them back as `\u0000`. Padding is now `0020` code units
  (real spaces). `setProducer` alone persists through save; the patch stays as a belt-and-braces for
  the case the saved hex is the short pdf-lib default.

## Proof

- **Offline proof (`/tmp/proof51.mjs`, esbuild bundle of the real module): 25/25 PASS.** Recognition:
  UIDAI → e-Aadhaar (high), ITD + FORM 16/ITR-V/PAN text → Form 16 / ITR-V / e-PAN, GSTN → GST,
  self-signed fixture → null, unsigned → null. Gate: self-signed and unsigned correctly ineligible
  (chain reason verbatim); fabricated all-pass report eligible. Generator: copy loads, 3 pages, stamp
  text present (VERIFIED + signer + "revocation not checked" + "CCA India 2022"), no signature fields,
  Producer marks it as a display copy, encrypted file refuses with unlock guidance, gate blocks
  generation for an untrusted signature. Password flow: encrypt-then-sign verifies WITHOUT a password;
  pdf.js opens with the right password, throws on the wrong one.
- **Bare-name chunk check: 0** bare calls of every used identifier in both chunks
  (`SecurityPrivacyTools.Cp61qXuI.js`, `pdfCryptoSign.CoqTYBjt.js`).
- **Local CDP (built dist, headless Chromium): 20/20.** Checker mounts with 0 JS errors; uploading
  `signed-self.pdf` renders the report + all five checks with chain Failed and the copy correctly
  withheld; uploading the encrypted `enc-then-signed.pdf` verifies integrity Passed with NO password,
  the password box appears with the e-Aadhaar hint, typing the password + Unlock works
  ("Password accepted — preview unlocked"). All 3 guide pages render; all 7 roots on the CA page.
- **Preview `c67b90d9` live:** all 4 routes 200, checker chunk 200 (23,955 bytes).
- **Cloud-browser live check (00:28–00:29 IST, task af53abce): 4/4 PASS, no upload.** Checker H1 +
  new subtitle verbatim, drop zone + disabled Re-Verify button, correct pre-upload state; all 5
  headings verbatim on both guides; CA table lists all 7 roots with validity dates matching
  `ccaTrust.ts` exactly. No fabricated details — the worker correctly reported no signature results
  exist without a file. (The signed-file flows were proven by the CDP run above, not by this check.)
- **Screenshot-editor GitHub re-check before deploy:** `src/tools/ZeroImageStudio.tsx` sha
  `59c2e00f94…` unchanged, 111,917 bytes, byte-identical to local.

## Still open (follow-ups, NOT blockers)

- **Live positive test needs a genuine CCA-signed PDF** (the user's own e-Aadhaar / e-PAN /
  certificate): the all-pass → verified-copy path is proven offline with a fabricated report and the
  gate is proven on real fixtures, but no genuine CCA-signed file exists in the workspace to run the
  full live flow end to end. Added as a user-side follow-up in todo.md.
- **Verified copy for password-protected files:** encrypted files currently refuse the copy with
  "remove the password first" (a stamp cannot be drawn correctly on encrypted bytes without real
  decryption). Follow-up: rasterised copy rendered via pdf.js with the password.
- **The 100+ state/document guide pages** (state e-District pages, upload-size guides) remain a
  follow-up batch, data-driven from the portal + CA per state.
- Production deployment id: `5e3f3c53` (full `5e3f3c53-3089-4e91-bdec-259cbd247d91`), live on zeropdf.cv — all 4 routes 200, new checker chunk `SecurityPrivacyTools.Cp61qXuI.js` served (23,955 bytes), new tool description live.
