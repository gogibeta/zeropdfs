// SignValid state e-District guides (batch 93) — one page per state and
// union territory at /guides/state/<slug>/ via
// src/pages/guides/state/[slug].astro. Slugs are parsed by
// scripts/gen-seo-assets.mjs for the sitemap, so keep the `slug: '...'`
// spelling exactly. Portal names are the well-known service brands
// (MeeSeva, Aaple Sarkar, Digital Gujarat, Saral Haryana, e-Sevai ...);
// no portal URLs are listed because state portals move, and no specific
// certificate authority is claimed per state — district certificates are
// signed by the issuing officer or the state e-governance system, and
// what decides genuineness is the chain to a CCA India root plus
// unchanged bytes, which is what the checker actually tests.

export interface StateGuide {
  slug: string;
  /** State or union territory name. */
  state: string;
  /** Citizen-service portal brand certificates come from. */
  portal: string;
  /** How this state delivers the service, in our own words. */
  portalNote: string;
  /** Certificates commonly issued this way. */
  certificates: string;
  /** The state-specific thing worth knowing before verifying. */
  localNote: string;
  points: string[];
  faqs: { q: string; a: string }[];
}

export const STATE_GUIDES: StateGuide[] = [
  {
    slug: 'andhra-pradesh-edistrict-certificate-signature-verify',
    state: 'Andhra Pradesh',
    portal: 'MeeSeva',
    portalNote: 'Andhra Pradesh issues most revenue certificates through MeeSeva, its citizen-service portal and kiosk network, rather than a portal branded e-District.',
    certificates: 'income, caste (SC/ST/BC), residence and related revenue certificates',
    localNote: 'The same MeeSeva name is used in Telangana, so check the signing authority on the certificate itself — the state named in the signature is what decides which government\'s document you hold.',
    points: [
      'A printed Andhra Pradesh certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from MeeSeva (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Andhra Pradesh certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'The same MeeSeva name is used in Telangana, so check the signing authority on the certificate itself — the state named in the signature is what decides which government\'s document you hold.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Andhra Pradesh certificate. Is it genuine?', a: 'Usually yes. Andhra Pradesh certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Andhra Pradesh e-District certificate?', a: 'The issuing officer or the state e-governance system behind MeeSeva — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Andhra Pradesh certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'arunachal-pradesh-edistrict-certificate-signature-verify',
    state: 'Arunachal Pradesh',
    portal: 'e-District Arunachal Pradesh',
    portalNote: 'Arunachal Pradesh runs its district citizen services under the e-District name, with certificates issued at district level.',
    certificates: 'income, caste/tribe, domicile/residence and related district certificates',
    localNote: 'In a state where many services still start at the district office or a Common Service Centre, the PDF you download later is the signed record — keep that file, not a photograph of a printout handed over at a counter.',
    points: [
      'A printed Arunachal Pradesh certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Arunachal Pradesh (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Arunachal Pradesh certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'In a state where many services still start at the district office or a Common Service Centre, the PDF you download later is the signed record — keep that file, not a photograph of a printout handed over at a counter.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Arunachal Pradesh certificate. Is it genuine?', a: 'Usually yes. Arunachal Pradesh certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Arunachal Pradesh e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Arunachal Pradesh — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Arunachal Pradesh certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'assam-edistrict-certificate-signature-verify',
    state: 'Assam',
    portal: 'Sewa Setu (Assam e-District)',
    portalNote: 'Assam delivers district certificates through Sewa Setu, its e-District service portal.',
    certificates: 'income, caste, domicile/residence and related district certificates',
    localNote: 'Assam certificates are commonly asked for in state recruitment and admissions, where a scan is often uploaded first and the signed original demanded later — keep both, and never edit the signed one to match a form\'s size cap.',
    points: [
      'A printed Assam certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from Sewa Setu (Assam e-District) (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Assam certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Assam certificates are commonly asked for in state recruitment and admissions, where a scan is often uploaded first and the signed original demanded later — keep both, and never edit the signed one to match a form\'s size cap.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Assam certificate. Is it genuine?', a: 'Usually yes. Assam certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Assam e-District certificate?', a: 'The issuing officer or the state e-governance system behind Sewa Setu (Assam e-District) — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Assam certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'bihar-edistrict-certificate-signature-verify',
    state: 'Bihar',
    portal: 'RTPS / ServicePlus Bihar',
    portalNote: 'Bihar issues its main certificates through the Right to Public Services (RTPS) system on the ServicePlus framework, not a portal branded e-District.',
    certificates: 'income, caste and residence (niwas) certificates',
    localNote: 'Bihar\'s residence certificate is usually called the niwas praman patra. Whatever the name on the page, the digitally signed PDF is the verifiable original; a printout from a cafe or CSC is only a picture of it.',
    points: [
      'A printed Bihar certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from RTPS / ServicePlus Bihar (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Bihar certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Bihar\'s residence certificate is usually called the niwas praman patra. Whatever the name on the page, the digitally signed PDF is the verifiable original; a printout from a cafe or CSC is only a picture of it.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Bihar certificate. Is it genuine?', a: 'Usually yes. Bihar certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Bihar e-District certificate?', a: 'The issuing officer or the state e-governance system behind RTPS / ServicePlus Bihar — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Bihar certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'chhattisgarh-edistrict-certificate-signature-verify',
    state: 'Chhattisgarh',
    portal: 'e-District Chhattisgarh',
    portalNote: 'Chhattisgarh runs district certificate services through its e-District / Lok Seva system.',
    certificates: 'income, caste, domicile/residence and related district certificates',
    localNote: 'Certificates here are signed at district or tehsil level, so the signer name varies by where you applied. That is expected — what matters is that the chain ends at a CCA India root and the bytes are unchanged.',
    points: [
      'A printed Chhattisgarh certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Chhattisgarh (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Chhattisgarh certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Certificates here are signed at district or tehsil level, so the signer name varies by where you applied. That is expected — what matters is that the chain ends at a CCA India root and the bytes are unchanged.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Chhattisgarh certificate. Is it genuine?', a: 'Usually yes. Chhattisgarh certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Chhattisgarh e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Chhattisgarh — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Chhattisgarh certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'goa-edistrict-certificate-signature-verify',
    state: 'Goa',
    portal: 'Goa Online',
    portalNote: 'Goa delivers citizen services through Goa Online rather than a portal branded e-District.',
    certificates: 'income, caste, residence and related certificates',
    localNote: 'Goa is small enough that many applicants still collect paper copies in person. A paper copy cannot be signature-checked; if a college or employer asks you to prove the document, download the signed PDF from the portal instead.',
    points: [
      'A printed Goa certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from Goa Online (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Goa certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Goa is small enough that many applicants still collect paper copies in person. A paper copy cannot be signature-checked; if a college or employer asks you to prove the document, download the signed PDF from the portal instead.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Goa certificate. Is it genuine?', a: 'Usually yes. Goa certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Goa e-District certificate?', a: 'The issuing officer or the state e-governance system behind Goa Online — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Goa certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'gujarat-edistrict-certificate-signature-verify',
    state: 'Gujarat',
    portal: 'Digital Gujarat',
    portalNote: 'Gujarat issues its certificates through Digital Gujarat, the state\'s unified citizen-service portal.',
    certificates: 'income, caste (SC/ST/SEBC), domicile/residence and related certificates',
    localNote: 'Gujarat caste certificates use the SEBC category name for OBC. The category wording does not affect the signature check — the checker reads who signed the file and whether it changed, not which category is printed.',
    points: [
      'A printed Gujarat certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from Digital Gujarat (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Gujarat certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Gujarat caste certificates use the SEBC category name for OBC. The category wording does not affect the signature check — the checker reads who signed the file and whether it changed, not which category is printed.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Gujarat certificate. Is it genuine?', a: 'Usually yes. Gujarat certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Gujarat e-District certificate?', a: 'The issuing officer or the state e-governance system behind Digital Gujarat — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Gujarat certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'haryana-edistrict-certificate-signature-verify',
    state: 'Haryana',
    portal: 'Saral Haryana',
    portalNote: 'Haryana delivers citizen services through Saral Haryana (Antyodaya Saral), its unified service portal, rather than an e-District-branded site.',
    certificates: 'income, caste, domicile/residence (Haryana resident certificate) and related certificates',
    localNote: 'Haryana\'s resident certificate is a frequent upload in state job forms with tight size caps. Compressing the signed PDF to fit the cap breaks its signature — upload a verified display copy or scan for the form, and keep the signed original untouched.',
    points: [
      'A printed Haryana certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from Saral Haryana (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Haryana certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Haryana\'s resident certificate is a frequent upload in state job forms with tight size caps. Compressing the signed PDF to fit the cap breaks its signature — upload a verified display copy or scan for the form, and keep the signed original untouched.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Haryana certificate. Is it genuine?', a: 'Usually yes. Haryana certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Haryana e-District certificate?', a: 'The issuing officer or the state e-governance system behind Saral Haryana — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Haryana certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'himachal-pradesh-edistrict-certificate-signature-verify',
    state: 'Himachal Pradesh',
    portal: 'e-District Himachal Pradesh',
    portalNote: 'Himachal Pradesh runs district certificate services under the e-District name.',
    certificates: 'income, caste, domicile/residence (bonafide Himachali) and related certificates',
    localNote: 'The bonafide Himachali certificate is the domicile-equivalent document most often asked for. Its signed PDF verifies the same way as any e-District file: signer chain to a CCA root, bytes unchanged.',
    points: [
      'A printed Himachal Pradesh certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Himachal Pradesh (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Himachal Pradesh certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'The bonafide Himachali certificate is the domicile-equivalent document most often asked for. Its signed PDF verifies the same way as any e-District file: signer chain to a CCA root, bytes unchanged.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Himachal Pradesh certificate. Is it genuine?', a: 'Usually yes. Himachal Pradesh certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Himachal Pradesh e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Himachal Pradesh — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Himachal Pradesh certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'jharkhand-edistrict-certificate-signature-verify',
    state: 'Jharkhand',
    portal: 'JharSeva (ServicePlus)',
    portalNote: 'Jharkhand issues certificates through JharSeva, built on the ServicePlus framework.',
    certificates: 'income, caste and residence certificates',
    localNote: 'Jharkhand residence certificates distinguish local-resident categories, and the exact wording matters for state jobs. Signature verification proves the file is the one the state issued — it does not judge which category you were granted.',
    points: [
      'A printed Jharkhand certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from JharSeva (ServicePlus) (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Jharkhand certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Jharkhand residence certificates distinguish local-resident categories, and the exact wording matters for state jobs. Signature verification proves the file is the one the state issued — it does not judge which category you were granted.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Jharkhand certificate. Is it genuine?', a: 'Usually yes. Jharkhand certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Jharkhand e-District certificate?', a: 'The issuing officer or the state e-governance system behind JharSeva (ServicePlus) — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Jharkhand certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'karnataka-edistrict-certificate-signature-verify',
    state: 'Karnataka',
    portal: 'Seva Sindhu / Nadakacheri',
    portalNote: 'Karnataka delivers services through Seva Sindhu, with revenue certificates handled through the Nadakacheri system.',
    certificates: 'income, caste and residence certificates',
    localNote: 'A Karnataka certificate may name Nadakacheri or the tahsildar\'s office as issuer rather than Seva Sindhu. Both are normal; the portal you applied on and the officer who signed are often different names on the same genuine file.',
    points: [
      'A printed Karnataka certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from Seva Sindhu / Nadakacheri (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Karnataka certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'A Karnataka certificate may name Nadakacheri or the tahsildar\'s office as issuer rather than Seva Sindhu. Both are normal; the portal you applied on and the officer who signed are often different names on the same genuine file.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Karnataka certificate. Is it genuine?', a: 'Usually yes. Karnataka certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Karnataka e-District certificate?', a: 'The issuing officer or the state e-governance system behind Seva Sindhu / Nadakacheri — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Karnataka certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'kerala-edistrict-certificate-signature-verify',
    state: 'Kerala',
    portal: 'e-District Kerala',
    portalNote: 'Kerala runs one of the oldest e-District systems, issuing certificates through district administration.',
    certificates: 'income, caste/community, nativity/residence and related certificates',
    localNote: 'Kerala community and nativity certificates are common uploads for admissions. The signed PDF from e-District is the original — a scanned printout loses the signature entirely, however clean the scan.',
    points: [
      'A printed Kerala certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Kerala (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Kerala certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Kerala community and nativity certificates are common uploads for admissions. The signed PDF from e-District is the original — a scanned printout loses the signature entirely, however clean the scan.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Kerala certificate. Is it genuine?', a: 'Usually yes. Kerala certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Kerala e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Kerala — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Kerala certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'madhya-pradesh-edistrict-certificate-signature-verify',
    state: 'Madhya Pradesh',
    portal: 'MP e-District (Lok Seva)',
    portalNote: 'Madhya Pradesh issues certificates through its e-District / Lok Seva system.',
    certificates: 'income, caste and domicile/residence (mool niwas) certificates',
    localNote: 'The mool niwas is Madhya Pradesh\'s domicile document. If a form rejects it for Adobe\'s yellow question mark, that is Adobe missing the CCA India root, not a defect in the certificate.',
    points: [
      'A printed Madhya Pradesh certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from MP e-District (Lok Seva) (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Madhya Pradesh certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'The mool niwas is Madhya Pradesh\'s domicile document. If a form rejects it for Adobe\'s yellow question mark, that is Adobe missing the CCA India root, not a defect in the certificate.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Madhya Pradesh certificate. Is it genuine?', a: 'Usually yes. Madhya Pradesh certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Madhya Pradesh e-District certificate?', a: 'The issuing officer or the state e-governance system behind MP e-District (Lok Seva) — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Madhya Pradesh certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'maharashtra-edistrict-certificate-signature-verify',
    state: 'Maharashtra',
    portal: 'Aaple Sarkar',
    portalNote: 'Maharashtra delivers citizen services through Aaple Sarkar, its unified portal, rather than an e-District-branded site.',
    certificates: 'income, caste, domicile/residence and related certificates',
    localNote: 'Maharashtra caste certificates often need a separate caste validity certificate for jobs and admissions. Each is its own signed document — verify each file separately; a pass on one says nothing about the other.',
    points: [
      'A printed Maharashtra certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from Aaple Sarkar (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Maharashtra certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Maharashtra caste certificates often need a separate caste validity certificate for jobs and admissions. Each is its own signed document — verify each file separately; a pass on one says nothing about the other.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Maharashtra certificate. Is it genuine?', a: 'Usually yes. Maharashtra certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Maharashtra e-District certificate?', a: 'The issuing officer or the state e-governance system behind Aaple Sarkar — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Maharashtra certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'manipur-edistrict-certificate-signature-verify',
    state: 'Manipur',
    portal: 'Manipur Unified Service Portal / e-District Manipur',
    portalNote: 'Manipur delivers district services through its unified service portal and e-District system.',
    certificates: 'income, caste/tribe, domicile/residence and related certificates',
    localNote: 'Where a service starts offline at the district office, insist on the downloadable signed PDF as your record. Paper alone cannot be checked later when an institution asks for proof.',
    points: [
      'A printed Manipur certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from Manipur Unified Service Portal / e-District Manipur (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Manipur certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Where a service starts offline at the district office, insist on the downloadable signed PDF as your record. Paper alone cannot be checked later when an institution asks for proof.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Manipur certificate. Is it genuine?', a: 'Usually yes. Manipur certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Manipur e-District certificate?', a: 'The issuing officer or the state e-governance system behind Manipur Unified Service Portal / e-District Manipur — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Manipur certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'meghalaya-edistrict-certificate-signature-verify',
    state: 'Meghalaya',
    portal: 'e-District Meghalaya',
    portalNote: 'Meghalaya runs district services through e-District Meghalaya, and its certificates are digitally signed and verifiable online.',
    certificates: 'income, caste/tribe, domicile/residence and related certificates',
    localNote: 'Meghalaya itself states its e-District certificates are digitally signed — so a copy with no signature at all is a scan or printout, and you should re-download the signed original from the portal.',
    points: [
      'A printed Meghalaya certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Meghalaya (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Meghalaya certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Meghalaya itself states its e-District certificates are digitally signed — so a copy with no signature at all is a scan or printout, and you should re-download the signed original from the portal.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Meghalaya certificate. Is it genuine?', a: 'Usually yes. Meghalaya certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Meghalaya e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Meghalaya — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Meghalaya certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'mizoram-edistrict-certificate-signature-verify',
    state: 'Mizoram',
    portal: 'e-District Mizoram',
    portalNote: 'Mizoram runs district certificate services under the e-District name.',
    certificates: 'income, caste/tribe, domicile/residence and related certificates',
    localNote: 'Tribal certificates are among the most frequently verified documents from the North-East in central admissions. Keep the signed PDF exactly as issued; cropping it to the card area breaks the signature.',
    points: [
      'A printed Mizoram certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Mizoram (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Mizoram certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Tribal certificates are among the most frequently verified documents from the North-East in central admissions. Keep the signed PDF exactly as issued; cropping it to the card area breaks the signature.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Mizoram certificate. Is it genuine?', a: 'Usually yes. Mizoram certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Mizoram e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Mizoram — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Mizoram certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'nagaland-edistrict-certificate-signature-verify',
    state: 'Nagaland',
    portal: 'e-District Nagaland',
    portalNote: 'Nagaland runs district certificate services under the e-District name.',
    certificates: 'income, caste/tribe, domicile/residence (indigenous inhabitant) and related certificates',
    localNote: 'Nagaland\'s indigenous inhabitant certificate is its domicile-equivalent. The signature check proves the file is unaltered since signing — eligibility for the category is the issuing authority\'s call, not the checker\'s.',
    points: [
      'A printed Nagaland certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Nagaland (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Nagaland certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Nagaland\'s indigenous inhabitant certificate is its domicile-equivalent. The signature check proves the file is unaltered since signing — eligibility for the category is the issuing authority\'s call, not the checker\'s.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Nagaland certificate. Is it genuine?', a: 'Usually yes. Nagaland certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Nagaland e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Nagaland — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Nagaland certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'odisha-edistrict-certificate-signature-verify',
    state: 'Odisha',
    portal: 'e-District Odisha',
    portalNote: 'Odisha issues district certificates through e-District Odisha.',
    certificates: 'income, caste and residence certificates',
    localNote: 'Odisha residence and caste certificates are routine uploads in state recruitment. If the form\'s size cap is smaller than the signed file, compress a verified display copy — never the signed original.',
    points: [
      'A printed Odisha certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Odisha (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Odisha certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Odisha residence and caste certificates are routine uploads in state recruitment. If the form\'s size cap is smaller than the signed file, compress a verified display copy — never the signed original.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Odisha certificate. Is it genuine?', a: 'Usually yes. Odisha certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Odisha e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Odisha — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Odisha certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'punjab-edistrict-certificate-signature-verify',
    state: 'Punjab',
    portal: 'Punjab e-Services (e-District Punjab)',
    portalNote: 'Punjab delivers certificates through its e-Services / e-District system.',
    certificates: 'income, caste and residence certificates',
    localNote: 'Punjab certificates are often first seen as printouts from a Sewa Kendra. The printout carries no verifiable signature; the signed PDF behind it does, so download and keep that file.',
    points: [
      'A printed Punjab certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from Punjab e-Services (e-District Punjab) (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Punjab certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Punjab certificates are often first seen as printouts from a Sewa Kendra. The printout carries no verifiable signature; the signed PDF behind it does, so download and keep that file.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Punjab certificate. Is it genuine?', a: 'Usually yes. Punjab certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Punjab e-District certificate?', a: 'The issuing officer or the state e-governance system behind Punjab e-Services (e-District Punjab) — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Punjab certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'rajasthan-edistrict-certificate-signature-verify',
    state: 'Rajasthan',
    portal: 'e-Mitra / Rajasthan SSO',
    portalNote: 'Rajasthan delivers citizen services through e-Mitra kiosks and the Rajasthan SSO portal, rather than an e-District-branded site.',
    certificates: 'income, caste (SC/ST/OBC/MBC) and domicile/residence (mool niwas) certificates',
    localNote: 'Rajasthan adds an MBC category alongside OBC. Category wording never affects signature verification — only the signer chain and unchanged bytes do.',
    points: [
      'A printed Rajasthan certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-Mitra / Rajasthan SSO (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Rajasthan certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Rajasthan adds an MBC category alongside OBC. Category wording never affects signature verification — only the signer chain and unchanged bytes do.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Rajasthan certificate. Is it genuine?', a: 'Usually yes. Rajasthan certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Rajasthan e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-Mitra / Rajasthan SSO — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Rajasthan certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'sikkim-edistrict-certificate-signature-verify',
    state: 'Sikkim',
    portal: 'e-District Sikkim',
    portalNote: 'Sikkim runs district certificate services under the e-District name.',
    certificates: 'income, caste/tribe, domicile/residence and related certificates',
    localNote: 'In a small state, certificates are still frequently handled on paper. When an institution outside Sikkim asks for proof, the signed PDF is what can actually be verified — paper cannot.',
    points: [
      'A printed Sikkim certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Sikkim (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Sikkim certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'In a small state, certificates are still frequently handled on paper. When an institution outside Sikkim asks for proof, the signed PDF is what can actually be verified — paper cannot.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Sikkim certificate. Is it genuine?', a: 'Usually yes. Sikkim certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Sikkim e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Sikkim — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Sikkim certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'tamil-nadu-edistrict-certificate-signature-verify',
    state: 'Tamil Nadu',
    portal: 'e-Sevai (TN e-District)',
    portalNote: 'Tamil Nadu delivers certificates through e-Sevai centres and its e-District system, run with TNeGA.',
    certificates: 'income, community (caste), nativity/residence and related certificates',
    localNote: 'Tamil Nadu calls its domicile document a nativity certificate and its caste document a community certificate. Different names, same signature chain — both verify as signed e-District files.',
    points: [
      'A printed Tamil Nadu certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-Sevai (TN e-District) (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Tamil Nadu certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Tamil Nadu calls its domicile document a nativity certificate and its caste document a community certificate. Different names, same signature chain — both verify as signed e-District files.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Tamil Nadu certificate. Is it genuine?', a: 'Usually yes. Tamil Nadu certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Tamil Nadu e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-Sevai (TN e-District) — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Tamil Nadu certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'telangana-edistrict-certificate-signature-verify',
    state: 'Telangana',
    portal: 'MeeSeva Telangana',
    portalNote: 'Telangana issues most revenue certificates through MeeSeva, its citizen-service portal and kiosk network.',
    certificates: 'income, caste (SC/ST/BC), residence and related revenue certificates',
    localNote: 'MeeSeva is also Andhra Pradesh\'s portal name. Check the state and signing authority on the certificate itself before submitting it to a Telangana form — the two states\' documents are not interchangeable.',
    points: [
      'A printed Telangana certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from MeeSeva Telangana (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Telangana certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'MeeSeva is also Andhra Pradesh\'s portal name. Check the state and signing authority on the certificate itself before submitting it to a Telangana form — the two states\' documents are not interchangeable.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Telangana certificate. Is it genuine?', a: 'Usually yes. Telangana certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Telangana e-District certificate?', a: 'The issuing officer or the state e-governance system behind MeeSeva Telangana — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Telangana certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'tripura-edistrict-certificate-signature-verify',
    state: 'Tripura',
    portal: 'e-District Tripura',
    portalNote: 'Tripura runs district services through the e-District Tripura portal.',
    certificates: 'income, caste/tribe (including ST), marriage, survival and related certificates',
    localNote: 'Tripura\'s portal lists certificates such as marriage and survival certificates alongside income and ST certificates. Each signed PDF verifies independently — a pass on one document never covers another.',
    points: [
      'A printed Tripura certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Tripura (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Tripura certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Tripura\'s portal lists certificates such as marriage and survival certificates alongside income and ST certificates. Each signed PDF verifies independently — a pass on one document never covers another.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Tripura certificate. Is it genuine?', a: 'Usually yes. Tripura certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Tripura e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Tripura — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Tripura certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'uttar-pradesh-edistrict-certificate-signature-verify',
    state: 'Uttar Pradesh',
    portal: 'e-District Uttar Pradesh',
    portalNote: 'Uttar Pradesh runs one of India\'s largest e-District systems, issuing certificates at tehsil level.',
    certificates: 'income, caste and domicile/residence (niwas) certificates',
    localNote: 'UP certificates are among the most forged documents in admissions, which is exactly why the signature matters: a genuine e-District PDF passes integrity and chain checks, while a typed imitation has no valid signature at all.',
    points: [
      'A printed Uttar Pradesh certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Uttar Pradesh (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Uttar Pradesh certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'UP certificates are among the most forged documents in admissions, which is exactly why the signature matters: a genuine e-District PDF passes integrity and chain checks, while a typed imitation has no valid signature at all.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Uttar Pradesh certificate. Is it genuine?', a: 'Usually yes. Uttar Pradesh certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Uttar Pradesh e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Uttar Pradesh — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Uttar Pradesh certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'uttarakhand-edistrict-certificate-signature-verify',
    state: 'Uttarakhand',
    portal: 'Apuni Sarkar / e-District Uttarakhand',
    portalNote: 'Uttarakhand delivers citizen services through Apuni Sarkar and its e-District system.',
    certificates: 'income, caste and domicile/residence (mool niwas / sthai niwas) certificates',
    localNote: 'Uttarakhand distinguishes permanent-residence documents by name, and forms can be strict about which one they want. Verification proves the file is genuine; choosing the right certificate type is still on you.',
    points: [
      'A printed Uttarakhand certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from Apuni Sarkar / e-District Uttarakhand (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Uttarakhand certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Uttarakhand distinguishes permanent-residence documents by name, and forms can be strict about which one they want. Verification proves the file is genuine; choosing the right certificate type is still on you.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Uttarakhand certificate. Is it genuine?', a: 'Usually yes. Uttarakhand certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Uttarakhand e-District certificate?', a: 'The issuing officer or the state e-governance system behind Apuni Sarkar / e-District Uttarakhand — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Uttarakhand certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'west-bengal-edistrict-certificate-signature-verify',
    state: 'West Bengal',
    portal: 'e-District West Bengal',
    portalNote: 'West Bengal issues district certificates through e-District West Bengal.',
    certificates: 'income, caste and domicile/residence certificates',
    localNote: 'West Bengal caste certificates are heavily used in state admissions and jobs. Keep the signed original from the portal — screenshots from a phone gallery cannot be verified by anyone.',
    points: [
      'A printed West Bengal certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District West Bengal (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed West Bengal certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'West Bengal caste certificates are heavily used in state admissions and jobs. Keep the signed original from the portal — screenshots from a phone gallery cannot be verified by anyone.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my West Bengal certificate. Is it genuine?', a: 'Usually yes. West Bengal certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a West Bengal e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District West Bengal — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my West Bengal certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'andaman-and-nicobar-islands-edistrict-certificate-signature-verify',
    state: 'Andaman and Nicobar Islands',
    portal: 'e-District Andaman and Nicobar Islands',
    portalNote: 'The Andaman and Nicobar Islands administration delivers district services under the e-District name.',
    certificates: 'income, caste/tribe, domicile/residence and related certificates',
    localNote: 'Island certificates are often presented to mainland institutions that have never seen one. A verified display copy with the tick, signer and date drawn on the page answers their questions without Adobe trust settings.',
    points: [
      'A printed Andaman and Nicobar Islands certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Andaman and Nicobar Islands (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Andaman and Nicobar Islands certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Island certificates are often presented to mainland institutions that have never seen one. A verified display copy with the tick, signer and date drawn on the page answers their questions without Adobe trust settings.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Andaman and Nicobar Islands certificate. Is it genuine?', a: 'Usually yes. Andaman and Nicobar Islands certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Andaman and Nicobar Islands e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Andaman and Nicobar Islands — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Andaman and Nicobar Islands certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'chandigarh-edistrict-certificate-signature-verify',
    state: 'Chandigarh',
    portal: 'e-District Chandigarh',
    portalNote: 'Chandigarh delivers citizen services through its e-District / Sampark system.',
    certificates: 'income, caste, residence and related certificates',
    localNote: 'As a union territory administered by the Centre, Chandigarh\'s certificates chain to the same CCA India roots as state documents — Adobe abstains on them for the same reason.',
    points: [
      'A printed Chandigarh certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Chandigarh (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Chandigarh certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'As a union territory administered by the Centre, Chandigarh\'s certificates chain to the same CCA India roots as state documents — Adobe abstains on them for the same reason.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Chandigarh certificate. Is it genuine?', a: 'Usually yes. Chandigarh certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Chandigarh e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Chandigarh — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Chandigarh certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'dadra-and-nagar-haveli-and-daman-and-diu-edistrict-certificate-signature-verify',
    state: 'Dadra and Nagar Haveli and Daman and Diu',
    portal: 'e-District DNH and DD',
    portalNote: 'The Dadra and Nagar Haveli and Daman and Diu administration delivers district services under the e-District name.',
    certificates: 'income, caste/tribe, domicile/residence and related certificates',
    localNote: 'This UT was formed by merging two territories, and older certificates may carry the earlier administration\'s name. An older signer name does not make a file fake — the chain and signing date decide.',
    points: [
      'A printed Dadra and Nagar Haveli and Daman and Diu certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District DNH and DD (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Dadra and Nagar Haveli and Daman and Diu certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'This UT was formed by merging two territories, and older certificates may carry the earlier administration\'s name. An older signer name does not make a file fake — the chain and signing date decide.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Dadra and Nagar Haveli and Daman and Diu certificate. Is it genuine?', a: 'Usually yes. Dadra and Nagar Haveli and Daman and Diu certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Dadra and Nagar Haveli and Daman and Diu e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District DNH and DD — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Dadra and Nagar Haveli and Daman and Diu certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'delhi-edistrict-certificate-signature-verify',
    state: 'Delhi',
    portal: 'e-District Delhi',
    portalNote: 'Delhi issues its certificates through e-District Delhi, run by the Government of NCT of Delhi.',
    certificates: 'income, caste (SC/ST/OBC), domicile/residence and related certificates',
    localNote: 'Delhi caste certificates are a frequent point of dispute in admissions because category lists differ by state. The signature proves Delhi issued the file unchanged; it does not settle which list another institution applies.',
    points: [
      'A printed Delhi certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Delhi (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Delhi certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Delhi caste certificates are a frequent point of dispute in admissions because category lists differ by state. The signature proves Delhi issued the file unchanged; it does not settle which list another institution applies.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Delhi certificate. Is it genuine?', a: 'Usually yes. Delhi certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Delhi e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Delhi — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Delhi certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'jammu-and-kashmir-edistrict-certificate-signature-verify',
    state: 'Jammu and Kashmir',
    portal: 'J&K e-Services (ServicePlus)',
    portalNote: 'Jammu and Kashmir delivers citizen services through its e-Services portal on the ServicePlus framework.',
    certificates: 'domicile, income, caste/category and related certificates',
    localNote: 'J&K domicile certificates are a post-2020 document and are asked for constantly in local recruitment. Verify the signed PDF before uploading it anywhere — and never compress the signed original to fit a form cap.',
    points: [
      'A printed Jammu and Kashmir certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from J&K e-Services (ServicePlus) (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Jammu and Kashmir certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'J&K domicile certificates are a post-2020 document and are asked for constantly in local recruitment. Verify the signed PDF before uploading it anywhere — and never compress the signed original to fit a form cap.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Jammu and Kashmir certificate. Is it genuine?', a: 'Usually yes. Jammu and Kashmir certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Jammu and Kashmir e-District certificate?', a: 'The issuing officer or the state e-governance system behind J&K e-Services (ServicePlus) — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Jammu and Kashmir certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'ladakh-edistrict-certificate-signature-verify',
    state: 'Ladakh',
    portal: 'e-District Ladakh',
    portalNote: 'Ladakh\'s administration delivers district services under the e-District name.',
    certificates: 'domicile/residence, income, caste/tribe and related certificates',
    localNote: 'Ladakh became a separate union territory in 2019, so older documents may name the erstwhile J&K administration. That alone is not a forgery sign — check the chain and the signing date.',
    points: [
      'A printed Ladakh certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Ladakh (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Ladakh certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Ladakh became a separate union territory in 2019, so older documents may name the erstwhile J&K administration. That alone is not a forgery sign — check the chain and the signing date.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Ladakh certificate. Is it genuine?', a: 'Usually yes. Ladakh certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Ladakh e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Ladakh — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Ladakh certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'lakshadweep-edistrict-certificate-signature-verify',
    state: 'Lakshadweep',
    portal: 'e-District Lakshadweep',
    portalNote: 'The Lakshadweep administration delivers district services under the e-District name.',
    certificates: 'income, caste/tribe, domicile/residence and related certificates',
    localNote: 'Lakshadweep certificates presented on the mainland often meet readers who cannot judge them by sight. The signature check replaces sight judgement with the signer chain and unchanged bytes.',
    points: [
      'A printed Lakshadweep certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Lakshadweep (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Lakshadweep certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Lakshadweep certificates presented on the mainland often meet readers who cannot judge them by sight. The signature check replaces sight judgement with the signer chain and unchanged bytes.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Lakshadweep certificate. Is it genuine?', a: 'Usually yes. Lakshadweep certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Lakshadweep e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Lakshadweep — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Lakshadweep certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
  {
    slug: 'puducherry-edistrict-certificate-signature-verify',
    state: 'Puducherry',
    portal: 'e-District Puducherry',
    portalNote: 'Puducherry delivers district services under the e-District name.',
    certificates: 'income, caste, residence/nativity and related certificates',
    localNote: 'Puducherry\'s enclaves sit inside Tamil Nadu, Andhra Pradesh and Kerala, and its certificates are sometimes confused with those states\'. The signing authority on the file settles which government issued it.',
    points: [
      'A printed Puducherry certificate, a scan, or a phone photo of one has no signature left to check. Only the original PDF downloaded from e-District Puducherry (or issued into DigiLocker) can be verified — if an institution asks for proof, send that file, not a picture of the paper.',
      'Compressing, merging, cropping or unlocking a signed Puducherry certificate rewrites its bytes and voids the signature, even when the page looks identical afterwards. Meet a form\'s size cap with a verified display copy or an unsigned scan, and keep the signed original untouched.',
      'Puducherry\'s enclaves sit inside Tamil Nadu, Andhra Pradesh and Kerala, and its certificates are sometimes confused with those states\'. The signing authority on the file settles which government issued it.',
    ],
    faqs: [
      { q: 'Adobe says “Validity Unknown” on my Puducherry certificate. Is it genuine?', a: 'Usually yes. Puducherry certificates are signed under the CCA India trust chain, which Adobe does not ship, so Adobe abstains instead of approving. Run the original file through the checker: integrity, chain to a CCA root, no changes after signing, and validity on the signing date are the real answer.' },
      { q: 'Who signs a Puducherry e-District certificate?', a: 'The issuing officer or the state e-governance system behind e-District Puducherry — the signer name varies by district and certificate type, which is normal. What must not vary is the chain: it has to end at a CCA India root, and the file must be unchanged since signing.' },
      { q: 'Can I upload my Puducherry certificate to a form with a size cap?', a: 'Upload the signed original exactly as issued if it fits. If it does not, verify it first and compress the verified display copy under the cap instead — compressing the signed original breaks the signature the form may be relying on.' },
    ],
  },
];
