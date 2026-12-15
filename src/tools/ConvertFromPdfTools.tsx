import { PDF_FROM_ALIAS } from '../lib/slugAliases';
import React, { useEffect, useRef, useState } from 'react';
import type { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import PdfPreview from '../components/PdfPreview';
import LoadingState, { useBusyJob } from '../components/LoadingState';
import { extractAllPagesText, extractEmbeddedImages, loadPdfJs, renderPageToCanvas } from '../lib/pdfEngine';
import {
  pdfToDocx,
  pdfToImagesZip,
  pdfToExcelOrCsv,
  pdfToPptx,
  pdfToHtml,
  pdfToEpub,
  textToHandwritingPdf,
  textToPdf,
} from '../lib/convertEngine';
import { clearDownloadIfCurrent, downloadBlob, downloadBytes, formatBytes, stripExt } from '../lib/sanitize';

export default function ConvertFromPdfTools({ tool }: { tool: ToolDef }) {
  const slug = PDF_FROM_ALIAS[tool.slug] || tool.slug;
  const rawSlug = tool.slug;
  const pdfHandwriting = slug === 'pdf-to-handwriting';
  const ownedExport = pdfHandwriting || slug === 'pdf-to-excel' || slug === 'pdf-to-csv';

  const [files, setFiles] = useState<File[]>([]);
  const [dpi, setDpi] = useState(200);
  const [textOut, setTextOut] = useState('');
  const [hwText, setHwText] = useState('Write or paste your notes here to generate realistic ruled A4 handwritten pages.');
  const [inkColor, setInkColor] = useState('#1d3575');
  const [ruled, setRuled] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const { busy, begin: beginJob, end: endJob } = useBusyJob();
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  // Last produced file: rendered as a real Download button (a user gesture).
  // Auto-download from inside this async run is unreliable, so the button is
  // the primary path; the global DownloadBar is the fallback.
  const [dl, setDl] = useState<{ blob: Blob; name: string } | null>(null);
  const ownedSelection = useRef(0);
  const ownedReady = useRef<Blob | null>(null);
  const clearOwnedReady = () => {
    if (ownedReady.current) clearDownloadIfCurrent(ownedReady.current);
    ownedReady.current = null;
  };
  const invalidateOwnedExport = () => {
    ownedSelection.current++;
    clearOwnedReady();
    setError('');
    setStatus('');
    setDl(null);
  };
  useEffect(() => {
    if (!pdfHandwriting) return;
    return () => {
      ownedSelection.current++;
      if (ownedReady.current) clearDownloadIfCurrent(ownedReady.current);
    };
  }, [pdfHandwriting]);
  const chooseFiles = (selected: File[]) => {
    if (ownedExport) invalidateOwnedExport();
    setFiles(selected);
  };
  const saveBlob = (blob: Blob, name: string) => {
    if (ownedExport) ownedReady.current = blob;
    setDl({ blob, name });
    downloadBlob(blob, name);
  };
  const saveBytes = (bytes: Uint8Array, name: string, mime?: string) => {
    setDl({ blob: new Blob([bytes], { type: mime || 'application/pdf' }), name });
    downloadBytes(bytes, name, mime);
  };

  const run = async () => {
    const selection = ownedSelection.current;
    await beginJob();
    try {
      if (selection !== ownedSelection.current) return;
      if (ownedExport) clearOwnedReady();
      setError('');
      setStatus('');
      setDl(null);
      if (slug === 'text-to-handwriting') {
        if (!hwText.trim()) throw new Error('Enter text first.');
        const out = await textToHandwritingPdf(hwText, { inkColor, ruled, marginLine: true, fontSize: 28 });
        saveBytes(out, 'handwritten_notes.pdf');
        setStatus(`Generated handwritten PDF (${formatBytes(out.byteLength)}).`);
        return;
      }

      if (!files[0]) throw new Error('Upload a PDF or image first.');
      const f0 = files[0];
      const base = stripExt(f0.name);
      const bytes0 = new Uint8Array(await f0.arrayBuffer());

      if (slug === 'pdf-to-word') {
        const blob = await pdfToDocx(bytes0);
        saveBlob(blob, `${base}.docx`);
        setStatus(`Exported editable Word .docx (${formatBytes(blob.size)}).`);
      } else if (slug === 'extract-images') {
        const res = await extractEmbeddedImages(bytes0);
        if (!res.count) {
          setStatus(`No embedded images found in this PDF — its pages may be vector/text only. (Page renders are pdf-to-png.) [checked ${res.diag.pages} pages, ${res.diag.xobjOps} image ops, ${res.diag.resolved} resolved, ${res.diag.unresolved} unresolved]`);
          setTextOut('No embedded images found.');
        } else {
          saveBlob(res.zip, `${base}_embedded_images.zip`);
          setTextOut(res.list.map((im) => `p.${im.page} — ${im.name} (${im.width}×${im.height})`).join('\n'));
          setStatus(`Extracted ${res.count} embedded image(s) as PNGs (${formatBytes(res.zip.size)}).`);
        }
      } else if (slug === 'pdf-to-jpg') {
        const zip = await pdfToImagesZip(bytes0, base, 'jpg', dpi);
        saveBlob(zip, `${base}_images_jpg.zip`);
        setStatus(`Exported JPG pages at ${dpi} DPI (${formatBytes(zip.size)}).`);
      } else if (rawSlug === 'pdf-to-webp') {
        const zip = await pdfToImagesZip(bytes0, base, 'webp', dpi);
        saveBlob(zip, `${base}_pages_webp.zip`);
        setStatus(`Exported real WebP page images at ${dpi} DPI (${formatBytes(zip.size)}).`);
      } else if (slug === 'pdf-to-tiff') {
        const zip = await pdfToImagesZip(bytes0, base, 'tiff', dpi);
        saveBlob(zip, `${base}_pages_tiff.zip`);
        setStatus(`Exported real TIFF page images (uncompressed, ${dpi} DPI, ${formatBytes(zip.size)}).`);
      } else if (slug === 'pdf-to-png') {
        const zip = await pdfToImagesZip(bytes0, base, 'png', dpi);
        saveBlob(zip, `${base}_pages_png.zip`);
        setStatus(`Exported lossless page images at ${dpi} DPI (${formatBytes(zip.size)}).`);
      } else if (slug === 'pdf-to-excel') {
        const blob = await pdfToExcelOrCsv(bytes0, 'xlsx');
        if (selection !== ownedSelection.current) return;
        saveBlob(blob, `${base}.xlsx`);
        setStatus(`Exported Excel workbook (${formatBytes(blob.size)}).`);
      } else if (slug === 'pdf-to-csv') {
        const blob = await pdfToExcelOrCsv(bytes0, 'csv');
        if (selection !== ownedSelection.current) return;
        saveBlob(blob, `${base}.csv`);
        setStatus(`Exported formula-safe CSV (${formatBytes(blob.size)}).`);
      } else if (slug === 'pdf-to-pptx') {
        const blob = await pdfToPptx(bytes0);
        saveBlob(blob, `${base}.pptx`);
        setStatus(`Exported PowerPoint deck (${formatBytes(blob.size)}).`);
      } else if (slug === 'extract-text') {
        const pages = await extractAllPagesText(bytes0);
        const full = pages.map((p, i) => `=== Page ${i + 1} ===\n${p}`).join('\n\n');
        setTextOut(full);
        setStatus(`Extracted text from ${pages.length} page(s).`);
      } else if (slug === 'pdf-to-html') {
        const html = await pdfToHtml(bytes0, base);
        saveBlob(new Blob([html], { type: 'text/html' }), `${base}.html`);
        setStatus('Exported standalone HTML file.');
      } else if (slug === 'pdf-to-epub') {
        const blob = await pdfToEpub(bytes0, base);
        saveBlob(blob, `${base}.epub`);
        setStatus(`Exported EPUB (${formatBytes(blob.size)}).`);
      } else if (pdfHandwriting) {
        if (selection !== ownedSelection.current) return;
        const pages = await extractAllPagesText(bytes0);
        if (selection !== ownedSelection.current) return;
        if (!pages.length) throw new Error('No pages with selectable text could be read. No handwritten PDF was created.');
        const missing = pages.flatMap((text, i) => text.trim() ? [] : [i + 1]);
        if (missing.length) {
          const affected = missing.length === 1 ? `page ${missing[0]}` : `pages ${missing.join(', ')}`;
          const guidance = missing.length === pages.length
            ? 'If the PDF contains text as images, run OCR PDF and try again.'
            : 'Run OCR PDF if those pages contain text as images, or remove them and try again.';
          throw new Error(`No selectable text could be extracted from ${affected}. No handwritten PDF was created. ${guidance}`);
        }
        const out = await textToHandwritingPdf(pages.join('\n\n'), { inkColor, ruled, marginLine: true, fontSize: 28 });
        if (selection !== ownedSelection.current) return;
        saveBlob(new Blob([Uint8Array.from(out).buffer], { type: 'application/pdf' }), `${base}_handwritten.pdf`);
        setStatus(`Rendered handwritten PDF (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'pdf-to-audio') {
        const pages = await extractAllPagesText(bytes0);
        const full = pages.join(' ').trim();
        setTextOut(full);
        if (!full) throw new Error('No selectable text found to read aloud.');
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(full.slice(0, 12000));
          u.onend = () => setSpeaking(false);
          setSpeaking(true);
          window.speechSynthesis.speak(u);
          setStatus('Reading PDF aloud via local browser speech engine.');
        } else {
          setStatus('Text extracted below (SpeechSynthesis unavailable in this browser).');
        }
      } else if (slug === 'handwriting-to-pdf') {
        const w = window as unknown as { Tesseract?: { recognize: (src: HTMLCanvasElement | File, lang: string, opts?: Record<string, unknown>) => Promise<{ data: { text: string; confidence: number } }> } };
        if (!w.Tesseract) {
          await new Promise<void>((resolve, reject) => {
            const sc = document.createElement('script');
            sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js';
            sc.onload = () => resolve();
            sc.onerror = () => reject(new Error('Could not load Tesseract.js OCR engine from jsDelivr — check the network once, then retry.'));
            document.head.appendChild(sc);
          });
        }
        // Tesseract reads images, not PDFs: render a PDF's first page to a
        // canvas first (the old code passed the PDF file straight to
        // recognize(), which failed with no useful message).
        let src: HTMLCanvasElement | File = f0;
        if (/\.pdf$/i.test(f0.name) || f0.type === 'application/pdf') {
          setStatus('Rendering the PDF page to an image for OCR…');
          const pdf = await loadPdfJs(bytes0);
          src = await renderPageToCanvas(pdf, 1, 2.5);
        }
        setStatus('Running local WASM OCR on handwriting…');
        const res = await w.Tesseract!.recognize(src, 'eng', {
          workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/worker.min.js',
          corePath: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0/tesseract-core.wasm.js',
          langPath: 'https://tessdata.projectnaptha.com/4.0.0',
          logger: (m: { status?: string; progress?: number }) => {
            if (m.status) setStatus(`OCR: ${m.status}${m.progress !== undefined ? ` (${Math.round(m.progress * 100)}%)` : ''}`);
          },
        } as Record<string, unknown>);
        const text = (res.data.text || '').trim();
        setTextOut(text || '(No text recognized — try a clearer photo, or a higher-contrast scan.)');
        const out = await textToPdf(text || '(No text recognized)', { title: `${base} (Typed)` });
        saveBytes(out, `${base}_typed.pdf`);
        setStatus(`Converted handwriting to typed PDF (OCR confidence ${Math.round(res.data.confidence || 0)}%).`);
      }
    } catch (e) {
      if (selection !== ownedSelection.current) return;
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg || 'Conversion failed — no detail was returned by the engine.');
    } finally {
      endJob();
    }
  };

  return (
    <div className="space-y-5">
      {slug !== 'text-to-handwriting' && (
        <DropZone
          accept={slug === 'handwriting-to-pdf' ? 'image/*,.pdf' : '.pdf,application/pdf'}
          files={files}
          onFiles={chooseFiles}
        />
      )}
      {/* File bar (ZeroPDFs: name/size + Change file, above the workspace). */}
      {files.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-4 py-3 text-xs">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            {files.map((f, i) => (
              <span key={`${f.name}-${i}`} className="truncate font-semibold">{f.name} <span className="font-mono font-normal text-neutral-500">({formatBytes(f.size)})</span></span>
            ))}
          </div>
          <button type="button" onClick={() => chooseFiles([])} className="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400">✕ Change file</button>
        </div>
      )}

      {/* Live preview (batch 14): see the PDF you are converting from. */}
      {slug !== 'text-to-handwriting' && files[0] && /\.pdf$/i.test(files[0].name) && (
        <PdfPreview file={files[0]} title="Live preview" />
      )}

      {['pdf-to-jpg', 'pdf-to-png', 'pdf-to-webp', 'pdf-to-tiff', 'extract-images'].includes(slug) && (
        <label className="block max-w-xs text-xs space-y-1">
          <span className="font-medium">Resolution (DPI: {dpi})</span>
          <select value={dpi} onChange={(e) => setDpi(Number(e.target.value))} className="input-field">
            <option value={150}>150 DPI (Fast / Web)</option>
            <option value={200}>200 DPI (Balanced)</option>
            <option value={300}>300 DPI (Print Quality)</option>
          </select>
        </label>
      )}

      {(slug === 'text-to-handwriting' || pdfHandwriting) && (
        <div className="space-y-3">
          {pdfHandwriting && <p className="text-xs text-neutral-600 dark:text-neutral-400">Uses selectable PDF text only. Text inside images and other page artwork is not converted.</p>}
          {slug === 'text-to-handwriting' && (
            <textarea rows={7} value={hwText} onChange={(e) => setHwText(e.target.value)} className="input-field text-xs" />
          )}
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="flex items-center gap-2">Ink Color <input type="color" value={inkColor} onChange={(e) => {
              const next = e.currentTarget.value;
              if (pdfHandwriting && next !== inkColor) invalidateOwnedExport();
              setInkColor(next);
            }} className="h-8 w-12 rounded border" /></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={ruled} onChange={(e) => {
              const next = e.currentTarget.checked;
              if (pdfHandwriting && next !== ruled) invalidateOwnedExport();
              setRuled(next);
            }} /> Ruled Notebook Lines</label>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-3">
        <button type="button" disabled={busy || (slug !== 'text-to-handwriting' && !files.length)} onClick={run} className="btn-primary">
          {busy ? 'Converting...' : `Run ${tool.name}`}
        </button>
        {speaking && (
          <button type="button" className="btn-secondary" onClick={() => { window.speechSynthesis.cancel(); setSpeaking(false); }}>
            Stop Audio
          </button>
        )}
        {status && <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{status}</span>}
        {dl && (
          <button type="button" className="btn-primary" onClick={() => {
            if (!ownedExport || ownedReady.current === dl.blob) downloadBlob(dl.blob, dl.name);
          }}>
            Download {dl.name}
          </button>
        )}
        {error && <span role={ownedExport ? 'alert' : undefined} className="text-xs font-medium text-red-600 dark:text-red-400">{error}</span>}
      </div>

      {busy && <LoadingState status={status || 'Converting…'} variant="document" />}

      {textOut && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={() => navigator.clipboard.writeText(textOut)}>Copy Text</button>
            <button type="button" className="btn-secondary" onClick={() => saveBlob(new Blob([textOut], { type: 'text/plain' }), 'extracted.txt')}>Download .txt</button>
          </div>
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-4 text-xs">{textOut}</pre>
        </div>
      )}
    </div>
  );
}
