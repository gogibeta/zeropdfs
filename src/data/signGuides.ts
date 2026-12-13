// SignValid document guides (batch 91) — data-driven guide pages for the
// Indian government documents the signature checker recognises
// (recognizePdfDocument in src/lib/pdfCryptoSign.ts). One entry = one page
// at /guides/<slug>/ via src/pages/guides/[slug].astro. Slugs are parsed by
// scripts/gen-seo-assets.mjs for the sitemap, so keep the `slug: '...'`
// spelling exactly. Content is our own words; no portal URLs are listed
// because state portals move — the issuer and the signature chain are what
// actually decide whether a copy is genuine.

export interface SignGuide {
  slug: string;
  /** Document name as users search for it, e.g. 'e-Aadhaar'. */
  name: string;
  /** Issuing authority, e.g. 'UIDAI'. */
  issuer: string;
  /** How the checker recognises this document from its signature. */
  recognised: string;
  /** PDF open-password format, when the issuer sets one. */
  password?: string;
  intro: string;
  /** Document-specific things that go wrong / get rejected. */
  points: string[];
  faqs: { q: string; a: string }[];
  /** Related guide slugs (document guides or the three static guides). */
  related: string[];
}

export const SIGN_GUIDES: SignGuide[] = [
  {
    slug: 'e-aadhaar-signature-verify',
    name: 'e-Aadhaar',
    issuer: 'Unique Identification Authority of India (UIDAI)',
    recognised: 'The signing certificate names UIDAI. The checker recognises an e-Aadhaar from that signer alone — it never needs to read your Aadhaar number off the page.',
    password: 'First 4 letters of your name in CAPITALS + your birth year. For example, a person named RAMESH born in 1990 opens the file with RAME1990.',
    intro: 'The e-Aadhaar PDF is encrypted first and digitally signed afterwards, which is why it asks for a password and still carries a signature Adobe calls “Validity Unknown”. Neither fact means the file is fake. The signature chains to a CCA India root that Adobe does not ship, so Adobe abstains instead of approving it.',
    points: [
      'A printed e-Aadhaar, a screenshot, or a photo of the card has no signature at all — only the original PDF downloaded from UIDAI or DigiLocker can be verified. If someone asks you to “prove” an e-Aadhaar, send the original file, not a scan of the printout.',
      'Cropping the PDF to just the card, or merging it with other pages, breaks the signature bytes. The result then fails the integrity check even though the card on screen looks identical.',
      'The masked Aadhaar version is signed the same way as the full version. Masking hides digits on the page; it does not weaken the signature.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my e-Aadhaar. Is it genuine?', a: 'Usually yes. Adobe does not trust the CCA India root that UIDAI signatures chain to, so it reports unknown rather than valid. Run the file through the checker: if integrity, chain, no-changes and signing-time validity all pass, the file is the one UIDAI issued, unchanged.' },
      { q: 'Do I need the password to verify the signature?', a: 'No. Because the file was encrypted first and signed afterwards, the signature verifies on the file exactly as stored. The password only unlocks the preview and the verified display copy download.' },
      { q: 'Can I remove the password and keep the signature?', a: 'No — decrypting rewrites the file, so the signature no longer covers the new bytes. Keep the original signed file as your record, and use a verified display copy when you need something readable to show.' },
    ],
    related: ['e-pan-signature-verify', 'digilocker-pdf-signature-verify', 'fix-validity-unknown-pdf'],
  },
  {
    slug: 'e-pan-signature-verify',
    name: 'e-PAN card',
    issuer: 'Income Tax Department',
    recognised: 'The signing certificate names the Income Tax Department (or its e-governance provider), and the document text identifies it as a PAN card rather than an ITR-V or Form 16 from the same issuer.',
    password: 'Your date of birth as DDMMYYYY — 7 March 1992 opens with 07031992.',
    intro: 'An e-PAN downloaded from the Income Tax Department is a signed PDF, not just a picture of a card. Banks and employers who reject it usually do so because Adobe shows a yellow question mark — the same CCA-root abstention that affects every Indian government signature.',
    points: [
      'The e-PAN and the physical PAN card carry the same PAN; the PDF signature proves the file came from the department, it does not make the number “more valid”.',
      'Screenshots of the e-PAN from a phone gallery cannot be verified. Verification needs the original PDF bytes.',
      'If the checker recognises the issuer but not the document type, the text layer may have been stripped by an earlier edit — re-download a fresh copy instead of trying to repair the file.',
    ],
    faqs: [
      { q: 'My e-PAN shows no green tick in Adobe. Should I re-apply?', a: 'No. The missing tick is Adobe not trusting the CCA India root, not a problem with your PAN. Verify the file here; a full pass means it is unchanged since the department signed it.' },
      { q: 'What password opens the e-PAN PDF?', a: 'Your date of birth in DDMMYYYY format, with no separators. The password stays in your browser tab and is never uploaded.' },
      { q: 'Is an e-PAN from DigiLocker signed the same way?', a: 'DigiLocker copies are issued and signed through the DigiLocker chain. They verify the same way — what matters is that the chain ends at a CCA root and the bytes are unchanged.' },
    ],
    related: ['itr-v-signature-verify', 'form-16-signature-verify', 'fix-validity-unknown-pdf'],
  },
  {
    slug: 'itr-v-signature-verify',
    name: 'ITR-V acknowledgement',
    issuer: 'Income Tax Department',
    recognised: 'The signing certificate names the Income Tax Department, and the document text identifies it as an ITR-V income-tax return acknowledgement.',
    password: 'Your PAN in small letters + your date of birth as DDMMYYYY — for example abcde1234f07031992.',
    intro: 'The ITR-V is the acknowledgement that your return was filed and verified. It is password-protected and digitally signed, and it is one of the documents most often rejected by a confused reader showing “Validity Unknown” — the signature is real, Adobe simply does not hold the CCA India root it chains to.',
    points: [
      'An ITR-V proves filing and verification status at the time it was generated. It is not a computation of tax — pair it with the return itself when a lender asks for income proof.',
      'Editing the acknowledgement (even adding a page) invalidates the signature. Send the file exactly as downloaded.',
      'Older ITR-Vs signed under an older CCA root generation still verify: the checker validates the chain as of the signing date, not today.',
    ],
    faqs: [
      { q: 'What password opens an ITR-V PDF?', a: 'Your PAN in lowercase followed by your date of birth as DDMMYYYY, with nothing in between. You only need it for the preview and display copy — the signature check itself runs without it.' },
      { q: 'The bank says my ITR-V signature is invalid. What do I show them?', a: 'Run the original file through the checker. On a full pass you can download a verified display copy with the tick, signer and signing date drawn on the page — readable in any viewer, no Adobe trust settings needed. Keep the original file as the signed record.' },
      { q: 'Does an expired signing certificate make my old ITR-V fake?', a: 'No. Certificates expire; documents signed while the certificate was valid stay genuine. The checker validates against the signing date for exactly this reason.' },
    ],
    related: ['form-16-signature-verify', 'e-pan-signature-verify', 'certificate-authorities'],
  },
  {
    slug: 'form-16-signature-verify',
    name: 'Form 16',
    issuer: 'Income Tax Department (via TRACES)',
    recognised: 'The signing certificate names the Income Tax Department chain, and the document text identifies it as Form 16 rather than an e-PAN or ITR-V from the same issuer.',
    intro: 'Form 16 is your employer-issued TDS certificate, generated through TRACES and digitally signed. When a new employer or a bank questions it, the argument is almost always about Adobe\u2019s yellow question mark, not about the numbers — and that question mark is Adobe abstaining on the CCA India root.',
    points: [
      'Part A (TDS details from TRACES) and Part B (salary breakup from the employer) are separate documents. A signature on one does not cover the other; check each file you were given.',
      'A Form 16 re-typed into a spreadsheet or Word file has no signature. Only the original signed PDF can be verified.',
      'If your employer issued a revised Form 16, verify the revised file — the earlier one may still pass its signature check while no longer being the current version.',
    ],
    faqs: [
      { q: 'How do I prove my Form 16 is genuine to a bank?', a: 'Verify the original PDF here. A full pass — integrity, CCA chain, no changes after signing, valid at signing time — plus the verified display copy gives the bank a tick they can see without configuring Adobe.' },
      { q: 'My Form 16 has no signature panel in Adobe. Is that normal?', a: 'Some employer-generated Part B files are unsigned. An unsigned file gets no tick from the checker, ever — ask the employer for the TRACES-generated signed copy if you need a verifiable one.' },
      { q: 'Can I merge Part A and Part B into one PDF?', a: 'You can, but the merged file is a new document and the original signatures no longer verify on it. Keep the signed originals separate and merge only a copy for convenience.' },
    ],
    related: ['itr-v-signature-verify', 'e-pan-signature-verify', 'fix-validity-unknown-pdf'],
  },
  {
    slug: 'gst-registration-certificate-signature-verify',
    name: 'GST registration certificate',
    issuer: 'Goods and Services Tax Network (GSTN)',
    recognised: 'The signing certificate names the Goods and Services Tax Network, which is enough on its own to identify the document family.',
    intro: 'The GST registration certificate (REG-06) is issued as a digitally signed PDF. Vendors and marketplaces that onboard businesses often open it in Adobe, see “Validity Unknown”, and ask for a “proper” copy — the copy is proper; Adobe does not trust the CCA India root GSTN signatures chain to.',
    points: [
      'The certificate proves registration details as issued. Amendments to legal name, address or constitution produce a new signed certificate — verify the latest one, not the first download.',
      'A screenshot of the GST portal dashboard is not a signed document. The downloadable certificate PDF is.',
      'Check the GSTIN on the verified copy against the GSTIN you were given — signature verification proves the file is unaltered, not that it belongs to the business in front of you.',
    ],
    faqs: [
      { q: 'Why does Adobe question a GST certificate from the official portal?', a: 'Because the signature chains to a CCA India root that is not in Adobe\u2019s trust list. Adobe abstains with “unknown” instead of approving — a trust-list gap, not evidence of forgery.' },
      { q: 'What does a full pass on the checker mean for a GST certificate?', a: 'The bytes are unchanged since GSTN signed them, the chain ends at a CCA root, nothing was added after signing, and the certificate was valid on the signing date. That is the strongest statement a browser can make without a live revocation lookup, which the checker reports honestly as not checked.' },
      { q: 'Can I send a verified display copy to a marketplace?', a: 'Yes — that is what it is for. The tick, signer and date are drawn on the page so any reviewer sees them. Keep the original signed PDF as your record.' },
    ],
    related: ['udyam-registration-signature-verify', 'certificate-authorities', 'fix-validity-unknown-pdf'],
  },
  {
    slug: 'udyam-registration-signature-verify',
    name: 'Udyam registration certificate',
    issuer: 'Ministry of Micro, Small and Medium Enterprises',
    recognised: 'The signing certificate names the MSME ministry chain, identifying the file as an Udyam registration certificate.',
    intro: 'The Udyam certificate is the MSME registration proof businesses attach to tenders, bank applications and vendor onboarding. It is digitally signed, and it hits the same Adobe “Validity Unknown” wall as every other CCA-chained document.',
    points: [
      'Udyam details update as the business files returns and changes activity codes. A verified old certificate is genuinely signed and genuinely out of date — check the issue date the checker reports.',
      'The older Udyog Aadhaar memorandum is a different document from a different system. If your file predates Udyam, re-registering produces the signed certificate this guide covers.',
      'Printing and scanning the certificate destroys the signature. Always share the original PDF.',
    ],
    faqs: [
      { q: 'A tender portal rejected my Udyam certificate over the signature. What now?', a: 'Verify the original PDF here and attach the verified display copy alongside it. The display copy shows the tick in any viewer; the original carries the cryptographic signature.' },
      { q: 'Does verification confirm my enterprise classification?', a: 'No. It confirms the file is unaltered since signing. Classification (micro, small or medium) is whatever the certificate states — read it on the verified copy.' },
      { q: 'Is the Udyam PDF password-protected?', a: 'Usually not. If your copy asks for a password, it was probably re-saved by other software, which also breaks the signature — download a fresh copy from the portal.' },
    ],
    related: ['gst-registration-certificate-signature-verify', 'certificate-authorities', 'fix-validity-unknown-pdf'],
  },
  {
    slug: 'cowin-vaccination-certificate-signature-verify',
    name: 'CoWIN vaccination certificate',
    issuer: 'Ministry of Health and Family Welfare (CoWIN)',
    recognised: 'The signing certificate names the CoWIN / Ministry of Health and Family Welfare chain.',
    intro: 'CoWIN vaccination certificates were issued as digitally signed PDFs with a QR code. The QR and the signature do different jobs: the QR carries the certificate data for scanning, the signature proves the PDF file itself was issued by the CoWIN chain and not edited afterwards.',
    points: [
      'A certificate downloaded again later may carry a newer signing date than the vaccination date. That is normal — the signature dates the file, not the dose.',
      'Editing a name spelling on the PDF, however innocent, breaks the signature. Corrections belong in the CoWIN record, after which a fresh signed certificate can be downloaded.',
      'The checker validates the file signature. It does not scan the QR code, and a QR that scans correctly does not by itself prove the PDF is unaltered.',
    ],
    faqs: [
      { q: 'Adobe shows “Validity Unknown” on my vaccination certificate. Is it accepted?', a: 'The signature chains to a CCA India root Adobe does not ship, so Adobe abstains. A full pass on the checker means the file is unchanged since CoWIN signed it — attach the verified display copy if a reviewer needs to see a tick.' },
      { q: 'Does verification check my vaccination status?', a: 'No. It checks the document: integrity, chain, changes after signing, and validity at signing time. What the certificate states is for the reader to read.' },
      { q: 'My certificate has no signature. Why?', a: 'Screenshots, photos and re-printed copies have none. Download the original PDF from CoWIN or DigiLocker and verify that file.' },
    ],
    related: ['digilocker-pdf-signature-verify', 'e-aadhaar-signature-verify', 'fix-validity-unknown-pdf'],
  },
  {
    slug: 'voter-id-epic-signature-verify',
    name: 'Voter ID (e-EPIC)',
    issuer: 'Election Commission of India',
    recognised: 'The signing certificate names the Election Commission of India.',
    intro: 'The e-EPIC is the downloadable, digitally signed version of the voter ID card. Like the e-Aadhaar, it is a signed PDF whose signature Adobe reports as “Validity Unknown” because the chain ends at a CCA India root outside Adobe\u2019s trust list.',
    points: [
      'The e-EPIC PDF and the physical EPIC card are both valid identity documents; only the PDF carries a signature that can be checked this way.',
      'A colour printout of the e-EPIC looks like a card but proves nothing cryptographically. Verification needs the original file.',
      'If your details changed after download — address, spelling, photo — the old file still verifies as genuinely signed and genuinely superseded. Download the current version.',
    ],
    faqs: [
      { q: 'How do I show my e-EPIC is genuine?', a: 'Verify the original PDF here. On a full pass, the verified display copy draws the tick, signer and signing date on the page for whoever is asking.' },
      { q: 'Is the e-EPIC password-protected?', a: 'Downloads may be protected depending on the route you used. The signature check runs on the file as stored either way; a password is only needed for preview and the display copy.' },
      { q: 'Does a verified e-EPIC confirm I am on the electoral roll?', a: 'It confirms the file was issued by the Election Commission chain and is unaltered. Roll status is a separate, live question for the electoral roll itself.' },
    ],
    related: ['e-aadhaar-signature-verify', 'e-pan-signature-verify', 'fix-validity-unknown-pdf'],
  },
  {
    slug: 'ecourts-order-signature-verify',
    name: 'eCourts order / judgment copy',
    issuer: 'District / High Court (eCourts chain)',
    recognised: 'The signing certificate names a court in the eCourts chain — a district court, high court, or the Supreme Court of India.',
    intro: 'Court orders and judgments downloaded through eCourts services are digitally signed by the court. Lawyers and litigants hit the same Adobe wall as everyone else: “Validity Unknown”, because court signatures chain to CCA India roots Adobe does not hold.',
    points: [
      'A signed order copy proves the file matches what the court issued. It does not prove the order is still in force — later orders in the same case can modify or stay it.',
      'Certified copies obtained through the court\u2019s copy section follow their own process. A verified download and a certified copy answer different questions; know which one your forum asked for.',
      'Merging annexures into the signed order PDF breaks its signature. Keep the order file untouched and bundle copies separately.',
    ],
    faqs: [
      { q: 'Can I rely on a verified eCourts PDF in another proceeding?', a: 'Verification shows the file is unaltered since the court signed it, which is strong evidence of authenticity. Whether a forum accepts a download in place of a certified copy is that forum\u2019s rule, not a signature question.' },
      { q: 'The order is long and the checker mentions a page cap. Why?', a: 'The verified display copy is capped at 50 pages so it stays a display document. The signature report itself covers the whole file regardless of length.' },
      { q: 'What if the order PDF has no signature?', a: 'Some uploads are scanned copies without a digital signature. Those get no tick — obtain the signed copy through the court\u2019s eCourts services or the certified-copy route.' },
    ],
    related: ['certificate-authorities', 'fix-validity-unknown-pdf', 'e-district-certificate-signature-verify'],
  },
  {
    slug: 'birth-certificate-signature-verify',
    name: 'CRS birth certificate',
    issuer: 'Civil Registration System (Registrar General / state registrar)',
    recognised: 'The signing certificate names the Civil Registration System chain, and the document text identifies it as a birth certificate.',
    intro: 'Birth certificates issued through the Civil Registration System (CRS) portal are digitally signed PDFs. Schools, passport offices and employers increasingly ask for the signed original — and then open it in Adobe, where the CCA-chained signature shows as “Validity Unknown”.',
    points: [
      'Certificates from older municipal registers may be scanned images with no signature. The CRS portal download is the signed one this guide covers.',
      'A name added or corrected later produces a new signed certificate. Verify the latest issue, and check the registration number matches the record you were given.',
      'Laminated printouts and phone photos cannot be verified. Keep the original PDF with your records.',
    ],
    faqs: [
      { q: 'How do I prove a CRS birth certificate is genuine?', a: 'Verify the original PDF here: integrity, CCA chain, no post-signing changes and signing-time validity. On a full pass, download the verified display copy for the office that asked.' },
      { q: 'My birth certificate came from DigiLocker. Same check?', a: 'Yes. DigiLocker-issued copies are signed through the issuing chain and verify the same way.' },
      { q: 'Does verification confirm the birth details are correct?', a: 'It confirms the file is unaltered since the registrar signed it. Correcting the underlying record is a registrar process, after which a fresh certificate is issued.' },
    ],
    related: ['death-certificate-signature-verify', 'digilocker-pdf-signature-verify', 'fix-validity-unknown-pdf'],
  },
  {
    slug: 'death-certificate-signature-verify',
    name: 'CRS death certificate',
    issuer: 'Civil Registration System (Registrar General / state registrar)',
    recognised: 'The signing certificate names the Civil Registration System chain, and the document text identifies it as a death certificate.',
    intro: 'Death certificates from the Civil Registration System are digitally signed PDFs, and they are documents families are asked to produce under stress — to banks, insurers and pension offices. Adobe\u2019s “Validity Unknown” on such a file is a trust-list gap, not a defect in the certificate.',
    points: [
      'Banks and insurers often need the certificate for claim settlement. A verified display copy shows the tick in any viewer, which settles most counter arguments without configuring Adobe.',
      'Multiple certified copies can exist; each signed download verifies independently. There is no single “original file” to lose.',
      'If the certificate was issued from a local register as a scan, it carries no signature to check — the CRS portal version is the signed one.',
    ],
    faqs: [
      { q: 'A bank questioned the signature on a death certificate. What do I show?', a: 'The checker report on the original file, plus the verified display copy with the tick, signer and date on the page. The original PDF remains the signed record.' },
      { q: 'Does the checker upload the certificate anywhere?', a: 'No. Everything runs in your browser tab; the file never leaves your device. That matters for documents this sensitive.' },
      { q: 'The name spelling differs from other records. Does verification help?', a: 'Verification proves the file is unaltered, not that spellings match across records. Corrections go through the registrar, who then issues a fresh signed certificate.' },
    ],
    related: ['birth-certificate-signature-verify', 'digilocker-pdf-signature-verify', 'certificate-authorities'],
  },
  {
    slug: 'e-district-certificate-signature-verify',
    name: 'e-District certificate',
    issuer: 'State e-District / service portal',
    recognised: 'The signing certificate names a state e-District chain (including portals such as MeeSeva, Sewa Setu, RTPS and Digital Gujarat), and the document is read as a state-issued certificate.',
    intro: 'Income, caste, residence and similar certificates from state e-District portals are digitally signed PDFs. They are also the documents most often printed, stamped, scanned and re-uploaded — each step stripping the signature that made the original verifiable.',
    points: [
      'The signed original is the file the portal gave you. A scan of a printout, however official the stamp looks, has no signature and gets no tick.',
      'State certificates are signed under CCA-licensed authorities, so they chain to the same CCA India roots as central documents — and hit the same Adobe “unknown”.',
      'Certificate validity periods are administrative, not cryptographic. An expired income certificate can still verify as genuinely signed; check the dates on the page.',
    ],
    faqs: [
      { q: 'Which state portals issue signed certificates?', a: 'Most state e-District and service-delivery portals do, under their state\u2019s signing chain. The checker recognises the chain from the certificate itself, whatever the portal is called in your state.' },
      { q: 'My certificate was signed by a local officer\u2019s DSC. Does it verify?', a: 'If the officer\u2019s certificate chains to a CCA root and the file is unchanged, yes — that is exactly the chain check. Revocation is reported as not checked, honestly, because a browser cannot do that lookup alone.' },
      { q: 'The portal gave me a printout only. Can I still verify?', a: 'No — paper has no signature bytes. Ask the issuing office or portal for the signed PDF; most portals let you re-download it against the application or certificate number.' },
    ],
    related: ['income-certificate-signature-verify', 'caste-certificate-signature-verify', 'domicile-certificate-signature-verify'],
  },
  {
    slug: 'income-certificate-signature-verify',
    name: 'Income certificate',
    issuer: 'State e-District / revenue authority',
    recognised: 'State e-District signing chain; the certificate type is read from the document itself.',
    intro: 'Income certificates are issued by state revenue authorities through e-District portals as signed PDFs, and they are routinely demanded for scholarships, fee concessions and reservations. The signature proves the file; the income figure and its validity period are administrative facts printed on it.',
    points: [
      'Income certificates usually state a financial year or validity window. A genuinely signed certificate for the wrong year will still be rejected — verify the file, then read the dates.',
      'Scholarship portals that reject uploads over “invalid signature” are often reading Adobe\u2019s abstention as failure. A verified display copy answers that without argument.',
      'Do not edit the PDF to fix a name or figure. Any edit breaks the signature and turns a genuine certificate into an unverifiable one; corrections go through the issuing authority.',
    ],
    faqs: [
      { q: 'How do I check an income certificate before submitting it?', a: 'Run the original PDF through the checker. A full pass means it is unaltered since the authority signed it. Then confirm the name, income and validity period on the page match what the application asks for.' },
      { q: 'The certificate is signed but the portal wants a smaller file. What do I do?', a: 'Compressing a signed PDF rewrites it and breaks the signature. If the portal only needs to read it, a compressed copy is fine; if it verifies signatures, submit the original and use the verified display copy where a tick must be visible.' },
      { q: 'Is an income certificate from a CSC centre signed?', a: 'Certificates delivered through Common Service Centres come from the same state portal chain and are signed the same way — as long as you received the PDF, not only a printout.' },
    ],
    related: ['e-district-certificate-signature-verify', 'caste-certificate-signature-verify', 'domicile-certificate-signature-verify'],
  },
  {
    slug: 'caste-certificate-signature-verify',
    name: 'Caste certificate',
    issuer: 'State e-District / revenue authority',
    recognised: 'State e-District signing chain; the certificate type is read from the document itself.',
    intro: 'Caste certificates (SC, ST, OBC and state categories) are issued as digitally signed PDFs through state portals. Verification matters because these certificates decide eligibility — and because a forged-looking Adobe warning on a genuine file can cost an admission or a job application.',
    points: [
      'Central-format and state-format certificates are different documents for different purposes. Signature verification proves the file; it does not convert one format into the other.',
      'Non-creamy-layer status for OBC certificates is time-bound even when the caste certificate itself is not. Check which document your application actually asks for.',
      'Older certificates issued on paper remain a registrar matter. The signed PDF from the portal is the version that can be verified in a browser.',
    ],
    faqs: [
      { q: 'Adobe calls my caste certificate\u2019s signature unknown. Is it valid?', a: 'The signature chains to a CCA India root Adobe does not trust, so Adobe abstains. Verify the original file here — a full pass is the real answer.' },
      { q: 'Can verification tell whether my category is recognised for a central job?', a: 'No. That is a list-and-notification question. Verification only establishes that the certificate file is genuinely issued and unaltered.' },
      { q: 'What should I submit when a portal rejects the signed PDF?', a: 'The original signed PDF first; if a human reviewer needs to see proof, add the verified display copy with the tick drawn on the page.' },
    ],
    related: ['income-certificate-signature-verify', 'e-district-certificate-signature-verify', 'domicile-certificate-signature-verify'],
  },
  {
    slug: 'domicile-certificate-signature-verify',
    name: 'Domicile / residence certificate',
    issuer: 'State e-District / revenue authority',
    recognised: 'State e-District signing chain; the certificate type is read from the document itself.',
    intro: 'Domicile and residence certificates prove state residency for admissions, state jobs and local benefits. Issued through e-District portals, they are digitally signed PDFs — and subject to the same Adobe “Validity Unknown” misunderstanding as every CCA-chained document.',
    points: [
      'Residence certificates and domicile certificates are not always interchangeable; states define them differently. The signature does not settle which one an institution wants.',
      'A certificate signed years ago can still verify perfectly. Whether the institution accepts its age is their rule, not a signature failure.',
      'Keep the portal PDF. The printed copy with a seal cannot be verified, and re-issuing takes longer than downloading again.',
    ],
    faqs: [
      { q: 'How do I prove my domicile certificate is genuine?', a: 'Verify the original PDF: integrity, CCA chain, no changes after signing, valid at signing time. The verified display copy puts that result on the page for the admissions office.' },
      { q: 'My certificate names a tehsildar\u2019s DSC. Is that a real chain?', a: 'Yes, if the officer\u2019s certificate was issued by a CCA-licensed authority — which government DSCs are. The checker walks that chain to the CCA root.' },
      { q: 'Does the checker see my address?', a: 'The check runs entirely in your browser. Nothing is uploaded, stored or sent anywhere.' },
    ],
    related: ['e-district-certificate-signature-verify', 'income-certificate-signature-verify', 'caste-certificate-signature-verify'],
  },
  {
    slug: 'ration-card-signature-verify',
    name: 'Ration card (e-ration card)',
    issuer: 'Department of Food & Civil Supplies',
    recognised: 'The signing certificate names a food and civil supplies / public distribution department chain.',
    intro: 'Several states issue e-ration cards as digitally signed PDFs. Where they do, the signature is the difference between a card image anyone could fabricate and a file the department actually issued.',
    points: [
      'Not every state\u2019s ration card download is signed. An unsigned PDF gets no tick from the checker — that is the honest answer, not a bug.',
      'Family member additions and deletions produce updated cards. Verify the current issue, not the first download in your files.',
      'A photograph of a physical ration card cannot be verified. Only the signed PDF carries checkable proof.',
    ],
    faqs: [
      { q: 'My e-ration card shows “Validity Unknown”. Genuine?', a: 'If it was signed under a CCA-licensed authority, Adobe abstains for the usual trust-list reason. Run the file through the checker for the real verdict.' },
      { q: 'Does verification confirm my ration entitlement?', a: 'No. It confirms the file is unaltered since signing. Entitlement category and members are what the card states.' },
      { q: 'Can I share a verified display copy instead of the card PDF?', a: 'For showing a human reviewer, yes. For any process that checks the signature itself, send the original signed file.' },
    ],
    related: ['e-aadhaar-signature-verify', 'e-district-certificate-signature-verify', 'fix-validity-unknown-pdf'],
  },
  {
    slug: 'marksheet-signature-verify',
    name: 'Board marksheet / certificate',
    issuer: 'State / central education board',
    recognised: 'The signing certificate names the education board that issued the marksheet (for example, a state board chain).',
    intro: 'Boards increasingly issue marksheets and passing certificates as digitally signed PDFs, including through DigiLocker. Employers verifying credentials meet the same Adobe abstention — “Validity Unknown” on a genuine board document.',
    points: [
      'A DigiLocker marksheet is signed through the issuing chain and verifies like any other signed PDF. A scan of the paper marksheet does not.',
      'Re-evaluation and compartment results produce new signed documents. Verify the latest issue for the result you are claiming.',
      'Percentage calculations are not part of signature verification. The checker proves the file; the arithmetic is yours to show.',
    ],
    faqs: [
      { q: 'How does an employer verify my marksheet PDF?', a: 'They run the original file through the checker: a full pass means the board issued it and nobody edited it since. The verified display copy gives them a tick without Adobe configuration.' },
      { q: 'My marksheet PDF has no signature. What then?', a: 'Download the signed version from the board or DigiLocker if one exists. If your board only issued paper, verification is the board\u2019s own process — no tool can sign it after the fact.' },
      { q: 'Does an old marksheet still verify?', a: 'Yes, if it was signed while the board\u2019s certificate was valid. The checker validates at signing time, so age alone does not fail a genuine document.' },
    ],
    related: ['digilocker-pdf-signature-verify', 'birth-certificate-signature-verify', 'certificate-authorities'],
  },
];
