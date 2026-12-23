import JSZip from 'jszip';
import { PDF_AI_ALIAS } from '../lib/slugAliases';
import React, { useEffect, useRef, useState } from 'react';
import { diffWords } from 'diff';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import PdfPreview from '../components/PdfPreview';
import { extractAllPagesText, repairPdf, loadPdfJs, renderPageToCanvas, localPdfAnswer } from '../lib/pdfEngine';
import { textToPdf, buildSearchablePdf, OcrPage, OcrWord } from '../lib/convertEngine';
import { downloadBlob, downloadBytes, formatBytes, stripExt } from '../lib/sanitize';
import { bumpAiUsage, readSetting, SETTINGS_KEYS, getActiveCustomProvider, callCustomChat, reviewedCustomEndpoint } from '../lib/settings';
import LoadingState, { useBusyJob } from '../components/LoadingState';
import { createPdfAiReviewGate, type PdfAiProvider, type PdfAiReview } from '../lib/pdfAiReviewGate';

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
  const pdfAi = slug === 'chat-with-pdf' || slug === 'summarize-pdf';
  const reviewGate = useRef(createPdfAiReviewGate<File>()).current;
  const [review, setReview] = useState<PdfAiReview<File> | null>(null);
  const currentInput = useRef({ files, question, apiKey });
  const onlineOperation = useRef(false);
  const mounted = useRef(true);
  const clearReview = () => { reviewGate.invalidate(); setReview(null); };
  const changeFiles = (value: File[]) => { currentInput.current.files = value; if (pdfAi) clearReview(); setFiles(value); };
  const changeKey = (value: string) => { currentInput.current.apiKey = value; clearReview(); setApiKey(value); };
  const changeQuestion = (value: string) => { currentInput.current.question = value; clearReview(); setQuestion(value); };
  useEffect(() => {
    mounted.current = true;
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || [SETTINGS_KEYS.aiProvider, SETTINGS_KEYS.customActive, SETTINGS_KEYS.customProviders, SETTINGS_KEYS.geminiKey, SETTINGS_KEYS.geminiModel].some(key => key === event.key)) {
        reviewGate.invalidate(); setReview(null);
      }
    };
    if (pdfAi) window.addEventListener('storage', onStorage);
    return () => { mounted.current = false; reviewGate.invalidate(); if (pdfAi) window.removeEventListener('storage', onStorage); };
  }, [slug]);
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

  // Freeze the actionable provider configuration for the reviewed request.
  // Keep keys and fingerprints in memory, and never reveal them in the review.
  const captureProvider = (): PdfAiProvider | null => {
    const cp = activeCustom();
    const key = currentInput.current.apiKey.trim();
    if (cp) {
      if (!cp.model.trim() || !cp.baseUrl.trim() || (cp.apiType === 'anthropic' && !key && !cp.apiKey)) return null;
      const target = reviewedCustomEndpoint(cp.baseUrl, cp.apiType);
      const keyNote = key ? 'The key in this tool’s key field overrides the saved custom-provider key and will be sent to this custom provider.' : cp.apiKey ? 'The saved custom-provider key will be sent.' : 'No API key is configured for this provider.';
      return {
        name: cp.name, endpoint: target.endpoint, model: cp.model,
        credentialNote: keyNote + (target.localHttpWarning ? ' Local HTTP loopback connection: traffic is not encrypted. Send only if you trust this local provider.' : ''),
        fingerprint: JSON.stringify(['custom', cp.id, cp.name, cp.baseUrl, target.endpoint, cp.apiType, cp.model, cp.apiKey, key]),
        send: async prompt => { const text = await callCustomChat(cp, prompt, key || undefined, 'error', target.endpoint); bumpAiUsage(); return text; },
      };
    }
    if (!key) return null;
    const model = readSetting(SETTINGS_KEYS.geminiModel, '') || 'gemini-2.0-flash';
    return {
      name: 'Google Gemini', endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent',
      model, credentialNote: 'The Gemini API key will be sent to Google.', fingerprint: JSON.stringify(['gemini', model, key]), send: prompt => callGemini(prompt, key, model),
    };
  };

  const currentProvider = () => { try { return captureProvider(); } catch { return null; } };

  const callGemini = async (prompt: string, key: string, model: string) => {
    if (!key) throw new Error('Enter your Google Gemini API key to connect to Gemini.');
    try { sessionStorage.setItem('zeropdf-gemini-key', key); } catch {}
    // The reviewed model and credential are used without a new settings lookup.
    let res: Response;
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
        method: 'POST',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      });
    } catch { throw new Error('Could not reach the reviewed Gemini endpoint. Check the connection.'); }
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(`Reviewed AI request failed (HTTP ${res.status}).`);
    if (!data) throw new Error('The reviewed Gemini endpoint returned an unreadable response.');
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

  const currentContext = () => {
    const input = currentInput.current;
    return input.files[0] ? { file: input.files[0], question: slug === 'chat-with-pdf' ? input.question : '' } : null;
  };

  const reviewOnline = async () => {
    if (!pdfAi || onlineOperation.current) return;
    const context = currentContext();
    if (!context) return;
    const token = reviewGate.invalidate(); setReview(null);
    onlineOperation.current = true;
    try {
      await beginJob(); setError(''); setStatus(''); setOutput('');
      if (!mounted.current || !reviewGate.isCurrent(token)) return;
      const provider = captureProvider();
      if (!provider) throw new Error('Configure a usable AI connection in Settings or enter a Gemini key.');
      if (slug === 'chat-with-pdf' && !context.question.trim()) throw new Error('Ask a question first.');
      const pages = await extractAllPagesText(new Uint8Array(await context.file.arrayBuffer()));
      if (!mounted.current || !reviewGate.isCurrent(token)) return;
      const freshContext = currentContext(), freshProvider = captureProvider();
      if (!freshContext || freshContext.file !== context.file || freshContext.question !== context.question || freshProvider?.fingerprint !== provider.fingerprint) {
        clearReview(); setStatus('Input or provider changed. Review again before sending.'); return;
      }
      const next = reviewGate.prepare(token, context, provider, pages.join('\n\n'), slug === 'chat-with-pdf');
      if (next) setReview(next);
    } catch (e) {
      if (mounted.current && reviewGate.isCurrent(token)) setError((e as Error).message || 'Could not prepare online review.');
    } finally { onlineOperation.current = false; endJob(); }
  };

  const sendReview = async (shown: PdfAiReview<File>) => {
    if (!pdfAi || onlineOperation.current) return;
    onlineOperation.current = true;
    let resultToken: number | null = null;
    let sentFingerprint: string | null = null;
    const currentResponse = () => mounted.current && resultToken !== null && reviewGate.isCurrent(resultToken) && currentProvider()?.fingerprint === sentFingerprint;
    try {
      await beginJob();
      if (!mounted.current) return;
      const accepted = reviewGate.take(shown, currentContext(), currentProvider());
      setReview(null);
      if (!accepted) { clearReview(); setStatus('Input or provider changed. Review again before sending.'); return; }
      resultToken = accepted.resultToken; sentFingerprint = accepted.review.provider.fingerprint;
      // The gate consumes consent synchronously; call only the captured request.
      setError(''); setStatus('');
      const text = await accepted.review.provider.send(accepted.review.prompt);
      if (currentResponse()) {
        setOutput(text);
        setStatus(slug === 'chat-with-pdf' ? `Answered with ${accepted.review.provider.name}.` : `Generated AI summary (${accepted.review.provider.name}).`);
      }
    } catch (e) {
      if (mounted.current && (resultToken === null || currentResponse())) { clearReview(); setError((e as Error).message || 'Online request failed.'); }
    } finally { onlineOperation.current = false; endJob(); }
  };

  const run = async () => {
    if (!files.length || (pdfAi && onlineOperation.current)) return;
    if (pdfAi) { onlineOperation.current = true; clearReview(); }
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
        setOutput(localExtractiveSummary(text));
        setStatus('Generated local summary.');
      } else if (slug === 'chat-with-pdf') {
        const pages = await extractAllPagesText(bytes0);
        if (!question.trim()) throw new Error('Ask a question first.');
        setOutput(localPdfAnswer(pages, question));
        setStatus('Answered by local search — no document text sent to an AI provider.');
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
      if (pdfAi) onlineOperation.current = false;
      endJob();
    }
  };

  return (
    <div className="space-y-5">
      <DropZone multiple={slug === 'compare-pdfs' || slug === 'ocr-pdf'} files={files} onFiles={changeFiles} label={slug === 'compare-pdfs' ? 'Upload 2 PDFs (Original first, Revised second)' : 'Drop a PDF file here'} />
      {/* File bar (ZeroPDFs: name/size + Change file, above the workspace). */}
      {files.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] px-4 py-3 text-xs">
          <div className="flex min-w-0 max-w-full flex-1 basis-[12rem] flex-wrap items-center gap-x-3 gap-y-1">
            {files.map((f, i) => (
              <span key={`${f.name}-${i}`} className="min-w-0 max-w-full [overflow-wrap:anywhere] font-semibold">{f.name} <span className="font-mono font-normal text-slate-600 dark:text-slate-300">({formatBytes(f.size)})</span></span>
            ))}
          </div>
          <button type="button" onClick={() => changeFiles([])} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border px-3 py-1 text-xs font-semibold hover:border-blue-600 hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:hover:border-blue-400 dark:hover:text-blue-300 dark:focus-visible:outline-blue-300">{files.length === 1 ? 'Clear file' : 'Clear files'}</button>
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
            <span className="font-medium">Google Gemini API Key (optional; a configured custom provider may also enable connected AI)</span>
            <input type="password" value={apiKey} onChange={(e) => changeKey(e.currentTarget.value)} placeholder="AIza..." className="input-field" />
          </label>
          <p>Run locally does not send document text to an AI provider. {aiAvailable() ? <>You can also review an online request for {aiLabel()} and choose whether to send it.</> : <>Configure an AI provider to enable online review.</>}</p>
          {slug === 'chat-with-pdf' && (
            <textarea rows={3} value={question} onChange={(e) => changeQuestion(e.currentTarget.value)} className="input-field" placeholder="Ask anything about your PDF..." />
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-3">
        <button type="button" disabled={!files.length || busy} onClick={run} className="btn-primary">
          {busy ? 'Working...' : pdfAi ? 'Run locally' : `Run ${tool.name}`}
        </button>
        {pdfAi && <button type="button" className="btn-secondary" disabled={!files.length || busy || !aiAvailable()} onClick={reviewOnline}>Review online request</button>}
        {pdfAi && review && (
          <section className="w-full space-y-2 rounded-xl border p-3 text-xs" aria-label="Review online AI request">
            <p><strong>Destination:</strong> {review.provider.name} ({review.provider.endpoint}), model {review.provider.model}.</p>
            <p>Sending shares {review.textCount.toLocaleString()} characters of extracted PDF text{slug === 'chat-with-pdf' ? ' and your question' : ''} with this provider. The original PDF file is not posted. {review.provider.credentialNote} The provider also receives normal request information. Do not send confidential content.</p>
            <details><summary className="cursor-pointer">Review the exact text request</summary><pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words">{review.prompt}</pre></details>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-primary" disabled={busy} onClick={() => sendReview(review)}>Send to {review.provider.name}</button>
              <button type="button" className="btn-secondary" onClick={clearReview}>Cancel online request</button>
            </div>
          </section>
        )}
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
