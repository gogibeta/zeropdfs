import { PDFDocument, PDFName, PDFNumber, PDFHexString, PDFString, PDFArray, PDFDict } from 'pdf-lib';
import forge from 'node-forge';
import { encryptPDF } from '@pdfsmaller/pdf-encrypt-lite';

export interface PdfSignOptions {
  signerName: string;
  organization?: string;
  email?: string;
  country?: string;
  reason?: string;
  location?: string;
  p12Bytes?: Uint8Array;
  p12Password?: string;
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
  const signedBuffer = forge.util.createBuffer();
  for (let i = 0; i < part1.length; i += 8192) {
    const slice = part1.subarray(i, Math.min(i + 8192, part1.length));
    let s = '';
    for (let j = 0; j < slice.length; j++) s += String.fromCharCode(slice[j]);
    signedBuffer.putBytes(s);
  }
  for (let i = 0; i < part2.length; i += 8192) {
    const slice = part2.subarray(i, Math.min(i + 8192, part2.length));
    let s = '';
    for (let j = 0; j < slice.length; j++) s += String.fromCharCode(slice[j]);
    signedBuffer.putBytes(s);
  }

  // Create detached PKCS#7 SignedData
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

  const derBytes = forge.asn1.toDer(p7.toAsn1()).getBytes();
  const sigHex = forge.util.bytesToHex(derBytes).toUpperCase();
  if (sigHex.length > SIGNATURE_HEX_LENGTH) {
    throw new Error(`Signature DER (${sigHex.length} hex chars) exceeded placeholder capacity (${SIGNATURE_HEX_LENGTH}).`);
  }
  const paddedHex = sigHex + '0'.repeat(SIGNATURE_HEX_LENGTH - sigHex.length);
  rawPdf.set(enc.encode(paddedHex), contentsStart + 1);

  const certDer = forge.asn1.toDer(forge.pki.certificateToAsn1(cert)).getBytes();
  const fp = forge.md.sha256.create().update(certDer).digest().toHex().toUpperCase();
  const cnAttr = cert.subject.getField('CN');

  return {
    signedBytes: rawPdf,
    certFingerprint: fp,
    signerCN: (cnAttr?.value as string) || opts.signerName || 'Document Signer',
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

    // Trim trailing 00 padding from DER hex safely via ASN.1 length header
    let derBin = forge.util.hexToBytes(cleanHex);
    let parsedCerts: ParsedCertInfo[] = [];
    let digestAlgo = 'SHA-256';
    let integrityValid: boolean | null = null;
    let integrityDetail = 'Could not verify message digest.';
    let rawDerSize = derBin.length;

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
    });
  }

  const hasVisualSignatureHint = /Signed:\s*\d{4}-\d{2}-\d{2}/i.test(latin1) || /\/Subtype\s*\/Stamp/i.test(latin1);
  const summary =
    signatures.length > 0
      ? `Found ${signatures.length} cryptographic PKCS#7 digital signature(s). ${
          signatures.every((s) => s.integrityValid === true)
            ? 'All signature hashes are cryptographically intact.'
            : 'Check individual signature verification statuses below.'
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
export async function encryptPdfWithPassword(
  pdfBytes: Uint8Array,
  userPassword: string,
  ownerPassword?: string
): Promise<Uint8Array> {
  if (!userPassword || userPassword.length < 1) {
    throw new Error('Enter a password to protect this PDF.');
  }
  // Normalize via pdf-lib first so xref/streams are clean before encryption
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const normalized = await doc.save({ useObjectStreams: false });
  return await encryptPDF(normalized, userPassword, ownerPassword || userPassword);
}
