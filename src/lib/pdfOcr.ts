import { degrees, PDFDocument } from 'pdf-lib';
import { OPS, Util } from 'pdfjs-dist';
import type { PDFPageProxy } from 'pdfjs-dist';
import { loadPdfJs, renderPageToCanvas } from './pdfEngine';
import { loadTesseract } from './photoTextTesseract';

type Worker = {
  setParameters: (settings: Record<string, string>) => Promise<unknown>;
  recognize: (
    canvas: HTMLCanvasElement, options: { pdfTextOnly: true }, output: { text: true; pdf: true }
  ) => Promise<{ data: { text: string; confidence: number; pdf?: Uint8Array } }>;
  terminate: () => Promise<unknown>;
};

type TextContent = Awaited<ReturnType<PDFPageProxy['getTextContent']>>;

const bitmapOps = new Set([
  OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintInlineImageXObjectGroup,
  OPS.paintImageXObjectRepeat, OPS.paintImageMaskXObject, OPS.paintImageMaskXObjectGroup,
  OPS.paintImageMaskXObjectRepeat,
]);

/** Mask already-selectable text in the OCR copy, not in the exported PDF.
 * PDF.js text-layer coordinates follow the rendered crop and page rotation. */
function maskSelectableText(page: PDFPageProxy, content: TextContent, canvas: HTMLCanvasElement, scale: number) {
  const viewport = page.getViewport({ scale });
  const ctx = canvas.getContext('2d')!;
  ctx.save();
  ctx.fillStyle = '#fff';
  for (const item of content.items) {
    if (!('str' in item) || !item.str.trim()) continue;
    const style = content.styles[item.fontName];
    const tx = Util.transform(viewport.transform, item.transform);
    const angle = Math.atan2(tx[1], tx[0]) + (style?.vertical ? Math.PI / 2 : 0);
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const height = Math.hypot(tx[2], tx[3]);
    const length = (style?.vertical ? item.height : item.width) * scale;
    if (!Number.isFinite(height) || !Number.isFinite(length) || !height || length <= 0) continue;
    const ascent = Number.isFinite(style?.ascent) ? Math.max(.7, Math.min(1.2, style.ascent)) : .85;
    const descent = Number.isFinite(style?.descent) ? Math.min(-.1, Math.max(-.45, style.descent)) : -.25;
    const pad = Math.max(2, height * .1);
    const low = height * descent - pad, high = height * ascent + pad;
    const start = -pad, end = length + pad;
    const point = (along: number, above: number): [number, number] =>
      [tx[4] + along * dx + above * dy, tx[5] + along * dy - above * dx];
    ctx.beginPath();
    ctx.moveTo(...point(start, low));
    ctx.lineTo(...point(end, low));
    ctx.lineTo(...point(end, high));
    ctx.lineTo(...point(start, high));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

const normalizeText = (value: string) => value.normalize('NFKC').replace(/\s+/g, ' ').trim();

/** Reuse one language worker for the batch. Text-only inputs need no CDN request. */
export function createPdfOcrSession(language: string, layout: string) {
  let worker: Worker | undefined;
  return {
    async process(
      bytes: Uint8Array, onProgress: (message: string) => void,
      enhance?: (canvas: HTMLCanvasElement) => void,
    ) {
      const pdf = await loadPdfJs(bytes);
      const texts: string[] = [];
      let output: PDFDocument | undefined;
      let skipped = 0;
      let empty = 0;
      const confidence: number[] = [];
      try {
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          const embedded = content.items.map(item => 'str' in item ? item.str : '').join(' ').replace(/\s+/g, ' ').trim();
          if (embedded && !(await page.getOperatorList()).fnArray.some(op => bitmapOps.has(op))) {
            skipped++;
            texts.push(`--- Page ${i} (existing text) ---\n${embedded}`);
            onProgress(`page ${i}/${pdf.numPages}: existing text preserved.`);
            continue;
          }
          if (!worker) {
            onProgress('loading OCR language engine…');
            const engine = await loadTesseract();
            worker = await engine.createWorker(language) as Worker;
            await worker.setParameters({ tessedit_pageseg_mode: layout, preserve_interword_spaces: '1' });
          }
          onProgress(`scanning page ${i}/${pdf.numPages} (${language})…`);
          const scale = enhance ? 3 : 2.5;
          const canvas = await renderPageToCanvas(pdf, i, scale);
          let data: Awaited<ReturnType<Worker['recognize']>>['data'];
          try {
            if (embedded) maskSelectableText(page, content, canvas, scale);
            enhance?.(canvas);
            // Use Tesseract's invisible Unicode PDF layer rather than rasterizing again.
            ({ data } = await worker.recognize(canvas, { pdfTextOnly: true }, { text: true, pdf: true }));
          } finally {
            canvas.width = canvas.height = 0;
          }
          const recognized = data.text.trim();
          const score = Math.round(data.confidence || 0);
          confidence.push(score);
          if (embedded) texts.push(`--- Page ${i} (existing text) ---\n${embedded}`);
          if (!recognized || normalizeText(recognized) === normalizeText(embedded)) {
            empty++;
            if (!embedded) texts.push(`--- Page ${i} (no text detected) ---`);
            continue;
          }
          texts.push(`--- Page ${i} (OCR, confidence ${score}%) ---\n${recognized}`);
          if (!data.pdf?.length) throw new Error(`No searchable text layer was produced for page ${i}.`);
          output ??= await PDFDocument.load(bytes, { updateMetadata: false });
          const [layer] = await output.embedPdf(data.pdf, [0]);
          // PDF.js renders the rotated CropBox; map it back to unrotated
          // user space so the invisible text aligns with the original image.
          const vp = page.getViewport({ scale: 1 });
          const [x, y] = vp.convertToPdfPoint(0, vp.height);
          const [rightX, rightY] = vp.convertToPdfPoint(vp.width, vp.height);
          const [topX, topY] = vp.convertToPdfPoint(0, 0);
          output.getPage(i - 1).drawPage(layer, {
            x, y, width: Math.hypot(rightX - x, rightY - y), height: Math.hypot(topX - x, topY - y),
            rotate: degrees(vp.rotation),
          });
        }
        return {
          bytes: output ? await output.save({ updateFieldAppearances: false }) : bytes,
          text: texts.join('\n\n'), skipped, empty, scanned: confidence.length,
          mean: Math.round(confidence.reduce((a, b) => a + b, 0) / (confidence.length || 1)),
        };
      } finally {
        await pdf.loadingTask.destroy();
      }
    },
    async close() { await worker?.terminate(); },
  };
}
