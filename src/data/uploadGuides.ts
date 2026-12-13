// SignValid upload-size guides (batch 92) — one page per common upload cap
// at /guides/upload/<slug>/ via src/pages/guides/upload/[slug].astro.
// Slugs are parsed by scripts/gen-seo-assets.mjs for the sitemap, so keep
// the `slug: '...'` spelling exactly. The point of every page is the same
// hard fact, stated per size: compressing, merging, splitting or unlocking
// a digitally signed PDF rewrites its bytes, so the signature no longer
// verifies. Size caps are met with a display copy or an unsigned scan —
// never by shrinking the signed original. No portal is named: caps change
// per form and per year, and a wrong portal claim helps nobody.

export interface UploadGuide {
  slug: string;
  /** Cap as the form states it, e.g. '100 KB'. */
  label: string;
  /** Cap in KB (1 MB = 1024 KB here; forms are not always that precise). */
  capKB: number;
  /** Where a cap this size usually shows up. */
  where: string;
  /** What realistically fits under this cap. */
  fits: string;
  /** The signed-file advice specific to this size. */
  signed: string;
  /** Compress tool that targets this size, when one exists. */
  toolHref: string;
  toolLabel: string;
  points: string[];
  faqs: { q: string; a: string }[];
}

const generic = '/compress-pdf/';
const genericLabel = 'Compress PDF (target-KB solver)';

export const UPLOAD_GUIDES: UploadGuide[] = [
  {
    slug: 'signed-pdf-under-20kb',
    label: '20 KB',
    capKB: 20,
    where: 'A 20 KB cap is almost never meant for a document. It is the size range of a passport photo or a signature image field, and forms that apply it to a PDF field have usually copied the limit from the photo field next to it.',
    fits: 'A single page of plain text with no scan, no photo and no embedded font images can fit under 20 KB. A scanned certificate, a signed government PDF, or anything with a QR code and a photograph will not — not at any quality a human can read.',
    signed: 'No signed Indian government PDF fits under 20 KB, and shrinking one to get there destroys the signature long before it reaches the cap. If a form really demands a signed document under 20 KB, the form is wrong: screenshot the error, keep the original file untouched, and ask the helpdesk which field the document belongs in.',
    toolHref: generic,
    toolLabel: genericLabel,
    points: [
      'Check whether the 20 KB field is actually the photo or signature-image field — uploading a document PDF there fails for the wrong reason.',
      'A verified display copy is also far larger than 20 KB. There is no honest way to present a signed document at this size.',
      'Never print, photograph and re-scan a signed PDF to chase a tiny cap. The result is an unsigned picture, whatever its size.',
    ],
    faqs: [
      { q: 'Can I compress my e-Aadhaar to under 20 KB?', a: 'No. The signed original is several times that size, and any compression rewrites the bytes the signature covers, so the result fails verification even if it uploads. Keep the original and query the cap with the form owner.' },
      { q: 'The form rejects everything over 20 KB. What do I upload?', a: 'First confirm the field is really for a PDF and not for a photo. If it is, contact the helpdesk with the exact error — a 20 KB document cap cannot be met by a readable signed document, and guessing usually wastes an application attempt.' },
      { q: 'Will a black-and-white scan fit under 20 KB?', a: 'A clean one-page text scan sometimes can, but names, dates and certificate numbers turn mushy at that size. It is also unsigned, so it proves nothing the signed original proved.' },
    ],
  },
  {
    slug: 'signed-pdf-under-50kb',
    label: '50 KB',
    capKB: 50,
    where: '50 KB caps appear on older exam and recruitment forms, usually for a single scanned certificate page. They predate signed PDFs and assume a grey scan of one page.',
    fits: 'One clean scanned page in greyscale fits under 50 KB. A signed government PDF usually does not: the certificate chain alone, plus the page content, puts most issued files well past it.',
    signed: 'Do not compress the signed original down to 50 KB — the signature will fail integrity and the upload proves less than the scan the form was designed for. If the form accepts a readable copy, verify the original here first, then compress the verified display copy; if it checks signatures, only the untouched original works and the cap needs a helpdesk exception.',
    toolHref: '/compress-pdf-to-50kb/',
    toolLabel: 'Compress PDF to 50KB',
    points: [
      'Aim a few KB under the cap, not exactly on it: forms disagree on whether 50 KB means 50,000 or 51,200 bytes.',
      'Greyscale beats colour at this size — a colour scan spends its budget on background tint instead of text.',
      'Read the compressed result at 100% zoom. If the certificate number is not crisp, the reviewer cannot use it either.',
    ],
    faqs: [
      { q: 'Does compressing to 50 KB break the digital signature?', a: 'Yes. Compression rewrites the file, and the signature covers the original bytes exactly. The compressed file may look identical and still fail every signature check.' },
      { q: 'What should I upload instead of the signed original?', a: 'If a readable copy is accepted, a verified display copy — verified first, then compressed to the cap. It shows the green tick, signer and date, but carries no signature by design, so it only works where a human reads it.' },
      { q: 'My scan is 54 KB. How do I get under 50 KB?', a: 'Re-scan or compress in greyscale, crop empty margins, and target 47 KB rather than 50 KB so byte-counting differences cannot reject it.' },
    ],
  },
  {
    slug: 'signed-pdf-under-100kb',
    label: '100 KB',
    capKB: 100,
    where: '100 KB is the most common document cap on Indian exam, admission and job forms — one certificate, one marksheet, one ID proof per field.',
    fits: 'A one- or two-page greyscale scan fits comfortably. Some signed PDFs are already under 100 KB as issued; many are not, because the signing certificate chain and embedded fonts add fixed weight before any page content.',
    signed: 'First check the original file size: if the signed PDF as issued is already under 100 KB, upload it exactly as it is — that is the only version whose signature verifies. If it is over, do not compress it. Verify it, download the verified display copy, and compress that copy under the cap for a human reviewer; a form that verifies signatures server-side needs the original and a cap exception.',
    toolHref: '/compress-pdf-to-100kb/',
    toolLabel: 'Compress PDF to 100KB',
    points: [
      'Check the issued file size before doing anything — a surprising number of signed PDFs already fit under 100 KB untouched.',
      'Target 95 KB, not 100 KB, so a form counting 1 KB as 1,000 bytes still accepts the file.',
      'Removing the PDF password also rewrites the file and breaks the signature, exactly like compression does.',
    ],
    faqs: [
      { q: 'My signed PDF is 130 KB and the cap is 100 KB. What now?', a: 'Verify the original, then compress the verified display copy under 100 KB if a readable copy is accepted. Compressing the signed original itself gives you a 100 KB file whose signature no longer verifies.' },
      { q: 'Is a compressed signed PDF still proof of anything?', a: 'Only of what the page looks like. The signature check will report the file was changed after signing, which is the same result a forged edit produces.' },
      { q: 'Why is the signed file bigger than my scan of the same page?', a: 'The signing certificate, the chain to the CCA root and embedded fonts are stored in the file. That fixed overhead is the price of the file being verifiable at all.' },
    ],
  },
  {
    slug: 'signed-pdf-under-150kb',
    label: '150 KB',
    capKB: 150,
    where: '150 KB caps show up on admission and scholarship forms that allow a slightly better scan than the 100 KB fields, often for a marksheet plus a certificate in one file.',
    fits: 'Two or three greyscale pages, or one colour page, fit under 150 KB. A good share of signed government PDFs also fit as issued — check before touching anything.',
    signed: 'If the signed original is under 150 KB, upload it untouched and stop. If it is over, the choice is the same as at every cap: a verified display copy compressed under the limit for a human reader, or the untouched original plus a helpdesk exception where signatures are checked. There is no third option where a shrunk file keeps its signature.',
    toolHref: generic,
    toolLabel: genericLabel,
    points: [
      'Two documents merged into one file lose both signatures. Upload signed files separately wherever the form allows it.',
      'Target about 142 KB to stay clear of byte-counting differences.',
      'A colour scan of a certificate with a photo usually needs this whole budget for one page — greyscale frees room for a second page.',
    ],
    faqs: [
      { q: 'Can I merge two signed PDFs and compress the result under 150 KB?', a: 'You can, but neither signature verifies on the merged file. Merging and compressing both rewrite the signed bytes.' },
      { q: 'The form wants one file. What is the honest upload?', a: 'A verified display copy of each document, merged and compressed under the cap, with the tick and signer visible on each — accepted wherever a person reads the upload. Keep the signed originals as your record.' },
      { q: 'How much margin should I leave under 150 KB?', a: 'About 5%. Aim near 142 KB and no form\u2019s definition of a kilobyte can reject it.' },
    ],
  },
  {
    slug: 'signed-pdf-under-200kb',
    label: '200 KB',
    capKB: 200,
    where: '200 KB is a common cap on job and exam portals for a small bundle — ID proof plus one certificate, or a two-page marksheet.',
    fits: 'Most single signed government PDFs fit under 200 KB as issued, and a three-to-four-page greyscale scan fits too. This is the first cap where the untouched original is often the answer.',
    signed: 'Check the issued size first: under 200 KB means upload untouched, signature intact. Over the cap, verify the file and compress the verified display copy instead. Never compress the signed original to squeeze under — a file that fits but fails verification is worse than a readable copy that never claimed a signature.',
    toolHref: '/compress-pdf-to-200kb/',
    toolLabel: 'Compress PDF to 200KB',
    points: [
      'At 200 KB, always check the original size before reaching for a compressor.',
      'Target 190 KB for scans and display copies to dodge byte-counting differences.',
      'Splitting a signed multi-page PDF to fit also breaks the signature — the signature covers the whole file.',
    ],
    faqs: [
      { q: 'My signed certificate is 186 KB. Should I compress it anyway?', a: 'No. It already fits, and the untouched file is the only version whose signature verifies. Upload it exactly as issued.' },
      { q: 'What if the signed file is 240 KB?', a: 'Verify it, download the verified display copy, and compress that under 200 KB for a human reviewer. If the portal verifies signatures, ask for an exception rather than uploading a broken-signature file.' },
      { q: 'Can I delete a blank page from a signed PDF to fit?', a: 'Deleting a page rewrites the file, so the signature fails — even though the blank page carried nothing. Page edits and signatures do not mix.' },
    ],
  },
  {
    slug: 'signed-pdf-under-250kb',
    label: '250 KB',
    capKB: 250,
    where: '250 KB caps appear on university admission and document-verification uploads that expect a certificate bundle rather than a single page.',
    fits: 'A signed PDF plus a scanned page or two, or a five-page greyscale scan, fits under 250 KB. Most individual signed government documents fit untouched.',
    signed: 'Upload the signed original untouched if it fits — at 250 KB it usually does. The trap at this size is bundling: merging the signed file with scans to make one upload destroys its signature even when the total is well under the cap. Keep signed files as their own upload, or send verified display copies in the bundle.',
    toolHref: generic,
    toolLabel: genericLabel,
    points: [
      'Bundling is the main signature-killer at this cap, not compression.',
      'Target 237 KB for anything you compress, leaving a 5% margin.',
      'If the form allows multiple files, one signed original per file beats one merged bundle every time.',
    ],
    faqs: [
      { q: 'The bundle fits under 250 KB. Why did verification fail?', a: 'Because merging rewrote the signed file. Size was never the problem — any rewrite, however small, breaks the signature over the original bytes.' },
      { q: 'How do I send three signed documents in one 250 KB field?', a: 'Verify each one, merge the verified display copies, and compress the bundle under the cap. Each page shows its tick, signer and date; the signed originals stay with you as the record.' },
      { q: 'Is a ZIP of signed PDFs better?', a: 'For signature purposes, yes — a ZIP stores files without rewriting them, so each signature still verifies after extraction. Only use it where the form accepts ZIP uploads.' },
    ],
  },
  {
    slug: 'signed-pdf-under-300kb',
    label: '300 KB',
    capKB: 300,
    where: '300 KB caps are common on admission portals for a semester marksheet set or a certificate with an annexure.',
    fits: 'Nearly every single signed government PDF fits under 300 KB as issued, and a six-page greyscale scan fits as well.',
    signed: 'At 300 KB the signed original almost always fits untouched — upload it as issued. If a signed bundle is over, do not compress or split it: both break the signature. Send verified display copies compressed under the cap, or ask whether the originals can be submitted separately.',
    toolHref: '/compress-pdf-to-300kb/',
    toolLabel: 'Compress PDF to 300KB',
    points: [
      'Check the issued size first; at this cap the answer is usually “upload it as it is”.',
      'Target 285 KB for compressed copies — a 5% margin beats a rejected submission.',
      'Annexures added after signing are exactly what the no-changes check catches. A signed file with extra pages appended will fail it.',
    ],
    faqs: [
      { q: 'Can I append my annexure to the signed certificate?', a: 'Not to the signed file — appending pages is a change after signing and the checker will say so. Upload the annexure as its own file, or bundle verified display copies.' },
      { q: 'My signed PDF is 280 KB. Any reason to compress?', a: 'None. It fits under 300 KB, and compression would only break the signature that makes the file worth uploading.' },
      { q: 'What fits under 300 KB besides signed files?', a: 'About six greyscale scanned pages, or three colour pages, at readable quality.' },
    ],
  },
  {
    slug: 'signed-pdf-under-400kb',
    label: '400 KB',
    capKB: 400,
    where: '400 KB caps turn up on document-verification and KYC-style uploads where a small set of proofs travels together.',
    fits: 'Two signed PDFs side by side as separate files, or an eight-page greyscale scan, fit under 400 KB. Individual signed documents fit with room to spare.',
    signed: 'Upload signed originals untouched — they fit. The risk at 400 KB is tidiness: merging proofs into one neat file, or unlocking a password-protected signed PDF “to make it easier”, both rewrite the bytes and void the signature. Neat is not the same as verifiable.',
    toolHref: generic,
    toolLabel: genericLabel,
    points: [
      'Unlocking a password-protected signed PDF breaks its signature just as surely as compressing it.',
      'Target 380 KB for compressed display-copy bundles.',
      'Separate original files beat one merged file whenever the form allows more than one upload.',
    ],
    faqs: [
      { q: 'Should I remove the password before uploading a signed PDF?', a: 'No. Decrypting rewrites the file and the signature stops verifying. Upload the original as issued; the password format for e-Aadhaar, e-PAN and ITR-V is documented in the document guides if a reviewer asks.' },
      { q: 'Two signed files, one 400 KB field — what do I do?', a: 'Verify both, merge the verified display copies, compress under the cap. Or ask if a ZIP is accepted, which preserves both signatures exactly.' },
      { q: 'Does a 400 KB cap ever force compression of a signed file?', a: 'Rarely for a single document. When it seems to, the real problem is usually bundling, not the signed file itself.' },
    ],
  },
  {
    slug: 'signed-pdf-under-500kb',
    label: '500 KB',
    capKB: 500,
    where: '500 KB is the standard cap on many government and university uploads that expect a multi-page document — a full marksheet set, a service record, a certificate with annexures.',
    fits: 'A ten-page greyscale scan, a five-page colour scan, or any normal signed government PDF fits under 500 KB, usually untouched.',
    signed: 'Signed originals fit at this cap; upload them exactly as issued. If a long signed document is genuinely over 500 KB, splitting or compressing it voids the signature — send a verified display copy compressed under the cap for a human reader, and keep the original for anyone who verifies.',
    toolHref: '/compress-pdf-to-500kb/',
    toolLabel: 'Compress PDF to 500KB',
    points: [
      'Target 475 KB for compressed copies; the 5% margin absorbs byte-counting differences.',
      'Long signed documents exist — court orders and detailed certificates can pass 500 KB as issued. Their size is not a defect.',
      'A verified display copy of a long document compresses well, because it carries no certificate chain.',
    ],
    faqs: [
      { q: 'My signed court order is 900 KB and the cap is 500 KB.', a: 'Do not split or compress the signed file. Verify it, compress the verified display copy under 500 KB for the upload, and keep the signed original ready if the reviewer wants to check it.' },
      { q: 'Is half a megabyte enough for a readable scan?', a: 'Yes — around ten greyscale pages or five colour pages at quality a reviewer can read without squinting.' },
      { q: 'Why not just compress the signed file a little?', a: 'There is no “a little” for a signature. One changed byte and the integrity check fails, the same as a forged edit.' },
    ],
  },
  {
    slug: 'signed-pdf-under-750kb',
    label: '750 KB',
    capKB: 750,
    where: '750 KB caps appear where a form expects a document set but still wants to keep storage small — scholarship and admission bundles, mostly.',
    fits: 'Fifteen greyscale pages, a colour document set, or several signed PDFs as separate files fit under 750 KB.',
    signed: 'At 750 KB, size is rarely the signed file\u2019s problem — handling is. Merging, unlocking, rotating or annotating the original all void the signature while leaving the size nearly unchanged. Upload originals untouched; bundle only verified display copies.',
    toolHref: generic,
    toolLabel: genericLabel,
    points: [
      'Even rotating a page in a signed PDF rewrites the file and breaks verification.',
      'Target 712 KB for compressed bundles.',
      'Annotations belong on a copy, never on the signed original you may need to prove later.',
    ],
    faqs: [
      { q: 'I only rotated a page. Why does the signature fail now?', a: 'Rotation rewrites the page data, and the signature covers the original bytes. The checker cannot tell a helpful rotation from a forged edit — both are changes after signing.' },
      { q: 'Can I highlight parts of a signed PDF for the reviewer?', a: 'On a copy, yes. Keep the signed original pristine and send the annotated or verified display copy for reading.' },
      { q: 'What should a 750 KB bundle contain?', a: 'Verified display copies of signed documents plus compressed scans, with the signed originals kept separately as the record.' },
    ],
  },
  {
    slug: 'signed-pdf-under-1mb',
    label: '1 MB',
    capKB: 1024,
    where: '1 MB is the default cap on a large share of form builders and email-style document fields. It is generous for documents and tight only for photo-heavy scans.',
    fits: 'Twenty greyscale pages, a colour certificate set, or any ordinary signed government PDF fits under 1 MB untouched.',
    signed: 'Upload the signed original as issued — it fits. The only signed files over 1 MB are long ones, and for those the answer is a verified display copy compressed under the cap, never a compressed or split original. Also mind the definition: some forms mean 1,000 KB, not 1,024 KB.',
    toolHref: '/compress-pdf-to-1mb/',
    toolLabel: 'Compress PDF to 1MB',
    points: [
      'Aim compressed copies at 950 KB or below; “1 MB” means 1,000 KB on some forms.',
      'Photo-heavy colour scans are what actually blow a 1 MB cap — greyscale fixes most of them.',
      'A signed original under the cap should be uploaded byte-for-byte as issued, password and all.',
    ],
    faqs: [
      { q: 'Is 1 MB 1,000 KB or 1,024 KB on upload forms?', a: 'Both definitions are in use, which is why compressed copies should target about 950 KB. Signed originals should not be resized at all — if one is between 1,000 and 1,024 KB and rejected, that is a helpdesk question, not a compression job.' },
      { q: 'My signed PDF is 1.4 MB. Compress it?', a: 'No — verify it and compress the verified display copy under 1 MB instead. The compressed original would fit and fail verification, which helps nobody.' },
      { q: 'What usually makes a scan exceed 1 MB?', a: 'Colour photographs of pages instead of flat scans. Greyscale compression brings most document sets well under the cap.' },
    ],
  },
  {
    slug: 'signed-pdf-under-2mb',
    label: '2 MB',
    capKB: 2048,
    where: '2 MB caps are common for CVs, portfolios and document bundles on job portals, and for multi-certificate uploads.',
    fits: 'A full certificate bundle as verified display copies, a 40-page greyscale scan, or several signed originals as separate files fit under 2 MB.',
    signed: 'Signed originals fit individually with room to spare. Keep them separate and untouched; if one field must hold everything, bundle verified display copies and compress the bundle. A merged file of signed originals verifies as nothing, however comfortably it fits.',
    toolHref: '/compress-pdf-to-2mb/',
    toolLabel: 'Compress PDF to 2MB',
    points: [
      'Target 1.9 MB for compressed bundles to stay clear of definition differences.',
      'A ZIP of untouched signed originals preserves every signature — use it where ZIP uploads are accepted.',
      'CVs with embedded photos are the usual 2 MB casualties; compress the CV, never the signed certificates beside it.',
    ],
    faqs: [
      { q: 'Can I merge my signed certificates into my 2 MB CV file?', a: 'The merged file would carry no verifiable signature. Keep certificates as separate originals, or attach verified display copies to the bundle.' },
      { q: 'What is the safest way to send several signed PDFs?', a: 'As separate untouched files, or in a ZIP, which stores them without rewriting. Both keep every signature verifiable.' },
      { q: 'How much margin under 2 MB?', a: 'About 5% — target 1.9 MB for anything you compress.' },
    ],
  },
  {
    slug: 'signed-pdf-under-3mb',
    label: '3 MB',
    capKB: 3072,
    where: '3 MB caps appear on tender, vendor-onboarding and institutional uploads that expect a document set with annexures.',
    fits: 'A substantial bundle: dozens of scanned pages, or a long signed document plus supporting scans, fits under 3 MB.',
    signed: 'At 3 MB the signed original fits; the discipline is still to upload it untouched and keep edits, annexures and annotations on copies. Long signed documents — detailed orders, agreements — are exactly the files whose signatures matter most, and exactly the ones people are tempted to “tidy up”.',
    toolHref: generic,
    toolLabel: genericLabel,
    points: [
      'Target 2.85 MB for compressed bundles.',
      'Annexures go in their own file or behind a verified display copy, never appended to the signed original.',
      'Keep a pristine copy of every signed original before anyone else handles the file.',
    ],
    faqs: [
      { q: 'The signed agreement is 2.6 MB and fits. Anything to watch?', a: 'Upload it byte-for-byte as issued. Do not add a cover page, stamp or annotation to the signed file itself.' },
      { q: 'Our bundle is 3.4 MB. What gets compressed?', a: 'The scans and display copies — never the signed originals. Greyscale compression of scanned annexures usually recovers far more than the overflow.' },
      { q: 'Does a bigger cap make compression of signed files safe?', a: 'No. The signature breaks on any rewrite at any size. Caps change what fits, not what verifies.' },
    ],
  },
  {
    slug: 'signed-pdf-under-5mb',
    label: '5 MB',
    capKB: 5120,
    where: '5 MB is a common cap for institutional document uploads and for email gateways that still accept attachments.',
    fits: 'A hundred greyscale pages, a colour-heavy report, or a full set of signed originals as separate files fit under 5 MB.',
    signed: 'Signed originals fit untouched; send them as issued. At this size the temptation is to combine everything into one polished file — resist it for signed documents. One merged file verifies as nothing; separate originals verify one by one.',
    toolHref: generic,
    toolLabel: genericLabel,
    points: [
      'Target 4.75 MB for compressed bundles.',
      'Emailing signed originals is fine — mail transport does not rewrite attachments. Editing them before sending is the problem.',
      'Keep the signed originals and the readable bundle as two distinct things, labelled as such.',
    ],
    faqs: [
      { q: 'Can I email a signed PDF without breaking it?', a: 'Yes. Attaching and sending does not change the file bytes. Only editing, compressing, merging or unlocking it does.' },
      { q: 'One polished 5 MB file or several originals?', a: 'Several originals for anything signed. Polish belongs on the display copies.' },
      { q: 'What if the set is over 5 MB?', a: 'Compress scans and display copies, or split the unsigned material. Signed originals stay whole and untouched.' },
    ],
  },
  {
    slug: 'signed-pdf-under-10mb',
    label: '10 MB',
    capKB: 10240,
    where: '10 MB caps are typical of document-management and procurement uploads, and of older email attachment limits.',
    fits: 'Almost any document set: hundreds of scanned pages, or every signed original you own, fits under 10 MB.',
    signed: 'Size is not the constraint at 10 MB; integrity is. Upload or attach signed originals exactly as issued, and do all combining, annotating and compressing on copies. A verified display copy set makes a readable bundle while the originals remain the proof.',
    toolHref: generic,
    toolLabel: genericLabel,
    points: [
      'Target 9.5 MB for compressed bundles if a cap is enforced.',
      'A ZIP of signed originals is the cleanest large submission — nothing is rewritten.',
      'Name files so a reviewer can tell originals from display copies at a glance.',
    ],
    faqs: [
      { q: 'With 10 MB available, should I merge everything for convenience?', a: 'Not the signed files. Convenience merging is the most common way genuine signatures get destroyed at generous caps.' },
      { q: 'How do I label originals versus copies?', a: 'Keep “signed original” in the filename of untouched files and “verified copy” on display copies, so nobody mistakes one for the other.' },
      { q: 'Does zipping signed PDFs affect verification?', a: 'No. ZIP stores files without altering them; each signature verifies after extraction exactly as before.' },
    ],
  },
  {
    slug: 'signed-pdf-under-20mb',
    label: '20 MB',
    capKB: 20480,
    where: '20 MB is the attachment ceiling on many mail systems and the upload cap on document portals that accept full records.',
    fits: 'Complete records: long signed documents, full scan sets and annexures together fit under 20 MB.',
    signed: 'At 20 MB nothing signed needs shrinking. Send originals untouched — as separate attachments or in a ZIP — and reserve compression for scans and display copies. If a signed record genuinely exceeds 20 MB, split the unsigned material around it, never the signed file itself.',
    toolHref: generic,
    toolLabel: genericLabel,
    points: [
      'Target 19 MB for compressed material; mail gateways count encoded size, which is larger than the file.',
      'Base64 email encoding inflates attachments by roughly a third — a 20 MB file may not survive a 20 MB mailbox limit.',
      'Splitting a signed PDF voids its signature at any cap, including this one.',
    ],
    faqs: [
      { q: 'My attachment is 19 MB but the mail bounced. Why?', a: 'Email encoding inflates attachments by about a third, so gateways see a larger message than the file size suggests. A ZIP of the originals, or a download link, avoids the problem without touching signed files.' },
      { q: 'Can I split a huge signed record to fit 20 MB?', a: 'No — splitting rewrites the file and the signature fails. Send the signed record whole and split or compress the unsigned material around it.' },
      { q: 'What is the safest large submission?', a: 'A ZIP containing untouched signed originals plus clearly named display copies and scans. Nothing signed is rewritten, and the reviewer gets both proof and readability.' },
    ],
  },
];
