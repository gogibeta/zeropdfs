/**
 * Real 1D barcode encoders — EAN-13, UPC-A, EAN-8, Code 128 (set B),
 * Code 39 and ITF-14. The old tool drew fake bars from character codes;
 * these emit real symbologies with correct check digits, so the codes scan.
 *
 * Pattern tables are the standard symbology tables, extracted from the ZXing
 * decoders already bundled in this repo (@zxing/library) — the same numbers
 * those decoders use to read the codes back, so encode/decode agree by
 * construction (Code128Reader.CODE_PATTERNS, Code39Reader.CHARACTER_ENCODINGS,
 * AbstractUPCEANReader.L_PATTERNS, ITFReader.PATTERNS, EAN13Reader parity).
 */

export type BarcodeFormat = 'ean13' | 'upca' | 'ean8' | 'code128' | 'code39' | 'itf14';

export interface BarcodeResult {
  /** One entry per module: true = black bar. Includes quiet zones. */
  modules: boolean[];
  /** Human-readable text, with the computed check digit included. */
  text: string;
  format: BarcodeFormat;
}

export const BARCODE_FORMATS: { id: BarcodeFormat; label: string; hint: string; placeholder: string }[] = [
  { id: 'ean13', label: 'EAN-13', hint: '12 digits (check digit added) or 13 digits', placeholder: '400638133393' },
  { id: 'upca', label: 'UPC-A', hint: '11 digits (check digit added) or 12 digits', placeholder: '03600029145' },
  { id: 'ean8', label: 'EAN-8', hint: '7 digits (check digit added) or 8 digits', placeholder: '9638507' },
  { id: 'code128', label: 'Code 128', hint: 'Any printable text (letters, digits, symbols)', placeholder: 'ZEROPDF-2026' },
  { id: 'code39', label: 'Code 39', hint: 'A–Z, 0–9, space and - . $ / + %', placeholder: 'ZEROPDF-2026' },
  { id: 'itf14', label: 'ITF-14', hint: '13 digits (check digit added) or 14 digits', placeholder: '1234567890123' },
];

/** GTIN check digit (EAN-13 / UPC-A / EAN-8 / ITF-14). */
export function gtinCheckDigit(payload: string): string {
  const total = payload.length + 1;
  let sum = 0;
  for (let i = 0; i < payload.length; i++) {
    const d = payload.charCodeAt(i) - 48;
    sum += d * ((total - i) % 2 === 0 ? 3 : 1);
  }
  return String((10 - (sum % 10)) % 10);
}

function isDigits(v: string): boolean { return /^[0-9]+$/.test(v); }

/** Validate + normalise the input for a format. Returns an error string, or null when OK. */
export function validateBarcode(format: BarcodeFormat, raw: string): string | null {
  const v = raw.trim();
  if (!v) return 'Enter a value first.';
  if (format === 'ean13' || format === 'upca' || format === 'ean8' || format === 'itf14') {
    const need = format === 'ean13' ? [12, 13] : format === 'upca' ? [11, 12] : format === 'ean8' ? [7, 8] : [13, 14];
    if (!isDigits(v)) return 'Only digits 0–9 are allowed for this format.';
    if (!need.includes(v.length)) return `Enter ${need.join(' or ')} digits (${format === 'ean13' ? '12 + check digit' : format === 'upca' ? '11 + check digit' : format === 'ean8' ? '7 + check digit' : '13 + check digit'}).`;
    if (v.length === need[1] && gtinCheckDigit(v.slice(0, -1)) !== v.slice(-1)) {
      return `Check digit is wrong — it should be ${gtinCheckDigit(v.slice(0, -1))} (last digit).`;
    }
    return null;
  }
  if (format === 'code128') {
    if ([...v].some((ch) => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) > 126)) return 'Code 128 here takes printable ASCII (space to ~).';
    return null;
  }
  // code39
  if (/[^0-9A-Z\-\. \$\/\+%]/.test(v.toUpperCase())) return 'Code 39 takes A–Z, 0–9, space and - . $ / + % only.';
  return null;
}


// ---- EAN / UPC ----
// L_PATTERNS are run-lengths starting with a WHITE run (e.g. digit 0 =
// 0001101 -> 3 white, 2 black, 1 white, 1 black). G = L with the RUN-LENGTHS
// reversed (ZXing UPCEANReader: reversedWidths), R = L inverted.
// NOTE: reversing the BIT string is NOT the same as reversing the runs —
// reverse(0001101) = 1011000 is not a valid digit code and will not scan;
// the correct G0 is 0100111 (runs [1,1,2,3] from [3,2,1,1]).
const L_PATTERNS: number[][] = [[3,2,1,1],[2,2,2,1],[2,1,2,2],[1,4,1,1],[1,1,3,2],[1,2,3,1],[1,1,1,4],[1,3,1,2],[1,2,1,3],[3,1,1,2]];
const FIRST_DIGIT_PARITY = [0x00, 0x0b, 0x0d, 0x0e, 0x13, 0x19, 0x1c, 0x15, 0x16, 0x1a];

function runsToBits(runs: number[], startBlack: boolean): boolean[] {
  const bits: boolean[] = [];
  let black = startBlack;
  for (const w of runs) { for (let i = 0; i < w; i++) bits.push(black); black = !black; }
  return bits;
}

function eanDigitBits(d: number, code: 'L' | 'G' | 'R'): boolean[] {
  const l = runsToBits(L_PATTERNS[d], false);
  if (code === 'L') return l;
  if (code === 'G') return runsToBits([...L_PATTERNS[d]].reverse(), false);
  return l.map((b) => !b);
}

function ean13Modules(digits13: string): boolean[] {
  const bits: boolean[] = [true, false, true]; // start guard
  const parity = FIRST_DIGIT_PARITY[Number(digits13[0])];
  for (let i = 0; i < 6; i++) {
    const d = Number(digits13[i + 1]);
    bits.push(...eanDigitBits(d, (parity >> (5 - i)) & 1 ? 'G' : 'L'));
  }
  bits.push(false, true, false, true, false); // middle guard
  for (let i = 7; i < 13; i++) bits.push(...eanDigitBits(Number(digits13[i]), 'R'));
  bits.push(true, false, true); // end guard
  return bits;
}

function ean8Modules(digits8: string): boolean[] {
  const bits: boolean[] = [true, false, true];
  for (let i = 0; i < 4; i++) bits.push(...eanDigitBits(Number(digits8[i]), 'L'));
  bits.push(false, true, false, true, false);
  for (let i = 4; i < 8; i++) bits.push(...eanDigitBits(Number(digits8[i]), 'R'));
  bits.push(true, false, true);
  return bits;
}

// ---- Code 128 (set B) ----
// Each symbol is 6 widths (bar, space, bar, space, bar, space); stop is 7.
const CODE128_PATTERNS: number[][] = [[2,1,2,2,2,2],[2,2,2,1,2,2],[2,2,2,2,2,1],[1,2,1,2,2,3],[1,2,1,3,2,2],[1,3,1,2,2,2],[1,2,2,2,1,3],[1,2,2,3,1,2],[1,3,2,2,1,2],[2,2,1,2,1,3],[2,2,1,3,1,2],[2,3,1,2,1,2],[1,1,2,2,3,2],[1,2,2,1,3,2],[1,2,2,2,3,1],[1,1,3,2,2,2],[1,2,3,1,2,2],[1,2,3,2,2,1],[2,2,3,2,1,1],[2,2,1,1,3,2],[2,2,1,2,3,1],[2,1,3,2,1,2],[2,2,3,1,1,2],[3,1,2,1,3,1],[3,1,1,2,2,2],[3,2,1,1,2,2],[3,2,1,2,2,1],[3,1,2,2,1,2],[3,2,2,1,1,2],[3,2,2,2,1,1],[2,1,2,1,2,3],[2,1,2,3,2,1],[2,3,2,1,2,1],[1,1,1,3,2,3],[1,3,1,1,2,3],[1,3,1,3,2,1],[1,1,2,3,1,3],[1,3,2,1,1,3],[1,3,2,3,1,1],[2,1,1,3,1,3],[2,3,1,1,1,3],[2,3,1,3,1,1],[1,1,2,1,3,3],[1,1,2,3,3,1],[1,3,2,1,3,1],[1,1,3,1,2,3],[1,1,3,3,2,1],[1,3,3,1,2,1],[3,1,3,1,2,1],[2,1,1,3,3,1],[2,3,1,1,3,1],[2,1,3,1,1,3],[2,1,3,3,1,1],[2,1,3,1,3,1],[3,1,1,1,2,3],[3,1,1,3,2,1],[3,3,1,1,2,1],[3,1,2,1,1,3],[3,1,2,3,1,1],[3,3,2,1,1,1],[3,1,4,1,1,1],[2,2,1,4,1,1],[4,3,1,1,1,1],[1,1,1,2,2,4],[1,1,1,4,2,2],[1,2,1,1,2,4],[1,2,1,4,2,1],[1,4,1,1,2,2],[1,4,1,2,2,1],[1,1,2,2,1,4],[1,1,2,4,1,2],[1,2,2,1,1,4],[1,2,2,4,1,1],[1,4,2,1,1,2],[1,4,2,2,1,1],[2,4,1,2,1,1],[2,2,1,1,1,4],[4,1,3,1,1,1],[2,4,1,1,1,2],[1,3,4,1,1,1],[1,1,1,2,4,2],[1,2,1,1,4,2],[1,2,1,2,4,1],[1,1,4,2,1,2],[1,2,4,1,1,2],[1,2,4,2,1,1],[4,1,1,2,1,2],[4,2,1,1,1,2],[4,2,1,2,1,1],[2,1,2,1,4,1],[2,1,4,1,2,1],[4,1,2,1,2,1],[1,1,1,1,4,3],[1,1,1,3,4,1],[1,3,1,1,4,1],[1,1,4,1,1,3],[1,1,4,3,1,1],[4,1,1,1,1,3],[4,1,1,3,1,1],[1,1,3,1,4,1],[1,1,4,1,3,1],[3,1,1,1,4,1],[4,1,1,1,3,1],[2,1,1,4,1,2],[2,1,1,2,1,4],[2,1,1,2,3,2],[2,3,3,1,1,1,2]];

function code128Modules(value: string): boolean[] {
  const codes: number[] = [104]; // Start B
  for (const ch of value) codes.push(ch.charCodeAt(0) - 32);
  let checksum = 104;
  for (let i = 1; i < codes.length; i++) checksum += i * codes[i];
  codes.push(checksum % 103);
  codes.push(106); // Stop
  const bits: boolean[] = [];
  for (const code of codes) {
    const widths = CODE128_PATTERNS[code];
    let black = true;
    for (const w of widths) { for (let i = 0; i < w; i++) bits.push(black); black = !black; }
  }
  return bits;
}

// ---- Code 39 ----
// Alphabet order matches CHARACTER_ENCODINGS; each 9-bit value is 9 elements
// (bar, space, ... starting with a bar), bit 1 = wide. '*' is start/stop.
const CODE39_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%';
const CODE39_ENCODINGS: number[] = [52,289,97,352,49,304,112,37,292,100,265,73,328,25,280,88,13,268,76,28,259,67,322,19,274,82,7,262,70,22,385,193,448,145,400,208,133,388,196,168,162,138,42];
const CODE39_ASTERISK = 0x094;
const CODE39_VALUES: Record<string, number> = Object.fromEntries(
  [...CODE39_ALPHABET].map((ch, i) => [ch, i]),
);

function code39CharBits(code: number, wide: number): boolean[] {
  const bits: boolean[] = [];
  for (let i = 0; i < 9; i++) {
    const isWide = (code >> (8 - i)) & 1;
    const w = isWide ? wide : 1;
    const black = i % 2 === 0;
    for (let k = 0; k < w; k++) bits.push(black);
  }
  return bits;
}

function code39Modules(value: string, checksum: boolean): boolean[] {
  const upper = value.toUpperCase();
  let chars = upper;
  if (checksum) {
    let sum = 0;
    for (const ch of upper) sum += CODE39_VALUES[ch];
    chars += CODE39_ALPHABET[sum % 43];
  }
  const bits: boolean[] = [];
  const all = ['*', ...chars, '*'];
  all.forEach((ch, idx) => {
    const code = ch === '*' ? CODE39_ASTERISK : CODE39_ENCODINGS[CODE39_VALUES[ch]];
    bits.push(...code39CharBits(code, 3));
    if (idx < all.length - 1) bits.push(false); // narrow inter-character gap
  });
  return bits;
}

// ---- ITF-14 ----
// Interleaved 2 of 5: each digit pair shares one symbol — the first digit's
// 5 elements are the bars, the second digit's are the spaces. Wide = 3 here
// (the wide set, indices 10-19 of the reader table).
const ITF_PATTERNS: number[][] = [[1,1,3,3,1],[3,1,1,1,3],[1,3,1,1,3],[3,3,1,1,1],[1,1,3,1,3],[3,1,3,1,1],[1,3,3,1,1],[1,1,1,3,3],[3,1,1,3,1],[1,3,1,3,1]];

function itf14Modules(digits14: string): boolean[] {
  const bits: boolean[] = [];
  const pushRun = (width: number, black: boolean) => { for (let i = 0; i < width; i++) bits.push(black); };
  pushRun(1, true); pushRun(1, false); pushRun(1, true); pushRun(1, false); // start
  for (let p = 0; p < 7; p++) {
    const bars = ITF_PATTERNS[Number(digits14[p * 2])];
    const spaces = ITF_PATTERNS[Number(digits14[p * 2 + 1])];
    for (let i = 0; i < 5; i++) { pushRun(bars[i], true); pushRun(spaces[i], false); }
  }
  pushRun(3, true); pushRun(1, false); pushRun(1, true); // end
  return bits;
}

const QUIET = 10; // quiet-zone modules on each side

/** Encode a value into scan-ready modules. Throws on invalid input (validate first). */
export function encodeBarcode(
  format: BarcodeFormat,
  raw: string,
  opts: { code39Checksum?: boolean; quietZone?: number } = {},
): BarcodeResult {
  const v = raw.trim();
  let inner: boolean[];
  let text: string;
  if (format === 'ean13') {
    const full = v.length === 12 ? v + gtinCheckDigit(v) : v;
    inner = ean13Modules(full);
    text = full;
  } else if (format === 'upca') {
    const full11 = v.length === 11 ? v + gtinCheckDigit(v) : v;
    const asEan = '0' + full11;
    inner = ean13Modules(asEan);
    text = full11;
  } else if (format === 'ean8') {
    const full = v.length === 7 ? v + gtinCheckDigit(v) : v;
    inner = ean8Modules(full);
    text = full;
  } else if (format === 'code128') {
    inner = code128Modules(v);
    text = v;
  } else if (format === 'code39') {
    inner = code39Modules(v, opts.code39Checksum ?? false);
    text = v.toUpperCase();
  } else {
    const full = v.length === 13 ? v + gtinCheckDigit(v) : v;
    inner = itf14Modules(full);
    text = full;
  }
  const q = opts.quietZone ?? QUIET;
  const modules = [...Array(q).fill(false), ...inner, ...Array(q).fill(false)];
  return { modules, text, format };
}

/** Render modules as a standalone SVG string (for SVG download / preview). */
export function barcodeToSvg(
  modules: boolean[],
  opts: { barWidth?: number; height?: number; barColor?: string; bgColor?: string; text?: string; showText?: boolean } = {},
): string {
  const bw = opts.barWidth ?? 2;
  const h = opts.height ?? 120;
  const barColor = opts.barColor ?? '#000000';
  const bgColor = opts.bgColor ?? '#ffffff';
  const textH = opts.showText === false ? 0 : 22;
  const w = modules.length * bw;
  let rects = '';
  let x = 0;
  for (const m of modules) {
    if (m) rects += `<rect x="${x}" y="0" width="${bw}" height="${h}" fill="${barColor}"/>`;
    x += bw;
  }
  const textSvg = opts.showText === false || !opts.text
    ? ''
    : `<text x="${w / 2}" y="${h + 17}" text-anchor="middle" font-family="monospace" font-size="15" fill="${barColor}">${opts.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h + textH}" viewBox="0 0 ${w} ${h + textH}"><rect width="100%" height="100%" fill="${bgColor}"/>${rects}${textSvg}</svg>`;
}
