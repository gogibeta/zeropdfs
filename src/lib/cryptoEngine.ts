/** 100% browser-side crypto, hashing, JWT, encoding & magic-bytes file inspector */

export async function shaHex(algorithm: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512', bytes: Uint8Array): Promise<string> {
  const hashBuffer = await crypto.subtle.digest(algorithm, bytes.buffer as ArrayBuffer);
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

export function generateSecurePassword(length: number, opts: { upper: boolean; lower: boolean; digits: boolean; symbols: boolean }): string {
  let chars = '';
  if (opts.upper) chars += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  if (opts.lower) chars += 'abcdefghijkmnopqrstuvwxyz';
  if (opts.digits) chars += '23456789';
  if (opts.symbols) chars += '!@#$%^&*()-_=+[]{}';
  if (!chars) chars = 'abcdefghijkmnopqrstuvwxyz23456789';
  const arr = new Uint32Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => chars[n % chars.length]).join('');
}

export function generateNanoId(length = 21): string {
  const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-';
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => alphabet[b & 63]).join('');
}

export function decodeJwt(token: string) {
  const parts = token.trim().split('.');
  if (parts.length < 2) throw new Error('Invalid JWT format (expected header.payload.signature)');
  const b64url = (s: string) => {
    const pad = s.replace(/-/g, '+').replace(/_/g, '/');
    return decodeURIComponent(escape(atob(pad + '='.repeat((4 - (pad.length % 4)) % 4))));
  };
  const header = JSON.parse(b64url(parts[0]));
  const payload = JSON.parse(b64url(parts[1]));
  const now = Math.floor(Date.now() / 1000);
  const expired = typeof payload.exp === 'number' ? payload.exp < now : null;
  return { header, payload, signature: parts[2] || '', expired };
}

export function detectMagicBytes(bytes: Uint8Array): { type: string; mime: string; hexHeader: string } {
  const hex = Array.from(bytes.slice(0, 16)).map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
  const starts = (sig: string) => hex.startsWith(sig);
  if (starts('25 50 44 46')) return { type: 'PDF Document', mime: 'application/pdf', hexHeader: hex };
  if (starts('89 50 4E 47 0D 0A 1A 0A')) return { type: 'PNG Image', mime: 'image/png', hexHeader: hex };
  if (starts('FF D8 FF')) return { type: 'JPEG Image', mime: 'image/jpeg', hexHeader: hex };
  if (starts('47 49 46 38')) return { type: 'GIF Image', mime: 'image/gif', hexHeader: hex };
  if (starts('52 49 46 46') && hex.includes('57 45 42 50')) return { type: 'WebP Image', mime: 'image/webp', hexHeader: hex };
  if (starts('50 4B 03 04')) return { type: 'ZIP / Office (DOCX/XLSX/PPTX/EPUB)', mime: 'application/zip', hexHeader: hex };
  if (starts('49 49 2A 00') || starts('4D 4D 00 2A')) return { type: 'TIFF Image', mime: 'image/tiff', hexHeader: hex };
  if (starts('42 4D')) return { type: 'BMP Image', mime: 'image/bmp', hexHeader: hex };
  if (starts('49 44 33') || starts('FF FB')) return { type: 'MP3 Audio', mime: 'audio/mpeg', hexHeader: hex };
  if (starts('52 49 46 46') && hex.includes('57 41 56 45')) return { type: 'WAV Audio', mime: 'audio/wav', hexHeader: hex };
  if (starts('00 61 73 6D')) return { type: 'WebAssembly Binary (.wasm)', mime: 'application/wasm', hexHeader: hex };
  return { type: 'Unknown / Plain Text Binary', mime: 'application/octet-stream', hexHeader: hex };
}
