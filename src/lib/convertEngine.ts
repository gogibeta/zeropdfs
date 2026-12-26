import { PDFDocument, StandardFonts, rgb, PageSizes } from 'pdf-lib';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import { marked } from 'marked';
import { Document, Packer, Paragraph, TextRun, ImageRun } from 'docx';
import PptxGenJS from 'pptxgenjs';
import { loadPdfJs, renderPageToCanvas, extractAllPagesText } from './pdfEngine';
import { escapeHtml, sanitizeHtml, csvCellSafe, stripExt } from './sanitize';
import { decodeTiffPages, decodeGifFrames, rgbaToCanvas, isTiffFile, isGifFile } from './audioWork';

/** Draw one raster canvas into the PDF, honouring the fit / A4 / letter layout. */
async function addCanvasPage(
  doc: PDFDocument,
  canvas: HTMLCanvasElement,
  pageSize: 'fit' | 'a4' | 'letter',
  margin: number,
  preferPng: boolean,
): Promise<void> {
  const w = canvas.width;
  const h = canvas.height;
  const dataUrl = canvas.toDataURL(preferPng ? 'image/png' : 'image/jpeg', 0.98);
  const raw = Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0));
  const embedded = preferPng ? await doc.embedPng(raw) : await doc.embedJpg(raw);
  if (pageSize === 'fit') {
    const p = doc.addPage([w, h]);
    p.drawImage(embedded, { x: 0, y: 0, width: w, height: h });
  } else {
    const [pw, ph] = pageSize === 'a4' ? PageSizes.A4 : PageSizes.Letter;
    const p = doc.addPage([pw, ph]);
    const scale = Math.min((pw - margin * 2) / w, (ph - margin * 2) / h);
    const dw = w * scale;
    const dh = h * scale;
    p.drawImage(embedded, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
  }
}

/** Convert any browser-decodable image (JPG, PNG, WebP, JFIF, SVG, BMP, GIF) into PDF */
export async function imagesToPdf(
  files: File[],
  pageSize: 'fit' | 'a4' | 'letter' = 'fit',
  margin = 16
): Promise<Uint8Array> {
  if (!files || files.length === 0) throw new Error('Select at least one image file to convert to PDF.');
  if (!Number.isFinite(margin) || margin < 0 || margin > 200) {
    throw new Error('Page margin must be a finite number between 0 and 200 pt.');
  }
  const doc = await PDFDocument.create();
  for (const f of files) {
    const buf = await f.arrayBuffer();
    // TIFF: the browser cannot decode it, so decode it ourselves (UTIF.js) —
    // one PDF page per IFD (multi-page TIFFs keep every page).
    if (isTiffFile(f, buf)) {
      const pages = await decodeTiffPages(buf);
      for (const p of pages) {
        await addCanvasPage(doc, rgbaToCanvas(p.width, p.height, p.rgba), pageSize, margin, true);
      }
      continue;
    }
    // GIF: every frame becomes one PDF page (composited, disposal-correct),
    // instead of just the first frame the browser shows.
    if (isGifFile(f, buf)) {
      const frames = await decodeGifFrames(buf);
      for (const fr of frames) {
        await addCanvasPage(doc, rgbaToCanvas(fr.width, fr.height, fr.rgba), pageSize, margin, true);
      }
      continue;
    }
    const url = URL.createObjectURL(f);
    try {
      const imgEl = await new Promise<HTMLImageElement>((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error(`Could not decode image: ${f.name}`));
        im.src = url;
      });
      const isSvg = f.type.includes('svg') || f.name.toLowerCase().endsWith('.svg');
      const w = isSvg ? Math.min(2400, Math.max(800, imgEl.naturalWidth || 1200)) : imgEl.naturalWidth || 800;
      // Lossless passthrough: a JPEG input is embedded byte-for-byte
      // instead of being decoded and re-encoded (quality drop).
      const head = new Uint8Array(buf.slice(0, 3));
      const isJpeg = !isSvg && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (isJpeg) {
        const embedded = await doc.embedJpg(new Uint8Array(buf));
        const ih = imgEl.naturalHeight || 600;
        if (pageSize === 'fit') {
          const p = doc.addPage([w, ih]);
          p.drawImage(embedded, { x: 0, y: 0, width: w, height: ih });
        } else {
          const [pw, ph] = pageSize === 'a4' ? PageSizes.A4 : PageSizes.Letter;
          const p = doc.addPage([pw, ph]);
          const scale = Math.min((pw - margin * 2) / w, (ph - margin * 2) / ih);
          const dw = w * scale;
          const dh = ih * scale;
          p.drawImage(embedded, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
        }
        continue;
      }
      const h = isSvg ? Math.round((w * (imgEl.naturalHeight || 900)) / (imgEl.naturalWidth || 1200)) : imgEl.naturalHeight || 600;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      if (isSvg || !f.type.includes('png')) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(imgEl, 0, 0, w, h);
      const isPng = f.type.includes('png');
      await addCanvasPage(doc, canvas, pageSize, margin, isPng);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return doc.save({ useObjectStreams: true });
}

/** Clean multi-page text/document writer using pdf-lib (selectable text, zero watermark) */
export async function textToPdf(
  text: string,
  opts: { title?: string; fontSize?: number; monospace?: boolean; lineNumbers?: boolean } = {}
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(opts.monospace ? StandardFonts.Courier : StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const [pw, ph] = PageSizes.A4;
  const margin = 48;
  const fontSize = opts.fontSize ?? 11;
  if (!Number.isFinite(fontSize) || fontSize < 4 || fontSize > 72) throw new Error('Font size must be between 4 and 72 pt.');
  const lineH = fontSize * 1.48;
  const maxW = pw - margin * 2 - (opts.lineNumbers ? 32 : 0);

  let page = doc.addPage([pw, ph]);
  let y = ph - margin;

  if (opts.title) {
    const cleanTitle = opts.title.replace(/[^\x20-\x7E]/g, ' ');
    page.drawText(cleanTitle, { x: margin, y, size: 16, font: bold, color: rgb(0.05, 0.05, 0.05) });
    y -= 28;
  }

  const rawLines = text.replace(/\r\n/g, '\n').split('\n');
  let lineNo = 1;

  for (const rawLine of rawLines) {
    const safeLine = rawLine.replace(/[^\x20-\x7E\t]/g, ' ').replace(/\t/g, '    ');
    const words = safeLine.split(' ');
    const wrapped: string[] = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(test, fontSize) > maxW) {
        if (current) wrapped.push(current);
        if (font.widthOfTextAtSize(word, fontSize) > maxW) {
          let chunk = '';
          for (const ch of word) {
            if (chunk && font.widthOfTextAtSize(chunk + ch, fontSize) > maxW) {
              wrapped.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      } else {
        current = test;
      }
    }
    wrapped.push(current);

    wrapped.forEach((wl, idx) => {
      if (y < margin + lineH) {
        page = doc.addPage([pw, ph]);
        y = ph - margin;
      }
      if (opts.lineNumbers && idx === 0) {
        page.drawText(String(lineNo).padStart(4, ' '), { x: margin, y, size: fontSize - 1, font, color: rgb(0.55, 0.55, 0.55) });
      }
      page.drawText(wl, { x: margin + (opts.lineNumbers ? 32 : 0), y, size: fontSize, font, color: rgb(0.1, 0.1, 0.1) });
      y -= lineH;
    });
    lineNo++;
  }
  return doc.save({ useObjectStreams: true });
}

/** Audio → PDF: waveform image + metadata page, with the original audio file
 * embedded as a PDF attachment (Attachments panel in Acrobat/readers). */
export async function audioToPdf(
  file: File,
  info: { durationLabel?: string; sampleRate?: number; channels?: number; waveformPng?: Uint8Array; sizeLabel: string },
): Promise<Uint8Array> {
  const clean = (s: string) => s.replace(/[^\x20-\x7E]/g, ' ');
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const [pw, ph] = PageSizes.A4;
  const margin = 48;
  const page = doc.addPage([pw, ph]);
  let y = ph - margin;
  page.drawText(clean(`Audio: ${file.name}`).slice(0, 68), { x: margin, y, size: 16, font: bold, color: rgb(0.05, 0.05, 0.05) });
  y -= 28;
  const rows: [string, string][] = [
    ['File', file.name],
    ['Format', file.type || file.name.split('.').pop() || 'audio'],
    ['Size', info.sizeLabel],
    ['Duration', info.durationLabel || 'unknown (could not decode)'],
    ['Sample rate', info.sampleRate ? `${info.sampleRate} Hz` : 'unknown'],
    ['Channels', info.channels ? String(info.channels) : 'unknown'],
  ];
  for (const [k, v] of rows) {
    page.drawText(clean(`${k}: ${v}`).slice(0, 90), { x: margin, y, size: 11, font, color: rgb(0.1, 0.1, 0.1) });
    y -= 18;
  }
  y -= 12;
  if (info.waveformPng) {
    const img = await doc.embedPng(info.waveformPng);
    const w = pw - margin * 2;
    const h = 140;
    page.drawText('Waveform', { x: margin, y, size: 11, font: bold, color: rgb(0.1, 0.1, 0.1) });
    y -= 10;
    page.drawImage(img, { x: margin, y: y - h, width: w, height: h });
    y -= h + 18;
  }
  page.drawText('The original audio file is embedded in this PDF as an attachment.', { x: margin, y, size: 11, font, color: rgb(0.1, 0.1, 0.1) });
  y -= 18;
  page.drawText('Open the Attachments panel in your PDF reader to save it.', { x: margin, y, size: 11, font, color: rgb(0.1, 0.1, 0.1) });
  await doc.attach(new Uint8Array(await file.arrayBuffer()), file.name, {
    mimeType: file.type || undefined,
    description: `Original audio file ${file.name}`,
  });
  // NOTE: object streams MUST stay off here. pdf-lib 1.17.1 drops the
  // EmbeddedFiles name tree when saving with useObjectStreams: true, so
  // the attachment silently vanishes from the file (proven in Node:
  // 1710 B, no EmbeddedFiles with true; 2409 B, EmbeddedFiles present
  // with false). The other save() calls in this file have no attachments
  // and keep object streams on.
  return doc.save({ useObjectStreams: false });
}

export interface OcrWord {
  text: string;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

export interface OcrPage {
  canvas: HTMLCanvasElement;
  words: OcrWord[];
  widthPt: number;
  heightPt: number;
}

/** True searchable PDF: each page is the original rendered image with the
 * OCR words drawn on top as an invisible text layer — the PDF looks
 * identical to the scan and is fully searchable/selectable. */
export async function buildSearchablePdf(pages: OcrPage[]): Promise<Uint8Array> {
  if (!pages || pages.length === 0) throw new Error('At least one OCR page is required to build a searchable PDF.');
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const pg of pages) {
    if (!Number.isFinite(pg.widthPt) || !Number.isFinite(pg.heightPt) || pg.widthPt <= 0 || pg.heightPt <= 0 || !pg.canvas || pg.canvas.width <= 0 || pg.canvas.height <= 0) {
      throw new Error('OCR page has invalid canvas or point dimensions.');
    }
    const dataUrl = pg.canvas.toDataURL('image/png');
    const raw = Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0));
    const img = await doc.embedPng(raw);
    const page = doc.addPage([pg.widthPt, pg.heightPt]);
    page.drawImage(img, { x: 0, y: 0, width: pg.widthPt, height: pg.heightPt });
    const sx = pg.widthPt / pg.canvas.width;
    const sy = pg.heightPt / pg.canvas.height;
    for (const w of pg.words) {
      const text = w.text.replace(/[^\x20-\x7E]/g, '').trim();
      if (!text) continue;
      const fs = Math.max(4, (w.bbox.y1 - w.bbox.y0) * sy);
      try {
        page.drawText(text, {
          x: w.bbox.x0 * sx,
          y: pg.heightPt - w.bbox.y1 * sy,
          size: fs,
          font,
          color: rgb(0, 0, 0),
          opacity: 0,
        });
      } catch {
        // Skip words the font cannot render.
      }
    }
  }
  return doc.save({ useObjectStreams: true, addDefaultPage: false });
}

/** Decode an image data URL / blob into a canvas (white background, JPEG-safe). */
async function imageToCanvas(dataUrl: string): Promise<HTMLCanvasElement | null> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('decode'));
      im.src = dataUrl;
    });
    if (!img.naturalWidth || !img.naturalHeight) return null;
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    return canvas;
  } catch {
    return null;
  }
}

/** Append raster image pages to a PDF built from text pages. */
async function appendImagePages(doc: PDFDocument, dataUrls: string[]): Promise<void> {
  for (const url of dataUrls) {
    const canvas = await imageToCanvas(url);
    if (!canvas) continue;
    await addCanvasPage(doc, canvas, 'fit', 16, true);
  }
}

export async function wordToPdf(file: File): Promise<Uint8Array> {
  const buf = await file.arrayBuffer();
  const res = await mammoth.extractRawText({ arrayBuffer: buf });
  const textBytes = await textToPdf(res.value || '(Empty Word document)', { title: stripExt(file.name), fontSize: 11 });
  // Keep the document's images too: the old version dropped every embedded
  // image and came out at ~1–2 KB of plain text.
  let imageUrls: string[] = [];
  try {
    const html = await mammoth.convertToHtml(
      { arrayBuffer: buf },
      {
        convertImage: mammoth.images.imgElement(async (image: any) => ({
          src: `data:${image.contentType};base64,${await image.read('base64')}`,
        })),
      } as any,
    );
    imageUrls = Array.from(html.value.matchAll(/<img[^>]+src="([^"]+)"/g)).map((m) => m[1]);
  } catch {
    // Text already extracted above; images are a bonus.
  }
  if (!imageUrls.length) return textBytes;
  const doc = await PDFDocument.load(textBytes);
  await appendImagePages(doc, imageUrls);
  return doc.save({ useObjectStreams: true });
}

export async function excelOrCsvToPdf(file: File, landscape = true): Promise<Uint8Array> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const [pw, ph] = landscape ? [PageSizes.A4[1], PageSizes.A4[0]] : PageSizes.A4;
  const margin = 36;

  for (const name of wb.SheetNames) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], { header: 1, defval: '' });
    const hasMeaningfulCell = rows.some((row) =>
      Array.isArray(row) && row.some((cell) => cell === 0 || (cell !== null && cell !== undefined && String(cell).trim() !== ''))
    );
    if (!hasMeaningfulCell) continue;
    let page = doc.addPage([pw, ph]);
    let y = ph - margin;
    page.drawText(`Sheet: ${name.replace(/[^\x20-\x7E]/g, ' ')}`, { x: margin, y, size: 13, font: bold, color: rgb(0.05, 0.05, 0.05) });
    y -= 22;

    const colCount = Math.min(12, Math.max(1, ...rows.map((r) => r.length)));
    const colW = (pw - margin * 2) / colCount;

    rows.forEach((row, rIdx) => {
      if (y < margin + 18) {
        page = doc.addPage([pw, ph]);
        y = ph - margin;
      }
      if (rIdx === 0) {
        page.drawRectangle({ x: margin, y: y - 4, width: pw - margin * 2, height: 16, color: rgb(0.93, 0.93, 0.93) });
      }
      for (let c = 0; c < colCount; c++) {
        const val = String(row[c] ?? '').replace(/[^\x20-\x7E]/g, ' ').slice(0, Math.max(6, Math.floor(colW / 5.2)));
        page.drawText(val, {
          x: margin + c * colW + 3,
          y,
          size: 8.5,
          font: rIdx === 0 ? bold : font,
          color: rgb(0.1, 0.1, 0.1),
        });
      }
      y -= 15;
    });
  }
  if (doc.getPageCount() === 0) {
    throw new Error('Spreadsheet contains no non-empty cells to convert.');
  }
  return doc.save({ useObjectStreams: true, addDefaultPage: false });
}

export async function pptxToPdf(file: File): Promise<Uint8Array> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const slideFiles = Object.keys(zip.files)
    .filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k))
    .sort((a, b) => parseInt(a.match(/\d+/)![0], 10) - parseInt(b.match(/\d+/)![0], 10));
  if (slideFiles.length === 0) throw new Error('PPTX presentation contains no slides to convert.');

  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const [pw, ph] = [PageSizes.A4[1], PageSizes.A4[0]];

  const decodeXmlEntities = (s: string): string =>
    s.replace(/&([a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);/g, (full, ent: string) => {
      if (ent === 'amp') return String.fromCharCode(38);
      if (ent === 'lt') return '<';
      if (ent === 'gt') return '>';
      if (ent === 'quot') return '"';
      if (ent === 'apos') return "'";
      if (ent.startsWith('#x') || ent.startsWith('#X')) {
        const cp = parseInt(ent.slice(2), 16);
        return Number.isInteger(cp) && cp >= 0x20 && cp <= 0x10ffff ? String.fromCodePoint(cp) : full;
      }
      if (ent.startsWith('#')) {
        const cp = parseInt(ent.slice(1), 10);
        return Number.isInteger(cp) && cp >= 0x20 && cp <= 0x10ffff ? String.fromCodePoint(cp) : full;
      }
      return full;
    });

  for (let i = 0; i < slideFiles.length; i++) {
    const xml = await zip.files[slideFiles[i]].async('string');
    const texts = Array.from(xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)).map((m) => decodeXmlEntities(m[1])).filter(Boolean);
    const page = doc.addPage([pw, ph]);
    page.drawRectangle({ x: 24, y: 24, width: pw - 48, height: ph - 48, borderColor: rgb(0.85, 0.85, 0.85), borderWidth: 1 });
    page.drawText(`Slide ${i + 1}`, { x: 42, y: ph - 52, size: 10, font: bold, color: rgb(0.5, 0.5, 0.5) });
    let y = ph - 82;
    texts.forEach((t, idx) => {
      if (y < 48) return;
      const safe = t.replace(/[^\x20-\x7E]/g, ' ').slice(0, 110);
      page.drawText(safe, { x: 42, y, size: idx === 0 ? 18 : 11.5, font: idx === 0 ? bold : font, color: rgb(0.1, 0.1, 0.1) });
      y -= idx === 0 ? 28 : 18;
    });
    // Keep the slide's images: resolve r:embed ids through the slide's rels
    // to ppt/media/* and draw them under the text. The old version dropped
    // every picture and came out as a ~1–2 KB text dump.
    try {
      const slideNo = slideFiles[i].match(/\d+/)![0];
      const relsPath = `ppt/slides/_rels/slide${slideNo}.xml.rels`;
      const relsXml = zip.files[relsPath] ? await zip.files[relsPath].async('string') : '';
      const relMap = new Map<string, string>();
      for (const m of relsXml.matchAll(/Id="([^"]+)"[^>]*Target="([^"]+)"/g)) {
        relMap.set(m[1], m[2].replace(/^\.\.\//, 'ppt/'));
      }
      const embedIds = Array.from(xml.matchAll(/r:embed="(rId\d+)"/g)).map((m) => m[1]);
      for (const rId of embedIds) {
        const target = relMap.get(rId);
        if (!target || !zip.files[target]) continue;
        const blob = await zip.files[target].async('blob');
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(r.result as string);
          r.onerror = () => reject(new Error('read'));
          r.readAsDataURL(blob);
        });
        const canvas = await imageToCanvas(dataUrl);
        if (!canvas) continue;
        const maxW = pw - 84;
        const maxH = 240;
        const scale = Math.min(1, maxW / canvas.width, maxH / canvas.height);
        const dw = canvas.width * scale;
        const dh = canvas.height * scale;
        if (y - dh < 48) break;
        const dataUrlPng = canvas.toDataURL('image/png');
        const raw = Uint8Array.from(atob(dataUrlPng.split(',')[1]), (c) => c.charCodeAt(0));
        const img = await doc.embedPng(raw);
        page.drawImage(img, { x: 42, y: y - dh, width: dw, height: dh });
        y -= dh + 12;
      }
    } catch {
      // A slide whose images cannot resolve still keeps its text above.
    }
  }
  if (doc.getPageCount() === 0) doc.addPage([pw, ph]);
  return doc.save({ useObjectStreams: true });
}

export async function htmlOrMarkdownToPdf(source: string, isMarkdown: boolean, title?: string): Promise<Uint8Array> {
  const html = isMarkdown ? await marked.parse(source) : source;
  const clean = sanitizeHtml(html);
  const parser = new DOMParser();
  const dom = parser.parseFromString(clean, 'text/html');
  const plainText = (dom.body.innerText || dom.body.textContent || '').trim();
  return textToPdf(plainText || source, { title, fontSize: 11 });
}

/**
 * HTML sanitizer that KEEPS <style> blocks and style attributes (for the
 * Exact-look HTML → PDF render) while still blocking scripts, event handlers,
 * javascript: URIs, iframes, objects and forms. The result is only ever
 * rendered inside a sandboxed iframe (sandbox="allow-same-origin", no
 * allow-scripts), so even a slipped-through script cannot run.
 */
export function sanitizeHtmlKeepStyles(unsafeHtml: string): { css: string; body: string } {
  const doc = new DOMParser().parseFromString(unsafeHtml, 'text/html');
  const css = Array.from(doc.querySelectorAll('style')).map((el) => el.textContent || '').join('\n');
  const blockedTags = new Set(['script', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'meta', 'link', 'base']);
  const walk = (node: Element) => {
    for (const child of Array.from(node.children)) {
      const tag = child.tagName.toLowerCase();
      if (blockedTags.has(tag)) { child.remove(); continue; }
      for (const attr of Array.from(child.attributes)) {
        const aname = attr.name.toLowerCase();
        const aval = attr.value.trim();
        if (aname.startsWith('on') || aname === 'srcdoc' || aname === 'formaction') {
          child.removeAttribute(attr.name);
        } else if (aname === 'href' || aname === 'src' || aname === 'xlink:href') {
          if (!/^(https?:|mailto:|#|\/|data:image\/(png|jpeg|webp|gif);base64,)/i.test(aval)) child.removeAttribute(attr.name);
        }
      }
      if (tag === 'a') child.setAttribute('rel', 'noopener noreferrer');
      walk(child);
    }
  };
  walk(doc.documentElement);
  // Body <style> elements are dropped from the output (their CSS is already
  // collected above) so styles are not applied twice.
  for (const el of Array.from(doc.body.querySelectorAll('style'))) el.remove();
  return { css, body: doc.body.innerHTML };
}

/**
 * HTML → PDF, Exact-look mode: renders the HTML (with its CSS) in a hidden
 * sandboxed iframe at real page width, rasterizes it with html2canvas and
 * slices it into A4/Letter pages. The old path stripped all markup to plain
 * text, so the PDF never looked like the page.
 */
export async function htmlToPdfExact(
  source: string,
  opts: { pageSize?: 'a4' | 'letter'; orientation?: 'portrait' | 'landscape'; margin?: 'none' | 'small' | 'large'; onStatus?: (msg: string) => void } = {},
): Promise<Uint8Array> {
  const pageSize = opts.pageSize ?? 'a4';
  const orientation = opts.orientation ?? 'portrait';
  const marginPt = opts.margin === 'none' ? 0 : opts.margin === 'large' ? 72 : 36;
  const pageWIn = pageSize === 'a4' ? 8.27 : 8.5;
  const pageHIn = pageSize === 'a4' ? 11.69 : 11;
  const [pwIn, phIn] = orientation === 'landscape' ? [pageHIn, pageWIn] : [pageWIn, pageHIn];
  const marginIn = marginPt / 72;
  const contentWpx = Math.max(320, Math.floor((pwIn - marginIn * 2) * 96));
  const contentHpx = Math.max(200, Math.floor((phIn - marginIn * 2) * 96));
  const { css, body } = sanitizeHtmlKeepStyles(source);
  if (!body.trim() && !css.trim()) throw new Error('Nothing to render — paste some HTML first.');
  opts.onStatus?.('Rendering your HTML exactly as it looks…');
  const iframe = document.createElement('iframe');
  iframe.setAttribute('sandbox', 'allow-same-origin');
  iframe.style.cssText = `position:fixed;left:-10000px;top:0;width:${contentWpx}px;height:100px;border:0;`;
  document.body.appendChild(iframe);
  try {
    const doc = iframe.contentDocument!;
    doc.open();
    doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#fff;}img{max-width:100%;}${css}</style></head><body>${body}</body></html>`);
    doc.close();
    await new Promise<void>((res) => {
      if (doc.readyState === 'complete') res();
      else { iframe.addEventListener('load', () => res(), { once: true }); setTimeout(res, 5000); }
    });
    try { await (doc as Document).fonts?.ready; } catch {}
    const imgs = Array.from(doc.images || []);
    await Promise.all(imgs.map((im) => im.complete ? Promise.resolve() : new Promise((r) => { im.onload = () => r(null); im.onerror = () => r(null); setTimeout(() => r(null), 4000); })));
    const fullH = Math.max(doc.body.scrollHeight, doc.body.offsetHeight, 1);
    const html2canvas = (await import('html2canvas')).default;
    const canvas = await html2canvas(doc.body, { scale: 2, useCORS: true, backgroundColor: '#ffffff', width: contentWpx, height: fullH, windowWidth: contentWpx });
    const pdf = await PDFDocument.create();
    const [pw, ph] = pageSize === 'a4' ? PageSizes.A4 : PageSizes.Letter;
    const [pageW, pageH] = orientation === 'landscape' ? [ph, pw] : [pw, ph];
    const sliceHpx = contentHpx * 2; // canvas is rendered at scale 2
    let y = 0;
    let pages = 0;
    while (y < canvas.height) {
      const h = Math.min(sliceHpx, canvas.height - y);
      const slice = document.createElement('canvas');
      slice.width = canvas.width; slice.height = h;
      slice.getContext('2d')!.drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h);
      const dataUrl = slice.toDataURL('image/png');
      const raw = Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0));
      const img = await pdf.embedPng(raw);
      const imgWpt = pageW - marginPt * 2;
      const imgHpt = (h / 2 / 96) * 72;
      const page = pdf.addPage([pageW, pageH]);
      page.drawImage(img, { x: marginPt, y: pageH - marginPt - imgHpt, width: imgWpt, height: imgHpt });
      pages++;
      y += h;
    }
    if (pages === 0) throw new Error('The page rendered empty.');
    opts.onStatus?.(`Rendered ${pages} page${pages === 1 ? '' : 's'} from your HTML.`);
    return pdf.save({ useObjectStreams: true });
  } finally {
    iframe.remove();
  }
}

export async function epubToPdf(file: File): Promise<Uint8Array> {
  if (!file.name.toLowerCase().endsWith('.epub')) {
    return htmlOrMarkdownToPdf(await file.text(), false, stripExt(file.name));
  }
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const htmlFiles = Object.keys(zip.files).filter((k) => /\.(x?html?|htm)$/i.test(k)).sort();
  const chunks: string[] = [];
  for (const hf of htmlFiles) {
    const raw = await zip.files[hf].async('string');
    const dom = new DOMParser().parseFromString(sanitizeHtml(raw), 'text/html');
    const txt = (dom.body.textContent || '').replace(/\s+\n/g, '\n').trim();
    if (txt) chunks.push(txt);
  }
  const textBytes = await textToPdf(chunks.join('\n\n---\n\n') || '(No readable chapters found)', { title: stripExt(file.name) });
  // Keep the book's illustrations: the old version dropped every image and
  // came out as a ~1–2 KB text dump.
  const imagePaths = Object.keys(zip.files).filter((k) => /\.(png|jpe?g|webp|gif|bmp)$/i.test(k)).sort();
  if (!imagePaths.length) return textBytes;
  const doc = await PDFDocument.load(textBytes);
  for (const p of imagePaths) {
    const blob = await zip.files[p].async('blob');
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.onerror = () => reject(new Error('read'));
      r.readAsDataURL(blob);
    });
    const canvas = await imageToCanvas(dataUrl);
    if (!canvas) continue;
    await addCanvasPage(doc, canvas, 'fit', 16, true);
  }
  return doc.save({ useObjectStreams: true });
}

/** Minimal uncompressed TIFF encoder (little-endian, 8-bit RGB, one
 * strip). Written by hand because no TIFF encoder is bundled — pdf-to-tiff
 * used to ship PNGs in a .tiff-named ZIP. */
export function encodeTiff(canvas: HTMLCanvasElement): Uint8Array {
  const w = canvas.width, h = canvas.height;
  if (!Number.isInteger(w) || !Number.isInteger(h) || w <= 0 || h <= 0) {
    throw new Error('Canvas dimensions must be positive integers for TIFF encoding.');
  }
  if (w * h > 64_000_000 || w * h * 3 + 256 > 0xffffffff) {
    throw new Error('Canvas exceeds safe browser TIFF size limit (64 megapixels).');
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to acquire 2D canvas context for TIFF encoding.');
  const img = ctx.getImageData(0, 0, w, h);
  const pixels = new Uint8Array(w * h * 3);
  for (let i = 0, j = 0; i < img.data.length; i += 4, j += 3) {
    pixels[j] = img.data[i]; pixels[j + 1] = img.data[i + 1]; pixels[j + 2] = img.data[i + 2];
  }
  const numEntries = 10;
  const ifdSize = 2 + numEntries * 12 + 4;
  const bitsOffset = 8 + ifdSize;
  const dataOffset = bitsOffset + 6;
  const buf = new ArrayBuffer(dataOffset + pixels.length);
  const dv = new DataView(buf);
  const u8 = new Uint8Array(buf);
  u8[0] = 0x49; u8[1] = 0x49; // 'II' little-endian
  dv.setUint16(2, 42, true);
  dv.setUint32(4, 8, true);
  dv.setUint16(8, numEntries, true);
  let o = 10;
  const entry = (tag: number, type: number, count: number, value: number) => {
    dv.setUint16(o, tag, true); dv.setUint16(o + 2, type, true); dv.setUint32(o + 4, count, true); dv.setUint32(o + 8, value, true); o += 12;
  };
  entry(256, 4, 1, w); // ImageWidth
  entry(257, 4, 1, h); // ImageLength
  entry(258, 3, 3, bitsOffset); // BitsPerSample -> [8,8,8]
  entry(259, 3, 1, 1); // Compression: none
  entry(262, 3, 1, 2); // Photometric: RGB
  entry(273, 4, 1, dataOffset); // StripOffsets
  entry(277, 3, 1, 3); // SamplesPerPixel
  entry(278, 4, 1, h); // RowsPerStrip
  entry(279, 4, 1, pixels.length); // StripByteCounts
  entry(284, 3, 1, 1); // PlanarConfiguration: chunky
  dv.setUint32(o, 0, true); // next IFD: none
  dv.setUint16(bitsOffset, 8, true); dv.setUint16(bitsOffset + 2, 8, true); dv.setUint16(bitsOffset + 4, 8, true);
  u8.set(pixels, dataOffset);
  return new Uint8Array(buf);
}

export async function pdfToImagesZip(
  bytes: Uint8Array,
  baseName: string,
  format: 'jpg' | 'png' | 'webp' | 'tiff',
  dpi = 200,
  onProgress?: (p: number) => void
): Promise<Blob> {
  if (!Number.isFinite(dpi) || dpi < 72 || dpi > 324) {
    throw new Error('DPI must be between 72 and 324 (1.0x–4.5x PDF render scale).');
  }
  const pdf = await loadPdfJs(bytes);
  try {
    if (pdf.numPages === 0) throw new Error('Cannot convert a 0-page PDF to images.');
    const scale = dpi / 72;
    const zip = new JSZip();
    for (let i = 1; i <= pdf.numPages; i++) {
      const canvas = await renderPageToCanvas(pdf, i, scale);
      const ext = format === 'tiff' ? 'tif' : format;
      if (format === 'tiff') {
        zip.file(`${stripExt(baseName)}_page_${String(i).padStart(3, '0')}.${ext}`, encodeTiff(canvas));
      } else {
        const mime = format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(mime, 0.95);
        const raw = Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0));
        zip.file(`${stripExt(baseName)}_page_${String(i).padStart(3, '0')}.${ext}`, raw);
      }
      onProgress?.(Math.round((i / pdf.numPages) * 100));
    }
    return zip.generateAsync({ type: 'blob' });
  } finally {
    try { await pdf.loadingTask.destroy(); } catch { /* ignore */ }
  }
}

export async function pdfToDocx(bytes: Uint8Array): Promise<Blob> {
  const pdf = await loadPdfJs(bytes);
  try {
    if (pdf.numPages === 0) throw new Error('Cannot convert a 0-page PDF to DOCX.');
    const pages = await extractAllPagesText(bytes);
    const children: Paragraph[] = [];
    for (let idx = 0; idx < pdf.numPages; idx++) {
      const txt = pages[idx] || '';
      children.push(new Paragraph({ children: [new TextRun({ text: `Page ${idx + 1}`, bold: true, size: 24 })] }));
      txt.split('\n').forEach((line) => {
        if (line.trim()) children.push(new Paragraph({ children: [new TextRun({ text: line, size: 22 })] }));
      });
      try {
        const canvas = await renderPageToCanvas(pdf, idx + 1, 2.0);
        const dataUrl = canvas.toDataURL('image/png');
        const raw = Uint8Array.from(atob(dataUrl.split(',')[1]), (c) => c.charCodeAt(0));
        const maxW = 600;
        const scale = Math.min(1, maxW / canvas.width);
        children.push(new Paragraph({
          children: [new ImageRun({ type: 'png', data: raw, transformation: { width: Math.round(canvas.width * scale), height: Math.round(canvas.height * scale) } })],
        }));
      } catch {
        // A page that cannot render still keeps its extracted text above.
      }
    }
    const doc = new Document({ sections: [{ children }] });
    return Packer.toBlob(doc);
  } finally {
    try { await pdf.loadingTask.destroy(); } catch { /* ignore */ }
  }
}

export async function pdfToExcelOrCsv(bytes: Uint8Array, format: 'xlsx' | 'csv'): Promise<Blob> {
  const pages = await extractAllPagesText(bytes);
  if (pages.length === 0) throw new Error('Cannot extract tabular data from a 0-page PDF.');
  const rows: string[][] = [];
  pages.forEach((p, idx) => {
    p.split('\n').forEach((line) => {
      const cells = line.split(/\s{2,}|\t/).map((s) => s.trim()).filter(Boolean);
      if (cells.length) rows.push([`P${idx + 1}`, ...cells]);
    });
  });
  if (format === 'csv') {
    const safeRows = rows.length ? rows : [['Page', 'Content'], ['P1', '(No text layer found)']];
    const csv = safeRows.map((r) => r.map((c) => csvCellSafe(c)).join(',')).join('\n');
    return new Blob([csv], { type: 'text/csv;charset=utf-8' });
  }
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows.length ? rows : [['Page', 'Content'], ['P1', '(No text layer found)']]);
  XLSX.utils.book_append_sheet(wb, ws, 'Extracted');
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  return new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

export async function pdfToPptx(bytes: Uint8Array): Promise<Blob> {
  const pdf = await loadPdfJs(bytes);
  try {
    if (pdf.numPages === 0) throw new Error('Cannot convert a 0-page PDF to PPTX.');
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_16x9';
    for (let i = 1; i <= pdf.numPages; i++) {
      const canvas = await renderPageToCanvas(pdf, i, 2.5);
      const dataUrl = canvas.toDataURL('image/png');
      const slide = pptx.addSlide();
      slide.addImage({ data: dataUrl, x: 0.2, y: 0.2, w: 9.6, h: 5.2, sizing: { type: 'contain', w: 9.6, h: 5.2 } });
    }
    return (await pptx.write({ outputType: 'blob' })) as Blob;
  } finally {
    try { await pdf.loadingTask.destroy(); } catch { /* ignore */ }
  }
}

export async function pdfToHtml(bytes: Uint8Array, title: string): Promise<string> {
  const pages = await extractAllPagesText(bytes);
  if (pages.length === 0) throw new Error('Cannot convert a 0-page PDF to HTML.');
  const sections = pages
    .map((p, i) => `<section class="page"><h2>Page ${i + 1}</h2><pre>${escapeHtml(p)}</pre></section>`)
    .join('\n');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>body{font-family:system-ui,sans-serif;max-width:860px;margin:2rem auto;padding:0 1rem;color:#111;background:#fafafa}.page{background:#fff;border:1px solid #e5e5e5;border-radius:10px;padding:1.5rem;margin-bottom:1.5rem}pre{white-space:pre-wrap;font-family:inherit;line-height:1.6}</style></head><body><h1>${escapeHtml(title)}</h1>${sections}</body></html>`;
}

export async function pdfToEpub(bytes: Uint8Array, title: string): Promise<Blob> {
  const pages = await extractAllPagesText(bytes);
  if (pages.length === 0) throw new Error('Cannot convert a 0-page PDF to EPUB.');
  const zip = new JSZip();
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  zip.file('META-INF/container.xml', `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`);
  const body = pages.map((p, i) => `<h2>Page ${i + 1}</h2><p>${escapeHtml(p).replace(/\n/g, '<br/>')}</p>`).join('');
  zip.file('OEBPS/chapter1.xhtml', `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>${escapeHtml(title)}</title></head><body>${body}</body></html>`);
  zip.file('OEBPS/content.opf', `<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${escapeHtml(title)}</dc:title><dc:language>en</dc:language></metadata><manifest><item id="ch1" href="chapter1.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="ch1"/></spine></package>`);
  return zip.generateAsync({ type: 'blob', mimeType: 'application/epub+zip' });
}

/** Realistic notebook-paper handwriting PDF generator (for Text to Handwriting & PDF to Handwriting) */
export async function textToHandwritingPdf(
  text: string,
  opts: { inkColor: string; ruled: boolean; marginLine: boolean; fontSize: number }
): Promise<Uint8Array> {
  if (!Number.isFinite(opts.fontSize) || opts.fontSize < 8 || opts.fontSize > 72) throw new Error('Handwriting font size must be between 8 and 72 px.');
  const safeInk = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test((opts.inkColor || '').trim()) ? opts.inkColor.trim() : '#1a237e';
  opts = { ...opts, inkColor: safeInk };
  const doc = await PDFDocument.create();
  const [pw, ph] = PageSizes.A4;
  const W = 1240;
  const H = 1754;
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const wrapped: string[] = [];
  const maxChars = Math.max(28, Math.floor(68 * (28 / opts.fontSize)));
  for (const line of lines) {
    if (!line.trim()) {
      wrapped.push('');
      continue;
    }
    const words = line.split(' ');
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).trim().length > maxChars && cur) {
        wrapped.push(cur);
        cur = w;
      } else {
        cur = (cur + ' ' + w).trim();
      }
    }
    if (cur) wrapped.push(cur);
  }
  const lineSpacing = Math.round(opts.fontSize * 1.9);
  const topMargin = 150;
  const linesPerPage = Math.max(10, Math.floor((H - topMargin - 100) / lineSpacing));

  for (let start = 0; start < Math.max(1, wrapped.length); start += linesPerPage) {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fcfbf7';
    ctx.fillRect(0, 0, W, H);
    if (opts.ruled) {
      ctx.strokeStyle = '#cfe0f5';
      ctx.lineWidth = 1.5;
      for (let y = topMargin; y < H - 70; y += lineSpacing) {
        ctx.beginPath();
        ctx.moveTo(40, y);
        ctx.lineTo(W - 40, y);
        ctx.stroke();
      }
    }
    if (opts.marginLine) {
      ctx.strokeStyle = '#e7a1a1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(155, 40);
      ctx.lineTo(155, H - 40);
      ctx.stroke();
    }
    ctx.fillStyle = opts.inkColor;
    ctx.font = `italic ${opts.fontSize}px "Segoe Script", "Bradley Hand", "Comic Sans MS", cursive`;
    const slice = wrapped.slice(start, start + linesPerPage);
    slice.forEach((ln, idx) => {
      const y = topMargin + idx * lineSpacing - 8;
      let x = opts.marginLine ? 175 : 85;
      for (const ch of ln) {
        const jx = (Math.sin(x * 0.13 + idx) * 0.7);
        const jy = (Math.cos(x * 0.19 + idx * 3) * 1.3);
        ctx.fillText(ch, x + jx, y + jy);
        x += ctx.measureText(ch).width + 0.6;
      }
    });
    const png = Uint8Array.from(atob(canvas.toDataURL('image/png').split(',')[1]), (c) => c.charCodeAt(0));
    const img = await doc.embedPng(png);
    const p = doc.addPage([pw, ph]);
    p.drawImage(img, { x: 0, y: 0, width: pw, height: ph });
  }
  return doc.save({ useObjectStreams: true });
}
