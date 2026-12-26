import { PDFDocument, StandardFonts, rgb, degrees, PageSizes, PDFName, PDFArray } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import JSZip from 'jszip';
import { smartInvertRGBA } from './wasmAccel';
import { stripExt } from './sanitize';
import { qpdfRewrite, ensureDecrypted, compressPdfLossless } from './qpdfDecrypt';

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
  // Fast off-thread PDFium WASM worker (~2x faster on large documents); falls back to pdf.js seamlessly
  try {
    const { extractAllPagesTextWithPdfium } = await import('./pdfiumEngine');
    const pdfiumPages = await extractAllPagesTextWithPdfium(bytes);
    if (pdfiumPages && pdfiumPages.length > 0) return pdfiumPages;
  } catch {
    // Non-fatal fallback to pdf.js
  }
  const pdf = await loadPdfJs(bytes);
  try {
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
  } finally {
    try { await pdf.loadingTask.destroy(); } catch { /* ignore */ }
  }
}

export async function mergePdfs(files: File[], onProgress?: (p: number) => void): Promise<Uint8Array> {
  if (!files || files.length === 0) throw new Error('Select at least one PDF file to merge.');
  const merged = await PDFDocument.create();
  for (let i = 0; i < files.length; i++) {
    const bytes = await ensureDecrypted(new Uint8Array(await files[i].arrayBuffer()));
    const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const copied = await merged.copyPages(src, src.getPageIndices());
    copied.forEach((p) => merged.addPage(p));
    onProgress?.(Math.round(((i + 1) / files.length) * 100));
  }
  if (merged.getPageCount() === 0) throw new Error('Input PDFs contain no pages to merge.');
  return merged.save({ useObjectStreams: true, addDefaultPage: false });
}

export async function extractOrDeletePages(
  bytes: Uint8Array,
  selected1Based: number[],
  mode: 'extract' | 'delete'
): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
  if (total === 0) throw new Error('Cannot process a 0-page PDF.');
  for (const n of selected1Based) {
    if (!Number.isSafeInteger(n) || n < 1 || n > total) {
      throw new Error(`Invalid page number ${n} (valid 1-based range: 1–${total}).`);
    }
  }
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
  return out.save({ useObjectStreams: true, addDefaultPage: false });
}

export async function splitPdfToZip(bytes: Uint8Array, baseName: string, ranges?: number[][]): Promise<Blob> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
  if (total === 0) throw new Error('Cannot split a 0-page PDF.');
  const zip = new JSZip();
  const groups = ranges && ranges.length ? ranges : Array.from({ length: total }, (_, i) => [i + 1]);
  let written = 0;
  for (let g = 0; g < groups.length; g++) {
    const grp = groups[g];
    if (!grp.length) continue;
    for (const n of grp) {
      if (!Number.isSafeInteger(n) || n < 1 || n > total) {
        throw new Error(`Invalid page number ${n} in split group ${g + 1} (valid 1-based range: 1–${total}).`);
      }
    }
    const out = await PDFDocument.create();
    const copied = await out.copyPages(src, grp.map((n) => n - 1));
    copied.forEach((p) => out.addPage(p));
    const saved = await out.save({ useObjectStreams: true, addDefaultPage: false });
    written++;
    zip.file(`${stripExt(baseName)}_part_${String(written).padStart(2, '0')}.pdf`, saved);
  }
  if (written === 0) throw new Error('No valid pages matched the requested split ranges.');
  return zip.generateAsync({ type: 'blob' });
}

export async function splitPdfBySize(
  bytes: Uint8Array,
  maxBytes: number,
  baseName: string,
): Promise<{ zip: Blob; partCount: number; oversizedPages: number[]; maxPartBytes: number }> {
  if (!Number.isFinite(maxBytes) || maxBytes <= 0) {
    throw new Error('Maximum part size must be a positive number of bytes.');
  }
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
  if (total === 0) throw new Error('Cannot split a 0-page PDF by size.');
  const zip = new JSZip();
  const oversizedPages: number[] = [];
  let maxPartBytes = 0;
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
        if (saved.byteLength > maxBytes) {
          oversizedPages.push(start + 1);
          break;
        }
      } else {
        break;
      }
    }
    if (lastValidBytes) {
      if (lastValidBytes.byteLength > maxPartBytes) maxPartBytes = lastValidBytes.byteLength;
      zip.file(`${stripExt(baseName)}_part_${String(part).padStart(2, '0')}.pdf`, lastValidBytes);
      part++;
    }
    start = end;
  }
  return { zip: await zip.generateAsync({ type: 'blob' }), partCount: part - 1, oversizedPages, maxPartBytes };
}

export async function splitPdfInHalf(bytes: Uint8Array, mode: 'document' | 'slice-vertical' | 'slice-horizontal'): Promise<Uint8Array | Blob> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
  if (total === 0) throw new Error('Cannot split a 0-page PDF.');
  if (mode === 'document') {
    const mid = Math.ceil(total / 2);
    const zip = new JSZip();
    for (const [label, from, to] of [['first_half', 0, mid], ['second_half', mid, total]] as const) {
      if (from >= to) continue;
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, Array.from({ length: to - from }, (_, i) => from + i));
      copied.forEach((p) => out.addPage(p));
      zip.file(`${label}.pdf`, await out.save({ useObjectStreams: true, addDefaultPage: false }));
    }
    return zip.generateAsync({ type: 'blob' });
  }
  const out = await PDFDocument.create();
  for (let i = 0; i < total; i++) {
    const [p1, p2] = await out.copyPages(src, [i, i]);
    const crop = p1.getCropBox();
    const rot = ((p1.getRotation().angle % 360) + 360) % 360;
    const swapped = rot === 90 || rot === 270;
    const cutPdfX = (mode === 'slice-vertical') !== swapped;
    let box1: [number, number, number, number];
    let box2: [number, number, number, number];
    if (cutPdfX) {
      const hw = crop.width / 2;
      const lowX: [number, number, number, number] = [crop.x, crop.y, hw, crop.height];
      const highX: [number, number, number, number] = [crop.x + hw, crop.y, hw, crop.height];
      const reverseOrder = rot === 180 || rot === 270;
      box1 = reverseOrder ? highX : lowX;
      box2 = reverseOrder ? lowX : highX;
    } else {
      const hh = crop.height / 2;
      const lowY: [number, number, number, number] = [crop.x, crop.y, crop.width, hh];
      const highY: [number, number, number, number] = [crop.x, crop.y + hh, crop.width, hh];
      const highFirst = rot === 0 || rot === 270;
      box1 = highFirst ? highY : lowY;
      box2 = highFirst ? lowY : highY;
    }
    p1.setCropBox(...box1);
    p1.setMediaBox(...box1);
    p2.setCropBox(...box2);
    p2.setMediaBox(...box2);
    out.addPage(p1);
    out.addPage(p2);
  }
  return out.save({ useObjectStreams: true, addDefaultPage: false });
}

export async function splitByTextOrBookmarks(
  bytes: Uint8Array,
  baseName: string,
  mode: 'text' | 'bookmarks',
  phrase = ''
): Promise<{ zip: Blob; partCount: number }> {
  const pdf = await loadPdfJs(bytes);
  let ranges: number[][] = [];
  try {
    if (pdf.numPages === 0) throw new Error('Cannot split a 0-page PDF.');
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
    for (let i = 0; i < sorted.length; i++) {
      const from = sorted[i];
      const to = i + 1 < sorted.length ? sorted[i + 1] - 1 : pdf.numPages;
      if (from <= to) ranges.push(Array.from({ length: to - from + 1 }, (_, k) => from + k));
    }
  } finally {
    try { await pdf.loadingTask.destroy(); } catch { /* ignore */ }
  }
  return { zip: await splitPdfToZip(bytes, baseName, ranges), partCount: ranges.length };
}

export async function compressPdf(
  bytes: Uint8Array,
  options: { quality: number; scale: number; grayscale?: boolean; targetKB?: number; requireGrayscaleRaster?: boolean },
  onProgress?: (p: number) => void
): Promise<Uint8Array> {
  if (options.requireGrayscaleRaster && (!options.grayscale || (options.targetKB ?? 0) > 0)) {
    throw new Error('Grayscale image conversion requires manual mode.');
  }
  // First try lossless structural optimization
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  if (doc.getPageCount() === 0) throw new Error('Cannot compress a 0-page PDF.');
  doc.setTitle('');
  doc.setAuthor('');
  doc.setSubject('');
  doc.setKeywords([]);
  doc.setProducer('ZeroPDF');
  doc.setCreator('ZeroPDF');
  let lossless = await doc.save({ useObjectStreams: true, addDefaultPage: false });
  // qpdf structural compression (batch 64): recompress streams + object
  // streams, image data untouched. Often beats the pdf-lib re-save; take
  // whichever lossless candidate is smaller before any raster fallback.
  const qpdfLossless = await compressPdfLossless(lossless);
  if (qpdfLossless && qpdfLossless.byteLength < lossless.byteLength) lossless = qpdfLossless;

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
  return options.requireGrayscaleRaster || raster.byteLength < lossless.byteLength ? raster : lossless;
}

export async function analyzePdfSize(bytes: Uint8Array) {
  const pdf = await loadPdfJs(bytes);
  try {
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
      avgBytesPerPage: pdf.numPages > 0 ? Math.round(bytes.byteLength / pdf.numPages) : 0,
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
  } finally {
    try { await pdf.loadingTask.destroy(); } catch { /* ignore */ }
  }
}

export async function rotatePdf(bytes: Uint8Array, angle: 90 | 180 | 270, pages1Based?: number[]): Promise<Uint8Array> {
  if (![90, 180, 270].includes(angle)) throw new Error('Rotation angle must be 90, 180, or 270 degrees.');
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = doc.getPageCount();
  if (total === 0) throw new Error('Cannot rotate a 0-page PDF.');
  let sel: Set<number> | null = null;
  if (pages1Based !== undefined) {
    if (!pages1Based.length) throw new Error('Select at least one page to rotate.');
    for (const n of pages1Based) {
      if (!Number.isSafeInteger(n) || n < 1 || n > total) {
        throw new Error(`Invalid page number ${n} (valid 1-based range: 1–${total}).`);
      }
    }
    sel = new Set(pages1Based);
  }
  doc.getPages().forEach((page, idx) => {
    if (!sel || sel.has(idx + 1)) {
      const cur = page.getRotation().angle;
      page.setRotation(degrees((((cur + angle) % 360) + 360) % 360));
    }
  });
  return doc.save({ useObjectStreams: true, addDefaultPage: false });
}

export async function organizePdf(bytes: Uint8Array, order: Array<{ index: number; rotation: number }>): Promise<Uint8Array> {
  if (!order || order.length === 0) throw new Error('Select at least one page for the organized PDF.');
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
  const out = await PDFDocument.create();
  for (const item of order) {
    if (!Number.isInteger(item.index) || item.index >= total) {
      throw new Error(`Invalid page index ${item.index} (document has ${total} pages).`);
    }
    if (!Number.isFinite(item.rotation)) throw new Error('Page rotation must be a finite number.');
    if (item.index < 0) {
      const sz = total ? src.getPage(0).getSize() : { width: 595.28, height: 841.89 };
      out.addPage([sz.width, sz.height]);
      continue;
    }
    const [copied] = await out.copyPages(src, [item.index]);
    if (item.rotation) {
      const normAngle = (((copied.getRotation().angle + item.rotation) % 360) + 360) % 360;
      copied.setRotation(degrees(normAngle));
    }
    out.addPage(copied);
  }
  return out.save({ useObjectStreams: true, addDefaultPage: false });
}

export async function cropOrResizePdf(
  bytes: Uint8Array,
  opts: { marginTop: number; marginRight: number; marginBottom: number; marginLeft: number; preset?: 'keep' | 'a4' | 'letter' }
): Promise<Uint8Array> {
  const { marginTop, marginRight, marginBottom, marginLeft } = opts;
  for (const [name, val] of [
    ['marginTop', marginTop],
    ['marginRight', marginRight],
    ['marginBottom', marginBottom],
    ['marginLeft', marginLeft],
  ] as const) {
    if (!Number.isFinite(val) || val < 0) {
      throw new Error(`Invalid ${name}: must be a finite non-negative number in points.`);
    }
  }
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const srcPages = src.getPages();
  if (srcPages.length === 0) throw new Error('Cannot crop or resize a 0-page PDF.');
  const MIN_DIM = 20;
  if (opts.preset && opts.preset !== 'keep') {
    const [tw, th] = opts.preset === 'a4' ? PageSizes.A4 : PageSizes.Letter;
    const availW = tw - marginLeft - marginRight;
    const availH = th - marginTop - marginBottom;
    if (availW < MIN_DIM || availH < MIN_DIM) {
      throw new Error(`Margins exceed target ${opts.preset.toUpperCase()} dimensions (minimum remaining ${MIN_DIM}x${MIN_DIM} pt).`);
    }
    const out = await PDFDocument.create();
    for (let i = 0; i < srcPages.length; i++) {
      const sp = srcPages[i];
      const crop = sp.getCropBox();
      if (!Number.isFinite(crop.width) || !Number.isFinite(crop.height) || crop.width <= 0 || crop.height <= 0) {
        throw new Error(`Page ${i + 1} has non-positive CropBox dimensions.`);
      }
      // Embed clipped strictly to the source page's visible CropBox (visual clipping, not destructive redaction)
      const ep = await out.embedPage(sp, {
        left: crop.x,
        bottom: crop.y,
        right: crop.x + crop.width,
        top: crop.y + crop.height,
      });
      const rot = (((sp.getRotation().angle || 0) % 360) + 360) % 360;
      const visW = rot === 90 || rot === 270 ? ep.height : ep.width;
      const visH = rot === 90 || rot === 270 ? ep.width : ep.height;
      const scale = Math.min(availW / visW, availH / visH);
      const dw = ep.width * scale;
      const dh = ep.height * scale;
      const bx = marginLeft + (availW - visW * scale) / 2;
      const by = marginBottom + (availH - visH * scale) / 2;
      let x = bx, y = by, ccw = 0;
      if (rot === 90) { x = bx; y = by + dw; ccw = -90; }
      else if (rot === 180) { x = bx + dw; y = by + dh; ccw = 180; }
      else if (rot === 270) { x = bx + dh; y = by; ccw = 90; }
      const page = out.addPage([tw, th]);
      page.drawPage(ep, { x, y, width: dw, height: dh, rotate: degrees(ccw) });
    }
    return out.save({ useObjectStreams: true, addDefaultPage: false });
  }
  srcPages.forEach((p, idx) => {
    const crop = p.getCropBox();
    const rot = ((p.getRotation().angle % 360) + 360) % 360;
    let pdfLeft = marginLeft, pdfRight = marginRight, pdfBottom = marginBottom, pdfTop = marginTop;
    if (rot === 90) { pdfLeft = marginTop; pdfRight = marginBottom; pdfBottom = marginLeft; pdfTop = marginRight; }
    else if (rot === 180) { pdfLeft = marginRight; pdfRight = marginLeft; pdfBottom = marginTop; pdfTop = marginBottom; }
    else if (rot === 270) { pdfLeft = marginBottom; pdfRight = marginTop; pdfBottom = marginRight; pdfTop = marginLeft; }
    const w = crop.width - pdfLeft - pdfRight;
    const h = crop.height - pdfTop - pdfBottom;
    if (w < MIN_DIM || h < MIN_DIM) {
      throw new Error(`Margins exceed visible CropBox on page ${idx + 1} (minimum remaining ${MIN_DIM}x${MIN_DIM} pt).`);
    }
    const x = crop.x + pdfLeft;
    const y = crop.y + pdfBottom;
    p.setCropBox(x, y, w, h);
    p.setMediaBox(x, y, w, h);
  });
  return src.save({ useObjectStreams: true, addDefaultPage: false });
}

export async function nUpPdf(bytes: Uint8Array, pagesPerSheet: 2 | 4 | 6 | 9 | 16, landscape = true): Promise<Uint8Array> {
  const gridMap: Record<number, [number, number]> = { 2: [2, 1], 4: [2, 2], 6: [3, 2], 9: [3, 3], 16: [4, 4] };
  const grid = gridMap[pagesPerSheet];
  if (!grid) throw new Error('pagesPerSheet must be one of 2, 4, 6, 9, or 16.');
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const srcPages = src.getPages();
  if (srcPages.length === 0) throw new Error('Cannot create N-up layout from a 0-page PDF.');
  const out = await PDFDocument.create();
  const embedded: Array<{ ep: Awaited<ReturnType<PDFDocument['embedPage']>>; rot: number }> = [];
  for (let i = 0; i < srcPages.length; i++) {
    const sp = srcPages[i];
    const crop = sp.getCropBox();
    if (!Number.isFinite(crop.width) || !Number.isFinite(crop.height) || crop.width <= 0 || crop.height <= 0) {
      throw new Error(`Page ${i + 1} has non-positive CropBox dimensions.`);
    }
    const ep = await out.embedPage(sp, {
      left: crop.x,
      bottom: crop.y,
      right: crop.x + crop.width,
      top: crop.y + crop.height,
    });
    const rot = (((sp.getRotation().angle || 0) % 360) + 360) % 360;
    embedded.push({ ep, rot });
  }
  const [cols, rows] = grid;
  const [pw, ph] = landscape ? [PageSizes.A4[1], PageSizes.A4[0]] : PageSizes.A4;
  const margin = 18;
  const cellW = (pw - margin * 2) / cols;
  const cellH = (ph - margin * 2) / rows;
  for (let i = 0; i < embedded.length; i += pagesPerSheet) {
    const sheet = out.addPage([pw, ph]);
    for (let j = 0; j < pagesPerSheet && i + j < embedded.length; j++) {
      const { ep, rot } = embedded[i + j];
      const c = j % cols;
      const r = Math.floor(j / cols);
      const visW = rot === 90 || rot === 270 ? ep.height : ep.width;
      const visH = rot === 90 || rot === 270 ? ep.width : ep.height;
      const scale = Math.min((cellW - 8) / visW, (cellH - 8) / visH);
      const dw = ep.width * scale;
      const dh = ep.height * scale;
      const cellX = margin + c * cellW;
      const cellY = ph - margin - (r + 1) * cellH;
      const bx = cellX + (cellW - visW * scale) / 2;
      const by = cellY + (cellH - visH * scale) / 2;
      let x = bx, y = by, ccw = 0;
      if (rot === 90) { x = bx; y = by + dw; ccw = -90; }
      else if (rot === 180) { x = bx + dw; y = by + dh; ccw = 180; }
      else if (rot === 270) { x = bx + dh; y = by; ccw = 90; }
      sheet.drawPage(ep, { x, y, width: dw, height: dh, rotate: degrees(ccw) });
      sheet.drawRectangle({ x: cellX + 2, y: cellY + 2, width: cellW - 4, height: cellH - 4, borderColor: rgb(0.85, 0.85, 0.85), borderWidth: 0.5 });
    }
  }
  return out.save({ useObjectStreams: true, addDefaultPage: false });
}

export async function flipPdf(bytes: Uint8Array, direction: 'horizontal' | 'vertical' | 'both'): Promise<Uint8Array> {
  // Structural flip: wrap each page's content stream in a mirror matrix.
  // Lossless — text, vectors and images keep original quality (the old
  // version re-rendered every page to JPEG). Annotations are dropped
  // because their rectangles would no longer sit over the flipped content.
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  if (doc.getPageCount() === 0) throw new Error('Cannot flip a 0-page PDF.');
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
  return doc.save({ useObjectStreams: true, addDefaultPage: false });
}

export async function alternateMixPdfs(files: File[], reverseSecond = false): Promise<Uint8Array> {
  if (!files || files.length === 0) throw new Error('Select at least one PDF file to mix.');
  const docs = await Promise.all(files.map(async (f) => PDFDocument.load(await ensureDecrypted(new Uint8Array(await f.arrayBuffer())), { ignoreEncryption: true })));
  const maxPages = docs.reduce((m, d) => Math.max(m, d.getPageCount()), 0);
  if (maxPages === 0) throw new Error('Input PDFs contain no pages to mix.');
  const out = await PDFDocument.create();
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
  return out.save({ useObjectStreams: true, addDefaultPage: false });
}

export async function addWatermark(
  bytes: Uint8Array,
  opts: { text: string; opacity: number; fontSize: number; angle: number; colorHex: string }
): Promise<Uint8Array> {
  const wmText = (opts.text || '').trim();
  if (!wmText) throw new Error('Watermark text cannot be empty.');
  if (!Number.isFinite(opts.fontSize) || opts.fontSize <= 0 || opts.fontSize > 500) {
    throw new Error('Watermark font size must be between 1 and 500 pt.');
  }
  if (!Number.isFinite(opts.opacity) || opts.opacity < 0 || opts.opacity > 1) {
    throw new Error('Watermark opacity must be between 0 and 1.');
  }
  if (!Number.isFinite(opts.angle)) {
    throw new Error('Watermark angle must be a finite number.');
  }
  const hexRaw = (opts.colorHex || '').trim().replace(/^#/, '');
  const hex6 = /^[0-9a-f]{3}$/i.test(hexRaw)
    ? hexRaw.split('').map((c) => c + c).join('')
    : /^[0-9a-f]{6}$/i.test(hexRaw) ? hexRaw : null;
  if (!hex6) throw new Error('Watermark colorHex must be #RGB or #RRGGBB.');
  const r = parseInt(hex6.slice(0, 2), 16) / 255;
  const g = parseInt(hex6.slice(2, 4), 16) / 255;
  const b = parseInt(hex6.slice(4, 6), 16) / 255;
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  for (const page of doc.getPages()) {
    const crop = page.getCropBox();
    if (!Number.isFinite(crop.width) || !Number.isFinite(crop.height) || crop.width < 12 || crop.height < 12) {
      throw new Error('Page crop box is too small to fit a watermark without clipping.');
    }
    const pageRot = (((page.getRotation().angle || 0) % 360) + 360) % 360;
    const drawAngle = opts.angle + pageRot;
    const angleRad = (drawAngle * Math.PI) / 180;
    const cosA = Math.cos(angleRad);
    const sinA = Math.sin(angleRad);
    const twFull = font.widthOfTextAtSize(wmText, opts.fontSize);
    const thFull = font.heightAtSize(opts.fontSize, { descender: true });
    const rotW = Math.max(1e-6, twFull * Math.abs(cosA) + thFull * Math.abs(sinA));
    const rotH = Math.max(1e-6, twFull * Math.abs(sinA) + thFull * Math.abs(cosA));
    const padX = Math.min(20, crop.width * 0.1);
    const padY = Math.min(20, crop.height * 0.1);
    const availW = crop.width - padX * 2;
    const availH = crop.height - padY * 2;
    const scale = Math.min(1, availW / rotW, availH / rotH);
    const size = opts.fontSize * scale;
    if (!Number.isFinite(size) || size < 1) {
      throw new Error('Page crop box is too small to fit this watermark text without clipping.');
    }
    const tw = font.widthOfTextAtSize(wmText, size);
    const th = font.heightAtSize(size, { descender: true });
    const cx = crop.x + crop.width / 2;
    const cy = crop.y + crop.height / 2;
    const offX = (tw / 2) * cosA - (th / 2) * sinA;
    const offY = (tw / 2) * sinA + (th / 2) * cosA;
    page.drawText(wmText, {
      x: cx - offX,
      y: cy - offY,
      size,
      font,
      color: rgb(r, g, b),
      opacity: opts.opacity,
      rotate: degrees(drawAngle),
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
  const reqSize = opts.fontSize === undefined ? 10 : opts.fontSize;
  if (!Number.isFinite(reqSize) || reqSize < 4 || reqSize > 144) {
    throw new Error('Header/footer fontSize must be a finite number between 4 and 144 pt.');
  }
  const start = opts.startNum ?? 1;
  if (!Number.isSafeInteger(start)) {
    throw new Error('Header/footer startNum must be a safe integer.');
  }
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pages = doc.getPages();
  const total = pages.length;
  if (total === 0) throw new Error('Cannot add headers or page numbers to a 0-page PDF.');
  if (!Number.isSafeInteger(start + total - 1)) {
    throw new Error('Page numbering range exceeds JavaScript safe integer limit.');
  }
  const WINANSI_EXTRA = new Set([0x20AC,0x201A,0x0192,0x201E,0x2026,0x2020,0x2021,0x02C6,0x2030,0x0160,0x2039,0x0152,0x017D,0x2018,0x2019,0x201C,0x201D,0x2022,0x2013,0x2014,0x02DC,0x2122,0x0161,0x203A,0x0153,0x017E,0x0178]);
  const checkWinAnsi = (label: string, text: string) => {
    for (const ch of text) {
      const cp = ch.codePointAt(0)!;
      if (!((cp >= 0x20 && cp <= 0x7e) || (cp >= 0xa0 && cp <= 0xff) || WINANSI_EXTRA.has(cp))) {
        throw new Error(`${label} contains unsupported non-WinAnsi character "${ch}" (U+${cp.toString(16).toUpperCase().padStart(4, '0')}).`);
      }
    }
  };
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const dateStr = new Date().toLocaleDateString('en-US');
  const sub = (tpl: string | undefined, idx: number) =>
    (tpl || '').replace(/\{page\}/g, String(start + idx)).replace(/\{total\}/g, String(total)).replace(/\{date\}/g, dateStr);
  const MIN_FONT = 6;
  const MIN_GAP = 6;

  pages.forEach((page, idx) => {
    const crop = page.getCropBox();
    if (!Number.isFinite(crop.width) || !Number.isFinite(crop.height) || crop.width <= 0 || crop.height <= 0) {
      throw new Error(`Page ${idx + 1} has non-positive CropBox dimensions.`);
    }
    const rot = (((page.getRotation().angle || 0) % 360) + 360) % 360;
    const visW = rot === 90 || rot === 270 ? crop.height : crop.width;
    const visH = rot === 90 || rot === 270 ? crop.width : crop.height;
    const marginX = Math.min(28, Math.max(6, visW * 0.05));
    const marginY = Math.min(18, Math.max(6, visH * 0.04));
    const availW = visW - marginX * 2;
    const drawVisual = (txt: string, vx: number, vy: number, sz: number) => {
      let x = crop.x + vx;
      let y = crop.y + vy;
      if (rot === 90) { x = crop.x + crop.width - vy; y = crop.y + vx; }
      else if (rot === 180) { x = crop.x + crop.width - vx; y = crop.y + crop.height - vy; }
      else if (rot === 270) { x = crop.x + vy; y = crop.y + crop.height - vx; }
      page.drawText(txt, { x, y, size: sz, font, color: rgb(0.2, 0.2, 0.2), rotate: degrees(rot) });
    };
    const fitRow = (rowName: string, leftTxt: string, centerTxt: string, rightTxt: string) => {
      const items = [
        { slot: 'left' as const, txt: leftTxt },
        { slot: 'center' as const, txt: centerTxt },
        { slot: 'right' as const, txt: rightTxt },
      ].filter((it) => it.txt.length > 0);
      if (!items.length) return null;
      items.forEach((it) => checkWinAnsi(`${rowName} (${it.slot})`, it.txt));
      if (availW < 12) {
        throw new Error(`Page ${idx + 1} visible width (${visW.toFixed(1)} pt) is too narrow for ${rowName} labels.`);
      }
      const wL = leftTxt ? font.widthOfTextAtSize(leftTxt, reqSize) : 0;
      const wC = centerTxt ? font.widthOfTextAtSize(centerTxt, reqSize) : 0;
      const wR = rightTxt ? font.widthOfTextAtSize(rightTxt, reqSize) : 0;
      let scale = 1;
      if (wL > 0) scale = Math.min(scale, availW / wL);
      if (wC > 0) scale = Math.min(scale, availW / wC);
      if (wR > 0) scale = Math.min(scale, availW / wR);
      if (wL > 0 && wR > 0 && wC === 0) {
        const cap = availW - MIN_GAP;
        if (cap <= 0) scale = 0;
        else scale = Math.min(scale, cap / (wL + wR));
      }
      if (wC > 0 && wL > 0) {
        const cap = availW / 2 - MIN_GAP;
        if (cap <= 0) scale = 0;
        else scale = Math.min(scale, cap / (wL + wC / 2));
      }
      if (wC > 0 && wR > 0) {
        const cap = availW / 2 - MIN_GAP;
        if (cap <= 0) scale = 0;
        else scale = Math.min(scale, cap / (wR + wC / 2));
      }
      const rowSize = reqSize * scale;
      if (!Number.isFinite(rowSize) || rowSize < Math.min(MIN_FONT, reqSize)) {
        throw new Error(`${rowName} labels on page ${idx + 1} (${visW.toFixed(1)}x${visH.toFixed(1)} pt) cannot fit without overlapping at minimum ${Math.min(MIN_FONT, reqSize)}pt font size.`);
      }
      const rowH = font.heightAtSize(rowSize, { descender: true });
      const desc = Math.max(0, rowH - font.heightAtSize(rowSize, { descender: false }));
      return { leftTxt, centerTxt, rightTxt, rowSize, rowH, desc };
    };

    const hRow = fitRow('Header', sub(opts.headerLeft, idx), sub(opts.headerCenter, idx), sub(opts.headerRight, idx));
    const fRow = fitRow('Footer', sub(opts.footerLeft, idx), sub(opts.footerCenter, idx), sub(opts.footerRight, idx));
    const headerBottom = hRow ? visH - marginY - hRow.rowH : visH;
    const footerTop = fRow ? marginY + fRow.rowH : 0;
    if (hRow && fRow && footerTop + MIN_GAP > headerBottom) {
      throw new Error(`Header and footer bands vertically collide on page ${idx + 1} (${visW.toFixed(1)}x${visH.toFixed(1)} pt).`);
    }
    const renderRow = (row: NonNullable<ReturnType<typeof fitRow>>, vy: number) => {
      if (row.leftTxt) drawVisual(row.leftTxt, marginX, vy, row.rowSize);
      if (row.centerTxt) {
        const w = font.widthOfTextAtSize(row.centerTxt, row.rowSize);
        drawVisual(row.centerTxt, (visW - w) / 2, vy, row.rowSize);
      }
      if (row.rightTxt) {
        const w = font.widthOfTextAtSize(row.rightTxt, row.rowSize);
        drawVisual(row.rightTxt, visW - marginX - w, vy, row.rowSize);
      }
    };
    if (hRow) renderRow(hRow, visH - marginY - (hRow.rowH - hRow.desc));
    if (fRow) renderRow(fRow, marginY + fRow.desc);
  });
  return doc.save({ useObjectStreams: true, addDefaultPage: false });
}

export async function addBatesNumbers(
  bytes: Uint8Array,
  opts: { prefix: string; suffix: string; startNumber: number; digits: number; position: 'bottom-right' | 'bottom-left' | 'top-right' }
): Promise<Uint8Array> {
  if (!Number.isSafeInteger(opts.startNumber) || opts.startNumber < 0) {
    throw new Error('Bates start number must be a non-negative safe integer.');
  }
  if (!Number.isSafeInteger(opts.digits) || opts.digits < 1 || opts.digits > 20) {
    throw new Error('Bates digit width must be an integer between 1 and 20.');
  }
  const WINANSI_EXTRA = new Set([0x20AC,0x201A,0x0192,0x201E,0x2026,0x2020,0x2021,0x02C6,0x2030,0x0160,0x2039,0x0152,0x017D,0x2018,0x2019,0x201C,0x201D,0x2022,0x2013,0x2014,0x02DC,0x2122,0x0161,0x203A,0x0153,0x017E,0x0178]);
  for (const [field, val] of [['prefix', opts.prefix || ''], ['suffix', opts.suffix || '']] as const) {
    for (const ch of val) {
      const cp = ch.codePointAt(0)!;
      const ok = (cp >= 0x20 && cp <= 0x7e) || (cp >= 0xa0 && cp <= 0xff) || WINANSI_EXTRA.has(cp);
      if (!ok) {
        throw new Error(`Bates ${field} contains unsupported character "${ch}" (U+${cp.toString(16).toUpperCase().padStart(4, '0')}); only WinAnsi characters are supported without altering identifiers.`);
      }
    }
  }
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pages = doc.getPages();
  if (pages.length === 0) throw new Error('Cannot add Bates numbers to a 0-page PDF.');
  const lastNumber = opts.startNumber + (pages.length - 1);
  if (!Number.isSafeInteger(lastNumber)) {
    throw new Error('Bates numbering range exceeds JavaScript safe integer limit.');
  }
  const font = await doc.embedFont(StandardFonts.CourierBold);
  pages.forEach((page, idx) => {
    const label = `${opts.prefix || ''}${String(opts.startNumber + idx).padStart(opts.digits, '0')}${opts.suffix || ''}`;
    const crop = page.getCropBox();
    const rot = ((page.getRotation().angle % 360) + 360) % 360;
    const visW = rot === 90 || rot === 270 ? crop.height : crop.width;
    const visH = rot === 90 || rot === 270 ? crop.width : crop.height;
    const padX = Math.min(24, Math.max(4, visW * 0.04));
    const padY = Math.min(16, Math.max(4, visH * 0.04));
    const availW = visW - padX * 2;
    const availH = visH - padY * 2;
    if (availW < 8 || availH < 6) {
      throw new Error(`Page ${idx + 1} visible CropBox (${visW.toFixed(1)}x${visH.toFixed(1)} pt) is too small for a Bates stamp.`);
    }
    const baseW = font.widthOfTextAtSize(label, 10);
    const baseH = font.heightAtSize(10, { descender: true });
    const size = Math.min(10, (availW / Math.max(1, baseW)) * 10, (availH / Math.max(1, baseH)) * 10);
    if (!Number.isFinite(size) || size < 4) {
      throw new Error(`Bates label "${label}" cannot fit cleanly inside page ${idx + 1} visible CropBox without clipping.`);
    }
    const w = font.widthOfTextAtSize(label, size);
    const h = font.heightAtSize(size, { descender: true });
    const vx = opts.position === 'bottom-left' ? padX : visW - w - padX;
    const vy = opts.position === 'top-right' ? visH - h - padY : padY;
    let x = crop.x + vx;
    let y = crop.y + vy;
    if (rot === 90) { x = crop.x + crop.width - vy; y = crop.y + vx; }
    else if (rot === 180) { x = crop.x + crop.width - vx; y = crop.y + crop.height - vy; }
    else if (rot === 270) { x = crop.x + vy; y = crop.y + crop.height - vx; }
    page.drawText(label, { x, y, size, font, color: rgb(0.1, 0.1, 0.1), rotate: degrees(rot) });
  });
  return doc.save({ useObjectStreams: true, addDefaultPage: false });
}

export async function flattenPdf(bytes: Uint8Array, rasterizeAll = false): Promise<Uint8Array> {
  if (rasterizeAll) {
    const pdf = await loadPdfJs(bytes);
    try {
      if (pdf.numPages === 0) throw new Error('Cannot flatten a 0-page PDF.');
      const out = await PDFDocument.create();
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 1 });
        const canvas = await renderPageToCanvas(pdf, i, 2.5);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        const jpgBytes = Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0));
        const img = await out.embedJpg(jpgBytes);
        const p = out.addPage([vp.width, vp.height]);
        p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
      }
      out.setTitle('');
      out.setAuthor('');
      out.setSubject('');
      out.setKeywords([]);
      return out.save({ useObjectStreams: true, addDefaultPage: false });
    } finally {
      try { await pdf.loadingTask.destroy(); } catch { /* ignore */ }
    }
  }
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  if (doc.getPageCount() === 0) throw new Error('Cannot flatten a 0-page PDF.');
  try {
    doc.getForm().flatten();
  } catch {
    // no AcroForm
  }
  doc.setTitle('');
  doc.setAuthor('');
  doc.setSubject('');
  doc.setKeywords([]);
  return doc.save({ useObjectStreams: true, addDefaultPage: false });
}

export async function invertPdfColors(
  bytes: Uint8Array,
  mode: 'dark-smart' | 'invert-all' | 'sepia' | 'grayscale',
  onProgress?: (p: number) => void
): Promise<Uint8Array> {
  const pdf = await loadPdfJs(bytes);
  try {
    if (pdf.numPages === 0) throw new Error('Cannot invert colors of a 0-page PDF.');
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
    return out.save({ useObjectStreams: true, addDefaultPage: false });
  } finally {
    try { await pdf.loadingTask.destroy(); } catch { /* ignore */ }
  }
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
    const canvas = await renderPageToCanvas(pdf, i, 3);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#000000';
    for (const b of boxes.filter((x) => x.page === i)) {
      ctx.fillRect(b.xPct * canvas.width, b.yPct * canvas.height, b.wPct * canvas.width, b.hPct * canvas.height);
    }
    const jpg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.95).split(',')[1]), (c) => c.charCodeAt(0));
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
    if (doc.getPageCount() === 0) throw new Error('Zero-page PDF cannot be repaired into a valid document.');
    const out = await PDFDocument.create();
    const copied = await out.copyPages(doc, doc.getPageIndices());
    copied.forEach((p) => out.addPage(p));
    return { bytes: await out.save({ useObjectStreams: true, addDefaultPage: false }), strategy: 'XRef & Object Tree Rebuild (pdf-lib)' };
  } catch {
    // Middle strategy: QPDF structural rewrite — validate that recovered output has >= 1 page.
    const rewritten = await qpdfRewrite(bytes);
    if (rewritten) {
      try {
        const verified = await PDFDocument.load(rewritten, { ignoreEncryption: true });
        if (verified.getPageCount() > 0) {
          return { bytes: rewritten, strategy: 'Structural Rewrite (QPDF)' };
        }
      } catch {
        // Fall through to pdf.js deep recovery if QPDF output is unreadable.
      }
    }
    // Fallback: slice from %PDF- header & re-render via pdf.js
    const raw = new TextDecoder('latin1').decode(bytes);
    const idx = raw.indexOf('%PDF-');
    const sliced = idx > 0 ? bytes.slice(idx) : bytes;
    const pdf = await loadPdfJs(sliced);
    try {
      if (pdf.numPages === 0) {
        throw new Error('Could not recover any pages from this PDF (0-page document).');
      }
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
      return { bytes: await out.save({ useObjectStreams: true, addDefaultPage: false }), strategy: 'Deep Stream Recovery & Raster Reconstruction (pdf.js)' };
    } finally {
      try { await pdf.loadingTask.destroy(); } catch { /* ignore */ }
    }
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
  try {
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
  } finally {
    try { await pdf.loadingTask.destroy(); } catch { /* ignore */ }
  }
}

/** Blank-page detection: renders each page small and measures ink
 * coverage. A page is blank when under 0.2% of pixels differ from white. */
export async function detectBlankPages(bytes: Uint8Array, onProgress?: (p: number) => void): Promise<number[]> {
  const pdf = await loadPdfJs(bytes);
  try {
    if (pdf.numPages === 0) throw new Error('Cannot detect blank pages in a 0-page PDF.');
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
  } finally {
    try { await pdf.loadingTask.destroy(); } catch { /* ignore */ }
  }
}

/** True booklet imposition: pads to a multiple of 4 pages, then lays
 * pages out in booklet signature order (n,1,2,n-1, n-2,3,4,n-3, ...)
 * with two pages per landscape sheet, so the printed sheets fold into a
 * booklet. Blank pages are added at the end when the count is not a
 * multiple of 4. */
export async function bookletPdf(bytes: Uint8Array): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
  if (total === 0) throw new Error('Booklet layout requires a PDF with at least 1 page.');
  const padded = total % 4 === 0 ? total : total + (4 - (total % 4));
  const order: number[] = [];
  let lo = 1, hi = padded;
  while (lo < hi) {
    order.push(hi, lo, lo + 1, hi - 1);
    lo += 2; hi -= 2;
  }
  const out = await PDFDocument.create();
  const srcPages = src.getPages();
  const embedded: Array<{ ep: Awaited<ReturnType<PDFDocument['embedPage']>>; rot: number }> = [];
  for (let i = 0; i < srcPages.length; i++) {
    const sp = srcPages[i];
    const crop = sp.getCropBox();
    if (!Number.isFinite(crop.width) || !Number.isFinite(crop.height) || crop.width <= 0 || crop.height <= 0) {
      throw new Error(`Page ${i + 1} has non-positive CropBox dimensions.`);
    }
    const ep = await out.embedPage(sp, {
      left: crop.x,
      bottom: crop.y,
      right: crop.x + crop.width,
      top: crop.y + crop.height,
    });
    const rot = (((sp.getRotation().angle || 0) % 360) + 360) % 360;
    embedded.push({ ep, rot });
  }
  const [sw, sh] = [PageSizes.A4[1], PageSizes.A4[0]]; // landscape A4 sheet
  const half = sw / 2;
  for (let s = 0; s < order.length; s += 2) {
    const sheet = out.addPage([sw, sh]);
    for (let side = 0; side < 2; side++) {
      const pnum = order[s + side];
      if (pnum > total) continue; // padded blank
      const { ep, rot } = embedded[pnum - 1];
      const visW = rot === 90 || rot === 270 ? ep.height : ep.width;
      const visH = rot === 90 || rot === 270 ? ep.width : ep.height;
      const scale = Math.min((half - 16) / visW, (sh - 16) / visH);
      const dw = ep.width * scale, dh = ep.height * scale;
      const bx = side * half + (half - visW * scale) / 2;
      const by = (sh - visH * scale) / 2;
      let x = bx, y = by, ccw = 0;
      if (rot === 90) { x = bx; y = by + dw; ccw = -90; }
      else if (rot === 180) { x = bx + dw; y = by + dh; ccw = 180; }
      else if (rot === 270) { x = bx + dh; y = by; ccw = 90; }
      sheet.drawPage(ep, { x, y, width: dw, height: dh, rotate: degrees(ccw) });
    }
    // Centre fold line.
    sheet.drawLine({ start: { x: half, y: 8 }, end: { x: half, y: sh - 8 }, thickness: 0.5, color: rgb(0.75, 0.75, 0.75), dashArray: [4, 4] });
  }
  return out.save({ useObjectStreams: true, addDefaultPage: false });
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
  try {
  if (pdf.numPages === 0) throw new Error('Cannot extract images from a 0-page PDF.');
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
  } finally {
    try { await pdf.loadingTask.destroy(); } catch { /* ignore */ }
  }
}

/** Split into two PDFs: odd pages and even pages, in one ZIP. */
export async function splitOddEvenPdf(bytes: Uint8Array, baseName: string): Promise<{ zip: Blob; odd: number; even: number }> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
  if (total === 0) throw new Error('Cannot split odd/even pages of a 0-page PDF.');
  const zip = new JSZip();
  let odd = 0, even = 0;
  for (const [label, wantOdd] of [['odd', true], ['even', false]] as const) {
    const out = await PDFDocument.create();
    const idxs: number[] = [];
    for (let i = 1; i <= total; i++) if ((i % 2 === 1) === wantOdd) idxs.push(i - 1);
    if (!idxs.length) continue;
    const copied = await out.copyPages(src, idxs);
    copied.forEach((pg) => out.addPage(pg));
    zip.file(`${stripExt(baseName)}_${label}_pages.pdf`, await out.save({ useObjectStreams: true, addDefaultPage: false }));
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
  exact?: { maxBytes: number; allowRasterizedPages: boolean }
): Promise<{ bytes: Uint8Array; reachedTarget: boolean; smallestBytes: number; attempts: number }> {
  // The canonical single-file control opts in to an exact byte limit.
  // Preserve legacy target and raster behavior for all other callers.
  if (exact && (!Number.isSafeInteger(exact.maxBytes) || exact.maxBytes < 1)) {
    throw new Error('Invalid PDF byte target.');
  }
  if (!exact && (!Number.isFinite(targetKB) || targetKB <= 0)) {
    throw new Error('Invalid PDF KB target.');
  }
  const targetBytes = exact ? exact.maxBytes : Math.max(1, targetKB) * 1024;
  let lossless = await (async () => {
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    if (doc.getPageCount() === 0) throw new Error('Cannot compress a 0-page PDF.');
    doc.setTitle(''); doc.setAuthor(''); doc.setSubject(''); doc.setKeywords([]);
    doc.setProducer('ZeroPDF'); doc.setCreator('ZeroPDF');
    return doc.save({ useObjectStreams: true, addDefaultPage: false });
  })();
  // Try qpdf lossless object-stream compression BEFORE any lossy rasterization
  const qpdfLossless = await compressPdfLossless(lossless);
  if (qpdfLossless && qpdfLossless.byteLength < lossless.byteLength) lossless = qpdfLossless;
  if (lossless.byteLength <= targetBytes) return { bytes: lossless, reachedTarget: true, smallestBytes: lossless.byteLength, attempts: 0 };
  if (exact && !exact.allowRasterizedPages) {
    return { bytes: lossless, reachedTarget: false, smallestBytes: lossless.byteLength, attempts: 0 };
  }
  const pdf = await loadPdfJs(bytes);
  try {
    if (pdf.numPages === 0) throw new Error('Cannot compress a 0-page PDF.');
    const renderAt = async (scale: number, quality: number, grayscale: boolean): Promise<Uint8Array> => {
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
      return out.save({ useObjectStreams: true, addDefaultPage: false });
    };
    const ladder: Array<[number, number, boolean]> = [
      [1.35, 0.78, false],
      [1.15, 0.65, false],
      [1.0, 0.52, false],
      [0.85, 0.42, false],
      [0.72, 0.34, true],
      [0.6, 0.25, true],
      [0.45, 0.2, true],
      [0.35, 0.15, true],
    ];
    let best = lossless;
    let attempts = 0;
    for (const [sc, q, gs] of ladder) {
      attempts++;
      // Target-size consent only permits image pages, not a grayscale conversion.
      const res = await renderAt(sc, q, exact ? false : gs);
      if (res.byteLength < best.byteLength) best = res;
      if (res.byteLength <= targetBytes) return { bytes: res, reachedTarget: true, smallestBytes: res.byteLength, attempts };
    }
    return { bytes: best, reachedTarget: false, smallestBytes: best.byteLength, attempts };
  } finally {
    try { await pdf.loadingTask.destroy(); } catch { /* ignore */ }
  }
}

/** Local extractive Q&A for chat-with-pdf: no API key needed. Scores each
 * sentence by question-word overlap and returns the best passages with
 * their page numbers. */
export function localPdfAnswer(pagesText: string[], question: string): string {
  const stop2 = new Set(['is', 'in', 'to', 'of', 'on', 'at', 'by', 'an', 'as', 'or', 'be', 'do', 'it', 'we', 'he', 'no', 'so', 'up', 'if']);
  const qWords = (question.toLowerCase().match(/[a-z0-9]{2,}/g) || []).filter((w) => w.length >= 3 || !stop2.has(w));
  if (!qWords.length) return 'Ask a question with a few keywords (e.g. "What are the main findings?").';
  const qSet = new Set(qWords);
  const scored: Array<{ page: number; sentence: string; score: number }> = [];
  pagesText.forEach((pageText, idx) => {
    const sentences = pageText.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).filter((s) => s.trim().length >= 8);
    for (const s of sentences) {
      const words = (s.toLowerCase().match(/[a-z0-9]{2,}/g) || []).filter((w) => w.length >= 3 || !stop2.has(w));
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
  if (!Number.isFinite(padPt) || padPt < 0 || padPt > 200) throw new Error('Auto-trim padding must be between 0 and 200 pt.');
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  if (src.getPageCount() === 0) throw new Error('Cannot auto-trim a 0-page PDF.');
  const pdf = await loadPdfJs(bytes);
  let trimmed = 0;
  try {
    for (let i = 0; i < src.getPageCount(); i++) {
      const page = src.getPage(i);
      const crop = page.getCropBox();
      const pdfPage = await pdf.getPage(i + 1);
      const vp = pdfPage.getViewport({ scale: 1.0 });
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
        // Project rendered viewport ink corners back to PDF user space (handles 0/90/180/270° and CropBox offsets).
        const sx = vp.width / canvas.width;
        const sy = vp.height / canvas.height;
        const c1 = vp.convertToPdfPoint(minX * sx, minY * sy);
        const c2 = vp.convertToPdfPoint((maxX + 1) * sx, (maxY + 1) * sy);
        const rawX0 = Math.min(c1[0], c2[0]) - padPt;
        const rawX1 = Math.max(c1[0], c2[0]) + padPt;
        const rawY0 = Math.min(c1[1], c2[1]) - padPt;
        const rawY1 = Math.max(c1[1], c2[1]) + padPt;
        const x0 = Math.max(crop.x, rawX0);
        const y0 = Math.max(crop.y, rawY0);
        const x1 = Math.min(crop.x + crop.width, rawX1);
        const y1 = Math.min(crop.y + crop.height, rawY1);
        const w = Math.max(20, x1 - x0);
        const h = Math.max(20, y1 - y0);
        if (w < crop.width - 2 || h < crop.height - 2) trimmed++;
        page.setCropBox(x0, y0, Math.min(w, crop.x + crop.width - x0), Math.min(h, crop.y + crop.height - y0));
        page.setMediaBox(x0, y0, Math.min(w, crop.x + crop.width - x0), Math.min(h, crop.y + crop.height - y0));
      }
      onProgress?.(Math.round(((i + 1) / src.getPageCount()) * 100));
    }
    return { bytes: await src.save({ useObjectStreams: true, addDefaultPage: false }), trimmed };
  } finally {
    try { await pdf.loadingTask.destroy(); } catch { /* ignore */ }
  }
}
