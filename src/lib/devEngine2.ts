/** Batch 5 shared engine — real logic for the Developer & Data tools.
 * Pure functions (no DOM except where noted) so they can be unit-checked
 * in node. Nothing here echoes input back: every function computes. */

import { BIP39_WORDS } from './bip39Words';

// ---------------------------------------------------------------- CSV ----
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  const s = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQuotes) {
      if (c === '"') {
        if (s[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); field = ''; rows.push(row); row = []; }
    else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => !(r.length === 1 && r[0] === ''));
}

export function csvEscape(v: string): string {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}
export function rowsToCsv(rows: string[][]): string {
  return rows.map((r) => r.map(csvEscape).join(',')).join('\n');
}
export function inferSqlType(values: string[]): string {
  const vs = values.filter((v) => v !== '');
  if (!vs.length) return 'TEXT';
  if (vs.every((v) => /^-?\d+$/.test(v))) return 'INTEGER';
  if (vs.every((v) => /^-?\d*\.?\d+$/.test(v))) return 'REAL';
  if (vs.every((v) => /^(true|false)$/i.test(v))) return 'BOOLEAN';
  return 'TEXT';
}
export function sqlLiteral(v: string, type: string): string {
  if (v === '') return 'NULL';
  if (type === 'TEXT') return `'${v.replace(/'/g, "''")}'`;
  return v;
}
export function csvToSql(text: string, table = 'data'): string {
  const rows = parseCsv(text);
  if (rows.length < 2) throw new Error('Need a header row plus at least one data row.');
  const headers = rows[0].map((h, i) => (h.trim() || `col_${i + 1}`).replace(/[^A-Za-z0-9_]/g, '_'));
  const data = rows.slice(1);
  const types = headers.map((_, i) => inferSqlType(data.map((r) => r[i] || '')));
  const create = `CREATE TABLE ${table} (\n${headers.map((h, i) => `  ${h} ${types[i]}`).join(',\n')}\n);`;
  const inserts = data.map((r) => `INSERT INTO ${table} (${headers.join(', ')}) VALUES (${headers.map((_, i) => sqlLiteral(r[i] || '', types[i])).join(', ')});`);
  return [create, '', ...inserts].join('\n');
}
export function csvAnalyze(text: string): string {
  const rows = parseCsv(text);
  if (!rows.length) return 'Empty CSV.';
  const headers = rows[0];
  const data = rows.slice(1);
  const lines = [`Rows: ${data.length} (plus header)`, `Columns: ${headers.length}`, `Headers: ${headers.join(', ')}`];
  headers.forEach((h, i) => {
    const vals = data.map((r) => r[i] ?? '');
    const missing = vals.filter((v) => v === '').length;
    const distinct = new Set(vals).size;
    const numeric = vals.filter((v) => v !== '' && /^-?\d*\.?\d+$/.test(v));
    let extra = `missing ${missing}, distinct ${distinct}`;
    if (numeric.length) {
      const nums = numeric.map(Number);
      extra += `, numeric ${numeric.length}, min ${Math.min(...nums)}, max ${Math.max(...nums)}, avg ${(nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2)}`;
    }
    lines.push(`- ${h}: ${extra}`);
  });
  return lines.join('\n');
}
export function csvValidate(text: string): string {
  const rows = parseCsv(text);
  if (!rows.length) return 'INVALID: empty input.';
  const n = rows[0].length;
  const errs: string[] = [];
  rows.forEach((r, i) => { if (r.length !== n) errs.push(`Row ${i + 1}: ${r.length} fields, expected ${n}`); });
  if (!errs.length) return `VALID: ${rows.length} rows, ${n} columns, consistent field counts.`;
  return `INVALID: ${errs.length} problem(s):\n${errs.slice(0, 20).join('\n')}`;
}

// ------------------------------------------------------- base32 / misc ---
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32Encode(bytes: Uint8Array): string {
  let out = '';
  let bits = 0, val = 0;
  for (const b of bytes) {
    val = (val << 8) | b; bits += 8;
    while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  while (out.length % 8) out += '=';
  return out;
}
export function base32Decode(str: string): Uint8Array {
  const clean = str.trim().replace(/=+$/, '').toUpperCase().replace(/\s/g, '');
  const out: number[] = [];
  let bits = 0, val = 0;
  for (const c of clean) {
    const idx = B32.indexOf(c);
    if (idx < 0) throw new Error(`Invalid base32 character: ${c}`);
    val = (val << 5) | idx; bits += 5;
    if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; }
  }
  return new Uint8Array(out);
}
export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
export function textToBinary(text: string): string {
  return Array.from(new TextEncoder().encode(text), (b) => b.toString(2).padStart(8, '0')).join(' ');
}
export function binaryToText(bin: string): string {
  const bits = bin.replace(/[^01]/g, '');
  if (bits.length % 8) throw new Error('Binary length must be a multiple of 8 bits.');
  const bytes = new Uint8Array(bits.length / 8);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  return new TextDecoder().decode(bytes);
}
export function asciiTable(text: string): string {
  return Array.from(text).map((c) => {
    const cp = c.codePointAt(0)!;
    return `${c === ' ' ? 'space' : c}  decimal ${cp}  hex 0x${cp.toString(16).toUpperCase().padStart(2, '0')}  binary ${cp.toString(2).padStart(8, '0')}`;
  }).join('\n');
}
export function codePointTable(text: string): string {
  return Array.from(text).map((c) => {
    const cp = c.codePointAt(0)!;
    const name = unicodeName(cp);
    return `${c}  U+${cp.toString(16).toUpperCase().padStart(4, '0')}  (decimal ${cp}, UTF-8 ${bytesToHex(new TextEncoder().encode(c))})${name ? `  — ${name}` : ''}`;
  }).join('\n');
}

// Unicode character names for the ranges users actually inspect: ASCII,
// Latin-1 Supplement and common symbols. Letters/digits are algorithmic;
// everything else comes from a compact literal table. Unknown code points
// return null (the code point line is still shown, just without a name).
export function unicodeName(cp: number): string | null {
  if (cp >= 0x30 && cp <= 0x39) return `DIGIT ${String.fromCharCode(cp)}`;
  if (cp >= 0x41 && cp <= 0x5a) return `LATIN CAPITAL LETTER ${String.fromCharCode(cp)}`;
  if (cp >= 0x61 && cp <= 0x7a) return `LATIN SMALL LETTER ${String.fromCharCode(cp)}`;
  const names: Record<number, string> = {
    0x09: 'CHARACTER TABULATION', 0x0a: 'LINE FEED (LF)', 0x0d: 'CARRIAGE RETURN (CR)',
    0x20: 'SPACE', 0x21: 'EXCLAMATION MARK', 0x22: 'QUOTATION MARK', 0x23: 'NUMBER SIGN',
    0x24: 'DOLLAR SIGN', 0x25: 'PERCENT SIGN', 0x26: 'AMPERSAND', 0x27: 'APOSTROPHE',
    0x28: 'LEFT PARENTHESIS', 0x29: 'RIGHT PARENTHESIS', 0x2a: 'ASTERISK', 0x2b: 'PLUS SIGN',
    0x2c: 'COMMA', 0x2d: 'HYPHEN-MINUS', 0x2e: 'FULL STOP', 0x2f: 'SOLIDUS',
    0x3a: 'COLON', 0x3b: 'SEMICOLON', 0x3c: 'LESS-THAN SIGN', 0x3d: 'EQUALS SIGN',
    0x3e: 'GREATER-THAN SIGN', 0x3f: 'QUESTION MARK', 0x40: 'COMMERCIAL AT',
    0x5b: 'LEFT SQUARE BRACKET', 0x5c: 'REVERSE SOLIDUS', 0x5d: 'RIGHT SQUARE BRACKET',
    0x5e: 'CIRCUMFLEX ACCENT', 0x5f: 'LOW LINE', 0x60: 'GRAVE ACCENT',
    0x7b: 'LEFT CURLY BRACKET', 0x7c: 'VERTICAL LINE', 0x7d: 'RIGHT CURLY BRACKET', 0x7e: 'TILDE',
    0xa0: 'NO-BREAK SPACE', 0xa1: 'INVERTED EXCLAMATION MARK', 0xa2: 'CENT SIGN',
    0xa3: 'POUND SIGN', 0xa4: 'CURRENCY SIGN', 0xa5: 'YEN SIGN', 0xa6: 'BROKEN BAR',
    0xa7: 'SECTION SIGN', 0xa8: 'DIAERESIS', 0xa9: 'COPYRIGHT SIGN',
    0xaa: 'FEMININE ORDINAL INDICATOR', 0xab: 'LEFT-POINTING DOUBLE ANGLE QUOTATION MARK',
    0xac: 'NOT SIGN', 0xad: 'SOFT HYPHEN', 0xae: 'REGISTERED SIGN', 0xaf: 'MACRON',
    0xb0: 'DEGREE SIGN', 0xb1: 'PLUS-MINUS SIGN', 0xb2: 'SUPERSCRIPT TWO',
    0xb3: 'SUPERSCRIPT THREE', 0xb4: 'ACUTE ACCENT', 0xb5: 'MICRO SIGN',
    0xb6: 'PILCROW SIGN', 0xb7: 'MIDDLE DOT', 0xb8: 'CEDILLA', 0xb9: 'SUPERSCRIPT ONE',
    0xba: 'MASCULINE ORDINAL INDICATOR', 0xbb: 'RIGHT-POINTING DOUBLE ANGLE QUOTATION MARK',
    0xbc: 'VULGAR FRACTION ONE QUARTER', 0xbd: 'VULGAR FRACTION ONE HALF',
    0xbe: 'VULGAR FRACTION THREE QUARTERS', 0xbf: 'INVERTED QUESTION MARK',
    0xc0: 'LATIN CAPITAL LETTER A WITH GRAVE', 0xc1: 'LATIN CAPITAL LETTER A WITH ACUTE',
    0xc2: 'LATIN CAPITAL LETTER A WITH CIRCUMFLEX', 0xc3: 'LATIN CAPITAL LETTER A WITH TILDE',
    0xc4: 'LATIN CAPITAL LETTER A WITH DIAERESIS', 0xc5: 'LATIN CAPITAL LETTER A WITH RING ABOVE',
    0xc6: 'LATIN CAPITAL LETTER AE', 0xc7: 'LATIN CAPITAL LETTER C WITH CEDILLA',
    0xc8: 'LATIN CAPITAL LETTER E WITH GRAVE', 0xc9: 'LATIN CAPITAL LETTER E WITH ACUTE',
    0xca: 'LATIN CAPITAL LETTER E WITH CIRCUMFLEX', 0xcb: 'LATIN CAPITAL LETTER E WITH DIAERESIS',
    0xcc: 'LATIN CAPITAL LETTER I WITH GRAVE', 0xcd: 'LATIN CAPITAL LETTER I WITH ACUTE',
    0xce: 'LATIN CAPITAL LETTER I WITH CIRCUMFLEX', 0xcf: 'LATIN CAPITAL LETTER I WITH DIAERESIS',
    0xd0: 'LATIN CAPITAL LETTER ETH', 0xd1: 'LATIN CAPITAL LETTER N WITH TILDE',
    0xd2: 'LATIN CAPITAL LETTER O WITH GRAVE', 0xd3: 'LATIN CAPITAL LETTER O WITH ACUTE',
    0xd4: 'LATIN CAPITAL LETTER O WITH CIRCUMFLEX', 0xd5: 'LATIN CAPITAL LETTER O WITH TILDE',
    0xd6: 'LATIN CAPITAL LETTER O WITH DIAERESIS', 0xd7: 'MULTIPLICATION SIGN',
    0xd8: 'LATIN CAPITAL LETTER O WITH STROKE', 0xd9: 'LATIN CAPITAL LETTER U WITH GRAVE',
    0xda: 'LATIN CAPITAL LETTER U WITH ACUTE', 0xdb: 'LATIN CAPITAL LETTER U WITH CIRCUMFLEX',
    0xdc: 'LATIN CAPITAL LETTER U WITH DIAERESIS', 0xdd: 'LATIN CAPITAL LETTER Y WITH ACUTE',
    0xde: 'LATIN CAPITAL LETTER THORN', 0xdf: 'LATIN SMALL LETTER SHARP S',
    0xe0: 'LATIN SMALL LETTER A WITH GRAVE', 0xe1: 'LATIN SMALL LETTER A WITH ACUTE',
    0xe2: 'LATIN SMALL LETTER A WITH CIRCUMFLEX', 0xe3: 'LATIN SMALL LETTER A WITH TILDE',
    0xe4: 'LATIN SMALL LETTER A WITH DIAERESIS', 0xe5: 'LATIN SMALL LETTER A WITH RING ABOVE',
    0xe6: 'LATIN SMALL LETTER AE', 0xe7: 'LATIN SMALL LETTER C WITH CEDILLA',
    0xe8: 'LATIN SMALL LETTER E WITH GRAVE', 0xe9: 'LATIN SMALL LETTER E WITH ACUTE',
    0xea: 'LATIN SMALL LETTER E WITH CIRCUMFLEX', 0xeb: 'LATIN SMALL LETTER E WITH DIAERESIS',
    0xec: 'LATIN SMALL LETTER I WITH GRAVE', 0xed: 'LATIN SMALL LETTER I WITH ACUTE',
    0xee: 'LATIN SMALL LETTER I WITH CIRCUMFLEX', 0xef: 'LATIN SMALL LETTER I WITH DIAERESIS',
    0xf0: 'LATIN SMALL LETTER ETH', 0xf1: 'LATIN SMALL LETTER N WITH TILDE',
    0xf2: 'LATIN SMALL LETTER O WITH GRAVE', 0xf3: 'LATIN SMALL LETTER O WITH ACUTE',
    0xf4: 'LATIN SMALL LETTER O WITH CIRCUMFLEX', 0xf5: 'LATIN SMALL LETTER O WITH TILDE',
    0xf6: 'LATIN SMALL LETTER O WITH DIAERESIS', 0xf7: 'DIVISION SIGN',
    0xf8: 'LATIN SMALL LETTER O WITH STROKE', 0xf9: 'LATIN SMALL LETTER U WITH GRAVE',
    0xfa: 'LATIN SMALL LETTER U WITH ACUTE', 0xfb: 'LATIN SMALL LETTER U WITH CIRCUMFLEX',
    0xfc: 'LATIN SMALL LETTER U WITH DIAERESIS', 0xfd: 'LATIN SMALL LETTER Y WITH ACUTE',
    0xfe: 'LATIN SMALL LETTER THORN', 0xff: 'LATIN SMALL LETTER Y WITH DIAERESIS',
    0x20ac: 'EURO SIGN', 0x2013: 'EN DASH', 0x2014: 'EM DASH',
    0x2018: 'LEFT SINGLE QUOTATION MARK', 0x2019: 'RIGHT SINGLE QUOTATION MARK',
    0x201c: 'LEFT DOUBLE QUOTATION MARK', 0x201d: 'RIGHT DOUBLE QUOTATION MARK',
    0x2022: 'BULLET', 0x2026: 'HORIZONTAL ELLIPSIS',
    0x2190: 'LEFTWARDS ARROW', 0x2191: 'UPWARDS ARROW', 0x2192: 'RIGHTWARDS ARROW',
    0x2193: 'DOWNWARDS ARROW', 0x2605: 'BLACK STAR', 0x2606: 'WHITE STAR',
    0x2665: 'BLACK HEART SUIT', 0x2661: 'WHITE HEART SUIT', 0x2713: 'CHECK MARK',
    0x2714: 'HEAVY CHECK MARK', 0x2717: 'BALLOT X', 0x00b7: 'MIDDLE DOT',
  };
  return names[cp] ?? null;
}
export function unicodeConvert(text: string, mode: 'escapes' | 'upoints' | 'utf8hex' | 'html'): string {
  return Array.from(text).map((c) => {
    const cp = c.codePointAt(0)!;
    if (mode === 'escapes') return cp <= 0xffff ? `\\u${cp.toString(16).padStart(4, '0')}` : `\\u{${cp.toString(16)}}`;
    if (mode === 'upoints') return `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;
    if (mode === 'utf8hex') return bytesToHex(new TextEncoder().encode(c));
    return `&#${cp};`;
  }).join(mode === 'escapes' || mode === 'upoints' ? ' ' : ' ');
}

// ------------------------------------------------------------------ IP ---
export function ipToInt(ip: string): number {
  const parts = ip.trim().split('.');
  if (parts.length !== 4 || parts.some((s) => !/^(?:0|[1-9]\d{0,2})$/.test(s))) throw new Error(`Invalid IPv4 address: ${ip}`);
  const p = parts.map(Number);
  if (p.some((n) => n < 0 || n > 255)) throw new Error(`Invalid IPv4 address: ${ip}`);
  return (((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3]) >>> 0;
}
export function intToIp(n: number): string {
  return `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;
}
export function subnetInfo(cidr: string): string {
  const segs = cidr.trim().split('/');
  if (segs.length > 2) throw new Error('Invalid CIDR notation (expected IP/prefix).');
  const [ipStr, maskStr] = segs;
  if (maskStr !== undefined && !/^\d{1,2}$/.test(maskStr)) throw new Error('CIDR mask must be an integer 0–32.');
  const bits = maskStr === undefined ? 32 : Number(maskStr);
  if (!Number.isInteger(bits) || bits < 0 || bits > 32) throw new Error('CIDR mask must be 0–32.');
  const ip = ipToInt(ipStr);
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  const net = (ip & mask) >>> 0;
  const bcast = (net | (~mask >>> 0)) >>> 0;
  const total = Math.pow(2, 32 - bits);
  const usable = bits >= 31 ? total : total - 2;
  const bin = (n: number) => n.toString(2).padStart(32, '0').replace(/(.{8})/g, '$1 ').trim();
  return [
    `CIDR: ${ipStr}/${bits}`,
    `Netmask: ${intToIp(mask)} (${bin(mask)})`,
    `Wildcard: ${intToIp(~mask >>> 0)}`,
    `Network: ${intToIp(net)}`,
    `Broadcast: ${intToIp(bcast)}`,
    `First usable: ${bits >= 31 ? intToIp(net) : intToIp(net + 1)}`,
    `Last usable: ${bits >= 31 ? intToIp(bcast) : intToIp(bcast - 1)}`,
    `Total addresses: ${total}`,
    `Usable hosts: ${usable}`,
    `IP as integer: ${ip}`,
    `IP binary: ${bin(ip)}`,
  ].join('\n');
}
export function cidrSplit(cidr: string, newPrefix: number): string {
  const segs = cidr.trim().split('/');
  if (segs.length !== 2 || !/^\d{1,2}$/.test(segs[1])) throw new Error('Enter CIDR with an explicit 0–32 mask (e.g. 192.168.1.0/24).');
  const [ipStr, maskStr] = segs;
  const bits = Number(maskStr);
  if (!Number.isInteger(bits) || bits < 0 || bits > 32) throw new Error('CIDR mask must be 0–32.');
  if (!Number.isInteger(newPrefix) || newPrefix <= bits || newPrefix > 32) throw new Error(`New prefix must be an integer ${bits + 1}–32.`);
  const net = (ipToInt(ipStr) & (bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0)) >>> 0;
  const count = Math.pow(2, newPrefix - bits);
  if (count > 1024) throw new Error(`That split makes ${count} subnets — too many to list (max 1024).`);
  const step = Math.pow(2, 32 - newPrefix);
  const out: string[] = [];
  for (let i = 0; i < count; i++) out.push(`${intToIp((net + i * step) >>> 0)}/${newPrefix}`);
  return `${count} subnets of /${newPrefix}:\n${out.join('\n')}`;
}
export function ipRangeToCidr(startIp: string, endIp: string): string {
  let start = ipToInt(startIp);
  const end = ipToInt(endIp);
  if (start > end) throw new Error('Start IP must be <= end IP.');
  const out: string[] = [];
  while (start <= end) {
    // Largest power-of-two block aligned at `start`: limited by the trailing
    // zero bits of `start` (alignment) and by the remaining range size.
    let tz = 0;
    if (start === 0) tz = 32;
    else { let n = start; while ((n & 1) === 0) { tz++; n >>>= 1; } }
    const remaining = end - start + 1;
    const size = Math.min(Math.pow(2, tz), Math.pow(2, Math.floor(Math.log2(remaining))));
    const prefix = 32 - Math.log2(size);
    out.push(`${intToIp(start)}/${prefix}`);
    start += size;
    if (out.length > 1024) throw new Error('Range too large to summarize (max 1024 CIDR blocks).');
  }
  return `${out.length} CIDR block(s):\n${out.join('\n')}`;
}
export function ipv6Info(addr: string): string {
  const a = addr.trim();
  // Expand :: and each hextet
  const halves = a.split('::');
  if (halves.length > 2) throw new Error('Invalid IPv6: more than one ::');
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  if (halves.length === 1 && left.length !== 8) throw new Error('Invalid IPv6: expected 8 hextets.');
  const missing = 8 - left.length - right.length;
  if (missing < 0 || (halves.length === 2 && missing === 0)) throw new Error('Invalid IPv6: too many hextets.');
  const full = [...left, ...Array(missing).fill('0'), ...right].map((h) => {
    if (!/^[0-9a-fA-F]{1,4}$/.test(h)) throw new Error(`Invalid hextet: ${h}`);
    return h.toLowerCase().padStart(4, '0');
  });
  const expanded = full.join(':');
  // Compress: longest run of 0000
  let bestStart = -1, bestLen = 0, curStart = -1, curLen = 0;
  full.forEach((h, i) => {
    if (h === '0000') { if (curStart < 0) { curStart = i; curLen = 1; } else curLen++; if (curLen > bestLen) { bestLen = curLen; bestStart = curStart; } }
    else { curStart = -1; curLen = 0; }
  });
  let compressed: string;
  if (bestLen >= 2) {
    const before = full.slice(0, bestStart).map((h) => h.replace(/^0+/, '') || '0').join(':');
    const after = full.slice(bestStart + bestLen).map((h) => h.replace(/^0+/, '') || '0').join(':');
    compressed = `${before}::${after}`;
  } else {
    compressed = full.map((h) => h.replace(/^0+/, '') || '0').join(':');
  }
  const first = full[0];
  const allZero = full.every((h) => h === '0000');
  const isLoopback = full.slice(0, 7).every((h) => h === '0000') && full[7] === '0001';
  const type = allZero ? 'Unspecified' : isLoopback ? 'Loopback' : first.startsWith('ff') ? 'Multicast' : first >= 'fe80' && first < 'fec0' ? 'Link-local unicast' : first.startsWith('fc') || first.startsWith('fd') ? 'Unique local (ULA)' : 'Global unicast';
  return `Expanded: ${expanded}\nCompressed: ${compressed}\nType: ${type}\nHextets: 8 × 16-bit (128-bit address)`;
}

// -------------------------------------------------------------- semver ---
export function semverParse(v: string): { major: number; minor: number; patch: number; prerelease: string; build: string; valid: boolean } {
  const m = v.trim().match(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/);
  if (!m) return { major: 0, minor: 0, patch: 0, prerelease: '', build: '', valid: false };
  return { major: +m[1], minor: +m[2], patch: +m[3], prerelease: m[4] || '', build: m[5] || '', valid: true };
}
export function semverCompare(a: string, b: string): number {
  const pa = semverParse(a), pb = semverParse(b);
  for (const k of ['major', 'minor', 'patch'] as const) if (pa[k] !== pb[k]) return pa[k] - pb[k];
  if (pa.prerelease === pb.prerelease) return 0;
  if (!pa.prerelease) return 1;
  if (!pb.prerelease) return -1;
  const aa = pa.prerelease.split('.'), bb = pb.prerelease.split('.');
  for (let i = 0; i < Math.max(aa.length, bb.length); i++) {
    if (aa[i] === undefined) return -1;
    if (bb[i] === undefined) return 1;
    if (aa[i] === bb[i]) continue;
    const na = /^\d+$/.test(aa[i]), nb = /^\d+$/.test(bb[i]);
    if (na && nb) return +aa[i] - +bb[i];
    if (na) return -1;
    if (nb) return 1;
    return aa[i] < bb[i] ? -1 : 1;
  }
  return 0;
}
export function semverBump(v: string, part: 'major' | 'minor' | 'patch' | 'premajor' | 'preminor' | 'prepatch' | 'prerelease'): string {
  const p = semverParse(v);
  if (!p.valid) throw new Error(`Not a valid semver: ${v}`);
  if (part === 'major') return `${p.major + 1}.0.0`;
  if (part === 'minor') return `${p.major}.${p.minor + 1}.0`;
  if (part === 'patch') return `${p.major}.${p.minor}.${p.patch + 1}`;
  if (part === 'premajor') return `${p.major + 1}.0.0-0`;
  if (part === 'preminor') return `${p.major}.${p.minor + 1}.0-0`;
  if (part === 'prepatch') return `${p.major}.${p.minor}.${p.patch + 1}-0`;
  if (!p.prerelease) return `${p.major}.${p.minor}.${p.patch + 1}-0`;
  const ids = p.prerelease.split('.');
  const last = ids[ids.length - 1];
  ids[ids.length - 1] = /^\d+$/.test(last) ? String(+last + 1) : `${last}.1`;
  return `${p.major}.${p.minor}.${p.patch}-${ids.join('.')}`;
}

// ----------------------------------------------------------- JSON / SQL ---
export function jsonToSql(jsonText: string, table = 'data'): string {
  const parsed = JSON.parse(jsonText);
  const arr = Array.isArray(parsed) ? parsed : [parsed];
  if (!arr.length || typeof arr[0] !== 'object' || arr[0] === null) throw new Error('Expected a JSON object or array of objects.');
  const keys = Array.from(new Set(arr.flatMap((r) => Object.keys(r as Record<string, unknown>))));
  const types = keys.map((k) => inferSqlType(arr.map((r) => String((r as Record<string, unknown>)[k] ?? ''))));
  const create = `CREATE TABLE ${table} (\n${keys.map((k, i) => `  ${k} ${types[i]}`).join(',\n')}\n);`;
  const inserts = arr.map((r) => {
    const rec = r as Record<string, unknown>;
    return `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${keys.map((k, i) => {
      const v = rec[k];
      if (v === null || v === undefined) return 'NULL';
      if (typeof v === 'object') return `'${JSON.stringify(v).replace(/'/g, "''")}'`;
      return sqlLiteral(String(v), types[i]);
    }).join(', ')});`;
  });
  return [create, '', ...inserts].join('\n');
}
const UNSAFE_UNFLAT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_UNFLAT_ARRAY_INDEX = 10_000;

type UnflatToken = { kind: 'key'; key: string } | { kind: 'index'; index: number };

type TrieNode =
  | { kind: 'object'; children: Map<string, TrieNode> }
  | { kind: 'array'; children: Map<number, TrieNode> }
  | { kind: 'leaf'; value: unknown };

function consumeSeparatorAfterSegment(flatKey: string, i: number, allowBracket: boolean): number {
  if (i >= flatKey.length) return i;
  const ch = flatKey[i];
  if (ch === '.') {
    if (i + 1 >= flatKey.length) throw new Error(`Trailing unescaped "." in flattened key: "${flatKey}"`);
    const next = flatKey[i + 1];
    if (next === '.' || next === '[') {
      throw new Error(`Malformed flattened key near ".${next}": "${flatKey}"`);
    }
    return i + 1;
  }
  if (allowBracket && ch === '[') return i;
  throw new Error(`Malformed flattened key near "${ch}": "${flatKey}"`);
}

function parseFlatPath(flatKey: string): UnflatToken[] {
  if (flatKey === '$') return [{ kind: 'key', key: '$' }];
  if (!flatKey) throw new Error('Empty flattened key.');
  if (flatKey[0] === '.') throw new Error(`Leading "." in flattened key: "${flatKey}"`);

  const tokens: UnflatToken[] = [];
  let i = 0;
  while (i < flatKey.length) {
    if (flatKey[i] === '[') {
      const close = flatKey.indexOf(']', i + 1);
      if (close === -1) throw new Error(`Unterminated array index in flattened key: "${flatKey}"`);
      const idxStr = flatKey.slice(i + 1, close);
      if (!/^(?:0|[1-9]\d*)$/.test(idxStr)) {
        throw new Error(`Invalid array index "[${idxStr}]" in flattened key: "${flatKey}"`);
      }
      const idx = Number(idxStr);
      if (!Number.isSafeInteger(idx) || idx < 0 || idx > MAX_UNFLAT_ARRAY_INDEX) {
        throw new Error(`Array index "[${idxStr}]" exceeds safe limit (${MAX_UNFLAT_ARRAY_INDEX}).`);
      }
      tokens.push({ kind: 'index', index: idx });
      i = consumeSeparatorAfterSegment(flatKey, close + 1, true);
      continue;
    }
    if (flatKey[i] === '"') {
      if (flatKey[i + 1] !== '"') {
        throw new Error(`Bare or invalid quote in flattened key: "${flatKey}"`);
      }
      tokens.push({ kind: 'key', key: '' });
      i = consumeSeparatorAfterSegment(flatKey, i + 2, true);
      continue;
    }
    let seg = '';
    while (i < flatKey.length && flatKey[i] !== '.' && flatKey[i] !== '[') {
      const ch = flatKey[i];
      if (ch === '\\') {
        if (i + 1 >= flatKey.length) throw new Error(`Trailing escape in flattened key: "${flatKey}"`);
        const esc = flatKey[++i];
        if (esc === '$') {
          const isRootDollarSeg =
            tokens.length === 0 &&
            seg.length === 0 &&
            (i + 1 === flatKey.length || flatKey[i + 1] === '.' || flatKey[i + 1] === '[');
          if (!isRootDollarSeg) {
            throw new Error(`Non-canonical escape "\\$" outside exact root "$" segment in flattened key: "${flatKey}"`);
          }
        } else if (esc !== '\\' && esc !== '.' && esc !== '[' && esc !== ']' && esc !== '"') {
          throw new Error(`Non-canonical escape "\\${esc}" in flattened key: "${flatKey}"`);
        }
        seg += esc;
      } else if (ch === ']' || ch === '"') {
        throw new Error(`Unescaped "${ch}" in flattened key: "${flatKey}"`);
      } else {
        seg += ch;
      }
      i++;
    }
    if (!seg.length) throw new Error(`Empty segment in flattened key: "${flatKey}"`);
    if (UNSAFE_UNFLAT_KEYS.has(seg)) {
      throw new Error(`Unsafe key "${seg}" rejected in flattened JSON.`);
    }
    tokens.push({ kind: 'key', key: seg });
    i = consumeSeparatorAfterSegment(flatKey, i, true);
  }
  if (flatKey !== '$') {
    const canonical = encodeCanonicalFlatPath(tokens);
    if (canonical !== flatKey) {
      throw new Error(`Non-canonical flattened key "${flatKey}" (expected "${canonical}").`);
    }
  }
  return tokens;
}

function encodeCanonicalFlatPath(tokens: UnflatToken[]): string {
  let out = '';
  for (let t = 0; t < tokens.length; t++) {
    const tok = tokens[t];
    if (tok.kind === 'index') {
      out += `[${tok.index}]`;
    } else {
      if (t > 0) out += '.';
      if (tok.key === '') out += '""';
      else if (t === 0 && tok.key === '$') out += '\\$';
      else out += tok.key.replace(/[\\.[\]"]/g, '\\$&');
    }
  }
  return out;
}

function materializeTrie(node: TrieNode): unknown {
  if (node.kind === 'leaf') return node.value;
  if (node.kind === 'array') {
    const indices = Array.from(node.children.keys()).sort((a, b) => a - b);
    const arr: unknown[] = [];
    for (let i = 0; i < indices.length; i++) {
      if (indices[i] !== i) {
        throw new Error(`Sparse array index [${indices[i]}] missing index [${i}] in flattened JSON.`);
      }
      arr.push(materializeTrie(node.children.get(i)!));
    }
    return arr;
  }
  const out: Record<string, unknown> = Object.create(null);
  for (const [k, child] of node.children.entries()) {
    Object.defineProperty(out, k, {
      value: materializeTrie(child),
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  return out;
}

export function unflattenJson(obj: Record<string, unknown>): unknown {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    throw new Error('Expected a flat JSON object.');
  }
  const entries = Object.entries(obj);
  if (entries.length === 0) return {};
  if (entries.length === 1 && entries[0][0] === '$') {
    return entries[0][1];
  }

  let root: TrieNode | null = null;
  for (const [flatKey, value] of entries) {
    if (flatKey === '$') {
      throw new Error('Root sentinel "$" cannot be combined with other keys.');
    }
    const tokens = parseFlatPath(flatKey);
    if (!tokens.length) throw new Error('Empty flattened key.');
    const rootKind: 'object' | 'array' = tokens[0].kind === 'index' ? 'array' : 'object';
    if (root === null) {
      root = { kind: rootKind, children: new Map() } as TrieNode;
    } else if (root.kind !== rootKind) {
      throw new Error('Mixed root array and object keys are not allowed in flattened JSON.');
    }

    let cur: TrieNode = root;
    for (let t = 0; t < tokens.length; t++) {
      const tok = tokens[t];
      const isLast = t === tokens.length - 1;
      const expectedContainer: 'object' | 'array' = tok.kind === 'index' ? 'array' : 'object';
      if (cur.kind !== expectedContainer) {
        throw new Error(`Path conflict at "${flatKey}" (expected ${cur.kind}, got ${expectedContainer}).`);
      }

      if (cur.kind === 'array' && tok.kind === 'index') {
        const existing = cur.children.get(tok.index);
        if (isLast) {
          if (existing !== undefined) {
            throw new Error(`Path conflict or duplicate key at "${flatKey}".`);
          }
          cur.children.set(tok.index, { kind: 'leaf', value });
        } else {
          const nextKind: 'object' | 'array' = tokens[t + 1].kind === 'index' ? 'array' : 'object';
          if (existing === undefined) {
            const child: TrieNode = { kind: nextKind, children: new Map() } as TrieNode;
            cur.children.set(tok.index, child);
            cur = child;
          } else if (existing.kind !== nextKind) {
            throw new Error(`Path conflict at "${flatKey}" (${existing.kind} vs ${nextKind}).`);
          } else {
            cur = existing;
          }
        }
      } else if (cur.kind === 'object' && tok.kind === 'key') {
        const existing = cur.children.get(tok.key);
        if (isLast) {
          if (existing !== undefined) {
            throw new Error(`Path conflict or duplicate key at "${flatKey}".`);
          }
          cur.children.set(tok.key, { kind: 'leaf', value });
        } else {
          const nextKind: 'object' | 'array' = tokens[t + 1].kind === 'index' ? 'array' : 'object';
          if (existing === undefined) {
            const child: TrieNode = { kind: nextKind, children: new Map() } as TrieNode;
            cur.children.set(tok.key, child);
            cur = child;
          } else if (existing.kind !== nextKind) {
            throw new Error(`Path conflict at "${flatKey}" (${existing.kind} vs ${nextKind}).`);
          } else {
            cur = existing;
          }
        }
      }
    }
  }
  return root ? materializeTrie(root) : {};
}

export function jsonSchemaFrom(value: unknown, name = 'Root'): Record<string, unknown> {
  if (value === null) return { type: 'null' };
  if (Array.isArray(value)) return { type: 'array', items: value.length ? jsonSchemaFrom(value[0]) : {} };
  if (typeof value === 'object') {
    const props: Record<string, unknown> = {};
    const required: string[] = [];
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) { props[k] = jsonSchemaFrom(v); required.push(k); }
    return { type: 'object', title: name, properties: props, required };
  }
  if (typeof value === 'string') return { type: 'string' };
  if (typeof value === 'number') return { type: Number.isInteger(value) ? 'integer' : 'number' };
  return { type: 'boolean' };
}
export function jsonPathQuery(doc: unknown, path: string): unknown[] {
  const p = path.trim();
  if (!p.startsWith('$')) throw new Error('JSONPath must start with $.');
  let current: unknown[] = [doc];
  const tokens = p.slice(1).match(/(\.\.|\.)?([A-Za-z0-9_*$-]+)|\[(\d+|\*|'[^']*'|"[^"]*")\]/g) || [];
  for (const tok of tokens) {
    const next: unknown[] = [];
    if (tok.startsWith('..')) {
      const key = tok.slice(2);
      const walk = (v: unknown) => {
        if (v && typeof v === 'object') {
          if (!Array.isArray(v) && key in (v as Record<string, unknown>)) next.push((v as Record<string, unknown>)[key]);
          Object.values(v as Record<string, unknown>).forEach(walk);
        }
      };
      current.forEach(walk);
    } else if (tok.startsWith('[')) {
      const inner = tok.slice(1, -1);
      for (const v of current) {
        if (Array.isArray(v)) {
          if (inner === '*') next.push(...v);
          else if (/^\d+$/.test(inner)) { if (+inner < v.length) next.push(v[+inner]); }
        } else if (v && typeof v === 'object') {
          const k = inner.replace(/^['"]|['"]$/g, '');
          if (k in (v as Record<string, unknown>)) next.push((v as Record<string, unknown>)[k]);
        }
      }
    } else {
      const key = tok.replace(/^\./, '');
      for (const v of current) {
        if (v && typeof v === 'object' && !Array.isArray(v)) {
          if (key === '*') next.push(...Object.values(v as Record<string, unknown>));
          else if (key in (v as Record<string, unknown>)) next.push((v as Record<string, unknown>)[key]);
        } else if (Array.isArray(v) && key === '*') next.push(...v);
      }
    }
    current = next;
  }
  return current;
}
export function slugifyBranch(text: string): string {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'feature-branch';
}
export function parseGithubUrl(url: string): string {
  const u = new URL(url.trim());
  const parts = u.pathname.split('/').filter(Boolean);
  const out: Record<string, string> = { host: u.hostname, owner: parts[0] || '', repo: parts[1] || '', kind: parts[2] || '', ref: parts[3] || '', path: parts.slice(4).join('/') || '' };
  if (u.hostname === 'github.com' && parts.length >= 2) {
    const kindMap: Record<string, string> = { tree: 'branch', blob: 'file', issues: 'issue', pull: 'pull request', releases: 'releases', commits: 'commits' };
    out.kind = kindMap[parts[2]] || parts[2] || 'repository';
  }
  return Object.entries(out).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
}
const GITIGNORE_PRESETS: Record<string, string[]> = {
  node: ['node_modules/', 'dist/', 'build/', '.env', 'npm-debug.log*', 'coverage/', '.DS_Store'],
  python: ['__pycache__/', '*.py[cod]', '.venv/', 'venv/', '*.egg-info/', 'dist/', 'build/', '.env'],
  java: ['target/', '*.class', '*.jar', '.idea/', '*.iml', 'build/', '.gradle/'],
  go: ['*.exe', '*.test', 'vendor/', 'dist/', '.env'],
  rust: ['/target', 'Cargo.lock', '*.rs.bk'],
  generic: ['.DS_Store', 'Thumbs.db', '.env', '*.log', 'dist/', 'build/'],
};
export function gitignoreFor(lang: string): string {
  const key = Object.keys(GITIGNORE_PRESETS).find((k) => lang.toLowerCase().includes(k)) || 'generic';
  return `# ${key}\n${GITIGNORE_PRESETS[key].join('\n')}`;
}

// ---------------------------------------------------------- XML / HTML ---
export function formatXml(xml: string): string {
  const tokens = xml.replace(/>\s+</g, '><').match(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<\/?[^>]+>|[^<]+/g) || [];
  let depth = 0;
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i].trim();
    if (!t) continue;
    const isClose = t.startsWith('</');
    const isSelfClose = t.endsWith('/>') || t.startsWith('<!--') || t.startsWith('<?') || t.startsWith('<!');
    const isOpen = t.startsWith('<') && !isClose && !isSelfClose;
    // Inline text: <a>1</a> stays on one line instead of three.
    if (isOpen) {
      const next = (tokens[i + 1] || '').trim();
      const after = (tokens[i + 2] || '').trim();
      const tagName = t.match(/^<([A-Za-z0-9_.-]+)/)?.[1];
      if (next && !next.startsWith('<') && after === `</${tagName}>`) {
        out.push('  '.repeat(depth) + t + next + after);
        i += 2;
        continue;
      }
    }
    if (isClose) depth = Math.max(0, depth - 1);
    out.push('  '.repeat(depth) + t);
    if (isOpen) depth++;
  }
  return out.join('\n');
}
export function validateXml(xml: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'text/xml');
  const err = doc.querySelector('parsererror');
  if (err) return `INVALID: ${err.textContent?.trim() || 'parse error'}`;
  const countEls = (el: Element): number => 1 + Array.from(el.children).reduce((a, c) => a + countEls(c), 0);
  return `VALID XML. Root element: <${doc.documentElement.tagName}>, ${countEls(doc.documentElement)} element(s), ${doc.documentElement.attributes.length} attribute(s) on root.`;
}
export function jsonToXml(value: unknown, root = 'root', indent = 0): string {
  const pad = '  '.repeat(indent);
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  if (value === null || value === undefined) return `${pad}<${root}/>`;
  if (Array.isArray(value)) return value.map((v) => jsonToXml(v, root, indent)).join('\n');
  if (typeof value === 'object') {
    const kids = Object.entries(value as Record<string, unknown>).map(([k, v]) => jsonToXml(v, k.replace(/[^A-Za-z0-9_.-]/g, '_') || 'item', indent + 1)).join('\n');
    return `${pad}<${root}>\n${kids}\n${pad}</${root}>`;
  }
  return `${pad}<${root}>${esc(String(value))}</${root}>`;
}
export function xmlToJson(xml: string): unknown {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'text/xml');
  const err = doc.querySelector('parsererror');
  if (err) throw new Error(`Invalid XML: ${err.textContent?.trim()}`);
  const conv = (el: Element): unknown => {
    const obj: Record<string, unknown> = {};
    for (const a of Array.from(el.attributes)) obj[`@${a.name}`] = a.value;
    const kids = Array.from(el.children);
    if (!kids.length) {
      const text = el.textContent?.trim() ?? '';
      if (!Object.keys(obj).length) return text;
      if (text) obj['#text'] = text;
      return obj;
    }
    for (const k of kids) {
      const v = conv(k);
      if (k.tagName in obj) {
        if (!Array.isArray(obj[k.tagName])) obj[k.tagName] = [obj[k.tagName]];
        (obj[k.tagName] as unknown[]).push(v);
      } else obj[k.tagName] = v;
    }
    return obj;
  };
  return { [doc.documentElement.tagName]: conv(doc.documentElement) };
}
export function formatHtml(html: string): string {
  const tokens = html.replace(/>\s+</g, '><').match(/<!--[\s\S]*?-->|<[^>]+>|[^<]+/g) || [];
  const voidEls = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
  let depth = 0;
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i].trim();
    if (!t) continue;
    const tag = t.match(/^<\/?([a-zA-Z0-9-]+)/)?.[1]?.toLowerCase();
    const isClose = t.startsWith('</');
    const isOpen = t.startsWith('<') && !isClose && !t.startsWith('<!--') && !t.endsWith('/>') && tag !== undefined && !voidEls.has(tag);
    // Inline text: <p>hi</p> stays on one line instead of three.
    if (isOpen && tag) {
      const next = (tokens[i + 1] || '').trim();
      const after = (tokens[i + 2] || '').trim();
      if (next && !next.startsWith('<') && after.toLowerCase() === `</${tag}>`) {
        out.push('  '.repeat(depth) + t + next + after);
        i += 2;
        continue;
      }
    }
    if (isClose) depth = Math.max(0, depth - 1);
    out.push('  '.repeat(depth) + t);
    if (isOpen) depth++;
  }
  return out.join('\n');
}
export function minifyHtml(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim();
}
export function decodeHtmlEntities(str: string): string {
  const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', copy: '©', reg: '®', trade: '™', hellip: '…', mdash: '—', ndash: '–', laquo: '«', raquo: '»', euro: '€', pound: '£', yen: '¥', cent: '¢', deg: '°', plusmn: '±', times: '×', divide: '÷', frac12: '½', frac14: '¼', frac34: '¾' };
  return str.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (raw, ent: string) => {
    if (ent.startsWith('#x') || ent.startsWith('#')) {
      const cp = ent.startsWith('#x') ? parseInt(ent.slice(2), 16) : parseInt(ent.slice(1), 10);
      return Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : raw;
    }
    return named[ent] ?? raw;
  });
}

// ------------------------------------------------------ JWT / query ------
export function b64uEncode(str: string): string {
  return btoa(unescape(encodeURIComponent(str))).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}
export async function jwtSign(payloadText: string, secret: string): Promise<string> {
  let payload: Record<string, unknown>;
  try {
    const parsed = JSON.parse(payloadText);
    payload = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : { sub: String(parsed) };
  } catch { payload = { sub: payloadText || 'user_123' }; }
  if (payload.iat === undefined) payload.iat = Math.floor(Date.now() / 1000);
  const h = b64uEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const p = b64uEncode(JSON.stringify(payload));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${h}.${p}`)));
  return `${h}.${p}.${btoa(String.fromCharCode(...sig)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')}`;
}
export function queryStringBuild(jsonText: string): string {
  const obj = JSON.parse(jsonText);
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) throw new Error('Expected a JSON object like {"a":1,"b":2}.');
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) params.append(k, String(v));
  return `?${params.toString()}`;
}
export function parseQueryString(qs: string): Record<string, string | string[]> {
  const q = qs.trim().split('#')[0];
  const qIdx = q.indexOf('?');
  const search = qIdx >= 0 ? q.slice(qIdx + 1) : q;
  const params = new URLSearchParams(search);
  const out: Record<string, string | string[]> = Object.create(null);
  for (const [k, v] of params.entries()) {
    if (Object.prototype.hasOwnProperty.call(out, k)) {
      const cur = out[k];
      out[k] = Array.isArray(cur) ? [...cur, v] : [cur, v];
    } else out[k] = v;
  }
  return out;
}
export function utmBuild(url: string, params: Record<string, string>): string {
  const u = new URL(url.trim());
  if (u.protocol !== 'http:' && u.protocol !== 'https:') {
    throw new Error('UTM builder only supports http:// and https:// URLs.');
  }
  for (const [k, v] of Object.entries(params)) if (v) u.searchParams.set(k, v);
  return u.toString();
}

// ------------------------------------------------------------ curl -------
export interface ParsedCurl { method: string; url: string; headers: [string, string][]; body: string }
export function parseCurl(cmd: string): ParsedCurl {
  const tokens: string[] = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(cmd))) tokens.push(m[1] ?? m[2] ?? m[3]);
  let method = 'GET', url = '', body = '';
  const headers: [string, string][] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === '-X' || t === '--request') method = tokens[++i] || method;
    else if (t === '-H' || t === '--header') {
      const h = tokens[++i] || '';
      const idx = h.indexOf(':');
      if (idx > 0) headers.push([h.slice(0, idx).trim(), h.slice(idx + 1).trim()]);
    } else if (t === '-d' || t === '--data' || t === '--data-raw' || t === '--data-binary') { body = tokens[++i] || ''; if (method === 'GET') method = 'POST'; }
    else if (/^https?:\/\//.test(t)) url = t;
    else if (t.startsWith('--data')) body = t.split('=')[1] || '';
  }
  if (!url) throw new Error('No URL found in the curl command.');
  return { method, url, headers, body };
}
export function curlToCode(cmd: string): string {
  const c = parseCurl(cmd);
  const hdrs = c.headers.map(([k, v]) => `  "${k}": "${v}"`).join(',\n');
  const fetchCode = `const res = await fetch("${c.url}", {\n  method: "${c.method}",${c.headers.length ? `\n  headers: {\n${hdrs}\n  },` : ''}${c.body ? `\n  body: ${JSON.stringify(c.body)},` : ''}\n});\nconst data = await res.json();`;
  const pyHeaders = c.headers.map(([k, v]) => `    "${k}": "${v}"`).join(',\n');
  const pyCode = `import requests\nres = requests.request("${c.method}", "${c.url}"${c.headers.length ? `,\n    headers={\n${pyHeaders}\n    }` : ''}${c.body ? `,\n    data=${JSON.stringify(c.body)}` : ''})`;
  return `// JavaScript fetch\n${fetchCode}\n\n# Python requests\n${pyCode}`;
}
export function httpieCommand(method: string, url: string, headers: [string, string][], body: string): string {
  const parts = ['http', method.toUpperCase(), url];
  for (const [k, v] of headers) parts.push(`${k}:${v}`);
  if (body) parts.push(`--raw=${JSON.stringify(body)}`);
  return parts.join(' ');
}

// ------------------------------------------------------ math evaluator ---
// Gamma via the Lanczos approximation (g=7, Numerical Recipes coefficients).
// Used by the scientific calculator's gamma() — factorial for non-integers.
const GAMMA_COEF = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
export function gammaFn(z: number): number {
  if (Number.isInteger(z) && z <= 0) throw new Error('Gamma is undefined at 0 and negative integers.');
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gammaFn(1 - z)); // reflection formula
  const zz = z - 1;
  let x = GAMMA_COEF[0];
  for (let i = 1; i < 9; i++) x += GAMMA_COEF[i] / (zz + i);
  const t = zz + 7.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, zz + 0.5) * Math.exp(-t) * x;
}
export function factFn(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) throw new Error('Factorial needs an integer 0–170.');
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}
function twoArgFn(name: string, a: number, b: number): number {
  if (name === 'nCr' || name === 'nPr') {
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || b > a || a > 170) throw new Error(`${name} needs integers with 0 <= r <= n <= 170.`);
    if (name === 'nCr') {
      const r = Math.min(b, a - b);
      let res = 1;
      for (let i = 1; i <= r; i++) res = (res * (a - r + i)) / i;
      if (!Number.isFinite(res)) throw new Error('nCr exceeded finite numeric range.');
      return Math.round(res);
    }
    let res = 1;
    for (let i = 0; i < b; i++) res *= a - i;
    if (!Number.isFinite(res)) throw new Error('nPr exceeded finite numeric range.');
    return res;
  }
  if (name === 'gcd' || name === 'lcm') {
    if (!Number.isInteger(a) || !Number.isInteger(b)) throw new Error(`${name} needs integers.`);
    let x = Math.abs(a), y = Math.abs(b);
    while (y) { const t = x % y; x = y; y = t; }
    if (name === 'gcd') { if (x === 0) throw new Error('gcd(0, 0) is undefined.'); return x; }
    if (a === 0 || b === 0) return 0;
    return Math.abs(a * b) / x;
  }
  // nthroot(n, x): the n-th root of x. Odd roots accept negative x.
  if (!Number.isInteger(a) || a < 2) throw new Error('nthroot needs an integer root degree ≥ 2.');
  if (b < 0 && a % 2 === 0) throw new Error('An even root of a negative number is not real.');
  return b < 0 ? -Math.pow(-b, 1 / a) : Math.pow(b, 1 / a);
}
export function evaluateMath(expr: string, deg = false): number {
  // deg=true: trig functions take degrees in, inverse trig returns degrees.
  // (Used by the scientific calculators; the math-evaluator tool calls with one arg = radians.)
  let pos = 0;
  const s = expr;
  const skip = () => { while (pos < s.length && /\s/.test(s[pos])) pos++; };
  const parseExpr = (): number => {
    let v = parseTerm();
    for (;;) {
      skip();
      if (s[pos] === '+') { pos++; v += parseTerm(); }
      else if (s[pos] === '-') { pos++; v -= parseTerm(); }
      else break;
    }
    return v;
  };
  const parseTerm = (): number => {
    let v = parseFactor();
    for (;;) {
      skip();
      if (s[pos] === '*') { pos++; v *= parseFactor(); }
      else if (s[pos] === '/') { pos++; v /= parseFactor(); }
      else if (s[pos] === '%') { pos++; v %= parseFactor(); }
      else break;
    }
    return v;
  };
  const parseFactor = (): number => {
    skip();
    if (s[pos] === '-') { pos++; return -parseFactor(); }
    if (s[pos] === '+') { pos++; return parseFactor(); }
    let v = parsePrimary();
    skip();
    if (s[pos] === '!') {
      pos++;
      v = factFn(v);
      skip();
    }
    if (s[pos] === '^') { pos++; v = Math.pow(v, parseFactor()); }
    return v;
  };
  const parsePrimary = (): number => {
    skip();
    if (s[pos] === '(') { pos++; const v = parseExpr(); skip(); if (s[pos] !== ')') throw new Error('Missing closing parenthesis.'); pos++; return v; }
    const fn2 = s.slice(pos).match(/^(nCr|nPr|gcd|lcm|nthroot)\s*\(/);
    if (fn2) {
      pos += fn2[0].length; // past "nCr(" — the match includes the open paren
      const a = parseExpr();
      skip();
      if (s[pos] !== ',') throw new Error(`Missing , in ${fn2[1]}(a, b).`);
      pos++;
      const b = parseExpr();
      skip();
      if (s[pos] !== ')') throw new Error(`Missing ) after ${fn2[1]}(a, b).`);
      pos++;
      return twoArgFn(fn2[1], a, b);
    }
    const fn = s.slice(pos).match(/^(sqrt|abs|sin|cos|tan|asin|acos|atan|sinh|cosh|tanh|log2|log|ln|exp|cbrt|floor|ceil|round|gamma)\s*\(/);
    if (fn) {
      pos += fn[0].length; // past "sqrt(" — the match includes the open paren
      const arg = parseExpr();
      skip();
      if (s[pos] !== ')') throw new Error(`Missing ) after ${fn[1]}(.`);
      pos++;
      if (fn[1] === 'gamma') return gammaFn(arg);
      const fns: Record<string, (x: number) => number> = { sqrt: Math.sqrt, abs: Math.abs, sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, log2: Math.log2, log: Math.log10, ln: Math.log, exp: Math.exp, cbrt: Math.cbrt, floor: Math.floor, ceil: Math.ceil, round: Math.round };
      if (deg && (fn[1] === 'sin' || fn[1] === 'cos' || fn[1] === 'tan')) return fns[fn[1]]((arg * Math.PI) / 180);
      if (deg && (fn[1] === 'asin' || fn[1] === 'acos' || fn[1] === 'atan')) return (fns[fn[1]](arg) * 180) / Math.PI;
      return fns[fn[1]](arg);
    }
    const num = s.slice(pos).match(/^\d*\.?\d+(?:[eE][+-]?\d+)?/);
    if (num) { pos += num[0].length; return parseFloat(num[0]); }
    const word = s.slice(pos).match(/^(pi|e)\b/);
    if (word) { pos += word[0].length; return word[0] === 'pi' ? Math.PI : Math.E; }
    throw new Error(`Unexpected token at position ${pos}: "${s.slice(pos, pos + 10)}"`);
  };
  const v = parseExpr();
  skip();
  if (pos < s.length) throw new Error(`Unexpected trailing input: "${s.slice(pos)}"`);
  if (!Number.isFinite(v)) throw new Error('Result is not a finite number.');
  return v;
}

// ---------------------------------------------------------------- cron ---
const CRON_RANGES: [number, number][] = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]];
const CRON_NAMES: [string[], string[]] = [
  ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'],
  ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
];
function parseCronField(field: string, idx: number): Set<number> {
  const [lo, hi] = CRON_RANGES[idx];
  const out = new Set<number>();
  const names = idx === 3 ? CRON_NAMES[0] : idx === 4 ? CRON_NAMES[1] : null;
  const norm = (tok: string): number => {
    const t = tok.toLowerCase();
    if (names) { const ni = names.indexOf(t.slice(0, 3)); if (ni >= 0) return idx === 3 ? ni + 1 : ni; }
    const n = parseInt(t, 10);
    if (Number.isNaN(n)) throw new Error(`Bad cron token: ${tok}`);
    return n;
  };
  for (const part of field.split(',')) {
    let [range, stepStr] = part.split('/');
    const step = stepStr ? parseInt(stepStr, 10) : 1;
    if (!step || step < 1) throw new Error(`Bad cron step in: ${part}`);
    let a: number, b: number;
    if (range === '*') { a = lo; b = hi; }
    else if (range.includes('-')) { const [x, y] = range.split('-'); a = norm(x); b = norm(y); }
    else { a = norm(range); b = a; }
    for (let v = a; v <= b; v += step) out.add(idx === 4 && v === 7 ? 0 : v);
  }
  return out;
}
export function parseCron(expr: string): Set<number>[] {
  const fields = expr.trim().split(/\s+/);
  if (fields.length !== 5) throw new Error('Cron needs exactly 5 fields: minute hour day-of-month month day-of-week.');
  return fields.map((f, i) => parseCronField(f, i));
}
function cronPlainEnglish(sets: [Set<number>, Set<number>, Set<number>, Set<number>, Set<number>]): string {
  const [mins, hours, doms, months, dows] = sets;
  const full = (s: Set<number>, lo: number, hi: number) => s.size === hi - lo + 1;
  const sorted = (s: Set<number>) => [...s].sort((a, b) => a - b);
  // Evenly-spaced set starting at the field minimum (the */n form).
  const stepOf = (s: Set<number>, lo: number): number | null => {
    const arr = sorted(s);
    if (arr.length < 2 || arr[0] !== lo) return null;
    const step = arr[1] - arr[0];
    if (step <= 0) return null;
    for (let i = 1; i < arr.length; i++) if (arr[i] - arr[i - 1] !== step) return null;
    return step;
  };
  const hh = (h: number) => String(h).padStart(2, '0') + ':00';
  const mm = (m: number) => String(m).padStart(2, '0');
  const dowNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (full(mins, 0, 59) && full(hours, 0, 23) && full(doms, 1, 31) && full(months, 1, 12) && full(dows, 0, 6)) return 'Runs every minute.';
  const mStep = stepOf(mins, 0);
  if (mStep !== null && full(hours, 0, 23) && full(doms, 1, 31) && full(months, 1, 12) && full(dows, 0, 6)) return `Runs every ${mStep} minutes.`;
  if (mins.size === 1 && full(doms, 1, 31) && full(months, 1, 12) && full(dows, 0, 6)) {
    const m = sorted(mins)[0];
    const hStep = stepOf(hours, 0);
    if (hStep !== null) return `Runs every ${hStep} hours at minute ${m}.`;
    if (hours.size === 1) return `Runs daily at ${hh(sorted(hours)[0]).slice(0, 2)}:${mm(m)}.`;
  }
  if (mins.size === 1 && hours.size === 1) {
    const time = `${hh(sorted(hours)[0]).slice(0, 2)}:${mm(sorted(mins)[0])}`;
    if (dows.size === 1 && !full(dows, 0, 6)) return `Runs at ${time} on ${['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'][sorted(dows)[0]]}.`;
    if (doms.size === 1 && !full(doms, 1, 31)) return `Runs at ${time} on day ${sorted(doms)[0]} of the month.`;
    if ([...dows].sort().join(',') === '1,2,3,4,5') return `Runs at ${time} on weekdays (Mon–Fri).`;
    if ([...dows].sort().join(',') === '0,6') return `Runs at ${time} on weekends.`;
  }
  // Compositional fallback.
  const minPart = full(mins, 0, 59) ? 'every minute' : mStep !== null ? `every ${mStep} minutes` : mins.size === 1 ? `at minute ${sorted(mins)[0]}` : `at minutes ${sorted(mins).join(', ')}`;
  const hourPart = full(hours, 0, 23) ? '' : stepOf(hours, 0) !== null ? ` every ${stepOf(hours, 0)} hours` : hours.size === 1 ? ` at ${hh(sorted(hours)[0])}` : ` at hours ${sorted(hours).join(', ')}`;
  const dowPart = full(dows, 0, 6) ? '' : [...dows].sort().join(',') === '1,2,3,4,5' ? ' on weekdays' : [...dows].sort().join(',') === '0,6' ? ' on weekends' : ` on ${sorted(dows).map((d) => dowNames[d]).join(', ')}`;
  const domPart = full(doms, 1, 31) ? '' : doms.size === 1 ? ` on day ${sorted(doms)[0]} of the month` : ` on days ${sorted(doms).join(', ')} of the month`;
  const monthPart = full(months, 1, 12) ? '' : ` in ${sorted(months).map((m) => monthNames[m]).join(', ')}`;
  return `Runs ${minPart}${hourPart}${dowPart}${domPart}${monthPart}.`;
}

export function cronExplain(expr: string): string {
  const sets = parseCron(expr);
  const [mins, hours, doms, months, dows] = sets;
  const fmtSet = (set: Set<number>, lo: number, hi: number, names?: string[]): string => {
    if (set.size === hi - lo + 1) return 'every';
    const arr = [...set].sort((a, b) => a - b);
    return arr.map((v) => (names ? names[v] : String(v))).join(', ');
  };
  const parts: string[] = [];
  parts.push(`minute: ${fmtSet(mins, 0, 59)}`);
  parts.push(`hour: ${fmtSet(hours, 0, 23)}`);
  parts.push(`day of month: ${fmtSet(doms, 1, 31)}`);
  parts.push(`month: ${fmtSet(months, 1, 12, ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])}`);
  parts.push(`day of week: ${fmtSet(dows, 0, 6, ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])}`);
  return `${cronPlainEnglish(sets)}\n\n${parts.join(' · ')}`;
}
export function cronNextRuns(expr: string, count = 5, from = new Date()): Date[] {
  const [mins, hours, doms, months, dows] = parseCron(expr);
  const out: Date[] = [];
  const d = new Date(from.getTime() + 60000);
  d.setSeconds(0, 0);
  let guard = 0;
  while (out.length < count && guard++ < 525600) {
    if (mins.has(d.getMinutes()) && hours.has(d.getHours()) && doms.has(d.getDate()) && months.has(d.getMonth() + 1) && dows.has(d.getDay())) out.push(new Date(d));
    d.setMinutes(d.getMinutes() + 1);
  }
  if (out.length < count) throw new Error('No upcoming runs found in the next year — check the expression.');
  return out;
}

// ---------------------------------------------------------------- TOTP ---
export async function totpCode(secretB32: string, digits = 6, period = 30, at = Date.now()): Promise<{ code: string; secondsLeft: number }> {
  const keyBytes = base32Decode(secretB32);
  const counter = Math.floor(at / 1000 / period);
  const msg = new DataView(new ArrayBuffer(8));
  msg.setUint32(0, Math.floor(counter / 0x100000000));
  msg.setUint32(4, counter >>> 0);
  const key = await crypto.subtle.importKey('raw', keyBytes as unknown as ArrayBuffer, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg.buffer));
  const off = sig[sig.length - 1] & 0x0f;
  const code = ((sig[off] & 0x7f) << 24 | (sig[off + 1] & 0xff) << 16 | (sig[off + 2] & 0xff) << 8 | (sig[off + 3] & 0xff)) % Math.pow(10, digits);
  return { code: String(code).padStart(digits, '0'), secondsLeft: period - Math.floor(at / 1000) % period };
}

// ------------------------------------------------------------- TOML ------
export function parseToml(text: string): Record<string, unknown> {
  const root: Record<string, unknown> = {};
  let cur: Record<string, unknown> = root;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const sec = line.match(/^\[([^\]]+)\]$/);
    if (sec) {
      cur = root;
      for (const part of sec[1].split('.')) { if (typeof cur[part] !== 'object' || cur[part] === null) cur[part] = {}; cur = cur[part] as Record<string, unknown>; }
      continue;
    }
    const m = line.match(/^([A-Za-z0-9_-]+)\s*=\s*(.+)$/);
    if (!m) throw new Error(`Cannot parse TOML line: ${line}`);
    const [, k, vRaw] = m;
    const v = vRaw.trim();
    let val: unknown;
    if (v.startsWith('"') && v.endsWith('"')) val = JSON.parse(v);
    else if (v.startsWith("'") && v.endsWith("'")) val = v.slice(1, -1);
    else if (v.startsWith('[') && v.endsWith(']')) val = v.slice(1, -1).split(',').map((x) => parseTomlScalar(x.trim()));
    else val = parseTomlScalar(v);
    cur[k] = val;
  }
  return root;
}
function parseTomlScalar(v: string): unknown {
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^-?\d+$/.test(v)) return parseInt(v, 10);
  if (/^-?\d*\.\d+$/.test(v)) return parseFloat(v);
  return v;
}
export function toToml(value: unknown, prefix = ''): string {
  if (typeof value !== 'object' || value === null) return '';
  const lines: string[] = [];
  const sections: [string, Record<string, unknown>][] = [];
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) sections.push([prefix ? `${prefix}.${k}` : k, v as Record<string, unknown>]);
    else if (Array.isArray(v)) lines.push(`${k} = [${v.map((x) => typeof x === 'string' ? `"${x}"` : String(x)).join(', ')}]`);
    else if (typeof v === 'string') lines.push(`${k} = "${v.replace(/"/g, '\\"')}"`);
    else lines.push(`${k} = ${String(v)}`);
  }
  for (const [name, obj] of sections) {
    lines.push('', `[${name}]`, toToml(obj, name));
  }
  return lines.join('\n').trim();
}
export function yamlTreeLines(value: unknown, prefix = ''): string[] {
  // Tree glyphs (├─ └─ │) so the viewer is visibly a tree, not the input echo.
  // (First version printed plain "key: value" lines — identical to the input
  // for flat YAML, which the live re-test rightly called an echo.)
  const lines: string[] = [];
  const walk = (v: unknown, pfx: string): void => {
    if (v === null || typeof v !== 'object') { lines.push(`${pfx}${String(v)}`); return; }
    if (Array.isArray(v)) {
      if (!v.length) { lines.push(`${pfx}[]`); return; }
      v.forEach((item, i) => {
        const isLast = i === v.length - 1;
        const bp = pfx + (isLast ? '└─ ' : '├─ ');
        const cp = pfx + (isLast ? '   ' : '│  ');
        if (item !== null && typeof item === 'object') walk(item, cp);
        else lines.push(`${bp}${String(item)}`);
      });
      return;
    }
    const entries = Object.entries(v as Record<string, unknown>);
    if (!entries.length) { lines.push(`${pfx}{}`); return; }
    entries.forEach(([k, val], i) => {
      const isLast = i === entries.length - 1;
      const bp = pfx + (isLast ? '└─ ' : '├─ ');
      const cp = pfx + (isLast ? '   ' : '│  ');
      if (val !== null && typeof val === 'object') {
        lines.push(`${bp}${k}:`);
        walk(val, cp);
      } else {
        lines.push(`${bp}${k}: ${String(val)}`);
      }
    });
  };
  walk(value, prefix);
  return lines;
}

// -------------------------------------------------------- GraphQL / API --
export function formatGraphql(q: string): string {
  const min = q.replace(/\s+/g, ' ').trim();
  let depth = 0;
  let out = '';
  for (let i = 0; i < min.length; i++) {
    const c = min[i];
    if (c === '{') { depth++; out += ' {\n' + '  '.repeat(depth); }
    else if (c === '}') { depth = Math.max(0, depth - 1); out += '\n' + '  '.repeat(depth) + '}'; }
    else if (c === ' ' && (min[i - 1] === '{' || min[i - 1] === '}' || min[i + 1] === '}')) continue;
    else out += c;
  }
  return out.replace(/\n\s*\n/g, '\n').trim();
}
export function inspectOpenApi(specText: string): string {
  const spec = JSON.parse(specText);
  const info = spec.info || {};
  const lines = [`${info.title || 'API'} ${info.version ? `v${info.version}` : ''}${info.description ? ` — ${info.description}` : ''}`];
  const paths = spec.paths || {};
  const methods = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'];
  let count = 0;
  for (const [path, ops] of Object.entries(paths as Record<string, Record<string, Record<string, unknown>>>)) {
    for (const m of methods) {
      if (ops[m]) {
        const op = ops[m];
        count++;
        const params = Array.isArray(op.parameters) ? ` [${(op.parameters as { name: string }[]).map((p) => p.name).join(', ')}]` : '';
        lines.push(`${m.toUpperCase().padEnd(6)} ${path}${op.summary ? ` — ${op.summary}` : ''}${params}`);
      }
    }
  }
  lines.unshift(`Endpoints: ${count}`);
  return lines.join('\n');
}

// ------------------------------------------------------------- phone -----
const COUNTRY_CODES: [string, string, number[]][] = [
  ['1', 'United States / Canada (NANP)', [10]],
  ['44', 'United Kingdom', [10]],
  ['91', 'India', [10]],
  ['61', 'Australia', [9]],
  ['81', 'Japan', [10]],
  ['49', 'Germany', [10, 11]],
  ['33', 'France', [9]],
  ['39', 'Italy', [9, 10]],
  ['34', 'Spain', [9]],
  ['31', 'Netherlands', [9]],
  ['41', 'Switzerland', [9]],
  ['46', 'Sweden', [9]],
  ['47', 'Norway', [8]],
  ['45', 'Denmark', [8]],
  ['351', 'Portugal', [9]],
  ['353', 'Ireland', [9]],
  ['61', 'Australia', [9]],
  ['64', 'New Zealand', [8, 9]],
  ['82', 'South Korea', [9, 10]],
  ['86', 'China', [11]],
  ['7', 'Russia / Kazakhstan', [10]],
  ['55', 'Brazil', [10, 11]],
  ['52', 'Mexico', [10]],
  ['27', 'South Africa', [9]],
  ['971', 'UAE', [9]],
  ['966', 'Saudi Arabia', [9]],
  ['65', 'Singapore', [8]],
  ['60', 'Malaysia', [9, 10]],
  ['62', 'Indonesia', [9, 10, 11]],
  ['63', 'Philippines', [10]],
  ['84', 'Vietnam', [9, 10]],
  ['66', 'Thailand', [9]],
  ['90', 'Turkey', [10]],
  ['48', 'Poland', [9]],
  ['380', 'Ukraine', [9]],
  ['972', 'Israel', [9]],
  ['20', 'Egypt', [9, 10]],
  ['234', 'Nigeria', [10]],
  ['254', 'Kenya', [9]],
];
export function parsePhone(input: string): string {
  const raw = input.trim();
  let digits = raw.replace(/[^\d+]/g, '');
  if (!digits.startsWith('+')) {
    if (digits.startsWith('00')) digits = '+' + digits.slice(2);
    else throw new Error('Enter an international number starting with + (e.g. +1 415 555 0132).');
  }
  const num = digits.slice(1);
  let match: [string, string, number[]] | null = null;
  for (const cc of COUNTRY_CODES) if (num.startsWith(cc[0]) && (!match || cc[0].length > match[0].length)) match = cc;
  if (!match) return `E.164: +${num}\nCountry: unknown calling code (not in the built-in table)\nNational number: ${num}`;
  const [code, name, lens] = match;
  const national = num.slice(code.length);
  const valid = lens.includes(national.length);
  const intl = `+${code} ${national.replace(/(\d{3})(?=\d)/g, '$1 ')}`.trim();
  return [
    `E.164: +${code}${national}`,
    `International: ${intl}`,
    `National: ${national}`,
    `Country: ${name} (+${code})`,
    `National length: ${national.length} digits (expected ${lens.join(' or ')})`,
    `Valid: ${valid ? 'YES — length matches' : 'NO — length does not match the expected length(s)'}`,
  ].join('\n');
}

// ------------------------------------------------------- misc transforms -
export function rotTransform(text: string, mode: 'rot13' | 'rot47' | 'reverse' | 'atbash'): string {
  if (mode === 'reverse') return Array.from(text).reverse().join('');
  if (mode === 'atbash') return Array.from(text).map((c) => {
    if (/[a-z]/.test(c)) return String.fromCharCode(122 - (c.charCodeAt(0) - 97));
    if (/[A-Z]/.test(c)) return String.fromCharCode(90 - (c.charCodeAt(0) - 65));
    return c;
  }).join('');
  const base = mode === 'rot13' ? 13 : 47;
  return Array.from(text).map((c) => {
    const code = c.charCodeAt(0);
    if (mode === 'rot13') {
      if (code >= 97 && code <= 122) return String.fromCharCode(((code - 97 + 13) % 26) + 97);
      if (code >= 65 && code <= 90) return String.fromCharCode(((code - 65 + 13) % 26) + 65);
      return c;
    }
    if (code >= 33 && code <= 126) return String.fromCharCode(33 + ((code - 33 + 47) % 94));
    return c;
  }).join('');
}
export function ulidDecode(ulid: string): string {
  const chars = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const u = ulid.trim().toUpperCase();
  if (!/^[0-7][0-9A-HJKMNP-TV-Z]{25}$/.test(u)) throw new Error('Not a valid ULID (26 Crockford base32 chars, first char 0–7).');
  let ms = 0;
  for (let i = 0; i < 10; i++) ms = ms * 32 + chars.indexOf(u[i]);
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) throw new Error('ULID timestamp out of valid Date range.');
  return `Timestamp: ${ms} ms since epoch\nDate (UTC): ${d.toISOString()}\nDate (local): ${d.toString()}\nRandom part: ${u.slice(10)}`;
}
const FIRST_NAMES = ['Aarav', 'Maya', 'Liam', 'Sofia', 'Noah', 'Aisha', 'Ethan', 'Zoe', 'Lucas', 'Ivy', 'Arjun', 'Nora', 'Felix', 'Lena', 'Omar', 'Ruby', 'Kai', 'Elena', 'Ravi', 'Clara', 'Diego', 'Amara', 'Hugo', 'Tara', 'Jonas', 'Priya', 'Marco', 'Lila', 'Sana', 'Owen'];
const LAST_NAMES = ['Sharma', 'Patel', 'Garcia', 'Kim', 'Novak', 'Ali', 'Singh', 'Muller', 'Rossi', 'Tanaka', 'Dubois', 'Silva', 'Khan', 'Okafor', 'Larsen', 'Costa', 'Mehta', 'Ivanov', 'Nakamura', 'Fischer'];
export function randomNames(count: number): string {
  const out: string[] = [];
  for (let i = 0; i < Math.min(count, 50); i++) {
    out.push(`${FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)]}`);
  }
  return out.join('\n');
}
export function listConvert(input: string, mode: 'lines-to-csv' | 'lines-to-json' | 'lines-to-bullets' | 'csv-to-lines' | 'json-to-lines' | 'sort-unique' | 'numbered'): string {
  const lines = input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (mode === 'lines-to-csv') return lines.join(', ');
  if (mode === 'lines-to-json') return JSON.stringify(lines, null, 2);
  if (mode === 'lines-to-bullets') return lines.map((l) => `- ${l}`).join('\n');
  if (mode === 'csv-to-lines') return input.split(',').map((x) => x.trim()).filter(Boolean).join('\n');
  if (mode === 'json-to-lines') {
    const arr = JSON.parse(input);
    if (!Array.isArray(arr)) throw new Error('Expected a JSON array.');
    return arr.map((x) => String(x)).join('\n');
  }
  if (mode === 'sort-unique') return Array.from(new Set(lines)).sort().join('\n');
  return lines.map((l, i) => `${i + 1}. ${l}`).join('\n');
}
export function etaCalc(distanceKm: number, speedKmh: number, startIso = ''): string {
  if (!(distanceKm > 0) || !(speedKmh > 0)) throw new Error('Distance and speed must both be positive numbers.');
  const hours = distanceKm / speedKmh;
  const totalMin = Math.round(hours * 60);
  const h = Math.floor(totalMin / 60), m = totalMin % 60;
  const lines = [`Distance: ${distanceKm} km`, `Speed: ${speedKmh} km/h`, `Travel time: ${h}h ${m}m (${totalMin} minutes)`];
  if (startIso) {
    const start = new Date(startIso);
    if (!Number.isNaN(start.getTime())) lines.push(`Depart: ${start.toLocaleString()}`, `Arrive: ${new Date(start.getTime() + totalMin * 60000).toLocaleString()}`);
  } else {
    lines.push(`Arrive (from now): ${new Date(Date.now() + totalMin * 60000).toLocaleString()}`);
  }
  return lines.join('\n');
}
export function emailSignatureHtml(fields: { name: string; title: string; company: string; email: string; phone: string; website: string }): string {
  const esc = (s: string) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const safeMail = (m: string): string => {
    const t = String(m || '').trim();
    // Reject any query/fragment/header/control chars (?, #, &, ;, ,, %, whitespace, CR/LF) so mailto: cannot inject bcc/subject/body headers.
    if (!t || t.length > 254 || /[?#&;,%"'<>\s\u0000-\u001f\u007f]/.test(t)) return '';
    return /^[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(t) ? esc(t) : '';
  };
  const safeWeb = (u: string): string => {
    const t = String(u || '').trim();
    if (!t || /[\u0000-\u001f\u007f\s]/.test(t)) return '';
    let candidate = t;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(candidate)) {
      if (!/^[A-Za-z0-9.-]+\.[A-Za-z]{2,}(?:[/?#].*)?$/.test(candidate)) return '';
      candidate = 'https://' + candidate;
    }
    try {
      const parsed = new URL(candidate);
      if ((parsed.protocol === 'https:' || parsed.protocol === 'http:') && !parsed.username && !parsed.password && parsed.hostname.includes('.')) {
        return esc(parsed.href);
      }
    } catch { /* invalid URL */ }
    return '';
  };
  const name = esc(fields.name);
  const title = esc(fields.title);
  const company = esc(fields.company);
  const emailHref = safeMail(fields.email);
  const emailText = esc(fields.email);
  const phone = esc(fields.phone);
  const webHref = safeWeb(fields.website);
  const webText = esc(fields.website);
  return `<table cellpadding="0" cellspacing="0" style="font-family: Arial, sans-serif; font-size: 14px; color: #222;">
  <tr><td style="font-size: 16px; font-weight: bold;">${name}</td></tr>
  <tr><td style="color: #555;">${title}${company ? ` · ${company}` : ''}</td></tr>
  <tr><td style="padding-top: 6px;">${emailHref ? `<a href="mailto:${emailHref}" style="color: #1a73e8; text-decoration: none;">${emailText}</a>` : emailText}${phone ? ` · ${phone}` : ''}</td></tr>
  ${webHref ? `<tr><td><a href="${webHref}" rel="noopener noreferrer" style="color: #1a73e8; text-decoration: none;">${webText}</a></td></tr>` : (webText ? `<tr><td>${webText}</td></tr>` : '')}
</table>`;
}

// ------------------------------------------------------------- BIP39 -----
export async function bip39Generate(strengthBits = 128): Promise<string> {
  if (![128, 160, 192, 224, 256].includes(strengthBits)) throw new Error('Strength must be 128/160/192/224/256 bits.');
  const entropy = crypto.getRandomValues(new Uint8Array(strengthBits / 8));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', entropy as unknown as ArrayBuffer));
  const csBits = strengthBits / 32;
  const bits: number[] = [];
  for (const b of entropy) for (let i = 7; i >= 0; i--) bits.push((b >> i) & 1);
  for (let i = 0; i < csBits; i++) bits.push((hash[0] >> (7 - i)) & 1);
  const words: string[] = [];
  for (let i = 0; i < bits.length; i += 11) {
    let idx = 0;
    for (let j = 0; j < 11; j++) idx = (idx << 1) | bits[i + j];
    words.push(BIP39_WORDS[idx]);
  }
  return words.join(' ');
}
export async function bip39Validate(mnemonic: string): Promise<string> {
  const words = mnemonic.trim().toLowerCase().split(/\s+/);
  if (![12, 15, 18, 21, 24].includes(words.length)) return `INVALID: ${words.length} words — a mnemonic has 12, 15, 18, 21 or 24 words.`;
  const bad = words.filter((w) => !BIP39_WORDS.includes(w));
  if (bad.length) return `INVALID: not in the BIP-39 wordlist: ${bad.join(', ')}`;
  const bits: number[] = [];
  for (const w of words) {
    const idx = BIP39_WORDS.indexOf(w);
    for (let i = 10; i >= 0; i--) bits.push((idx >> i) & 1);
  }
  const entBits = Math.floor(bits.length * 32 / 33);
  const csBits = bits.length - entBits;
  const entropy = new Uint8Array(entBits / 8);
  for (let i = 0; i < entBits; i++) if (bits[i]) entropy[Math.floor(i / 8)] |= 1 << (7 - (i % 8));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', entropy as unknown as ArrayBuffer));
  let ok = true;
  for (let i = 0; i < csBits; i++) if (bits[entBits + i] !== ((hash[0] >> (7 - i)) & 1)) { ok = false; break; }
  return ok
    ? `VALID BIP-39 mnemonic: ${words.length} words (${entBits}-bit entropy, checksum OK).`
    : 'INVALID: checksum mismatch — one or more words are wrong or out of order.';
}

// ------------------------------------------------------------ FIGlet -----
export interface FigletFont { height: number; hardblank: string; glyphs: Map<number, string[]> }
export function parseFigletFont(flfText: string): FigletFont {
  const lines = flfText.split(/\r?\n/);
  const header = lines[0].match(/^flf2a\$ (\d+) (\d+) (\d+) (\d+) (\d+)/);
  if (!header) throw new Error('Not a FIGlet font file.');
  const height = parseInt(header[1], 10);
  const hardblank = String.fromCharCode(parseInt(header[2], 10) === 0 ? 32 : parseInt(header[2], 10));
  const commentLines = parseInt(header[5], 10);
  const endmark = lines[commentLines + 1 + height - 1]?.slice(-1) || '@';
  const glyphs = new Map<number, string[]>();
  let idx = commentLines + 1;
  for (let code = 32; code <= 126; code++) {
    const rows: string[] = [];
    for (let r = 0; r < height; r++) {
      const raw = lines[idx++] ?? '';
      rows.push(raw.endsWith(endmark) ? raw.slice(0, -1) : raw);
    }
    glyphs.set(code, rows);
  }
  return { height, hardblank, glyphs };
}
export function renderFiglet(text: string, font: FigletFont): string {
  const rows: string[] = Array(font.height).fill('');
  for (const ch of text) {
    const glyph = font.glyphs.get(ch.charCodeAt(0)) || font.glyphs.get(63)!;
    for (let r = 0; r < font.height; r++) rows[r] += glyph[r].replaceAll(font.hardblank, ' ') + '  ';
  }
  return rows.map((r) => r.replace(/\s+$/, '')).join('\n');
}
let figletCache: FigletFont | null = null;
export async function loadFigletFont(): Promise<FigletFont> {
  if (figletCache) return figletCache;
  const res = await fetch('https://cdn.jsdelivr.net/npm/figlet@1.7.0/fonts/Standard.flf');
  if (!res.ok) throw new Error('Could not load the FIGlet Standard font.');
  figletCache = parseFigletFont(await res.text());
  return figletCache;
}
