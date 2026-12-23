import {
  decodePDFRawStream,
  PDFArray,
  PDFDict,
  PDFRawStream,
  PDFDocument,
  StandardFonts,
  rgb,
  degrees,
  PDFName,
  PDFString,
  PageSizes,
} from 'pdf-lib';
import JSZip from 'jszip';
import { Document as DocxDocument, Packer, Paragraph, TextRun as DocxTextRun } from 'docx';
import { encryptPDF } from '@pdfsmaller/pdf-encrypt-lite';
import {
  loadPdfJs,
  renderPageToCanvas,
  extractAllPagesText,
  applyDestructiveRedaction,
  addWatermark,
  addPageNumbersOrHeaders,
  addBatesNumbers,
  flattenPdf,
  repairPdf,
  invertPdfColors,
  type RedactBox,
} from './pdfEngine';
import {
  groupTextItemsIntoLines,
  removeTextInDoc,
  type TextLine,
} from './pdfTextEdit';

export type EditorToolMode =
  | 'select'
  | 'text'
  | 'link'
  | 'form'
  | 'image'
  | 'sign'
  | 'whiteout'
  | 'annotate'
  | 'shape'
  | 'redact';

export type TextEditSafetyMode = 'permanent' | 'cover';
export type AnnotateSubTool = 'highlight' | 'strikethrough' | 'underline' | 'draw' | 'note';
export type ShapeSubTool = 'rect' | 'ellipse' | 'line' | 'arrow';
export type FormFieldSubTool = 'text' | 'checkbox' | 'dropdown';
export type FontFamilyChoice = 'sans' | 'serif' | 'mono';

export interface EditorElementBase {
  id: string;
  pageIndex: number; // 0-based
  x: number; // PDF points from left
  y: number; // PDF points from top (converted to bottom-up on save)
  w: number;
  h: number;
}

export interface DetectedTextLine extends TextLine {
  fontFamily?: FontFamilyChoice;
  originalFontName?: string;
}

export interface TextOverlayElement extends EditorElementBase {
  kind: 'text';
  text: string;
  fontSize: number;
  fontFamily: FontFamilyChoice;
  originalFontName?: string;
  bold: boolean;
  italic: boolean;
  color: string;
  bgColor?: string;
  safetyMode?: TextEditSafetyMode;
  originalLine?: DetectedTextLine;
  origBoxX?: number; // initial top-left x in PDF points (for drag delta)
  origBoxY?: number; // initial top-left y in top-down PDF points (for drag delta)
}

export interface LinkOverlayElement extends EditorElementBase {
  kind: 'link';
  url: string;
}

export interface FormOverlayElement extends EditorElementBase {
  kind: 'form';
  fieldType: FormFieldSubTool;
  fieldName: string;
  defaultValue?: string;
  options?: string[];
}

export interface ImageOverlayElement extends EditorElementBase {
  kind: 'image' | 'sign';
  dataUrl: string;
}

export interface WhiteoutOverlayElement extends EditorElementBase {
  kind: 'whiteout';
  fillColor: string;
}

export interface AnnotateOverlayElement extends EditorElementBase {
  kind: 'annotate';
  subTool: AnnotateSubTool;
  color: string;
  opacity: number;
  noteText?: string;
  points?: Array<{ x: number; y: number }>;
}

export interface ShapeOverlayElement extends EditorElementBase {
  kind: 'shape';
  subTool: ShapeSubTool;
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  opacity: number;
}

export interface RedactOverlayElement extends EditorElementBase {
  kind: 'redact';
  fillColor: string;
}

export type EditorElement =
  | TextOverlayElement
  | LinkOverlayElement
  | FormOverlayElement
  | ImageOverlayElement
  | WhiteoutOverlayElement
  | AnnotateOverlayElement
  | ShapeOverlayElement
  | RedactOverlayElement;

export interface CommandEntry {
  id: string;
  op: string;
  label: string;
  timestamp: number;
  bytes: Uint8Array;
}

export interface DocumentSession {
  id: string;
  fileName: string;
  original: Uint8Array;
  current: Uint8Array;
  version: number;
  history: CommandEntry[];
  cursor: number;
  dirty: boolean;
}

const MAX_HISTORY = 20;

export function createSession(fileName: string, bytes: Uint8Array): DocumentSession {
  const copy = bytes.slice();
  return {
    id: `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    fileName: fileName || 'document.pdf',
    original: copy,
    current: copy,
    version: Date.now(),
    history: [
      {
        id: 'init',
        op: 'open',
        label: 'Opened document',
        timestamp: Date.now(),
        bytes: copy,
      },
    ],
    cursor: 0,
    dirty: false,
  };
}

export function pushSessionSnapshot(
  session: DocumentSession,
  op: string,
  label: string,
  nextBytes: Uint8Array
): DocumentSession {
  const copy = nextBytes.slice();
  const sliced = session.history.slice(0, session.cursor + 1);
  sliced.push({
    id: `cmd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    op,
    label,
    timestamp: Date.now(),
    bytes: copy,
  });
  const trimmed = sliced.length > MAX_HISTORY ? sliced.slice(sliced.length - MAX_HISTORY) : sliced;
  return {
    ...session,
    current: copy,
    version: session.version + 1,
    history: trimmed,
    cursor: trimmed.length - 1,
    dirty: true,
  };
}

export function undoSession(session: DocumentSession): DocumentSession {
  if (session.cursor <= 0) return session;
  const nextCursor = session.cursor - 1;
  return {
    ...session,
    cursor: nextCursor,
    current: session.history[nextCursor].bytes,
    version: session.version + 1,
    dirty: nextCursor > 0,
  };
}

export function redoSession(session: DocumentSession): DocumentSession {
  if (session.cursor >= session.history.length - 1) return session;
  const nextCursor = session.cursor + 1;
  return {
    ...session,
    cursor: nextCursor,
    current: session.history[nextCursor].bytes,
    version: session.version + 1,
    dirty: true,
  };
}

export async function createBlankPdf(size: 'a4' | 'letter' = 'a4'): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage(size === 'letter' ? PageSizes.Letter : PageSizes.A4);
  return doc.save();
}

// --- IndexedDB Autosave ---
const IDB_NAME = 'zeropdf-editor-pro-v1';
const IDB_STORE = 'drafts';
const DRAFT_KEY = 'latest';

function openDraftDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(IDB_STORE)) {
        req.result.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export interface SavedDraftInfo {
  fileName: string;
  savedAt: number;
  bytes: Uint8Array;
}

export async function saveDraftToStorage(fileName: string, bytes: Uint8Array): Promise<void> {
  try {
    if (bytes.byteLength > 80 * 1024 * 1024) return;
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put({ fileName, savedAt: Date.now(), bytes: bytes.slice() }, DRAFT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export async function loadDraftFromStorage(): Promise<SavedDraftInfo | null> {
  try {
    const db = await openDraftDb();
    const res = await new Promise<SavedDraftInfo | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(DRAFT_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (res && res.bytes) {
      return {
        fileName: res.fileName || 'draft.pdf',
        savedAt: res.savedAt || Date.now(),
        bytes: res.bytes instanceof Uint8Array ? res.bytes : new Uint8Array(res.bytes),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function clearDraftFromStorage(): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(DRAFT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}

// --- Helpers ---
function hexToRgb(hex: string) {
  const clean = (hex || '#000000').replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  const num = parseInt(full.slice(0, 6), 16);
  return rgb(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
}

function pickStandardFont(family: FontFamilyChoice, bold: boolean, italic: boolean): StandardFonts {
  if (family === 'serif') {
    if (bold && italic) return StandardFonts.TimesRomanBoldItalic;
    if (bold) return StandardFonts.TimesRomanBold;
    if (italic) return StandardFonts.TimesRomanItalic;
    return StandardFonts.TimesRoman;
  }
  if (family === 'mono') {
    if (bold && italic) return StandardFonts.CourierBoldOblique;
    if (bold) return StandardFonts.CourierBold;
    if (italic) return StandardFonts.CourierOblique;
    return StandardFonts.Courier;
  }
  if (bold && italic) return StandardFonts.HelveticaBoldOblique;
  if (bold) return StandardFonts.HelveticaBold;
  if (italic) return StandardFonts.HelveticaOblique;
  return StandardFonts.Helvetica;
}

function sanitizePdfText(s: string): string {
  return s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '?');
}

function classifyFontMetadata(rawName: string, styleFamily: string): {
  fontFamily: FontFamilyChoice;
  originalFontName: string;
  bold: boolean;
  italic: boolean;
} {
  // Strip 6-letter subset prefix (e.g. "AAAAAA+TimesNewRomanPSMT" -> "TimesNewRomanPSMT")
  const stripped = (rawName || '').replace(/^[A-Z]{6}\+/, '').trim();
  const strippedLow = stripped.toLowerCase();
  const styleLow = (styleFamily || '').toLowerCase();

  // Classify from real PDF BaseFont name FIRST so pdf.js's default "sans-serif" fallback
  // never overrides embedded TrueType serif subsets like AAAAAA+TimesNewRomanPSMT!
  let fontFamily: FontFamilyChoice = 'sans';
  if (strippedLow) {
    if (/(courier|mono|consolas|menlo|monaco|fira.?code|jetbrains|source.?code|inconsolata|lucida.?console|andale)/i.test(strippedLow)) {
      fontFamily = 'mono';
    } else if (
      /(times|roman|georgia|cambria|garamond|palatino|baskerville|minion|charter|merriweather|playfair|didot|bodoni|constantia|perpetua|rockwell|goudy|bookman|century\s*(schoolbook|old)|bitstream.*serif|liberation.*serif|dejavu.*serif|noto.*serif|pt.*serif|\bserif\b)/i.test(strippedLow) &&
      !/(sans|gothic)/i.test(strippedLow)
    ) {
      fontFamily = 'serif';
    } else {
      fontFamily = 'sans';
    }
  } else if (/mono/i.test(styleLow)) {
    fontFamily = 'mono';
  } else if (/\bserif\b/i.test(styleLow) && !/sans/i.test(styleLow)) {
    fontFamily = 'serif';
  }

  const bold = /(bold|black|heavy|semibold|demi|extrabold|medi)/i.test(stripped);
  const italic = /(italic|oblique|slant)/i.test(stripped);

  // Humanize font name for UI display (e.g. "TimesNewRomanPSMT" -> "Times New Roman")
  let display = stripped
    .replace(/PSMT$|PS-BoldMT$|PS-ItalicMT$|PS-BoldItalicMT$|MT$|Std$|Pro$/i, '')
    .replace(/[-_,]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
  if (!display) {
    display = fontFamily === 'serif' ? 'Serif' : fontFamily === 'mono' ? 'Monospace' : 'Sans-Serif';
  }
  return { fontFamily, originalFontName: display, bold, italic };
}


async function extractOrderedPageBaseFonts(pdfBytes: Uint8Array, pageIndex: number): Promise<string[]> {
  try {
    const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const page = doc.getPages()[pageIndex];
    if (!page) return [];
    const resources = page.node.Resources();
    const fontDict = resources?.lookupMaybe?.(PDFName.of('Font'), PDFDict);
    if (!fontDict) return [];
    const keyToBase = new Map<string, string>();
    for (const [k, v] of fontDict.entries()) {
      const keyName = (k as any).decodeText ? (k as any).decodeText() : k.toString().replace(/^\//, '');
      const fObj = doc.context.lookupMaybe(v, PDFDict);
      const bf = fObj?.get(PDFName.of('BaseFont'));
      if (bf) {
        const bfStr = typeof (bf as any).decodeText === 'function'
          ? (bf as any).decodeText()
          : bf.toString().replace(/^\//, '');
        if (bfStr) keyToBase.set(keyName, bfStr);
      }
    }
    if (keyToBase.size === 0) return [];

    // Order by first /FontKey <size> Tf appearance in page content streams (matches pdf.js g_d0_f1, f2, ...)
    const ordered: string[] = [];
    const seen = new Set<string>();
    const contents = page.node.Contents();
    const refs: any[] = [];
    if (contents instanceof PDFArray) {
      for (let i = 0; i < contents.size(); i++) refs.push(contents.get(i));
    } else if (contents) {
      refs.push(contents);
    }
    const decoder = new TextDecoder('latin1');
    for (const ref of refs) {
      const st = doc.context.lookup(ref);
      if (st instanceof PDFRawStream) {
        try {
          const decoded = decodePDFRawStream(st).decode();
          const text = decoder.decode(decoded);
          const re = /\/([A-Za-z0-9._+\-]+)\s+[-+]?\d*\.?\d+\s+Tf\b/g;
          let m: RegExpExecArray | null;
          while ((m = re.exec(text)) !== null) {
            const k = m[1];
            if (!seen.has(k) && keyToBase.has(k)) {
              seen.add(k);
              ordered.push(keyToBase.get(k)!);
            }
          }
        } catch {}
      }
    }
    for (const [k, v] of keyToBase.entries()) {
      if (!seen.has(k)) ordered.push(v);
    }
    return ordered;
  } catch {
    return [];
  }
}

export async function extractPageTextLines(
  pdfBytes: Uint8Array,
  pageIndex: number
): Promise<{ width: number; height: number; lines: DetectedTextLine[] }> {
  const pdf = await loadPdfJs(pdfBytes);
  try {
    const page = await pdf.getPage(pageIndex + 1);
    const vp = page.getViewport({ scale: 1 });
    // Trigger operator list once so page.commonObjs is populated with real PDF BaseFont names
    try {
      await page.getOperatorList();
    } catch {
      // Non-fatal fallback to tc.styles
    }
    const tc = await page.getTextContent();
    const rawItems = (tc.items as any[]) || [];
    const styles = (tc.styles as Record<string, any>) || {};
    const baseLines = groupTextItemsIntoLines(rawItems);

    // pdfjs-dist v6+ hides FontFaceObject.name; read real PDF /BaseFont names via pdf-lib when needed
    let hasCommonObjName = false;
    try {
      for (const fnKey of Object.keys(styles)) {
        if (page.commonObjs?.has?.(fnKey) && page.commonObjs.get(fnKey)?.name) {
          hasCommonObjName = true;
          break;
        }
      }
    } catch {}
    const orderedBaseFonts = hasCommonObjName ? [] : await extractOrderedPageBaseFonts(pdfBytes, pageIndex);

    const enriched: DetectedTextLine[] = baseLines.map((line) => {
      // Find matching raw text item on this line to read its exact PDF fontName
      const match = rawItems.find((it) => {
        if (!it || typeof it.str !== 'string' || !it.str.trim() || !Array.isArray(it.transform)) return false;
        const ix = it.transform[4];
        const iy = it.transform[5];
        return Math.abs(iy - line.baseline) <= Math.max(4, line.fontSize * 0.45) && ix >= line.x - 4 && ix <= line.x + line.w + 4;
      });
      const fn = match?.fontName || '';
      let pdfFontName = '';
      try {
        if (fn && page.commonObjs?.has?.(fn)) {
          const obj = page.commonObjs.get(fn);
          pdfFontName = obj?.name || '';
        }
      } catch {
        // Ignore missing commonObjs
      }
      if (!pdfFontName && fn && orderedBaseFonts.length > 0) {
        const fm = fn.match(/_f(\d+)$/);
        if (fm) {
          const idx = parseInt(fm[1], 10) - 1;
          if (idx >= 0 && idx < orderedBaseFonts.length) {
            pdfFontName = orderedBaseFonts[idx];
          }
        }
      }
      const styleFamily = fn && styles[fn]?.fontFamily ? String(styles[fn].fontFamily) : '';
      const meta = classifyFontMetadata(pdfFontName, styleFamily);
      return {
        ...line,
        fontFamily: meta.fontFamily,
        originalFontName: meta.originalFontName,
        bold: Boolean(line.bold || meta.bold),
        italic: Boolean(line.italic || meta.italic),
      };
    });

    return { width: vp.width, height: vp.height, lines: enriched };
  } finally {
    try { pdf.destroy?.(); } catch {}
  }
}

export interface CommitResult {
  bytes: Uint8Array;
  removedCount: number;
  redactionVerified: boolean;
}

export async function applyEditorOperations(
  pdfBytes: Uint8Array,
  elements: EditorElement[]
): Promise<CommitResult> {
  if (elements.length === 0) {
    return { bytes: pdfBytes.slice(), removedCount: 0, redactionVerified: true };
  }

  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const pages = doc.getPages();
  const fontCache = new Map<StandardFonts, any>();
  const getFont = async (sf: StandardFonts) => {
    let f = fontCache.get(sf);
    if (!f) {
      f = await doc.embedFont(sf);
      fontCache.set(sf, f);
    }
    return f;
  };

  let removedCount = 0;
  const removedMap = new Map<string, number>();

  // 1. Permanent text replacements: remove original text bytes from content stream first
  for (const el of elements) {
    if (el.kind === 'text' && el.originalLine && el.safetyMode !== 'cover') {
      try {
        const rep = await removeTextInDoc(doc, el.pageIndex, {
          x: el.originalLine.x,
          y: el.originalLine.y,
          w: el.originalLine.w,
          h: el.originalLine.h,
        });
        removedCount += rep.removed;
        removedMap.set(el.id, rep.removed);
      } catch {
        removedMap.set(el.id, 0);
      }
    }
  }

  const form = doc.getForm();
  const redactBoxes: RedactBox[] = [];

  for (const el of elements) {
    const page = pages[el.pageIndex];
    if (!page) continue;
    const { width: pw, height: ph } = page.getSize();
    const pdfYBottom = ph - (el.y + el.h);

    if (el.kind === 'whiteout') {
      page.drawRectangle({
        x: el.x,
        y: pdfYBottom,
        width: el.w,
        height: el.h,
        color: hexToRgb(el.fillColor || '#ffffff'),
      });
    } else if (el.kind === 'text') {
      // Draw cover rectangle ONLY if Cover mode was chosen OR if stream removal could not strip the original text
      const streamRemoved = removedMap.get(el.id) ?? 0;
      const needsCover = Boolean(el.originalLine && (el.safetyMode === 'cover' || streamRemoved === 0));
      if (needsCover && el.originalLine) {
        page.drawRectangle({
          x: Math.max(0, el.originalLine.x - 1.5),
          y: Math.max(0, el.originalLine.y - 2),
          width: el.originalLine.w + 4,
          height: el.originalLine.h + 4,
          color: hexToRgb(el.bgColor && el.bgColor !== 'transparent' ? el.bgColor : '#ffffff'),
        });
      } else if (!el.originalLine && el.bgColor && el.bgColor !== 'transparent') {
        page.drawRectangle({
          x: el.x,
          y: pdfYBottom,
          width: el.w,
          height: el.h,
          color: hexToRgb(el.bgColor),
        });
      }

      const safeText = sanitizePdfText(el.text || '');
      if (safeText.trim().length > 0) {
        const sf = pickStandardFont(el.fontFamily, el.bold, el.italic);
        const font = await getFont(sf);
        const lines = safeText.split('\n');
        const lh = el.fontSize * 1.2;

        // Preserve exact original baseline when editing in-place, plus any user drag delta!
        let baseX = el.x + 1;
        let baseY = ph - el.y - el.fontSize * 0.88;
        if (el.originalLine) {
          const dx = el.origBoxX !== undefined ? el.x - el.origBoxX : 0;
          const dy = el.origBoxY !== undefined ? el.y - el.origBoxY : 0;
          baseX = el.originalLine.x + (Math.abs(dx) < 1 ? 0 : dx);
          baseY = el.originalLine.baseline - (Math.abs(dy) < 1 ? 0 : dy);
        }

        lines.forEach((line, idx) => {
          if (!line) return;
          const drawY = baseY - idx * lh;
          page.drawText(line, {
            x: Math.max(2, baseX),
            y: Math.max(2, drawY),
            size: el.fontSize,
            font,
            color: hexToRgb(el.color),
          });
        });
      }
    } else if (el.kind === 'image' || el.kind === 'sign') {
      try {
        const res = await fetch(el.dataUrl);
        const ab = await res.arrayBuffer();
        const bytes = new Uint8Array(ab);
        const isPng = el.dataUrl.startsWith('data:image/png') || (bytes[0] === 0x89 && bytes[1] === 0x50);
        const img = isPng ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
        page.drawImage(img, {
          x: el.x,
          y: pdfYBottom,
          width: el.w,
          height: el.h,
        });
      } catch {
        // Ignore corrupt image payload
      }
    } else if (el.kind === 'shape') {
      const hasFill = el.fillColor && el.fillColor !== 'none';
      if (el.subTool === 'rect') {
        page.drawRectangle({
          x: el.x,
          y: pdfYBottom,
          width: el.w,
          height: el.h,
          borderColor: hexToRgb(el.strokeColor),
          borderWidth: el.strokeWidth,
          color: hasFill ? hexToRgb(el.fillColor) : undefined,
          opacity: el.opacity,
          borderOpacity: el.opacity,
        });
      } else if (el.subTool === 'ellipse') {
        page.drawEllipse({
          x: el.x + el.w / 2,
          y: pdfYBottom + el.h / 2,
          xScale: el.w / 2,
          yScale: el.h / 2,
          borderColor: hexToRgb(el.strokeColor),
          borderWidth: el.strokeWidth,
          color: hasFill ? hexToRgb(el.fillColor) : undefined,
          opacity: el.opacity,
          borderOpacity: el.opacity,
        });
      } else if (el.subTool === 'line' || el.subTool === 'arrow') {
        const x1 = el.x;
        const y1 = ph - el.y;
        const x2 = el.x + el.w;
        const y2 = pdfYBottom;
        page.drawLine({
          start: { x: x1, y: y1 },
          end: { x: x2, y: y2 },
          thickness: el.strokeWidth,
          color: hexToRgb(el.strokeColor),
          opacity: el.opacity,
        });
        if (el.subTool === 'arrow') {
          const angle = Math.atan2(y2 - y1, x2 - x1);
          const headLen = Math.max(8, el.strokeWidth * 4);
          for (const sign of [-1, 1]) {
            const ax = x2 - headLen * Math.cos(angle + sign * 0.45);
            const ay = y2 - headLen * Math.sin(angle + sign * 0.45);
            page.drawLine({
              start: { x: x2, y: y2 },
              end: { x: ax, y: ay },
              thickness: el.strokeWidth,
              color: hexToRgb(el.strokeColor),
              opacity: el.opacity,
            });
          }
        }
      }
    } else if (el.kind === 'annotate') {
      if (el.subTool === 'highlight') {
        page.drawRectangle({
          x: el.x,
          y: pdfYBottom,
          width: el.w,
          height: el.h,
          color: hexToRgb(el.color || '#fde047'),
          opacity: el.opacity ?? 0.35,
        });
      } else if (el.subTool === 'strikethrough') {
        const midY = pdfYBottom + el.h / 2;
        page.drawLine({
          start: { x: el.x, y: midY },
          end: { x: el.x + el.w, y: midY },
          thickness: 2,
          color: hexToRgb(el.color || '#ef4444'),
          opacity: el.opacity ?? 0.9,
        });
      } else if (el.subTool === 'underline') {
        page.drawLine({
          start: { x: el.x, y: pdfYBottom + 1 },
          end: { x: el.x + el.w, y: pdfYBottom + 1 },
          thickness: 2,
          color: hexToRgb(el.color || '#2563eb'),
          opacity: el.opacity ?? 0.9,
        });
      } else if (el.subTool === 'draw' && el.points && el.points.length > 1) {
        for (let i = 1; i < el.points.length; i++) {
          const a = el.points[i - 1];
          const b = el.points[i];
          page.drawLine({
            start: { x: a.x, y: ph - a.y },
            end: { x: b.x, y: ph - b.y },
            thickness: 2.2,
            color: hexToRgb(el.color || '#2563eb'),
            opacity: el.opacity ?? 0.95,
          });
        }
      } else if (el.subTool === 'note') {
        page.drawRectangle({
          x: el.x,
          y: pdfYBottom,
          width: Math.max(18, el.w),
          height: Math.max(18, el.h),
          color: hexToRgb('#fef08a'),
          borderColor: hexToRgb('#ca8a04'),
          borderWidth: 1,
        });
        const noteDict = doc.context.obj({
          Type: 'Annot',
          Subtype: 'Text',
          Rect: [el.x, pdfYBottom, el.x + Math.max(18, el.w), pdfYBottom + Math.max(18, el.h)],
          Contents: PDFString.of(sanitizePdfText(el.noteText || 'Comment')),
          Name: PDFName.of('Comment'),
          C: [0.99, 0.94, 0.54],
        });
        page.node.addAnnot(doc.context.register(noteDict));
      }
    } else if (el.kind === 'link' && el.url.trim()) {
      const safeUrl = el.url.trim().match(/^https?:\/\//i) ? el.url.trim() : `https://${el.url.trim()}`;
      const linkAnnot = doc.context.obj({
        Type: 'Annot',
        Subtype: 'Link',
        Rect: [el.x, pdfYBottom, el.x + el.w, pdfYBottom + el.h],
        Border: [0, 0, 0],
        A: {
          Type: 'Action',
          S: 'URI',
          URI: PDFString.of(safeUrl),
        },
      });
      page.node.addAnnot(doc.context.register(linkAnnot));
    } else if (el.kind === 'form') {
      const uniqueName = `${el.fieldName || 'field'}_${el.id.slice(-4)}`;
      try {
        if (el.fieldType === 'text') {
          const tf = form.createTextField(uniqueName);
          if (el.defaultValue) tf.setText(sanitizePdfText(el.defaultValue));
          tf.addToPage(page, { x: el.x, y: pdfYBottom, width: Math.max(40, el.w), height: Math.max(18, el.h) });
        } else if (el.fieldType === 'checkbox') {
          const cb = form.createCheckBox(uniqueName);
          cb.addToPage(page, { x: el.x, y: pdfYBottom, width: Math.max(14, el.w), height: Math.max(14, el.h) });
        } else if (el.fieldType === 'dropdown') {
          const dd = form.createDropdown(uniqueName);
          dd.addOptions((el.options && el.options.length ? el.options : ['Option 1', 'Option 2', 'Option 3']).map(sanitizePdfText));
          dd.addToPage(page, { x: el.x, y: pdfYBottom, width: Math.max(60, el.w), height: Math.max(20, el.h) });
        }
      } catch {
        // Ignore duplicate field name edge cases
      }
    } else if (el.kind === 'redact') {
      redactBoxes.push({
        pageIndex: el.pageIndex,
        xNorm: Math.max(0, Math.min(1, el.x / pw)),
        yNorm: Math.max(0, Math.min(1, el.y / ph)),
        wNorm: Math.max(0.005, Math.min(1, el.w / pw)),
        hNorm: Math.max(0.005, Math.min(1, el.h / ph)),
      });
    }
  }

  let outBytes = await doc.save({ useObjectStreams: false });
  let redactionVerified = true;

  if (redactBoxes.length > 0) {
    outBytes = await applyDestructiveRedaction(outBytes, redactBoxes);
    // Real post-redaction verification: re-extract text on every redacted page and prove 0 text remains inside any redacted box
    try {
      const verifyPdf = await loadPdfJs(outBytes);
      try {
        const byPage = new Map<number, RedactBox[]>();
        for (const b of redactBoxes) {
          const list = byPage.get(b.pageIndex) || [];
          list.push(b);
          byPage.set(b.pageIndex, list);
        }
        for (const [pgIdx, boxes] of byPage.entries()) {
          const vPage = await verifyPdf.getPage(pgIdx + 1);
          const vp = vPage.getViewport({ scale: 1 });
          const tc = await vPage.getTextContent();
          for (const it of (tc.items as any[]) || []) {
            if (!it || typeof it.str !== 'string' || !it.str.trim() || !Array.isArray(it.transform)) continue;
            const tx = it.transform[4];
            const ty = it.transform[5];
            const tw = Math.max(2, it.width || 4);
            const th = Math.max(4, Math.hypot(it.transform[2], it.transform[3]) || it.height || 10);
            // Convert PDF bottom-left text item to top-left normalized coords matching RedactBox
            const ix0 = tx / vp.width;
            const ix1 = (tx + tw) / vp.width;
            const iy0 = 1 - (ty + th) / vp.height;
            const iy1 = 1 - ty / vp.height;
            for (const b of boxes) {
              if (ix1 > b.xNorm && ix0 < b.xNorm + b.wNorm && iy1 > b.yNorm && iy0 < b.yNorm + b.hNorm) {
                redactionVerified = false;
                break;
              }
            }
            if (!redactionVerified) break;
          }
          if (!redactionVerified) break;
        }
      } finally {
        try { verifyPdf.destroy?.(); } catch {}
      }
    } catch {
      redactionVerified = false;
    }
  }

  return { bytes: outBytes, removedCount, redactionVerified };
}

// --- Structural & Document Operations ---
export async function pageRotate(pdfBytes: Uint8Array, pageIndex: number, delta = 90): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const page = doc.getPage(pageIndex);
  page.setRotation(degrees((page.getRotation().angle + delta) % 360));
  return doc.save();
}

export async function pageDelete(pdfBytes: Uint8Array, pageIndex: number): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  if (doc.getPageCount() <= 1) throw new Error('Cannot delete the only remaining page.');
  doc.removePage(pageIndex);
  return doc.save();
}

export async function pageDuplicate(pdfBytes: Uint8Array, pageIndex: number): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const [copied] = await doc.copyPages(doc, [pageIndex]);
  doc.insertPage(pageIndex + 1, copied);
  return doc.save();
}

export async function pageInsertBlank(pdfBytes: Uint8Array, afterIndex: number): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const refPage = doc.getPage(Math.max(0, Math.min(afterIndex, doc.getPageCount() - 1)));
  const { width, height } = refPage.getSize();
  doc.insertPage(afterIndex + 1, [width, height]);
  return doc.save();
}

export async function pageMove(pdfBytes: Uint8Array, fromIndex: number, dir: -1 | 1): Promise<Uint8Array> {
  const src = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const count = src.getPageCount();
  const toIndex = fromIndex + dir;
  if (toIndex < 0 || toIndex >= count) return pdfBytes;
  const order = Array.from({ length: count }, (_, i) => i);
  [order[fromIndex], order[toIndex]] = [order[toIndex], order[fromIndex]];
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, order);
  copied.forEach((p) => out.addPage(p));
  return out.save();
}

export async function mergeAdditionalPdf(baseBytes: Uint8Array, extraBytes: Uint8Array): Promise<Uint8Array> {
  const out = await PDFDocument.load(baseBytes, { ignoreEncryption: true });
  const extra = await PDFDocument.load(extraBytes, { ignoreEncryption: true });
  const copied = await out.copyPages(extra, extra.getPageIndices());
  copied.forEach((p) => out.addPage(p));
  return out.save();
}

export async function updatePdfMetadata(
  pdfBytes: Uint8Array,
  meta: { title?: string; author?: string; subject?: string; keywords?: string }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  if (meta.title !== undefined) doc.setTitle(meta.title);
  if (meta.author !== undefined) doc.setAuthor(meta.author);
  if (meta.subject !== undefined) doc.setSubject(meta.subject);
  if (meta.keywords !== undefined) {
    doc.setKeywords(meta.keywords.split(',').map((k) => k.trim()).filter(Boolean));
  }
  return doc.save();
}

export async function protectPdfWithPassword(
  pdfBytes: Uint8Array,
  userPassword: string,
  ownerPassword?: string
): Promise<Uint8Array> {
  if (!userPassword.trim()) throw new Error('Enter a password first.');
  return encryptPDF(pdfBytes, userPassword.trim(), (ownerPassword || userPassword).trim());
}

export { addWatermark, addPageNumbersOrHeaders, addBatesNumbers, flattenPdf, repairPdf, invertPdfColors };

// --- Lazy On-Demand Browser OCR ---
export async function runOcrAddTextLayer(
  pdfBytes: Uint8Array,
  pageIndex: number,
  lang = 'eng',
  onProgress?: (msg: string) => void
): Promise<{ bytes: Uint8Array; text: string }> {
  onProgress?.('Loading optical text recognition engine…');
  const mod: any = await (new Function('u', 'return import(u)'))(
    'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.esm.min.js'
  );
  const createWorker = mod.createWorker || mod.default?.createWorker;
  if (!createWorker) throw new Error('Could not initialize text recognition.');

  const pdf = await loadPdfJs(pdfBytes);
  let canvas: HTMLCanvasElement;
  let pageW = 612;
  let pageH = 792;
  try {
    const page = await pdf.getPage(pageIndex + 1);
    const vp1 = page.getViewport({ scale: 1 });
    pageW = vp1.width;
    pageH = vp1.height;
    onProgress?.(`Rendering page ${pageIndex + 1} at high resolution…`);
    canvas = await renderPageToCanvas(pdf, pageIndex + 1, 2.2);
  } finally {
    try { pdf.destroy?.(); } catch {}
  }

  onProgress?.(`Recognizing text (${lang})…`);
  const worker = await createWorker(lang);
  try {
    const res = await worker.recognize(canvas);
    const lines = res?.data?.lines || [];
    const fullText = (res?.data?.text || '').trim();
    const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const targetPage = doc.getPage(pageIndex);
    const scaleX = pageW / Math.max(1, canvas.width);
    const scaleY = pageH / Math.max(1, canvas.height);

    for (const line of lines) {
      const txt = sanitizePdfText((line.text || '').trim());
      if (!txt || !line.bbox) continue;
      const x = line.bbox.x0 * scaleX;
      const h = Math.max(6, (line.bbox.y1 - line.bbox.y0) * scaleY);
      const y = Math.max(2, pageH - line.bbox.y1 * scaleY);
      targetPage.drawText(txt, {
        x,
        y,
        size: Math.min(48, Math.max(6, h * 0.85)),
        font,
        color: rgb(0, 0, 0),
        opacity: 0.001,
      });
    }
    const out = await doc.save();
    return { bytes: out, text: fullText };
  } finally {
    try { await worker.terminate(); } catch {}
  }
}

// --- Conversions / Exports ---
export async function exportPdfToImagesZip(
  pdfBytes: Uint8Array,
  format: 'png' | 'jpeg' = 'png',
  scale = 2
): Promise<Blob> {
  const pdf = await loadPdfJs(pdfBytes);
  const zip = new JSZip();
  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      const canvas = await renderPageToCanvas(pdf, i, scale);
      const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, mime, 0.92));
      if (blob) zip.file(`page-${String(i).padStart(3, '0')}.${format === 'jpeg' ? 'jpg' : 'png'}`, blob);
    }
  } finally {
    try { pdf.destroy?.(); } catch {}
  }
  return zip.generateAsync({ type: 'blob' });
}

export async function exportPdfToText(pdfBytes: Uint8Array): Promise<string> {
  const pages = await extractAllPagesText(pdfBytes);
  return pages.map((t, i) => `--- Page ${i + 1} ---\n${t}`).join('\n\n');
}

export async function exportPdfToDocx(pdfBytes: Uint8Array): Promise<Blob> {
  const pages = await extractAllPagesText(pdfBytes);
  const children: Paragraph[] = [];
  pages.forEach((pText, idx) => {
    const lines = pText.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (idx > 0) children.push(new Paragraph({ pageBreakBefore: true, children: [] }));
    lines.forEach((line) => {
      children.push(new Paragraph({ children: [new DocxTextRun({ text: line, size: 22 })] }));
    });
  });
  const doc = new DocxDocument({ sections: [{ children }] });
  return Packer.toBlob(doc);
}

export async function exportPdfToPptx(pdfBytes: Uint8Array): Promise<Blob> {
  const { default: PptxGenJS } = await import('pptxgenjs');
  const pdf = await loadPdfJs(pdfBytes);
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      const canvas = await renderPageToCanvas(pdf, i, 1.6);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      const slide = pptx.addSlide();
      slide.addImage({ data: dataUrl, x: 0.3, y: 0.2, w: 9.4, h: 5.2, sizing: { type: 'contain', w: 9.4, h: 5.2 } });
    }
  } finally {
    try { pdf.destroy?.(); } catch {}
  }
  const ab = (await pptx.write({ outputType: 'arraybuffer' })) as ArrayBuffer;
  return new Blob([ab], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
}
