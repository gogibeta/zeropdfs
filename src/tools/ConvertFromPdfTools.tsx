import { PDF_FROM_ALIAS } from '../lib/slugAliases';
import React, { useEffect, useRef, useState } from 'react';
import { ToolDef } from '../data/tools';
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
import { downloadBlob, downloadBytes, formatBytes, stripExt } from '../lib/sanitize';

export default function ConvertFromPdfTools({ tool }: { tool: ToolDef }) {
  const slug = PDF_FROM_ALIAS[tool.slug] || tool.slug;
  if (slug === 'pdf-to-audio') return <LocalPdfAudio />;
  return <OtherConvertFromPdfTools tool={tool} />;
}

function OtherConvertFromPdfTools({ tool }: { tool: ToolDef }) {
  const slug = PDF_FROM_ALIAS[tool.slug] || tool.slug;
  const rawSlug = tool.slug;

  const [files, setFiles] = useState<File[]>([]);
  const [dpi, setDpi] = useState(200);
  const [textOut, setTextOut] = useState('');
  const [hwText, setHwText] = useState('Write or paste your notes here to generate realistic ruled A4 handwritten pages.');
  const [inkColor, setInkColor] = useState('#1d3575');
  const [ruled, setRuled] = useState(true);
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
          onFiles={setFiles}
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
          <button type="button" onClick={() => setFiles([])} className="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400">✕ Change file</button>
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

/** PDF text extraction is independent from speech. Only an explicit, currently
 * browser-reported local voice may receive a user-reviewed excerpt. */
function LocalPdfAudio() {
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<{ text: string; file: File } | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selected, setSelected] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const fileRef = useRef<File | null>(null);
  const resultRef = useRef<{ text: string; file: File } | null>(null);
  const fileEpoch = useRef(0);
  const speechEpoch = useRef(0);
  const selectionRef = useRef('');
  const ownedSpeech = useRef<SpeechSynthesis | null>(null);
  const mounted = useRef(false);
  const getSpeech = () => {
    try { return window.speechSynthesis || null; } catch { return null; }
  };
  const voiceKey = (voice: SpeechSynthesisVoice) => JSON.stringify([voice.voiceURI, voice.name, voice.lang]);
  const currentLocalVoices = (synthesis: SpeechSynthesis | null) => {
    if (!synthesis) return [];
    try {
      const available = Array.from(synthesis.getVoices() || []);
      return available.filter((voice) => voice.localService === true &&
        typeof voice.lang === 'string' && !!voice.lang.trim() &&
        typeof voice.voiceURI === 'string' && !!voice.voiceURI &&
        available.filter((other) => voiceKey(other) === voiceKey(voice)).length === 1);
    } catch { return []; }
  };
  const stop = (update = true) => {
    ++speechEpoch.current;
    const synthesis = ownedSpeech.current;
    ownedSpeech.current = null;
    if (synthesis) { try { synthesis.cancel(); } catch { /* no fallback */ } }
    if (update && mounted.current) setSpeaking(false);
  };
  useEffect(() => {
    mounted.current = true;
    const synthesis = getSpeech();
    let listening = false;
    const refresh = () => {
      if (!mounted.current) return;
      const list = currentLocalVoices(synthesis);
      setVoices(list);
      if (!list.some((voice) => voiceKey(voice) === selectionRef.current)) {
        selectionRef.current = '';
        setSelected('');
        stop();
      }
    };
    refresh();
    try {
      if (synthesis && typeof synthesis.addEventListener === 'function' &&
          typeof synthesis.removeEventListener === 'function') {
        listening = true;
        synthesis.addEventListener('voiceschanged', refresh);
      }
    } catch { /* extraction is still available; manual refresh remains */ }
    return () => {
      mounted.current = false;
      ++fileEpoch.current;
      stop(false);
      if (listening) { try { synthesis!.removeEventListener('voiceschanged', refresh); } catch { /* already unmounted */ } }
    };
  }, []);
  const chooseFiles = (next: File[]) => {
    ++fileEpoch.current;
    stop();
    fileRef.current = next[0] || null;
    resultRef.current = null;
    setFiles(next.slice(0, 1));
    setResult(null);
    setBusy(false);
    setStatus('');
    setError('');
  };
  const extract = async () => {
    const file = fileRef.current;
    if (!file || file !== files[0]) return;
    const token = ++fileEpoch.current;
    stop();
    resultRef.current = null;
    setResult(null);
    setBusy(true);
    setError('');
    setStatus('');
    const current = () => mounted.current && fileEpoch.current === token && fileRef.current === file;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!current()) return;
      const pages = await extractAllPagesText(bytes);
      if (!current()) return;
      const text = pages.join(' ').trim();
      if (!text) throw new Error('No selectable text found. Try OCR for a scanned PDF.');
      const output = { text, file };
      resultRef.current = output;
      setResult(output);
      setStatus('Text extracted. Review it and choose a local voice to read an excerpt aloud.');
    } catch (failure) {
      if (current()) setError(failure instanceof Error ? failure.message : 'PDF text extraction failed.');
    } finally {
      if (current()) setBusy(false);
    }
  };
  const chooseVoice = (key: string) => {
    stop();
    selectionRef.current = key;
    setSelected(key);
    setError('');
  };
  const refreshVoices = () => {
    stop();
    const list = currentLocalVoices(getSpeech());
    setVoices(list);
    if (!list.some((voice) => voiceKey(voice) === selectionRef.current)) {
      selectionRef.current = '';
      setSelected('');
    }
  };
  const read = () => {
    const output = resultRef.current;
    const key = selectionRef.current;
    if (!output || output !== result || output.file !== fileRef.current || !key || key !== selected) return;
    stop();
    const token = ++speechEpoch.current;
    const revision = fileEpoch.current;
    const synthesis = getSpeech();
    const current = () => mounted.current && speechEpoch.current === token &&
      fileEpoch.current === revision && resultRef.current === output && selectionRef.current === key;
    const fail = () => {
      if (current()) {
        ownedSpeech.current = null;
        setSpeaking(false);
        setError('The selected local voice is unavailable. Text can still be copied or downloaded.');
      }
    };
    setError('');
    try {
      if (!synthesis || typeof window.SpeechSynthesisUtterance !== 'function') { fail(); return; }
      const local = currentLocalVoices(synthesis).find((voice) => voiceKey(voice) === key);
      if (!current() || !local || local.localService !== true) { fail(); return; }
      let excerpt = output.text.slice(0, 12000);
      const lastUnit = excerpt.charCodeAt(excerpt.length - 1);
      const nextUnit = output.text.charCodeAt(excerpt.length);
      if (lastUnit >= 0xD800 && lastUnit <= 0xDBFF && nextUnit >= 0xDC00 && nextUnit <= 0xDFFF) {
        excerpt = excerpt.slice(0, -1);
      }
      const utterance = new window.SpeechSynthesisUtterance(excerpt);
      // Some implementations clear or replace voice when lang is assigned.
      utterance.lang = local.lang;
      utterance.voice = local;
      const finalVoice = utterance.voice;
      const listed = currentLocalVoices(synthesis).find((voice) => voiceKey(voice) === key);
      if (!current() || !finalVoice || finalVoice.localService !== true ||
          voiceKey(finalVoice) !== key || !listed || listed.localService !== true ||
          utterance.voice !== finalVoice || utterance.lang !== local.lang ||
          finalVoice.localService !== true || !current()) { fail(); return; }
      utterance.onend = () => {
        if (current()) { ownedSpeech.current = null; setSpeaking(false); setStatus('Reading ended.'); }
      };
      utterance.onerror = () => fail();
      // Recheck after callbacks are installed, immediately before the only speak call.
      if (!current() || utterance.voice !== finalVoice || finalVoice.localService !== true ||
          utterance.lang !== local.lang) { fail(); return; }
      ownedSpeech.current = synthesis;
      setSpeaking(true);
      setStatus('Reading an excerpt with the selected browser-reported local voice.');
      synthesis.speak(utterance);
    } catch {
      if (current()) {
        stop();
        setError('The selected local voice could not read aloud. Text remains available.');
      }
    }
  };
  const copyText = async () => {
    const output = resultRef.current;
    if (!output || output !== result || output.file !== fileRef.current) return;
    const revision = fileEpoch.current;
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(output.text);
      if (mounted.current && revision === fileEpoch.current && resultRef.current === output) setStatus('Text copied.');
    } catch {
      if (mounted.current && revision === fileEpoch.current && resultRef.current === output) setError('Could not copy text.');
    }
  };
  const downloadText = () => {
    const output = resultRef.current;
    if (!output || output !== result || output.file !== fileRef.current) return;
    let url: string | null = null;
    let link: HTMLAnchorElement | null = null;
    try {
      url = URL.createObjectURL(new Blob([output.text], { type: 'text/plain;charset=utf-8' }));
      link = document.createElement('a');
      link.href = url;
      link.download = 'extracted.txt';
      document.body.appendChild(link);
      link.click();
    } catch {
      if (mounted.current && resultRef.current === output) setError('Could not download text.');
    } finally {
      link?.remove();
      if (url) { const ownedUrl = url; setTimeout(() => URL.revokeObjectURL(ownedUrl), 1000); }
    }
  };
  return (
    <div className="space-y-5">
      <DropZone accept=".pdf,application/pdf" files={files} onFiles={chooseFiles} />
      {files[0] && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-4 py-3 text-xs">
          <span className="min-w-0 break-all font-semibold">{files[0].name} <span className="font-mono font-normal text-neutral-500">({formatBytes(files[0].size)})</span></span>
          <button type="button" onClick={() => chooseFiles([])} className="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400">✕ Change file</button>
        </div>
      )}
      {files[0] && /\.pdf$/i.test(files[0].name) && <PdfPreview file={files[0]} title="Live preview" />}
      <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-3">
        <p className="text-sm">Extract selectable text first. Reading aloud is optional and uses only a voice your browser reports as local; this is not an independent guarantee about its underlying speech service. No default or remote voice is used.</p>
        <button type="button" disabled={busy || !files.length} onClick={extract} className="btn-primary">{busy ? 'Extracting…' : 'Extract text'}</button>
        <label className="block space-y-1 text-sm">
          <span className="font-medium">Local voice</span>
          <select className="input-field w-full min-w-0" value={selected} onChange={(event) => chooseVoice(event.currentTarget.value)}>
            <option value="">Choose a local voice</option>
            {voices.map((voice) => <option key={voiceKey(voice)} value={voiceKey(voice)}>{voice.name} ({voice.lang})</option>)}
          </select>
        </label>
        <button type="button" className="btn-secondary" onClick={refreshVoices}>Refresh voices</button>
        {!voices.length && <p className="text-sm">No browser-reported local voice is available. You can still extract, copy and download text.</p>}
        {result && <p className="text-sm">Read aloud uses up to the first 12,000 UTF-16 code units. Copy and download include all extracted text.</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" disabled={!result || !selected || speaking} onClick={read}>Read aloud</button>
          <button type="button" className="btn-secondary" disabled={!speaking} onClick={() => { stop(); setStatus('Reading stopped.'); }}>Stop Audio</button>
        </div>
        {status && <p role="status" className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{status}</p>}
        {error && <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
      </div>
      {busy && <LoadingState status="Extracting text…" variant="document" />}
      {result && <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={copyText}>Copy Text</button>
          <button type="button" className="btn-secondary" onClick={downloadText}>Download .txt</button>
        </div>
        <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-4 text-xs">{result.text}</pre>
      </div>}
    </div>
  );
}
