import JSZip from 'jszip';
import { uniqueZipName } from '../lib/zipNames';
import { PDF_AI_ALIAS } from '../lib/slugAliases';
import React, { useRef, useState } from 'react';
import { diffWords } from 'diff';
import type { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import PdfPreview from '../components/PdfPreview';
import { extractAllPagesText, repairPdf, localPdfAnswer } from '../lib/pdfEngine';
import { textToPdf } from '../lib/convertEngine';
import { createPdfOcrSession } from '../lib/pdfOcr';
import { clearDownloadIfCurrent, downloadBlob, downloadBytes, formatBytes, stripExt } from '../lib/sanitize';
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

// Blank pages, image-only pages and pages containing only whitespace/invisible
// controls cannot support a claim about their content. Do not call them scans.
function comparisonTextIssue(side: 'Original' | 'Revised', pages: string[]): string | null {
  const missing = pages.flatMap((text, i) => /[^\s\p{Cc}\p{Cf}]/u.test(text) ? [] : [i + 1]);
  if (!pages.length || missing.length === pages.length) return `${side} PDF has no selectable text`;
  if (!missing.length) return null;
  return missing.length === 1
    ? `${side} PDF page ${missing[0]} has no selectable text`
    : `${side} PDF pages ${missing.join(', ')} have no selectable text`;
}

export default function AiSmartTools({ tool }: { tool: ToolDef }) {
  const slug = PDF_AI_ALIAS[tool.slug] || tool.slug;
  const isCompare = slug === 'compare-pdfs';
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
  const compareGeneration = useRef(0);
  const readyCompareGeneration = useRef<number | null>(null);
  const ownedRedline = useRef<Blob | null>(null);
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

  const clearComparison = () => {
    const generation = ++compareGeneration.current;
    readyCompareGeneration.current = null;
    if (ownedRedline.current) {
      clearDownloadIfCurrent(ownedRedline.current);
      ownedRedline.current = null;
    }
    setDl(null);
    setError('');
    setStatus('');
    setDiffParts([]);
    return generation;
  };

  const replaceFiles = (selected: File[]) => {
    if (isCompare) clearComparison();
    setFiles(selected);
  };

  const runComparison = async () => {
    const generation = clearComparison();
    const current = () => compareGeneration.current === generation;
    const [original, revised] = files;
    try {
      await beginJob();
      if (!current()) return;
      if (!revised) throw new Error('Upload 2 PDFs to compare.');
      const bytes = await Promise.all([original.arrayBuffer(), revised.arrayBuffer()]);
      if (!current()) return;
      const [originalPages, revisedPages] = await Promise.all(bytes.map((b) => extractAllPagesText(new Uint8Array(b))));
      if (!current()) return;
      const issues = [comparisonTextIssue('Original', originalPages), comparisonTextIssue('Revised', revisedPages)].filter(Boolean);
      if (issues.length) throw new Error(`${issues.join('. ')}. Pages without selectable text can be blank or image-only. No comparison was produced.`);

      const parts = diffWords(originalPages.join('\n\n'), revisedPages.join('\n\n'));
      const changed = parts.filter((p) => p.added || p.removed).length;
      readyCompareGeneration.current = generation;
      setDiffParts(parts);
      setStatus(changed
        ? `Compared both PDFs: ${changed} changed segment(s) in selectable text.`
        : 'No changes found in selectable text. Images and layout were not compared.');
    } catch (e) {
      if (current()) setError((e as Error).message || 'Comparison failed.');
    } finally {
      endJob();
    }
  };

  const downloadRedline = async () => {
    const generation = readyCompareGeneration.current;
    if (generation === null || generation !== compareGeneration.current) return;
    try {
      const txt = diffParts.map((p) => (p.added ? `[+ ${p.value}]` : p.removed ? `[- ${p.value}]` : p.value)).join('');
      const bytes = await textToPdf(txt, { title: 'PDF Redline Comparison' });
      if (generation !== compareGeneration.current) return;
      // Use the exact same Blob in the inline button and global fallback.
      const blob = new Blob([Uint8Array.from(bytes).buffer], { type: 'application/pdf' });
      ownedRedline.current = blob;
      saveBlob(blob, 'pdf_redline_diff.pdf');
    } catch (e) {
      if (generation === compareGeneration.current) setError((e as Error).message || 'Could not create the redline.');
    }
  };

  const run = async () => {
    if (!files.length) return;
    if (isCompare) return runComparison();
    await beginJob(); setDl(null); setError(''); setStatus(''); setOutput(''); setDiffParts([]);
    try {
      const f0 = files[0];
      const base = stripExt(f0.name);
      const bytes0 = new Uint8Array(await f0.arrayBuffer());

      if (slug === 'repair-pdf') {
        const res = await repairPdf(bytes0);
        saveBytes(res.bytes, `${base}_repaired.pdf`);
        setStatus(`Repaired document cleanly (${formatBytes(res.bytes.byteLength)}).`);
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
        const session = createPdfOcrSession(ocrLang, ocrPsm);
        const zip = new JSZip();
        const allTexts: string[] = [];
        let empty = 0;
        try {
          for (let fi = 0; fi < files.length; fi++) {
            const curFile = files[fi];
            const result = await session.process(
              fi === 0 ? bytes0 : new Uint8Array(await curFile.arrayBuffer()),
              message => setStatus(`File ${fi + 1}/${files.length} — ${message}`),
              enhanceScan ? canvas => preprocessScanCanvas(canvas, { binarize: ocrBinarize }) : undefined,
            );
            empty += result.empty;
            allTexts.push(`=== ${curFile.name} ===\n${result.text}`);
            const name = `${stripExt(curFile.name)}_ocr.pdf`;
            if (files.length === 1) {
              saveBytes(result.bytes, name);
              const missing = result.empty ? ` No new text detected on ${result.empty} page(s); those pages are unchanged.` : '';
              setStatus(!result.scanned
                ? `All ${result.skipped} page(s) already had text. Original PDF preserved.`
                : `OCR finished! ${result.scanned} page(s) scanned, ${result.skipped} already had text. Mean confidence ${result.mean}%.${missing}${result.mean < 70 ? ' Low confidence: try another layout or Binarize.' : ''}`);
            } else {
              zip.file(uniqueZipName(zip, name), result.bytes);
            }
          }
          setOutput(allTexts.join('\n\n'));
          if (files.length > 1) {
            saveBlob(await zip.generateAsync({ type: 'blob' }), `batch_ocr_${files.length}_pdfs.zip`);
            setStatus(`Batch OCR finished on ${files.length} PDFs.${empty ? ` No new text detected on ${empty} page(s); those pages are unchanged.` : ''}`);
          }
        } finally {
          await session.close();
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
      <DropZone multiple={isCompare || slug === 'ocr-pdf'} files={files} onFiles={isCompare ? replaceFiles : setFiles} label={isCompare ? 'Upload 2 PDFs (Original first, Revised second)' : 'Drop a PDF file here'} />
      {isCompare && (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Compares selectable text, not images or layout. If your pages contain text in images, try <a className="underline" href="/ocr-pdf/">OCR PDF</a> first.
        </p>
      )}
      {/* File bar (ZeroPDFs: name/size + Change file, above the workspace). */}
      {files.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-4 py-3 text-xs">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            {files.map((f, i) => (
              <span key={`${f.name}-${i}`} className="truncate font-semibold">{f.name} <span className="font-mono font-normal text-neutral-500">({formatBytes(f.size)})</span></span>
            ))}
          </div>
          <button type="button" onClick={() => replaceFiles([])} className="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400">✕ Change file</button>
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
        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Text-only pages are kept as-is. For pages with images, OCR looks for text beyond the parts you can already select. Check the searchable copy against the original.</p>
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
          <button type="button" className="btn-secondary" onClick={downloadRedline}>
            Download Redline PDF
          </button>
        )}
        {status && <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{status}</span>}
        {status && dl && (
          <button type="button" className="btn-primary" onClick={() => downloadBlob(dl.blob, dl.name)}>
            Download {dl.name}
          </button>
        )}
        {error && <span role={isCompare ? 'alert' : undefined} className="text-xs font-medium text-red-600 dark:text-red-400">{error}</span>}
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
