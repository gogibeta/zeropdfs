import { PDFDocument, StandardFonts, rgb, degrees, PageSizes, PDFName, PDFArray } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import JSZip from 'jszip';
import { smartInvertRGBA } from './wasmAccel';
import { stripExt } from './sanitize';
import { qpdfRewrite, ensureDecrypted, compressPdfLossless } from './qpdfDecrypt';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export function createPdfJsLoadingTask(bytes: Uint8Array, password?: string) {
  // PDF.js fetches its matching OpenJPEG module only when it encounters a
  // JPEG 2000 image. The absolute, same-origin path also works from its worker.
  const wasmUrl = new URL(`${import.meta.env.BASE_URL}vendor/pdfjs/${pdfjsLib.version}/`, window.location.origin).href;
  return pdfjsLib.getDocument({ data: bytes.slice(), password, wasmUrl });
}

export async function loadPdfJs(bytes: Uint8Array, password?: string) {
  return createPdfJsLoadingTask(bytes, password).promise;
}

export class PdfImageDecodeError extends Error {
  constructor(pageNum: number) {
    super(`Could not decode an image on page ${pageNum}; no incomplete file was exported. If you’re offline, reconnect and retry. If the error persists, re-save the PDF in a reader that can open it.`);
    this.name = 'PdfImageDecodeError';
  }
}

async function assertRasterImagesDecoded(page: pdfjsLib.PDFPageProxy) {
  // In the pinned PDF.js version a failed image XObject resolves to null,
  // even with stopAtErrors, and the render promise can still succeed.
  for (const [, data] of page.objs) {
    if (data === null) throw new PdfImageDecodeError(page.pageNumber);
  }
  const failedSharedImages = new Set<string>();
  for (const [id, data] of page.commonObjs) {
    if (data === null && /(?:^|_)img_/.test(id)) failedSharedImages.add(id);
  }
  if (failedSharedImages.size === 0) return;
  // Common objects are document-wide. Look up dependencies only on the
  // exceptional path so an unrelated page and ordinary renders stay fast.
  const { fnArray, argsArray } = await page.getOperatorList();
  if (fnArray.some((op, i) => op === pdfjsLib.OPS.dependency && argsArray[i]?.some((id) => failedSharedImages.has(id)))) {
    throw new PdfImageDecodeError(page.pageNumber);
  }
}

export async function renderPageToCanvas(
  pdf: pdfjsLib.PDFDocumentProxy,
  pageNum: number,
  scale = 1.5
): Promise<HTMLCanvasElement> {
  const page = await pdf.getPage(pageNum);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport }).promise;
  await assertRasterImagesDecoded(page);
  return canvas;
}

export async function extractAllPagesText(bytes: Uint8Array): Promise<string[]> {
  // Fast off-thread PDFium WASM worker (~2x faster on large documents); falls back to pdf.js seamlessly
  try {
    const { extractAllPagesTextWithPdfium } = await import('./pdfiumEngine');
    const pdfiumPages = await extractAllPagesTextWithPdfium(bytes);
    if (pdfiumPages && pdfiumPages.length > 0) return pdfiumPages;
  } catch {
    // Non-fatal fallback to pdf.js
  }
  const pdf = await loadPdfJs(bytes);
  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const tc = await page.getTextContent();
    const lines: string[] = [];
    let lastY: number | null = null;
    let cur = '';
    for (const item of tc.items as Array<{ str?: string; transform?: number[] }>) {
      if (!item.str) continue;
      const y = item.transform ? Math.round(item.transform[5]) : 0;
      if (lastY !== null && Math.abs(y - lastY) > 6) {
        lines.push(cur.trim());
        cur = item.str;
      } else {
        cur += (cur && !cur.endsWith(' ') && !item.str.startsWith(' ') ? ' ' : '') + item.str;
      }
      lastY = y;
    }
    if (cur.trim()) lines.push(cur.trim());
    pages.push(lines.join('\n'));
  }
  return pages;
}

export async function mergePdfs(files: File[], onProgress?: (p: number) => void): Promise<Uint8Array> {
  const merged = await PDFDocument.create();
  for (let i = 0; i < files.length; i++) {
    const bytes = await ensureDecrypted(new Uint8Array(await files[i].arrayBuffer()));
    const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const copied = await merged.copyPages(src, src.getPageIndices());
    copied.forEach((p) => merged.addPage(p));
    onProgress?.(Math.round(((i + 1) / files.length) * 100));
  }
  return merged.save({ useObjectStreams: true });
}

export async function extractOrDeletePages(
  bytes: Uint8Array,
  selected1Based: number[],
  mode: 'extract' | 'delete'
): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
  const selSet = new Set(selected1Based);
  const keepIndices: number[] = [];
  for (let i = 1; i <= total; i++) {
    if ((mode === 'extract' && selSet.has(i)) || (mode === 'delete' && !selSet.has(i))) {
      keepIndices.push(i - 1);
    }
  }
  if (!keepIndices.length) throw new Error('No pages left after selection.');
  const out = await PDFDocument.create();
  const copied = await out.copyPages(src, keepIndices);
  copied.forEach((p) => out.addPage(p));
  return out.save({ useObjectStreams: true });
}

export async function splitPdfToZip(
  bytes: Uint8Array, baseName: string, ranges?: number[][],
  preparePart?: (part: PDFDocument, sourcePages: number[]) => void,
): Promise<Blob> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const zip = new JSZip();
  const groups = ranges && ranges.length ? ranges : Array.from({ length: src.getPageCount() }, (_, i) => [i + 1]);
  for (let g = 0; g < groups.length; g++) {
    const out = await PDFDocument.create();
    const idxs = groups[g].map((n) => n - 1);
    if (!idxs.length || idxs.some((i) => !Number.isInteger(i) || i < 0 || i >= src.getPageCount())) {
      throw new Error(`Part ${g + 1} contains an invalid page selection.`);
    }
    const copied = await out.copyPages(src, idxs);
    copied.forEach((p) => out.addPage(p));
    preparePart?.(out, groups[g]);
    const saved = await out.save({ useObjectStreams: true });
    zip.file(`${stripExt(baseName)}_part_${String(g + 1).padStart(2, '0')}.pdf`, saved);
  }
  return zip.generateAsync({ type: 'blob' });
}

export async function splitPdfBySize(bytes: Uint8Array, maxBytes: number, baseName: string): Promise<{ zip: Blob; partCount: number }> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0) throw new Error('Enter a valid positive size limit.');
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
  const zip = new JSZip();
  let start = 0;
  let part = 1;
  while (start < total) {
    let end = start;
    let lastValidBytes: Uint8Array | null = null;
    while (end < total) {
      const candidate = await PDFDocument.create();
      const idxs = Array.from({ length: end - start + 1 }, (_, k) => start + k);
      const copied = await candidate.copyPages(src, idxs);
      copied.forEach((p) => candidate.addPage(p));
      const saved = await candidate.save({ useObjectStreams: true });
      if (saved.byteLength <= maxBytes) {
        lastValidBytes = saved;
        end++;
      } else {
        if (end === start) throw new Error(
          `Page ${start + 1} alone is ${saved.byteLength.toLocaleString()} bytes, above the ${maxBytes.toLocaleString()}-byte limit. Raise the limit or compress that page first. No ZIP was saved.`,
        );
        break;
      }
    }
    if (lastValidBytes) {
      zip.file(`${stripExt(baseName)}_part_${String(part).padStart(2, '0')}.pdf`, lastValidBytes);
      part++;
    }
    start = end;
  }
  return { zip: await zip.generateAsync({ type: 'blob' }), partCount: part - 1 };
}

export async function splitPdfInHalf(bytes: Uint8Array, mode: 'document' | 'slice-vertical' | 'slice-horizontal'): Promise<Uint8Array | Blob> {
  let src: PDFDocument;
  let total: number;
  try {
    src = await PDFDocument.load(bytes);
    total = src.getPageCount();
  } catch {
    throw new Error('This PDF could not be opened. Choose a readable PDF. No file was saved.');
  }
  if (total < 1) throw new Error('This PDF has no pages. No file was saved.');
  if (mode === 'document') {
    const mid = Math.ceil(total / 2);
    const zip = new JSZip();
    for (const [label, from, to] of [['first_half', 0, mid], ['second_half', mid, total]] as const) {
      if (from >= to) continue;
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, Array.from({ length: to - from }, (_, i) => from + i));
      copied.forEach((p) => out.addPage(p));
      zip.file(`${label}.pdf`, await out.save({ useObjectStreams: true }));
    }
    return zip.generateAsync({ type: 'blob' });
  }
  const pdf = await loadPdfJs(bytes);
  try {
    const out = await PDFDocument.create();
    for (let i = 0; i < total; i++) {
      // Slice the actual viewport, not an unrotated MediaBox starting at
      // (0,0). Use PDF coordinates only after placing the two cut regions.
      const display = (await pdf.getPage(i + 1)).getViewport({ scale: 1 });
      const { width, height } = display;
      if (!(width > 0 && height > 0)) throw new Error(`Page ${i + 1} has invalid dimensions.`);
      const halves = mode === 'slice-vertical'
        ? [[0, 0, width / 2, height], [width / 2, 0, width, height]]
        : [[0, 0, width, height / 2], [0, height / 2, width, height]];
      const copies = await out.copyPages(src, [i, i]);
      halves.forEach(([left, top, right, bottom], index) => {
        const [x0, y0] = display.convertToPdfPoint(left, top);
        const [x1, y1] = display.convertToPdfPoint(right, bottom);
        const x = Math.min(x0, x1), y = Math.min(y0, y1);
        const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0);
        const part = copies[index];
        part.setMediaBox(x, y, w, h);
        part.setCropBox(x, y, w, h);
        out.addPage(part);
      });
    }
    return await out.save({ useObjectStreams: true });
  } finally {
    await pdf.loadingTask.destroy();
  }
}

export async function splitPdfByText(bytes: Uint8Array, baseName: string, phrase = ''): Promise<{ zip: Blob; partCount: number }> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const splitStarts = new Set<number>([1]);
  if (phrase.trim()) {
    const needle = phrase.trim().toLowerCase();
    const texts = await extractAllPagesText(bytes);
    texts.forEach((t, idx) => {
      if (t.toLowerCase().includes(needle)) splitStarts.add(idx + 1);
    });
  }
  const sorted = Array.from(splitStarts).sort((a, b) => a - b);
  const ranges: number[][] = [];
  for (let i = 0; i < sorted.length; i++) {
    const from = sorted[i];
    const to = i + 1 < sorted.length ? sorted[i + 1] - 1 : doc.getPageCount();
    if (from <= to) ranges.push(Array.from({ length: to - from + 1 }, (_, k) => from + k));
  }
  return { zip: await splitPdfToZip(bytes, baseName, ranges), partCount: ranges.length };
}

/** Never replace a document with larger bytes, and never flatten searchable
 * text, links or forms merely because an image-only copy is smaller. */
async function optimizeStructure(bytes: Uint8Array): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  let lossless = await doc.save({ useObjectStreams: true, addDefaultPage: false });
  // qpdf structural compression (batch 64): recompress streams + object
  // streams, image data untouched. Often beats the pdf-lib re-save; take
  // whichever lossless candidate is smaller before any raster fallback.
  const qpdfLossless = await compressPdfLossless(lossless);
  if (qpdfLossless && qpdfLossless.byteLength < lossless.byteLength) lossless = qpdfLossless;
  return lossless.byteLength < bytes.byteLength ? lossless : bytes;
}

export async function compressPdf(
  bytes: Uint8Array,
  options: { quality: number; scale: number; grayscale?: boolean; targetKB?: number; allowRaster?: boolean },
  onProgress?: (p: number) => void
): Promise<Uint8Array> {
  if (options.targetKB && options.targetKB > 0) {
    return (await compressPdfToTarget(bytes, options.targetKB, onProgress, options.allowRaster)).bytes;
  }
  const lossless = await optimizeStructure(bytes);
  if (!options.allowRaster) return lossless;

  const renderAt = async (scale: number, quality: number, grayscale: boolean): Promise<Uint8Array> => {
    const pdf = await loadPdfJs(bytes);
    try { return await rasterPdf(pdf, scale, quality, grayscale, onProgress); }
    finally { await pdf.loadingTask.destroy(); }
  };

  const raster = await renderAt(options.scale, options.quality, Boolean(options.grayscale));
  return raster.byteLength < lossless.byteLength ? raster : lossless;
}

export async function analyzePdfSize(bytes: Uint8Array) {
  const pdf = await loadPdfJs(bytes);
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const rawStr = new TextDecoder('latin1').decode(bytes);
  const imageMatches = rawStr.match(/\/Subtype\s*\/Image/g)?.length ?? 0;
  const fontMatches = rawStr.match(/\/Type\s*\/Font/g)?.length ?? 0;
  const annotMatches = rawStr.match(/\/Type\s*\/Annot/g)?.length ?? 0;
  const streamLens = Array.from(rawStr.matchAll(/\/Length\s+(\d+)/g)).map((m) => parseInt(m[1], 10) || 0);
  const totalStreams = streamLens.reduce((a, b) => a + b, 0);
  const metadataChars = [doc.getTitle(), doc.getAuthor(), doc.getSubject(), doc.getCreator(), doc.getProducer(), doc.getKeywords()].filter(Boolean).join(' ').length;
  return {
    totalBytes: bytes.byteLength,
    pageCount: pdf.numPages,
    avgBytesPerPage: Math.round(bytes.byteLength / Math.max(1, pdf.numPages)),
    imageObjects: imageMatches,
    fontObjects: fontMatches,
    annotations: annotMatches,
    streamBytes: Math.min(bytes.byteLength, totalStreams),
    overheadBytes: Math.max(0, bytes.byteLength - totalStreams),
    metadataChars,
    recommendation:
      imageMatches > 0
        ? 'Embedded images dominate file size — use Compress PDF (JPEG re-encoding + DPI downsampling) for 40-80% reduction.'
        : 'Mostly vector/font content — structural object-stream optimization and metadata stripping will give the cleanest savings.',
  };
}

export async function rotatePdf(bytes: Uint8Array, angle: 90 | 180 | 270, pages1Based?: number[]): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  if (pages1Based && (!pages1Based.length || pages1Based.some((n) => !Number.isInteger(n) || n < 1 || n > doc.getPageCount()))) {
    throw new Error('Select valid pages to rotate.');
  }
  const sel = pages1Based ? new Set(pages1Based) : null;
  doc.getPages().forEach((page, idx) => {
    if (!sel || sel.has(idx + 1)) {
      const cur = page.getRotation().angle;
      page.setRotation(degrees((cur + angle) % 360));
    }
  });
  return doc.save({ useObjectStreams: true });
}

export async function organizePdf(bytes: Uint8Array, order: Array<{ index: number; rotation: number }>): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  for (const item of order) {
    if (item.index < 0) {
      const sz = src.getPageCount() ? src.getPage(0).getSize() : { width: 595.28, height: 841.89 };
      out.addPage([sz.width, sz.height]);
      continue;
    }
    const [copied] = await out.copyPages(src, [item.index]);
    if (item.rotation) {
      copied.setRotation(degrees((copied.getRotation().angle + item.rotation) % 360));
    }
    out.addPage(copied);
  }
  return out.save({ useObjectStreams: true });
}

export async function cropOrResizePdf(
  bytes: Uint8Array,
  opts: { marginTop: number; marginRight: number; marginBottom: number; marginLeft: number; preset?: 'keep' | 'a4' | 'letter' }
): Promise<Uint8Array> {
  const { marginLeft: left, marginRight: right, marginTop: top, marginBottom: bottom } = opts;
  if (![left, right, top, bottom].every(n => Number.isFinite(n) && n >= 0)) {
    throw new Error('Margins must be non-negative numbers. No file was saved.');
  }
  const src = await PDFDocument.load(bytes, { updateMetadata: false });
  const pages = src.getPages();
  if (!pages.length) throw new Error('This PDF has no pages. No file was saved.');
  const cropOnly = !opts.preset || opts.preset === 'keep';
  if (cropOnly && left + right + top + bottom === 0) return bytes;
  const layout = await import('./pdfViewportLayout');
  layout.assertUnsignedLayout(src);
  const pdf = await loadPdfJs(bytes);
  try {
    if (cropOnly) {
      // Edit boxes within the existing display viewport instead of resetting
      // the MediaBox origin or treating display top/left as raw PDF axes.
      for (const [index, page] of pages.entries()) {
        const view = (await pdf.getPage(index + 1)).getViewport({ scale: 1 });
        if (!(view.width - left - right >= 1 && view.height - top - bottom >= 1)) {
          throw new Error(`The margins leave no usable area on page ${index + 1}. Reduce the margins. No file was saved.`);
        }
        const b = layout.displayRectToPdf(view, left, top, view.width - right, view.height - bottom);
        page.setMediaBox(b.left, b.bottom, b.right - b.left, b.top - b.bottom);
        page.setCropBox(b.left, b.bottom, b.right - b.left, b.top - b.bottom);
      }
      return await src.save({ useObjectStreams: true, updateFieldAppearances: false });
    }
    const [tw, th] = opts.preset === 'a4' ? PageSizes.A4 : PageSizes.Letter;
    const width = tw - left - right, height = th - top - bottom;
    if (!(width >= 1 && height >= 1)) throw new Error('The requested margins do not fit the target page size. No file was saved.');
    const out = await PDFDocument.create({ updateMetadata: false });
    const visible = await layout.readVisibleLayout(pdf, src, out);
    const placements = visible.pages.map(p => {
      const scale = Math.min(width / p.view.width, height / p.view.height);
      // Center within the *requested content area*, not the whole paper.
      const place = { dest: out.addPage([tw, th]), x: left + (width - p.view.width * scale) / 2,
        y: bottom + (height - p.view.height * scale) / 2, scale };
      layout.drawVisibleLayout(p, place);
      return place;
    });
    layout.writeVisibleNavigation(out, visible.pages, placements, visible.bookmarks);
    return await out.save({ useObjectStreams: true });
  } finally {
    await pdf.loadingTask.destroy();
  }
}

export async function nUpPdf(bytes: Uint8Array, pagesPerSheet: 2 | 4 | 6 | 9 | 16, landscape = true): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { updateMetadata: false });
  if (!src.getPageCount()) throw new Error('This PDF has no pages. No file was saved.');
  const out = await PDFDocument.create({ updateMetadata: false });
  const layout = await import('./pdfViewportLayout');
  const gridMap: Record<number, [number, number]> = { 2: [2, 1], 4: [2, 2], 6: [3, 2], 9: [3, 3], 16: [4, 4] };
  const [cols, rows] = gridMap[pagesPerSheet];
  const [pw, ph] = landscape ? [PageSizes.A4[1], PageSizes.A4[0]] : PageSizes.A4;
  const margin = 18;
  const cellW = (pw - margin * 2) / cols;
  const cellH = (ph - margin * 2) / rows;
  const pdf = await loadPdfJs(bytes);
  try {
    const visible = await layout.readVisibleLayout(pdf, src, out);
    const placements: import('./pdfViewportLayout').Placement[] = [];
    for (let i = 0; i < visible.pages.length; i += pagesPerSheet) {
      const sheet = out.addPage([pw, ph]);
      for (let j = 0; j < pagesPerSheet && i + j < visible.pages.length; j++) {
        const item = visible.pages[i + j], c = j % cols, r = Math.floor(j / cols);
        const scale = Math.min((cellW - 8) / item.view.width, (cellH - 8) / item.view.height);
        const place = { dest: sheet, x: margin + c * cellW + (cellW - item.view.width * scale) / 2,
          y: ph - margin - (r + 1) * cellH + (cellH - item.view.height * scale) / 2, scale };
        layout.drawVisibleLayout(item, place);
        placements.push(place);
        sheet.drawRectangle({ x: margin + c * cellW + 2, y: ph - margin - (r + 1) * cellH + 2, width: cellW - 4, height: cellH - 4, borderColor: rgb(0.85, 0.85, 0.85), borderWidth: 0.5 });
      }
    }
    layout.writeVisibleNavigation(out, visible.pages, placements, visible.bookmarks);
    return await out.save({ useObjectStreams: true });
  } finally {
    await pdf.loadingTask.destroy();
  }
}

export async function flipPdf(bytes: Uint8Array, direction: 'horizontal' | 'vertical' | 'both'): Promise<Uint8Array> {
  // Structural flip: wrap each page's content stream in a mirror matrix.
  // Lossless — text, vectors and images keep original quality (the old
  // version re-rendered every page to JPEG). Annotations are dropped
  // because their rectangles would no longer sit over the flipped content.
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const ctx = doc.context;
  for (const page of doc.getPages()) {
    const box = page.getCropBox();
    const x0 = box.x;
    const y0 = box.y;
    const x1 = box.x + box.width;
    const y1 = box.y + box.height;
    const a = direction === 'vertical' ? 1 : -1;
    const d = direction === 'horizontal' ? 1 : -1;
    const e = direction === 'vertical' ? 0 : x0 + x1;
    const f = direction === 'horizontal' ? 0 : y0 + y1;
    const pre = ctx.register(ctx.flateStream(`q ${a} 0 0 ${d} ${e} ${f} cm\n`));
    const post = ctx.register(ctx.flateStream('\nQ\n'));
    const contents = page.node.Contents();
    const parts: unknown[] = [pre];
    if (contents instanceof PDFArray) parts.push(...contents.asArray());
    else if (contents) parts.push(contents);
    parts.push(post);
    page.node.set(PDFName.of('Contents'), ctx.obj(parts as never[]));
    page.node.delete(PDFName.of('Annots'));
  }
  return doc.save({ useObjectStreams: true });
}

export async function alternateMixPdfs(files: File[], reverseSecond = false): Promise<Uint8Array> {
  const docs = await Promise.all(files.map(async (f) => PDFDocument.load(await ensureDecrypted(new Uint8Array(await f.arrayBuffer())), { ignoreEncryption: true })));
  const out = await PDFDocument.create();
  const maxPages = Math.max(...docs.map((d) => d.getPageCount()));
  for (let p = 0; p < maxPages; p++) {
    for (let d = 0; d < docs.length; d++) {
      const count = docs[d].getPageCount();
      const idx = reverseSecond && d === 1 ? count - 1 - p : p;
      if (idx >= 0 && idx < count) {
        const [copied] = await out.copyPages(docs[d], [idx]);
        out.addPage(copied);
      }
    }
  }
  return out.save({ useObjectStreams: true });
}

export async function addWatermark(
  bytes: Uint8Array,
  opts: { text: string; opacity: number; fontSize: number; angle: number; colorHex: string }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const r = parseInt(opts.colorHex.slice(1, 3), 16) / 255 || 0;
  const g = parseInt(opts.colorHex.slice(3, 5), 16) / 255 || 0;
  const b = parseInt(opts.colorHex.slice(5, 7), 16) / 255 || 0;
  for (const page of doc.getPages()) {
    // Draw inside the CropBox (the visible area), NOT the MediaBox:
    // page.getSize() is the full page, so on a cropped page a watermark
    // centred on it lands outside the visible crop and is invisible.
    // getCropBox() equals the MediaBox when a page is uncropped, so
    // uncropped pages are positioned exactly as before.
    const crop = page.getCropBox();
    const angleRad = (opts.angle * Math.PI) / 180;
    const cos = Math.abs(Math.cos(angleRad));
    const sin = Math.abs(Math.sin(angleRad));
    const twFull = font.widthOfTextAtSize(opts.text, opts.fontSize);
    // Shrink only when the rotated text would overflow the crop box.
    const rotW = twFull * cos + opts.fontSize * sin;
    const rotH = twFull * sin + opts.fontSize * cos;
    const scale = Math.min(1, (crop.width - 40) / rotW, (crop.height - 40) / rotH);
    const size = Math.max(8, opts.fontSize * (Number.isFinite(scale) ? scale : 1));
    const tw = font.widthOfTextAtSize(opts.text, size);
    page.drawText(opts.text, {
      x: crop.x + Math.max(20, (crop.width - tw * 0.7) / 2),
      y: crop.y + crop.height / 2,
      size,
      font,
      color: rgb(r, g, b),
      opacity: opts.opacity,
      rotate: degrees(opts.angle),
    });
  }
  return doc.save({ useObjectStreams: true });
}

export async function addPageNumbersOrHeaders(
  bytes: Uint8Array,
  opts: {
    headerLeft?: string;
    headerCenter?: string;
    headerRight?: string;
    footerLeft?: string;
    footerCenter?: string;
    footerRight?: string;
    startNum?: number;
    fontSize?: number;
  }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;
  const size = opts.fontSize || 10;
  const start = opts.startNum ?? 1;
  const sub = (tpl: string | undefined, idx: number) =>
    (tpl || '').replace(/\{page\}/g, String(start + idx)).replace(/\{total\}/g, String(total)).replace(/\{date\}/g, new Date().toLocaleDateString());

  pages.forEach((page, idx) => {
    // Positions are relative to the CropBox (the visible area), not the
    // MediaBox — on a cropped page the old full-page coordinates put the
    // header/footer outside the visible crop. Uncropped pages are
    // unaffected: getCropBox() equals the MediaBox there.
    const crop = page.getCropBox();
    const margin = 28;
    const draw = (txt: string, x: number, y: number, align: 'left' | 'center' | 'right') => {
      if (!txt) return;
      const w = font.widthOfTextAtSize(txt, size);
      const ax = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      page.drawText(txt, { x: ax, y, size, font, color: rgb(0.2, 0.2, 0.2) });
    };
    draw(sub(opts.headerLeft, idx), crop.x + margin, crop.y + crop.height - 22, 'left');
    draw(sub(opts.headerCenter, idx), crop.x + crop.width / 2, crop.y + crop.height - 22, 'center');
    draw(sub(opts.headerRight, idx), crop.x + crop.width - margin, crop.y + crop.height - 22, 'right');
    draw(sub(opts.footerLeft, idx), crop.x + margin, crop.y + 16, 'left');
    draw(sub(opts.footerCenter, idx), crop.x + crop.width / 2, crop.y + 16, 'center');
    draw(sub(opts.footerRight, idx), crop.x + crop.width - margin, crop.y + 16, 'right');
  });
  return doc.save({ useObjectStreams: true });
}

export async function addBatesNumbers(
  bytes: Uint8Array,
  opts: { prefix: string; suffix: string; startNumber: number; digits: number; position: 'bottom-right' | 'bottom-left' | 'top-right' }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.CourierBold);
  doc.getPages().forEach((page, idx) => {
    const label = `${opts.prefix}${String(opts.startNumber + idx).padStart(opts.digits, '0')}${opts.suffix}`;
    // Same CropBox rule as watermark / header-footer: keep the label
    // inside the visible crop, not the full MediaBox.
    const crop = page.getCropBox();
    const w = font.widthOfTextAtSize(label, 10);
    const x = opts.position === 'bottom-left' ? crop.x + 24 : crop.x + crop.width - w - 24;
    const y = opts.position === 'top-right' ? crop.y + crop.height - 22 : crop.y + 16;
    page.drawText(label, { x, y, size: 10, font, color: rgb(0.1, 0.1, 0.1) });
  });
  return doc.save({ useObjectStreams: true });
}

export async function flattenPdf(bytes: Uint8Array, rasterizeAll = false): Promise<Uint8Array> {
  if (rasterizeAll) {
    return compressPdf(bytes, { quality: 0.95, scale: 3.0 });
  }
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  try {
    doc.getForm().flatten();
  } catch {
    // no AcroForm
  }
  doc.setTitle('');
  doc.setAuthor('');
  doc.setSubject('');
  doc.setKeywords([]);
  return doc.save({ useObjectStreams: true });
}

export async function invertPdfColors(
  bytes: Uint8Array,
  mode: 'dark-smart' | 'invert-all' | 'sepia' | 'grayscale',
  onProgress?: (p: number) => void
): Promise<Uint8Array> {
  const pdf = await loadPdfJs(bytes);
  const out = await PDFDocument.create();
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    const canvas = await renderPageToCanvas(pdf, i, 3);
    const ctx = canvas.getContext('2d')!;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    smartInvertRGBA(imgData.data, mode);
    ctx.putImageData(imgData, 0, 0);
    const jpg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.95).split(',')[1]), (c) => c.charCodeAt(0));
    const img = await out.embedJpg(jpg);
    const p = out.addPage([vp.width, vp.height]);
    p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
    onProgress?.(Math.round((i / pdf.numPages) * 100));
  }
  return out.save({ useObjectStreams: true });
}

export interface RedactBox {
  page: number; // 1-based
  // Coordinates relative to the displayed page after cropping and rotation.
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
}

/** Find a conservative text-run rectangle in the rendered viewport. A PDF
 * text item's coordinates are not canvas coordinates on cropped/rotated pages. */
export function textRunRedactionBox(
  page: pdfjsLib.PDFPageProxy,
  item: { transform: number[]; width: number; height: number; dir?: string },
  style?: { ascent?: number; descent?: number; vertical?: boolean },
): RedactBox {
  const [a, b, c, d, x, y] = item.transform;
  const xLen = Math.hypot(a, b), yLen = Math.hypot(c, d);
  if (![xLen, yLen, x, y, item.width, item.height].every(Number.isFinite) ||
    xLen <= 0 || yLen <= 0 || item.width <= 0 || style?.vertical || item.dir === 'rtl' || item.dir === 'ttb') {
    throw new Error(`Cannot reliably position this text on page ${page.pageNumber}. Use the manual redaction box.`);
  }
  const height = Math.max(yLen, item.height);
  const pad = Math.max(2, height * 0.17);
  const ascent = Math.max(1, typeof style?.ascent === 'number' && Number.isFinite(style.ascent) ? style.ascent : 1);
  const descent = Math.min(-0.35, typeof style?.descent === 'number' && Number.isFinite(style.descent) ? style.descent : -0.35);
  const viewport = page.getViewport({ scale: 1 });
  const corners = [-pad, item.width + pad].flatMap(along =>
    [descent * height - pad, ascent * height + pad].map(up =>
      viewport.convertToViewportPoint(x + along * a / xLen + up * c / yLen, y + along * b / xLen + up * d / yLen),
    ),
  );
  const left = Math.max(0, Math.min(...corners.map(pt => pt[0])));
  const top = Math.max(0, Math.min(...corners.map(pt => pt[1])));
  const right = Math.min(viewport.width, Math.max(...corners.map(pt => pt[0])));
  const bottom = Math.min(viewport.height, Math.max(...corners.map(pt => pt[1])));
  if (!(right > left && bottom > top)) {
    throw new Error(`Matched text is outside the displayed region of page ${page.pageNumber}. Review the PDF before sharing.`);
  }
  return {
    page: page.pageNumber, xPct: left / viewport.width, yPct: top / viewport.height,
    wPct: (right - left) / viewport.width, hPct: (bottom - top) / viewport.height,
  };
}

/** True destructive redaction: rasterizes affected pages with solid black boxes so underlying text/vectors are permanently destroyed */
export async function applyDestructiveRedaction(bytes: Uint8Array, boxes: RedactBox[]): Promise<Uint8Array> {
  // Only pages carrying a redaction box are re-rendered to an image (that is
  // what makes the redaction destructive — the text under the box is gone).
  // All other pages are copied vectorially, so the output stays close to the
  // original size. The old version rasterized EVERY page, which is why a
  // 2.75 MB file came back at 5.91 MB after one redaction.
  const pdf = await loadPdfJs(bytes);
  try {
    const byPage = new Map<number, RedactBox[]>();
    if (!boxes.length) throw new Error('Select at least one redaction box.');
    for (const box of boxes) {
      const { page, xPct, yPct, wPct, hPct } = box;
      if (!Number.isInteger(page) || page < 1 || page > pdf.numPages) {
        throw new Error(`Choose a redaction page from 1 to ${pdf.numPages}. No PDF was saved.`);
      }
      if (![xPct, yPct, wPct, hPct].every(Number.isFinite) || xPct < 0 || yPct < 0 ||
        wPct <= 0 || hPct <= 0 || xPct + wPct > 1.0000001 || yPct + hPct > 1.0000001) {
        throw new Error(`The redaction box on page ${page} must have a positive size and fit inside the displayed page. No PDF was saved.`);
      }
      const group = byPage.get(page) ?? [];
      group.push(box);
      byPage.set(page, group);
    }
    const src = await PDFDocument.load(bytes);
    const out = await PDFDocument.create();
    for (let i = 1; i <= pdf.numPages; i++) {
      const group = byPage.get(i);
      if (!group) {
        const [copied] = await out.copyPages(src, [i - 1]);
        out.addPage(copied);
        continue;
      }
      const page = await pdf.getPage(i);
      const vp = page.getViewport({ scale: 1 });
      const canvas = await renderPageToCanvas(pdf, i, 3);
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#000000';
      for (const b of group) {
        // Round outward so anti-aliased edges cannot shrink the black area.
        const x = Math.floor(b.xPct * canvas.width), y = Math.floor(b.yPct * canvas.height);
        const endX = Math.ceil((b.xPct + b.wPct) * canvas.width), endY = Math.ceil((b.yPct + b.hPct) * canvas.height);
        ctx.fillRect(x, y, endX - x, endY - y);
      }
      const jpg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.95).split(',')[1]), (c) => c.charCodeAt(0));
      canvas.width = canvas.height = 0;
      const img = await out.embedJpg(jpg);
      const p = out.addPage([vp.width, vp.height]);
      p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
    }
    return await out.save({ useObjectStreams: true });
  } finally {
    await pdf.loadingTask.destroy();
  }
}

export async function scanPiiAndRedact(bytes: Uint8Array, applyRedact: boolean) {
  const pdf = await loadPdfJs(bytes);
  const patterns: Array<{ label: string; regex: RegExp }> = [
    { label: 'Email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
    { label: 'Phone', regex: /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3}\)?[\s-]?\d{3}[\s-]?\d{4}|\b[6-9]\d{9}\b)/g },
    { label: 'Aadhaar', regex: /\b\d{4}\s?\d{4}\s?\d{4}\b/g },
    { label: 'PAN', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/g },
    { label: 'Card/SSN', regex: /\b(?:\d{4}[\s-]?){3}\d{4}\b|\b\d{3}-\d{2}-\d{4}\b/g },
  ];
  const findings: Array<{ page: number; type: string; value: string }> = [];
  const boxes: RedactBox[] = [];
  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const tc = await page.getTextContent();
      for (const item of tc.items) {
        if (!('str' in item) || !item.str) continue;
        let hasMatch = false;
        for (const pat of patterns) {
          pat.regex.lastIndex = 0;
          const matched = item.str.match(pat.regex);
          if (!matched) continue;
          matched.forEach(value => findings.push({ page: i, type: pat.label, value }));
          hasMatch = true;
        }
        if (hasMatch) boxes.push(textRunRedactionBox(page, item, tc.styles[item.fontName]));
      }
    }
  } finally {
    await pdf.loadingTask.destroy();
  }
  const redactedBytes = applyRedact && boxes.length ? await applyDestructiveRedaction(bytes, boxes) : null;
  return { findings, boxes, redactedBytes };
}

export async function privacyScanPdf(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const raw = new TextDecoder('latin1').decode(bytes);
  const risks: Array<{ category: string; detail: string; severity: 'high' | 'medium' | 'low' }> = [];
  const meta: Record<string, string | undefined> = {
    Title: doc.getTitle(),
    Author: doc.getAuthor(),
    Subject: doc.getSubject(),
    Creator: doc.getCreator(),
    Producer: doc.getProducer(),
    Keywords: doc.getKeywords(),
  };
  Object.entries(meta).forEach(([k, v]) => {
    if (v && v.trim()) risks.push({ category: 'Metadata', detail: `${k}: ${v}`, severity: k === 'Author' ? 'high' : 'low' });
  });
  if (/\/JavaScript|\/JS\b/.test(raw)) risks.push({ category: 'Active Script', detail: 'Embedded JavaScript actions detected', severity: 'high' });
  if (/\/EmbeddedFiles|\/Filespec/.test(raw)) risks.push({ category: 'Attachment', detail: 'Embedded file attachments detected', severity: 'medium' });
  if (/GPS|Latitude|Longitude/i.test(raw)) risks.push({ category: 'Location/EXIF', detail: 'Potential GPS/EXIF tags in embedded streams', severity: 'high' });
  const eofCount = (raw.match(/%%EOF/g) || []).length;
  if (eofCount > 1) risks.push({ category: 'Incremental Saves', detail: `${eofCount} %%EOF markers found (old saved revisions may remain)`, severity: 'medium' });
  return { meta, risks, eofCount };
}

export async function repairPdf(bytes: Uint8Array): Promise<{ bytes: Uint8Array; strategy: string }> {
  try {
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, throwOnInvalidObject: false });
    const out = await PDFDocument.create();
    const copied = await out.copyPages(doc, doc.getPageIndices());
    copied.forEach((p) => out.addPage(p));
    return { bytes: await out.save({ useObjectStreams: true }), strategy: 'XRef & Object Tree Rebuild (pdf-lib)' };
  } catch {
    // Middle strategy: QPDF structural rewrite — rebuilds xref/object
    // tree losslessly, keeps original quality and text.
    const rewritten = await qpdfRewrite(bytes);
    if (rewritten) return { bytes: rewritten, strategy: 'Structural Rewrite (QPDF)' };
    // Fallback: slice from %PDF- header & re-render via pdf.js
    const raw = new TextDecoder('latin1').decode(bytes);
    const idx = raw.indexOf('%PDF-');
    const sliced = idx > 0 ? bytes.slice(idx) : bytes;
    const pdf = await loadPdfJs(sliced);
    const out = await PDFDocument.create();
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const vp = page.getViewport({ scale: 1 });
      const canvas = await renderPageToCanvas(pdf, i, 3);
      const jpg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.95).split(',')[1]), (c) => c.charCodeAt(0));
      const img = await out.embedJpg(jpg);
      const p = out.addPage([vp.width, vp.height]);
      p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
    }
    return { bytes: await out.save({ useObjectStreams: true }), strategy: 'Deep Stream Recovery & Raster Reconstruction (pdf.js)' };
  }
}

/* ================= Batch 28 — PDF inspector & real extractors ================= */

export interface PdfFullAnalysis {
  version: string;
  pageCount: number;
  totalBytes: number;
  metadata: { title?: string; author?: string; subject?: string; creator?: string; producer?: string; keywords?: string; creationDate?: string; modDate?: string };
  pages: Array<{ index: number; widthPt: number; heightPt: number; widthIn: number; heightIn: number; widthMm: number; heightMm: number; rotation: number; words: number }>;
  totalWords: number;
  fonts: Array<{ name: string; subtype: string; embedded: boolean; pages: number[] }>;
  attachments: Array<{ name: string; size: number }>;
  colorSpaces: Array<{ name: string; count: number }>;
  outline: Array<{ title: string; page: number }>;
  sizeBreakdown: { images: number; fonts: number; contentStreams: number; otherStreams: number; overhead: number };
  imageObjects: number;
  fontObjects: number;
  annotations: number;
}

/** One real inspector for pdf-size-analyzer and all its aliases
 * (pdf-page-dimensions, pdf-version, pdf-word-counter, pdf-fonts,
 * pdf-attachments, pdf-color-space, pdf-structure): version, per-page
 * dimensions in pt/in/mm, word count, font list with per-page usage and
 * embedded flag, embedded attachments, colour spaces, outline, and a
 * byte-size breakdown. Everything is read from the file itself. */
export async function analyzePdfFull(bytes: Uint8Array): Promise<PdfFullAnalysis> {
  const raw = new TextDecoder('latin1').decode(bytes);
  const versionMatch = raw.match(/%PDF-(\d+\.\d+)/);
  const version = versionMatch ? versionMatch[1] : 'unknown';
  const pdf = await loadPdfJs(bytes);
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const meta = {
    title: doc.getTitle() || undefined,
    author: doc.getAuthor() || undefined,
    subject: doc.getSubject() || undefined,
    creator: doc.getCreator() || undefined,
    producer: doc.getProducer() || undefined,
    keywords: doc.getKeywords() || undefined,
    creationDate: doc.getCreationDate()?.toISOString(),
    modDate: doc.getModificationDate()?.toISOString(),
  };
  const pagesText = await extractAllPagesText(bytes);
  const pages: PdfFullAnalysis['pages'] = [];
  let totalWords = 0;
  const fontUsage = new Map<string, Set<number>>();
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    const words = (pagesText[i - 1] || '').split(/\s+/).filter(Boolean).length;
    totalWords += words;
    pages.push({
      index: i,
      widthPt: Math.round(vp.width * 100) / 100,
      heightPt: Math.round(vp.height * 100) / 100,
      widthIn: Math.round((vp.width / 72) * 100) / 100,
      heightIn: Math.round((vp.height / 72) * 100) / 100,
      widthMm: Math.round((vp.width / 72) * 25.4 * 10) / 10,
      heightMm: Math.round((vp.height / 72) * 25.4 * 10) / 10,
      rotation: vp.rotation,
      words,
    });
    const ops = await page.getOperatorList();
    for (let j = 0; j < ops.fnArray.length; j++) {
      if (ops.fnArray[j] === pdfjsLib.OPS.setFont) {
        const fname = ops.argsArray[j][0] as string;
        try {
          const f = page.commonObjs.get(fname) as { name?: string } | undefined;
          const name = f?.name || fname;
          if (!fontUsage.has(name)) fontUsage.set(name, new Set());
          fontUsage.get(name)!.add(i);
        } catch { /* font object not resolvable */ }
      }
    }
  }
  // Font subtype + embedded flag from a raw scan of the font dicts:
  // /BaseFont /Name ... /Subtype /X, and /FontDescriptor with /FontFile*.
  const fontMeta = new Map<string, { subtype: string; embedded: boolean }>();
  const objRe = /(\d+)\s+0\s+obj([\s\S]*?)endobj/g;
  let m: RegExpExecArray | null;
  while ((m = objRe.exec(raw))) {
    const body = m[2];
    const bf = body.match(/\/BaseFont\s*\/([^\s\/\]]+)/);
    if (!bf) continue;
    const sub = body.match(/\/Subtype\s*\/([A-Za-z0-9]+)/);
    const embedded = /\/FontDescriptor[\s\S]*?\/FontFile[23]?\b/.test(body) || /\/FontFile[23]?\b/.test(body);
    const name = bf[1].replace(/#([0-9A-Fa-f]{2})/g, (_x, hex) => String.fromCharCode(parseInt(hex, 16)));
    if (!fontMeta.has(name)) fontMeta.set(name, { subtype: sub ? sub[1] : 'unknown', embedded });
    else if (embedded) fontMeta.get(name)!.embedded = true;
  }
  const fonts: PdfFullAnalysis['fonts'] = Array.from(fontUsage.entries()).map(([name, pgSet]) => ({
    name,
    subtype: fontMeta.get(name)?.subtype || 'unknown',
    embedded: fontMeta.get(name)?.embedded ?? false,
    pages: Array.from(pgSet).sort((a, b) => a - b),
  }));
  // Fonts declared but never used on a page still get listed (no pages).
  for (const [name, meta2] of fontMeta) {
    if (!fontUsage.has(name)) fonts.push({ name, subtype: meta2.subtype, embedded: meta2.embedded, pages: [] });
  }
  fonts.sort((a, b) => a.name.localeCompare(b.name));
  // Attachments via pdf.js (real embedded files with bytes).
  const attachments: PdfFullAnalysis['attachments'] = [];
  try {
    const atts = await (pdf as unknown as { getAttachments: () => Promise<Record<string, { content: Uint8Array; filename: string }>> }).getAttachments();
    for (const [name, a] of Object.entries(atts || {})) {
      attachments.push({ name: a.filename || name, size: a.content?.byteLength || 0 });
    }
  } catch { /* no attachments API */ }
  // Colour spaces: count mentions in the raw file.
  const csNames = ['DeviceRGB', 'DeviceCMYK', 'DeviceGray', 'ICCBased', 'CalRGB', 'CalGray', 'Separation', 'DeviceN', 'Indexed', 'Pattern'];
  const colorSpaces = csNames
    .map((name) => ({ name, count: (raw.match(new RegExp('/' + name + '\\b', 'g')) || []).length }))
    .filter((c) => c.count > 0);
  // Outline / bookmarks with resolved page numbers.
  const outline: PdfFullAnalysis['outline'] = [];
  try {
    const ol = await pdf.getOutline();
    const walk = async (items: Array<{ title: string; dest?: string | unknown[]; items?: Array<{ title: string; dest?: string | unknown[]; items?: unknown[] }> }>) => {
      for (const it of items || []) {
        let page = 0;
        try {
          const dest = typeof it.dest === 'string' ? await pdf.getDestination(it.dest) : (it.dest as unknown[]);
          if (dest && dest[0]) page = (await pdf.getPageIndex(dest[0] as never)) + 1;
        } catch { /* unresolvable */ }
        outline.push({ title: it.title || '(untitled)', page });
        if (it.items) await walk(it.items as never);
      }
    };
    if (ol) await walk(ol as never);
  } catch { /* no outline */ }
  // Byte-size breakdown by object kind (raw object walk).
  let imgBytes = 0, fontBytes = 0, contentBytes = 0, otherBytes = 0;
  const objRe2 = /(\d+)\s+0\s+obj([\s\S]*?)endobj/g;
  while ((m = objRe2.exec(raw))) {
    const body = m[2];
    const lenMatch = body.match(/\/Length\s+(\d+)/);
    const len = lenMatch ? parseInt(lenMatch[1], 10) || 0 : 0;
    if (!/stream/.test(body)) continue;
    if (/\/Subtype\s*\/Image/.test(body)) imgBytes += len;
    else if (/\/FontFile[23]?\b/.test(body) || /\/Type\s*\/Font/.test(body)) fontBytes += len;
    else if (/\/Type\s*\/Metadata/.test(body) || /\/Type\s*\/ObjStm/.test(body) || /\/Type\s*\/XRef/.test(body)) otherBytes += len;
    else contentBytes += len;
  }
  const streamTotal = imgBytes + fontBytes + contentBytes + otherBytes;
  return {
    version,
    pageCount: pdf.numPages,
    totalBytes: bytes.byteLength,
    metadata: meta,
    pages,
    totalWords,
    fonts,
    attachments,
    colorSpaces,
    outline,
    sizeBreakdown: { images: imgBytes, fonts: fontBytes, contentStreams: contentBytes, otherStreams: otherBytes, overhead: Math.max(0, bytes.byteLength - streamTotal) },
    imageObjects: (raw.match(/\/Subtype\s*\/Image/g) || []).length,
    fontObjects: (raw.match(/\/Type\s*\/Font/g) || []).length,
    annotations: (raw.match(/\/Type\s*\/Annot/g) || []).length,
  };
}

/** Blank-page detection: renders each page small and measures ink
 * coverage. A page is blank when under 0.2% of pixels differ from white. */
export async function detectBlankPages(bytes: Uint8Array, onProgress?: (p: number) => void): Promise<number[]> {
  const pdf = await loadPdfJs(bytes);
  const blank: number[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const canvas = await renderPageToCanvas(pdf, i, 0.5);
    const ctx = canvas.getContext('2d')!;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = img.data;
    let ink = 0;
    const total = d.length / 4;
    const step = 4;
    for (let p = 0; p < d.length; p += 4 * step) {
      if (d[p] < 250 || d[p + 1] < 250 || d[p + 2] < 250) ink++;
    }
    if (ink / Math.max(1, total / step) < 0.002) blank.push(i);
    onProgress?.(Math.round((i / pdf.numPages) * 100));
  }
  return blank;
}

/** True booklet imposition: pads to a multiple of 4 pages, then lays
 * pages out in booklet signature order (n,1,2,n-1, n-2,3,4,n-3, ...)
 * with two pages per landscape sheet, so the printed sheets fold into a
 * booklet. Blank pages are added at the end when the count is not a
 * multiple of 4. */
export async function bookletPdf(bytes: Uint8Array): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
  const padded = total % 4 === 0 ? total : total + (4 - (total % 4));
  const order: number[] = [];
  let lo = 1, hi = padded;
  while (lo < hi) {
    order.push(hi, lo, lo + 1, hi - 1);
    lo += 2; hi -= 2;
  }
  const out = await PDFDocument.create();
  const embedded = await out.embedPdf(src, src.getPageIndices());
  const [sw, sh] = [PageSizes.A4[1], PageSizes.A4[0]]; // landscape A4 sheet
  const half = sw / 2;
  const blank = (w: number, h: number) => ({ width: w, height: h });
  for (let s = 0; s < order.length; s += 2) {
    const sheet = out.addPage([sw, sh]);
    for (let side = 0; side < 2; side++) {
      const pnum = order[s + side];
      if (pnum > total) continue; // padded blank
      const ep = embedded[pnum - 1];
      const scale = Math.min((half - 16) / ep.width, (sh - 16) / ep.height);
      const dw = ep.width * scale, dh = ep.height * scale;
      sheet.drawPage(ep, { x: side * half + (half - dw) / 2, y: (sh - dh) / 2, width: dw, height: dh });
      void blank;
    }
    // Centre fold line.
    sheet.drawLine({ start: { x: half, y: 8 }, end: { x: half, y: sh - 8 }, thickness: 0.5, color: rgb(0.75, 0.75, 0.75), dashArray: [4, 4] });
  }
  return out.save({ useObjectStreams: true });
}

/** Extract the PDF's real embedded images (XObject images), not page
 * renders. Decodes each via pdf.js, converts to RGBA, encodes PNG, and
 * returns a ZIP. Deduplicated by name+size across pages. */
/** Extract the PDF's real embedded images (XObject images), not page
 * renders. Decodes each via pdf.js, converts to RGBA, encodes PNG, and
 * returns a ZIP. Deduplicated by name+size across pages.
 *
 * pdf.js decodes image XObjects ASYNCHRONOUSLY in the worker: after
 * getOperatorList() resolves, an image may still be in flight, so a
 * straight objs.get() throws ("Requesting object that isn't resolved
 * yet") and even the callback form can time out if the worker is still
 * decoding. Rendering the page forces pdf.js to load every image on
 * it, so unresolved images get one render-nudge + one retry before we
 * give up on them. diag reports what happened, so a 0-result is
 * diagnosable instead of a shrug. */
export async function extractEmbeddedImages(bytes: Uint8Array, onProgress?: (p: number) => void): Promise<{ zip: Blob; count: number; list: Array<{ name: string; width: number; height: number; page: number }>; diag: { pages: number; xobjOps: number; resolved: number; unresolved: number } }> {
  const pdf = await loadPdfJs(bytes);
  const zip = new JSZip();
  const seen = new Set<string>();
  const list: Array<{ name: string; width: number; height: number; page: number }> = [];
  let n = 0;
  const diag = { pages: pdf.numPages, xobjOps: 0, resolved: 0, unresolved: 0 };
  // In a real browser pdf.js decodes to an ImageBitmap (no .data array);
  // in node / fake-worker mode it decodes to .data. Accept either.
  type ImgObj = { width?: number; height?: number; data?: Uint8ClampedArray; kind?: number; bitmap?: ImageBitmap };
  const resolveImg = async (page: pdfjsLib.PDFPageProxy, name: string, timeoutMs: number): Promise<ImgObj | undefined> => {
    try {
      const direct = (page.commonObjs.get(name) as ImgObj | null) || (page.objs.get(name) as ImgObj | null);
      if (direct) return direct;
    } catch { /* not resolved yet — wait below */ }
    return new Promise((resolve) => {
      let done = false;
      const finish = (d: unknown) => { if (!done) { done = true; resolve((d as ImgObj) || undefined); } };
      try { page.commonObjs.get(name, (d: unknown) => finish(d)); } catch { /* ignore */ }
      try { page.objs.get(name, (d: unknown) => finish(d)); } catch { /* ignore */ }
      setTimeout(() => finish(undefined), timeoutMs);
    });
  };
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const ops = await page.getOperatorList();
    const names: string[] = [];
    for (let i = 0; i < ops.fnArray.length; i++) {
      if (ops.fnArray[i] !== pdfjsLib.OPS.paintImageXObject) continue;
      diag.xobjOps++;
      names.push(String(ops.argsArray[i][0]));
    }
    const resolved = new Map<string, ImgObj>();
    const pending: string[] = [];
    for (const name of names) {
      const img = await resolveImg(page, name, 5000);
      if (img && img.width && img.height && (img.data || img.bitmap)) { resolved.set(name, img); diag.resolved++; }
      else pending.push(name);
    }
    if (pending.length) {
      // Render nudge: forces the worker to load every image on this page.
      try { await renderPageToCanvas(pdf, p, 0.5); } catch { /* retry below regardless */ }
      for (const name of pending) {
        const img = await resolveImg(page, name, 5000);
        if (img && img.width && img.height && (img.data || img.bitmap)) { resolved.set(name, img); diag.resolved++; }
        else diag.unresolved++;
      }
    }
    for (const [name, img] of resolved) {
      const key = `${name}|${img.width}x${img.height}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const w = img.width!, h = img.height!;
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      if (img.bitmap) {
        ctx.drawImage(img.bitmap, 0, 0);
      } else {
        const rgba = new Uint8ClampedArray(w * h * 4);
        const src = img.data!;
        const kind = img.kind ?? 2;
        if (kind === 1) {
          for (let px = 0; px < w * h; px++) { const v = src[px] || 0; rgba[px * 4] = v; rgba[px * 4 + 1] = v; rgba[px * 4 + 2] = v; rgba[px * 4 + 3] = 255; }
        } else if (kind === 2) {
          for (let px = 0; px < w * h; px++) { rgba[px * 4] = src[px * 3] || 0; rgba[px * 4 + 1] = src[px * 3 + 1] || 0; rgba[px * 4 + 2] = src[px * 3 + 2] || 0; rgba[px * 4 + 3] = 255; }
        } else {
          rgba.set(src.subarray(0, w * h * 4));
        }
        ctx.putImageData(new ImageData(rgba, w, h), 0, 0);
      }
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
      if (!blob) continue;
      n++;
      const fname = `page_${String(p).padStart(3, '0')}_${name.replace(/[^A-Za-z0-9_-]/g, '_')}_${w}x${h}.png`;
      zip.file(fname, blob);
      list.push({ name: fname, width: w, height: h, page: p });
    }
    onProgress?.(Math.round((p / pdf.numPages) * 100));
  }
  return { zip: await zip.generateAsync({ type: 'blob' }), count: n, list, diag };
}

/** Split into two PDFs: odd pages and even pages, in one ZIP. */
export async function splitOddEvenPdf(bytes: Uint8Array, baseName: string): Promise<{ zip: Blob; odd: number; even: number }> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
  const zip = new JSZip();
  let odd = 0, even = 0;
  for (const [label, wantOdd] of [['odd', true], ['even', false]] as const) {
    const out = await PDFDocument.create();
    const idxs: number[] = [];
    for (let i = 1; i <= total; i++) if ((i % 2 === 1) === wantOdd) idxs.push(i - 1);
    if (!idxs.length) continue;
    const copied = await out.copyPages(src, idxs);
    copied.forEach((pg) => out.addPage(pg));
    zip.file(`${stripExt(baseName)}_${label}_pages.pdf`, await out.save({ useObjectStreams: true }));
    if (wantOdd) odd = idxs.length; else even = idxs.length;
  }
  return { zip: await zip.generateAsync({ type: 'blob' }), odd, even };
}

/** Target-size compression with a deeper ladder and an honest report:
 * returns whether the target was reached and the smallest size achieved,
 * so the UI can say plainly when a target is unreachable. */
export async function compressPdfToTarget(
  bytes: Uint8Array,
  targetKB: number,
  onProgress?: (p: number) => void,
  allowRaster = false,
): Promise<{ bytes: Uint8Array; reachedTarget: boolean; smallestBytes: number; attempts: number }> {
  const targetBytes = Math.max(1, targetKB) * 1024;
  const lossless = await optimizeStructure(bytes);
  if (!allowRaster || lossless.byteLength <= targetBytes) {
    return { bytes: lossless, reachedTarget: lossless.byteLength <= targetBytes, smallestBytes: lossless.byteLength, attempts: 0 };
  }
  const pdf = await loadPdfJs(bytes);
  const ladder: Array<[number, number, boolean]> = [
    [1.35, 0.78, false], [1.15, 0.65, false], [1.0, 0.52, false], [0.85, 0.42, false],
    [0.72, 0.34, true], [0.6, 0.25, true], [0.45, 0.2, true], [0.35, 0.15, true],
  ];
  let best = lossless;
  let attempts = 0;
  try {
    for (const [sc, q, gs] of ladder) {
      attempts++;
      const res = await rasterPdf(pdf, sc, q, gs, onProgress);
      if (res.byteLength < best.byteLength) best = res;
      if (res.byteLength <= targetBytes) return { bytes: res, reachedTarget: true, smallestBytes: res.byteLength, attempts };
    }
    return { bytes: best, reachedTarget: false, smallestBytes: best.byteLength, attempts };
  } finally {
    await pdf.loadingTask.destroy();
  }
}

async function rasterPdf(
  pdf: pdfjsLib.PDFDocumentProxy, scale: number, quality: number, grayscale: boolean,
  onProgress?: (p: number) => void,
): Promise<Uint8Array> {
    const out = await PDFDocument.create();
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const vp = page.getViewport({ scale: 1 });
      const canvas = await renderPageToCanvas(pdf, i, scale);
      if (grayscale) {
        const ctx = canvas.getContext('2d')!;
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        smartInvertRGBA(imgData.data, 'grayscale');
        ctx.putImageData(imgData, 0, 0);
      }
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      const jpgBytes = Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0));
      const img = await out.embedJpg(jpgBytes);
      const p = out.addPage([vp.width, vp.height]);
      p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
      onProgress?.(Math.round((i / pdf.numPages) * 100));
    }
    return out.save({ useObjectStreams: true });
}

/** Local extractive Q&A for chat-with-pdf: no API key needed. Scores each
 * sentence by question-word overlap and returns the best passages with
 * their page numbers. */
export function localPdfAnswer(pagesText: string[], question: string): string {
  const qWords = question.toLowerCase().match(/[a-z]{3,}/g) || [];
  if (!qWords.length) return 'Ask a question with a few keywords (e.g. "What are the main findings?").';
  const qSet = new Set(qWords);
  const scored: Array<{ page: number; sentence: string; score: number }> = [];
  pagesText.forEach((pageText, idx) => {
    const sentences = pageText.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 20);
    for (const s of sentences) {
      const words = s.toLowerCase().match(/[a-z]{3,}/g) || [];
      let score = 0;
      for (const w of words) if (qSet.has(w)) score++;
      if (score > 0) scored.push({ page: idx + 1, sentence: s.trim(), score: score / Math.sqrt(words.length || 1) });
    }
  });
  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 5).sort((a, b) => a.page - b.page || b.score - a.score);
  if (!top.length) return 'Nothing in this PDF matches your question — try different keywords, or check the extracted text below.';
  return `From the document (local search, no AI key needed):\n\n${top.map((t) => `• [p.${t.page}] ${t.sentence}`).join('\n\n')}`;
}

/** Auto-trim white margins: render each page, find the ink bounding box,
 *  and set CropBox/MediaBox to it (plus padding). Lossless — only the
 *  page boxes change, content is untouched. Blank pages keep full size. */
export async function autoTrimPdf(bytes: Uint8Array, padPt = 12, onProgress?: (p: number) => void): Promise<{ bytes: Uint8Array; trimmed: number }> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pdf = await loadPdfJs(bytes);
  let trimmed = 0;
  for (let i = 0; i < src.getPageCount(); i++) {
    const page = src.getPage(i);
    const { width, height } = page.getSize();
    const canvas = await renderPageToCanvas(pdf, i + 1, 1.0);
    const ctx = canvas.getContext('2d')!;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = img.data;
    let minX = canvas.width, minY = canvas.height, maxX = -1, maxY = -1;
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const o = (y * canvas.width + x) * 4;
        if (d[o] < 245 || d[o + 1] < 245 || d[o + 2] < 245) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX >= 0) {
      const sx = width / canvas.width;
      const sy = height / canvas.height;
      const x = Math.max(0, minX * sx - padPt);
      const w = Math.min(width - x, (maxX - minX + 1) * sx + padPt * 2);
      const top = Math.max(0, minY * sy - padPt);
      const h = Math.min(height - top, (maxY - minY + 1) * sy + padPt * 2);
      const y = height - top - h;
      if (w < width - 2 || h < height - 2) trimmed++;
      page.setCropBox(x, y, w, h);
      page.setMediaBox(x, y, w, h);
    }
    onProgress?.(Math.round(((i + 1) / src.getPageCount()) * 100));
  }
  return { bytes: await src.save({ useObjectStreams: true }), trimmed };
}
