import { PDFDocument, PDFName, PDFNumber, PDFHexString, PDFString, PDFArray, PDFDict } from 'pdf-lib';
import forge from 'node-forge';
import { encryptPDF } from '@pdfsmaller/pdf-encrypt-lite';
import { verifyCcaChain } from './ccaTrust';

export interface PdfSignOptions {
  signerName: string;
  organization?: string;
  email?: string;
  country?: string;
  reason?: string;
  location?: string;
  p12Bytes?: Uint8Array;
  p12Password?: string;
  /** Persistent self-signed identity (from getOrCreateSigningIdentity) —
   *  used instead of generating a fresh cert per signing. Ignored when a
   *  .p12 is supplied. */
  identity?: StoredSigningIdentity;
  /** Optional widget rect on the target page (0-based pageIndex) */
  pageIndex?: number;
  rect?: [number, number, number, number];
}

export interface ParsedCertInfo {
  commonName: string;
  organization: string;
  organizationalUnit: string;
  country: string;
  email: string;
  issuerCN: string;
  issuerOrg: string;
  serialNumber: string;
  validFrom: string;
  validTo: string;
  isExpired: boolean;
  isSelfSigned: boolean;
  keyBits: number;
  fingerprintSha256: string;
}

export interface ParsedPdfSignature {
  index: number;
  name: string;
  reason: string;
  location: string;
  contactInfo: string;
  filter: string;
  subFilter: string;
  signingTime: string;
  byteRange: [number, number, number, number];
  coversWholeDocument: boolean;
  digestAlgorithm: string;
  integrityValid: boolean | null;
  integrityDetail: string;
  certificates: ParsedCertInfo[];
  rawDerSize: number;
  /** Chain-of-trust verdict against the CCA India roots (src/lib/ccaTrust.ts).
   *  null = could not be checked (unparseable signature bytes, or a stale
   *  signature dictionary from a file rewritten after signing). */
  chainTrusted: boolean | null;
  chainRoot: string;
  chainDetail: string;
}

export interface PdfSignatureReport {
  hasCryptographicSignature: boolean;
  signatures: ParsedPdfSignature[];
  hasVisualSignatureHint: boolean;
  fileSize: number;
  summary: string;
}

const BYTE_RANGE_PLACEHOLDER = '**********';
const SIGNATURE_HEX_LENGTH = 16384; // 8,192 bytes DER capacity (plenty for RSA-2048 + cert chain)

function formatPdfDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    'D:' +
    d.getUTCFullYear() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    'Z'
  );
}

function parsePdfDate(raw: string): string {
  const m = raw.match(/D:(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/);
  if (!m) return raw;
  return `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}:${m[6]} UTC`;
}

/** The signing time as a real Date (for checking certificate validity AT SIGNING
 *  TIME — a certificate that has since expired still validates a document signed
 *  while it was valid). Returns null when the /M date is missing or malformed. */
function parsePdfDateToDate(raw: string): Date | null {
  const m = raw.match(/D:(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6])));
  return Number.isNaN(d.getTime()) ? null : d;
}

function generateSelfSignedCert(opts: PdfSignOptions) {
  const keys = forge.pki.rsa.generateKeyPair(2048);
  const cert = forge.pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.serialNumber = forge.util.bytesToHex(forge.random.getBytesSync(12));
  const now = new Date();
  cert.validity.notBefore = new Date(now.getTime() - 60_000);
  cert.validity.notAfter = new Date(now.getTime() + 3 * 365 * 24 * 3600 * 1000);

  const attrs: forge.pki.CertificateField[] = [
    { name: 'commonName', value: (opts.signerName || 'Document Signer').slice(0, 64) },
    { name: 'organizationName', value: (opts.organization || 'Self-Signed Digital ID').slice(0, 64) },
    { name: 'countryName', value: ((opts.country || 'US').toUpperCase().replace(/[^A-Z]/g, '') || 'US').slice(0, 2) },
  ];
  if (opts.email?.trim()) {
    attrs.push({ name: 'emailAddress', value: opts.email.trim().slice(0, 64) });
  }
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.setExtensions([
    { name: 'basicConstraints', cA: false },
    { name: 'keyUsage', digitalSignature: true, nonRepudiation: true },
    { name: 'extKeyUsage', emailProtection: true, clientAuth: true },
  ]);
  cert.sign(keys.privateKey, forge.md.sha256.create());
  return { cert, privateKey: keys.privateKey, extraCerts: [] as forge.pki.Certificate[] };
}

function loadP12(p12Bytes: Uint8Array, password: string) {
  let bin = '';
  for (let i = 0; i < p12Bytes.length; i++) bin += String.fromCharCode(p12Bytes[i]);
  const asn1 = forge.asn1.fromDer(bin);
  const p12 = forge.pkcs12.pkcs12FromAsn1(asn1, false, password || '');

  const certBags = p12.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag] || [];
  const keyBags =
    p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[forge.pki.oids.pkcs8ShroudedKeyBag] ||
    p12.getBags({ bagType: forge.pki.oids.keyBag })[forge.pki.oids.keyBag] ||
    [];

  if (!keyBags.length || !keyBags[0].key) throw new Error('No private key found inside .p12/.pfx certificate.');
  if (!certBags.length || !certBags[0].cert) throw new Error('No X.509 certificate found inside .p12/.pfx file.');

  const privateKey = keyBags[0].key as forge.pki.rsa.PrivateKey;
  const certs = certBags.map((b) => b.cert!).filter(Boolean);
  return { cert: certs[0], privateKey, extraCerts: certs.slice(1) };
}

function indexOfSubarray(haystack: Uint8Array, needle: Uint8Array, start = 0): number {
  outer: for (let i = start; i <= haystack.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) continue outer;
    }
    return i;
  }
  return -1;
}

// ---- Persistent signing identity ----
// A fresh self-signed certificate on every signing is why Adobe shows "?"
// for our signatures AND why trusting it once never sticks: the next file
// carries a different cert. One identity per browser (private key + cert in
// localStorage, never uploaded) means the user can trust it once in Adobe
// and every later file ticks green. A .p12 always wins over the identity.
export interface StoredSigningIdentity {
  privateKeyPem: string;
  certPem: string;
  createdAt: string;
  commonName: string;
}

const IDENTITY_STORAGE_KEY = 'zeropdf.signingIdentity.v1';

export function getStoredSigningIdentity(): StoredSigningIdentity | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(IDENTITY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSigningIdentity;
    if (!parsed.privateKeyPem || !parsed.certPem) return null;
    // Validate that both PEMs parse before trusting the stored identity.
    forge.pki.privateKeyFromPem(parsed.privateKeyPem);
    forge.pki.certificateFromPem(parsed.certPem);
    return parsed;
  } catch {
    return null;
  }
}

export function createStoredSigningIdentity(opts: PdfSignOptions): StoredSigningIdentity {
  const { cert, privateKey } = generateSelfSignedCert(opts);
  const identity: StoredSigningIdentity = {
    privateKeyPem: forge.pki.privateKeyToPem(privateKey),
    certPem: forge.pki.certificateToPem(cert),
    createdAt: new Date().toISOString(),
    commonName: (opts.signerName || 'Document Signer').slice(0, 64),
  };
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(IDENTITY_STORAGE_KEY, JSON.stringify(identity));
  } catch { /* private mode — identity just won't persist */ }
  return identity;
}

export function getOrCreateSigningIdentity(opts: PdfSignOptions): StoredSigningIdentity {
  return getStoredSigningIdentity() || createStoredSigningIdentity(opts);
}

export function loadStoredIdentity(identity: StoredSigningIdentity): { cert: forge.pki.Certificate; privateKey: forge.pki.rsa.PrivateKey } {
  return {
    cert: forge.pki.certificateFromPem(identity.certPem),
    privateKey: forge.pki.privateKeyFromPem(identity.privateKeyPem) as forge.pki.rsa.PrivateKey,
  };
}

/** DER bytes of the stored certificate — downloadable as a .cer so the
 *  user can add it to Adobe's Trusted Identities once. */
export function storedIdentityCertDer(identity: StoredSigningIdentity): Uint8Array {
  const cert = forge.pki.certificateFromPem(identity.certPem);
  const der = forge.asn1.toDer(forge.pki.certificateToAsn1(cert)).getBytes();
  const out = new Uint8Array(der.length);
  for (let i = 0; i < der.length; i++) out[i] = der.charCodeAt(i);
  return out;
}

/** Build a detached PKCS#7 SignedData over the given content segments
 *  (hashed in order) and return the DER as an UPPERCASE hex string. Shared
 *  by the full-rewrite signer and the incremental signer. */
function createDetachedP7Hex(
  segments: Uint8Array[],
  cert: forge.pki.Certificate,
  privateKey: forge.pki.rsa.PrivateKey,
  extraCerts: forge.pki.Certificate[],
  now: Date,
): string {
  const signedBuffer = forge.util.createBuffer();
  for (const seg of segments) {
    for (let i = 0; i < seg.length; i += 8192) {
      const slice = seg.subarray(i, Math.min(i + 8192, seg.length));
      let s = '';
      for (let j = 0; j < slice.length; j++) s += String.fromCharCode(slice[j]);
      signedBuffer.putBytes(s);
    }
  }
  const p7 = forge.pkcs7.createSignedData();
  p7.content = signedBuffer;
  p7.addCertificate(cert);
  for (const ec of extraCerts) p7.addCertificate(ec);
  p7.addSigner({
    key: privateKey,
    certificate: cert,
    digestAlgorithm: forge.pki.oids.sha256,
    authenticatedAttributes: [
      { type: forge.pki.oids.contentType, value: forge.pki.oids.data },
      { type: forge.pki.oids.messageDigest },
      { type: forge.pki.oids.signingTime, value: now as any },
    ],
  });
  p7.sign({ detached: true });
  return forge.util.bytesToHex(forge.asn1.toDer(p7.toAsn1()).getBytes()).toUpperCase();
}

function certFingerprint(cert: forge.pki.Certificate): string {
  const certDer = forge.asn1.toDer(forge.pki.certificateToAsn1(cert)).getBytes();
  return forge.md.sha256.create().update(certDer).digest().toHex().toUpperCase();
}

function bytesToLatin1(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 16384) {
    const slice = bytes.subarray(i, Math.min(i + 16384, bytes.length));
    let chunk = '';
    for (let j = 0; j < slice.length; j++) chunk += String.fromCharCode(slice[j]);
    s += chunk;
  }
  return s;
}

function escapePdfLiteral(s: string): string {
  return s.replace(/[^\x20-\x7E]/g, '?').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/**
 * Embeds a real ISO 32000-1 / Adobe.PPKLite PKCS#7 detached cryptographic digital signature
 * into a PDF document. Compatible with Adobe Acrobat, IT-Tools PDF Signature Checker, and pdfsig.
 */
export async function signPdfCryptographically(
  pdfBytes: Uint8Array,
  opts: PdfSignOptions
): Promise<{ signedBytes: Uint8Array; certFingerprint: string; signerCN: string }> {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const pages = doc.getPages();
  const targetIdx = Math.max(0, Math.min(pages.length - 1, opts.pageIndex ?? pages.length - 1));
  const page = pages[targetIdx];

  const { cert, privateKey, extraCerts } = opts.p12Bytes
    ? loadP12(opts.p12Bytes, opts.p12Password || '')
    : opts.identity
      ? { ...loadStoredIdentity(opts.identity), extraCerts: [] as forge.pki.Certificate[] }
      : generateSelfSignedCert(opts);

  const now = new Date();
  const byteRange = PDFArray.withContext(doc.context);
  byteRange.push(PDFNumber.of(0));
  byteRange.push(PDFName.of(BYTE_RANGE_PLACEHOLDER));
  byteRange.push(PDFName.of(BYTE_RANGE_PLACEHOLDER));
  byteRange.push(PDFName.of(BYTE_RANGE_PLACEHOLDER));

  const sigDictObj: Record<string, any> = {
    Type: PDFName.of('Sig'),
    Filter: PDFName.of('Adobe.PPKLite'),
    SubFilter: PDFName.of('adbe.pkcs7.detached'),
    ByteRange: byteRange,
    Contents: PDFHexString.of('0'.repeat(SIGNATURE_HEX_LENGTH)),
    Name: PDFString.of(opts.signerName || 'Document Signer'),
    Reason: PDFString.of(opts.reason || 'Digitally signed'),
    Location: PDFString.of(opts.location || 'Browser Local Signing'),
    M: PDFString.of(formatPdfDate(now)),
  };
  if (opts.email?.trim()) {
    sigDictObj.ContactInfo = PDFString.of(opts.email.trim());
  }

  const signatureDict = doc.context.obj(sigDictObj);
  const signatureDictRef = doc.context.register(signatureDict);

  const rect = opts.rect || [0, 0, 0, 0];
  const widgetDict = doc.context.obj({
    Type: PDFName.of('Annot'),
    Subtype: PDFName.of('Widget'),
    FT: PDFName.of('Sig'),
    Rect: rect,
    V: signatureDictRef,
    T: PDFString.of(`Signature_${Date.now().toString(36)}`),
    F: PDFNumber.of(4),
    P: page.ref,
  });
  const widgetRef = doc.context.register(widgetDict);

  // Attach widget to target page's Annots
  const existingAnnots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
  if (existingAnnots) {
    existingAnnots.push(widgetRef);
  } else {
    page.node.set(PDFName.of('Annots'), doc.context.obj([widgetRef]));
  }

  // Attach widget to Catalog AcroForm with SigFlags = 3 (SignaturesExist | AppendOnly)
  const existingForm = doc.catalog.lookupMaybe(PDFName.of('AcroForm'), PDFDict);
  if (existingForm) {
    const fields = existingForm.lookupMaybe(PDFName.of('Fields'), PDFArray);
    if (fields) fields.push(widgetRef);
    else existingForm.set(PDFName.of('Fields'), doc.context.obj([widgetRef]));
    existingForm.set(PDFName.of('SigFlags'), PDFNumber.of(3));
  } else {
    const acroForm = doc.context.obj({
      Fields: [widgetRef],
      SigFlags: PDFNumber.of(3),
    });
    doc.catalog.set(PDFName.of('AcroForm'), doc.context.register(acroForm));
  }

  // Must save with useObjectStreams: false so /ByteRange and /Contents are plain ASCII bytes
  const rawPdf = new Uint8Array(await doc.save({ useObjectStreams: false }));
  const enc = new TextEncoder();

  // Locate placeholder /ByteRange and /Contents
  const placeholderNeedle = enc.encode(`/${BYTE_RANGE_PLACEHOLDER}`);
  const firstPh = indexOfSubarray(rawPdf, placeholderNeedle);
  if (firstPh < 0) throw new Error('Failed to locate PDF signature ByteRange placeholder.');

  // Find exact start of "[ 0 /********** /********** /********** ]"
  let brStart = firstPh;
  while (brStart > 0 && rawPdf[brStart] !== 0x5b /* '[' */) brStart--;
  let brEnd = firstPh;
  while (brEnd < rawPdf.length && rawPdf[brEnd] !== 0x5d /* ']' */) brEnd++;
  brEnd++; // include ']'

  // Find <0000...0000> right after ByteRange
  const zerosNeedle = enc.encode('<' + '0'.repeat(64));
  const contentsStart = indexOfSubarray(rawPdf, zerosNeedle, brEnd);
  if (contentsStart < 0) throw new Error('Failed to locate PDF signature Contents placeholder.');
  const contentsEnd = contentsStart + 1 + SIGNATURE_HEX_LENGTH + 1; // '<' + hex + '>'

  const byteRangeValues: [number, number, number, number] = [
    0,
    contentsStart,
    contentsEnd,
    rawPdf.length - contentsEnd,
  ];
  const actualByteRangeStr = `[${byteRangeValues.join(' ')}]`;
  const origLen = brEnd - brStart;
  if (actualByteRangeStr.length > origLen) {
    throw new Error('Actual ByteRange string exceeded placeholder length.');
  }
  const paddedByteRange = actualByteRangeStr + ' '.repeat(origLen - actualByteRangeStr.length);
  rawPdf.set(enc.encode(paddedByteRange), brStart);

  // Build signed payload = rawPdf[0..contentsStart] + rawPdf[contentsEnd..end]
  const part1 = rawPdf.subarray(0, contentsStart);
  const part2 = rawPdf.subarray(contentsEnd);

  // Create detached PKCS#7 SignedData
  const sigHex = createDetachedP7Hex([part1, part2], cert, privateKey, extraCerts, now);
  if (sigHex.length > SIGNATURE_HEX_LENGTH) {
    throw new Error(`Signature DER (${sigHex.length} hex chars) exceeded placeholder capacity (${SIGNATURE_HEX_LENGTH}).`);
  }
  const paddedHex = sigHex + '0'.repeat(SIGNATURE_HEX_LENGTH - sigHex.length);
  rawPdf.set(enc.encode(paddedHex), contentsStart + 1);

  const fp = certFingerprint(cert);
  const cnAttr = cert.subject.getField('CN');

  return {
    signedBytes: rawPdf,
    certFingerprint: fp,
    signerCN: (cnAttr?.value as string) || opts.signerName || 'Document Signer',
  };
}

// ---- Incremental signing (append-only) ----

export interface IncrementalSignOptions extends PdfSignOptions {
  /** Decoded signature image for the widget appearance (from the drawn /
   *  typed / photo PNG). Without it the appearance is text-only. */
  appearanceImage?: { width: number; height: number; rgba: Uint8Array };
}

export interface IncrementalSignResult {
  signedBytes: Uint8Array;
  certFingerprint: string;
  signerCN: string;
  /** Signatures that were intact before and are still intact afterwards. */
  preservedSignatures: number;
  totalSignatures: number;
}

function insertBeforeFinalClose(dictText: string, entry: string): string {
  const i = dictText.lastIndexOf('>>');
  if (i < 0) return `${dictText} ${entry}`;
  return `${dictText.slice(0, i)}${entry} ${dictText.slice(i)}`;
}

/** Replace a direct (inline) dict value `/Key << ... >>` with a replacement
 *  value, honouring nested `<< >>` depth. Used when the catalog carries its
 *  AcroForm inline (iText/JasperReports files do) instead of by reference. */
function replaceDirectDict(dictText: string, key: string, replacement: string): string {
  const keyIdx = dictText.indexOf(`/${key}`);
  if (keyIdx < 0) return dictText;
  let i = keyIdx + key.length + 1;
  while (i < dictText.length && /\s/.test(dictText[i])) i++;
  if (dictText.slice(i, i + 2) !== '<<') return dictText;
  let depth = 0;
  let j = i;
  while (j < dictText.length) {
    if (dictText.slice(j, j + 2) === '<<') { depth++; j += 2; }
    else if (dictText.slice(j, j + 2) === '>>') {
      depth--;
      j += 2;
      if (depth === 0) break;
    } else j++;
  }
  return `${dictText.slice(0, keyIdx)}/${key} ${replacement}${dictText.slice(j)}`;
}

/**
 * Adds a PKCS#7 digital signature to a PDF WITHOUT rewriting it: the new
 * signature dict, widget, appearance and the updated AcroForm/page dicts
 * are APPENDED as an incremental update, with the previous xref chained
 * via /Prev. Every signature that was valid before stays valid — this is
 * how Adobe Acrobat, DocuSign and eMudhra add a second signature to an
 * already-signed file. The full-rewrite signer above destroys earlier
 * signatures (their ByteRange offsets stop matching), so this is the only
 * correct path for already-signed files.
 *
 * The widget gets a real visible appearance (name, date, reason, and the
 * drawn signature image when supplied) via its /AP Form XObject, so no
 * page content stream is ever touched.
 */
export async function signPdfIncrementally(
  pdfBytes: Uint8Array,
  opts: IncrementalSignOptions,
): Promise<IncrementalSignResult> {
  const enc = new TextEncoder();
  const latin1 = bytesToLatin1(pdfBytes);

  // --- 1. Trailer anchors: /Size, /Root, /ID, /Prev ---
  const sxIdx = latin1.lastIndexOf('startxref');
  if (sxIdx < 0) throw new Error('Cannot add a signature incrementally: this PDF has no cross-reference table.');
  const prevXref = parseInt((latin1.slice(sxIdx + 9).match(/\d+/) || [''])[0], 10);
  if (!Number.isFinite(prevXref)) throw new Error('Cannot add a signature incrementally: unreadable startxref.');
  const trailerIdx = latin1.lastIndexOf('trailer', sxIdx);
  if (trailerIdx < 0) throw new Error('Cannot add a signature incrementally: no trailer found.');
  const trailerText = latin1.slice(trailerIdx, sxIdx);
  if (/\/Encrypt\b/.test(trailerText)) throw new Error('Cannot add a signature incrementally to an encrypted PDF — remove the password first.');
  const sizeM = trailerText.match(/\/Size\s+(\d+)/);
  const rootM = trailerText.match(/\/Root\s+(\d+)\s+(\d+)\s+R/);
  const idM = trailerText.match(/\/ID\s*\[\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*\]/);
  if (!sizeM || !rootM) throw new Error('Cannot add a signature incrementally: trailer is missing /Size or /Root.');
  const oldSize = parseInt(sizeM[1], 10);
  const rootRef = `${rootM[1]} ${rootM[2]} R`;

  // --- 2. Read-only structure via pdf-lib (the file is never re-saved) ---
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const pages = doc.getPages();
  const targetIdx = Math.max(0, Math.min(pages.length - 1, opts.pageIndex ?? pages.length - 1));
  const page = pages[targetIdx];
  const pageObjNum = page.ref.objectNumber;
  const pageRef = page.ref.toString();
  const acroRaw: any = doc.catalog.get(PDFName.of('AcroForm'));
  if (!acroRaw) {
    throw new Error('Cannot add a signature incrementally: this PDF has no AcroForm to extend.');
  }
  // iText/JasperReports files (like the eMudhra original) carry the AcroForm
  // as a DIRECT dict inside the catalog — no object number to reuse. Then
  // the AcroForm becomes a new object and the catalog gets a new version
  // pointing at it; otherwise the AcroForm keeps its number with new bytes.
  const acroIsIndirect = typeof acroRaw.objectNumber === 'number';
  const acro = acroIsIndirect ? doc.context.lookup(acroRaw) : acroRaw;
  const acroObjNum = acroIsIndirect ? (acroRaw.objectNumber as number) : -1;
  const rootObjNum = parseInt(rootM[1], 10);
  const catalogText = doc.catalog.toString();
  const acroText = acro.toString();
  const pageText = page.node.toString();
  const fieldsArr = (acro as PDFDict).lookupMaybe(PDFName.of('Fields'), PDFArray);
  const annotsArr = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);

  const existing = inspectPdfSignatures(pdfBytes);
  const preservedBefore = existing.signatures.filter((s) => s.integrityValid === true).length;

  // --- 3. Certificate / key ---
  const { cert, privateKey, extraCerts } = opts.p12Bytes
    ? loadP12(opts.p12Bytes, opts.p12Password || '')
    : opts.identity
      ? { ...loadStoredIdentity(opts.identity), extraCerts: [] as forge.pki.Certificate[] }
      : generateSelfSignedCert(opts);
  const now = new Date();
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const dateStr = `${now.getUTCFullYear()}-${pad2(now.getUTCMonth() + 1)}-${pad2(now.getUTCDate())} ${pad2(now.getUTCHours())}:${pad2(now.getUTCMinutes())} UTC`;

  // --- 4. Object numbers: changed objects keep theirs, new ones start at /Size ---
  let nextObj = oldSize;
  const sigObjNum = nextObj++;
  const widgetObjNum = nextObj++;
  const apObjNum = nextObj++;
  const hasImage = !!opts.appearanceImage;
  const imgObjNum = hasImage ? nextObj++ : -1;
  const maskObjNum = hasImage ? nextObj++ : -1;
  const newAcroObjNum = acroIsIndirect ? -1 : nextObj++;
  const newSize = nextObj;
  const widgetRefStr = `${widgetObjNum} 0 R`;

  // --- 5. Appearance (Form XObject): name, date, reason, drawn image ---
  const boxW = 200;
  const boxH = hasImage ? 78 : 60;
  const rect: [number, number, number, number] = opts.rect || [36, 36, 36 + boxW, 36 + boxH];
  const name = escapePdfLiteral(opts.signerName || 'Document Signer').slice(0, 40);
  const reason = escapePdfLiteral(opts.reason || 'Digitally signed').slice(0, 44);
  const apLines: string[] = ['q', '1 1 1 rg', `0 0 ${boxW} ${boxH} re f`, '0.55 0.55 0.55 RG 0.5 w', `0 0 ${boxW} ${boxH} re S`];
  if (hasImage) {
    const img = opts.appearanceImage!;
    const maxW = boxW - 16;
    const maxH = 34;
    const scale = Math.min(maxW / img.width, maxH / img.height, 1);
    const dw = Math.max(1, Math.round(img.width * scale));
    const dh = Math.max(1, Math.round(img.height * scale));
    const dx = Math.round((boxW - dw) / 2);
    const dy = boxH - 8 - dh;
    apLines.push(`q ${dw} 0 0 ${dh} ${dx} ${dy} cm /Im0 Do Q`);
    apLines.push(`BT /F2 10 Tf 0.13 0.13 0.13 rg 8 ${dy - 12} Td (${name}) Tj ET`);
    apLines.push(`BT /F1 8 Tf 0.4 0.4 0.4 rg 8 ${dy - 24} Td (${escapePdfLiteral(dateStr)}) Tj ET`);
  } else {
    apLines.push(`BT /F2 11 Tf 0.13 0.13 0.13 rg 8 45 Td (${name}) Tj ET`);
    apLines.push(`BT /F1 8 Tf 0.4 0.4 0.4 rg 8 31 Td (Digitally signed) Tj ET`);
    apLines.push(`BT /F1 8 Tf 0.4 0.4 0.4 rg 8 19 Td (${escapePdfLiteral(dateStr)}) Tj ET`);
    apLines.push(`BT /F1 7 Tf 0.4 0.4 0.4 rg 8 8 Td (${reason}) Tj ET`);
  }
  apLines.push('Q');
  const apContent = enc.encode(apLines.join('\n'));

  // Image XObject (raw RGB + alpha mask) when a drawn signature is supplied.
  let imgRgb: Uint8Array | null = null;
  let imgAlpha: Uint8Array | null = null;
  if (hasImage) {
    const img = opts.appearanceImage!;
    const n = img.width * img.height;
    imgRgb = new Uint8Array(n * 3);
    imgAlpha = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      imgRgb[i * 3] = img.rgba[i * 4];
      imgRgb[i * 3 + 1] = img.rgba[i * 4 + 1];
      imgRgb[i * 3 + 2] = img.rgba[i * 4 + 2];
      imgAlpha[i] = img.rgba[i * 4 + 3];
    }
  }

  // --- 6. Object texts ---
  const fieldName = `Signature_${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
  const sigDictText =
    `<< /Type /Sig /Filter /Adobe.PPKLite /SubFilter /adbe.pkcs7.detached ` +
    `/ByteRange [0000000000 0000000000 0000000000 0000000000] ` +
    `/Contents <${'0'.repeat(SIGNATURE_HEX_LENGTH)}> ` +
    `/M (${formatPdfDate(now)}) /Name (${name}) /Reason (${reason}) ` +
    `/Location (${escapePdfLiteral(opts.location || 'Local Browser')})` +
    `${opts.email?.trim() ? ` /ContactInfo (${escapePdfLiteral(opts.email.trim())})` : ''} >>`;
  const widgetText =
    `<< /Type /Annot /Subtype /Widget /FT /Sig /Rect [${rect[0]} ${rect[1]} ${rect[2]} ${rect[3]}] ` +
    `/V ${sigObjNum} 0 R /T (${fieldName}) /F 4 /P ${pageRef} /AP << /N ${apObjNum} 0 R >> >>`;
  const apText =
    `<< /Type /XObject /Subtype /Form /BBox [0 0 ${boxW} ${boxH}] ` +
    `/Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> ` +
    `/F2 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >> >>` +
    `${hasImage ? ` /XObject << /Im0 ${imgObjNum} 0 R >>` : ''} >> /Length ${apContent.length} >>`;

  let newAcroText: string;
  if (fieldsArr) {
    const cur = fieldsArr.toString().trim().replace(/\]$/, ` ${widgetRefStr} ]`);
    newAcroText = acroText.replace(/\/Fields\s*(\[[^\]]*\]|\d+\s+\d+\s+R)/, `/Fields ${cur}`);
  } else {
    newAcroText = insertBeforeFinalClose(acroText, `/Fields [${widgetRefStr}]`);
  }
  newAcroText = /\/SigFlags\s+\d+/.test(newAcroText)
    ? newAcroText.replace(/\/SigFlags\s+\d+/, '/SigFlags 3')
    : insertBeforeFinalClose(newAcroText, '/SigFlags 3');

  let newPageText: string;
  if (annotsArr) {
    const cur = annotsArr.toString().trim().replace(/\]$/, ` ${widgetRefStr} ]`);
    newPageText = pageText.replace(/\/Annots\s*(\[[^\]]*\]|\d+\s+\d+\s+R)/, `/Annots ${cur}`);
  } else {
    newPageText = insertBeforeFinalClose(pageText, `/Annots [${widgetRefStr}]`);
  }

  // --- 7. Assemble the appended section (offsets are tracked exactly) ---
  interface AppendedObj { num: number; bytes: Uint8Array }
  const objs: AppendedObj[] = [];
  const objText = (num: number, text: string) => enc.encode(`${num} 0 obj\n${text}\nendobj\n`);
  const objStream = (num: number, dict: string, data: Uint8Array) => {
    const head = enc.encode(`${num} 0 obj\n${dict}\nstream\n`);
    const tail = enc.encode(`\nendstream\nendobj\n`);
    const out = new Uint8Array(head.length + data.length + tail.length);
    out.set(head, 0);
    out.set(data, head.length);
    out.set(tail, head.length + data.length);
    return out;
  };
  objs.push({ num: pageObjNum, bytes: objText(pageObjNum, newPageText) });
  if (acroIsIndirect) {
    objs.push({ num: acroObjNum, bytes: objText(acroObjNum, newAcroText) });
  } else {
    // Direct AcroForm: new object for it + new catalog version pointing at it.
    objs.push({ num: newAcroObjNum, bytes: objText(newAcroObjNum, newAcroText) });
    const newCatalogText = replaceDirectDict(catalogText, 'AcroForm', `${newAcroObjNum} 0 R`);
    objs.push({ num: rootObjNum, bytes: objText(rootObjNum, newCatalogText) });
  }
  objs.push({ num: sigObjNum, bytes: objText(sigObjNum, sigDictText) });
  objs.push({ num: widgetObjNum, bytes: objText(widgetObjNum, widgetText) });
  objs.push({ num: apObjNum, bytes: objStream(apObjNum, apText, apContent) });
  if (hasImage && imgRgb && imgAlpha) {
    const img = opts.appearanceImage!;
    objs.push({
      num: imgObjNum,
      bytes: objStream(imgObjNum,
        `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /SMask ${maskObjNum} 0 R /Length ${imgRgb.length} >>`,
        imgRgb),
    });
    objs.push({
      num: maskObjNum,
      bytes: objStream(maskObjNum,
        `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /DeviceGray /BitsPerComponent 8 /Length ${imgAlpha.length} >>`,
        imgAlpha),
    });
  }
  objs.sort((a, b) => a.num - b.num);

  const origLen = pdfBytes.length;
  const parts: Uint8Array[] = [pdfBytes, enc.encode('\n')];
  let cursor = origLen + 1;
  const objOffsets = new Map<number, number>();
  for (const o of objs) {
    objOffsets.set(o.num, cursor);
    parts.push(o.bytes);
    cursor += o.bytes.length;
  }
  const xrefStart = cursor;
  const sortedNums = [...objOffsets.keys()].sort((a, b) => a - b);
  let xrefText = 'xref\n';
  let i = 0;
  while (i < sortedNums.length) {
    let j = i;
    while (j + 1 < sortedNums.length && sortedNums[j + 1] === sortedNums[j] + 1) j++;
    xrefText += `${sortedNums[i]} ${j - i + 1}\n`;
    for (let k = i; k <= j; k++) {
      xrefText += `${String(objOffsets.get(sortedNums[k])).padStart(10, '0')} 00000 n \n`;
    }
    i = j + 1;
  }
  const trailerOut =
    `trailer\n<< /Size ${newSize} /Root ${rootRef} /Prev ${prevXref}` +
    `${idM ? ` /ID [<${idM[1]}> <${idM[2]}>]` : ''} >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  const tailBytes = enc.encode(xrefText + trailerOut);
  parts.push(tailBytes);
  const totalLen = cursor + tailBytes.length;
  const finalBytes = new Uint8Array(totalLen);
  let woff = 0;
  for (const p of parts) { finalBytes.set(p, woff); woff += p.length; }

  // --- 8. ByteRange (fixed-width, so no offset shifts) + PKCS#7 ---
  const sigObjOffset = objOffsets.get(sigObjNum)!;
  const sigHeadLen = enc.encode(`${sigObjNum} 0 obj\n`).length;
  const contentsLocal = sigDictText.indexOf('<' + '0'.repeat(16));
  if (contentsLocal < 0) throw new Error('Incremental signing failed: Contents placeholder lost.');
  const contentsStart = sigObjOffset + sigHeadLen + contentsLocal;
  const contentsEnd = contentsStart + 1 + SIGNATURE_HEX_LENGTH + 1;
  const byteRangeValues: [number, number, number, number] = [0, contentsStart, contentsEnd, totalLen - contentsEnd];
  const brPatch = `[${byteRangeValues.map((v) => String(v).padStart(10, '0')).join(' ')}]`;
  const brNeedle = enc.encode('[0000000000 0000000000 0000000000 0000000000]');
  const brPos = indexOfSubarray(finalBytes, brNeedle);
  if (brPos < 0) throw new Error('Incremental signing failed: ByteRange placeholder lost.');
  finalBytes.set(enc.encode(brPatch), brPos);

  const sigHex = createDetachedP7Hex(
    [finalBytes.subarray(0, contentsStart), finalBytes.subarray(contentsEnd)],
    cert, privateKey, extraCerts, now,
  );
  if (sigHex.length > SIGNATURE_HEX_LENGTH) {
    throw new Error(`Signature DER (${sigHex.length} hex chars) exceeded placeholder capacity (${SIGNATURE_HEX_LENGTH}).`);
  }
  finalBytes.set(enc.encode(sigHex + '0'.repeat(SIGNATURE_HEX_LENGTH - sigHex.length)), contentsStart + 1);

  const cnAttr = cert.subject.getField('CN');
  return {
    signedBytes: finalBytes,
    certFingerprint: certFingerprint(cert),
    signerCN: (cnAttr?.value as string) || opts.signerName || 'Document Signer',
    preservedSignatures: preservedBefore,
    totalSignatures: preservedBefore + 1,
  };
}

function getAttr(entity: forge.pki.CertificateField[], shortName: string): string {
  const f = entity.find((a) => a.shortName === shortName || a.name === shortName);
  return f ? String(f.value || '') : '';
}

function extractDictString(dictSlice: string, key: string): string {
  const m = dictSlice.match(new RegExp(`/${key}\\s*\\(([^)]*)\\)`));
  if (m) return m[1].replace(/\\([()\\])/g, '$1');
  const h = dictSlice.match(new RegExp(`/${key}\\s*<([0-9A-Fa-f]+)>`));
  if (h) {
    try {
      const hex = h[1];
      let out = '';
      for (let i = 0; i < hex.length; i += 2) {
        const code = parseInt(hex.slice(i, i + 2), 16);
        if (code >= 32 && code < 127) out += String.fromCharCode(code);
      }
      return out;
    } catch {}
  }
  const n = dictSlice.match(new RegExp(`/${key}\\s*/([^\\s/<>\\[\\]()]+)`));
  return n ? n[1] : '';
}

function computeForgeDigest(algoName: string, pdfBytes: Uint8Array, br: [number, number, number, number]): string {
  const md =
    algoName === 'SHA-512' ? forge.md.sha512.create()
    : algoName === 'SHA-384' ? forge.md.sha384.create()
    : algoName === 'SHA-1' ? forge.md.sha1.create()
    : forge.md.sha256.create();

  const feed = (start: number, len: number) => {
    const end = Math.min(pdfBytes.length, start + len);
    for (let i = start; i < end; i += 8192) {
      const slice = pdfBytes.subarray(i, Math.min(i + 8192, end));
      let s = '';
      for (let j = 0; j < slice.length; j++) s += String.fromCharCode(slice[j]);
      md.update(s);
    }
  };
  feed(br[0], br[1]);
  feed(br[2], br[3]);
  return md.digest().toHex().toLowerCase();
}

const OID_TO_HASH: Record<string, string> = {
  '2.16.840.1.101.3.4.2.1': 'SHA-256',
  '2.16.840.1.101.3.4.2.2': 'SHA-384',
  '2.16.840.1.101.3.4.2.3': 'SHA-512',
  '1.3.14.3.2.26': 'SHA-1',
};

/**
 * Inspects & cryptographically verifies all PKCS#7 / CMS digital signatures in a PDF file.
 * Compatible with signatures created by Adobe Acrobat, DocuSign, eMudhra/DSC, IT-Tools, and ZeroPDFs.
 */
export function inspectPdfSignatures(pdfBytes: Uint8Array): PdfSignatureReport {
  // Decode Latin-1 view for ASCII PDF structure scanning (1:1 byte offset preservation!)
  let latin1 = '';
  for (let i = 0; i < pdfBytes.length; i += 16384) {
    const slice = pdfBytes.subarray(i, Math.min(i + 16384, pdfBytes.length));
    let chunk = '';
    for (let j = 0; j < slice.length; j++) chunk += String.fromCharCode(slice[j]);
    latin1 += chunk;
  }

  const signatures: ParsedPdfSignature[] = [];
  const brRegex = /\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/g;
  let match: RegExpExecArray | null;
  let idx = 0;
  // ByteRange positions of signatures that parsed successfully — used below
  // to tell a live signature apart from a stale signature dictionary.
  const parsedByteRangeIndexes: number[] = [];

  while ((match = brRegex.exec(latin1)) !== null) {
    const br: [number, number, number, number] = [
      Number(match[1]),
      Number(match[2]),
      Number(match[3]),
      Number(match[4]),
    ];
    // Bounds check
    if (br[1] <= 0 || br[2] <= br[1] || br[2] + br[3] > pdfBytes.length) continue;

    // Extract /Contents <hex> located between br[1] and br[2]
    const hexSlice = latin1.slice(br[1], br[2]).trim();
    const cleanHex = hexSlice.replace(/^</, '').replace(/>$/, '').replace(/\s+/g, '');
    if (!cleanHex || cleanHex.length < 32 || !/^[0-9A-Fa-f]+$/.test(cleanHex)) continue;

    // Surrounding dictionary text for /Name, /Reason, /Location, /SubFilter, /M
    const ctxStart = Math.max(0, match.index - 600);
    const ctxEnd = Math.min(latin1.length, br[1]);
    const dictBefore = latin1.slice(ctxStart, ctxEnd);
    const dictAfter = latin1.slice(br[2], Math.min(latin1.length, br[2] + 600));
    const dictCtx = dictBefore + '\n' + dictAfter;

    const name = extractDictString(dictCtx, 'Name');
    const reason = extractDictString(dictCtx, 'Reason');
    const location = extractDictString(dictCtx, 'Location');
    const contactInfo = extractDictString(dictCtx, 'ContactInfo');
    const filter = extractDictString(dictCtx, 'Filter') || 'Adobe.PPKLite';
    const subFilter = extractDictString(dictCtx, 'SubFilter') || 'adbe.pkcs7.detached';
    const rawM = extractDictString(dictCtx, 'M');
    const signingTime = rawM ? parsePdfDate(rawM) : '';
    const signingDate = rawM ? parsePdfDateToDate(rawM) : null;

    // Trim trailing 00 padding from DER hex safely via ASN.1 length header
    let derBin = forge.util.hexToBytes(cleanHex);
    let parsedCerts: ParsedCertInfo[] = [];
    let digestAlgo = 'SHA-256';
    let integrityValid: boolean | null = null;
    let integrityDetail = 'Could not verify message digest.';
    let rawDerSize = derBin.length;
    // Chain-of-trust verdict vs the CCA India roots (null = could not be checked).
    let chainTrusted: boolean | null = null;
    let chainRoot = '';
    let chainDetail = 'Chain could not be checked.';

    try {
      // Trim trailing 0x00 PDF padding using the top-level ASN.1 DER TLV length header
      let trimmedDer = derBin;
      if (derBin.length > 4 && derBin.charCodeAt(0) === 0x30) {
        const lenByte = derBin.charCodeAt(1);
        let totalLen = derBin.length;
        if (lenByte < 0x80) {
          totalLen = 2 + lenByte;
        } else {
          const numLenBytes = lenByte & 0x7f;
          if (numLenBytes >= 1 && numLenBytes <= 4 && derBin.length >= 2 + numLenBytes) {
            let contentLen = 0;
            for (let k = 0; k < numLenBytes; k++) {
              contentLen = (contentLen << 8) | derBin.charCodeAt(2 + k);
            }
            totalLen = 2 + numLenBytes + contentLen;
          }
        }
        if (totalLen > 4 && totalLen <= derBin.length) {
          trimmedDer = derBin.slice(0, totalLen);
        }
      }
      const asn1 = forge.asn1.fromDer(forge.util.createBuffer(trimmedDer));
      rawDerSize = forge.asn1.toDer(asn1).length();
      const p7: any = forge.pkcs7.messageFromAsn1(asn1);

      const now = Date.now();
      const certs: forge.pki.Certificate[] = p7.certificates || [];

      // Chain of trust against the CCA India roots — checked at SIGNING TIME,
      // so a certificate that has since expired still validates a document
      // signed while it was valid. This is the check that separates a genuine
      // Indian government signature from a self-signed one (which Adobe shows
      // as "Validity Unknown" for exactly this reason).
      try {
        const chain = verifyCcaChain(certs, signingDate);
        chainTrusted = chain.trusted;
        chainRoot = chain.rootName;
        chainDetail = chain.detail;
      } catch (chainErr: any) {
        chainTrusted = null;
        chainDetail = `Chain check failed unexpectedly: ${chainErr?.message || 'unknown error'}`;
      }

      parsedCerts = certs.map((c) => {
        const sub = c.subject.attributes;
        const iss = c.issuer.attributes;
        const certDer = forge.asn1.toDer(forge.pki.certificateToAsn1(c)).getBytes();
        const fp = forge.md.sha256.create().update(certDer).digest().toHex().toUpperCase();
        const pub: any = c.publicKey;
        const keyBits = pub?.n ? pub.n.bitLength() : 0;
        const isSelfSigned = getAttr(sub, 'CN') === getAttr(iss, 'CN') && getAttr(sub, 'O') === getAttr(iss, 'O');
        return {
          commonName: getAttr(sub, 'CN') || '(Unnamed)',
          organization: getAttr(sub, 'O') || '—',
          organizationalUnit: getAttr(sub, 'OU') || '—',
          country: getAttr(sub, 'C') || '—',
          email: getAttr(sub, 'E') || getAttr(sub, 'emailAddress') || '—',
          issuerCN: getAttr(iss, 'CN') || '(Unknown Issuer)',
          issuerOrg: getAttr(iss, 'O') || '—',
          serialNumber: c.serialNumber || '—',
          validFrom: c.validity.notBefore.toISOString().slice(0, 10),
          validTo: c.validity.notAfter.toISOString().slice(0, 10),
          isExpired: c.validity.notAfter.getTime() < now,
          isSelfSigned,
          keyBits,
          fingerprintSha256: fp,
        };
      });

      // Extract digestAlgorithm + messageDigest from rawCaptured signerInfos
      const rawCapture = p7.rawCapture;
      if (rawCapture?.digestAlgorithm) {
        const oid = forge.asn1.derToOid(rawCapture.digestAlgorithm);
        if (OID_TO_HASH[oid]) digestAlgo = OID_TO_HASH[oid];
      }

      // Extract authenticatedAttributes messageDigest (OID 1.2.840.113549.1.9.4)
      let embeddedDigestHex = '';
      const attrs = rawCapture?.authenticatedAttributes || [];
      for (const attr of attrs) {
        if (attr?.value?.[0]?.value) {
          const oid = forge.asn1.derToOid(attr.value[0].value);
          if (oid === forge.pki.oids.messageDigest) {
            const valNode = attr.value[1]?.value?.[0];
            if (valNode && typeof valNode.value === 'string') {
              embeddedDigestHex = forge.util.bytesToHex(valNode.value).toLowerCase();
            }
          }
        }
      }

      if (embeddedDigestHex) {
        if (embeddedDigestHex.length === 40) digestAlgo = 'SHA-1';
        else if (embeddedDigestHex.length === 64) digestAlgo = 'SHA-256';
        else if (embeddedDigestHex.length === 96) digestAlgo = 'SHA-384';
        else if (embeddedDigestHex.length === 128) digestAlgo = 'SHA-512';

        const actualDigest = computeForgeDigest(digestAlgo, pdfBytes, br);
        integrityValid = actualDigest === embeddedDigestHex;
        integrityDetail = integrityValid
          ? `${digestAlgo} ByteRange digest matches the signed PKCS#7 hash — document has NOT been altered since signing.`
          : `${digestAlgo} digest MISMATCH! Expected ${embeddedDigestHex.slice(0, 16)}…, got ${actualDigest.slice(0, 16)}… — PDF was modified after signing.`;
      } else {
        integrityValid = null;
        integrityDetail = 'PKCS#7 certificate bundle parsed, but no detached messageDigest attribute was found.';
      }
    } catch (err: any) {
      integrityValid = false;
      integrityDetail = `PKCS#7 ASN.1 parse error: ${err?.message || 'malformed signature bytes'}`;
      chainTrusted = null;
      chainDetail = 'Chain could not be checked — the signature bytes did not parse.';
    }

    idx++;
    signatures.push({
      index: idx,
      name: name || parsedCerts[0]?.commonName || `Signature #${idx}`,
      reason: reason || '—',
      location: location || '—',
      contactInfo: contactInfo || '—',
      filter,
      subFilter,
      signingTime: signingTime || '—',
      byteRange: br,
      coversWholeDocument: br[0] === 0 && br[2] + br[3] === pdfBytes.length,
      digestAlgorithm: digestAlgo,
      integrityValid,
      integrityDetail,
      certificates: parsedCerts,
      rawDerSize,
      chainTrusted,
      chainRoot,
      chainDetail,
    });
    parsedByteRangeIndexes.push(match.index);
  }

  // Signature dictionaries whose ByteRange no longer matches this file — the
  // file was rewritten after signing (e.g. a full pdf-lib save), so the
  // original signature's offsets are stale and its digest can never verify.
  // Report them as broken instead of silently dropping them, or the checker
  // undercounts signatures on re-signed files.
  const sigDictRe = /\/Type\s*\/Sig\b/g;
  let sigM: RegExpExecArray | null;
  while ((sigM = sigDictRe.exec(latin1)) !== null) {
    const pos = sigM.index;
    const covered = parsedByteRangeIndexes.some((bi) => bi >= pos - 100 && bi <= pos + 3000);
    if (covered) continue;
    const ctxStart = Math.max(0, pos - 200);
    const ctxEnd = Math.min(latin1.length, pos + 1200);
    const dictCtx = latin1.slice(ctxStart, ctxEnd);
    // An unsigned signature field has no /ByteRange — skip it, it is not a
    // broken signature, just an empty field waiting to be signed. (Do NOT
    // test for /Contents here: some signers keep the hex in a separate
    // object, so a real signature dict may carry no /Contents entry itself.)
    if (!/\/ByteRange\s*\[/.test(dictCtx)) continue;
    const brM = dictCtx.match(/\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/);
    const br: [number, number, number, number] = brM
      ? [Number(brM[1]), Number(brM[2]), Number(brM[3]), Number(brM[4])]
      : [0, 0, 0, 0];
    const name = extractDictString(dictCtx, 'Name');
    const reason = extractDictString(dictCtx, 'Reason');
    const location = extractDictString(dictCtx, 'Location');
    const contactInfo = extractDictString(dictCtx, 'ContactInfo');
    const filter = extractDictString(dictCtx, 'Filter') || 'Adobe.PPKLite';
    const subFilter = extractDictString(dictCtx, 'SubFilter') || 'adbe.pkcs7.detached';
    const rawM = extractDictString(dictCtx, 'M');
    const signingTime = rawM ? parsePdfDate(rawM) : '';
    idx++;
    signatures.push({
      index: idx,
      name: name || `Signature #${idx}`,
      reason: reason || '—',
      location: location || '—',
      contactInfo: contactInfo || '—',
      filter,
      subFilter,
      signingTime: signingTime || '—',
      byteRange: br,
      coversWholeDocument: false,
      digestAlgorithm: '—',
      integrityValid: false,
      integrityDetail:
        'Signature dictionary found, but its ByteRange does not match this file — the file was rewritten after it was signed, so this signature can no longer be verified.',
      certificates: [],
      rawDerSize: 0,
      chainTrusted: null,
      chainRoot: '',
      chainDetail: 'Chain cannot be checked — the file was rewritten after it was signed.',
    });
  }

  const hasVisualSignatureHint = /Signed:\s*\d{4}-\d{2}-\d{2}/i.test(latin1) || /\/Subtype\s*\/Stamp/i.test(latin1);
  const trustedCount = signatures.filter((s) => s.chainTrusted === true).length;
  const summary =
    signatures.length > 0
      ? `Found ${signatures.length} cryptographic PKCS#7 digital signature(s). ${
          signatures.every((s) => s.integrityValid === true)
            ? 'All signature hashes are cryptographically intact.'
            : 'Check individual signature verification statuses below.'
        }${
          trustedCount > 0
            ? ` ${trustedCount} signature(s) chain to a CCA India root — trusted for Indian government documents.`
            : signatures.some((s) => s.chainTrusted === false)
              ? ' No signature chains to a CCA India root — Adobe would report this as “Validity Unknown”.'
              : ''
        }`
      : hasVisualSignatureHint
        ? 'No cryptographic PKCS#7 digital signature found (this PDF appears to have only a visual/drawn stamp).'
        : 'No digital signatures found in this PDF.';

  return {
    hasCryptographicSignature: signatures.length > 0,
    signatures,
    hasVisualSignatureHint,
    fileSize: pdfBytes.length,
    summary,
  };
}

/**
 * Encrypts a PDF with a standard PDF user/owner password so Chrome, Adobe Acrobat, Preview,
 * and pdf.js natively prompt for the password on open.
 */
export interface PdfEncryptOptions {
  allowPrinting?: boolean;
  allowModifying?: boolean;
  allowCopying?: boolean;
  allowAnnotating?: boolean;
  allowFillingForms?: boolean;
  allowExtraction?: boolean;
  allowAssembly?: boolean;
  allowHighQualityPrint?: boolean;
}

/** Password-protect a PDF (RC4 128-bit via @pdfsmaller/pdf-encrypt-lite).
 * An EMPTY user password is valid: the file still opens without a prompt
 * but the permission flags are enforced — that is how pdf-restrict works
 * (restrictions only, no open password). */
export async function encryptPdfWithPassword(
  pdfBytes: Uint8Array,
  userPassword: string,
  ownerPassword?: string,
  options?: PdfEncryptOptions
): Promise<Uint8Array> {
  // Normalize via pdf-lib first so xref/streams are clean before encryption
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const normalized = await doc.save({ useObjectStreams: false });
  return await encryptPDF(normalized, userPassword || '', {
    ownerPassword: ownerPassword || userPassword || 'zeropdf-owner',
    allowPrinting: options?.allowPrinting ?? true,
    allowModifying: options?.allowModifying ?? true,
    allowCopying: options?.allowCopying ?? true,
    allowAnnotating: options?.allowAnnotating ?? true,
    allowFillingForms: options?.allowFillingForms ?? true,
    allowExtraction: options?.allowExtraction ?? true,
    allowAssembly: options?.allowAssembly ?? true,
    allowHighQualityPrint: options?.allowHighQualityPrint ?? true,
  });
}
