// Spreadsheet → PDF with the formatting kept (batch 97).
//
// The old excelOrCsvToPdf dumped raw cell values into an equal-width
// 12-column grid: number formats, dates, merged cells, colours, borders,
// column widths and pictures were all lost, and there was no sheet /
// paper / orientation / fit choice. This module parses the .xlsx package
// itself (JSZip + DOMParser): workbook, shared strings, styles (fonts,
// fills, borders, alignments, number formats), sheet geometry (column
// widths, row heights, merges, hidden rows/columns), print setup and
// drawing images. Old .xls files fall back to SheetJS formatted text.
// CSV is parsed directly with delimiter sniffing. Everything runs in the
// browser; nothing is uploaded.

import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';

export interface CellBorder { style: string; color: string }
export interface CellStyle {
  bold: boolean; italic: boolean; underline: boolean; strike: boolean;
  size: number; color: string; fill: string | null;
  align: 'left' | 'center' | 'right' | 'justify' | null;
  valign: 'top' | 'middle' | 'bottom';
  wrap: boolean;
  borders: { top?: CellBorder; right?: CellBorder; bottom?: CellBorder; left?: CellBorder };
}
export interface SheetCell {
  text: string; numeric: boolean; style: CellStyle; value?: number;
  colSpan: number; rowSpan: number; covered: boolean;
}
export interface SheetImage {
  data: Uint8Array; ext: string;
  fromCol: number; fromRow: number; toCol: number; toRow: number;
  dxPt: number; dyPt: number; wPt: number; hPt: number;
}
export interface ParsedSheet {
  name: string;
  cells: Map<string, SheetCell>; // "r,c" 0-based
  maxRow: number; maxCol: number;
  colWidthsPt: number[]; // per column, 0 = hidden
  rowHeightsPt: Map<number, number>;
  hiddenRows: Set<number>;
  images: SheetImage[];
  orientation: 'portrait' | 'landscape' | null;
  fitToWidth: boolean;
  repeatRows: [number, number] | null; // print titles, 0-based inclusive
}
export interface ParsedWorkbook { sheets: ParsedSheet[]; kind: 'xlsx' | 'xls' | 'csv' }

export interface SpreadsheetPdfOptions {
  sheets: string[]; // sheet names to include, in workbook order
  paper: 'a4' | 'letter' | 'a3' | 'legal';
  orientation: 'auto' | 'portrait' | 'landscape';
  fit: 'width' | 'actual';
  margin: 'normal' | 'narrow' | 'none';
  sheetTitle: boolean;
  repeatHeader: boolean;
  gridlines: boolean;
}

const DEFAULT_STYLE: CellStyle = {
  bold: false, italic: false, underline: false, strike: false,
  size: 11, color: '#000000', fill: null, align: null, valign: 'bottom',
  wrap: false, borders: {},
};

// Default Office theme palette (theme colour index → hex).
const THEME_COLORS = ['#ffffff', '#000000', '#e7e6e6', '#44546a', '#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47', '#0563c1', '#954f72'];

function applyTint(hex: string, tint: number): string {
  const safeTint = Number.isFinite(tint) ? Math.max(-1, Math.min(1, tint)) : 0;
  const n = parseInt(hex.slice(1), 16);
  if (!Number.isFinite(n)) return '#000000';
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = safeTint < 0 ? c * (1 + safeTint) : c + (255 - c) * safeTint;
    return Math.max(0, Math.min(255, Math.round(v)));
  });
  return '#' + ch.map((c) => c.toString(16).padStart(2, '0')).join('');
}

function colorOf(el: Element | null): string | null {
  if (!el) return null;
  const rgbAttr = el.getAttribute('rgb');
  if (rgbAttr && /^[0-9a-fA-F]{8}$/.test(rgbAttr)) return '#' + rgbAttr.slice(2).toLowerCase();
  if (rgbAttr && /^[0-9a-fA-F]{6}$/.test(rgbAttr)) return '#' + rgbAttr.toLowerCase();
  const theme = el.getAttribute('theme');
  if (theme !== null) {
    const base = THEME_COLORS[parseInt(theme, 10)] || '#000000';
    const tint = parseFloat(el.getAttribute('tint') || '0');
    return tint ? applyTint(base, tint) : base;
  }
  const indexed = el.getAttribute('indexed');
  if (indexed !== null) {
    const palette = ['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#800000', '#008000', '#000080', '#808000', '#800080', '#008080', '#c0c0c0', '#808080', '#9999ff', '#993366', '#ffffcc', '#ccffff', '#660066', '#ff8080', '#0066cc', '#ccccff', '#000080', '#ff00ff', '#ffff00', '#00ffff', '#800080', '#800000', '#008080', '#0000ff', '#00ccff', '#ccffff', '#ccffcc', '#ffff99', '#99ccff', '#ff99cc', '#cc99ff', '#ffcc99', '#3366ff', '#33cccc', '#99cc00', '#ffcc00', '#ff9900', '#ff6600', '#666699', '#969696', '#003366', '#339966', '#003300', '#333300', '#993300', '#993366', '#333399', '#333333'];
    return palette[parseInt(indexed, 10)] || '#000000';
  }
  return null;
}

function parseXml(text: string): Document {
  return new DOMParser().parseFromString(text, 'application/xml');
}
function els(parent: Element | Document, tag: string): Element[] {
  // Match by local name so prefixed tags (a:blip, x:sheet) also work.
  const all = parent.getElementsByTagName('*');
  const out: Element[] = [];
  for (let i = 0; i < all.length; i++) {
    const el = all[i];
    if (el.tagName === tag || el.tagName.endsWith(':' + tag)) out.push(el);
  }
  return out;
}
function firstEl(parent: Element | Document, tag: string): Element | null {
  const list = els(parent, tag);
  return list.length ? list[0] : null;
}
function childEls(parent: Element, tag: string): Element[] {
  const out: Element[] = [];
  for (let i = 0; i < parent.childNodes.length; i++) {
    const c = parent.childNodes[i] as Element;
    if (c.nodeType === 1 && (c.tagName === tag || c.tagName.endsWith(':' + tag))) out.push(c);
  }
  return out;
}
function richText(el: Element): string {
  // Concatenate every <t> run (shared strings / inline strings).
  const ts = els(el, 't');
  if (ts.length) return ts.map((t) => t.textContent || '').join('');
  return el.textContent || '';
}
function colIndex(ref: string): number {
  let n = 0;
  for (const ch of ref) {
    if (ch >= 'A' && ch <= 'Z') n = n * 26 + (ch.charCodeAt(0) - 64);
    else break;
  }
  return n - 1;
}
const MAX_EXCEL_COL = 16_383; // XFD
const MAX_EXCEL_ROW = 1_048_575; // 1,048,576 (0-based)
const MAX_RENDER_ROWS = 50_000;
const MAX_RENDER_COLS = 500;
const MAX_FORMULA_RANGE_CELLS = 100_000;
const MAX_MERGE_CELLS = 10_000;

export function parseRef(ref: string): { col: number; row: number } | null {
  const m = (ref || '').trim().toUpperCase().match(/^\$?([A-Z]{1,3})\$?([1-9]\d{0,6})$/);
  if (!m) return null;
  const col = colIndex(m[1]);
  const row = parseInt(m[2], 10) - 1;
  if (col < 0 || col > MAX_EXCEL_COL || row < 0 || row > MAX_EXCEL_ROW) return null;
  return { col, row };
}

// ---- number formats -------------------------------------------------------

const BUILTIN_FORMATS: Record<number, string> = {
  0: 'General', 1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 9: '0%', 10: '0.00%',
  11: '0.00E+00', 12: '# ?/?', 13: '# ??/??', 14: 'mm-dd-yy', 15: 'd-mmm-yy',
  16: 'd-mmm', 17: 'mmm-yy', 18: 'h:mm AM/PM', 19: 'h:mm:ss AM/PM', 20: 'h:mm',
  21: 'h:mm:ss', 22: 'm/d/yy h:mm', 37: '#,##0 ;(#,##0)', 38: '#,##0 ;[Red](#,##0)',
  39: '#,##0.00;(#,##0.00)', 40: '#,##0.00;[Red](#,##0.00)', 44: '_("$"* #,##0.00_);_("$"* \\(#,##0.00\\);_("$"* "-"??_);_(@_)',
  45: 'mm:ss', 46: '[h]:mm:ss', 47: 'mmss.0', 48: '##0.0E+0', 49: '@',
};

function excelSerialToDate(serial: number, date1904: boolean): Date {
  const epoch = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 31);
  let days = Math.floor(serial);
  if (!date1904 && days > 59) days -= 1; // Excel's fake 1900-02-29
  const frac = serial - Math.floor(serial);
  return new Date(epoch + days * 86400000 + Math.round(frac * 86400000));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function isDateFormat(fmt: string): boolean {
  const clean = fmt.replace(/"[^"]*"/g, '').replace(/\[[^\]]*\]/g, (m) => (/^\[[hms]+\]$/i.test(m) ? m : ''));
  return /(^|[^a-zA-Z])[ymdhs]/i.test(clean.replace(/AM\/PM/gi, '')) && !/[#0?]/.test(clean.replace(/yyyy|yy|mmmm|mmm|mm|m|dddd|ddd|dd|d|hh|h|ss|s/g, ''));
}

function formatDate(serial: number, fmt: string, date1904: boolean): string {
  const d = excelSerialToDate(serial, date1904);
  const pad = (n: number) => String(n).padStart(2, '0');
  let out = '';
  let i = 0;
  const lower = fmt.toLowerCase();
  const hasAmPm = /am\/pm|a\/p/.test(lower);
  while (i < fmt.length) {
    if (fmt[i] === '"') {
      const end = fmt.indexOf('"', i + 1);
      out += fmt.slice(i + 1, end < 0 ? fmt.length : end);
      i = end < 0 ? fmt.length : end + 1;
      continue;
    }
    if (fmt[i] === '[') {
      const end = fmt.indexOf(']', i);
      const inside = fmt.slice(i + 1, end).toLowerCase();
      if (/^h+$/.test(inside)) out += String(Math.floor(serial * 24));
      else if (/^m+$/.test(inside)) out += String(Math.floor(serial * 1440));
      else if (/^s+$/.test(inside)) out += String(Math.floor(serial * 86400));
      i = end + 1;
      continue;
    }
    const rest = lower.slice(i);
    const token = (t: string) => rest.startsWith(t);
    if (token('am/pm')) { out += d.getUTCHours() < 12 ? 'AM' : 'PM'; i += 5; }
    else if (token('yyyy')) { out += String(d.getUTCFullYear()); i += 4; }
    else if (token('yy')) { out += pad(d.getUTCFullYear() % 100); i += 2; }
    else if (token('mmmm')) { out += MONTHS_FULL[d.getUTCMonth()]; i += 4; }
    else if (token('mmm')) { out += MONTHS[d.getUTCMonth()]; i += 3; }
    else if (token('dddd')) { out += DAYS_FULL[d.getUTCDay()]; i += 4; }
    else if (token('ddd')) { out += DAYS[d.getUTCDay()]; i += 3; }
    else if (token('dd')) { out += pad(d.getUTCDate()); i += 2; }
    else if (token('d')) { out += String(d.getUTCDate()); i += 1; }
    else if (token('hh')) { const h = d.getUTCHours(); out += pad(hasAmPm ? ((h + 11) % 12) + 1 : h); i += 2; }
    else if (token('h')) { const h = d.getUTCHours(); out += String(hasAmPm ? ((h + 11) % 12) + 1 : h); i += 1; }
    else if (token('ss')) { out += pad(d.getUTCSeconds()); i += 2; }
    else if (token('s')) { out += String(d.getUTCSeconds()); i += 1; }
    else if (token('mm')) {
      // mm after h (or before s) is minutes, otherwise month.
      const before = lower.slice(0, i).replace(/"[^"]*"/g, '');
      const isMinute = /h[^a-z]*$/.test(before) || /^[^a-z]*s/.test(lower.slice(i + 2));
      out += pad(isMinute ? d.getUTCMinutes() : d.getUTCMonth() + 1);
      i += 2;
    } else if (token('m')) {
      const before = lower.slice(0, i).replace(/"[^"]*"/g, '');
      const isMinute = /h[^a-z]*$/.test(before) || /^[^a-z]*s/.test(lower.slice(i + 1));
      out += String(isMinute ? d.getUTCMinutes() : d.getUTCMonth() + 1);
      i += 1;
    } else if (fmt[i] === '\\') { out += fmt[i + 1] || ''; i += 2; }
    else { out += fmt[i]; i += 1; }
  }
  return out;
}

function splitSections(fmt: string): string[] {
  const parts: string[] = [];
  let cur = '';
  let inQuote = false;
  for (let i = 0; i < fmt.length; i++) {
    const c = fmt[i];
    if (c === '"') inQuote = !inQuote;
    if (c === ';' && !inQuote) { parts.push(cur); cur = ''; }
    else cur += c;
  }
  parts.push(cur);
  return parts;
}

export function formatNumber(value: number, fmt: string | undefined, date1904 = false): string {
  if (!fmt || fmt === 'General') {
    if (Number.isInteger(value) && Math.abs(value) < 1e15) return String(value);
    return String(parseFloat(value.toPrecision(11)));
  }
  const sections = splitSections(fmt);
  let section = sections[0];
  let v = value;
  if (value < 0 && sections.length > 1) { section = sections[1]; v = Math.abs(value); }
  else if (value === 0 && sections.length > 2) section = sections[2];
  if (isDateFormat(section)) return formatDate(value, section, date1904);

  // Pull literal prefix/suffix (currency symbols, quoted text) out.
  const literals: string[] = [];
  let pattern = section
    .replace(/\[([^\]]*)\]/g, (_m, inside: string) => {
      const cur = inside.match(/^\$([^\-\]]*)/);
      if (cur) { literals.push(cur[1]); return '\u0001'; }
      return '';
    })
    .replace(/"([^"]*)"/g, (_m, q: string) => { literals.push(q); return '\u0001'; })
    .replace(/_\(/g, ' ').replace(/_\)/g, '').replace(/\*./g, '')
    .replace(/\\(.)/g, (_m, c: string) => { literals.push(c); return '\u0001'; });

  const isPercent = pattern.includes('%');
  if (isPercent) v = v * 100;
  const isScientific = /e[+-]/i.test(pattern);
  const decimals = (pattern.split('.')[1] || '').replace(/[^0#?]/g, '').length;
  const grouping = pattern.includes(',');
  const trailingCommas = (pattern.match(/,+(?=\.|$|[^0#?,])/g) || []).join('').length;
  if (trailingCommas) v = v / Math.pow(1000, trailingCommas);

  let num: string;
  if (isScientific) {
    num = v.toExponential(decimals).replace('e', 'E');
  } else if (pattern.includes('?/')) {
    // Simple fraction approximation.
    const whole = Math.floor(Math.abs(v));
    const frac = Math.abs(v) - whole;
    let best = '0/1';
    let bestErr = Infinity;
    for (let den = 1; den <= 99; den++) {
      const numr = Math.round(frac * den);
      const err = Math.abs(frac - numr / den);
      if (err < bestErr) { bestErr = err; best = `${numr}/${den}`; }
    }
    num = (whole ? `${whole} ` : '') + (frac < 0.0005 ? '0' : best);
    if (v < 0) num = '-' + num;
  } else {
    num = Math.abs(v).toFixed(decimals);
    if (grouping) {
      const [int, dec] = num.split('.');
      num = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (dec ? '.' + dec : '');
    }
    if (v < 0) num = '-' + num;
  }

  // Reassemble: walk the pattern, first number token becomes `num`.
  let out = '';
  let usedNum = false;
  let litIdx = 0;
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '\u0001') { out += literals[litIdx++] || ''; }
    else if ('#0?,.eE+-/%'.includes(c) && /[#0?]/.test(pattern.slice(i))) {
      if (!usedNum) { out += num + (isPercent ? '%' : ''); usedNum = true; }
      // skip the rest of the numeric token
      while (i + 1 < pattern.length && '#0?,.eE+-%/ '.includes(pattern[i + 1]) && pattern[i + 1] !== ' ') i++;
      if (pattern[i + 1] === ' ') { /* keep single space handling simple */ }
    } else if (c === '@') {
      out += String(value);
    } else if (!'#0?,'.includes(c)) {
      out += c;
    }
  }
  if (!usedNum && !out.trim()) out = num;
  return out.trim();
}

// ---- XLSX parsing ----------------------------------------------------------

interface StyleTables {
  numFmts: Map<number, string>;
  fonts: Partial<CellStyle>[];
  fills: (string | null)[];
  borders: CellStyle['borders'][];
  cellXfs: { numFmtId: number; fontId: number; fillId: number; borderId: number; align: Partial<CellStyle> }[];
}

function parseStyles(xml: string | null): StyleTables {
  const tables: StyleTables = { numFmts: new Map(), fonts: [], fills: [], borders: [], cellXfs: [] };
  if (!xml) return tables;
  const doc = parseXml(xml);
  for (const nf of els(doc, 'numFmt')) {
    tables.numFmts.set(parseInt(nf.getAttribute('numFmtId') || '0', 10), nf.getAttribute('formatCode') || 'General');
  }
  const fontsEl = firstEl(doc, 'fonts');
  if (fontsEl) for (const f of childEls(fontsEl, 'font')) {
    const sz = firstEl(f, 'sz');
    tables.fonts.push({
      bold: !!firstEl(f, 'b') && firstEl(f, 'b')!.getAttribute('val') !== '0',
      italic: !!firstEl(f, 'i') && firstEl(f, 'i')!.getAttribute('val') !== '0',
      underline: !!firstEl(f, 'u'),
      strike: !!firstEl(f, 'strike'),
      size: sz ? parseFloat(sz.getAttribute('val') || '11') : 11,
      color: colorOf(firstEl(f, 'color')) || '#000000',
    });
  }
  const fillsEl = firstEl(doc, 'fills');
  if (fillsEl) for (const fill of childEls(fillsEl, 'fill')) {
    const pf = firstEl(fill, 'patternFill');
    const type = pf?.getAttribute('patternType');
    if (!pf || !type || type === 'none') { tables.fills.push(null); continue; }
    const fg = colorOf(firstEl(pf, 'fgColor'));
    const bg = colorOf(firstEl(pf, 'bgColor'));
    tables.fills.push(type === 'solid' ? fg : fg || bg);
  }
  const bordersEl = firstEl(doc, 'borders');
  if (bordersEl) for (const b of childEls(bordersEl, 'border')) {
    const out: CellStyle['borders'] = {};
    for (const side of ['top', 'right', 'bottom', 'left'] as const) {
      const el = childEls(b, side)[0];
      const style = el?.getAttribute('style');
      if (el && style) out[side] = { style, color: colorOf(firstEl(el, 'color')) || '#000000' };
    }
    tables.borders.push(out);
  }
  const xfsEl = firstEl(doc, 'cellXfs');
  if (xfsEl) for (const xf of childEls(xfsEl, 'xf')) {
    const al = firstEl(xf, 'alignment');
    const h = al?.getAttribute('horizontal');
    const v = al?.getAttribute('vertical');
    tables.cellXfs.push({
      numFmtId: parseInt(xf.getAttribute('numFmtId') || '0', 10),
      fontId: parseInt(xf.getAttribute('fontId') || '0', 10),
      fillId: parseInt(xf.getAttribute('fillId') || '0', 10),
      borderId: parseInt(xf.getAttribute('borderId') || '0', 10),
      align: {
        align: h === 'center' || h === 'centerContinuous' ? 'center' : h === 'right' ? 'right' : h === 'justify' || h === 'distributed' ? 'justify' : h === 'left' ? 'left' : null,
        valign: v === 'top' ? 'top' : v === 'center' ? 'middle' : 'bottom',
        wrap: al?.getAttribute('wrapText') === '1' || al?.getAttribute('wrapText') === 'true',
      },
    });
  }
  return tables;
}

function styleFor(tables: StyleTables, xfIndex: number): { style: CellStyle; numFmt: string } {
  const xf = tables.cellXfs[xfIndex];
  if (!xf) return { style: { ...DEFAULT_STYLE, borders: {} }, numFmt: 'General' };
  const font = tables.fonts[xf.fontId] || {};
  return {
    style: {
      ...DEFAULT_STYLE,
      ...font,
      fill: tables.fills[xf.fillId] ?? null,
      borders: tables.borders[xf.borderId] || {},
      ...xf.align,
    },
    numFmt: tables.numFmts.get(xf.numFmtId) || BUILTIN_FORMATS[xf.numFmtId] || 'General',
  };
}

function relsMap(xml: string | null): Map<string, string> {
  const map = new Map<string, string>();
  if (!xml) return map;
  const doc = parseXml(xml);
  for (const r of els(doc, 'Relationship')) {
    const id = r.getAttribute('Id');
    const target = r.getAttribute('Target');
    if (id && target) map.set(id, target);
  }
  return map;
}
function resolvePath(baseDir: string, target: string): string {
  if (target.startsWith('/')) return target.slice(1);
  const parts = (baseDir + '/' + target).split('/');
  const out: string[] = [];
  for (const p of parts) {
    if (p === '..') out.pop();
    else if (p !== '.' && p !== '') out.push(p);
  }
  return out.join('/');
}

const EMU_PER_PT = 12700;

async function parseSheetImages(zip: JSZip, sheetPath: string, sheetDoc: Document): Promise<SheetImage[]> {
  const images: SheetImage[] = [];
  const drawingEl = firstEl(sheetDoc, 'drawing');
  const rid = drawingEl?.getAttribute('r:id') || drawingEl?.getAttribute('id');
  if (!rid) return images;
  const sheetDir = sheetPath.slice(0, sheetPath.lastIndexOf('/'));
  const relsPath = `${sheetDir}/_rels/${sheetPath.slice(sheetPath.lastIndexOf('/') + 1)}.rels`;
  const relsFile = zip.file(relsPath);
  if (!relsFile) return images;
  const rels = relsMap(await relsFile.async('string'));
  const drawingTarget = rels.get(rid);
  if (!drawingTarget) return images;
  const drawingPath = resolvePath(sheetDir, drawingTarget);
  const drawingFile = zip.file(drawingPath);
  if (!drawingFile) return images;
  const drawingDir = drawingPath.slice(0, drawingPath.lastIndexOf('/'));
  const dRelsFile = zip.file(`${drawingDir}/_rels/${drawingPath.slice(drawingPath.lastIndexOf('/') + 1)}.rels`);
  const dRels = dRelsFile ? relsMap(await dRelsFile.async('string')) : new Map<string, string>();
  const dDoc = parseXml(await drawingFile.async('string'));

  for (const anchorTag of ['twoCellAnchor', 'oneCellAnchor']) {
    for (const anchor of els(dDoc, anchorTag)) {
      const blip = firstEl(anchor, 'blip');
      const embed = blip?.getAttribute('r:embed') || blip?.getAttribute('embed');
      if (!embed) continue;
      const target = dRels.get(embed);
      if (!target) continue;
      const mediaPath = resolvePath(drawingDir, target);
      const media = zip.file(mediaPath);
      if (!media) continue;
      const from = firstEl(anchor, 'from');
      const to = firstEl(anchor, 'to');
      const ext = firstEl(anchor, 'ext');
      const num = (parent: Element | null, tag: string) => {
        const el = parent ? firstEl(parent, tag) : null;
        return el ? parseInt(el.textContent || '0', 10) : 0;
      };
      images.push({
        data: await media.async('uint8array'),
        ext: mediaPath.split('.').pop()?.toLowerCase() || '',
        fromCol: num(from, 'col'), fromRow: num(from, 'row'),
        toCol: to ? num(to, 'col') : num(from, 'col'),
        toRow: to ? num(to, 'row') : num(from, 'row'),
        dxPt: num(from, 'colOff') / EMU_PER_PT,
        dyPt: num(from, 'rowOff') / EMU_PER_PT,
        wPt: ext ? parseInt(ext.getAttribute('cx') || '0', 10) / EMU_PER_PT : 0,
        hPt: ext ? parseInt(ext.getAttribute('cy') || '0', 10) / EMU_PER_PT : 0,
      });
    }
  }
  return images;
}

export type FormulaErrorCode = '#DIV/0!' | '#NUM!' | '#VALUE!' | '#REF!' | '#UNSUPPORTED';
export type FormulaEvalResult =
  | { ok: true; value: number }
  | { ok: false; pending?: boolean; error: FormulaErrorCode };

function isFormulaErrorText(text: string | undefined): text is FormulaErrorCode {
  return !!text && /^#(?:DIV\/0!|NUM!|VALUE!|REF!|NAME\?|N\/A|UNSUPPORTED)$/.test(text);
}

type ArithToken =
  | { type: 'num'; value: number }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tokenizeArithmeticExpr(expr: string): ArithToken[] | null {
  const tokens: ArithToken[] = [];
  let i = 0;
  const n = expr.length;
  while (i < n) {
    const ch = expr[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') { i++; continue; }
    if (ch === '(') { tokens.push({ type: 'lparen' }); i++; continue; }
    if (ch === ')') { tokens.push({ type: 'rparen' }); i++; continue; }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      const slice = expr.slice(i);
      const m = slice.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
      if (!m) return null;
      const num = Number(m[0]);
      if (Number.isNaN(num)) return null;
      tokens.push({ type: 'num', value: num });
      i += m[0].length;
      continue;
    }
    return null;
  }
  return tokens;
}

function evaluateArithmeticExpr(expr: string): FormulaEvalResult {
  const tokens = tokenizeArithmeticExpr(expr);
  if (!tokens || tokens.length === 0) return { ok: false, error: '#VALUE!' };
  let pos = 0;
  const MAX_DEPTH = 128;

  const parseAddSub = (depth: number): FormulaEvalResult => {
    if (depth > MAX_DEPTH) return { ok: false, error: '#VALUE!' };
    let left = parseMulDiv(depth + 1);
    if (!left.ok) return left;
    while (pos < tokens.length) {
      const tok = tokens[pos];
      if (tok.type !== 'op' || (tok.value !== '+' && tok.value !== '-')) break;
      pos++;
      const right = parseMulDiv(depth + 1);
      if (!right.ok) return right;
      const val = tok.value === '+' ? left.value + right.value : left.value - right.value;
      if (!Number.isFinite(val)) return { ok: false, error: '#NUM!' };
      left = { ok: true, value: val };
    }
    return left;
  };

  const parseMulDiv = (depth: number): FormulaEvalResult => {
    if (depth > MAX_DEPTH) return { ok: false, error: '#VALUE!' };
    let left = parsePower(depth + 1);
    if (!left.ok) return left;
    while (pos < tokens.length) {
      const tok = tokens[pos];
      if (tok.type !== 'op' || (tok.value !== '*' && tok.value !== '/')) break;
      pos++;
      const right = parsePower(depth + 1);
      if (!right.ok) return right;
      if (tok.value === '/') {
        if (right.value === 0) return { ok: false, error: '#DIV/0!' };
        const val = left.value / right.value;
        if (!Number.isFinite(val)) return { ok: false, error: '#NUM!' };
        left = { ok: true, value: val };
      } else {
        const val = left.value * right.value;
        if (!Number.isFinite(val)) return { ok: false, error: '#NUM!' };
        left = { ok: true, value: val };
      }
    }
    return left;
  };

  // Excel operator precedence: unary +/- binds tighter than ^, and ^ is left-associative
  // (e.g. =-2^2 => (-2)^2 = 4, =0-2^2 => -4, =2^3^2 => (2^3)^2 = 64, =0^0 => #NUM!).
  const parsePower = (depth: number): FormulaEvalResult => {
    if (depth > MAX_DEPTH) return { ok: false, error: '#VALUE!' };
    let left = parseUnary(depth + 1);
    if (!left.ok) return left;
    while (pos < tokens.length) {
      const tok = tokens[pos];
      if (tok.type !== 'op' || tok.value !== '^') break;
      pos++;
      const exp = parseUnary(depth + 1);
      if (!exp.ok) return exp;
      if (left.value === 0) {
        if (exp.value === 0) return { ok: false, error: '#NUM!' };
        if (exp.value < 0) return { ok: false, error: '#DIV/0!' };
      }
      const val = Math.pow(left.value, exp.value);
      if (!Number.isFinite(val)) return { ok: false, error: '#NUM!' };
      left = { ok: true, value: val };
    }
    return left;
  };

  const parseUnary = (depth: number): FormulaEvalResult => {
    if (depth > MAX_DEPTH) return { ok: false, error: '#VALUE!' };
    const tok = tokens[pos];
    if (tok && tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      pos++;
      const inner = parseUnary(depth + 1);
      if (!inner.ok) return inner;
      const val = tok.value === '-' ? -inner.value : inner.value;
      if (!Number.isFinite(val)) return { ok: false, error: '#NUM!' };
      return { ok: true, value: val };
    }
    return parsePrimary(depth + 1);
  };

  const parsePrimary = (depth: number): FormulaEvalResult => {
    if (depth > MAX_DEPTH) return { ok: false, error: '#VALUE!' };
    const tok = tokens[pos];
    if (!tok) return { ok: false, error: '#VALUE!' };
    if (tok.type === 'num') {
      pos++;
      if (!Number.isFinite(tok.value)) return { ok: false, error: '#NUM!' };
      return { ok: true, value: tok.value };
    }
    if (tok.type === 'lparen') {
      pos++;
      const inner = parseAddSub(depth + 1);
      if (!inner.ok) return inner;
      if (tokens[pos]?.type !== 'rparen') return { ok: false, error: '#VALUE!' };
      pos++;
      return inner;
    }
    return { ok: false, error: '#VALUE!' };
  };

  const res = parseAddSub(0);
  if (!res.ok) return res;
  if (pos !== tokens.length) return { ok: false, error: '#VALUE!' };
  return res;
}


export function evaluateFormulaDetailed(
  formula: string,
  cells: Map<string, SheetCell>,
  unresolvedKeys?: ReadonlySet<string>,
): FormulaEvalResult {
  let expr = formula.replace(/^=/, '').trim().toUpperCase();
  if (!expr) return { ok: false, error: '#VALUE!' };
  let errCode: FormulaErrorCode | null = null;
  let hasPending = false;
  const setErr = (code: FormulaErrorCode) => { if (!errCode) errCode = code; };

  const inspectCell = (r: number, c: number): SheetCell | undefined => {
    const key = `${r},${c}`;
    if (unresolvedKeys?.has(key)) { hasPending = true; return undefined; }
    const cell = cells.get(key);
    if (cell && isFormulaErrorText(cell.text)) {
      setErr(cell.text as FormulaErrorCode);
      return undefined;
    }
    return cell;
  };

  // Ranges inside supported aggregate functions first (bounded and strictly validated).
  expr = expr.replace(/(SUM|AVERAGE|MIN|MAX|COUNT)\(\$?([A-Z]+)\$?(\d+):\$?([A-Z]+)\$?(\d+)\)/g,
    (_m, fn: string, c1: string, r1: string, c2: string, r2: string) => {
      const start = parseRef(`${c1}${r1}`);
      const end = parseRef(`${c2}${r2}`);
      if (!start || !end || end.row < start.row || end.col < start.col) { setErr('#REF!'); return '0'; }
      const span = (end.row - start.row + 1) * (end.col - start.col + 1);
      if (span > MAX_FORMULA_RANGE_CELLS) { setErr('#VALUE!'); return '0'; }
      const vals: number[] = [];
      for (let r = start.row; r <= end.row; r++) {
        for (let c = start.col; c <= end.col; c++) {
          const cell = inspectCell(r, c);
          if (cell?.value !== undefined) vals.push(cell.value);
        }
      }
      if (hasPending || errCode) return '0';
      if (!vals.length) {
        if (fn === 'AVERAGE') { setErr('#DIV/0!'); return '0'; }
        return '0';
      }
      const sum = vals.reduce((a, b) => a + b, 0);
      const agg = fn === 'SUM' ? sum : fn === 'AVERAGE' ? sum / vals.length
        : fn === 'MIN' ? Math.min(...vals) : fn === 'MAX' ? Math.max(...vals) : vals.length;
      if (!Number.isFinite(agg)) { setErr('#NUM!'); return '0'; }
      return agg < 0 ? `(${agg})` : String(agg);
    });
  if (hasPending) return { ok: false, pending: true, error: '#REF!' };
  if (errCode) return { ok: false, error: errCode };

  // Reject unsupported function calls explicitly (e.g. VLOOKUP, IF, INDEX) instead of treating them as 0.
  if (/[A-Z_][A-Z0-9_.]*\s*\(/.test(expr)) {
    return { ok: false, error: '#UNSUPPORTED' };
  }

  expr = expr.replace(/(?<![0-9A-Z_.])\$?([A-Z]{1,3})\$?(\d+)(?![0-9A-Z_])/g, (_m, c: string, r: string) => {
    const parsed = parseRef(`${c}${r}`);
    if (!parsed) { setErr('#REF!'); return '0'; }
    const cell = inspectCell(parsed.row, parsed.col);
    if (hasPending || errCode) return '0';
    if (cell && cell.text !== '' && cell.value === undefined) { setErr('#VALUE!'); return '0'; }
    const v = cell?.value ?? 0;
    return v < 0 ? `(${v})` : String(v);
  });
  if (hasPending) return { ok: false, pending: true, error: '#REF!' };
  if (errCode) return { ok: false, error: errCode };

  return evaluateArithmeticExpr(expr);
}

export function evaluateFormula(formula: string, cells: Map<string, SheetCell>): number | null {
  const res = evaluateFormulaDetailed(formula, cells);
  return res.ok ? res.value : null;
}

async function parseXlsx(buf: ArrayBuffer): Promise<ParsedWorkbook> {
  const zip = await JSZip.loadAsync(buf);
  const read = async (path: string) => {
    const f = zip.file(path);
    return f ? f.async('string') : null;
  };
  const workbookXml = await read('xl/workbook.xml');
  if (!workbookXml) throw new Error('This file is not a readable .xlsx workbook.');
  const wbDoc = parseXml(workbookXml);
  const wbPr = firstEl(wbDoc, 'workbookPr');
  const date1904 = wbPr?.getAttribute('date1904') === '1' || wbPr?.getAttribute('date1904') === 'true';
  const wbRels = relsMap(await read('xl/_rels/workbook.xml.rels'));
  const tables = parseStyles(await read('xl/styles.xml'));

  const sharedStrings: string[] = [];
  const ssXml = await read('xl/sharedStrings.xml');
  if (ssXml) {
    const ssDoc = parseXml(ssXml);
    for (const si of childEls(ssDoc.documentElement, 'si')) sharedStrings.push(richText(si));
  }

  // Print titles (repeat rows) per sheet from defined names.
  const repeatBySheet = new Map<number, [number, number]>();
  for (const dn of els(wbDoc, 'definedName')) {
    if (dn.getAttribute('name') === '_xlnm.Print_Titles') {
      const local = parseInt(dn.getAttribute('localSheetId') || '-1', 10);
      const m = (dn.textContent || '').match(/\$(\d+):\$(\d+)/);
      if (local >= 0 && m) repeatBySheet.set(local, [parseInt(m[1], 10) - 1, parseInt(m[2], 10) - 1]);
    }
  }

  const sheets: ParsedSheet[] = [];
  const sheetEls = els(wbDoc, 'sheet');
  for (let sIdx = 0; sIdx < sheetEls.length; sIdx++) {
    const sheetEl = sheetEls[sIdx];
    const name = sheetEl.getAttribute('name') || `Sheet${sIdx + 1}`;
    const rid = sheetEl.getAttribute('r:id') || sheetEl.getAttribute('id') || '';
    const target = wbRels.get(rid) || `worksheets/sheet${sIdx + 1}.xml`;
    const sheetPath = resolvePath('xl', target);
    const sheetXml = await read(sheetPath);
    if (!sheetXml) continue;
    const doc = parseXml(sheetXml);

    // Default geometry.
    const fmtPr = firstEl(doc, 'sheetFormatPr');
    const defaultColWidth = parseFloat(fmtPr?.getAttribute('defaultColWidth') || '8.43');
    const defaultRowHeight = parseFloat(fmtPr?.getAttribute('defaultRowHeight') || '15');
    const colWidthsPt: number[] = [];
    const widthToPt = (w: number) => Math.max(0, (w * 7 + 5) * 0.75);
    const colsEl = firstEl(doc, 'cols');
    if (colsEl) for (const col of childEls(colsEl, 'col')) {
      const min = parseInt(col.getAttribute('min') || '1', 10) - 1;
      const max = parseInt(col.getAttribute('max') || '1', 10) - 1;
      const hidden = col.getAttribute('hidden') === '1' || col.getAttribute('hidden') === 'true';
      const w = parseFloat(col.getAttribute('width') || String(defaultColWidth));
      const safeMin = Math.max(0, Number.isFinite(min) ? min : 0);
      const safeMax = Math.min(Number.isFinite(max) ? max : safeMin, MAX_RENDER_COLS - 1);
      for (let c = safeMin; c <= safeMax; c++) colWidthsPt[c] = hidden ? 0 : widthToPt(w);
    }

    const cells = new Map<string, SheetCell>();
    const pendingFormulas: { row: number; col: number; formula: string; style: CellStyle; numFmt: string }[] = [];
    const rowHeightsPt = new Map<number, number>();
    const hiddenRows = new Set<number>();
    let maxRow = -1;
    let maxCol = -1;

    const sheetData = firstEl(doc, 'sheetData');
    if (sheetData) for (const rowEl of childEls(sheetData, 'row')) {
      const r = parseInt(rowEl.getAttribute('r') || '1', 10) - 1;
      if (!Number.isFinite(r) || r < 0 || r >= MAX_RENDER_ROWS) {
        throw new Error(`Row index ${r + 1} exceeds safe worksheet rendering bounds (${MAX_RENDER_ROWS} rows).`);
      }
      if (rowEl.getAttribute('hidden') === '1' || rowEl.getAttribute('hidden') === 'true') hiddenRows.add(r);
      const ht = rowEl.getAttribute('ht');
      if (ht) rowHeightsPt.set(r, parseFloat(ht));
      else if (defaultRowHeight !== 15) rowHeightsPt.set(r, defaultRowHeight);
      let nextCol = 0;
      for (const cEl of childEls(rowEl, 'c')) {
        const ref = cEl.getAttribute('r') || '';
        const parsedRef = ref ? parseRef(ref) : { col: nextCol, row: r };
        if (!parsedRef) throw new Error(`Invalid spreadsheet cell reference "${ref}".`);
        if (parsedRef.row >= MAX_RENDER_ROWS || parsedRef.col >= MAX_RENDER_COLS) {
          throw new Error(`Cell "${ref}" exceeds safe worksheet rendering bounds (${MAX_RENDER_ROWS} rows × ${MAX_RENDER_COLS} columns).`);
        }
        const { col, row } = parsedRef;
        nextCol = col + 1;
        const type = cEl.getAttribute('t') || 'n';
        const xfIndex = parseInt(cEl.getAttribute('s') || '0', 10);
        const { style, numFmt } = styleFor(tables, xfIndex);
        const vEl = firstEl(cEl, 'v');
        const isEl = firstEl(cEl, 'is');
        let text = '';
        let numeric = false;
        let rawValue: number | undefined;
        const fEl = firstEl(cEl, 'f');
        if (fEl && fEl.textContent) pendingFormulas.push({ row, col, formula: fEl.textContent, style, numFmt });
        if (type === 's' && vEl) text = sharedStrings[parseInt(vEl.textContent || '0', 10)] ?? '';
        else if (type === 'inlineStr' && isEl) text = richText(isEl);
        else if (type === 'str' && vEl) text = vEl.textContent || '';
        else if (type === 'b' && vEl) text = vEl.textContent === '1' ? 'TRUE' : 'FALSE';
        else if (type === 'e' && vEl) text = vEl.textContent || '';
        else if (vEl && vEl.textContent !== null && vEl.textContent !== '') {
          const num = parseFloat(vEl.textContent);
          if (!Number.isNaN(num)) { text = formatNumber(num, numFmt, date1904); numeric = true; rawValue = num; }
          else text = vEl.textContent;
        }
        if (text === '' && !style.fill && !Object.keys(style.borders).length) {
          // Still record styled-empty cells above; truly empty ones only
          // extend the used range when they carry formatting.
          continue;
        }
        cells.set(`${row},${col}`, { text, numeric, style, value: rawValue, colSpan: 1, rowSpan: 1, covered: false });
        if (row > maxRow) maxRow = row;
        if (col > maxCol) maxCol = col;
      }
    }

    // Formulas without a cached value (files written by libraries, not
    // Excel): evaluate simple arithmetic + SUM/AVERAGE/MIN/MAX/COUNT.
    const unresolvedFormulaKeys = new Set(
      pendingFormulas
        .filter((pf) => {
          const ex = cells.get(`${pf.row},${pf.col}`);
          return !ex || ex.text === '';
        })
        .map((pf) => `${pf.row},${pf.col}`),
    );
    const maxFormulaPasses = Math.min(2048, pendingFormulas.length + 1);
    for (let pass = 0; pass < maxFormulaPasses && unresolvedFormulaKeys.size > 0; pass++) {
      let progressed = false;
      for (const pf of pendingFormulas) {
        const key = `${pf.row},${pf.col}`;
        if (!unresolvedFormulaKeys.has(key)) continue;
        const res = evaluateFormulaDetailed(pf.formula, cells, unresolvedFormulaKeys);
        if (!res.ok && res.pending) continue;
        const cellText = res.ok ? formatNumber(res.value, pf.numFmt, date1904) : res.error;
        cells.set(key, {
          text: cellText, numeric: res.ok, value: res.ok ? res.value : undefined,
          style: pf.style, colSpan: 1, rowSpan: 1, covered: false,
        });
        unresolvedFormulaKeys.delete(key);
        if (pf.row > maxRow) maxRow = pf.row;
        if (pf.col > maxCol) maxCol = pf.col;
        progressed = true;
      }
      if (!progressed) break;
    }
    // Any remaining unresolved formulas are circular or depend on circular/unresolved cells: mark explicitly as #REF!.
    for (const pf of pendingFormulas) {
      const key = `${pf.row},${pf.col}`;
      if (!unresolvedFormulaKeys.has(key)) continue;
      cells.set(key, {
        text: '#REF!', numeric: false, value: undefined,
        style: pf.style, colSpan: 1, rowSpan: 1, covered: false,
      });
      if (pf.row > maxRow) maxRow = pf.row;
      if (pf.col > maxCol) maxCol = pf.col;
    }

    // Merged cells.
    const mergesEl = firstEl(doc, 'mergeCells');
    if (mergesEl) for (const mc of childEls(mergesEl, 'mergeCell')) {
      const ref = mc.getAttribute('ref') || '';
      const [a, b] = ref.split(':');
      if (!a || !b) continue;
      const start = parseRef(a);
      const end = parseRef(b);
      if (!start || !end || end.col < start.col || end.row < start.row) continue;
      if (end.row >= MAX_RENDER_ROWS || end.col >= MAX_RENDER_COLS) {
        throw new Error(`Merged range "${ref}" exceeds safe worksheet rendering bounds (${MAX_RENDER_ROWS} rows × ${MAX_RENDER_COLS} columns).`);
      }
      if ((end.row - start.row + 1) * (end.col - start.col + 1) > MAX_MERGE_CELLS) {
        throw new Error(`Merged range "${ref}" exceeds safe cell limit (${MAX_MERGE_CELLS} cells).`);
      }
      const topLeft = cells.get(`${start.row},${start.col}`);
      if (topLeft) {
        topLeft.colSpan = end.col - start.col + 1;
        topLeft.rowSpan = end.row - start.row + 1;
      }
      for (let r = start.row; r <= end.row; r++) {
        for (let c = start.col; c <= end.col; c++) {
          if (r === start.row && c === start.col) continue;
          const existing = cells.get(`${r},${c}`);
          if (existing) { existing.covered = true; existing.text = ''; }
          else if (topLeft) cells.set(`${r},${c}`, { text: '', numeric: false, style: topLeft.style, colSpan: 1, rowSpan: 1, covered: true });
          if (r > maxRow) maxRow = r;
          if (c > maxCol) maxCol = c;
        }
      }
    }

    for (let c = 0; c <= Math.min(maxCol, MAX_RENDER_COLS - 1); c++) if (colWidthsPt[c] === undefined) colWidthsPt[c] = widthToPt(defaultColWidth);

    const pageSetup = firstEl(doc, 'pageSetup');
    const sheetPr = firstEl(doc, 'sheetPr');
    const pageSetUpPr = sheetPr ? firstEl(sheetPr, 'pageSetUpPr') : null;
    const images = await parseSheetImages(zip, sheetPath, doc);

    sheets.push({
      name, cells, maxRow, maxCol, colWidthsPt, rowHeightsPt, hiddenRows, images,
      orientation: pageSetup?.getAttribute('orientation') === 'landscape' ? 'landscape'
        : pageSetup?.getAttribute('orientation') === 'portrait' ? 'portrait' : null,
      fitToWidth: pageSetUpPr?.getAttribute('fitToPage') === '1' || pageSetUpPr?.getAttribute('fitToPage') === 'true',
      repeatRows: repeatBySheet.get(sIdx) || null,
    });
  }
  if (!sheets.length) throw new Error('No sheets found in this workbook.');
  return { sheets, kind: 'xlsx' };
}

// ---- CSV / XLS fallbacks ----------------------------------------------------

export function parseCsvText(text: string): ParsedWorkbook {
  const clean = text.replace(/^\uFEFF/, '');
  const firstLine = clean.split(/\r?\n/)[0] || '';
  const counts = [',', ';', '\t', '|'].map((d) => ({ d, n: firstLine.split(d).length }));
  const delim = counts.sort((a, b) => b.n - a.n)[0].d;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (inQuotes) {
      if (c === '"' && clean[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === delim) { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && clean[i + 1] === '\n') i++;
      row.push(field); field = '';
      rows.push(row); row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  while (rows.length && rows[rows.length - 1].every((v) => v === '')) rows.pop();

  const cells = new Map<string, SheetCell>();
  let maxCol = -1;
  rows.forEach((r, ri) => {
    r.forEach((v, ci) => {
      if (ci > maxCol) maxCol = ci;
      if (v === '') return;
      const numeric = /^-?[\d,]*\.?\d+$/.test(v.trim());
      cells.set(`${ri},${ci}`, {
        text: v, numeric,
        style: { ...DEFAULT_STYLE, borders: {}, bold: ri === 0, fill: ri === 0 ? '#f2f2f2' : null },
        colSpan: 1, rowSpan: 1, covered: false,
      });
    });
  });
  const colWidthsPt: number[] = [];
  for (let c = 0; c <= maxCol; c++) {
    const longest = Math.max(8, ...rows.slice(0, 200).map((r) => (r[c] || '').length));
    colWidthsPt[c] = Math.min(220, Math.max(48, longest * 6.2));
  }
  return {
    kind: 'csv',
    sheets: [{
      name: 'CSV', cells, maxRow: rows.length - 1, maxCol, colWidthsPt,
      rowHeightsPt: new Map(), hiddenRows: new Set(), images: [],
      orientation: null, fitToWidth: true, repeatRows: rows.length ? [0, 0] : null,
    }],
  };
}

function parseXls(buf: ArrayBuffer): ParsedWorkbook {
  const wb = XLSX.read(buf, { type: 'array' });
  const sheets: ParsedSheet[] = wb.SheetNames.map((name) => {
    const ws = wb.Sheets[name];
    const rows = XLSX.utils.sheet_to_json<string[]>(ws, { header: 1, defval: '', raw: false });
    const cells = new Map<string, SheetCell>();
    let maxCol = -1;
    rows.forEach((r, ri) => {
      r.forEach((v, ci) => {
        if (ci > maxCol) maxCol = ci;
        if (v === '' || v === null || v === undefined) return;
        cells.set(`${ri},${ci}`, {
          text: String(v), numeric: /^-?[\d,]*\.?\d+$/.test(String(v).trim()),
          style: { ...DEFAULT_STYLE, borders: {}, bold: ri === 0 },
          colSpan: 1, rowSpan: 1, covered: false,
        });
      });
    });
    const merges = (ws['!merges'] || []) as { s: { r: number; c: number }; e: { r: number; c: number } }[];
    for (const m of merges) {
      const tl = cells.get(`${m.s.r},${m.s.c}`);
      if (tl) { tl.colSpan = m.e.c - m.s.c + 1; tl.rowSpan = m.e.r - m.s.r + 1; }
      for (let r = m.s.r; r <= m.e.r; r++) for (let c = m.s.c; c <= m.e.c; c++) {
        if (r === m.s.r && c === m.s.c) continue;
        const ex = cells.get(`${r},${c}`);
        if (ex) { ex.covered = true; ex.text = ''; }
      }
    }
    const cols = (ws['!cols'] || []) as { wch?: number; hidden?: boolean }[];
    const colWidthsPt: number[] = [];
    for (let c = 0; c <= maxCol; c++) {
      const w = cols[c]?.wch;
      colWidthsPt[c] = cols[c]?.hidden ? 0 : w ? Math.max(0, (w * 7 + 5) * 0.75) : 64;
    }
    return {
      name, cells, maxRow: rows.length - 1, maxCol, colWidthsPt,
      rowHeightsPt: new Map(), hiddenRows: new Set(), images: [],
      orientation: null, fitToWidth: true, repeatRows: rows.length ? [0, 0] : null,
    } as ParsedSheet;
  });
  return { sheets, kind: 'xls' };
}

export async function parseSpreadsheet(file: File): Promise<ParsedWorkbook> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv') || name.endsWith('.tsv')) {
    return parseCsvText(await file.text());
  }
  const buf = await file.arrayBuffer();
  const head = new Uint8Array(buf.slice(0, 4));
  const isZip = head[0] === 0x50 && head[1] === 0x4b;
  if (isZip) return parseXlsx(buf);
  // Old binary .xls (OLE) or anything else SheetJS can read.
  try {
    return parseXls(buf);
  } catch {
    return parseCsvText(new TextDecoder().decode(buf));
  }
}

// ---- PDF rendering ----------------------------------------------------------

const PAPER: Record<SpreadsheetPdfOptions['paper'], [number, number]> = {
  a4: [595.28, 841.89], letter: [612, 792], a3: [841.89, 1190.55], legal: [612, 1008],
};

const WINANSI_MAP: Record<string, string> = {
  '₹': 'Rs. ', '✓': 'Yes', '✗': 'x', '→': '->', '←': '<-', '↑': '^', '↓': 'v',
  '≤': '<=', '≥': '>=', '≠': '!=', '×': 'x', '÷': '/', '−': '-', ' ': ' ',
};
export function pdfSafeText(text: string): string {
  let out = '';
  for (const ch of text) {
    if (WINANSI_MAP[ch]) out += WINANSI_MAP[ch];
    else if (ch.charCodeAt(0) < 256 || '€–—‘’“”•…†‡‰‹›ŒœŠšŸŽžƒˆ˜'.includes(ch)) out += ch;
    else out += ' ';
  }
  return out;
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

interface Fonts { normal: PDFFont; bold: PDFFont; italic: PDFFont; boldItalic: PDFFont }
function fontFor(fonts: Fonts, style: CellStyle): PDFFont {
  if (style.bold && style.italic) return fonts.boldItalic;
  if (style.bold) return fonts.bold;
  if (style.italic) return fonts.italic;
  return fonts.normal;
}

function wrapLines(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    if (!para) { lines.push(''); continue; }
    let line = '';
    for (const word of para.split(/(\s+)/)) {
      if (!word) continue;
      const trial = line + word;
      if (font.widthOfTextAtSize(trial, size) <= maxWidth || !line.trim()) {
        // A single over-long word gets hard-split.
        if (font.widthOfTextAtSize(trial, size) > maxWidth && !line.trim() && word.trim().length > 1) {
          let chunk = '';
          for (const ch of word) {
            if (font.widthOfTextAtSize(chunk + ch, size) > maxWidth && chunk) { lines.push(chunk); chunk = ch; }
            else chunk += ch;
          }
          line = chunk;
        } else line = trial;
      } else {
        lines.push(line.replace(/\s+$/, ''));
        line = word.replace(/^\s+/, '');
      }
    }
    lines.push(line.replace(/\s+$/, ''));
  }
  return lines.length ? lines : [''];
}

export async function spreadsheetToPdf(
  workbook: ParsedWorkbook,
  options: SpreadsheetPdfOptions,
): Promise<{ bytes: Uint8Array; pages: number }> {
  const doc = await PDFDocument.create();
  const fonts: Fonts = {
    normal: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
    boldItalic: await doc.embedFont(StandardFonts.HelveticaBoldOblique),
  };
  const margin = options.margin === 'none' ? 18 : options.margin === 'narrow' ? 28 : 42;
  const selected = workbook.sheets.filter((s) => options.sheets.includes(s.name));
  const sheets = selected.length ? selected : workbook.sheets;

  for (const sheet of sheets) {
    const visibleCols: number[] = [];
    for (let c = 0; c <= sheet.maxCol; c++) if ((sheet.colWidthsPt[c] ?? 64) > 0) visibleCols.push(c);
    if (!visibleCols.length) visibleCols.push(0);
    const totalWidth = visibleCols.reduce((sum, c) => sum + (sheet.colWidthsPt[c] ?? 64), 0);
    const [paperW, paperH] = PAPER[options.paper];
    const orientation = options.orientation !== 'auto' ? options.orientation
      : sheet.orientation || (totalWidth > paperW - margin * 2 ? 'landscape' : 'portrait');
    const pw = orientation === 'landscape' ? paperH : paperW;
    const ph = orientation === 'landscape' ? paperW : paperH;
    const availW = pw - margin * 2;
    const titleH = options.sheetTitle ? 24 : 0;

    // Column groups: one group when fitting to width, else paginate columns.
    const groups: number[][] = [];
    if (options.fit === 'width' || totalWidth <= availW) {
      groups.push(visibleCols);
    } else {
      let group: number[] = [];
      let w = 0;
      for (const c of visibleCols) {
        const cw = sheet.colWidthsPt[c] ?? 64;
        if (group.length && w + cw > availW) { groups.push(group); group = []; w = 0; }
        group.push(c); w += cw;
      }
      if (group.length) groups.push(group);
    }

    const rowList: number[] = [];
    const lastRow = Math.max(sheet.maxRow, 0, ...sheet.images.map((im) => Math.max(im.fromRow, im.toRow)));
    for (let r = 0; r <= lastRow; r++) if (!sheet.hiddenRows.has(r)) rowList.push(r);
    if (!rowList.length) rowList.push(0);
    const repeat: number[] = [];
    if (options.repeatHeader) {
      const range = sheet.repeatRows || (rowList.length ? [rowList[0], rowList[0]] as [number, number] : null);
      if (range) for (let r = range[0]; r <= range[1]; r++) if (!sheet.hiddenRows.has(r)) repeat.push(r);
    }

    for (const group of groups) {
      const groupWidth = group.reduce((sum, c) => sum + (sheet.colWidthsPt[c] ?? 64), 0);
      const scale = options.fit === 'width' && groupWidth > availW ? availW / groupWidth : 1;
      const colX = new Map<number, number>();
      let xCursor = margin;
      for (const c of group) { colX.set(c, xCursor); xCursor += (sheet.colWidthsPt[c] ?? 64) * scale; }
      const cellWidth = (cell: SheetCell, col: number) => {
        let w = 0;
        for (let c = col; c < col + cell.colSpan; c++) if (colX.has(c)) w += (sheet.colWidthsPt[c] ?? 64) * scale;
        return w || (sheet.colWidthsPt[col] ?? 64) * scale;
      };

      // Pre-measure row heights (wrap-aware), in scaled points.
      const rowHeight = (r: number): number => {
        let h = (sheet.rowHeightsPt.get(r) ?? 15) * scale;
        for (const c of group) {
          const cell = sheet.cells.get(`${r},${c}`);
          if (!cell || cell.covered || !cell.text) continue;
          const size = Math.max(5, cell.style.size * scale);
          const font = fontFor(fonts, cell.style);
          const text = pdfSafeText(cell.text);
          const lines = cell.style.wrap || text.includes('\n')
            ? wrapLines(text, font, size, Math.max(10, cellWidth(cell, c) - 6))
            : [text];
          const needed = (lines.length * size * 1.25 + 4) / Math.max(cell.rowSpan, 1);
          if (needed > h) h = needed;
        }
        return Math.max(11 * scale, h);
      };

      let page: PDFPage | null = null;
      let y = 0;
      const newPage = (withRepeat: boolean) => {
        page = doc.addPage([pw, ph]);
        y = ph - margin;
        if (options.sheetTitle) {
          page.drawText(pdfSafeText(sheet.name), { x: margin, y: y - 13, size: 13, font: fonts.bold, color: rgb(0.05, 0.05, 0.05) });
          y -= titleH;
        }
        if (withRepeat) for (const r of repeat) drawRow(r);
      };
      const drawRow = (r: number) => {
        if (!page) return;
        const h = rowHeight(r);
        const top = y;
        for (const c of group) {
          const cell = sheet.cells.get(`${r},${c}`);
          const cx = colX.get(c)!;
          const cw = (sheet.colWidthsPt[c] ?? 64) * scale;
          if (!cell) {
            if (options.gridlines) page.drawRectangle({ x: cx, y: top - h, width: cw, height: h, borderColor: rgb(0.85, 0.85, 0.85), borderWidth: 0.4 });
            continue;
          }
          if (cell.covered) {
            if (cell.style.fill) page.drawRectangle({ x: cx, y: top - h, width: cw, height: h, color: hexToRgb(cell.style.fill) });
            drawBorders(page, cell, cx, top, cw, h, options.gridlines);
            continue;
          }
          const w = cellWidth(cell, c);
          let spanH = h;
          for (let rr = r + 1; rr < r + cell.rowSpan; rr++) spanH += rowHeight(rr);
          if (cell.style.fill) page.drawRectangle({ x: cx, y: top - spanH, width: w, height: spanH, color: hexToRgb(cell.style.fill) });
          drawBorders(page, cell, cx, top, w, spanH, options.gridlines);
          if (!cell.text) continue;
          const size = Math.max(5, cell.style.size * scale);
          const font = fontFor(fonts, cell.style);
          const text = pdfSafeText(cell.text);
          const lines = cell.style.wrap || text.includes('\n')
            ? wrapLines(text, font, size, Math.max(10, w - 6))
            : [text];
          const lineH = size * 1.25;
          const blockH = lines.length * lineH;
          let ty = cell.style.valign === 'top' ? top - size - 2
            : cell.style.valign === 'middle' ? top - (spanH - blockH) / 2 - size
            : top - spanH + (blockH - size) + 3;
          const align = cell.style.align || (cell.numeric ? 'right' : 'left');
          for (const line of lines) {
            if (ty < top - spanH - 2) break;
            let draw = line;
            // Clip (with ellipsis) text that still overflows a non-wrap cell.
            if (font.widthOfTextAtSize(draw, size) > w - 6) {
              while (draw.length > 1 && font.widthOfTextAtSize(draw + '...', size) > w - 6) draw = draw.slice(0, -1);
              draw = draw + '...';
            }
            const tw = font.widthOfTextAtSize(draw, size);
            const tx = align === 'right' ? cx + w - tw - 3
              : align === 'center' ? cx + (w - tw) / 2
              : cx + 3;
            page.drawText(draw, { x: tx, y: ty, size, font, color: hexToRgb(cell.style.color) });
            if (cell.style.underline) page.drawLine({ start: { x: tx, y: ty - 1.5 }, end: { x: tx + tw, y: ty - 1.5 }, thickness: 0.6, color: hexToRgb(cell.style.color) });
            if (cell.style.strike) page.drawLine({ start: { x: tx, y: ty + size * 0.3 }, end: { x: tx + tw, y: ty + size * 0.3 }, thickness: 0.6, color: hexToRgb(cell.style.color) });
            ty -= lineH;
          }
        }
        y -= h;
      };

      newPage(false);
      let firstRowOnPage = true;
      const drawnAt = new Map<string, { page: PDFPage; x: number; top: number }>();
      for (const r of rowList) {
        const h = rowHeight(r);
        if (!firstRowOnPage && y - h < margin) {
          newPage(true);
          firstRowOnPage = false;
        }
        if (page) drawnAt.set(`row${r}`, { page, x: margin, top: y });
        drawRow(r);
        firstRowOnPage = false;
      }

      // Pictures anchored to cells (first column group only, so they are
      // not repeated on every column page).
      if (group === groups[0]) {
        for (const img of sheet.images) {
          const anchor = drawnAt.get(`row${img.fromRow}`);
          const cx = colX.get(img.fromCol);
          if (!anchor || cx === undefined) continue;
          let embedded;
          try {
            if (img.ext === 'png') embedded = await doc.embedPng(img.data);
            else if (img.ext === 'jpg' || img.ext === 'jpeg') embedded = await doc.embedJpg(img.data);
            else {
              // Convert other formats (gif/bmp/webp) through a canvas.
              const blob = new Blob([img.data as BlobPart]);
              const url = URL.createObjectURL(blob);
              try {
                const bmp = await createImageBitmap(blob);
                const canvas = document.createElement('canvas');
                canvas.width = bmp.width; canvas.height = bmp.height;
                canvas.getContext('2d')?.drawImage(bmp, 0, 0);
                const png = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
                if (!png) continue;
                embedded = await doc.embedPng(new Uint8Array(await png.arrayBuffer()));
              } finally { URL.revokeObjectURL(url); }
            }
          } catch { continue; }
          let w = img.wPt * scale;
          let h = img.hPt * scale;
          if (!w || !h) {
            // twoCellAnchor: size from the anchor span.
            w = 0; h = 0;
            for (let c = img.fromCol; c <= img.toCol; c++) w += (sheet.colWidthsPt[c] ?? 64) * scale;
            for (let r = img.fromRow; r <= img.toRow; r++) h += rowHeight(r);
          }
          const maxW = pw - margin * 2;
          if (w > maxW) { h = h * maxW / w; w = maxW; }
          anchor.page.drawImage(embedded, {
            x: cx + img.dxPt * scale,
            y: anchor.top - img.dyPt * scale - h,
            width: w, height: h,
          });
        }
      }
    }
  }
  if (doc.getPageCount() === 0) doc.addPage(PAPER[options.paper]);
  const bytes = await doc.save({ useObjectStreams: true });
  return { bytes, pages: doc.getPageCount() };
}

function drawBorders(page: PDFPage, cell: SheetCell, x: number, top: number, w: number, h: number, gridlines: boolean) {
  const sides: [keyof CellStyle['borders'], { x: number; y: number }, { x: number; y: number }][] = [
    ['top', { x, y: top }, { x: x + w, y: top }],
    ['bottom', { x, y: top - h }, { x: x + w, y: top - h }],
    ['left', { x, y: top }, { x, y: top - h }],
    ['right', { x: x + w, y: top }, { x: x + w, y: top - h }],
  ];
  for (const [side, start, end] of sides) {
    const border = cell.style.borders[side];
    if (border) {
      const thickness = border.style === 'thick' ? 1.6 : border.style === 'medium' ? 1.1 : border.style === 'double' ? 1.2 : 0.6;
      page.drawLine({
        start, end, thickness, color: hexToRgb(border.color),
        dashArray: border.style.includes('dash') ? [4, 2] : border.style.includes('dot') ? [1, 2] : undefined,
      });
    } else if (gridlines) {
      page.drawLine({ start, end, thickness: 0.4, color: rgb(0.85, 0.85, 0.85) });
    }
  }
}
