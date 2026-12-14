import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PDFDocument, PDFName, PDFNumber, PDFArray, PDFDict, PDFHexString, PDFRef, PDFString } from 'pdf-lib';
import type { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import { createPdfJsLoadingTask, renderPageToCanvas } from '../lib/pdfEngine';
import { ensureDecrypted } from '../lib/qpdfDecrypt';
import { clearDownloadIfCurrent, downloadBlob, formatBytes, stripExt } from '../lib/sanitize';

export const STUDENT_PDF_BATCH_SLUGS = new Set([
  'deskew-pdf',
  'grayscale-pdf',
  'pdf-bookmarks-creator',
  'study-timetable-builder',
  'spaced-revision-planner',
  'readability-score-checker',
]);

function canvasToBlob(canvas: HTMLCanvasElement, mime: 'image/jpeg' | 'image/png', quality = 0.95): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode rendered page image.'));
    }, mime, quality);
  });
}

async function withRasterPdf<T>(
  file: File, use: (pdf: Awaited<ReturnType<typeof createPdfJsLoadingTask>['promise']>) => Promise<T>,
): Promise<T> {
  const bytes = await ensureDecrypted(new Uint8Array(await file.arrayBuffer()));
  const task = createPdfJsLoadingTask(bytes);
  try {
    return await use(await task.promise);
  } finally {
    // In the pinned PDF.js release the loading task, not the document
    // proxy, owns the worker even when opening the document rejects.
    // Teardown must not mask an open or render outcome.
    await task.destroy().catch(() => console.warn('Could not release the local PDF reader.'));
  }
}

async function appendRasterPage(
  output: PDFDocument, source: HTMLCanvasElement, width: number, height: number, quality: 'jpeg95' | 'png',
) {
  const png = quality === 'png';
  const blob = await canvasToBlob(source, png ? 'image/png' : 'image/jpeg');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const image = png ? await output.embedPng(bytes) : await output.embedJpg(bytes);
  output.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
}

const rasterOutputNotice = 'Exports the visible pages as images at the same page size. Searchable text, links, forms, bookmarks and signatures are not carried over. The original file is not changed.';

function estimateSkewAngle(srcCanvas: HTMLCanvasElement): number {
  const maxDim = 420;
  const scale = Math.min(1, maxDim / Math.max(srcCanvas.width, srcCanvas.height));
  const w = Math.max(32, Math.round(srcCanvas.width * scale));
  const h = Math.max(32, Math.round(srcCanvas.height * scale));
  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const ctx = tmp.getContext('2d');
  if (!ctx) return 0;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(srcCanvas, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  let sumLum = 0;
  const total = w * h;
  const lum = new Uint8Array(total);
  for (let i = 0, p = 0; i < total; i++, p += 4) {
    const y = Math.round(0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2]);
    lum[i] = y;
    sumLum += y;
  }
  const thresh = Math.min(200, Math.max(90, Math.round((sumLum / total) * 0.78)));
  const ptsX: number[] = [];
  const ptsY: number[] = [];
  const cx = w / 2;
  const cy = h / 2;
  const step = total > 90000 ? 2 : 1;
  for (let y = 4; y < h - 4; y += step) {
    const rowOff = y * w;
    for (let x = 4; x < w - 4; x += step) {
      if (lum[rowOff + x] < thresh) {
        ptsX.push(x - cx);
        ptsY.push(y - cy);
      }
    }
  }
  if (ptsX.length < 40) return 0;

  const scoreAngle = (deg: number): number => {
    const rad = (deg * Math.PI) / 180;
    const sinA = Math.sin(rad);
    const cosA = Math.cos(rad);
    // When using a coarser sampling grid, match the projection bin to
    // that grid. One-pixel bins make every other row empty at zero skew,
    // artificially inflating the score for leaving a tilted page alone.
    const bins = new Int32Array(Math.ceil(h / step) + 64);
    const offset = Math.floor(bins.length / 2);
    for (let i = 0; i < ptsX.length; i++) {
      const ry = Math.round((ptsX[i] * sinA + ptsY[i] * cosA) / step) + offset;
      if (ry >= 0 && ry < bins.length) bins[ry]++;
    }
    let sumSq = 0;
    for (let i = 1; i < bins.length; i++) {
      const diff = bins[i] - bins[i - 1];
      sumSq += diff * diff;
    }
    return sumSq;
  };

  let bestAngle = 0;
  let bestScore = scoreAngle(0);
  for (let a = -15; a <= 15; a += 1) {
    const sc = scoreAngle(a);
    if (sc > bestScore) {
      bestScore = sc;
      bestAngle = a;
    }
  }
  const coarseBest = bestAngle;
  for (let a = coarseBest - 1.2; a <= coarseBest + 1.2; a += 0.2) {
    const rounded = Math.round(a * 10) / 10;
    const sc = scoreAngle(rounded);
    if (sc > bestScore) {
      bestScore = sc;
      bestAngle = rounded;
    }
  }
  return Math.abs(bestAngle) < 0.3 ? 0 : Math.round(bestAngle * 10) / 10;
}

function drawRotatedCanvas(src: HTMLCanvasElement, angleDeg: number): HTMLCanvasElement {
  if (angleDeg === 0) return src;
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, out.width, out.height);
  const radians = (angleDeg * Math.PI) / 180;
  const sin = Math.abs(Math.sin(radians));
  const cos = Math.abs(Math.cos(radians));
  // Fit the rotated corners inside the existing visible page size. Rotating
  // on a fixed canvas without this would remove content near its edges.
  const fit = Math.min(1, out.width / (src.width * cos + src.height * sin),
    out.height / (src.width * sin + src.height * cos));
  ctx.save();
  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate(radians);
  ctx.scale(fit, fit);
  ctx.drawImage(src, -src.width / 2, -src.height / 2);
  ctx.restore();
  return out;
}

function applyGrayscaleFilter(
  src: HTMLCanvasElement,
  mode: 'standard' | 'ink-saver' | 'pure-bw',
  threshold: number,
  contrast: number
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d')!;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, out.width, out.height);
  const d = img.data;
  const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));
  for (let i = 0; i < d.length; i += 4) {
    let gray = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    if (contrast !== 0) gray = factor * (gray - 128) + 128;
    if (mode === 'ink-saver') {
      if (gray > 215) gray = 255;
      else if (gray < 140) gray = Math.max(0, gray * 0.85);
    } else if (mode === 'pure-bw') {
      gray = gray >= threshold ? 255 : 0;
    }
    const v = Math.max(0, Math.min(255, Math.round(gray)));
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

function DeskewPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [mode, setMode] = useState<'auto' | 'manual'>('auto');
  const [manualAngle, setManualAngle] = useState(0);
  const [qualityMode, setQualityMode] = useState<'jpeg95' | 'png'>('jpeg95');
  const [showGrid, setShowGrid] = useState(true);
  const [detectedAngle, setDetectedAngle] = useState<number | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [outBlob, setOutBlob] = useState<{ blob: Blob; name: string; angles: number[] } | null>(null);
  const page1CanvasRef = useRef<HTMLCanvasElement | null>(null);
  const selection = useRef(0);

  const handleFiles = async (list: File[]) => {
    const id = ++selection.current;
    const f = list[0] ?? null;
    setFile(f);
    setPageCount(0);
    setDetectedAngle(null);
    setPreviewUrl('');
    page1CanvasRef.current = null;
    setError('');
    setOutBlob(null);
    setProgress('');
    if (!f) return;
    setProgress('Analyzing page alignment...');
    try {
      const { count, c1 } = await withRasterPdf(f, async (pdf) => ({
        count: pdf.numPages, c1: await renderPageToCanvas(pdf, 1, 1.4),
      }));
      if (selection.current !== id) return;
      page1CanvasRef.current = c1;
      const autoDeg = estimateSkewAngle(c1);
      setDetectedAngle(autoDeg);
      setManualAngle(autoDeg);
      const rotated = drawRotatedCanvas(c1, autoDeg);
      setPreviewUrl(rotated.toDataURL('image/jpeg', 0.9));
      setPageCount(count);
      setProgress(`Loaded ${count} page${count === 1 ? '' : 's'} — detected page 1 skew: ${autoDeg > 0 ? '+' : ''}${autoDeg}°`);
    } catch (e: any) {
      if (selection.current !== id) return;
      setError(e?.message || 'Could not read this PDF file.');
      setProgress('');
    }
  };

  useEffect(() => {
    const c1 = page1CanvasRef.current;
    if (!c1) return;
    const deg = mode === 'auto' ? (detectedAngle ?? 0) : manualAngle;
    setPreviewUrl(drawRotatedCanvas(c1, deg).toDataURL('image/jpeg', 0.9));
  }, [mode, manualAngle, detectedAngle]);

  const runDeskew = async () => {
    if (!file || pageCount === 0 || busy) return;
    const id = selection.current;
    setBusy(true);
    setError('');
    setOutBlob(null);
    try {
      const angles: number[] = [];
      const saved = await withRasterPdf(file, async (pdf) => {
        const output = await PDFDocument.create();
        for (let p = 1; p <= pdf.numPages; p++) {
          if (selection.current !== id) return null;
          setProgress(`Straightening page ${p} of ${pdf.numPages}...`);
          const page = await pdf.getPage(p);
          const { width, height } = page.getViewport({ scale: 1 });
          const hiCanvas = await renderPageToCanvas(pdf, p, 3);
          const deg = mode === 'auto' ? estimateSkewAngle(hiCanvas) : manualAngle;
          angles.push(deg);
          const straight = deg !== 0 ? drawRotatedCanvas(hiCanvas, deg) : hiCanvas;
          await appendRasterPage(output, straight, width, height, qualityMode);
        }
        return output.save();
      });
      if (!saved || selection.current !== id) return;
      const blob = new Blob([saved], { type: 'application/pdf' });
      const outName = `${stripExt(file.name)}-deskewed.pdf`;
      setOutBlob({ blob, name: outName, angles });
      downloadBlob(blob, outName);
      setProgress(`Deskewed ${angles.length} page${angles.length === 1 ? '' : 's'} (${formatBytes(blob.size)})`);
    } catch (e: any) {
      if (selection.current !== id) return;
      setProgress('');
      setError(e?.message || 'Failed to deskew PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 text-sm">
      <DropZone accept=".pdf,application/pdf" files={file ? [file] : []} onFiles={handleFiles} label="Drop a crooked or scanned PDF to straighten" />
      {file && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold">{file.name}</span>
              <span className="text-xs text-zinc-500">{pageCount} pages • {formatBytes(file.size)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setMode('auto')} className={mode === 'auto' ? 'btn-primary min-h-[44px]' : 'btn-secondary min-h-[44px]'}>Auto-detect per page</button>
              <button type="button" onClick={() => setMode('manual')} className={mode === 'manual' ? 'btn-primary min-h-[44px]' : 'btn-secondary min-h-[44px]'}>Manual angle</button>
            </div>
            {mode === 'manual' ? (
              <label className="block space-y-1">
                <span className="flex justify-between text-xs font-medium"><span>Correction angle</span><span className="font-mono">{manualAngle > 0 ? '+' : ''}{manualAngle.toFixed(1)}°</span></span>
                <input type="range" min={-15} max={15} step={0.1} value={manualAngle} onChange={(e) => setManualAngle(Number(e.currentTarget.value))} className="w-full" />
              </label>
            ) : (
              <p className="text-xs text-zinc-500">Detected page 1 correction: <strong className="font-mono">{detectedAngle !== null ? `${detectedAngle > 0 ? '+' : ''}${detectedAngle}°` : '0°'}</strong>. Each page is analyzed individually.</p>
            )}
            <label className="block space-y-1">
              <span className="text-xs font-medium">Output image quality</span>
              <select value={qualityMode} onChange={(e) => setQualityMode(e.currentTarget.value as 'jpeg95' | 'png')} className="input-field">
                <option value="jpeg95">High-resolution JPEG (95% quality, balanced size)</option>
                <option value="png">Lossless PNG (maximum crispness, larger file)</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.currentTarget.checked)} />
              <span>Show alignment grid on preview</span>
            </label>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button type="button" disabled={busy || pageCount === 0} onClick={runDeskew} className="btn-primary min-h-[44px]">{busy ? 'Straightening...' : 'Deskew & Download PDF'}</button>
              {outBlob && <button type="button" onClick={() => downloadBlob(outBlob.blob, outBlob.name)} className="btn-secondary min-h-[44px]">Download Again ({formatBytes(outBlob.blob.size)})</button>}
            </div>
            <p className="text-xs text-zinc-500">{rasterOutputNotice} Rotated pages are scaled down as needed so no corners are clipped.</p>
            {progress && <p id="react-status-line" className="text-xs text-emerald-500">{progress}</p>}
            {error && <p className="text-xs text-red-500">{error}</p>}
            {outBlob && (
              <div className="rounded-lg bg-zinc-100 dark:bg-zinc-900 p-2.5 text-xs">
                <strong>Applied angles:</strong> {outBlob.angles.slice(0, 12).map((a, i) => `P${i + 1}: ${a > 0 ? '+' : ''}${a}°`).join(', ')}
                {outBlob.angles.length > 12 ? ` (+${outBlob.angles.length - 12} more)` : ''}
              </div>
            )}
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2">
            <div className="text-xs font-semibold">Page 1 straightened preview</div>
            {previewUrl ? (
              <div className="relative overflow-hidden rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white">
                <img src={previewUrl} alt="Deskewed page 1 preview" className="w-full max-h-[420px] object-contain" />
                {showGrid && <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ backgroundImage: 'linear-gradient(to bottom, rgba(58,149,245,0.22) 1px, transparent 1px), linear-gradient(to right, rgba(58,149,245,0.16) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />}
              </div>
            ) : <div className="text-xs text-zinc-500 py-12 text-center">Preview will appear here</div>}
          </div>
        </div>
      )}
    </div>
  );
}

function GrayscalePdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [grayMode, setGrayMode] = useState<'standard' | 'ink-saver' | 'pure-bw'>('standard');
  const [threshold, setThreshold] = useState(165);
  const [contrast, setContrast] = useState(10);
  const [qualityMode, setQualityMode] = useState<'jpeg95' | 'png'>('jpeg95');
  const [previewUrl, setPreviewUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [outBlob, setOutBlob] = useState<{ blob: Blob; name: string } | null>(null);
  const page1CanvasRef = useRef<HTMLCanvasElement | null>(null);
  const selection = useRef(0);

  const handleFiles = async (list: File[]) => {
    const id = ++selection.current;
    const f = list[0] ?? null;
    setFile(f);
    setPageCount(0);
    setPreviewUrl('');
    page1CanvasRef.current = null;
    setError('');
    setOutBlob(null);
    setProgress('');
    if (!f) return;
    setProgress('Loading page preview...');
    try {
      const { count, c1 } = await withRasterPdf(f, async (pdf) => ({
        count: pdf.numPages, c1: await renderPageToCanvas(pdf, 1, 1.4),
      }));
      if (selection.current !== id) return;
      page1CanvasRef.current = c1;
      setPreviewUrl(applyGrayscaleFilter(c1, grayMode, threshold, contrast).toDataURL('image/jpeg', 0.9));
      setPageCount(count);
      setProgress(`Loaded ${count} page${count === 1 ? '' : 's'} — ready to convert`);
    } catch (e: any) {
      if (selection.current !== id) return;
      setError(e?.message || 'Could not read this PDF file.');
      setProgress('');
    }
  };

  useEffect(() => {
    const c1 = page1CanvasRef.current;
    if (!c1) return;
    setPreviewUrl(applyGrayscaleFilter(c1, grayMode, threshold, contrast).toDataURL('image/jpeg', 0.9));
  }, [grayMode, threshold, contrast, pageCount]);

  const runGrayscale = async () => {
    if (!file || pageCount === 0 || busy) return;
    const id = selection.current;
    setBusy(true);
    setError('');
    setOutBlob(null);
    try {
      const saved = await withRasterPdf(file, async (pdf) => {
        const output = await PDFDocument.create();
        for (let p = 1; p <= pdf.numPages; p++) {
          if (selection.current !== id) return null;
          setProgress(`Converting page ${p} of ${pdf.numPages} to grayscale...`);
          const page = await pdf.getPage(p);
          const { width, height } = page.getViewport({ scale: 1 });
          const hiCanvas = await renderPageToCanvas(pdf, p, 3);
          const grayCanvas = applyGrayscaleFilter(hiCanvas, grayMode, threshold, contrast);
          await appendRasterPage(output, grayCanvas, width, height, qualityMode);
        }
        return output.save();
      });
      if (!saved || selection.current !== id) return;
      const blob = new Blob([saved], { type: 'application/pdf' });
      const outName = `${stripExt(file.name)}-grayscale.pdf`;
      setOutBlob({ blob, name: outName });
      downloadBlob(blob, outName);
      setProgress(`Converted ${pageCount} page${pageCount === 1 ? '' : 's'} to grayscale (${formatBytes(blob.size)})`);
    } catch (e: any) {
      if (selection.current !== id) return;
      setProgress('');
      setError(e?.message || 'Failed to convert PDF to grayscale.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 text-sm">
      <DropZone accept=".pdf,application/pdf" files={file ? [file] : []} onFiles={handleFiles} label="Drop a color PDF to convert to grayscale or print-ready black & white" />
      {file && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold">{file.name}</span>
              <span className="text-xs text-zinc-500">{pageCount} pages • {formatBytes(file.size)}</span>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-medium">Conversion profile</span>
              <select value={grayMode} onChange={(e) => setGrayMode(e.currentTarget.value as 'standard' | 'ink-saver' | 'pure-bw')} className="input-field">
                <option value="standard">Standard Grayscale (smooth shades, best for photos & charts)</option>
                <option value="ink-saver">High-Contrast Ink Saver (whitened background for cheap printing)</option>
                <option value="pure-bw">Pure Black & White (crisp threshold for text & lecture notes)</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="flex justify-between text-xs font-medium"><span>Contrast adjustment</span><span className="font-mono">{contrast > 0 ? `+${contrast}` : contrast}</span></span>
              <input type="range" min={-40} max={80} value={contrast} onChange={(e) => setContrast(Number(e.currentTarget.value))} className="w-full" />
            </label>
            {grayMode === 'pure-bw' && (
              <label className="block space-y-1">
                <span className="flex justify-between text-xs font-medium"><span>Black/white cutoff threshold</span><span className="font-mono">{threshold}</span></span>
                <input type="range" min={80} max={220} value={threshold} onChange={(e) => setThreshold(Number(e.currentTarget.value))} className="w-full" />
              </label>
            )}
            <label className="block space-y-1">
              <span className="text-xs font-medium">Output image quality</span>
              <select value={qualityMode} onChange={(e) => setQualityMode(e.currentTarget.value as 'jpeg95' | 'png')} className="input-field">
                <option value="jpeg95">High-resolution JPEG (95% quality, smaller file)</option>
                <option value="png">Lossless PNG (sharpest text & diagrams)</option>
              </select>
            </label>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button type="button" disabled={busy || pageCount === 0} onClick={runGrayscale} className="btn-primary min-h-[44px]">{busy ? 'Converting...' : 'Convert to Grayscale PDF'}</button>
              {outBlob && <button type="button" onClick={() => downloadBlob(outBlob.blob, outBlob.name)} className="btn-secondary min-h-[44px]">Download Again ({formatBytes(outBlob.blob.size)})</button>}
            </div>
            <p className="text-xs text-zinc-500">{rasterOutputNotice}</p>
            {progress && <p id="react-status-line" className="text-xs text-emerald-500">{progress}</p>}
            {error && <p className="text-xs text-red-500">{error}</p>}
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2">
            <div className="text-xs font-semibold">Live page 1 grayscale preview</div>
            {previewUrl ? (
              <div className="overflow-hidden rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white">
                <img src={previewUrl} alt="Grayscale page 1 preview" className="w-full max-h-[420px] object-contain" />
              </div>
            ) : <div className="text-xs text-zinc-500 py-12 text-center">Preview will appear here</div>}
          </div>
        </div>
      )}
    </div>
  );
}

type NamedBookmarkToken = PDFName | PDFString | PDFHexString;
type NamedBookmarkTarget = { token: NamedBookmarkToken; page: number };

interface BookmarkEntry {
  id: string;
  title: string;
  page: number;
  level: 0 | 1 | 2;
  namedTarget?: NamedBookmarkTarget;
}

class UnresolvedNamedBookmark extends Error {
  constructor() { super('Could not resolve a named bookmark destination. No PDF was created.'); }
}

async function readExistingOutlines(pdfDoc: PDFDocument, bytes: Uint8Array): Promise<BookmarkEntry[]> {
  const result: BookmarkEntry[] = [];
  let namedTask: ReturnType<typeof createPdfJsLoadingTask> | undefined;
  try {
    const context = pdfDoc.context;
    const pages = pdfDoc.getPages();
    const pageRefMap = new Map<string, number>();
    pages.forEach((p, idx) => pageRefMap.set(p.ref.toString(), idx + 1));

    const outlinesObj = pdfDoc.catalog.lookup(PDFName.of('Outlines'));
    if (!(outlinesObj instanceof PDFDict)) return result;

    const resolveDestPage = async (item: PDFDict): Promise<Pick<BookmarkEntry, 'page' | 'namedTarget'>> => {
      let dest = item.lookup(PDFName.of('Dest'));
      let local = true;
      if (!dest) {
        const action = item.lookup(PDFName.of('A'));
        if (action instanceof PDFDict) {
          dest = action.lookup(PDFName.of('D'));
          const kind = action.lookup(PDFName.of('S'));
          local = kind instanceof PDFName && kind.decodeText() === 'GoTo';
        }
      }
      if (local && (dest instanceof PDFName || dest instanceof PDFString || dest instanceof PDFHexString)) {
        try {
          namedTask ??= createPdfJsLoadingTask(bytes);
          const pdf = await namedTask.promise;
          const named = await pdf.getDestination(dest.decodeText());
          const first = named?.[0];
          const index = typeof first === 'number' ? first : first ? await pdf.getPageIndex(first) : -1;
          if (!Number.isInteger(index) || index < 0 || index >= pages.length) throw new UnresolvedNamedBookmark();
          // Keep the name, not just its page number. The existing catalog entry
          // also carries its view mode, coordinates and zoom.
          return { page: index + 1, namedTarget: { token: dest, page: index + 1 } };
        } catch { throw new UnresolvedNamedBookmark(); }
      }
      if (dest instanceof PDFArray && dest.size() > 0) {
        const first = dest.get(0);
        if (first instanceof PDFRef) return { page: pageRefMap.get(first.toString()) || 1 };
      }
      return { page: 1 };
    };

    const walk = async (firstRef: any, level: number) => {
      let cur = firstRef;
      let guard = 0;
      while (cur && guard < 400) {
        guard++;
        const dict = cur instanceof PDFRef ? context.lookup(cur) : cur;
        if (!(dict instanceof PDFDict)) break;
        const titleObj = dict.lookup(PDFName.of('Title'));
        let title = 'Untitled';
        if (titleObj instanceof PDFString || titleObj instanceof PDFHexString) title = titleObj.decodeText();
        result.push({
          id: `bm_${result.length}_${Math.random().toString(36).slice(2, 6)}`,
          title,
          ...await resolveDestPage(dict),
          level: Math.min(2, Math.max(0, level)) as 0 | 1 | 2,
        });
        const child = dict.get(PDFName.of('First'));
        if (child) await walk(child, level + 1);
        cur = dict.get(PDFName.of('Next'));
      }
    };

    const first = outlinesObj.get(PDFName.of('First'));
    if (first) await walk(first, 0);
  } catch (e) {
    if (e instanceof UnresolvedNamedBookmark) throw e;
  } finally {
    if (namedTask) await namedTask.destroy().catch(() => undefined);
  }
  return result;
}

function writeOutlinesToPdf(pdfDoc: PDFDocument, entries: BookmarkEntry[]): void {
  const context = pdfDoc.context;
  const pages = pdfDoc.getPages();
  if (!entries.length || !pages.length) {
    pdfDoc.catalog.delete(PDFName.of('Outlines'));
    return;
  }
  interface TreeNode { title: string; page: number; namedTarget?: NamedBookmarkTarget; children: TreeNode[]; }
  const roots: TreeNode[] = [];
  const stack: Array<{ level: number; node: TreeNode }> = [];
  for (const e of entries) {
    const cleanPage = Math.max(1, Math.min(pages.length, Math.round(e.page || 1)));
    const node: TreeNode = { title: e.title.trim() || `Page ${cleanPage}`, page: cleanPage, namedTarget: e.namedTarget, children: [] };
    while (stack.length && stack[stack.length - 1].level >= e.level) stack.pop();
    if (stack.length === 0) roots.push(node);
    else stack[stack.length - 1].node.children.push(node);
    stack.push({ level: e.level, node });
  }

  const outlinesDict = context.obj({ Type: PDFName.of('Outlines') }) as PDFDict;
  const outlinesRef = context.register(outlinesDict);

  const buildLevel = (nodes: TreeNode[], parentRef: PDFRef): { first: PDFRef; last: PDFRef; visibleCount: number } => {
    const dicts: PDFDict[] = [];
    const refs: PDFRef[] = [];
    for (const n of nodes) {
      const pageRef = pages[n.page - 1].ref;
      const dest = n.namedTarget?.page === n.page ? n.namedTarget.token : context.obj([pageRef, PDFName.of('Fit')]);
      const d = context.obj({ Title: PDFHexString.fromText(n.title), Parent: parentRef, Dest: dest }) as PDFDict;
      const r = context.register(d);
      dicts.push(d);
      refs.push(r);
    }
    let totalCount = nodes.length;
    for (let i = 0; i < nodes.length; i++) {
      if (i > 0) dicts[i].set(PDFName.of('Prev'), refs[i - 1]);
      if (i < nodes.length - 1) dicts[i].set(PDFName.of('Next'), refs[i + 1]);
      if (nodes[i].children.length > 0) {
        const sub = buildLevel(nodes[i].children, refs[i]);
        dicts[i].set(PDFName.of('First'), sub.first);
        dicts[i].set(PDFName.of('Last'), sub.last);
        dicts[i].set(PDFName.of('Count'), PDFNumber.of(sub.visibleCount));
        totalCount += sub.visibleCount;
      }
    }
    return { first: refs[0], last: refs[refs.length - 1], visibleCount: totalCount };
  };

  const built = buildLevel(roots, outlinesRef);
  outlinesDict.set(PDFName.of('First'), built.first);
  outlinesDict.set(PDFName.of('Last'), built.last);
  outlinesDict.set(PDFName.of('Count'), PDFNumber.of(built.visibleCount));
  pdfDoc.catalog.set(PDFName.of('Outlines'), outlinesRef);
  pdfDoc.catalog.set(PDFName.of('PageMode'), PDFName.of('UseOutlines'));
}

function PdfBookmarksCreatorTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newPage, setNewPage] = useState(1);
  const [newLevel, setNewLevel] = useState<0 | 1 | 2>(0);
  const [bulkText, setBulkText] = useState('');
  const [showBulk, setShowBulk] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [outBlob, setOutBlob] = useState<{ blob: Blob; name: string } | null>(null);
  const selection = useRef(0);
  const renderedSelection = selection.current;
  const ownDownload = useRef<Blob | null>(null);
  useEffect(() => () => {
    selection.current++;
    if (ownDownload.current) clearDownloadIfCurrent(ownDownload.current);
  }, []);

  const handleFiles = async (list: File[]) => {
    const generation = ++selection.current;
    const f = list[0] ?? null;
    setFile(f);
    setError('');
    setStatus(f ? 'Reading bookmarks…' : '');
    setPdfBytes(null);
    setPageCount(0);
    setBookmarks([]);
    setNewPage(1);
    if (ownDownload.current) clearDownloadIfCurrent(ownDownload.current);
    ownDownload.current = null;
    setOutBlob(null);
    if (!f) return;
    try {
      const raw = new Uint8Array(await f.arrayBuffer());
      const decrypted = await ensureDecrypted(raw);
      const doc = await PDFDocument.load(decrypted, { ignoreEncryption: true });
      const count = doc.getPageCount();
      if (generation !== selection.current) return;
      const existing = await readExistingOutlines(doc, decrypted);
      if (generation !== selection.current) return;
      setPdfBytes(decrypted);
      setPageCount(count);
      if (existing.length > 0) {
        setBookmarks(existing);
        setStatus(`Loaded ${count} pages and ${existing.length} existing bookmarks.`);
      } else {
        setBookmarks([
          { id: 'bm_init_1', title: 'Cover / Introduction', page: 1, level: 0 },
          ...(count > 1 ? [{ id: 'bm_init_2', title: 'Section 2', page: Math.min(2, count), level: 0 as const }] : []),
        ]);
        setStatus(`Loaded ${count} pages (no existing bookmarks found — starter entries added).`);
      }
    } catch (e: any) {
      if (generation !== selection.current) return;
      setStatus('');
      setError(e?.message || 'Could not load PDF file.');
    }
  };

  const addBookmark = () => {
    if (!newTitle.trim()) return;
    setBookmarks((prev) => [
      ...prev,
      { id: `bm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, title: newTitle.trim(), page: Math.max(1, Math.min(pageCount || 1, newPage)), level: newLevel },
    ]);
    setNewTitle('');
    setNewPage((p) => Math.min(pageCount || 1, p + 1));
  };

  const importBulk = () => {
    const lines = bulkText.split(/\r?\n/).filter((l) => l.trim());
    const parsed: BookmarkEntry[] = [];
    for (const line of lines) {
      const spaces = (line.match(/^(\s+)/)?.[1] || '').length;
      const level = (spaces >= 4 ? 2 : spaces >= 2 ? 1 : 0) as 0 | 1 | 2;
      const parts = line.trim().split('|');
      const title = (parts[0] || '').trim();
      const pg = Math.max(1, Math.min(pageCount || 9999, parseInt(parts[1] || '1', 10) || 1));
      if (title) parsed.push({ id: `bm_bulk_${parsed.length}_${Date.now()}`, title, page: pg, level });
    }
    if (parsed.length) {
      setBookmarks((prev) => [...prev, ...parsed]);
      setBulkText('');
      setShowBulk(false);
    }
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    setBookmarks((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const saveBookmarkedPdf = async () => {
    if (!pdfBytes || !file || renderedSelection !== selection.current) return;
    const generation = selection.current;
    setError('');
    try {
      const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
      writeOutlinesToPdf(doc, bookmarks);
      const saved = await doc.save();
      if (generation !== selection.current) return;
      const blob = new Blob([saved], { type: 'application/pdf' });
      const outName = `${stripExt(file.name)}-bookmarked.pdf`;
      ownDownload.current = blob;
      setOutBlob({ blob, name: outName });
      downloadBlob(blob, outName);
      setStatus(`Saved ${bookmarks.length} lossless bookmarks into ${outName} (${formatBytes(blob.size)})`);
    } catch (e: any) {
      if (generation !== selection.current) return;
      setError(e?.message || 'Could not write bookmarks to PDF.');
    }
  };

  return (
    <div className="space-y-4 text-sm">
      <DropZone accept=".pdf,application/pdf" files={file ? [file] : []} onFiles={handleFiles} label="Drop a PDF to add, nest, or edit clickable sidebar bookmarks (100% lossless)" />
      {file && (
        <div className="space-y-4 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><span className="font-semibold">{file.name}</span><span className="ml-2 text-xs text-zinc-500">{pageCount} pages • {bookmarks.length} bookmarks</span></div>
            <button type="button" onClick={() => setShowBulk((v) => !v)} className="btn-secondary text-xs min-h-[36px]">{showBulk ? 'Hide Bulk Import' : 'Bulk Import Outline'}</button>
          </div>
          {showBulk && (
            <div className="space-y-2 rounded-lg border border-zinc-200 dark:border-zinc-800 p-3">
              <p className="text-xs text-zinc-500">Enter one bookmark per line as <code className="font-mono">Title | Page</code>. Add 2 leading spaces for a sub-section or 4 spaces for a nested sub-topic.</p>
              <textarea rows={4} value={bulkText} onChange={(e) => setBulkText(e.currentTarget.value)} placeholder={'Chapter 1: Introduction | 1\n  1.1 Background | 2\nChapter 2: Methodology | 5'} className="input-field font-mono text-xs" />
              <button type="button" onClick={importBulk} className="btn-secondary text-xs min-h-[36px]">Add Lines to Outline</button>
            </div>
          )}
          <div className="grid gap-2 sm:grid-cols-12">
            <input value={newTitle} onChange={(e) => setNewTitle(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && addBookmark()} placeholder="Bookmark title (e.g. Chapter 1: Thermodynamics)" className="input-field sm:col-span-6" aria-label="New bookmark title" />
            <input type="number" min={1} max={pageCount} value={newPage} onChange={(e) => setNewPage(Number(e.currentTarget.value))} className="input-field sm:col-span-2" aria-label="Target page number" />
            <select value={newLevel} onChange={(e) => setNewLevel(Number(e.currentTarget.value) as 0 | 1 | 2)} className="input-field sm:col-span-2" aria-label="Bookmark nesting level">
              <option value={0}>Chapter</option><option value={1}>Sub-section</option><option value={2}>Sub-topic</option>
            </select>
            <button type="button" onClick={addBookmark} className="btn-secondary sm:col-span-2 min-h-[44px]">Add</button>
          </div>
          <div className="space-y-2">
            {bookmarks.length === 0 ? (
              <p className="text-xs text-zinc-500 py-4 text-center">No bookmarks yet. Add one above or use Bulk Import.</p>
            ) : bookmarks.map((b, i) => (
              <div key={b.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 p-2" style={{ marginLeft: `${b.level * 20}px` }}>
                <input value={b.title} onChange={(e) => { const val = e.currentTarget.value; setBookmarks((prev) => prev.map((x) => (x.id === b.id ? { ...x, title: val } : x))); }} className="input-field flex-1 min-w-[160px]" aria-label={`Bookmark ${i + 1} title`} />
                <label className="flex items-center gap-1 text-xs"><span>Pg</span><input type="number" min={1} max={pageCount} value={b.page} onChange={(e) => { const val = Math.max(1, Math.min(pageCount, Number(e.currentTarget.value) || 1)); setBookmarks((prev) => prev.map((x) => (x.id === b.id && val !== x.page ? { ...x, page: val, namedTarget: undefined } : x))); }} className="input-field w-16" /></label>
                <button type="button" title="Outdent" onClick={() => setBookmarks((prev) => prev.map((x) => (x.id === b.id ? { ...x, level: Math.max(0, x.level - 1) as 0 | 1 | 2 } : x)))} className="btn-secondary px-2 py-1 text-xs">←</button>
                <button type="button" title="Indent" onClick={() => setBookmarks((prev) => prev.map((x) => (x.id === b.id ? { ...x, level: Math.min(2, x.level + 1) as 0 | 1 | 2 } : x)))} className="btn-secondary px-2 py-1 text-xs">→</button>
                <button type="button" title="Move up" onClick={() => moveItem(i, -1)} className="btn-secondary px-2 py-1 text-xs">↑</button>
                <button type="button" title="Move down" onClick={() => moveItem(i, 1)} className="btn-secondary px-2 py-1 text-xs">↓</button>
                <button type="button" title="Remove" onClick={() => setBookmarks((prev) => prev.filter((x) => x.id !== b.id))} className="btn-secondary px-2 py-1 text-xs text-red-500">×</button>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button type="button" disabled={!pdfBytes} onClick={saveBookmarkedPdf} className="btn-primary min-h-[44px]">Save Bookmarks & Download PDF</button>
            {outBlob && <button type="button" onClick={() => { if (ownDownload.current === outBlob.blob) downloadBlob(outBlob.blob, outBlob.name); }} className="btn-secondary min-h-[44px]">Download Again ({formatBytes(outBlob.blob.size)})</button>}
          </div>
          {status && <p id="react-status-line" className="text-xs text-emerald-500">{status}</p>}
          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
      )}
    </div>
  );
}

interface TimetableBlock { id: string; day: number; slot: number; subject: string; room: string; color: string; }
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DEFAULT_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const COLOR_SWATCHES = [
  { name: 'Blue', hex: '#2563eb' }, { name: 'Emerald', hex: '#059669' }, { name: 'Amber', hex: '#d97706' },
  { name: 'Rose', hex: '#e11d48' }, { name: 'Violet', hex: '#7c3aed' }, { name: 'Cyan', hex: '#0891b2' }, { name: 'Slate', hex: '#475569' },
];
const SAMPLE_BLOCKS: TimetableBlock[] = [
  { id: 't1', day: 0, slot: 9, subject: 'Organic Chemistry', room: 'Room 204', color: '#2563eb' },
  { id: 't2', day: 0, slot: 11, subject: 'Quantum Physics', room: 'Lab B', color: '#7c3aed' },
  { id: 't3', day: 1, slot: 10, subject: 'Physical Chemistry', room: 'Room 108', color: '#059669' },
  { id: 't4', day: 2, slot: 9, subject: 'Organic Chemistry', room: 'Room 204', color: '#2563eb' },
  { id: 't5', day: 2, slot: 14, subject: 'Chemistry Lab', room: 'Wet Lab 2', color: '#d97706' },
  { id: 't6', day: 3, slot: 11, subject: 'Quantum Physics', room: 'Lab B', color: '#7c3aed' },
  { id: 't7', day: 4, slot: 10, subject: 'Revision & Past Papers', room: 'Library', color: '#e11d48' },
  { id: 't8', day: 5, slot: 16, subject: 'Weekly Mock Test', room: 'Home Desk', color: '#0891b2' },
];

function StudyTimetableBuilderTool() {
  const STORAGE_KEY = 'zeropdf_study_timetable_v1';
  const [title, setTitle] = useState('My Weekly Study Timetable');
  const [blocks, setBlocks] = useState<TimetableBlock[]>(() => {
    try { const saved = localStorage.getItem(STORAGE_KEY); if (saved) return JSON.parse(saved); } catch {}
    return SAMPLE_BLOCKS;
  });
  const [day, setDay] = useState(0);
  const [slot, setSlot] = useState(9);
  const [subject, setSubject] = useState('');
  const [room, setRoom] = useState('');
  const [color, setColor] = useState(COLOR_SWATCHES[0].hex);
  const [status, setStatus] = useState('');

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(blocks)); } catch {} }, [blocks]);

  const addOrReplaceBlock = () => {
    if (!subject.trim()) return;
    setBlocks((prev) => [...prev.filter((b) => !(b.day === day && b.slot === slot)), { id: `tb_${Date.now()}`, day, slot, subject: subject.trim(), room: room.trim(), color }]);
    setSubject('');
    setRoom('');
    setStatus(`Added block on ${DAYS[day]} at ${String(slot).padStart(2, '0')}:00`);
  };

  const subjectHours = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of blocks) map.set(b.subject, (map.get(b.subject) || 0) + 1);
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [blocks]);

  const exportPng = async () => {
    const W = 1680, H = 1040;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#161618'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f2f2f4'; ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(title || 'Weekly Study Timetable', 40, 54);
    ctx.fillStyle = '#9a9aa0'; ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`${blocks.length} scheduled study hours/week`, 40, 82);
    const startX = 110, startY = 110, colW = (W - startX - 40) / 7, rowH = (H - startY - 40) / DEFAULT_HOURS.length;
    DAYS.forEach((dName, di) => {
      const x = startX + di * colW;
      ctx.fillStyle = '#25252a'; ctx.fillRect(x + 2, startY - 32, colW - 4, 28);
      ctx.fillStyle = '#f2f2f4'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.fillText(dName, x + 12, startY - 12);
    });
    DEFAULT_HOURS.forEach((h, hi) => {
      const y = startY + hi * rowH;
      ctx.fillStyle = '#9a9aa0'; ctx.font = '14px monospace'; ctx.fillText(`${String(h).padStart(2, '0')}:00`, 36, y + 26);
      ctx.strokeStyle = '#2c2c32'; ctx.beginPath(); ctx.moveTo(startX, y); ctx.lineTo(W - 40, y); ctx.stroke();
    });
    for (const b of blocks) {
      const hi = DEFAULT_HOURS.indexOf(b.slot);
      if (hi < 0) continue;
      const x = startX + b.day * colW + 4, y = startY + hi * rowH + 4;
      ctx.fillStyle = b.color; ctx.fillRect(x, y, colW - 8, rowH - 8);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.fillText(b.subject.slice(0, 20), x + 10, y + 24);
      if (b.room) { ctx.font = '13px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.fillText(b.room.slice(0, 22), x + 10, y + 44); }
    }
    const blob = await canvasToBlob(c, 'image/png', 1);
    downloadBlob(blob, 'study-timetable.png');
    setStatus('Downloaded high-resolution study-timetable.png');
  };

  return (
    <div className="space-y-4 text-sm">
      <div className="grid gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
        <div className="grid gap-2 sm:grid-cols-12">
          <input value={title} onChange={(e) => setTitle(e.currentTarget.value)} placeholder="Timetable title" className="input-field sm:col-span-6 font-semibold" aria-label="Timetable title" />
          <button type="button" onClick={exportPng} className="btn-primary sm:col-span-3 min-h-[44px]">Download PNG</button>
          <button type="button" onClick={() => window.print()} className="btn-secondary sm:col-span-3 min-h-[44px]">Print / Save PDF</button>
        </div>
        <div className="grid gap-2 sm:grid-cols-12">
          <select value={day} onChange={(e) => setDay(Number(e.currentTarget.value))} className="input-field sm:col-span-2" aria-label="Day of week">{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
          <select value={slot} onChange={(e) => setSlot(Number(e.currentTarget.value))} className="input-field sm:col-span-2" aria-label="Start hour">{DEFAULT_HOURS.map((h) => <option key={h} value={h}>{`${String(h).padStart(2, '0')}:00`}</option>)}</select>
          <input value={subject} onChange={(e) => setSubject(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && addOrReplaceBlock()} placeholder="Subject or class name" className="input-field sm:col-span-3" aria-label="Subject name" />
          <input value={room} onChange={(e) => setRoom(e.currentTarget.value)} placeholder="Room / notes" className="input-field sm:col-span-2" aria-label="Room or notes" />
          <select value={color} onChange={(e) => setColor(e.currentTarget.value)} className="input-field sm:col-span-1" aria-label="Block color">{COLOR_SWATCHES.map((c) => <option key={c.hex} value={c.hex}>{c.name}</option>)}</select>
          <button type="button" onClick={addOrReplaceBlock} className="btn-primary sm:col-span-2 min-h-[44px]">Add Slot</button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap gap-2">{subjectHours.map(([subj, hrs]) => <span key={subj} className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1">{subj}: <strong>{hrs}h</strong></span>)}</div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setBlocks(SAMPLE_BLOCKS)} className="btn-secondary px-2.5 py-1 text-xs">Load Sample</button>
            <button type="button" onClick={() => setBlocks([])} className="btn-secondary px-2.5 py-1 text-xs">Clear All</button>
          </div>
        </div>
        {status && <p id="react-status-line" className="text-xs text-emerald-500">{status}</p>}
      </div>
      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
        <table className="w-full min-w-[700px] border-collapse text-xs">
          <thead>
            <tr className="bg-zinc-100 dark:bg-zinc-900">
              <th className="border-b border-zinc-200 dark:border-zinc-800 p-2 text-left w-20">Time</th>
              {DAYS.map((d) => <th key={d} className="border-b border-zinc-200 dark:border-zinc-800 p-2 text-left">{d}</th>)}
            </tr>
          </thead>
          <tbody>
            {DEFAULT_HOURS.map((h) => (
              <tr key={h} className="border-b border-zinc-200 dark:border-zinc-800/70">
                <td className="p-2 font-mono text-zinc-500">{`${String(h).padStart(2, '0')}:00`}</td>
                {DAYS.map((_, di) => {
                  const blk = blocks.find((b) => b.day === di && b.slot === h);
                  return (
                    <td key={di} onClick={() => { setDay(di); setSlot(h); if (blk) { setSubject(blk.subject); setRoom(blk.room); setColor(blk.color); } }} className="p-1 align-top cursor-pointer hover:bg-zinc-100/60 dark:hover:bg-zinc-800/40 min-w-[92px]">
                      {blk ? (
                        <div className="rounded-md p-1.5 text-white relative" style={{ backgroundColor: blk.color }}>
                          <div className="font-semibold leading-tight pr-4">{blk.subject}</div>
                          {blk.room && <div className="text-[11px] opacity-90">{blk.room}</div>}
                          <button type="button" aria-label={`Remove ${blk.subject}`} onClick={(ev) => { ev.stopPropagation(); setBlocks((p) => p.filter((x) => x.id !== blk.id)); }} className="absolute top-1 right-1 text-white/80 hover:text-white font-bold">×</button>
                        </div>
                      ) : <div className="h-9" />}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface RevisionTopic { id: string; name: string; difficulty: 'easy' | 'medium' | 'hard'; }
interface RevisionSession { key: string; date: string; topic: string; reviewNum: number; minutes: number; }
function addDaysIso(baseIso: string, days: number): string {
  const dt = new Date(`${baseIso}T12:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function SpacedRevisionPlannerTool() {
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [examName, setExamName] = useState('Semester Final Exam');
  const [examDate, setExamDate] = useState(() => addDaysIso(new Date().toISOString().slice(0, 10), 21));
  const [preset, setPreset] = useState<'classic' | 'intensive' | 'long'>('classic');
  const [shiftDays, setShiftDays] = useState(0);
  const [topics, setTopics] = useState<RevisionTopic[]>([
    { id: 'rt1', name: 'Thermodynamics & Kinetics', difficulty: 'hard' },
    { id: 'rt2', name: 'Organic Reaction Mechanisms', difficulty: 'hard' },
    { id: 'rt3', name: 'Spectroscopy & Structure', difficulty: 'medium' },
    { id: 'rt4', name: 'Coordination Compounds', difficulty: 'easy' },
  ]);
  const [newTopic, setNewTopic] = useState('');
  const [newDiff, setNewDiff] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [doneMap, setDoneMap] = useState<Record<string, boolean>>(() => {
    try { const saved = localStorage.getItem('zeropdf_spaced_revision_done_v1'); if (saved) return JSON.parse(saved); } catch {}
    return {};
  });
  const [status, setStatus] = useState('');

  useEffect(() => { try { localStorage.setItem('zeropdf_spaced_revision_done_v1', JSON.stringify(doneMap)); } catch {} }, [doneMap]);

  const intervals = preset === 'intensive' ? [0, 1, 3, 6, 10] : preset === 'long' ? [0, 2, 6, 13, 27] : [0, 1, 3, 7, 14];
  const daysUntilExam = useMemo(() => Math.max(0, Math.round((new Date(`${examDate}T00:00:00Z`).getTime() - new Date(`${todayIso}T00:00:00Z`).getTime()) / 86400000)), [todayIso, examDate]);

  const sessions = useMemo<RevisionSession[]>(() => {
    const list: RevisionSession[] = [];
    const examMs = new Date(`${examDate}T00:00:00Z`).getTime();
    topics.forEach((t, ti) => {
      const startOffset = Math.floor(ti / 2) + shiftDays;
      const mins = t.difficulty === 'hard' ? 45 : t.difficulty === 'medium' ? 30 : 20;
      intervals.forEach((iv, rIdx) => {
        const dtIso = addDaysIso(todayIso, startOffset + iv);
        if (new Date(`${dtIso}T00:00:00Z`).getTime() <= examMs) {
          list.push({ key: `${t.id}_r${rIdx + 1}`, date: dtIso, topic: t.name, reviewNum: rIdx + 1, minutes: rIdx === 0 ? mins : Math.max(15, Math.round(mins * 0.65)) });
        }
      });
    });
    return list.sort((a, b) => a.date.localeCompare(b.date) || a.reviewNum - b.reviewNum);
  }, [topics, examDate, intervals, todayIso, shiftDays]);

  const completedCount = sessions.filter((s) => doneMap[s.key]).length;
  const addTopic = () => {
    if (!newTopic.trim()) return;
    setTopics((prev) => [...prev, { id: `rt_${Date.now()}`, name: newTopic.trim(), difficulty: newDiff }]);
    setNewTopic('');
  };
  const exportCsv = () => {
    const rows = ['Date,Topic,Pass,Minutes,Completed', ...sessions.map((s) => `${s.date},"${s.topic.replace(/"/g, '""')}",Review #${s.reviewNum},${s.minutes},${doneMap[s.key] ? 'Yes' : 'No'}`)];
    downloadBlob(new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' }), 'spaced-revision-plan.csv');
    setStatus(`Exported ${sessions.length} revision sessions to spaced-revision-plan.csv`);
  };

  return (
    <div className="space-y-4 text-sm">
      <div className="grid gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block space-y-1"><span className="text-xs font-medium">Exam name</span><input value={examName} onChange={(e) => setExamName(e.currentTarget.value)} className="input-field" /></label>
          <label className="block space-y-1"><span className="text-xs font-medium">Exam date</span><input type="date" value={examDate} onChange={(e) => setExamDate(e.currentTarget.value)} className="input-field" /></label>
          <label className="block space-y-1"><span className="text-xs font-medium">Spaced interval curve</span><select value={preset} onChange={(e) => setPreset(e.currentTarget.value as 'classic' | 'intensive' | 'long')} className="input-field"><option value="classic">Classic (Day 1, 2, 4, 8, 15)</option><option value="intensive">Intensive Crunch (Day 1, 2, 4, 7, 11)</option><option value="long">Long-Term Retention (Day 1, 3, 7, 14, 28)</option></select></label>
        </div>
        <div className="grid gap-2 sm:grid-cols-12">
          <input value={newTopic} onChange={(e) => setNewTopic(e.currentTarget.value)} onKeyDown={(e) => e.key === 'Enter' && addTopic()} placeholder="Add chapter or topic (e.g. Electrochemistry)" className="input-field sm:col-span-7" aria-label="New study topic" />
          <select value={newDiff} onChange={(e) => setNewDiff(e.currentTarget.value as 'easy' | 'medium' | 'hard')} className="input-field sm:col-span-3" aria-label="Topic difficulty"><option value="easy">Easy (20m)</option><option value="medium">Medium (30m)</option><option value="hard">Hard (45m)</option></select>
          <button type="button" onClick={addTopic} className="btn-primary sm:col-span-2 min-h-[44px]">Add Topic</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {topics.map((t) => (
            <span key={t.id} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 dark:border-zinc-700 px-3 py-1 text-xs">
              <span>{t.name}</span><span className="text-zinc-500">({t.difficulty})</span>
              <button type="button" onClick={() => setTopics((p) => p.filter((x) => x.id !== t.id))} className="text-red-500 font-bold" aria-label={`Remove ${t.name}`}>×</button>
            </span>
          ))}
        </div>
        <div className="grid gap-2 sm:grid-cols-4 pt-1">
          <div className="rounded-lg bg-zinc-100 dark:bg-zinc-900 p-3"><div className="text-xs text-zinc-500">Countdown</div><div className="text-lg font-bold">{daysUntilExam} days</div></div>
          <div className="rounded-lg bg-zinc-100 dark:bg-zinc-900 p-3"><div className="text-xs text-zinc-500">Total sessions</div><div className="text-lg font-bold">{sessions.length}</div></div>
          <div className="rounded-lg bg-zinc-100 dark:bg-zinc-900 p-3"><div className="text-xs text-zinc-500">Completed</div><div className="text-lg font-bold">{completedCount} / {sessions.length}</div></div>
          <div className="flex flex-col gap-1.5 justify-center">
            <button type="button" onClick={() => { setShiftDays((d) => d + 1); setStatus('Rebalanced schedule forward by 1 day.'); }} className="btn-secondary text-xs min-h-[36px]">I Missed Today — Rebalance</button>
            <button type="button" onClick={exportCsv} className="btn-primary text-xs min-h-[36px]">Export CSV</button>
          </div>
        </div>
        {status && <p id="react-status-line" className="text-xs text-emerald-500">{status}</p>}
      </div>
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800">
        {sessions.slice(0, 60).map((s) => (
          <label key={s.key} className="flex items-center justify-between gap-3 p-3 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
            <div className="flex items-center gap-3">
              <input type="checkbox" checked={!!doneMap[s.key]} onChange={(e) => setDoneMap((prev) => ({ ...prev, [s.key]: e.currentTarget.checked }))} />
              <div>
                <div className={doneMap[s.key] ? 'line-through text-zinc-500 font-medium' : 'font-medium'}>{s.topic} <span className="text-xs text-blue-500">• Review #{s.reviewNum}</span></div>
                <div className="text-xs text-zinc-500">{s.date}</div>
              </div>
            </div>
            <span className="text-xs font-mono text-zinc-500">{s.minutes} min</span>
          </label>
        ))}
      </div>
    </div>
  );
}

function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 0;
  if (clean.length <= 3) return 1;
  const trimmed = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

const SAMPLE_ESSAY = 'Effective academic writing communicates complex arguments clearly without burying the reader under unnecessary jargon. When sentences stretch past thirty words and rely heavily on passive constructions, readers have to work twice as hard to follow the core thesis. Short, active sentences keep momentum high and make evidence easy to verify. Good editors review both vocabulary difficulty and sentence rhythm before submitting a final draft.';

function ReadabilityScoreCheckerTool() {
  const [text, setText] = useState(SAMPLE_ESSAY);
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => {
    const trimmed = text.trim();
    if (!trimmed) {
      return { words: 0, sentences: 0, paragraphs: 0, chars: 0, syllables: 0, complexWords: 0, flesch: 0, fkGrade: 0, fog: 0, smog: 0, colemanLiau: 0, ari: 0, avgGrade: 0, readMin: 0, speakMin: 0, band: 'Paste text to analyze', annotated: [] as Array<{ text: string; long: boolean; passive: boolean }> };
    }
    const paragraphs = trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length;
    const rawSentences = trimmed.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 0);
    const sentences = Math.max(1, rawSentences.length);
    const wordList = trimmed.match(/[A-Za-z0-9'-]+/g) || [];
    const words = Math.max(1, wordList.length);
    const letters = (trimmed.match(/[A-Za-z0-9]/g) || []).length;
    let syllables = 0, complexWords = 0;
    for (const w of wordList) { const syl = countSyllables(w); syllables += syl; if (syl >= 3) complexWords++; }
    const wps = words / sentences, spw = syllables / words;
    const flesch = Math.max(0, Math.min(100, 206.835 - 1.015 * wps - 84.6 * spw));
    const fkGrade = Math.max(0, 0.39 * wps + 11.8 * spw - 15.59);
    const fog = Math.max(0, 0.4 * (wps + 100 * (complexWords / words)));
    const smog = Math.max(0, 1.043 * Math.sqrt(complexWords * (30 / sentences)) + 3.1291);
    const colemanLiau = Math.max(0, 0.0588 * ((letters / words) * 100) - 0.296 * ((sentences / words) * 100) - 15.8);
    const ari = Math.max(0, 4.71 * (letters / words) + 0.5 * wps - 21.43);
    const avgGrade = (fkGrade + fog + smog + colemanLiau + ari) / 5;
    let band = 'Graduate / Professional';
    if (flesch >= 80) band = 'Easy to read (Grade 5–6)';
    else if (flesch >= 65) band = 'Plain English (Grade 7–8)';
    else if (flesch >= 50) band = 'High School / General';
    else if (flesch >= 30) band = 'College / Academic';
    const passiveRe = /\b(am|is|are|was|were|be|been|being)\s+[a-z]+(?:ed|en|wn|ht|lt)\b/i;
    const annotated = rawSentences.map((s) => ({ text: s, long: (s.match(/[A-Za-z0-9'-]+/g) || []).length > 25, passive: passiveRe.test(s) }));
    return {
      words, sentences, paragraphs, chars: trimmed.length, syllables, complexWords,
      flesch: Math.round(flesch * 10) / 10, fkGrade: Math.round(fkGrade * 10) / 10, fog: Math.round(fog * 10) / 10,
      smog: Math.round(smog * 10) / 10, colemanLiau: Math.round(colemanLiau * 10) / 10, ari: Math.round(ari * 10) / 10,
      avgGrade: Math.round(avgGrade * 10) / 10, readMin: Math.max(1, Math.ceil(words / 238)), speakMin: Math.max(1, Math.ceil(words / 130)), band, annotated,
    };
  }, [text]);

  const copyReport = () => {
    const report = [`Readability Report`, `Flesch Reading Ease: ${stats.flesch} (${stats.band})`, `Consensus Grade Level: Grade ${stats.avgGrade}`, `Flesch-Kincaid: ${stats.fkGrade} | Gunning Fog: ${stats.fog} | SMOG: ${stats.smog} | Coleman-Liau: ${stats.colemanLiau} | ARI: ${stats.ari}`, `Words: ${stats.words} | Sentences: ${stats.sentences} | Complex words: ${stats.complexWords}`].join('\n');
    navigator.clipboard.writeText(report);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-4 text-sm">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="readability-input" className="font-semibold">Essay or article text</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setText(SAMPLE_ESSAY)} className="btn-secondary px-2.5 py-1 text-xs">Sample</button>
              <button type="button" onClick={() => setText('')} className="btn-secondary px-2.5 py-1 text-xs">Clear</button>
            </div>
          </div>
          <textarea id="readability-input" rows={12} value={text} onChange={(e) => setText(e.currentTarget.value)} placeholder="Paste your essay, research abstract, or article here..." className="input-field font-sans leading-relaxed" />
          <button type="button" onClick={copyReport} className="btn-primary min-h-[44px]">{copied ? 'Copied Report!' : 'Copy Readability Report'}</button>
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3"><div className="text-xs text-zinc-500">Flesch Reading Ease</div><div id="flesch-score" className="text-2xl font-bold text-blue-500">{stats.flesch}</div><div className="text-xs text-zinc-500">{stats.band}</div></div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3"><div className="text-xs text-zinc-500">Consensus Grade</div><div className="text-2xl font-bold">Grade {stats.avgGrade}</div><div className="text-xs text-zinc-500">Avg of 5 formulas</div></div>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3"><div className="text-xs text-zinc-500">Read / Speak Time</div><div className="text-2xl font-bold">{stats.readMin}m / {stats.speakMin}m</div><div className="text-xs text-zinc-500">{stats.words} words • {stats.sentences} sent.</div></div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
            <div className="rounded-lg bg-zinc-100 dark:bg-zinc-900 p-2"><div className="text-zinc-500">FK Grade</div><div className="font-bold text-sm">{stats.fkGrade}</div></div>
            <div className="rounded-lg bg-zinc-100 dark:bg-zinc-900 p-2"><div className="text-zinc-500">Gunning Fog</div><div className="font-bold text-sm">{stats.fog}</div></div>
            <div className="rounded-lg bg-zinc-100 dark:bg-zinc-900 p-2"><div className="text-zinc-500">SMOG</div><div className="font-bold text-sm">{stats.smog}</div></div>
            <div className="rounded-lg bg-zinc-100 dark:bg-zinc-900 p-2"><div className="text-zinc-500">Coleman-Liau</div><div className="font-bold text-sm">{stats.colemanLiau}</div></div>
            <div className="rounded-lg bg-zinc-100 dark:bg-zinc-900 p-2"><div className="text-zinc-500">ARI</div><div className="font-bold text-sm">{stats.ari}</div></div>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold">Sentence clarity highlights</span>
              <div className="flex gap-3">
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-amber-500/40 inline-block" /> Long (&gt;25 words)</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-purple-500/40 inline-block" /> Passive voice</span>
              </div>
            </div>
            <div className="text-xs leading-relaxed space-y-1 max-h-56 overflow-y-auto">
              {stats.annotated.map((s, idx) => (
                <span key={idx} className={s.long ? 'bg-amber-500/20 rounded px-1 mr-1' : s.passive ? 'bg-purple-500/20 rounded px-1 mr-1' : 'mr-1'}>{s.text}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StudentPdfBatchTools({ tool }: { tool: ToolDef }) {
  switch (tool.slug) {
    case 'deskew-pdf': return <DeskewPdfTool />;
    case 'grayscale-pdf': return <GrayscalePdfTool />;
    case 'pdf-bookmarks-creator': return <PdfBookmarksCreatorTool />;
    case 'study-timetable-builder': return <StudyTimetableBuilderTool />;
    case 'spaced-revision-planner': return <SpacedRevisionPlannerTool />;
    case 'readability-score-checker': return <ReadabilityScoreCheckerTool />;
    default: return null;
  }
}
