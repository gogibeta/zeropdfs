import { PDFDocument, StandardFonts, rgb, degrees, PageSizes } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url';
import JSZip from 'jszip';
import { smartInvertRGBA } from './wasmAccel';
import { stripExt } from './sanitize';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export async function loadPdfJs(bytes: Uint8Array, password?: string) {
  const loadingTask = pdfjsLib.getDocument({ data: bytes.slice(), password });
  return loadingTask.promise;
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
  return canvas;
}

export async function extractAllPagesText(bytes: Uint8Array): Promise<string[]> {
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
    const bytes = new Uint8Array(await files[i].arrayBuffer());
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

export async function splitPdfToZip(bytes: Uint8Array, baseName: string, ranges?: number[][]): Promise<Blob> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const zip = new JSZip();
  const groups = ranges && ranges.length ? ranges : Array.from({ length: src.getPageCount() }, (_, i) => [i + 1]);
  for (let g = 0; g < groups.length; g++) {
    const out = await PDFDocument.create();
    const idxs = groups[g].map((n) => n - 1).filter((n) => n >= 0 && n < src.getPageCount());
    if (!idxs.length) continue;
    const copied = await out.copyPages(src, idxs);
    copied.forEach((p) => out.addPage(p));
    const saved = await out.save({ useObjectStreams: true });
    zip.file(`${stripExt(baseName)}_part_${String(g + 1).padStart(2, '0')}.pdf`, saved);
  }
  return zip.generateAsync({ type: 'blob' });
}

export async function splitPdfBySize(bytes: Uint8Array, maxBytes: number, baseName: string): Promise<{ zip: Blob; partCount: number }> {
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
      if (saved.byteLength <= maxBytes || end === start) {
        lastValidBytes = saved;
        end++;
        if (saved.byteLength > maxBytes) break;
      } else {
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
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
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
  const out = await PDFDocument.create();
  for (let i = 0; i < total; i++) {
    const [p1, p2] = await out.copyPages(src, [i, i]);
    const { width, height } = p1.getSize();
    if (mode === 'slice-vertical') {
      p1.setCropBox(0, 0, width / 2, height);
      p1.setMediaBox(0, 0, width / 2, height);
      p2.setCropBox(width / 2, 0, width / 2, height);
      p2.setMediaBox(width / 2, 0, width / 2, height);
    } else {
      p1.setCropBox(0, height / 2, width, height / 2);
      p1.setMediaBox(0, height / 2, width, height / 2);
      p2.setCropBox(0, 0, width, height / 2);
      p2.setMediaBox(0, 0, width, height / 2);
    }
    out.addPage(p1);
    out.addPage(p2);
  }
  return out.save({ useObjectStreams: true });
}

export async function splitByTextOrBookmarks(
  bytes: Uint8Array,
  baseName: string,
  mode: 'text' | 'bookmarks',
  phrase = ''
): Promise<{ zip: Blob; partCount: number }> {
  const pdf = await loadPdfJs(bytes);
  const splitStarts = new Set<number>([1]);
  if (mode === 'bookmarks') {
    const outline = await pdf.getOutline();
    if (outline) {
      for (const item of outline) {
        try {
          const dest = typeof item.dest === 'string' ? await pdf.getDestination(item.dest) : item.dest;
          if (dest && dest[0]) {
            const pageIndex = await pdf.getPageIndex(dest[0]);
            splitStarts.add(pageIndex + 1);
          }
        } catch {
          // ignore unresolvable bookmark
        }
      }
    }
  } else if (phrase.trim()) {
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
    const to = i + 1 < sorted.length ? sorted[i + 1] - 1 : pdf.numPages;
    if (from <= to) ranges.push(Array.from({ length: to - from + 1 }, (_, k) => from + k));
  }
  return { zip: await splitPdfToZip(bytes, baseName, ranges), partCount: ranges.length };
}

export async function compressPdf(
  bytes: Uint8Array,
  options: { quality: number; scale: number; grayscale?: boolean; targetKB?: number },
  onProgress?: (p: number) => void
): Promise<Uint8Array> {
  // First try lossless structural optimization
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  doc.setTitle('');
  doc.setAuthor('');
  doc.setSubject('');
  doc.setKeywords([]);
  doc.setProducer('ZeroPDF');
  doc.setCreator('ZeroPDF');
  const lossless = await doc.save({ useObjectStreams: true, addDefaultPage: false });

  const renderAt = async (scale: number, quality: number, grayscale: boolean): Promise<Uint8Array> => {
    const pdf = await loadPdfJs(bytes);
    const out = await PDFDocument.create();
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const origVp = page.getViewport({ scale: 1 });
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
      const p = out.addPage([origVp.width, origVp.height]);
      p.drawImage(img, { x: 0, y: 0, width: origVp.width, height: origVp.height });
      onProgress?.(Math.round((i / pdf.numPages) * 100));
    }
    return out.save({ useObjectStreams: true });
  };

  if (options.targetKB && options.targetKB > 0) {
    const targetBytes = options.targetKB * 1024;
    if (lossless.byteLength <= targetBytes) return lossless;
    const presets: Array<[number, number, boolean]> = [
      [1.35, 0.78, false],
      [1.15, 0.65, false],
      [1.0, 0.52, false],
      [0.85, 0.42, false],
      [0.72, 0.34, true],
      [0.6, 0.25, true],
    ];
    let best = lossless;
    for (const [sc, q, gs] of presets) {
      const res = await renderAt(sc, q, gs);
      if (res.byteLength < best.byteLength) best = res;
      if (res.byteLength <= targetBytes) return res;
    }
    return best;
  }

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
  const sel = pages1Based && pages1Based.length ? new Set(pages1Based) : null;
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
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  if (opts.preset && opts.preset !== 'keep') {
    const [tw, th] = opts.preset === 'a4' ? PageSizes.A4 : PageSizes.Letter;
    const out = await PDFDocument.create();
    const embedded = await out.embedPdf(src, src.getPageIndices());
    for (const ep of embedded) {
      const page = out.addPage([tw, th]);
      const scale = Math.min((tw - opts.marginLeft - opts.marginRight) / ep.width, (th - opts.marginTop - opts.marginBottom) / ep.height);
      const dw = ep.width * scale;
      const dh = ep.height * scale;
      page.drawPage(ep, { x: (tw - dw) / 2, y: (th - dh) / 2, width: dw, height: dh });
    }
    return out.save({ useObjectStreams: true });
  }
  src.getPages().forEach((p) => {
    const { width, height } = p.getSize();
    const x = Math.min(width - 20, Math.max(0, opts.marginLeft));
    const y = Math.min(height - 20, Math.max(0, opts.marginBottom));
    const w = Math.max(20, width - opts.marginLeft - opts.marginRight);
    const h = Math.max(20, height - opts.marginTop - opts.marginBottom);
    p.setCropBox(x, y, w, h);
    p.setMediaBox(x, y, w, h);
  });
  return src.save({ useObjectStreams: true });
}

export async function nUpPdf(bytes: Uint8Array, pagesPerSheet: 2 | 4 | 6 | 9 | 16, landscape = true): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const embedded = await out.embedPdf(src, src.getPageIndices());
  const gridMap: Record<number, [number, number]> = { 2: [2, 1], 4: [2, 2], 6: [3, 2], 9: [3, 3], 16: [4, 4] };
  const [cols, rows] = gridMap[pagesPerSheet];
  const [pw, ph] = landscape ? [PageSizes.A4[1], PageSizes.A4[0]] : PageSizes.A4;
  const margin = 18;
  const cellW = (pw - margin * 2) / cols;
  const cellH = (ph - margin * 2) / rows;
  for (let i = 0; i < embedded.length; i += pagesPerSheet) {
    const sheet = out.addPage([pw, ph]);
    for (let j = 0; j < pagesPerSheet && i + j < embedded.length; j++) {
      const ep = embedded[i + j];
      const c = j % cols;
      const r = Math.floor(j / cols);
      const scale = Math.min((cellW - 8) / ep.width, (cellH - 8) / ep.height);
      const dw = ep.width * scale;
      const dh = ep.height * scale;
      const x = margin + c * cellW + (cellW - dw) / 2;
      const y = ph - margin - (r + 1) * cellH + (cellH - dh) / 2;
      sheet.drawPage(ep, { x, y, width: dw, height: dh });
      sheet.drawRectangle({ x: margin + c * cellW + 2, y: ph - margin - (r + 1) * cellH + 2, width: cellW - 4, height: cellH - 4, borderColor: rgb(0.85, 0.85, 0.85), borderWidth: 0.5 });
    }
  }
  return out.save({ useObjectStreams: true });
}

export async function flipPdf(bytes: Uint8Array, direction: 'horizontal' | 'vertical' | 'both'): Promise<Uint8Array> {
  const pdf = await loadPdfJs(bytes);
  const out = await PDFDocument.create();
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    const srcCanvas = await renderPageToCanvas(pdf, i, 2);
    const dst = document.createElement('canvas');
    dst.width = srcCanvas.width;
    dst.height = srcCanvas.height;
    const ctx = dst.getContext('2d')!;
    ctx.translate(direction !== 'vertical' ? dst.width : 0, direction !== 'horizontal' ? dst.height : 0);
    ctx.scale(direction !== 'vertical' ? -1 : 1, direction !== 'horizontal' ? -1 : 1);
    ctx.drawImage(srcCanvas, 0, 0);
    const jpg = Uint8Array.from(atob(dst.toDataURL('image/jpeg', 0.92).split(',')[1]), (c) => c.charCodeAt(0));
    const img = await out.embedJpg(jpg);
    const p = out.addPage([vp.width, vp.height]);
    p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
  }
  return out.save({ useObjectStreams: true });
}

export async function alternateMixPdfs(files: File[], reverseSecond = false): Promise<Uint8Array> {
  const docs = await Promise.all(files.map(async (f) => PDFDocument.load(new Uint8Array(await f.arrayBuffer()), { ignoreEncryption: true })));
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
    const { width, height } = page.getSize();
    const tw = font.widthOfTextAtSize(opts.text, opts.fontSize);
    page.drawText(opts.text, {
      x: Math.max(20, (width - tw * 0.7) / 2),
      y: height / 2,
      size: opts.fontSize,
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
    const { width, height } = page.getSize();
    const margin = 28;
    const draw = (txt: string, x: number, y: number, align: 'left' | 'center' | 'right') => {
      if (!txt) return;
      const w = font.widthOfTextAtSize(txt, size);
      const ax = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      page.drawText(txt, { x: ax, y, size, font, color: rgb(0.2, 0.2, 0.2) });
    };
    draw(sub(opts.headerLeft, idx), margin, height - 22, 'left');
    draw(sub(opts.headerCenter, idx), width / 2, height - 22, 'center');
    draw(sub(opts.headerRight, idx), width - margin, height - 22, 'right');
    draw(sub(opts.footerLeft, idx), margin, 16, 'left');
    draw(sub(opts.footerCenter, idx), width / 2, 16, 'center');
    draw(sub(opts.footerRight, idx), width - margin, 16, 'right');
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
    const { width, height } = page.getSize();
    const w = font.widthOfTextAtSize(label, 10);
    const x = opts.position === 'bottom-left' ? 24 : width - w - 24;
    const y = opts.position === 'top-right' ? height - 22 : 16;
    page.drawText(label, { x, y, size: 10, font, color: rgb(0.1, 0.1, 0.1) });
  });
  return doc.save({ useObjectStreams: true });
}

export async function flattenPdf(bytes: Uint8Array, rasterizeAll = false): Promise<Uint8Array> {
  if (rasterizeAll) {
    return compressPdf(bytes, { quality: 0.92, scale: 2.0 });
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
    const canvas = await renderPageToCanvas(pdf, i, 1.8);
    const ctx = canvas.getContext('2d')!;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    smartInvertRGBA(imgData.data, mode);
    ctx.putImageData(imgData, 0, 0);
    const jpg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.9).split(',')[1]), (c) => c.charCodeAt(0));
    const img = await out.embedJpg(jpg);
    const p = out.addPage([vp.width, vp.height]);
    p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
    onProgress?.(Math.round((i / pdf.numPages) * 100));
  }
  return out.save({ useObjectStreams: true });
}

export interface RedactBox {
  page: number; // 1-based
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
}

/** True destructive redaction: rasterizes affected pages with solid black boxes so underlying text/vectors are permanently destroyed */
export async function applyDestructiveRedaction(bytes: Uint8Array, boxes: RedactBox[]): Promise<Uint8Array> {
  // Only pages carrying a redaction box are re-rendered to an image (that is
  // what makes the redaction destructive — the text under the box is gone).
  // All other pages are copied vectorially, so the output stays close to the
  // original size. The old version rasterized EVERY page, which is why a
  // 2.75 MB file came back at 5.91 MB after one redaction.
  const pdf = await loadPdfJs(bytes);
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const boxedPages = new Set(boxes.map((b) => b.page));
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    if (!boxedPages.has(i)) {
      const [copied] = await out.copyPages(src, [i - 1]);
      out.addPage(copied);
      continue;
    }
    const canvas = await renderPageToCanvas(pdf, i, 2.0);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#000000';
    for (const b of boxes.filter((x) => x.page === i)) {
      ctx.fillRect(b.xPct * canvas.width, b.yPct * canvas.height, b.wPct * canvas.width, b.hPct * canvas.height);
    }
    const jpg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]), (c) => c.charCodeAt(0));
    const img = await out.embedJpg(jpg);
    const p = out.addPage([vp.width, vp.height]);
    p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
  }
  return out.save({ useObjectStreams: true });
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
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    const tc = await page.getTextContent();
    for (const item of tc.items as Array<{ str?: string; transform?: number[]; width?: number; height?: number }>) {
      if (!item.str) continue;
      for (const pat of patterns) {
        pat.regex.lastIndex = 0;
        const m = item.str.match(pat.regex);
        if (m) {
          m.forEach((v) => findings.push({ page: i, type: pat.label, value: v }));
          if (item.transform) {
            const x = item.transform[4];
            const y = item.transform[5];
            const w = Math.max(40, item.width || 60);
            const h = Math.max(12, Math.abs(item.transform[3]) || 14);
            boxes.push({
              page: i,
              xPct: Math.max(0, (x - 2) / vp.width),
              yPct: Math.max(0, (vp.height - y - h - 2) / vp.height),
              wPct: Math.min(1, (w + 4) / vp.width),
              hPct: Math.min(1, (h + 6) / vp.height),
            });
          }
        }
      }
    }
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
    // Fallback: slice from %PDF- header & re-render via pdf.js
    const raw = new TextDecoder('latin1').decode(bytes);
    const idx = raw.indexOf('%PDF-');
    const sliced = idx > 0 ? bytes.slice(idx) : bytes;
    const pdf = await loadPdfJs(sliced);
    const out = await PDFDocument.create();
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const vp = page.getViewport({ scale: 1 });
      const canvas = await renderPageToCanvas(pdf, i, 2.0);
      const jpg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]), (c) => c.charCodeAt(0));
      const img = await out.embedJpg(jpg);
      const p = out.addPage([vp.width, vp.height]);
      p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
    }
    return { bytes: await out.save({ useObjectStreams: true }), strategy: 'Deep Stream Recovery & Raster Reconstruction (pdf.js)' };
  }
}
