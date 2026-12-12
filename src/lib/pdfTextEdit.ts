/**
 * pdfTextEdit — true in-place text-line editing for PDFs, in the browser.
 *
 * Why this exists: the old editor "edited" text by painting a white
 * rectangle over the original words and drawing new text on top. The old
 * text stayed in the file (still extractable, still searchable). In-place PDF editors do
 * better: it removes the old line from the page content and writes the new
 * text back. This module does the same, entirely client-side:
 *
 *  1. groupTextItemsIntoLines — pdf.js returns one item per glyph on
 *     Canva-style PDFs (each letter is its own Tj with an explicit advance).
 *     Grouping by baseline turns those fragments back into clickable lines.
 *  2. removeTextInBox — a small PDF content-stream parser that tracks the
 *     graphics/text state (cm, Tm, Td, Tf), finds the text-showing ops
 *     (Tj / TJ / ' / ") whose glyphs fall inside a line's bounding box, and
 *     splices them out of the stream. Whole BT..ET blocks are dropped when
 *     every glyph in the block belongs to the line. The page's content
 *     stream (and any Form XObject streams that hold text) are rewritten;
 *     the caller then draws the replacement text with pdf-lib.
 *
 * The parser is deliberately conservative: it only removes ops it can
 * position precisely. Anything it cannot place (unknown operators, Type 3
 * fonts, inline images) is left untouched, and removal is reported so the
 * caller can fall back to the whiteout path and SAY SO.
 *
 * Phase 2 (TJ-kern, batch 41): the Phase 1 remover deleted a whole
 * showing op whenever any glyph in it fell inside the box, so a TJ array
 * like [(Hello) -20 (world)] TJ followed by ( from Word) Tj lost the
 * following Tj too (its origin sits inside the box once the TJ advance is
 * counted), and mid-string removal inside one Tj removed nothing. Phase 2
 * walks with EXACT advances (font metrics: /Widths, Type0 /W, or a
 * standard-14 probe) and rewrites ops in place: fully-inside ops are
 * kern-replaced ([kern] TJ, pen still advances), partially-inside ops are
 * rewritten (kept runs re-encoded as hex, removed runs become kern
 * numbers, original TJ kerns preserved), and only ops with no metrics or
 * rotated text fall back to whole-op deletion. Following text never moves.
 * `editTextLineInDoc` is the editor's entry point: it diffs the old and
 * new line text, kern-removes only the changed span, and reports where the
 * replacement text must be drawn so the rest of the line stays untouched.
 */
import { PDFDocument, PDFName, PDFDict, PDFNumber, PDFRawStream, PDFRef, PDFArray, StandardFonts } from 'pdf-lib';

export interface PdfTextItem {
  str: string;
  x: number; // PDF coords, baseline origin (pdf.js transform[4])
  y: number; // PDF coords, baseline (pdf.js transform[5])
  w: number;
  h: number;
  fontSize: number;
  index: number;
  rotated?: boolean;
  bold?: boolean; // detected from the pdf.js font name (e.g. Arial-BoldMT)
  italic?: boolean;
}

export interface TextLine {
  id: number;
  text: string;
  x: number;
  y: number; // bottom of the line box (PDF coords)
  w: number;
  h: number;
  fontSize: number;
  baseline: number;
  itemIndexes: number[];
  bold?: boolean; // any glyph in the line uses a bold face
  italic?: boolean;
}

export interface LineBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Group pdf.js text items into lines. One line = one baseline. */
export function groupTextItemsIntoLines(rawItems: Array<{
  str?: string; transform?: number[]; width?: number; height?: number; fontName?: string;
}>): TextLine[] {
  const items: PdfTextItem[] = [];
  rawItems.forEach((it, idx) => {
    if (!it.str || !it.str.trim()) return;
    const t = it.transform || [1, 0, 0, 1, 0, 0];
    const fs = Math.max(6, Math.hypot(t[0], t[1]) || it.height || 12);
    // Rotated / vertical text (curved titles, sideways labels) does not sit
    // on a horizontal baseline — keep each such glyph its own line.
    const rotated = Math.abs(t[1]) > fs * 0.3 || Math.abs(t[2]) > fs * 0.3;
    const fn = it.fontName || '';
    items.push({
      str: it.str,
      x: t[4],
      y: t[5],
      w: Math.max(1, it.width || it.str.length * fs * 0.55),
      h: Math.max(fs * 1.15, it.height || fs),
      fontSize: fs,
      index: idx,
      rotated,
      bold: /bold|black|heavy|semibold|demibold/i.test(fn),
      italic: /italic|oblique/i.test(fn),
    });
  });
  // Sort by baseline (top of page first), then x. Baselines that differ by
  // less than the tolerance belong to the same line.
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: TextLine[] = [];
  for (const it of sorted) {
    if (it.rotated) {
      lines.push({
        id: lines.length, text: it.str, x: it.x, y: it.y - it.fontSize * 0.25,
        w: it.w, h: it.h, fontSize: it.fontSize, baseline: it.y, itemIndexes: [it.index],
      });
      continue;
    }
    const tol = Math.max(2.5, it.fontSize * 0.4);
    const line = lines.find((l) => Math.abs(l.baseline - it.y) <= tol && !isRotatedLine(l));
    if (!line) {
      lines.push({
        id: lines.length, text: it.str, x: it.x, y: it.y - it.fontSize * 0.25,
        w: it.w, h: it.fontSize * 1.25, fontSize: it.fontSize, baseline: it.y,
        itemIndexes: [it.index],
      });
      continue;
    }
    line.itemIndexes.push(it.index);
    line.x = Math.min(line.x, it.x);
    line.w = Math.max(line.x + line.w, it.x + it.w) - line.x;
    line.y = Math.min(line.y, it.y - it.fontSize * 0.25);
    line.h = Math.max(line.h, it.fontSize * 1.25);
    line.fontSize = Math.max(line.fontSize, it.fontSize);
  }
  // Rebuild each line's text from its items, in reading order, with spaces
  // where the x-gap between consecutive items is word-sized.
  const byIndex = new Map(items.map((i) => [i.index, i]));
  for (const line of lines) {
    const parts = line.itemIndexes.map((i) => byIndex.get(i)!).filter(Boolean)
      .sort((a, b) => a.x - b.x);
    let text = '';
    for (let k = 0; k < parts.length; k++) {
      const p = parts[k];
      if (k > 0) {
        const prev = parts[k - 1];
        const gap = p.x - (prev.x + prev.w);
        if (gap > p.fontSize * 0.2) text += ' ';
      }
      text += p.str;
    }
    line.text = text;
    line.bold = parts.some((p) => p.bold);
    line.italic = parts.some((p) => p.italic);
  }
  return lines;
}

function isRotatedLine(l: TextLine): boolean {
  return l.itemIndexes.length === 1 && l.text.length <= 2;
}

// ---------------------------------------------------------------------------
// Content-stream parser
// ---------------------------------------------------------------------------

type Matrix = [number, number, number, number, number, number];

const IDENT: Matrix = [1, 0, 0, 1, 0, 0];

function matMul(m: Matrix, n: Matrix): Matrix {
  // Returns m ∘ n: apply n first, then m. (PDF matrices are
  // [a b c d e f] with x' = a*x + c*y + e, y' = b*x + d*y + f.)
  // A cm operand M updates the CTM as CTM ∘ M, so call matMul(ctm, M).
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}

function matApply(m: Matrix, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

interface Tok {
  kind: 'num' | 'name' | 'str' | 'hex' | 'array' | 'dict' | 'kw' | 'bool' | 'null';
  start: number;
  end: number;
  text: string;
  num?: number;
}

function isWs(c: string): boolean {
  return c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\f' || c === '\0';
}

function isDelim(c: string): boolean {
  return isWs(c) || c === '(' || c === ')' || c === '<' || c === '>' || c === '[' || c === ']' || c === '{' || c === '}' || c === '/' || c === '%';
}

/** Tokenize a decoded content stream. Offsets are byte offsets into `s`. */
export function tokenizeContentStream(s: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0;
  const n = s.length;
  while (i < n) {
    const c = s[i];
    if (isWs(c)) { i++; continue; }
    if (c === '%') { while (i < n && s[i] !== '\n' && s[i] !== '\r') i++; continue; }
    if (c === '/') {
      let j = i + 1;
      while (j < n && !isDelim(s[j])) j++;
      toks.push({ kind: 'name', start: i, end: j, text: s.slice(i, j) });
      i = j; continue;
    }
    if (c === '(') {
      let j = i + 1; let depth = 1;
      while (j < n && depth > 0) {
        const ch = s[j];
        if (ch === '\\') { j += 2; continue; }
        if (ch === '(') depth++;
        else if (ch === ')') depth--;
        j++;
      }
      toks.push({ kind: 'str', start: i, end: j, text: s.slice(i, j) });
      i = j; continue;
    }
    if (c === '<') {
      if (s[i + 1] === '<') {
        // dict — scan to matching >>, respecting nested << >> and strings
        let j = i + 2; let depth = 1;
        while (j < n && depth > 0) {
          if (s[j] === '<' && s[j + 1] === '<') { depth++; j += 2; continue; }
          if (s[j] === '>' && s[j + 1] === '>') { depth--; j += 2; continue; }
          if (s[j] === '(') {
            let k = j + 1; let d = 1;
            while (k < n && d > 0) { if (s[k] === '\\') { k += 2; continue; } if (s[k] === '(') d++; else if (s[k] === ')') d--; k++; }
            j = k; continue;
          }
          j++;
        }
        toks.push({ kind: 'dict', start: i, end: j, text: s.slice(i, j) });
        i = j; continue;
      }
      let j = i + 1;
      while (j < n && s[j] !== '>') j++;
      toks.push({ kind: 'hex', start: i, end: Math.min(n, j + 1), text: s.slice(i, Math.min(n, j + 1)) });
      i = Math.min(n, j + 1); continue;
    }
    if (c === '[') {
      let j = i + 1; let depth = 1;
      while (j < n && depth > 0) {
        const ch = s[j];
        if (ch === '[') depth++;
        else if (ch === ']') depth--;
        else if (ch === '(') {
          let k = j + 1; let d = 1;
          while (k < n && d > 0) { if (s[k] === '\\') { k += 2; continue; } if (s[k] === '(') d++; else if (s[k] === ')') d--; k++; }
          j = k; continue;
        } else if (ch === '<' && s[j + 1] !== '<') {
          let k = j + 1; while (k < n && s[k] !== '>') k++; j = k; continue;
        }
        j++;
      }
      toks.push({ kind: 'array', start: i, end: j, text: s.slice(i, j) });
      i = j; continue;
    }
    // number, keyword, boolean, null
    let j = i;
    while (j < n && !isDelim(s[j])) j++;
    if (j === i) { i++; continue; }
    const word = s.slice(i, j);
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(word)) {
      toks.push({ kind: 'num', start: i, end: j, text: word, num: parseFloat(word) });
    } else if (word === 'true' || word === 'false') {
      toks.push({ kind: 'bool', start: i, end: j, text: word });
    } else if (word === 'null') {
      toks.push({ kind: 'null', start: i, end: j, text: word });
    } else {
      toks.push({ kind: 'kw', start: i, end: j, text: word });
    }
    i = j;
  }
  return toks;
}

// ---------------------------------------------------------------------------
// Phase 2 helpers: string decoding, font metrics, showing-op parsing
// ---------------------------------------------------------------------------

/** Format a TJ kern / number with at most 3 decimals, no trailing zeros. */
export function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return '0';
  const r = Math.round(n * 1000) / 1000;
  return r === 0 ? '0' : String(r);
}

/** Decode a literal-string token (with parens) to a latin1 string (1 char = 1 byte). */
export function decodeLiteralString(tokText: string): string {
  let out = '';
  for (let i = 1; i < tokText.length - 1; i++) {
    const c = tokText[i];
    if (c !== '\\') { out += c; continue; }
    const n = tokText[i + 1];
    if (n === undefined) break;
    if (n === 'n') { out += '\n'; i++; }
    else if (n === 'r') { out += '\r'; i++; }
    else if (n === 't') { out += '\t'; i++; }
    else if (n === 'b') { out += '\b'; i++; }
    else if (n === 'f') { out += '\f'; i++; }
    else if (n === '(' || n === ')' || n === '\\') { out += n; i++; }
    else if (n === '\n') { i++; }
    else if (n === '\r') { i++; if (tokText[i + 1] === '\n') i++; }
    else if (n >= '0' && n <= '7') {
      let oct = n; let k = i + 2;
      while (k < tokText.length - 1 && k < i + 4 && tokText[k] >= '0' && tokText[k] <= '7') { oct += tokText[k]; k++; }
      out += String.fromCharCode(parseInt(oct, 8) & 0xff);
      i = k - 1;
    } else { out += n; i++; }
  }
  return out;
}

/** Decode a hex-string token (with < >) to a latin1 string. */
export function decodeHexString(tokText: string): string {
  let hex = tokText.replace(/[<>\s]/g, '');
  if (hex.length % 2 === 1) hex += '0';
  let out = '';
  for (let i = 0; i < hex.length; i += 2) out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16));
  return out;
}

/** Encode a latin1 string (raw bytes) as a hex string, brackets included. */
export function hexEncode(s: string): string {
  let h = '';
  for (let i = 0; i < s.length; i++) h += (s.charCodeAt(i) & 0xff).toString(16).padStart(2, '0');
  return `<${h}>`;
}

/** Glyph widths for one font: code (byte, or 2-byte CID) -> width in 1000ths of an em. */
export interface FontMeasure {
  widthOf(code: number): number;
  bytesPerChar: 1 | 2;
}

const STANDARD_FACE_MAP: Record<string, (typeof StandardFonts)[keyof typeof StandardFonts]> = {
  'Courier': StandardFonts.Courier,
  'Courier-Bold': StandardFonts.CourierBold,
  'Courier-Oblique': StandardFonts.CourierOblique,
  'Courier-BoldOblique': StandardFonts.CourierBoldOblique,
  'Helvetica': StandardFonts.Helvetica,
  'Helvetica-Bold': StandardFonts.HelveticaBold,
  'Helvetica-Oblique': StandardFonts.HelveticaOblique,
  'Helvetica-BoldOblique': StandardFonts.HelveticaBoldOblique,
  'Times-Roman': StandardFonts.TimesRoman,
  'Times-Bold': StandardFonts.TimesRomanBold,
  'Times-Italic': StandardFonts.TimesRomanItalic,
  'Times-BoldItalic': StandardFonts.TimesRomanBoldItalic,
  'Symbol': StandardFonts.Symbol,
  'ZapfDingbats': StandardFonts.ZapfDingbats,
};

const standardWidthsCache = new Map<string, Promise<number[]>>();

/**
 * Per-byte widths (1000ths of an em) for a standard-14 face, probed from
 * pdf-lib's own metrics — the same AFM data poppler and pdf.js use, so
 * advances computed here match the rendered positions (f=278, w=722,
 * l=222, P=667, s=500, ...). Cached per face.
 */
export async function standardWidths(face: string): Promise<number[] | null> {
  const key = face.replace(/^[A-Z]{6}\+/, '');
  const std = STANDARD_FACE_MAP[key];
  if (!std) return null;
  let p = standardWidthsCache.get(key);
  if (!p) {
    p = (async () => {
      const probe = await PDFDocument.create();
      const font = await probe.embedFont(std);
      const widths = new Array<number>(256).fill(0);
      for (let b = 0; b < 256; b++) {
        try {
          const w = font.widthOfTextAtSize(String.fromCharCode(b), 1000);
          widths[b] = Number.isFinite(w) ? w : 0;
        } catch { widths[b] = 0; }
      }
      return widths;
    })();
    standardWidthsCache.set(key, p);
  }
  return p;
}

function baseFontName(fontDict: PDFDict): string {
  const raw = fontDict.get(PDFName.of('BaseFont'))?.toString() ?? '';
  return raw.replace(/^\//, '').replace(/#([0-9A-Fa-f]{2})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
}

/** Build a measure for one font dict, or null when its widths are unknowable. */
export async function measureForFont(fontDict: PDFDict, doc: PDFDocument): Promise<FontMeasure | null> {
  const subtype = fontDict.get(PDFName.of('Subtype'))?.toString() ?? '';
  if (subtype === '/Type0') {
    const desc = fontDict.lookupMaybe(PDFName.of('DescendantFonts'), PDFArray);
    const first = desc?.asArray()[0];
    if (!(first instanceof PDFRef)) return null;
    const cid = doc.context.lookup(first);
    if (!(cid instanceof PDFDict)) return null;
    const dwObj = cid.get(PDFName.of('DW'));
    const defaultWidth = dwObj instanceof PDFNumber ? dwObj.asNumber() : 1000;
    const widths = new Map<number, number>();
    const wArr = cid.lookupMaybe(PDFName.of('W'), PDFArray);
    if (wArr) {
      const els = wArr.asArray();
      for (let i = 0; i < els.length;) {
        const c = els[i];
        if (!(c instanceof PDFNumber)) { i++; continue; }
        const next = els[i + 1];
        if (next instanceof PDFArray) {
          const ws = next.asArray();
          for (let k = 0; k < ws.length; k++) {
            const w = ws[k];
            if (w instanceof PDFNumber) widths.set(c.asNumber() + k, w.asNumber());
          }
          i += 2;
        } else if (els[i + 1] instanceof PDFNumber && els[i + 2] instanceof PDFNumber) {
          const last = (els[i + 1] as PDFNumber).asNumber();
          const w = (els[i + 2] as PDFNumber).asNumber();
          for (let code = c.asNumber(); code <= last; code++) widths.set(code, w);
          i += 3;
        } else { i++; }
      }
    }
    return { bytesPerChar: 2, widthOf: (code) => widths.get(code) ?? defaultWidth };
  }
  // Simple font: /Widths + /FirstChar + /MissingWidth when present.
  const widthsArr = fontDict.lookupMaybe(PDFName.of('Widths'), PDFArray);
  if (widthsArr) {
    const firstObj = fontDict.get(PDFName.of('FirstChar'));
    const firstChar = firstObj instanceof PDFNumber ? firstObj.asNumber() : 0;
    const missObj = fontDict.get(PDFName.of('MissingWidth'));
    const missing = missObj instanceof PDFNumber ? missObj.asNumber() : 0;
    const list = widthsArr.asArray().map((o) => (o instanceof PDFNumber ? o.asNumber() : missing));
    return {
      bytesPerChar: 1,
      widthOf: (code) => {
        const idx = code - firstChar;
        return idx >= 0 && idx < list.length ? list[idx] : missing;
      },
    };
  }
  // No /Widths: standard-14 probe, only for a plain named encoding
  // (WinAnsi/MacRoman/Standard, or none) with no /Differences.
  const enc = fontDict.get(PDFName.of('Encoding'));
  let hasDifferences = false;
  if (enc instanceof PDFDict) hasDifferences = !!enc.get(PDFName.of('Differences'));
  else if (enc instanceof PDFRef) {
    const encDict = doc.context.lookup(enc);
    if (encDict instanceof PDFDict) hasDifferences = !!encDict.get(PDFName.of('Differences'));
  }
  const encName = enc instanceof PDFName ? enc.toString() : '';
  const probeOk = !hasDifferences && (encName === '' || encName === '/WinAnsiEncoding' || encName === '/MacRomanEncoding' || encName === '/StandardEncoding');
  if (!probeOk) return null;
  const table = await standardWidths(baseFontName(fontDict));
  if (!table) return null;
  return { bytesPerChar: 1, widthOf: (code) => (code >= 0 && code < table.length ? table[code] : 0) };
}

/** Measures for every font in a Resources dict, keyed by resource name (no slash). */
export async function buildFontMeasures(resources: PDFDict | null | undefined, doc: PDFDocument): Promise<Map<string, FontMeasure>> {
  const out = new Map<string, FontMeasure>();
  if (!resources) return out;
  let fonts: PDFDict | undefined;
  try { fonts = resources.lookupMaybe(PDFName.of('Font'), PDFDict) ?? undefined; } catch { return out; }
  if (!fonts) return out;
  for (const key of fonts.keys()) {
    try {
      const ref = fonts.get(key);
      if (!(ref instanceof PDFRef)) continue;
      const fd = doc.context.lookup(ref);
      if (!(fd instanceof PDFDict)) continue;
      const m = await measureForFont(fd, doc);
      if (m) out.set(key.toString().replace(/^\//, ''), m);
    } catch { /* one bad font must not kill the rest */ }
  }
  return out;
}

export interface TextSegment { kind: 'text'; text: string; }
export interface KernSegment { kind: 'kern'; value: number; }
export type OpSegment = TextSegment | KernSegment;

/** Parse a showing operand (Tj string, TJ array, ' / " string) into ordered segments. */
export function parseShowingOperand(tok: Tok, opName: string): OpSegment[] {
  if (opName === 'TJ' && tok.kind === 'array') {
    const inner = tokenizeContentStream(tok.text.slice(1, -1));
    const segs: OpSegment[] = [];
    for (const t of inner) {
      if (t.kind === 'str') segs.push({ kind: 'text', text: decodeLiteralString(t.text) });
      else if (t.kind === 'hex') segs.push({ kind: 'text', text: decodeHexString(t.text) });
      else if (t.kind === 'num') segs.push({ kind: 'kern', value: t.num ?? 0 });
    }
    return segs;
  }
  if (tok.kind === 'str') return [{ kind: 'text', text: decodeLiteralString(tok.text) }];
  if (tok.kind === 'hex') return [{ kind: 'text', text: decodeHexString(tok.text) }];
  return [];
}

/** Text-space advance of one glyph: (width + Tc + Tw-if-space) * Tz/100. */
export function charAdvance(measure: FontMeasure, code: number, fontSize: number, tc: number, tw: number, tz: number): number {
  return (measure.widthOf(code) * fontSize / 1000 + tc + (code === 32 ? tw : 0)) * tz / 100;
}

/** TJ kern number that moves the pen by `advance` text-space units. */
export function kernText(advance: number, fontSize: number, tz = 100): string {
  return fmtNum(-(advance / fontSize) * 1000 * (100 / tz));
}

export interface GlyphInfo {
  x0: number; // page-space left edge of the glyph
  x1: number; // page-space right edge
  ch: string; // the 1-2 latin1 chars of this glyph
  code: number;
  advance: number; // text-space advance of this glyph (incl. its Tc/Tw share)
}

export interface GlyphOp {
  start: number; // byte offset of the first operand
  end: number; // byte offset just past the operator
  x: number; // glyph position in PDF page space
  y: number;
  blockStart: number; // byte offset of the enclosing BT, or -1
  blockEnd: number; // byte offset just past the enclosing ET, or -1
  /** Decoded showing-operand segments, in stream order. */
  segments: OpSegment[];
  /** Per-glyph page-space positions (empty when no font measure was available). */
  glyphs: GlyphInfo[];
  font: string; // resource name without the slash ('' when unknown)
  fontSize: number;
  tc: number; tw: number; tz: number;
  advance: number; // total text-space pen advance of this op
  rotated: boolean;
  kind: 'Tj' | 'TJ' | 'apos' | 'dquot';
  aw?: number; ac?: number; // '"' operands
}

export interface StreamWalk {
  glyphs: GlyphOp[];
  doOps: Array<{ name: string; ctm: Matrix; start: number; end: number }>;
  blockCount: number;
}

const SHOW_OPS = new Set(['Tj', 'TJ', "'", '"']);
const TEXT_STATE_OPS = new Set(['BT', 'ET', 'Tf', 'Tm', 'Td', 'TD', 'T*', 'Tc', 'Tw', 'Tz', 'TL', 'Tr', 'Ts']);

/**
 * Walk a decoded content stream, tracking graphics/text state, and report
 * every text-showing op with its position in PDF page space.
 * `initialCtm` is the CTM in effect when this stream starts (identity for a
 * page stream; placement × /Matrix for a Form XObject stream).
 */
export function walkContentStream(s: string, initialCtm: Matrix = IDENT, measures?: Map<string, FontMeasure>): StreamWalk {
  const toks = tokenizeContentStream(s);
  let ctm: Matrix = [...initialCtm] as Matrix;
  const ctmStack: Matrix[] = [];
  let textMatrix: Matrix = IDENT;
  let lineMatrix: Matrix = IDENT;
  let fontSize = 12;
  let fontName = '';
  let tc = 0; // Tc char spacing (text space)
  let tw = 0; // Tw word spacing (text space)
  let tz = 100; // Tz horizontal scaling (percent)
  let leading = 0;
  let inText = false;
  let blockStart = -1;
  let blockGlyphStart = -1; // index into glyphs[] where the current block starts
  const glyphs: GlyphOp[] = [];
  const doOps: StreamWalk['doOps'] = [];
  let blockCount = 0;

  // Operands collected since the last operator.
  let operands: Tok[] = [];
  const flushOp = (op: Tok) => {
    const name = op.text;
    if (name === 'q') { ctmStack.push(ctm); }
    else if (name === 'Q') { const p = ctmStack.pop(); if (p) ctm = p; }
    else if (name === 'cm' && operands.length >= 6) {
      const v = operands.slice(-6).map((t) => t.num ?? 0) as Matrix;
      ctm = matMul(ctm, v);
    } else if (name === 'BT') {
      inText = true; textMatrix = IDENT; lineMatrix = IDENT;
      blockStart = op.start; blockGlyphStart = glyphs.length; blockCount++;
    } else if (name === 'ET') {
      if (inText && blockStart >= 0) {
        for (let k = blockGlyphStart; k < glyphs.length; k++) {
          glyphs[k].blockStart = blockStart; glyphs[k].blockEnd = op.end;
        }
      }
      inText = false; blockStart = -1; blockGlyphStart = -1;
    } else if (name === 'Tf' && operands.length >= 2) {
      fontName = (operands[operands.length - 2].text || '').replace(/^\//, '');
      fontSize = operands[operands.length - 1].num ?? 12;
    } else if (name === 'Tc' && operands.length >= 1) {
      tc = operands[operands.length - 1].num ?? 0;
    } else if (name === 'Tw' && operands.length >= 1) {
      tw = operands[operands.length - 1].num ?? 0;
    } else if (name === 'Tz' && operands.length >= 1) {
      tz = operands[operands.length - 1].num ?? 100;
    } else if (name === 'Tm' && operands.length >= 6) {
      const v = operands.slice(-6).map((t) => t.num ?? 0) as Matrix;
      textMatrix = v; lineMatrix = v;
    } else if ((name === 'Td' || name === 'TD') && operands.length >= 2) {
      const tx = operands[operands.length - 2].num ?? 0;
      const ty = operands[operands.length - 1].num ?? 0;
      const m: Matrix = [1, 0, 0, 1, tx, ty];
      lineMatrix = matMul(m, lineMatrix);
      textMatrix = lineMatrix;
      if (name === 'TD') leading = -ty;
    } else if (name === 'TL' && operands.length >= 1) {
      leading = operands[operands.length - 1].num ?? 0;
    } else if (name === 'T*') {
      const m: Matrix = [1, 0, 0, 1, 0, -leading || -fontSize];
      lineMatrix = matMul(m, lineMatrix);
      textMatrix = lineMatrix;
    } else if (SHOW_OPS.has(name) && inText && operands.length >= 1) {
      const kind = name === 'TJ' ? 'TJ' : name === 'Tj' ? 'Tj' : name === "'" ? 'apos' : 'dquot';
      // ' and " move to the next line first (and " sets Tw/Tc) — the glyphs
      // are shown at the NEW line position, not the old one.
      if (kind === 'apos' || kind === 'dquot') {
        const m: Matrix = [1, 0, 0, 1, 0, -leading || -fontSize];
        lineMatrix = matMul(m, lineMatrix);
        textMatrix = lineMatrix;
      }
      let aw: number | undefined; let ac: number | undefined;
      if (kind === 'dquot' && operands.length >= 3) {
        aw = operands[operands.length - 3].num ?? 0;
        ac = operands[operands.length - 2].num ?? 0;
        tw = aw; tc = ac;
      }
      const strTok = kind === 'dquot' ? operands[operands.length - 1] : operands[0];
      const segments = parseShowingOperand(strTok, kind === 'TJ' ? 'TJ' : 'Tj');
      const [px, py] = matApply(ctm, textMatrix[4], textMatrix[5]);
      // Direction of the text x-axis in page space (rotated text cannot be
      // split by x-range, so it falls back to whole-op deletion).
      const ax = matApply(ctm, textMatrix[4] + textMatrix[0], textMatrix[5] + textMatrix[1]);
      const dirX = ax[0] - px; const dirY = ax[1] - py;
      const dirLen = Math.hypot(dirX, dirY);
      const rotated = dirLen < 1e-9 ? false : Math.abs(dirY) > 0.3 * dirLen;
      const measure = measures?.get(fontName);
      const pageX = (s: number) => matApply(ctm, textMatrix[4] + s * textMatrix[0], textMatrix[5] + s * textMatrix[1])[0];
      const glyphsHere: GlyphInfo[] = [];
      let advance: number;
      if (measure && !rotated) {
        let s = 0;
        for (const seg of segments) {
          if (seg.kind === 'kern') { s += (-seg.value / 1000 * fontSize) * tz / 100; continue; }
          const text = seg.text;
          for (let i = 0; i < text.length;) {
            const step = measure.bytesPerChar;
            const ch = text.slice(i, i + step);
            const code = step === 2 ? (text.charCodeAt(i) << 8) | (text.charCodeAt(i + 1) || 0) : text.charCodeAt(i);
            const gAdv = charAdvance(measure, code, fontSize, tc, tw, tz);
            glyphsHere.push({ x0: pageX(s), x1: pageX(s + gAdv), ch, code, advance: gAdv });
            s += gAdv;
            i += step;
          }
        }
        advance = s;
      } else {
        // No metrics (or rotated): Phase 1 approximation, no per-glyph data.
        advance = approxGlyphCount(strTok) * fontSize * 0.55;
      }
      glyphs.push({
        start: operands[0].start, end: op.end, x: px, y: py, blockStart: -1, blockEnd: -1,
        segments, glyphs: glyphsHere, font: fontName, fontSize, tc, tw, tz,
        advance, rotated, kind, aw, ac,
      });
      textMatrix = matMul([1, 0, 0, 1, advance, 0], textMatrix);
    } else if (name === 'Do' && operands.length >= 1) {
      const nm = operands[operands.length - 1];
      if (nm.kind === 'name') doOps.push({ name: nm.text.slice(1), ctm: [...ctm] as Matrix, start: operands[0].start, end: op.end });
    }
    operands = [];
  };

  for (const t of toks) {
    if (t.kind === 'kw') flushOp(t);
    else operands.push(t);
  }
  return { glyphs, doOps, blockCount };
}

/** A glyph is inside the box when its whole x-range is (the y test is per-op, below). */
function glyphInside(g: GlyphInfo, box: LineBox, tol: number): boolean {
  return g.x0 >= box.x - tol && g.x1 <= box.x + box.w + tol;
}

export type OpClass = 'all' | 'none' | 'partial' | 'whole';

/**
 * Classify a showing op against a removal box: 'all' (every glyph inside),
 * 'none' (no glyph inside), 'partial' (some inside — the op can be
 * rewritten), 'whole' (no per-glyph data or rotated — Phase 1 fallback:
 * delete the whole op when its origin is inside).
 */
export function classifyOp(op: GlyphOp, box: LineBox, tol = 2): OpClass {
  if (op.y < box.y - tol || op.y > box.y + box.h + tol) return 'none';
  if (op.rotated || op.glyphs.length === 0) {
    const inX = op.x >= box.x - tol && op.x <= box.x + box.w + tol;
    return inX ? 'whole' : 'none';
  }
  let inside = 0;
  for (const g of op.glyphs) if (glyphInside(g, box, tol)) inside++;
  if (inside === 0) return 'none';
  if (inside === op.glyphs.length) return 'all';
  return 'partial';
}

/**
 * Rewrite a showing op with some glyphs removed. Returns the replacement op
 * text, or null when the op must be deleted whole ('none'/'whole', or a
 * partial ' / " which cannot be decomposed). 'all' becomes a kern-only TJ
 * so the pen still advances past the removed text; 'partial' keeps the
 * kept runs as hex strings, turns removed runs into kern numbers, and
 * preserves the original TJ kerns — so kept glyphs and every following op
 * stay at their exact positions.
 */
export function rewriteShowingOp(op: GlyphOp, box: LineBox, tol = 2): string | null {
  const cls = classifyOp(op, box, tol);
  if (cls === 'none' || cls === 'whole') return null;
  if (op.kind === 'apos' || op.kind === 'dquot') {
    if (cls !== 'all') return null;
    const kern = kernText(op.advance, op.fontSize, op.tz);
    if (op.kind === 'apos') return `T* [${kern}] TJ`;
    return `${fmtNum(op.aw ?? 0)} Tw ${fmtNum(op.ac ?? 0)} Tc T* [${kern}] TJ`;
  }
  if (cls === 'all') return `[${kernText(op.advance, op.fontSize, op.tz)}] TJ`;
  const out: string[] = [];
  let kept = '';
  let removedAdv = 0;
  const flushKept = () => { if (kept.length) { out.push(hexEncode(kept)); kept = ''; } };
  const flushRemoved = () => { if (removedAdv > 1e-9) { out.push(kernText(removedAdv, op.fontSize, op.tz)); removedAdv = 0; } };
  let gi = 0;
  for (const seg of op.segments) {
    if (seg.kind === 'kern') { flushKept(); flushRemoved(); out.push(fmtNum(seg.value)); continue; }
    const text = seg.text;
    let consumed = 0;
    while (consumed < text.length && gi < op.glyphs.length) {
      const g = op.glyphs[gi++];
      consumed += g.ch.length;
      if (glyphInside(g, box, tol)) { flushKept(); removedAdv += g.advance; }
      else { flushRemoved(); kept += g.ch; }
    }
  }
  flushKept(); flushRemoved();
  if (!out.length) return `[${kernText(op.advance, op.fontSize, op.tz)}] TJ`;
  return `[${out.join(' ')}] TJ`;
}

function approxGlyphCount(tok: Tok): number {
  if (tok.kind === 'hex') {
    const hex = tok.text.replace(/[<>\s]/g, '');
    return Math.max(1, Math.floor(hex.length / 4)); // 2-byte CID codes
  }
  if (tok.kind === 'str') {
    // literal string: count chars, ignoring escapes roughly
    return Math.max(1, tok.text.length - 2);
  }
  if (tok.kind === 'array') {
    // TJ array: count string operands inside
    let n = 0;
    const inner = tok.text;
    n += (inner.match(/\([^()\\]*(?:\\.[^()\\]*)*\)/g) || []).length;
    n += (inner.match(/<[0-9a-fA-F\s]+>/g) || []).length;
    return Math.max(1, n);
  }
  return 1;
}

export interface RemovalResult {
  newStream: string;
  removedGlyphs: number;
  removedBlocks: number;
  keptGlyphs: number;
  kernOps: number; // fully-inside ops kern-replaced (pen preserved)
  partialOps: number; // partially-inside ops rewritten in place
  fallbackOps: number; // ops deleted whole (no metrics / rotated)
  /** A fallback deletion removed glyphs that lie OUTSIDE the box. */
  lostKept: boolean;
}

/**
 * Remove glyphs inside `box` (expanded by `tol`) from a decoded stream.
 * Fully-inside ops are kern-replaced (following text never moves),
 * partially-inside ops are rewritten in place, and only ops with no font
 * metrics or rotated text fall back to whole-op deletion. Whole BT blocks
 * are NOT deleted (a block may set Tf needed by later blocks).
 */
export function removeTextInStream(
  s: string, box: LineBox, tol = 2, initialCtm: Matrix = IDENT,
  measures?: Map<string, FontMeasure>,
): RemovalResult {
  const { glyphs } = walkContentStream(s, initialCtm, measures);
  let removedGlyphs = 0;
  let keptGlyphs = 0;
  let kernOps = 0;
  let partialOps = 0;
  let fallbackOps = 0;
  let lostKept = false;
  const ranges: Array<[number, number, string | null]> = [];
  for (const g of glyphs) {
    const cls = classifyOp(g, box, tol);
    if (cls === 'none') { keptGlyphs += g.glyphs.length || 1; continue; }
    if (cls === 'all') {
      ranges.push([g.start, g.end, rewriteShowingOp(g, box, tol)]);
      removedGlyphs += g.glyphs.length || 1;
      kernOps++;
      continue;
    }
    if (cls === 'partial') {
      const rep = rewriteShowingOp(g, box, tol);
      if (rep === null) {
        // Partial ' / " cannot be decomposed — delete whole, and say so.
        ranges.push([g.start, g.end, null]);
        removedGlyphs += g.glyphs.length || 1;
        fallbackOps++;
        if (g.glyphs.some((gl) => !glyphInside(gl, box, tol))) lostKept = true;
      } else {
        ranges.push([g.start, g.end, rep]);
        let rem = 0;
        for (const gl of g.glyphs) if (glyphInside(gl, box, tol)) rem++;
        removedGlyphs += rem;
        keptGlyphs += g.glyphs.length - rem;
        partialOps++;
      }
      continue;
    }
    // 'whole': Phase 1 fallback — delete the op.
    ranges.push([g.start, g.end, null]);
    removedGlyphs += g.glyphs.length || 1;
    fallbackOps++;
    if (g.glyphs.length === 0) lostKept = true; // unmeasurable op: may extend past the box
    else if (g.glyphs.some((gl) => !glyphInside(gl, box, tol))) lostKept = true;
  }
  const totalGlyphs = glyphs.reduce((n, g) => n + (g.glyphs.length || 1), 0);
  if (!ranges.length) {
    return { newStream: s, removedGlyphs: 0, removedBlocks: 0, keptGlyphs: totalGlyphs, kernOps: 0, partialOps: 0, fallbackOps: 0, lostKept: false };
  }
  // Splice from the end so earlier offsets stay valid.
  ranges.sort((a, b) => b[0] - a[0]);
  let out = s;
  for (const [a, b, rep] of ranges) out = out.slice(0, a) + (rep ?? '') + out.slice(b);
  return { newStream: out, removedGlyphs, removedBlocks: 0, keptGlyphs, kernOps, partialOps, fallbackOps, lostKept };
}

// ---------------------------------------------------------------------------
// pdf-lib integration
// ---------------------------------------------------------------------------

async function inflateIfNeeded(raw: Uint8Array): Promise<string> {
  // Flate streams start with a zlib header (0x78 ...). Try inflation;
  // fall back to raw bytes (uncompressed streams).
  if (raw.length >= 2 && raw[0] === 0x78 && (raw[1] === 0x01 || raw[1] === 0x9c || raw[1] === 0xda || raw[1] === 0x5e)) {
    try {
      const ds = new DecompressionStream('deflate');
      const buf = await new Response(new Blob([raw as unknown as BlobPart]).stream().pipeThrough(ds)).arrayBuffer();
      return new TextDecoder('latin1').decode(buf);
    } catch { /* fall through to raw */ }
  }
  return new TextDecoder('latin1').decode(raw);
}

function latin1ToBytes(s: string): Uint8Array {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff;
  return out;
}

export interface RemoveLineReport {
  removedGlyphs: number;
  removedBlocks: number;
  streamsRewritten: number;
  xobjectsRewritten: number;
  kernOps: number;
  partialOps: number;
  fallbackOps: number;
  /** A fallback deletion removed glyphs that lie OUTSIDE the box. */
  lostKeptGlyphs: boolean;
}

function swapStream(doc: PDFDocument, ref: PDFRef, stream: PDFRawStream, text: string): void {
  const dict = stream.dict.clone();
  dict.delete(PDFName.of('Filter'));
  dict.delete(PDFName.of('DecodeParms'));
  const bytes = latin1ToBytes(text);
  dict.set(PDFName.of('Length'), PDFNumber.of(bytes.length));
  const fresh = PDFRawStream.of(dict, bytes);
  doc.context.assign(ref, fresh);
}

export interface PlannedTarget {
  ref: PDFRef;
  stream: PDFRawStream;
  newStream: string;
  isXObject: boolean;
}

export interface PlannedRemoval {
  targets: PlannedTarget[];
  removedGlyphs: number;
  kernOps: number;
  partialOps: number;
  fallbackOps: number;
  lostKeptGlyphs: boolean;
}

/**
 * Plan (but do not apply) the removal of every glyph inside `box` on page
 * `pageIndex`. The caller applies the plan with applyPlannedRemoval — or
 * inspects `lostKeptGlyphs` first and backs out when a fallback deletion
 * would eat text outside the box (the partial-edit path needs that guard).
 */
export async function planTextRemoval(
  doc: PDFDocument, pageIndex: number, box: LineBox, tol = 2,
): Promise<PlannedRemoval> {
  const page = doc.getPage(pageIndex);
  const node = page.node;
  let pageMeasures: Map<string, FontMeasure>;
  try {
    const res = node.Resources() as PDFDict | undefined;
    pageMeasures = await buildFontMeasures(res ?? null, doc);
  } catch { pageMeasures = new Map(); }

  // --- page content stream(s) ---
  const contents = node.Contents();
  const contentRefs: PDFRef[] = [];
  if (contents instanceof PDFRef) contentRefs.push(contents);
  else if (contents instanceof PDFArray) {
    for (const c of contents.asArray()) if (c instanceof PDFRef) contentRefs.push(c);
  } else if (contents) {
    // Single direct stream (Contents() dereferences) — wrap it via a new ref.
    const ref = doc.context.nextRef();
    doc.context.assign(ref, contents);
    node.set(PDFName.of('Contents'), ref);
    contentRefs.push(ref);
  }
  const targets: PlannedTarget[] = [];
  let removedGlyphs = 0;
  let kernOps = 0;
  let partialOps = 0;
  let fallbackOps = 0;
  let lostKeptGlyphs = false;
  const doOps: Array<{ name: string; ctm: Matrix }> = [];
  for (const ref of contentRefs) {
    const stream = doc.context.lookup(ref) as PDFRawStream | undefined;
    if (!stream || typeof (stream as PDFRawStream).getContents !== 'function') continue;
    const raw = (stream as PDFRawStream).getContents();
    const decoded = await inflateIfNeeded(raw);
    const walk = walkContentStream(decoded, IDENT, pageMeasures);
    for (const d of walk.doOps) doOps.push(d);
    const r = removeTextInStream(decoded, box, tol, IDENT, pageMeasures);
    if (r.removedGlyphs) {
      targets.push({ ref, stream, newStream: r.newStream, isXObject: false });
      removedGlyphs += r.removedGlyphs;
      kernOps += r.kernOps;
      partialOps += r.partialOps;
      fallbackOps += r.fallbackOps;
      if (r.lostKept) lostKeptGlyphs = true;
    }
  }

  // --- Form XObjects that hold text (e.g. some Word/LaTeX exports) ---
  if (doOps.length) {
    try {
      const res = node.Resources() as PDFDict | undefined;
      const xo = res?.lookupMaybe(PDFName.of('XObject'), PDFDict);
      if (xo) {
        for (const d of doOps) {
          const entry = xo.get(PDFName.of(d.name));
          if (!(entry instanceof PDFRef)) continue;
          const xobj = doc.context.lookup(entry);
          if (!xobj) continue;
          const xdict = (xobj as unknown as { dict?: PDFDict }).dict ?? (xobj as unknown as PDFDict);
          if (xdict.get(PDFName.of('Subtype'))?.toString() !== '/Form') continue;
          const xstream = xobj as unknown as PDFRawStream;
          if (typeof xstream.getContents !== 'function') continue;
          const matrixRaw = xdict.lookup(PDFName.of('Matrix'));
          let xmat: Matrix = IDENT;
          if (matrixRaw && typeof (matrixRaw as unknown as { asArray?: unknown }).asArray === 'function') {
            const arr = (matrixRaw as unknown as { asArray(): unknown[] }).asArray().map((v: unknown) => Number(v));
            if (arr.length === 6 && arr.every((v) => Number.isFinite(v))) xmat = arr as Matrix;
          }
          const effCtm = matMul(d.ctm, xmat);
          let xMeasures = pageMeasures;
          try {
            const xr = xdict.lookupMaybe(PDFName.of('Resources'), PDFDict);
            if (xr) xMeasures = await buildFontMeasures(xr, doc);
          } catch { /* keep page measures */ }
          const raw = xstream.getContents();
          const decoded = await inflateIfNeeded(raw);
          const r = removeTextInStream(decoded, box, tol, effCtm, xMeasures);
          if (r.removedGlyphs) {
            targets.push({ ref: entry, stream: xstream, newStream: r.newStream, isXObject: true });
            removedGlyphs += r.removedGlyphs;
            kernOps += r.kernOps;
            partialOps += r.partialOps;
            fallbackOps += r.fallbackOps;
            if (r.lostKept) lostKeptGlyphs = true;
          }
        }
      }
    } catch { /* XObject pass is best-effort; the page pass already ran */ }
  }

  return { targets, removedGlyphs, kernOps, partialOps, fallbackOps, lostKeptGlyphs };
}

/** Apply a plan from planTextRemoval: swap every rewritten stream into the doc. */
export function applyPlannedRemoval(doc: PDFDocument, plan: PlannedRemoval): { streamsRewritten: number; xobjectsRewritten: number } {
  let streamsRewritten = 0;
  let xobjectsRewritten = 0;
  for (const t of plan.targets) {
    swapStream(doc, t.ref, t.stream, t.newStream);
    streamsRewritten++;
    if (t.isXObject) xobjectsRewritten++;
  }
  return { streamsRewritten, xobjectsRewritten };
}

/**
 * Remove every glyph inside `box` from page `pageIndex` (0-based) of an
 * already-loaded PDFDocument. Same work as removeTextInBox but without the
 * load/save, so the caller can remove several lines and draw all the
 * replacement text before saving once.
 */
export async function removeTextInDoc(
  doc: PDFDocument, pageIndex: number, box: LineBox, tol = 2,
): Promise<RemoveLineReport> {
  const plan = await planTextRemoval(doc, pageIndex, box, tol);
  const { streamsRewritten, xobjectsRewritten } = applyPlannedRemoval(doc, plan);
  return {
    removedGlyphs: plan.removedGlyphs,
    removedBlocks: 0,
    streamsRewritten,
    xobjectsRewritten,
    kernOps: plan.kernOps,
    partialOps: plan.partialOps,
    fallbackOps: plan.fallbackOps,
    lostKeptGlyphs: plan.lostKeptGlyphs,
  };
}

/**
 * Remove the image XObject drawn at PDF point (x, y) on page `pageIndex`
 * (0-based) — ZeroPDFs "Delete existing image". Finds the Do op whose
 * unit-square placement box (CTM) contains the point, splices that op out
 * of the content stream, and leaves the (now unused) resource alone.
 * Returns the removed XObject name, or null when no image is at the point.
 */
export async function removeImageAtPoint(
  doc: PDFDocument, pageIndex: number, x: number, y: number,
): Promise<{ removed: string | null }> {
  const page = doc.getPage(pageIndex);
  const node = page.node;

  const swapStream = (ref: PDFRef, stream: PDFRawStream, text: string) => {
    const dict = stream.dict.clone();
    dict.delete(PDFName.of('Filter'));
    dict.delete(PDFName.of('DecodeParms'));
    const bytes = latin1ToBytes(text);
    dict.set(PDFName.of('Length'), PDFNumber.of(bytes.length));
    const fresh = PDFRawStream.of(dict, bytes);
    doc.context.assign(ref, fresh);
  };

  const contents = node.Contents();
  const contentRefs: PDFRef[] = [];
  if (contents instanceof PDFRef) contentRefs.push(contents);
  else if (contents instanceof PDFArray) {
    for (const c of contents.asArray()) if (c instanceof PDFRef) contentRefs.push(c);
  } else if (contents) {
    const ref = doc.context.nextRef();
    doc.context.assign(ref, contents);
    node.set(PDFName.of('Contents'), ref);
    contentRefs.push(ref);
  }

  // XObject name -> is it an image (not a Form)?
  const isImage = (name: string): boolean => {
    try {
      const res = node.Resources();
      const xo = res.lookupMaybe(PDFName.of('XObject'), PDFDict);
      if (!xo) return false;
      const entry = xo.get(PDFName.of(name));
      if (!(entry instanceof PDFRef)) return false;
      const xobj = doc.context.lookup(entry) as unknown as { dict?: PDFDict } | PDFDict | undefined;
      // Streams carry their dict in .dict; plain dicts are the dict.
      const dict = (xobj as { dict?: PDFDict })?.dict ?? (xobj as PDFDict | undefined);
      return dict?.get?.(PDFName.of('Subtype'))?.toString() === '/Image';
    } catch { return false; }
  };

  for (const ref of contentRefs) {
    const stream = doc.context.lookup(ref) as PDFRawStream | undefined;
    if (!stream || typeof (stream as PDFRawStream).getContents !== 'function') continue;
    const raw = (stream as PDFRawStream).getContents();
    const decoded = await inflateIfNeeded(raw);
    const walk = walkContentStream(decoded, IDENT);
    for (const d of walk.doOps) {
      if (!isImage(d.name)) continue;
      const corners = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([px, py]) => matApply(d.ctm, px, py));
      const xs = corners.map((c) => c[0]);
      const ys = corners.map((c) => c[1]);
      if (x >= Math.min(...xs) && x <= Math.max(...xs) && y >= Math.min(...ys) && y <= Math.max(...ys)) {
        swapStream(ref, stream, decoded.slice(0, d.start) + decoded.slice(d.end));
        return { removed: d.name };
      }
    }
  }
  return { removed: null };
}

/**
 * Remove every glyph inside `box` from page `pageIndex` (0-based) of the PDF
 * in `pdfBytes`, rewriting the page content stream and any Form XObject
 * streams that hold matching text. Returns the new file bytes plus a report.
 * The replacement text is NOT drawn here — the caller draws it with pdf-lib
 * after this returns (same doc flow: load, remove, draw, save).
 */
export async function removeTextInBox(
  pdfBytes: Uint8Array, pageIndex: number, box: LineBox, tol = 2,
): Promise<RemoveLineReport & { bytes: Uint8Array }> {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const report = await removeTextInDoc(doc, pageIndex, box, tol);
  const bytes = await doc.save({ useObjectStreams: false });
  return { ...report, bytes };
}

// ---------------------------------------------------------------------------
// Partial in-place line edit (editor entry point)
// ---------------------------------------------------------------------------

export interface LineSpanEdit {
  ok: boolean;
  changed: boolean;
  removedGlyphs: number;
  kernOps: number;
  partialOps: number;
  fallbackOps: number;
  /** Page-space x where the replacement text starts. */
  spanX?: number;
  /** Page-space baseline of the line. */
  spanY?: number;
  fontSize?: number;
  /** The new middle text to draw at (spanX, spanY) — '' for a pure deletion. */
  replacement?: string;
  reason?: string;
}

/**
 * Partial in-place edit of one text line: diff `line.text` against
 * `newText`, kern-remove ONLY the changed character span, and report where
 * the replacement text must be drawn. Unchanged words stay in the file at
 * their exact positions — nothing is redrawn. Returns ok:false (and changes
 * nothing) when the line cannot be edited this way: the content-stream text
 * does not reconstruct to line.text (e.g. Canva per-glyph files), the span
 * boundaries split a glyph, or a fallback deletion would eat kept text.
 * The caller falls back to whole-line remove + redraw in that case.
 */
export async function editTextLineInDoc(
  doc: PDFDocument, pageIndex: number,
  line: { text: string; x: number; y: number; w: number; h: number; fontSize: number; baseline: number },
  newText: string,
): Promise<LineSpanEdit> {
  const base = { ok: true, changed: false, removedGlyphs: 0, kernOps: 0, partialOps: 0, fallbackOps: 0 };
  if (newText === line.text) return base;
  // Character-level diff: common prefix + common suffix.
  const oldText = line.text;
  let prefix = 0;
  while (prefix < oldText.length && prefix < newText.length && oldText[prefix] === newText[prefix]) prefix++;
  let suffix = 0;
  while (suffix < oldText.length - prefix && suffix < newText.length - prefix &&
    oldText[oldText.length - 1 - suffix] === newText[newText.length - 1 - suffix]) suffix++;
  const oldMid = oldText.slice(prefix, oldText.length - suffix);
  const newMid = newText.slice(prefix, newText.length - suffix);

  // Walk the page stream(s) with measures; collect the ops on this line.
  const node = doc.getPage(pageIndex).node;
  let pageMeasures: Map<string, FontMeasure>;
  try {
    const res = node.Resources() as PDFDict | undefined;
    pageMeasures = await buildFontMeasures(res ?? null, doc);
  } catch { pageMeasures = new Map(); }
  const contents = node.Contents();
  const contentRefs: PDFRef[] = [];
  if (contents instanceof PDFRef) contentRefs.push(contents);
  else if (contents instanceof PDFArray) {
    for (const c of contents.asArray()) if (c instanceof PDFRef) contentRefs.push(c);
  } else if (contents) {
    // Single direct stream (Contents() dereferences) — wrap it via a new ref.
    const ref = doc.context.nextRef();
    doc.context.assign(ref, contents);
    node.set(PDFName.of('Contents'), ref);
    contentRefs.push(ref);
  }
  const tol = 2;
  const lineOps: GlyphOp[] = [];
  for (const ref of contentRefs) {
    const stream = doc.context.lookup(ref) as PDFRawStream | undefined;
    if (!stream || typeof (stream as PDFRawStream).getContents !== 'function') continue;
    const decoded = await inflateIfNeeded((stream as PDFRawStream).getContents());
    const walk = walkContentStream(decoded, IDENT, pageMeasures);
    for (const op of walk.glyphs) {
      if (op.y < line.y - tol || op.y > line.y + line.h + tol) continue;
      const opX0 = op.glyphs.length ? Math.min(...op.glyphs.map((g) => g.x0)) : op.x;
      const opX1 = op.glyphs.length ? Math.max(...op.glyphs.map((g) => g.x1)) : op.x + op.advance;
      if (opX1 < line.x - tol || opX0 > line.x + line.w + tol) continue;
      lineOps.push(op);
    }
  }
  if (!lineOps.length) return { ...base, ok: false, reason: 'no text ops on this line' };

  // Reconstruct the line text in reading (x) order, with a char->glyph map.
  const ordered = [...lineOps].sort((a, b) => a.x - b.x);
  let reconstructed = '';
  const charMap: Array<{ glyph: GlyphInfo; start: number; len: number }> = [];
  for (const op of ordered) {
    let gi = 0;
    for (const seg of op.segments) {
      if (seg.kind !== 'text') continue;
      const text = seg.text;
      const segStart = reconstructed.length;
      reconstructed += text;
      let consumed = 0;
      while (consumed < text.length && gi < op.glyphs.length) {
        const g = op.glyphs[gi++];
        charMap.push({ glyph: g, start: segStart + consumed, len: g.ch.length });
        consumed += g.ch.length;
      }
    }
  }
  if (reconstructed !== oldText) return { ...base, ok: false, reason: 'line text does not reconstruct from the content stream' };

  // Map the changed span [prefix, oldText.length - suffix) to whole glyphs.
  const spanStart = prefix;
  const spanEnd = oldText.length - suffix;
  const spanGlyphs = charMap.filter((c) => c.start >= spanStart && c.start + c.len <= spanEnd);
  const covered = spanGlyphs.reduce((n, c) => n + c.len, 0);
  if (covered !== spanEnd - spanStart) return { ...base, ok: false, reason: 'changed span does not align with glyph boundaries' };

  let spanX0: number;
  let spanX1: number;
  if (spanGlyphs.length) {
    spanX0 = Math.min(...spanGlyphs.map((c) => c.glyph.x0));
    spanX1 = Math.max(...spanGlyphs.map((c) => c.glyph.x1));
  } else {
    // Pure insertion: x at the insertion point (first glyph at/after it, else line end).
    const at = charMap.find((c) => c.start >= spanStart);
    spanX0 = spanX1 = at ? at.glyph.x0 : line.x + line.w;
  }
  if (oldMid.length === 0) {
    // Nothing to remove — the caller only draws the inserted text.
    return { ...base, changed: true, spanX: spanX0, spanY: line.baseline, fontSize: line.fontSize, replacement: newMid };
  }
  const spanBox: LineBox = { x: spanX0, y: line.y, w: Math.max(0, spanX1 - spanX0), h: line.h };
  const plan = await planTextRemoval(doc, pageIndex, spanBox, 0.5);
  if (plan.lostKeptGlyphs) return { ...base, ok: false, reason: 'removal would eat kept text' };
  applyPlannedRemoval(doc, plan);
  return {
    ...base, changed: true,
    removedGlyphs: plan.removedGlyphs,
    kernOps: plan.kernOps, partialOps: plan.partialOps, fallbackOps: plan.fallbackOps,
    spanX: spanX0, spanY: line.baseline, fontSize: line.fontSize, replacement: newMid,
  };
}
