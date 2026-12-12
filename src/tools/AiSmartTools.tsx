import JSZip from 'jszip';
import { PDF_AI_ALIAS } from '../lib/slugAliases';
import React, { useState } from 'react';
import { diffWords } from 'diff';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import PdfPreview from '../components/PdfPreview';
import { extractAllPagesText, repairPdf, loadPdfJs, renderPageToCanvas, localPdfAnswer } from '../lib/pdfEngine';
import { textToPdf, buildSearchablePdf, OcrPage, OcrWord } from '../lib/convertEngine';
import { downloadBlob, downloadBytes, formatBytes, stripExt } from '../lib/sanitize';
import { bumpAiUsage, readSetting, SETTINGS_KEYS, getActiveCustomProvider, callCustomChat } from '../lib/settings';
import LoadingState, { useBusyJob } from '../components/LoadingState';

const OCR_LANGS = [
  ['eng', 'English'],
  ['hin', 'Hindi (हिंदी)'],
  ['ben', 'Bengali (বাংলা)'],
  ['spa', 'Spanish'],
  ['fra', 'French'],
  ['deu', 'German'],
  ['ara', 'Arabic'],
  ['chi_sim', 'Chinese (Simplified)'],
  ['jpn', 'Japanese'],
  ['rus', 'Russian'],
];

/** Adaptive grayscale + contrast stretch preprocessing to boost OCR accuracy on blurry/low-contrast scans.
 * With `binarize` (Otsu threshold) the page becomes pure black-on-white —
 * best for clean typed scans; keep it off for photos/diagrams. */
function preprocessScanCanvas(canvas: HTMLCanvasElement, opts?: { binarize?: boolean }) {
  const ctx = canvas.getContext('2d')!;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  const gray = new Uint8Array(d.length / 4);
  for (let i = 0, j = 0; i < d.length; i += 4, j++) gray[j] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  if (opts?.binarize) {
    // Otsu's method: threshold that maximises between-class variance.
    const hist = new Array<number>(256).fill(0);
    for (const v of gray) hist[v]++;
    const total = gray.length;
    let sum = 0;
    for (let t = 0; t < 256; t++) sum += t * hist[t];
    let sumB = 0;
    let wB = 0;
    let max = 0;
    let thr = 128;
    for (let t = 0; t < 256; t++) {
      wB += hist[t];
      if (wB === 0) continue;
      const wF = total - wB;
      if (wF === 0) break;
      sumB += t * hist[t];
      const mB = sumB / wB;
      const mF = (sum - sumB) / wF;
      const between = wB * wF * (mB - mF) * (mB - mF);
      if (between > max) { max = between; thr = t; }
    }
    for (let i = 0, j = 0; i < d.length; i += 4, j++) {
      const v = gray[j] > thr ? 255 : 0;
      d[i] = d[i + 1] = d[i + 2] = v;
    }
  } else {
    for (let i = 0, j = 0; i < d.length; i += 4, j++) {
      const stretched = Math.max(0, Math.min(255, (gray[j] - 128) * 1.45 + 128));
      d[i] = d[i + 1] = d[i + 2] = stretched;
    }
  }
  ctx.putImageData(img, 0, 0);
}

/** Map a page's embedded text-layer items to word boxes in canvas pixels,
 * so a page that needs no OCR still gets an invisible text layer in the
 * searchable PDF. `scale` is the render scale of the canvas. */
function textItemsToCanvasWords(
  tc: { items: Array<{ str?: string; transform?: number[] }> },
  heightPt: number,
  scale: number
): OcrWord[] {
  const words: OcrWord[] = [];
  for (const it of tc.items) {
    if (!it.str?.trim() || !it.transform) continue;
    const [a, , , d, e, f] = it.transform;
    const size = Math.max(4, Math.abs(d) || Math.abs(a) || 10);
    const wPt = it.str.length * size * 0.5;
    words.push({
      text: it.str,
      bbox: {
        x0: e * scale,
        // PDF y is bottom-left, canvas y is top-left: the glyphs sit above
        // the baseline f, so the box top is (height - f - size).
        y0: (heightPt - f - size) * scale,
        x1: (e + wPt) * scale,
        y1: (heightPt - f) * scale,
      },
    });
  }
  return words;
}

export default function AiSmartTools({ tool }: { tool: ToolDef }) {
  const slug = PDF_AI_ALIAS[tool.slug] || tool.slug;
  const [files, setFiles] = useState<File[]>([]);
  const [apiKey, setApiKey] = useState(() => {
    // A key saved in /settings (localStorage, persistent) wins; the tool's
    // own field keeps the old per-session behaviour as a fallback.
    try { return localStorage.getItem('zeropdf-gemini-key') || sessionStorage.getItem('zeropdf-gemini-key') || ''; } catch { return ''; }
  });
  const [question, setQuestion] = useState('What are the main findings, dates, and action items?');
  const [ocrLang, setOcrLang] = useState('eng');
  const [enhanceScan, setEnhanceScan] = useState(true);
  // PSM 6 (uniform text block) is the most accurate layout for slides and
  // documents; PSM 3 (fully automatic) is the fallback for mixed layouts.
  const [ocrPsm, setOcrPsm] = useState('6');
  const [ocrBinarize, setOcrBinarize] = useState(false);
  const [output, setOutput] = useState('');
  const [diffParts, setDiffParts] = useState<Array<{ value: string; added?: boolean; removed?: boolean }>>([]);
  const { busy, begin: beginJob, end: endJob } = useBusyJob();
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  // Last produced file: rendered as a real Download button (a user gesture).
  // Auto-download from inside an async job is unreliable, so the button is
  // the primary path; the global DownloadBar is the fallback.
  const [dl, setDl] = useState<{ blob: Blob; name: string } | null>(null);
  const saveBlob = (blob: Blob, name: string) => { setDl({ blob, name }); downloadBlob(blob, name); };
  const saveBytes = (bytes: Uint8Array, name: string, mime?: string) => {
    setDl({ blob: new Blob([bytes], { type: mime || 'application/pdf' }), name });
    downloadBytes(bytes, name, mime);
  };


  // AI call: Gemini by default, or the user's active custom provider
  // (OpenAI chat / Anthropic messages) when Settings says so. A custom
  // provider with a saved model works even with no key (keyless providers);
  // the tool's own key field, when filled, overrides the saved provider key.
  const activeCustom = () => (readSetting(SETTINGS_KEYS.aiProvider, 'gemini') === 'custom' ? getActiveCustomProvider() : null);
  const aiLabel = () => activeCustom()?.name || 'Gemini';
  const aiAvailable = () => {
    if (apiKey.trim()) return true;
    const cp = activeCustom();
    return !!(cp && cp.model);
  };

  const callAi = async (prompt: string) => {
    const cp = activeCustom();
    if (cp) {
      const text = await callCustomChat(cp, prompt, apiKey.trim() || undefined);
      bumpAiUsage();
      return text;
    }
    return callGemini(prompt);
  };

  const callGemini = async (prompt: string) => {
    const key = apiKey.trim();
    if (!key) throw new Error('Enter your free Google Gemini API key (stays in your browser session).');
    try { sessionStorage.setItem('zeropdf-gemini-key', key); } catch {}
    // Preferred model chosen in /settings; gemini-2.0-flash is the default.
    const model = readSetting(SETTINGS_KEYS.geminiModel, '') || 'gemini-2.0-flash';
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || 'AI request failed.');
    bumpAiUsage();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response returned.';
  };

  const localExtractiveSummary = (fullText: string) => {
    const sentences = fullText.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).filter((s) => s.length > 35);
    if (!sentences.length) return 'No selectable text found. Run OCR PDF first for scanned documents.';
    const freq = new Map<string, number>();
    fullText.toLowerCase().match(/[a-z]{4,}/g)?.forEach((w) => freq.set(w, (freq.get(w) || 0) + 1));
    const scored = sentences.map((s, idx) => ({
      s, idx,
      score: (s.toLowerCase().match(/[a-z]{4,}/g) || []).reduce((acc, w) => acc + (freq.get(w) || 0), 0) / Math.sqrt(s.length),
    }));
    return scored.sort((a, b) => b.score - a.score).slice(0, 7).sort((a, b) => a.idx - b.idx).map((x) => `• ${x.s}`).join('\n\n');
  };

  const run = async () => {
    if (!files.length) return;
    await beginJob(); setError(''); setStatus(''); setOutput(''); setDiffParts([]);
    try {
      const f0 = files[0];
      const base = stripExt(f0.name);
      const bytes0 = new Uint8Array(await f0.arrayBuffer());

      if (slug === 'repair-pdf') {
        const res = await repairPdf(bytes0);
        saveBytes(res.bytes, `${base}_repaired.pdf`);
        setStatus(`Repaired document cleanly (${formatBytes(res.bytes.byteLength)}).`);
      } else if (slug === 'compare-pdfs') {
        if (files.length < 2) throw new Error('Upload 2 PDFs to compare.');
        const [t1, t2] = await Promise.all([
          extractAllPagesText(bytes0),
          extractAllPagesText(new Uint8Array(await files[1].arrayBuffer())),
        ]);
        const parts = diffWords(t1.join('\n\n'), t2.join('\n\n'));
        setDiffParts(parts);
        setStatus(`Compared both PDFs: ${parts.filter((p) => p.added || p.removed).length} changed segment(s).`);
      } else if (slug === 'summarize-pdf') {
        const text = (await extractAllPagesText(bytes0)).join('\n\n');
        if (aiAvailable()) {
          setOutput(await callAi(`Summarize this PDF clearly in bullet points:\n\n${text.slice(0, 28000)}`));
          setStatus(`Generated AI summary (${aiLabel()}).`);
        } else {
          setOutput(localExtractiveSummary(text));
          setStatus('Generated 100% offline summary (add an API key for AI mode).');
        }
      } else if (slug === 'chat-with-pdf') {
        const pages = await extractAllPagesText(bytes0);
        if (!question.trim()) throw new Error('Ask a question first.');
        if (aiAvailable()) {
          setOutput(await callAi(`Document content:\n${pages.join('\n\n').slice(0, 28000)}\n\nQuestion: ${question}`));
          setStatus(`Answered with ${aiLabel()} (your API key).`);
        } else {
          setOutput(localPdfAnswer(pages, question));
          setStatus('Answered by local search — no API key needed. Add a key in Settings for full AI answers.');
        }
      } else if (slug === 'ocr-pdf') {
        const w = window as unknown as { Tesseract?: { recognize: (src: HTMLCanvasElement, lang: string, opts?: Record<string, string>) => Promise<{ data: { text: string; confidence: number; words?: Array<{ text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } }> } }> } };
        if (!w.Tesseract) {
          setStatus('Loading local OCR language engine...');
          await new Promise<void>((resolve, reject) => {
            const sc = document.createElement('script');
            sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js';
            sc.onload = () => resolve();
            sc.onerror = () => reject(new Error('Could not load OCR engine. Check your internet connection once to cache it.'));
            document.head.appendChild(sc);
          });
        }
        const zip = new JSZip();
        const allTexts: string[] = [];
        for (let fi = 0; fi < files.length; fi++) {
          const curFile = files[fi];
          const curBytes = new Uint8Array(await curFile.arrayBuffer());
          const pdf = await loadPdfJs(curBytes);
          const texts: string[] = [];
          const ocrPages: OcrPage[] = [];
          const confidences: number[] = [];
          let ocrCount = 0;
          let textCount = 0;
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const vp = page.getViewport({ scale: 1 });
            // Smart OCR (the Docling approach): if the page already has a
            // real text layer, use it — OCR only the image pages. On a
            // mixed deck this skips most pages entirely, which is the
            // biggest real speed win available.
            const tc = await page.getTextContent();
            const embedded = tc.items
              .map((it) => (it as { str?: string }).str || '')
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim();
            if (embedded.length >= 50) {
              textCount++;
              texts.push(`--- Page ${i} (text layer, no OCR needed) ---\n${embedded}`);
              const canvas = await renderPageToCanvas(pdf, i, 2.0);
              ocrPages.push({
                canvas,
                words: textItemsToCanvasWords(tc, vp.height, 2.0),
                widthPt: vp.width,
                heightPt: vp.height,
              });
              setStatus(`File ${fi + 1}/${files.length} — page ${i}/${pdf.numPages} already has text, skipped OCR.`);
              continue;
            }
            ocrCount++;
            setStatus(`File ${fi + 1}/${files.length} — scanning page ${i}/${pdf.numPages} (${ocrLang})...`);
            // 3.0x render (~300 DPI) with contrast boost: the single biggest
            // accuracy win over the old 2.0x. PSM 6 for uniform blocks.
            const canvas = await renderPageToCanvas(pdf, i, enhanceScan ? 3.0 : 2.5);
            if (enhanceScan) preprocessScanCanvas(canvas, { binarize: ocrBinarize });
            const res = await w.Tesseract!.recognize(canvas, ocrLang, {
              tessedit_pageseg_mode: ocrPsm,
              preserve_interword_spaces: '1',
            });
            const words = (res.data.words || []).filter((wd) => wd.text.trim());
            const conf = Math.round(res.data.confidence || 0);
            confidences.push(conf);
            texts.push(`--- Page ${i} (confidence ${conf}%) ---\n${res.data.text.trim()}`);
            ocrPages.push({ canvas, words, widthPt: vp.width, heightPt: vp.height });
          }
          const full = texts.join('\n\n');
          allTexts.push(`=== ${curFile.name} ===\n${full}`);
          const meanConf = confidences.length ? Math.round(confidences.reduce((a, b) => a + b, 0) / confidences.length) : 0;
          // True searchable PDF: original page images + invisible OCR text
          // layer (looks identical to the scan, fully searchable/selectable).
          const searchablePdf = await buildSearchablePdf(ocrPages);
          if (files.length === 1) {
            saveBytes(searchablePdf, `${stripExt(curFile.name)}_ocr.pdf`);
          } else {
            zip.file(`${stripExt(curFile.name)}_ocr.pdf`, searchablePdf);
          }
          setStatus(ocrCount === 0
            ? `All ${textCount} page(s) already had text — no OCR needed. Searchable PDF downloaded.`
            : `OCR finished! ${ocrCount} page(s) OCR'd, ${textCount} used their text layer. Mean confidence ${meanConf}%.${meanConf < 70 ? ' Low confidence — try the other layout mode or Binarize for clean scans.' : ''} Searchable PDF downloaded.`);
        }
        setOutput(allTexts.join('\n\n'));
        if (files.length > 1) {
          saveBlob(await zip.generateAsync({ type: 'blob' }), `batch_ocr_${files.length}_pdfs.zip`);
          setStatus(`Batch OCR finished on ${files.length} PDFs! ZIP downloaded.`);
        }
      }
    } catch (e) {
      setError((e as Error).message || 'Operation failed.');
    } finally {
      endJob();
    }
  };

  return (
    <div className="space-y-5">
      <DropZone multiple={slug === 'compare-pdfs' || slug === 'ocr-pdf'} files={files} onFiles={setFiles} label={slug === 'compare-pdfs' ? 'Upload 2 PDFs (Original first, Revised second)' : 'Drop a PDF file here'} />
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

      {/* Live preview (batch 14): see the PDF(s) before asking the AI about them. */}
      {slug === 'compare-pdfs' && files.map((f, i) => (
        <PdfPreview key={`${f.name}-${i}`} file={f} title={`Preview — ${i === 0 ? 'Original' : 'Revised'}: ${f.name}`} maxInitial={3} thumbWidth={96} />
      ))}
      {slug !== 'compare-pdfs' && files[0] && <PdfPreview file={files[0]} title="Live preview" />}

      {slug === 'ocr-pdf' && (
        <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs items-center">
          <label className="space-y-1">
            <span className="font-semibold">Document Language</span>
            <select value={ocrLang} onChange={(e) => setOcrLang(e.target.value)} className="input-field">
              {OCR_LANGS.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Page Layout</span>
            <select value={ocrPsm} onChange={(e) => setOcrPsm(e.target.value)} className="input-field">
              <option value="6">Single text block (slides, documents)</option>
              <option value="3">Automatic (mixed layouts)</option>
            </select>
          </label>
          <label className="flex items-center gap-2 pt-4">
            <input type="checkbox" checked={enhanceScan} onChange={(e) => setEnhanceScan(e.target.checked)} />
            <span>Smart scan contrast boost (3× HD preprocessing for blurry scans)</span>
          </label>
          <label className="flex items-center gap-2 pt-4">
            <input type="checkbox" checked={ocrBinarize} onChange={(e) => setOcrBinarize(e.target.checked)} />
            <span>Binarize — pure black-on-white (best for clean typed scans)</span>
          </label>
        </div>
      )}
      {slug === 'ocr-pdf' && (
        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Smart OCR: pages that already have selectable text are used as-is — only image pages are OCR'd, so mixed documents finish much faster.</p>
      )}

      {(slug === 'chat-with-pdf' || slug === 'summarize-pdf') && (
        <div className="space-y-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs">
          <label className="block space-y-1">
            <span className="font-medium">Google Gemini API Key ({slug === 'summarize-pdf' ? 'Optional — leave blank for 100% offline summary' : 'Optional — leave blank for local search answers (no AI key needed)'})</span>
            <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="AIza..." className="input-field" />
          </label>
          {slug === 'chat-with-pdf' && (
            <textarea rows={3} value={question} onChange={(e) => setQuestion(e.target.value)} className="input-field" placeholder="Ask anything about your PDF..." />
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-3">
        <button type="button" disabled={!files.length || busy} onClick={run} className="btn-primary">
          {busy ? 'Working...' : `Run ${tool.name}`}
        </button>
        {output && (
          <>
            <button type="button" className="btn-secondary" onClick={() => navigator.clipboard.writeText(output)}>Copy Text</button>
            <button type="button" className="btn-secondary" onClick={() => saveBlob(new Blob([output], { type: 'text/plain' }), 'ocr_output.txt')}>Download .txt</button>
          </>
        )}
        {diffParts.length > 0 && (
          <button
            type="button"
            className="btn-secondary"
            onClick={async () => {
              const txt = diffParts.map((p) => (p.added ? `[+ ${p.value}]` : p.removed ? `[- ${p.value}]` : p.value)).join('');
              saveBytes(await textToPdf(txt, { title: 'PDF Redline Comparison' }), 'pdf_redline_diff.pdf');
            }}
          >
            Download Redline PDF
          </button>
        )}
        {status && <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{status}</span>}
        {status && dl && (
          <button type="button" className="btn-primary" onClick={() => downloadBlob(dl.blob, dl.name)}>
            Download {dl.name}
          </button>
        )}
        {error && <span className="text-xs font-medium text-red-600 dark:text-red-400">{error}</span>}
      </div>

      {busy && <LoadingState status={status || 'Working…'} variant="lines" />}

      {output && (
        <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#171717] p-4 text-xs leading-relaxed">
          {output}
        </pre>
      )}

      {diffParts.length > 0 && (
        <div className="max-h-96 overflow-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs leading-relaxed">
          {diffParts.map((p, idx) => (
            <span key={idx} className={p.added ? 'bg-emerald-200/70 dark:bg-emerald-900/60 px-0.5' : p.removed ? 'bg-red-200/70 dark:bg-red-900/60 line-through px-0.5' : ''}>
              {p.value}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
