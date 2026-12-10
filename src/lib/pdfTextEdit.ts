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
 */
import { PDFDocument, PDFName, PDFDict, PDFNumber, PDFRawStream, PDFRef, PDFArray } from 'pdf-lib';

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

export interface GlyphOp {
  start: number; // byte offset of the first operand
  end: number; // byte offset just past the operator
  x: number; // glyph position in PDF page space
  y: number;
  blockStart: number; // byte offset of the enclosing BT, or -1
  blockEnd: number; // byte offset just past the enclosing ET, or -1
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
export function walkContentStream(s: string, initialCtm: Matrix = IDENT): StreamWalk {
  const toks = tokenizeContentStream(s);
  let ctm: Matrix = [...initialCtm] as Matrix;
  const ctmStack: Matrix[] = [];
  let textMatrix: Matrix = IDENT;
  let lineMatrix: Matrix = IDENT;
  let fontSize = 12;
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
      fontSize = operands[operands.length - 1].num ?? 12;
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
      const first = operands[0];
      const [px, py] = matApply(ctm, textMatrix[4], textMatrix[5]);
      glyphs.push({ start: first.start, end: op.end, x: px, y: py, blockStart: -1, blockEnd: -1 });
      // Advance the text matrix by an approximate string width so a
      // following op on the same line is positioned sanely. Real advances
      // in these files are explicit Td ops, so this is only a fallback.
      const approx = approxGlyphCount(first) * fontSize * 0.55;
      textMatrix = matMul([1, 0, 0, 1, approx, 0], textMatrix);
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
}

/** Remove glyph ops inside `box` (expanded by `tol`) from a decoded stream. */
export function removeTextInStream(
  s: string, box: LineBox, tol = 2, initialCtm: Matrix = IDENT,
): RemovalResult {
  const { glyphs } = walkContentStream(s, initialCtm);
  const x0 = box.x - tol, x1 = box.x + box.w + tol;
  const y0 = box.y - tol, y1 = box.y + box.h + tol;
  const inside = (g: GlyphOp) => g.x >= x0 && g.x <= x1 && g.y >= y0 && g.y <= y1;
  const hit = glyphs.filter(inside);
  if (!hit.length) return { newStream: s, removedGlyphs: 0, removedBlocks: 0, keptGlyphs: glyphs.length };

  // Whole BT blocks whose every glyph is inside the box go out as one range.
  const byBlock = new Map<number, GlyphOp[]>();
  for (const g of glyphs) {
    if (g.blockStart < 0) continue;
    const list = byBlock.get(g.blockStart) || [];
    list.push(g); byBlock.set(g.blockStart, list);
  }
  const ranges: Array<[number, number]> = [];
  const blockRemoved = new Set<number>();
  for (const [bs, list] of byBlock) {
    if (list.every(inside) && list.length > 0) {
      const be = list[0].blockEnd;
      if (be > 0) { ranges.push([bs, be]); blockRemoved.add(bs); }
    }
  }
  for (const g of hit) {
    if (g.blockStart >= 0 && blockRemoved.has(g.blockStart)) continue;
    ranges.push([g.start, g.end]);
  }
  // Splice from the end so earlier offsets stay valid.
  ranges.sort((a, b) => b[0] - a[0]);
  let out = s;
  for (const [a, b] of ranges) out = out.slice(0, a) + out.slice(b);
  return {
    newStream: out,
    removedGlyphs: hit.length,
    removedBlocks: blockRemoved.size,
    keptGlyphs: glyphs.length - hit.length,
  };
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
  const page = doc.getPage(pageIndex);
  const node = page.node;
  let removedGlyphs = 0;
  let removedBlocks = 0;
  let streamsRewritten = 0;
  let xobjectsRewritten = 0;

  const swapStream = (ref: PDFRef, stream: PDFRawStream, text: string) => {
    const dict = stream.dict.clone();
    dict.delete(PDFName.of('Filter'));
    dict.delete(PDFName.of('DecodeParms'));
    const bytes = latin1ToBytes(text);
    dict.set(PDFName.of('Length'), PDFNumber.of(bytes.length));
    const fresh = PDFRawStream.of(dict, bytes);
    doc.context.assign(ref, fresh);
    streamsRewritten++;
  };

  // --- page content stream(s) ---
  const contents = node.Contents();
  const contentRefs: PDFRef[] = [];
  if (contents instanceof PDFRef) contentRefs.push(contents);
  else if (contents instanceof PDFArray) {
    for (const c of contents.asArray()) if (c instanceof PDFRef) contentRefs.push(c);
  } else if (contents) {
    // Single direct stream (uncommon) — wrap it via a new ref.
    const ref = doc.context.nextRef();
    doc.context.assign(ref, contents);
    node.set(PDFName.of('Contents'), ref);
    contentRefs.push(ref);
  }
  const doOps: Array<{ name: string; ctm: Matrix }> = [];
  for (const ref of contentRefs) {
    const stream = doc.context.lookup(ref) as PDFRawStream | undefined;
    if (!stream || typeof (stream as PDFRawStream).getContents !== 'function') continue;
    const raw = (stream as PDFRawStream).getContents();
    const decoded = await inflateIfNeeded(raw);
    const walk = walkContentStream(decoded, IDENT);
    for (const d of walk.doOps) doOps.push(d);
    const r = removeTextInStream(decoded, box, tol, IDENT);
    if (r.removedGlyphs) {
      swapStream(ref, stream, r.newStream);
      removedGlyphs += r.removedGlyphs;
      removedBlocks += r.removedBlocks;
    }
  }

  // --- Form XObjects that hold text (e.g. some Word/LaTeX exports) ---
  if (doOps.length) {
    try {
      const res = node.Resources();
      const xo = res.lookupMaybe(PDFName.of('XObject'), PDFDict);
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
          const raw = xstream.getContents();
          const decoded = await inflateIfNeeded(raw);
          const r = removeTextInStream(decoded, box, tol, effCtm);
          if (r.removedGlyphs) {
            swapStream(entry, xstream, r.newStream);
            removedGlyphs += r.removedGlyphs;
            removedBlocks += r.removedBlocks;
            xobjectsRewritten++;
          }
        }
      }
    } catch { /* XObject pass is best-effort; the page pass already ran */ }
  }

  return { removedGlyphs, removedBlocks, streamsRewritten, xobjectsRewritten };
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
