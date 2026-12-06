import { PDF_FROM_ALIAS } from '../lib/slugAliases';
import React, { useState } from 'react';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import PdfPreview from '../components/PdfPreview';
import LoadingState, { useBusyJob } from '../components/LoadingState';
import { extractAllPagesText } from '../lib/pdfEngine';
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
import { downloadBlob, downloadBytes, formatBytes, stripExt } from '../lib/sanitize';

export default function ConvertFromPdfTools({ tool }: { tool: ToolDef }) {
  const slug = PDF_FROM_ALIAS[tool.slug] || tool.slug;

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
  const saveBlob = (blob: Blob, name: string) => { setDl({ blob, name }); downloadBlob(blob, name); };
  const saveBytes = (bytes: Uint8Array, name: string, mime?: string) => {
    setDl({ blob: new Blob([bytes], { type: mime || 'application/pdf' }), name });
    downloadBytes(bytes, name, mime);
  };

  const run = async () => {
    await beginJob();
    setError('');
    setStatus('');
    setDl(null);
    try {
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
      } else if (slug === 'pdf-to-jpg' || slug === 'extract-images') {
        const zip = await pdfToImagesZip(bytes0, base, 'jpg', dpi);
        saveBlob(zip, `${base}_images_jpg.zip`);
        setStatus(`Exported JPG pages at ${dpi} DPI (${formatBytes(zip.size)}).`);
      } else if (slug === 'pdf-to-png' || slug === 'pdf-to-tiff') {
        const zip = await pdfToImagesZip(bytes0, base, 'png', dpi);
        saveBlob(zip, `${base}_pages_${slug === 'pdf-to-webp' ? 'webp' : slug === 'pdf-to-tiff' ? 'hq' : 'png'}.zip`);
        setStatus(`Exported lossless page images at ${dpi} DPI (${formatBytes(zip.size)}).`);
      } else if (slug === 'pdf-to-excel') {
        const blob = await pdfToExcelOrCsv(bytes0, 'xlsx');
        saveBlob(blob, `${base}.xlsx`);
        setStatus(`Exported Excel workbook (${formatBytes(blob.size)}).`);
      } else if (slug === 'pdf-to-csv') {
        const blob = await pdfToExcelOrCsv(bytes0, 'csv');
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
      } else if (slug === 'pdf-to-handwriting') {
        const pages = await extractAllPagesText(bytes0);
        const out = await textToHandwritingPdf(pages.join('\n\n') || '(No text found)', { inkColor, ruled, marginLine: true, fontSize: 28 });
        saveBytes(out, `${base}_handwritten.pdf`);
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
        const w = window as unknown as { Tesseract?: { recognize: (src: File, lang: string) => Promise<{ data: { text: string } }> } };
        if (!w.Tesseract) {
          await new Promise<void>((resolve, reject) => {
            const sc = document.createElement('script');
            sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
            sc.onload = () => resolve();
            sc.onerror = () => reject(new Error('Could not load Tesseract.js OCR engine.'));
            document.head.appendChild(sc);
          });
        }
        setStatus('Running local WASM OCR on handwriting...');
        const res = await w.Tesseract!.recognize(f0, 'eng');
        setTextOut(res.data.text);
        const out = await textToPdf(res.data.text || '(No text recognized)', { title: `${base} (Typed)` });
        saveBytes(out, `${base}_typed.pdf`);
        setStatus('Converted handwriting to typed PDF.');
      }
    } catch (e) {
      setError((e as Error).message || 'Conversion failed.');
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
          onFiles={setFiles}
        />
      )}
      {/* File bar (backbencher: name/size + Change file, above the workspace). */}
      {files.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-4 py-3 text-xs">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            {files.map((f, i) => (
              <span key={`${f.name}-${i}`} className="truncate font-semibold">{f.name} <span className="font-mono font-normal text-neutral-500">({formatBytes(f.size)})</span></span>
            ))}
          </div>
          <button type="button" onClick={() => setFiles([])} className="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400">✕ Change file</button>
        </div>
      )}

      {/* Live preview (batch 14): see the PDF you are converting from. */}
      {slug !== 'text-to-handwriting' && files[0] && /\.pdf$/i.test(files[0].name) && (
        <PdfPreview file={files[0]} title="Live preview" />
      )}

      {['pdf-to-jpg', 'pdf-to-png', 'pdf-to-tiff', 'extract-images'].includes(slug) && (
        <label className="block max-w-xs text-xs space-y-1">
          <span className="font-medium">Resolution (DPI: {dpi})</span>
          <select value={dpi} onChange={(e) => setDpi(Number(e.target.value))} className="input-field">
            <option value={150}>150 DPI (Fast / Web)</option>
            <option value={200}>200 DPI (Balanced)</option>
            <option value={300}>300 DPI (Print Quality)</option>
          </select>
        </label>
      )}

      {(slug === 'text-to-handwriting' || slug === 'pdf-to-handwriting') && (
        <div className="space-y-3">
          {slug === 'text-to-handwriting' && (
            <textarea rows={7} value={hwText} onChange={(e) => setHwText(e.target.value)} className="input-field text-xs" />
          )}
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="flex items-center gap-2">Ink Color <input type="color" value={inkColor} onChange={(e) => setInkColor(e.target.value)} className="h-8 w-12 rounded border" /></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={ruled} onChange={(e) => setRuled(e.target.checked)} /> Ruled Notebook Lines</label>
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
          <button type="button" className="btn-primary" onClick={() => downloadBlob(dl.blob, dl.name)}>
            Download {dl.name}
          </button>
        )}
        {error && <span className="text-xs font-medium text-red-600 dark:text-red-400">{error}</span>}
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
