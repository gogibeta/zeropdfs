import { degrees, PDFDocument } from 'pdf-lib';
import { loadPdfJs, renderPageToCanvas } from './pdfEngine';
import { loadTesseract } from './photoTextTesseract';

type Worker = {
  setParameters: (settings: Record<string, string>) => Promise<unknown>;
  recognize: (
    canvas: HTMLCanvasElement, options: { pdfTextOnly: true }, output: { text: true; pdf: true }
  ) => Promise<{ data: { text: string; confidence: number; pdf?: Uint8Array } }>;
  terminate: () => Promise<unknown>;
};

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
          const { items } = await page.getTextContent();
          const embedded = items.map(item => 'str' in item ? item.str : '').join(' ').replace(/\s+/g, ' ').trim();
          // Keep the original, including its fonts and links. A short page
          // number or running header alone isn't evidence of a full text layer.
          if (embedded.length >= 50) {
            skipped++;
            texts.push(`--- Page ${i} (text layer, no OCR needed) ---\n${embedded}`);
            onProgress(`page ${i}/${pdf.numPages} already has text, skipped OCR.`);
            continue;
          }
          if (!worker) {
            onProgress('loading OCR language engine…');
            const engine = await loadTesseract();
            worker = await engine.createWorker(language) as Worker;
            await worker.setParameters({ tessedit_pageseg_mode: layout, preserve_interword_spaces: '1' });
          }
          onProgress(`scanning page ${i}/${pdf.numPages} (${language})…`);
          const canvas = await renderPageToCanvas(pdf, i, enhance ? 3 : 2.5);
          enhance?.(canvas);
          // Tesseract 7 does not return data.words by default. Use its actual
          // text-only PDF layer (with Unicode mappings), never a re-encoded scan.
          const { data } = await worker.recognize(canvas, { pdfTextOnly: true }, { text: true, pdf: true });
          canvas.width = canvas.height = 0;
          const score = Math.round(data.confidence || 0);
          confidence.push(score);
          texts.push(`--- Page ${i} (confidence ${score}%) ---\n${data.text.trim()}`);
          if (!data.text.trim()) { empty++; continue; }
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
