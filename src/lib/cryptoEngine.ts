import { decodeJwt as joseDecodeJwt, decodeProtectedHeader, SignJWT, jwtVerify } from 'jose';
/** 100% browser-side crypto, hashing, JWT, encoding & magic-bytes file inspector */

export async function shaHex(algorithm: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512', bytes: Uint8Array): Promise<string> {
  if (!['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'].includes(algorithm)) {
    throw new Error(`Unsupported SHA algorithm "${algorithm}".`);
  }
  const exact = bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
    ? (bytes.buffer as ArrayBuffer)
    : bytes.slice().buffer;
  const hashBuffer = await crypto.subtle.digest(algorithm, exact);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** Pure JS RFC 1321 MD5 (no external deps) */
export function md5Hex(bytes: Uint8Array): string {
  const s = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  const K = new Uint32Array(64);
  for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;

  const origBitLen = bytes.length * 8;
  const padLen = (((56 - ((bytes.length + 1) % 64)) + 64) % 64) + 1;
  const buf = new Uint8Array(bytes.length + padLen + 8);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(buf.length - 8, origBitLen >>> 0, true);
  dv.setUint32(buf.length - 4, Math.floor(origBitLen / 0x100000000) >>> 0, true);

  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  const M = new Uint32Array(16);
  for (let off = 0; off < buf.length; off += 64) {
    for (let j = 0; j < 16; j++) M[j] = dv.getUint32(off + j * 4, true);
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F = 0, g = 0;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      F = (F + A + K[i] + M[g]) >>> 0;
      A = D; D = C; C = B;
      B = (B + ((F << s[i]) | (F >>> (32 - s[i])))) >>> 0;
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
  }
  const out = new Uint8Array(16);
  const odv = new DataView(out.buffer);
  odv.setUint32(0, a0, true); odv.setUint32(4, b0, true); odv.setUint32(8, c0, true); odv.setUint32(12, d0, true);
  return Array.from(out).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function cryptoRandomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0 || max > 0x100000000) {
    throw new Error('cryptoRandomInt requires integer 1 <= max <= 2^32');
  }
  if (max === 1) return 0;
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(8);
  while (true) {
    crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length; i++) {
      if (buf[i] < limit) return buf[i] % max;
    }
  }
}

export function generateSecurePassword(length: number, opts: { upper: boolean; lower: boolean; digits: boolean; symbols: boolean }): string {
  const pools: string[] = [];
  if (opts.upper) pools.push('ABCDEFGHJKLMNPQRSTUVWXYZ');
  if (opts.lower) pools.push('abcdefghijkmnopqrstuvwxyz');
  if (opts.digits) pools.push('23456789');
  if (opts.symbols) pools.push('!@#$%^&*()-_=+[]{}');
  if (!pools.length) throw new Error('Select at least one character set (A–Z, a–z, 0–9, or symbols).');
  if (!Number.isInteger(length) || length < 4 || length > 128) throw new Error('Length must be a whole number between 4 and 128.');
  const allChars = pools.join('');
  const chars: string[] = pools.map((pool) => pool[cryptoRandomInt(pool.length)]);
  while (chars.length < length) chars.push(allChars[cryptoRandomInt(allChars.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = cryptoRandomInt(i + 1);
    const tmp = chars[i]; chars[i] = chars[j]; chars[j] = tmp;
  }
  return chars.join('');
}

export function generateNanoId(length = 21): string {
  if (!Number.isInteger(length) || length < 1 || length > 1024) {
    throw new Error('NanoID length must be an integer between 1 and 1024.');
  }
  const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-';
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => alphabet[b & 63]).join('');
}

export function decodeJwt(token: string) {
  const trimmed = (token || '').trim();
  const parts = trimmed.split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1]) {
    throw new Error('Invalid JWT format (expected 3 dot-separated segments: header.payload.signature).');
  }
  const header = decodeProtectedHeader(trimmed);
  const payload = joseDecodeJwt(trimmed);
  const expired = typeof payload.exp === 'number' && Number.isFinite(payload.exp) ? payload.exp * 1000 < Date.now() : null;
  return { header, payload, signature: parts[2] || '', expired };
}

export async function signJwtHs256(payload: Record<string, unknown>, secret: string): Promise<string> {
  const key = new TextEncoder().encode(secret);
  const jwt = new SignJWT(payload as any).setProtectedHeader({ alg: 'HS256', typ: 'JWT' });
  if (payload.iat === undefined) jwt.setIssuedAt();
  return jwt.sign(key);
}

export async function verifyJwtHs256(token: string, secret: string): Promise<{ valid: boolean; header?: Record<string, unknown>; payload?: Record<string, unknown>; error?: string }> {
  try {
    const key = new TextEncoder().encode(secret);
    const { payload, protectedHeader } = await jwtVerify(token.trim(), key, { algorithms: ['HS256', 'HS384', 'HS512'] });
    return { valid: true, header: protectedHeader as Record<string, unknown>, payload: payload as Record<string, unknown> };
  } catch (e: any) {
    return { valid: false, error: e?.message || 'Signature verification failed' };
  }
}

export function detectMagicBytes(bytes: Uint8Array): { type: string; mime: string; hexHeader: string } {
  if (!bytes || bytes.length === 0) return { type: 'Empty File (0 bytes)', mime: 'application/octet-stream', hexHeader: '' };
  const hex = Array.from(bytes.slice(0, 16)).map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
  const starts = (sig: string) => hex.startsWith(sig);
  if (starts('25 50 44 46')) return { type: 'PDF Document', mime: 'application/pdf', hexHeader: hex };
  if (starts('89 50 4E 47 0D 0A 1A 0A')) return { type: 'PNG Image', mime: 'image/png', hexHeader: hex };
  if (starts('FF D8 FF')) return { type: 'JPEG Image', mime: 'image/jpeg', hexHeader: hex };
  if (starts('47 49 46 38 37 61') || starts('47 49 46 38 39 61')) return { type: 'GIF Image', mime: 'image/gif', hexHeader: hex };
  if (bytes.length >= 12 && starts('52 49 46 46') && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return { type: 'WebP Image', mime: 'image/webp', hexHeader: hex };
  if (starts('50 4B 03 04') || starts('50 4B 05 06') || starts('50 4B 07 08')) return { type: 'ZIP / Office (DOCX/XLSX/PPTX/EPUB)', mime: 'application/zip', hexHeader: hex };
  if (starts('1F 8B 08')) return { type: 'GZIP Archive (.gz)', mime: 'application/gzip', hexHeader: hex };
  if (starts('53 51 4C 69 74 65 20 66 6F 72 6D 61 74 20 33 00')) return { type: 'SQLite 3 Database', mime: 'application/vnd.sqlite3', hexHeader: hex };
  if (starts('49 49 2A 00') || starts('4D 4D 00 2A')) return { type: 'TIFF Image', mime: 'image/tiff', hexHeader: hex };
  if (starts('42 4D')) return { type: 'BMP Image', mime: 'image/bmp', hexHeader: hex };
  if (starts('49 44 33') || starts('FF FB') || starts('FF F3') || starts('FF F2')) return { type: 'MP3 Audio', mime: 'audio/mpeg', hexHeader: hex };
  if (bytes.length >= 12 && starts('52 49 46 46') && bytes[8] === 0x57 && bytes[9] === 0x41 && bytes[10] === 0x56 && bytes[11] === 0x45) return { type: 'WAV Audio', mime: 'audio/wav', hexHeader: hex };
  if (starts('00 61 73 6D')) return { type: 'WebAssembly Binary (.wasm)', mime: 'application/wasm', hexHeader: hex };
  // ISO Base Media File Format (ftyp box at offset 4): inspect major & compatible brands
  if (bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    const read4 = (off: number) => String.fromCharCode(bytes[off], bytes[off + 1], bytes[off + 2], bytes[off + 3]);
    const boxSize = ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
    const end = Math.min(bytes.length, boxSize >= 12 ? boxSize : 12);
    const brands: string[] = [read4(8)];
    for (let off = 16; off + 4 <= end; off += 4) brands.push(read4(off));
    const has = (list: string[]) => brands.some((b) => list.includes(b));
    if (has(['avif', 'avis'])) return { type: 'AVIF Image', mime: 'image/avif', hexHeader: hex };
    if (has(['heic', 'heix', 'hevc', 'hevx'])) return { type: 'HEIC Image', mime: 'image/heic', hexHeader: hex };
    if (has(['mif1', 'msf1'])) return { type: 'HEIF Image', mime: 'image/heif', hexHeader: hex };
    if (has(['M4A ', 'M4B '])) return { type: 'M4A Audio', mime: 'audio/mp4', hexHeader: hex };
    if (has(['qt  '])) return { type: 'QuickTime Video', mime: 'video/quicktime', hexHeader: hex };
    if (has(['isom', 'iso2', 'mp41', 'mp42', 'avc1', 'M4V '])) return { type: 'MP4 Video', mime: 'video/mp4', hexHeader: hex };
    return { type: 'ISO Base Media Container', mime: 'application/octet-stream', hexHeader: hex };
  }
  return { type: 'Unknown / Plain Text Binary', mime: 'application/octet-stream', hexHeader: hex };
}

interface Asn1Node {
  tag: number;
  constructed: boolean;
  start: number;
  headerLen: number;
  len: number;
  end: number;
  children?: Asn1Node[];
}

function parseAsn1(buf: Uint8Array, offset = 0, limit = buf.length, depth = 0): Asn1Node | null {
  if (depth > 64 || offset >= limit) return null;
  const tag = buf[offset];
  const constructed = (tag & 0x20) !== 0;
  let pos = offset + 1;
  if (pos >= limit) return null;
  let len = buf[pos++];
  if (len & 0x80) {
    const count = len & 0x7f;
    if (count === 0 || count > 4 || pos + count > limit) return null;
    if (buf[pos] === 0x00) return null; // DER requires minimal length octets (no leading 0x00)
    len = 0;
    for (let i = 0; i < count; i++) len = len * 256 + buf[pos++];
    if (len < 128) return null; // DER requires short form for lengths < 128
  }
  const headerLen = pos - offset;
  const end = pos + len;
  if (len < 0 || end < pos || end > limit) return null;
  const node: Asn1Node = { tag, constructed, start: offset, headerLen, len, end };
  if (constructed) {
    const children: Asn1Node[] = [];
    let c = pos;
    while (c < end) {
      const ch = parseAsn1(buf, c, end, depth + 1);
      if (!ch || ch.end <= c) return null;
      children.push(ch);
      c = ch.end;
    }
    if (c !== end) return null;
    node.children = children;
  }
  return node;
}

function decodeOid(bytes: Uint8Array): string {
  if (!bytes.length) return '';
  const subids: number[] = [];
  let val = 0;
  let inSub = false;
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (!inSub && b === 0x80) return ''; // X.690 non-minimal leading 0x80
    val = val * 128 + (b & 0x7f);
    if (!Number.isSafeInteger(val)) return '';
    inSub = true;
    if ((b & 0x80) === 0) {
      subids.push(val);
      val = 0;
      inSub = false;
    }
  }
  if (inSub || !subids.length) return '';
  const first = subids[0] >= 80 ? [2, subids[0] - 80] : [Math.floor(subids[0] / 40), subids[0] % 40];
  return [...first, ...subids.slice(1)].join('.');
}

const OID_NAMES: Record<string, string> = {
  '2.5.4.3': 'CN',
  '2.5.4.6': 'C',
  '2.5.4.7': 'L',
  '2.5.4.8': 'ST',
  '2.5.4.10': 'O',
  '2.5.4.11': 'OU',
  '1.2.840.113549.1.9.1': 'emailAddress',
  '1.2.840.113549.1.1.1': 'RSA',
  '1.2.840.113549.1.1.5': 'SHA1withRSA',
  '1.2.840.113549.1.1.11': 'SHA256withRSA',
  '1.2.840.113549.1.1.12': 'SHA384withRSA',
  '1.2.840.113549.1.1.13': 'SHA512withRSA',
  '1.2.840.113549.1.1.10': 'RSASSA-PSS',
  '1.2.840.10045.2.1': 'EC Public Key',
  '1.2.840.10045.3.1.7': 'P-256 (prime256v1)',
  '1.3.132.0.34': 'P-384 (secp384r1)',
  '1.3.132.0.35': 'P-521 (secp521r1)',
  '1.2.840.10045.4.3.2': 'ECDSAwithSHA256',
  '1.2.840.10045.4.3.3': 'ECDSAwithSHA384',
  '1.2.840.10045.4.3.4': 'ECDSAwithSHA512',
  '1.3.101.112': 'Ed25519',
  '2.5.29.17': 'subjectAltName',
  '2.5.29.19': 'basicConstraints',
};

function nodeBytes(buf: Uint8Array, n: Asn1Node): Uint8Array {
  return buf.subarray(n.start + n.headerLen, n.end);
}

function decodeText(buf: Uint8Array, n: Asn1Node): string {
  return new TextDecoder('utf-8', { fatal: false }).decode(nodeBytes(buf, n));
}

function decodeTime(buf: Uint8Array, n: Asn1Node): string {
  const s = decodeText(buf, n);
  if (n.tag === 0x17 && s.length >= 12) {
    const yy = parseInt(s.slice(0, 2), 10);
    const year = yy >= 50 ? 1900 + yy : 2000 + yy;
    return `${year}-${s.slice(2, 4)}-${s.slice(4, 6)} ${s.slice(6, 8)}:${s.slice(8, 10)}:${s.slice(10, 12)} UTC`;
  }
  if (n.tag === 0x18 && s.length >= 14) {
    return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)} ${s.slice(8, 10)}:${s.slice(10, 12)}:${s.slice(12, 14)} UTC`;
  }
  return s;
}

function decodeName(buf: Uint8Array, seq: Asn1Node): string {
  const parts: string[] = [];
  for (const rdn of seq.children || []) {
    for (const atv of rdn.children || []) {
      const ch = atv.children || [];
      if (ch.length >= 2 && ch[0].tag === 0x06) {
        const oid = decodeOid(nodeBytes(buf, ch[0]));
        const key = OID_NAMES[oid] || oid;
        parts.push(`${key}=${decodeText(buf, ch[1])}`);
      }
    }
  }
  return parts.join(', ') || '(empty)';
}

function toHexColon(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0').toUpperCase()).join(':');
}

export async function inspectPemCertificate(input: string | Uint8Array): Promise<string> {
  let der: Uint8Array;
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Paste a PEM certificate or upload a .pem / .crt / .der file.');
    const m = trimmed.match(/-----BEGIN [^-]+-----([\s\S]+?)-----END [^-]+-----/);
    const b64 = (m ? m[1] : trimmed).replace(/\s+/g, '');
    let bin: string;
    try {
      bin = atob(b64);
    } catch {
      throw new Error('Invalid Base64 in PEM certificate.');
    }
    der = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) der[i] = bin.charCodeAt(i);
  } else {
    der = input;
  }
  if (!der.length) throw new Error('Certificate input is empty.');
  if (der.length > 1024 * 1024) throw new Error('Certificate exceeds 1 MB safe inspection limit.');

  const sha256 = (await shaHex('SHA-256', der)).toUpperCase().match(/.{1,2}/g)?.join(':') || '';
  const sha1 = (await shaHex('SHA-1', der)).toUpperCase().match(/.{1,2}/g)?.join(':') || '';

  const root = parseAsn1(der);
  if (!root || root.end !== der.length || root.tag !== 0x30 || !root.children || root.children.length < 3) {
    return [
      `DER Size: ${der.length} bytes`,
      `SHA-256 Fingerprint: ${sha256}`,
      `SHA-1 Fingerprint: ${sha1}`,
      'Note: Input is not a standard X.509 Certificate SEQUENCE.',
    ].join('\n');
  }

  const tbs = root.children[0];
  const sigAlgNode = root.children[1];
  const tbsCh = tbs.children || [];
  let idx = 0;
  let version = 'v1';
  if (tbsCh[0] && tbsCh[0].tag === 0xa0) {
    const vNode = tbsCh[0].children?.[0];
    if (vNode) {
      const vBytes = nodeBytes(der, vNode);
      version = `v${(vBytes[0] ?? 0) + 1}`;
    }
    idx = 1;
  }

  const serialNode = tbsCh[idx++];
  idx++; // signature algorithm inside tbs
  const issuerNode = tbsCh[idx++];
  const validityNode = tbsCh[idx++];
  const subjectNode = tbsCh[idx++];
  const spkiNode = tbsCh[idx++];

  const serial = serialNode ? toHexColon(nodeBytes(der, serialNode)) : '(unknown)';
  const issuer = issuerNode ? decodeName(der, issuerNode) : '(unknown)';
  const subject = subjectNode ? decodeName(der, subjectNode) : '(unknown)';
  const notBefore = validityNode?.children?.[0] ? decodeTime(der, validityNode.children[0]) : '(unknown)';
  const notAfter = validityNode?.children?.[1] ? decodeTime(der, validityNode.children[1]) : '(unknown)';

  const sigOid = sigAlgNode.children?.[0]?.tag === 0x06 ? decodeOid(nodeBytes(der, sigAlgNode.children[0])) : '';
  const sigAlg = OID_NAMES[sigOid] || sigOid || '(unknown)';

  let keyAlg = '(unknown)';
  const spkiAlg = spkiNode?.children?.[0];
  if (spkiAlg?.children?.[0]?.tag === 0x06) {
    const kOid = decodeOid(nodeBytes(der, spkiAlg.children[0]));
    const pOid = spkiAlg.children[1]?.tag === 0x06 ? decodeOid(nodeBytes(der, spkiAlg.children[1])) : '';
    keyAlg = (OID_NAMES[kOid] || kOid) + (pOid ? ` (${OID_NAMES[pOid] || pOid})` : '');
  }

  const sans: string[] = [];
  let basicConstraints = 'Not present';
  for (let i = idx; i < tbsCh.length; i++) {
    if (tbsCh[i].tag === 0xa3) {
      const extSeq = tbsCh[i].children?.[0];
      for (const ext of extSeq?.children || []) {
        const ech = ext.children || [];
        if (!ech.length || ech[0].tag !== 0x06) continue;
        const extOid = decodeOid(nodeBytes(der, ech[0]));
        const valOctet = ech[ech.length - 1];
        if (!valOctet || valOctet.tag !== 0x04) continue;
        const inner = parseAsn1(nodeBytes(der, valOctet));
        if (extOid === '2.5.29.17' && inner?.children) {
          const valBuf = nodeBytes(der, valOctet);
          for (const gn of inner.children) {
            if (gn.tag === 0x82) sans.push(`DNS:${decodeText(valBuf, gn)}`);
            else if (gn.tag === 0x81) sans.push(`email:${decodeText(valBuf, gn)}`);
            else if (gn.tag === 0x86) sans.push(`URI:${decodeText(valBuf, gn)}`);
            else if (gn.tag === 0x87) {
              const ip = nodeBytes(valBuf, gn);
              if (ip.length === 4) sans.push(`IP:${Array.from(ip).join('.')}`);
            }
          }
        } else if (extOid === '2.5.29.19' && inner) {
          const valBuf = nodeBytes(der, valOctet);
          const isCa = inner.children?.some((c) => c.tag === 0x01 && nodeBytes(valBuf, c)[0] !== 0);
          basicConstraints = isCa ? 'CA:TRUE' : 'CA:FALSE';
        }
      }
    }
  }

  const lines = [
    `X.509 Certificate (${version})`,
    `Subject:             ${subject}`,
    `Issuer:              ${issuer}`,
    `Serial Number:       ${serial}`,
    `Valid From:          ${notBefore}`,
    `Valid Until:         ${notAfter}`,
    `Signature Algorithm: ${sigAlg}`,
    `Public Key:          ${keyAlg}`,
    `Basic Constraints:   ${basicConstraints}`,
    `Subject Alt Names:   ${sans.length ? sans.join(', ') : '(none)'}`,
    `DER Size:            ${der.length} bytes`,
    `SHA-256 Fingerprint: ${sha256}`,
    `SHA-1 Fingerprint:   ${sha1}`,
  ];
  return lines.join('\n');
}

