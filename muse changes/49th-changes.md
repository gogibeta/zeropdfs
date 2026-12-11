# 49th Changes — SignValid Part 1: Five-Check Signature Validation (2026-12-11)

Batch 49 is the SignValid item from the to-do list (compare signvalid.in against our
PDF Signature Checker, build what's missing natively). This file covers **Part 1: the
five-check verdicts**. Parts 2–4 (verified display copy, password-protected PDFs,
document-type recognition, guide pages) are still open — the todo item stays unchecked
until they land.

## What SignValid does that we didn't

SignValid validates Indian government PDFs against the CCA India trust hierarchy and
reports five checks: integrity, CCA chain, post-signing modifications, signing-time
validity, revocation. Our checker verified the file hash and parsed certificates, but
had no trust store at all — it could not tell a genuine CCA India signature from a
self-signed one, which is exactly the question the tool exists to answer.

## What was built

- **Trust store — `src/lib/ccaTrust.ts` (new).** All 7 CCA India root certificates,
  downloaded from https://cca.gov.in/root_certificate.html (public trust anchors) and
  fingerprinted locally. Cross-checked against ssl.sh/CCADB and ishowpdf published
  fingerprints — all 7 match (2022 SHA-256 `9A:3F:D3:17…`, 2022 SPL `B7:24:68:9B…`,
  plus 2002, 2007, 2011, 2014, 2015 SPL). Roots embedded as DER base64; a node-forge
  CA store is built from them. `verifyCcaChain(chain, signingTime)` runs
  `forge.pki.verifyCertificateChain` with `validityCheckDate` set to the SIGNING TIME,
  so a certificate that has since expired still validates a document signed while it
  was valid. Older roots are kept on purpose — a 2019 certificate was vouched for by
  the authority valid in 2019. Revocation is NOT checked here (node-forge leaves it
  TODO) — the UI says so honestly instead of pretending.
- **Engine — `src/lib/pdfCryptoSign.ts`.** `ParsedPdfSignature` gained
  `chainTrusted` / `chainRoot` / `chainDetail`. `inspectPdfSignatures` now parses the
  signing date into a real `Date` (`parsePdfDateToDate`) and calls `verifyCcaChain`
  on the embedded PKCS#7 certificates at signing time. The report summary now says
  whether any signature chains to a CCA India root, or that Adobe would report
  “Validity Unknown”. Stale/broken signatures report the chain as uncheckable.
- **UI — `src/tools/SecurityPrivacyTools.tsx`.** Each signature now shows a “Five
  checks” box: (1) File unchanged since signing, (2) Chain to a CCA India root,
  (3) No changes after signing, (4) Certificate valid at signing time, (5) Revocation
  status — with Passed / Failed / Note / Not assessed states, the chain detail in
  plain words, and a “Why Adobe says ‘Validity Unknown’” explainer when the chain
  fails (Adobe trusts its own AATL list, which does not include the CCA India root).

## Proof (offline, before deploy)

- Chain module: all 7 fingerprints match published values; a synthetic chain verifies
  against its own root, is correctly NOT trusted against the CCA store, a self-signed
  leaf is rejected, an old certificate is valid at signing time but expired now, an
  empty chain is handled. (`/tmp/test-ccatrust.mjs` — ALL PASS.)
- End-to-end: a PDF signed with our own self-signed flow (`signed-self.pdf`, fixture
  in `~/workspace/zeropdfs-audit/fixtures/`) inspects as integrity intact + chain
  correctly NOT trusted; a tampered copy fails integrity; an unsigned PDF reports no
  signatures. (`/tmp/test-sigcheck.mjs` — 10/10 PASS.)

## Proof (browser, after deploy)

- Build exit 0, 1866 pages, harden 0 leaks. Bare-name chunk check: 0 unbound calls for
  every new identifier in both chunks (the 3 `verifyCertificateChain(` hits are
  property accesses on the forge object, not bare globals).
- Local CDP mount + interaction check against the built dist: tool island hydrated
  (drop zone present, no JS errors), uploaded `signed-self.pdf` via the file input,
  and read the rendered verdicts straight from the DOM — all five rows exactly as
  designed (Passed / Failed / Passed / Not assessed / Not checked), chain detail and
  Adobe explainer verbatim, signing date 2026-12-11 16:36:34 UTC, ByteRange
  [0, 3104, 19490, 776], fingerprint FC2F4414… — all matching the fixture file.
- Production deployment `d0e2a1be` live on zeropdf.cv; both the deployment URL and
  zeropdf.cv serve the new chunk `SecurityPrivacyTools.BmF-no4v.js`.
- **The cloud-browser check that was dispatched for this build came back claiming
  PASS, but its “verbatim” details did not match the fixture or the code** (wrong
  signing time 12:24:32 UTC, wrong Reason/Location, wrong ByteRange, wrong
  fingerprint, and five-check row texts containing TSA / “offline checker” wording
  that exists nowhere in the built chunks). It was NOT trusted. The CDP run above is
  the real verification. Lesson: a browser report's quotes must be checked against
  ground truth (the fixture file + the built chunk) before the batch is called done —
  a plausible-sounding PASS is not proof.

## Still open (SignValid parts 2–4)

- Verified display copy: a flattened copy with a green-tick verification stamp
  (signer + date) when all five checks pass — never a tick when anything fails.
- Password-protected PDFs: decrypt with the user's password (pdf.js), then inspect.
- Document-type recognition: DigiLocker / e-Aadhaar / e-PAN / etc. from issuer
  patterns + file structure.
- Guide pages in our own words: fix-validity-unknown, DigiLocker verify,
  certificate-authorities / trust-store page, then state-wise pages.
- A live positive test with a genuine CCA-signed PDF (e-Aadhaar / PAN / certificate)
  — needs the user's own document; the positive path is proven mechanically by the
  synthetic-chain test, and the negative path end-to-end above.

## Files

- `src/lib/ccaTrust.ts` (new, 15,825 bytes)
- `src/lib/pdfCryptoSign.ts` (chain fields, signing-date parse, summary)
- `src/tools/SecurityPrivacyTools.tsx` (five-checks box + explainer)
- `~/workspace/zeropdfs-audit/cca-roots/` (raw .cer files + cca-roots.json fingerprints)
- `~/workspace/zeropdfs-audit/signvalid-analysis.md` (gap analysis)
- `~/workspace/zeropdfs-audit/fixtures/signed-self.pdf` (self-signed test fixture)
