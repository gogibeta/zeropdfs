// SignValid error-message guides (batch 94) — one page per signature
// error or failure situation at /guides/error/<slug>/ via
// src/pages/guides/error/[slug].astro. Slugs are parsed by
// scripts/gen-seo-assets.mjs for the sitemap, so keep the `slug: '...'`
// spelling exactly. Wording is our own; messages are described, not
// quoted from any vendor's documentation. The recurring honest line:
// a viewer that does not ship the CCA India roots abstains on genuine
// Indian government PDFs, which is different from a signature that is
// actually broken — the checker separates the two by testing integrity,
// the chain to a CCA root, changes after signing, and validity on the
// signing date, with revocation reported as not checked.

export interface ErrorGuide {
  slug: string;
  /** The message or situation, as a user would search it. */
  title: string;
  /** What the message actually means, in plain words. */
  meaning: string;
  /** The usual causes, most common first. */
  causes: string[];
  /** What to do about it, in order. */
  fixes: string[];
  faqs: { q: string; a: string }[];
}

export const ERROR_GUIDES: ErrorGuide[] = [
  {
    slug: 'at-least-one-signature-has-problems',
    title: '“At least one signature has problems”',
    meaning: 'The viewer found one or more signatures and could not fully approve at least one of them. It is a summary banner, not a diagnosis: the problem can be anything from an untrusted root (normal for CCA India signatures in Adobe) to a file that was genuinely altered after signing. The signature panel details, not the banner, say which.',
    causes: [
      'The signing chain ends at a CCA India root the viewer does not ship, so trust cannot be established even though the signature itself is intact.',
      'The document was changed after signing — edited, merged, compressed, unlocked or annotated — so the signed bytes no longer match.',
      'The signing certificate had expired, or revocation could not be checked because the viewer was offline.',
    ],
    fixes: [
      'Open the signature panel and read the per-signature detail instead of trusting the banner.',
      'Run the original, untouched file through the checker: it separates an untrusted-but-genuine CCA chain from a broken signature.',
      'If integrity fails, go back to the file exactly as issued — re-download it from the issuing portal rather than trying to repair the altered copy.',
    ],
    faqs: [
      { q: 'Does this banner mean my government PDF is fake?', a: 'No. On Indian government PDFs it most often means the viewer does not trust the CCA India root. A fake or altered file fails the integrity check, which is a different and much more serious result.' },
      { q: 'One signature is fine and one has problems. Which counts?', a: 'Each signature covers the document as it was when that signer signed. A later signature can be valid while an earlier one shows changes made between the two signings — read both entries in the panel.' },
      { q: 'Can I remove the banner?', a: 'Only by fixing the underlying cause or by using a verified display copy for presentation. Editing the signed file to silence the banner breaks the signature itself.' },
    ],
  },
  {
    slug: 'signature-is-invalid',
    title: '“Signature is invalid”',
    meaning: 'This is the serious one: the cryptographic check failed. The bytes covered by the signature do not match the hash that was signed, so the document is not the document the signer signed — or the signature data itself is damaged. Unlike “validity unknown”, this is not the viewer abstaining.',
    causes: [
      'The file was modified after signing: text edited, pages added or removed, a watermark or page number stamped on, or the file re-saved by another tool.',
      'The file was compressed, merged, split, cropped or unlocked, each of which rewrites the PDF structure.',
      'The download was truncated or corrupted in transfer, so part of the signed content is missing or garbled.',
    ],
    fixes: [
      'Discard the altered copy and re-download the document from the issuer; verify the fresh file before doing anything to it.',
      'If you must resize or annotate, verify first and work on the verified display copy, never on the signed original.',
      'If a fresh download still fails integrity, contact the issuing authority — the problem is at their end or in transit, not in your viewer.',
    ],
    faqs: [
      { q: 'Can an invalid signature be repaired?', a: 'No. Once the signed bytes change, nobody can restore the original hash match except by going back to the untouched original file. Anyone offering to “fix” an invalid signature is offering to forge one.' },
      { q: 'The page looks identical. How can it be invalid?', a: 'Signatures cover bytes, not appearance. A re-save that changes nothing visible still rewrites objects, fonts and metadata, and the hash no longer matches.' },
      { q: 'Is invalid the same as validity unknown?', a: 'No. Unknown means the viewer cannot judge trust; invalid means the integrity check itself failed. Genuine CCA-signed files commonly show unknown in Adobe and pass integrity here.' },
    ],
  },
  {
    slug: 'document-altered-or-corrupted-since-signed',
    title: '“Document has been altered or corrupted since it was signed”',
    meaning: 'The viewer compared the current file against the signed byte range and found differences beyond the changes a signature permits. “Altered” and “corrupted” are deliberately lumped together: the viewer can see that bytes changed, not whether a person meant it.',
    causes: [
      'A deliberate edit after signing — a name, date, amount or page changed.',
      'An innocent rewrite: compressing for an upload cap, merging with other documents, removing a password, or printing to PDF.',
      'Storage or transfer corruption: a partial download, a bad copy from a pen drive, or a mail gateway that re-encoded the attachment.',
    ],
    fixes: [
      'Treat the file as unproven and get a fresh original from the issuer.',
      'Compare page count and file size against the original if you have them; a changed size is a quick tell.',
      'Verify the fresh copy immediately, then keep it read-only so nothing rewrites it later.',
    ],
    faqs: [
      { q: 'Could antivirus or a mail scanner alter a signed PDF?', a: 'Yes, occasionally: gateways that strip or re-encode attachments can rewrite the file. Ask the sender to share the original through a channel that does not process attachments, or re-download from the source portal.' },
      { q: 'Does adding a comment count as alteration?', a: 'It depends on what the signer permitted. Some certified documents allow comments and form filling; others allow nothing. Changes outside the permitted set trigger this message.' },
      { q: 'The issuer says they never changed it. Who is right?', a: 'The hash is. If integrity fails, the bytes differ from what was signed, whoever changed them. A fresh download settles whether the issuer copy is clean.' },
    ],
  },
  {
    slug: 'signer-identity-unknown',
    title: '“Signer identity unknown” / signature not verified',
    meaning: 'The signature is present and may be cryptographically sound, but the viewer cannot tie the signing certificate to an identity it trusts. This is the identity half of “validity unknown”: integrity can pass while identity stays unproven in that viewer.',
    causes: [
      'The certificate chains to a CCA India root that the viewer does not include in its trust store.',
      'The certificate is self-signed, so there is no authority vouching for the name in it.',
      'An intermediate certificate is missing from the file, so the chain cannot be built to any root.',
    ],
    fixes: [
      'Check the chain with a verifier that knows the CCA India roots — that is what the checker on this site does.',
      'Read the signer name and issuing authority in the certificate details; a licensed Indian CA name is a good sign.',
      'For a self-signed signature, trust has to come from outside the file: confirm with the signer through a separate channel.',
    ],
    faqs: [
      { q: 'Unknown identity but valid integrity — can I rely on it?', a: 'If the chain ends at a CCA India root and integrity passes, yes: the identity is the officer or system named in the certificate, vouched for by a licensed CA. The unknown label only reflects your viewer trust store.' },
      { q: 'How do I tell self-signed from CCA-issued?', a: 'Open the certificate details: a self-signed certificate lists itself as its own issuer. A CCA-issued one names a licensed certifying authority and chains upward.' },
      { q: 'Should I add the root to my viewer trust store?', a: 'You can, but only from an authoritative source and only if you understand you are changing trust for every document. Verifying per-file here avoids altering your system trust.' },
    ],
  },
  {
    slug: 'signing-certificate-expired',
    title: '“Signing certificate has expired”',
    meaning: 'Certificates have a validity window, commonly one to three years for Indian DSCs. Expiry after signing does not undo a signature made while the certificate was valid — what matters is whether the certificate was valid on the signing date, ideally proven by a trusted timestamp.',
    causes: [
      'The officer or organisation DSC simply reached the end of its validity after the document was signed.',
      'The signature has no trusted timestamp, so the viewer can only compare against today and complains.',
      'Your computer clock is wrong, making a valid certificate look expired or not yet valid.',
    ],
    fixes: [
      'Check the signing date against the certificate validity window; if signing fell inside it, the signature stands.',
      'Look for a timestamp in the signature details — a trusted timestamp pins the signing time independently.',
      'Fix your system clock if it is off; then re-check before concluding anything.',
    ],
    faqs: [
      { q: 'My e-Aadhaar was signed years ago. Is it still valid?', a: 'Yes, if the signature was made while the UIDAI signing certificate was valid and the file is unchanged. Expiry since then is expected and does not invalidate it.' },
      { q: 'What if the certificate was already expired when they signed?', a: 'That is a genuine problem: the signature was made outside the certificate validity window and should not be relied on. Ask the issuer to re-issue.' },
      { q: 'Does the checker test this?', a: 'Yes — one of the checks is certificate validity on the signing date, reported separately from integrity and chain.' },
    ],
  },
  {
    slug: 'certificate-not-yet-valid',
    title: '“Certificate is not yet valid”',
    meaning: 'The certificate validity start date is in the future relative to the time being checked. On a genuinely signed document this almost always points at a clock problem or a signing system whose clock was set ahead.',
    causes: [
      'Your device clock is set before the certificate start date.',
      'The signing system clock was wrong when the document was signed.',
      'The certificate was issued with a future start date and used immediately.',
    ],
    fixes: [
      'Set your device to automatic date and time, then re-open the file.',
      'Compare the signing date in the signature panel with the certificate start date.',
      'If the signing date itself predates the certificate, ask the issuer to re-sign; that ordering cannot be explained away.',
    ],
    faqs: [
      { q: 'Is this ever a sign of forgery?', a: 'It can appear on fabricated files where dates were assembled carelessly, which is why the ordering is worth checking rather than dismissing.' },
      { q: 'My clock is correct and it still shows. Now what?', a: 'Then the mismatch is inside the file. Verify the chain and integrity here, and if the dates truly conflict, treat the document as unproven until the issuer re-issues it.' },
      { q: 'Does a timestamp help here?', a: 'A trusted timestamp shows when the signature existed, which helps separate a clock error from a real ordering problem.' },
    ],
  },
  {
    slug: 'certificate-revoked',
    title: '“Certificate has been revoked”',
    meaning: 'The issuing CA cancelled the signing certificate before its expiry — because the key was compromised, the holder left, or the certificate was mis-issued. Revocation timing matters: signatures made before revocation, with a trusted timestamp, can remain valid; signatures after it should not be trusted.',
    causes: [
      'The DSC token was lost or the private key was suspected compromised.',
      'The officer transferred or the organisation changed, and the old certificate was withdrawn.',
      'The CA discovered a mis-issuance and revoked a batch of certificates.',
    ],
    fixes: [
      'Establish when revocation happened versus when the document was signed; a timestamped signature from before revocation is a different case from one after.',
      'Ask the issuer for a freshly signed copy under a current certificate for any document you must rely on today.',
      'Do not accept a post-revocation signature at face value, however official the page looks.',
    ],
    faqs: [
      { q: 'Does the checker check revocation?', a: 'No — and it says so plainly. Revocation needs live CRL or OCSP lookups against the issuing CA, which a no-upload browser tool does not perform. The result panel reports revocation as not checked rather than implying it passed.' },
      { q: 'How can I check revocation myself?', a: 'Through the issuing CA revocation lists or a viewer configured to consult them, using the certificate serial number from the signature details.' },
      { q: 'A revoked certificate signed my old certificate. Is it worthless?', a: 'Not automatically. If signing predates revocation and that timing is provable, the signature can still stand. Without proof of timing, get a re-issue.' },
    ],
  },
  {
    slug: 'revocation-check-failed',
    title: '“Revocation check failed” / could not check revocation',
    meaning: 'The viewer tried to ask the issuing CA whether the certificate is still good — via a CRL download or an OCSP query — and could not get an answer. This is a connectivity or configuration result, not a verdict on the document.',
    causes: [
      'You are offline, or a firewall or proxy blocks the CA revocation endpoints.',
      'The certificate does not publish a reachable CRL or OCSP address.',
      'The viewer is configured to require revocation checking and treats no-answer as failure.',
    ],
    fixes: [
      'Retry on an open network connection.',
      'Note the distinction in the report: integrity and chain results still stand even when revocation is unchecked.',
      'For high-stakes reliance, check the certificate serial against the issuing CA revocation list directly.',
    ],
    faqs: [
      { q: 'Should I reject a document over this?', a: 'Not on this alone. It means one question went unanswered. Weigh integrity, chain and signing-date validity, and pursue revocation separately if the stakes justify it.' },
      { q: 'Why does the checker here not do revocation?', a: 'It runs entirely in your browser with no upload and no external lookups tied to your document. Rather than pretend, it labels revocation as not checked.' },
      { q: 'Is OCSP better than CRL?', a: 'OCSP answers for one certificate in near real time; a CRL is a periodic list. Either is only as good as its freshness and reachability.' },
    ],
  },
  {
    slug: 'no-signature-found',
    title: 'No signature found in the PDF',
    meaning: 'The file contains no digital signature at all. Whatever seal, stamp or handwritten signature image appears on the page is just page content — it proves nothing about who produced the file or whether it changed.',
    causes: [
      'The file is a scan, screenshot or print-to-PDF of a signed original; the signature did not survive the conversion.',
      'The document was generated without signing — some portals issue unsigned PDFs alongside signed ones.',
      'Someone removed the signature, or saved a flattened copy, before sending it to you.',
    ],
    fixes: [
      'Get the original signed PDF from the issuing portal or DigiLocker instead of a copy of a copy.',
      'Check whether the portal offers a signed download option you missed; many issue both.',
      'Treat an unsigned file as unverified no matter how official it looks, and verify the replacement when it arrives.',
    ],
    faqs: [
      { q: 'The page shows a green tick image. Is that a signature?', a: 'No. A picture of a tick is page content anyone can paste. A real signature is cryptographic data the checker can test; the verified display copy from this site is a presentation aid, and the signed original remains the record.' },
      { q: 'Can a signature be added back?', a: 'Only the original signer can sign, and that would be a new signature on a new document — not a restoration of the old one.' },
      { q: 'DigiLocker shows it as issued. Why no signature?', a: 'You may have downloaded a print or share copy rather than the issued PDF. Download the document itself from DigiLocker and check that file.' },
    ],
  },
  {
    slug: 'signature-not-visible-in-viewer',
    title: 'Signature not visible in Chrome, mobile or another viewer',
    meaning: 'Many lightweight viewers render pages but ignore signature data entirely: no banner, no panel, no tick. The signature is still in the file; the viewer simply does not show or check it. Absence of a warning in such a viewer means nothing.',
    causes: [
      'Browser built-in PDF viewers generally do not validate signatures.',
      'Mobile viewers often show only page content, including any signature appearance image, without checking it.',
      'The signature has no visible appearance — an invisible signature is valid but shows nothing on the page.',
    ],
    fixes: [
      'Verify the file in a tool that actually reads signatures, such as the checker here.',
      'Do not treat a clean-looking page in a phone viewer as proof of anything.',
      'If an institution needs visible proof, send the verified display copy alongside the signed original.',
    ],
    faqs: [
      { q: 'Adobe shows a signature but Chrome does not. Which is right?', a: 'Both are describing the same file; Adobe inspects signatures and Chrome largely does not. Trust the tool that performs the check.' },
      { q: 'What is an invisible signature?', a: 'A signature with no on-page appearance box. It is common on government PDFs and is exactly as checkable as a visible one.' },
      { q: 'The signature box is blank. Is it signed?', a: 'A blank appearance can still carry a valid signature, or be an empty field awaiting one. Only inspecting the signature data tells you which.' },
    ],
  },
  {
    slug: 'signature-broken-after-compressing',
    title: 'Signature broken after compressing the PDF',
    meaning: 'Compression rewrites the file — recompressing images, rebuilding objects, discarding structure. Every one of those changes the signed bytes, so a compressed signed PDF always fails integrity, however good it looks. There is no compression setting that preserves a signature.',
    causes: [
      'Shrinking a signed certificate to fit an upload size cap.',
      'An online compressor re-saving the file even when it barely got smaller.',
      'A mail or messaging app recompressing the attachment in transit.',
    ],
    fixes: [
      'Never compress the signed original. Upload it as issued if it fits.',
      'If it does not fit, verify it first, then compress the verified display copy or an unsigned scan under the cap.',
      'Keep the untouched original as your record; the compressed copy is for the form, not for proof.',
    ],
    faqs: [
      { q: 'What about lossless compression?', a: 'Still a rewrite. Lossless describes image quality, not byte identity — the signed hash covers the exact original bytes.' },
      { q: 'The portal accepted my compressed copy. Am I fine?', a: 'The portal accepted a file; whether a human or a later audit can verify it is another matter. Keep the original safe in case genuineness is questioned.' },
      { q: 'How do the upload-size guides help?', a: 'They cover each common cap: what fits as-is, and how to bring a verified copy or scan under the limit without touching the signed original.' },
    ],
  },
  {
    slug: 'signature-broken-after-merging',
    title: 'Signature broken after merging PDFs',
    meaning: 'Merging builds a brand-new document from pieces of others. The signed byte range of the original no longer exists inside the merged file, so its signature cannot validate there — even if every page of the signed document is present and unchanged visually.',
    causes: [
      'Combining certificates into one file for an application.',
      'Adding a cover letter or annexure pages to a signed document.',
      'A merge tool flattening or re-encoding pages as it combines them.',
    ],
    fixes: [
      'Submit signed documents as separate original files wherever the process allows.',
      'If one file is mandatory, merge verified display copies or scans, and keep the signed originals available.',
      'Verify each signed original before merging anything, so you know what you held.',
    ],
    faqs: [
      { q: 'Can signatures survive a merge if done carefully?', a: 'Not in any way a verifier will accept: the signature covers a specific byte range of a specific file, and a merged file is a different file.' },
      { q: 'What about appending pages only?', a: 'Appending is an incremental update and can be permitted for some signatures, but most tools rewrite the whole file instead. Do not rely on it without verifying the result.' },
      { q: 'The merged file shows the tick image. Good enough?', a: 'The tick image is page content. It may satisfy a human reviewer, but it is not a checkable signature.' },
    ],
  },
  {
    slug: 'signature-broken-after-splitting',
    title: 'Signature broken after splitting or extracting pages',
    meaning: 'Extracting pages creates a new file containing some of the signed content. The signature covered the whole original document, so the extract cannot carry a valid signature — the missing pages are part of what was signed.',
    causes: [
      'Pulling one page out of a signed multi-page document for an upload.',
      'Splitting a signed bundle so each certificate is a separate file.',
      'Removing blank or annexure pages before submission.',
    ],
    fixes: [
      'Upload the complete signed original when the signature matters.',
      'For a single-page requirement, use a verified display copy page or a scan, and retain the full original.',
      'Verify the original first so the extract at least comes from a proven source.',
    ],
    faqs: [
      { q: 'The signature was on page one and I extracted page one. Still broken?', a: 'Yes. The hash covers the document structure and all signed content, not just the page carrying the appearance.' },
      { q: 'Can I split and keep each signature?', a: 'No. Each resulting file is a new document. Only the unsplit original verifies.' },
      { q: 'What if the portal only accepts one page?', a: 'That portal is asking for a presentation copy, not proof. Send the page, keep the signed original for any later verification.' },
    ],
  },
  {
    slug: 'signature-broken-after-unlocking',
    title: 'Signature broken after removing the PDF password',
    meaning: 'Removing encryption decrypts and rewrites the file. The decrypted copy may be perfectly readable, but its bytes differ from the signed encrypted original, so the signature no longer validates on the unlocked copy.',
    causes: [
      'Unlocking a password-protected signed PDF to share or upload it.',
      'A tool removing owner restrictions and re-saving the whole file.',
      'Printing to PDF to bypass a password prompt, which also drops the signature.',
    ],
    fixes: [
      'Verify the encrypted original first — the checker accepts the password and tests the real signed bytes.',
      'On a full pass, use the verified display copy for sharing instead of an unlocked rewrite.',
      'Keep the encrypted original plus its password as your record.',
    ],
    faqs: [
      { q: 'Can a password-protected PDF be verified at all?', a: 'Yes. With the password, the signed content can be read and checked without altering the file. That is different from producing an unlocked copy.' },
      { q: 'Restrictions-only protection — same problem?', a: 'Removing restrictions still rewrites the file, so the same breakage applies even though no password was needed.' },
      { q: 'I already unlocked it and deleted the original. Now what?', a: 'Re-download the signed original from the issuer. The unlocked copy cannot be turned back into a verifiable signed file.' },
    ],
  },
  {
    slug: 'signature-broken-after-editing',
    title: 'Signature broken after editing or annotating',
    meaning: 'Any edit — fixing a typo, adding a highlight, stamping a page number, filling a form field the signer did not permit — changes signed content. Some certified documents permit specific changes; everything outside that allowance invalidates the signature.',
    causes: [
      'Annotating a signed document for review and saving over it.',
      'Filling form fields after a certification signature locked them.',
      'A PDF editor re-saving the file even when you only opened and closed it.',
    ],
    fixes: [
      'Annotate a copy, never the signed original; keep the original read-only.',
      'Check what changes the signer permitted in the signature panel before touching anything.',
      'If the edit is essential, the document needs re-signing by the issuer, not a local fix.',
    ],
    faqs: [
      { q: 'Are comments always safe?', a: 'Only when the certification permits them and the tool saves as a proper incremental update. Many tools rewrite instead — verify afterwards if it matters.' },
      { q: 'I only added a highlight. Really broken?', a: 'If the save rewrote the file, yes. The hash does not care how small the change was.' },
      { q: 'How do I mark up safely?', a: 'Work on a duplicate or on the verified display copy, and keep the signed original untouched as evidence.' },
    ],
  },
  {
    slug: 'signature-lost-after-printing-or-scanning',
    title: 'Signature lost after printing, scanning or screenshotting',
    meaning: 'Paper and pixels carry no cryptographic signature. A printout, scan, photo or screenshot of a signed PDF is a picture of a document — it can be altered freely and proves nothing by itself, however crisp the seal looks.',
    causes: [
      'Printing a certificate and scanning it back for an upload.',
      'Sending a screenshot of the first page instead of the file.',
      'A cyber café printing and re-scanning because the portal confused them.',
    ],
    fixes: [
      'Always keep and share the original signed PDF file itself.',
      'If a scan is demanded, scan for the form but retain the signed original for verification.',
      'Verify the original before printing, so you know the paper came from a genuine file.',
    ],
    faqs: [
      { q: 'The scan shows the green tick. Is that proof?', a: 'It shows a picture of a tick. Anyone can paste that picture onto anything, which is why the file, not the image, is the proof.' },
      { q: 'Institutions ask for scanned copies. What should I do?', a: 'Give them the scan they ask for, and keep the signed original. If genuineness is ever questioned, the original settles it.' },
      { q: 'Can a QR code on the printout replace the signature?', a: 'A QR code can point to a verification record and is useful, but it verifies what the issuer database says, not that your file is unchanged.' },
    ],
  },
  {
    slug: 'untrusted-certificate-self-signed',
    title: '“Untrusted certificate” — self-signed signatures',
    meaning: 'A self-signed certificate vouches for itself: the name in it is whatever its creator typed. The signature may prove the file is unchanged since signing, but it cannot prove who signed. That is a fundamentally weaker claim than a CA-issued DSC.',
    causes: [
      'Someone signed with a certificate they generated themselves instead of a licensed DSC.',
      'A test or demo signature was left on a document that went out for real.',
      'An organisation used an internal CA that outside viewers do not trust.',
    ],
    fixes: [
      'Confirm the signer identity through a separate channel before relying on the document.',
      'For official purposes, ask for a signature under a licensed CA chaining to a CCA India root.',
      'Check integrity anyway: an unchanged file from a known sender is worth more than an altered one.',
    ],
    faqs: [
      { q: 'How do I spot a self-signed certificate?', a: 'Issuer and subject are the same name in the certificate details, and the chain has length one.' },
      { q: 'Is self-signed ever acceptable?', a: 'Between parties who already trust each other and exchange fingerprints separately, it can be. For government or legal reliance, it is not a substitute for a DSC.' },
      { q: 'The name matches a government department. Trust it?', a: 'No — a self-signed certificate can claim any name. The chain to a licensed CA is what makes a name meaningful.' },
    ],
  },
  {
    slug: 'certificate-chain-building-failed',
    title: 'Certificate chain could not be built',
    meaning: 'To trust a signer, the verifier walks from the signing certificate up through intermediates to a root. If an intermediate is missing from the file and cannot be fetched, the walk stops and trust cannot be established, even if the signature itself is intact.',
    causes: [
      'The signing software embedded only the leaf certificate, not the intermediates.',
      'The viewer cannot fetch intermediates because it is offline or the CA repository is unreachable.',
      'A root rollover left the file chaining to a root generation the viewer does not carry.',
    ],
    fixes: [
      'Verify with a checker that carries the CCA India roots and licensed CA intermediates.',
      'Retry online in case the viewer can fetch the missing intermediate.',
      'Ask the issuer to re-sign with the full chain embedded if the file is genuinely incomplete.',
    ],
    faqs: [
      { q: 'Is a broken chain the same as a broken signature?', a: 'No. Integrity can pass while chain building fails. The document is unchanged; the identity proof is incomplete.' },
      { q: 'Why do CCA chains fail in Adobe specifically?', a: 'Adobe does not ship the CCA India roots, so the walk has nowhere trusted to end. That is a trust-store gap, not a document defect.' },
      { q: 'Can I supply the intermediate myself?', a: 'Sometimes a viewer lets you import certificates, but sourcing the right intermediate from an authoritative place is on you. A CCA-aware checker avoids the fiddling.' },
    ],
  },
  {
    slug: 'unsupported-signature-algorithm',
    title: 'Unsupported signature or hash algorithm',
    meaning: 'Signatures use hash and encryption algorithms that age. Very old documents may use SHA-1, which modern verifiers distrust; very new ones may use algorithms an old viewer does not know. Either way the viewer declines to judge.',
    causes: [
      'An old signature made with SHA-1, now considered weak.',
      'A viewer too old to support the algorithm the signer used.',
      'A regional or proprietary signature format the viewer never implemented.',
    ],
    fixes: [
      'Try a current verifier before concluding anything about the document.',
      'For SHA-1 era documents, weigh corroborating evidence and ask the issuer for a modern re-issue if reliance matters.',
      'Note the algorithm in the signature details so you can describe the problem precisely to the issuer.',
    ],
    faqs: [
      { q: 'Does SHA-1 mean the document was forged?', a: 'No, but SHA-1 collisions are practical, so a SHA-1 signature alone is weaker evidence than a modern one. Treat it as a reason to re-verify through the issuer.' },
      { q: 'Which algorithms should a new DSC use?', a: 'Current Indian DSCs use SHA-256 family hashes with RSA or elliptic-curve keys, which modern verifiers handle.' },
      { q: 'Can the algorithm be upgraded on an existing file?', a: 'Only by re-signing. Changing the algorithm changes the signature, which only the signer can produce.' },
    ],
  },
  {
    slug: 'multiple-signatures-one-invalid',
    title: 'Multiple signatures, one of them invalid',
    meaning: 'Documents signed in sequence carry several signatures, each covering the document as it stood at that step. One failing entry usually means changes happened between signings, or a later tool rewrote the file and broke the earlier signatures while leaving the last one checkable.',
    causes: [
      'Edits made between the first and second signing that the first signer did not permit.',
      'A rewrite that preserved only the most recent signature structure.',
      'One signer used an expired or revoked certificate while others were fine.',
    ],
    fixes: [
      'Read each signature entry separately: who, when, and what changed after it.',
      'Decide whose approval you actually need and whether that specific signature passes.',
      'Ask the issuer for a clean re-issue if an essential signature fails.',
    ],
    faqs: [
      { q: 'Does one bad signature poison the whole document?', a: 'It poisons reliance on that signer approval. Other signatures may still prove their own step, but the document history is no longer clean.' },
      { q: 'Why would the last signature pass and earlier ones fail?', a: 'Because the last signature covers the current bytes, while earlier ones covered earlier states that a rewrite destroyed.' },
      { q: 'Can the failing signature be removed?', a: 'Removing it is another edit and destroys the audit trail. Get a re-issue instead.' },
    ],
  },
  {
    slug: 'certified-document-changes-not-allowed',
    title: 'Certified document — changes not allowed',
    meaning: 'A certification signature is the author locking the document: it declares what, if anything, may change afterwards — nothing, form filling, or comments. Viewers enforce that declaration and flag anything beyond it.',
    causes: [
      'Trying to edit or annotate a document certified as no-changes-allowed.',
      'Filling fields on a form certified against filling.',
      'A tool saving changes the certification forbids, breaking the certification signature.',
    ],
    fixes: [
      'Read the permitted-changes statement in the signature panel before editing.',
      'Work on a copy for notes and markups; leave the certified original alone.',
      'If the content genuinely needs changing, it must go back to the author for re-certification.',
    ],
    faqs: [
      { q: 'Certification versus approval signature?', a: 'Certification is the author vouching for the document and setting change rules; approval signatures are others signing off. A document has at most one certification, applied first.' },
      { q: 'I filled the form and now it says invalid. Why?', a: 'Either the certification did not permit filling, or your tool rewrote the file instead of appending the filled data properly.' },
      { q: 'Can certification be removed?', a: 'Not without breaking it. A decertified copy is just an unsigned document.' },
    ],
  },
  {
    slug: 'signature-timestamp-missing',
    title: 'No trusted timestamp on the signature',
    meaning: 'Without a timestamp from a timestamp authority, the signing time is whatever the signer computer claimed. That weakens two judgements: whether the certificate was valid when used, and whether signing predated any later revocation.',
    causes: [
      'The signing software was not configured to request timestamps.',
      'The timestamp service was unreachable at signing time and signing proceeded anyway.',
      'Older government signing setups that never adopted timestamping.',
    ],
    fixes: [
      'Treat the claimed signing date as approximate and corroborate it if timing matters.',
      'Check certificate validity against the claimed date, knowing the uncertainty.',
      'For documents you issue, enable timestamping so future verification is unambiguous.',
    ],
    faqs: [
      { q: 'Does missing timestamp make a signature invalid?', a: 'No. It makes timing claims weaker, which matters most when certificates expire or are revoked.' },
      { q: 'What is long-term validation?', a: 'Embedding timestamps, chain and revocation data into the file so it can be validated years later. It is the robust answer to expiry and revocation questions.' },
      { q: 'Can a timestamp be added later?', a: 'A later timestamp proves the signature existed at that later time, which still helps, but it cannot prove the original signing moment.' },
    ],
  },
  {
    slug: 'signed-pdf-too-large-to-upload',
    title: 'Signed PDF too large for the upload limit',
    meaning: 'The form cap and the signature are in direct conflict: the obvious fix, compression, destroys the very thing that makes the document trustworthy. The resolution is to change what you upload, not to shrink the signed original.',
    causes: [
      'High-resolution scanned annexures signed as one large file.',
      'Portals with small caps, commonly a few hundred kilobytes, for certificates.',
      'Colour scans embedded in the signed PDF at print resolution.',
    ],
    fixes: [
      'Upload the signed original untouched if it fits under the cap.',
      'If it does not fit, verify it and compress the verified display copy or an unsigned scan under the limit.',
      'Check the per-size guides for your exact cap; each covers what fits and what to send instead.',
    ],
    faqs: [
      { q: 'Will the receiving side check the signature?', a: 'Sometimes a human does, sometimes a later audit does. Either way, a compressed copy cannot pass, so keep the original available.' },
      { q: 'Can I split it to fit?', a: 'Splitting breaks the signature the same way compression does. It solves size, not proof.' },
      { q: 'What if the portal insists on the signed file and the cap?', a: 'Then the portal design is contradictory; use its grievance or helpdesk channel with the verified copy as interim evidence.' },
    ],
  },
  {
    slug: 'signature-invalid-after-whatsapp-or-email',
    title: 'Signature invalid after sending by WhatsApp or email',
    meaning: 'Messaging and mail systems sometimes recompress, re-encode or otherwise process attachments. A signed PDF that left genuine can arrive rewritten — and a rewritten signed PDF fails integrity through no fault of sender or receiver.',
    causes: [
      'A messaging app treating the PDF as media and recompressing it.',
      'A mail gateway scanning and re-encoding attachments.',
      'Someone forwarding a copy they had already edited or compressed.',
    ],
    fixes: [
      'Send signed PDFs as documents or file attachments, never as media, and avoid apps known to recompress.',
      'Verify the file you received; if integrity fails, ask for a re-send through a clean channel or re-download from the issuer.',
      'Compare file size with the sender copy — a changed size confirms processing happened.',
    ],
    faqs: [
      { q: 'Does forwarding itself break signatures?', a: 'A byte-identical forward does not. It is the processing some platforms apply that breaks them.' },
      { q: 'The received file looks perfect. Why invalid?', a: 'Recompression preserves appearance while changing bytes. The hash notices what the eye cannot.' },
      { q: 'What is the safest way to share a signed PDF?', a: 'As an untouched file attachment, or better, let the receiver download their own original from the issuing portal or DigiLocker.' },
    ],
  },
  {
    slug: 'digilocker-signature-not-verified',
    title: 'DigiLocker document signature not verified',
    meaning: 'Documents issued into DigiLocker are signed by the issuing authority under the CCA chain, so Adobe commonly shows validity unknown on genuine ones. A separate confusion: sharing or printing from DigiLocker can produce copies without the signature, which then verify as unsigned.',
    causes: [
      'Adobe lacking the CCA India roots, as with all Indian government PDFs.',
      'Downloading a print or share copy instead of the issued document PDF.',
      'Compressing the DigiLocker PDF for an upload cap.',
    ],
    fixes: [
      'Download the issued document itself from DigiLocker, not a screenshot or print view.',
      'Verify that file here; integrity plus chain to a CCA root is the answer Adobe cannot give.',
      'Keep the DigiLocker original untouched and use copies for forms.',
    ],
    faqs: [
      { q: 'Is a DigiLocker document legally valid?', a: 'Issued documents in DigiLocker are treated as valid under Indian IT rules; the signature check is about proving your copy is the issued one, unchanged.' },
      { q: 'The QR code verifies but the signature does not. Why?', a: 'The QR checks the issuer record; the signature checks your file bytes. A recompressed copy can pass one and fail the other.' },
      { q: 'Which file should I submit?', a: 'The issued PDF as downloaded, if it fits. Otherwise a verified display copy, with the original retained.' },
    ],
  },
  {
    slug: 'e-aadhaar-signature-not-verified-in-adobe',
    title: 'e-Aadhaar signature not verified in Adobe',
    meaning: 'The e-Aadhaar PDF is signed by UIDAI under the CCA India chain. Adobe does not ship those roots, so a genuine e-Aadhaar routinely shows validity unknown or an unverified signer — a trust-store gap that has alarmed millions of people unnecessarily.',
    causes: [
      'Adobe missing the CCA India root that UIDAI certificate chains to.',
      'An old e-Aadhaar whose signing certificate has since expired, adding an expiry complaint.',
      'A copy that was compressed, unlocked or merged after download, which genuinely breaks it.',
    ],
    fixes: [
      'Verify the original downloaded file here, entering its password if it is the protected copy.',
      'If integrity fails, re-download a fresh e-Aadhaar from UIDAI rather than reusing the altered copy.',
      'Share the verified display copy where visible proof is needed; keep the signed original private.',
    ],
    faqs: [
      { q: 'My e-Aadhaar shows a question mark. Is it fake?', a: 'Almost certainly not — that is Adobe abstaining on the CCA chain. Integrity plus chain here is the real test.' },
      { q: 'Does the password protection affect verification?', a: 'No. With the password the signed content can be checked as-is; unlocking to a new file is what would break it.' },
      { q: 'Should I upload my e-Aadhaar to verify it?', a: 'Only to a tool that checks it in your browser without uploading, like this one. Never send identity documents to unknown servers.' },
    ],
  },
  {
    slug: 'form-16-or-itr-signature-invalid',
    title: 'Form 16 / ITR-V signature shows invalid or unknown',
    meaning: 'Tax documents are signed by the employer DSC or the Income Tax Department systems under the CCA chain, so unknown is the usual Adobe result on genuine files. Invalid, by contrast, usually means the file was processed after issue — often by payroll or CA software re-saving it.',
    causes: [
      'CCA chain not trusted by the viewer, producing unknown on a genuine file.',
      'The employer or CA merged, compressed or stamped the signed Form 16 before sending.',
      'A scanned copy of a printed Form 16 circulating as if it were the signed original.',
    ],
    fixes: [
      'Ask for the original signed PDF exactly as generated, not a processed copy.',
      'Verify integrity and chain here; unknown in Adobe with a pass here means genuine.',
      'Keep the signed original for loan, visa or employer verification where authenticity is checked.',
    ],
    faqs: [
      { q: 'My employer sent an unsigned Form 16. Problem?', a: 'Many employers issue unsigned copies and banks accept them, but a signed original is stronger evidence. Ask whether a DSC-signed version exists.' },
      { q: 'ITR-V shows unknown. Should I worry?', a: 'No — that is the CCA trust-store gap. Check the file here for the substantive answer.' },
      { q: 'Can I merge Form 16 parts?', a: 'Merging breaks any signature. Submit parts separately or merge copies while retaining signed originals.' },
    ],
  },
  {
    slug: 'gst-certificate-signature-verify-failed',
    title: 'GST registration certificate signature verification failed',
    meaning: 'GST certificates are digitally signed under the CCA chain, and the same two results recur: unknown in Adobe on genuine files, and invalid on copies that were compressed for bank or vendor onboarding uploads.',
    causes: [
      'Viewer trust store missing CCA India roots.',
      'The certificate PDF was shrunk to fit a vendor portal cap.',
      'A screenshot or scan of the certificate being treated as the document.',
    ],
    fixes: [
      'Download a fresh certificate PDF from the GST portal and verify that file.',
      'Send the untouched original to banks and vendors; use a verified copy only where size forces it.',
      'If a fresh download fails integrity, raise it on the GST helpdesk with the file details.',
    ],
    faqs: [
      { q: 'Is the GSTIN search enough proof?', a: 'It proves registration status, not that your PDF is unchanged. The signature proves the document; the search proves the record.' },
      { q: 'Why does the bank reject my compressed copy?', a: 'Because its signature no longer validates. Banks that check signatures need the original bytes.' },
      { q: 'Does the checker recognise GST certificates?', a: 'Yes — document recognition covers GST registration certificates alongside e-Aadhaar, e-PAN, Form 16 and others.' },
    ],
  },
  {
    slug: 'signature-valid-but-document-changed',
    title: '“Signature valid, but document has been changed”',
    meaning: 'This nuanced result means the signature itself checks out for the content it covered, but permitted or detected changes exist after signing — form fields filled, comments added, or a later signature applied. Whether that is acceptable depends on what changed and what the signer allowed.',
    causes: [
      'Form fields completed after an approval signature, as intended.',
      'Comments or annotations added under a certification that permits them.',
      'A second signer signing after the first, changing the file legitimately.',
    ],
    fixes: [
      'Open the signature panel and list exactly what changed after each signature.',
      'Confirm the changes are within what the signer permitted and are the ones you expected.',
      'If an unexpected change appears, treat the document as unproven and get a clean original.',
    ],
    faqs: [
      { q: 'Is changed-but-valid safe to rely on?', a: 'If the changes are permitted and expected — a filled form, a countersignature — yes. Unexplained changes are a red flag regardless of the valid label.' },
      { q: 'How is this different from altered or corrupted?', a: 'That message means changes outside the permitted set or damage to signed content. This one means the signature holds and the changes are accounted for.' },
      { q: 'Can I see the document as signed?', a: 'Some viewers can show the signed version. Comparing it with the current version is the clearest way to judge the changes.' },
    ],
  },
];
