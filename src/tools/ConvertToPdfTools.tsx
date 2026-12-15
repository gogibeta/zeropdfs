import { PDF_TO_ALIAS } from '../lib/slugAliases';
import React, { useEffect, useRef, useState } from 'react';
import type { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import PdfPreview from '../components/PdfPreview';
import LoadingState, { useBusyJob } from '../components/LoadingState';
import {
  imagesToPdf,
  wordToPdf,
  pptxToPdf,
  htmlOrMarkdownToPdf,
  htmlToPdfExact,
  sanitizeHtmlKeepStyles,
  textToPdf,
  audioToPdf,
  epubToPdf,
} from '../lib/convertEngine';
import { parseSpreadsheet, spreadsheetToPdf, type ParsedWorkbook, type SpreadsheetPdfOptions } from '../lib/spreadsheetPdf';
import { clearDownloadIfCurrent, downloadBlob, downloadBytes, formatBytes, stripExt } from '../lib/sanitize';

const IMAGE_SLUGS = new Set(['images-to-pdf', 'png-to-pdf', 'tiff-to-pdf', 'webp-to-pdf', 'jfif-to-pdf', 'svg-to-pdf', 'bmp-to-pdf', 'gif-to-pdf']);

export default function ConvertToPdfTools({ tool }: { tool: ToolDef }) {
  const slug = PDF_TO_ALIAS[tool.slug] || tool.slug;
  const isJfif = slug === 'jfif-to-pdf';

  const [files, setFiles] = useState<File[]>([]);
  const [pageSize, setPageSize] = useState<'fit' | 'a4' | 'letter'>('a4');
  const [textInput, setTextInput] = useState(
    slug === 'markdown-to-pdf'
      ? '# Project Notes\n\n- Zero server upload\n- Instant browser PDF export\n\n## Summary\nBuilt for Cloudflare Pages.'
      : slug === 'html-to-pdf'
      ? '<h1>Invoice Summary</h1><p>Generated locally in your browser.</p>'
      : ''
  );
  const [docTitle, setDocTitle] = useState('Document');
  const [lineNumbers, setLineNumbers] = useState(false);
  // HTML to PDF: Exact-look mode (keeps CSS) vs Text-document mode.
  const [htmlMode, setHtmlMode] = useState<'exact' | 'text'>('exact');
  const [htmlPage, setHtmlPage] = useState<'a4' | 'letter'>('a4');
  const [htmlOrient, setHtmlOrient] = useState<'portrait' | 'landscape'>('portrait');
  const [htmlMargin, setHtmlMargin] = useState<'none' | 'small' | 'large'>('small');
  const htmlPreviewDoc = slug === 'html-to-pdf' && htmlMode === 'exact'
    ? (() => { try { const { css, body } = sanitizeHtmlKeepStyles(textInput); return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:16px}img{max-width:100%}${css}</style></head><body>${body}</body></html>`; } catch { return ''; } })()
    : '';
  const { busy, begin: beginJob, end: endJob } = useBusyJob();
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  // Last produced file: rendered as a real Download button (a user gesture).
  // Auto-download from inside an async job is unreliable, so the button is
  // the primary path; the global DownloadBar is the fallback.
  const [dl, setDl] = useState<{ blob: Blob; name: string } | null>(null);
  // Spreadsheet (excel-to-pdf / csv-to-pdf): parsed workbook + options.
  const isExcel = slug === 'excel-to-pdf';
  const isSheet = isExcel || slug === 'csv-to-pdf';
  const [workbook, setWorkbook] = useState<ParsedWorkbook | null>(null);
  const [sheetSel, setSheetSel] = useState<string[]>([]);
  const [sheetPaper, setSheetPaper] = useState<SpreadsheetPdfOptions['paper']>('a4');
  const [sheetOrient, setSheetOrient] = useState<SpreadsheetPdfOptions['orientation']>('auto');
  const [sheetFit, setSheetFit] = useState<SpreadsheetPdfOptions['fit']>('width');
  const [sheetMargin, setSheetMargin] = useState<SpreadsheetPdfOptions['margin']>('normal');
  const [sheetTitle, setSheetTitle] = useState(true);
  const [sheetRepeat, setSheetRepeat] = useState(true);
  const [sheetGrid, setSheetGrid] = useState(false);
  const excel = useRef({ file: null as File | null, fileVersion: 0, resultVersion: 0, blob: null as Blob | null, running: false }).current;
  const renderedExcelVersion = excel.resultVersion;
  const jfif = useRef({ version: 0, blob: null as Blob | null, running: false }).current;
  const renderedJfifVersion = jfif.version;

  const resetJfifResult = () => {
    jfif.version++;
    if (jfif.blob) clearDownloadIfCurrent(jfif.blob);
    jfif.blob = null;
    setDl(null);
    setStatus('');
    setError('');
  };

  const resetExcelResult = () => {
    excel.resultVersion++;
    if (excel.blob) clearDownloadIfCurrent(excel.blob);
    excel.blob = null;
    setDl(null);
    setStatus('');
    setError('');
  };

  const chooseFiles = (next: File[]) => {
    if (isJfif) resetJfifResult();
    if (isExcel) {
      const file = next[0] ?? null;
      if (file === excel.file) return;
      excel.file = file;
      excel.fileVersion++;
      resetExcelResult();
      setWorkbook(null);
      setSheetSel([]);
    }
    setFiles(next);
  };

  const updateSheetOption = (apply: () => void) => {
    if (isExcel) resetExcelResult();
    apply();
  };

  useEffect(() => {
    if (!isExcel) return;
    return () => {
      excel.resultVersion++;
      if (excel.blob) clearDownloadIfCurrent(excel.blob);
    };
  }, [isExcel, excel]);

  useEffect(() => {
    if (!isJfif) return;
    return () => {
      jfif.version++;
      if (jfif.blob) clearDownloadIfCurrent(jfif.blob);
    };
  }, [isJfif, jfif]);

  useEffect(() => {
    const file = files[0];
    if (!isSheet || !file) { setWorkbook(null); setSheetSel([]); return; }
    let live = true;
    const version = excel.fileVersion;
    const isCurrent = () => live && (!isExcel || (excel.file === file && excel.fileVersion === version));
    parseSpreadsheet(file).then((wb) => {
      if (!isCurrent()) return;
      setWorkbook(wb);
      setSheetSel(wb.sheets.map((sh) => sh.name));
      setError('');
    }).catch((e) => { if (isCurrent()) { setWorkbook(null); setError((e as Error).message || 'Could not read this spreadsheet.'); } });
    return () => { live = false; };
  }, [isSheet, isExcel, files, excel]);
  const saveBlob = (blob: Blob, name: string) => { setDl({ blob, name }); downloadBlob(blob, name); };
  const saveBytes = (bytes: Uint8Array, name: string, mime?: string) => {
    setDl({ blob: new Blob([bytes], { type: mime || 'application/pdf' }), name });
    downloadBytes(bytes, name, mime);
  };

  const runExcel = async () => {
    const file = files[0];
    if (excel.running || renderedExcelVersion !== excel.resultVersion || excel.file !== file || !file || !workbook || !sheetSel.length) return;
    resetExcelResult();
    const version = excel.resultVersion;
    excel.running = true;
    try {
      await beginJob();
      if (version !== excel.resultVersion) return;
      const { bytes, pages } = await spreadsheetToPdf(workbook, {
        sheets: sheetSel,
        paper: sheetPaper, orientation: sheetOrient, fit: sheetFit,
        margin: sheetMargin, sheetTitle, repeatHeader: sheetRepeat, gridlines: sheetGrid,
      });
      if (version !== excel.resultVersion) return;
      // Use the same Blob for the inline preview and the shared ready card.
      const blob = new Blob([bytes], { type: 'application/pdf' });
      excel.blob = blob;
      saveBlob(blob, `${stripExt(file.name)}.pdf`);
      setStatus(`Converted spreadsheet to PDF — ${pages} page(s), formatting kept (${formatBytes(bytes.byteLength)}).`);
    } catch (e) {
      if (version === excel.resultVersion) setError((e as Error).message || 'Conversion failed.');
    } finally {
      excel.running = false;
      endJob();
    }
  };

  const runJfif = async () => {
    if (jfif.running || renderedJfifVersion !== jfif.version) return;
    if (!files.length) { setError('Select at least one image.'); return; }
    resetJfifResult();
    const version = jfif.version;
    jfif.running = true;
    try {
      await beginJob();
      if (version !== jfif.version) return;
      const bytes = await imagesToPdf(files, pageSize, 16, { honorJpegExifOrientation: true });
      if (version !== jfif.version) return;
      const blob = new Blob([bytes], { type: 'application/pdf' });
      jfif.blob = blob;
      saveBlob(blob, `${stripExt(files[0].name)}_images.pdf`);
      setStatus(`Converted ${files.length} image(s) to PDF (${formatBytes(bytes.byteLength)}).`);
    } catch (e) {
      if (version === jfif.version) setError((e as Error).message || 'Conversion failed.');
    } finally {
      jfif.running = false;
      endJob();
    }
  };

  // LaTeX Resume fields
  const [resName, setResName] = useState('Alex Rivera');
  const [resContact, setResContact] = useState('alex@example.com | github.com/alex | Kolkata, IN');
  const [resSummary, setResSummary] = useState('Software engineer focused on high-performance web systems, Rust/WASM, and cloud edge apps.');
  const [resExp, setResExp] = useState('Senior Engineer — Acme Tech (2024-Present)\n- Reduced page load latency by 62% via code-splitting and edge caching.\n- Built client-side PDF & document tools serving 100k+ monthly users.');
  const [resEdu, setResEdu] = useState('B.Sc. Computer Science — University (2020-2024)');

  // Speech recognition for Audio to PDF
  const [recording, setRecording] = useState(false);

  const isImg = IMAGE_SLUGS.has(slug);
  const isTextEditor = ['create-pdf', 'markdown-to-pdf', 'html-to-pdf', 'txt-to-pdf', 'audio-to-pdf'].includes(slug);

  const acceptMap: Record<string, string> = {
    'word-to-pdf': '.docx,.doc',
    'excel-to-pdf': '.xlsx,.xls,.csv',
    'csv-to-pdf': '.csv,text/csv',
    'pptx-to-pdf': '.pptx',
    'ebook-to-pdf': '.epub,.html,.htm,.txt',
    'html-to-pdf': '.html,.htm',
    'markdown-to-pdf': '.md,.markdown,.txt',
    'txt-to-pdf': '.txt',
    'audio-to-pdf': 'audio/*',
  };

  const startLiveDictation = () => {
    const SR = (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;
    if (!SR) {
      setError('Browser SpeechRecognition API not available in this browser — paste transcript text below to export PDF.');
      return;
    }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => {
      const last = ev.results[ev.results.length - 1][0].transcript;
      setTextInput((prev) => (prev ? `${prev}\n${last}` : last));
    };
    rec.onend = () => setRecording(false);
    rec.start();
    setRecording(true);
    setStatus('Listening via browser microphone... speak clearly.');
  };

  const run = async () => {
    if (isExcel) return runExcel();
    if (isJfif) return runJfif();
    await beginJob();
    setError('');
    setStatus('');
    try {
      if (slug === 'latex-resume') {
        const plain = `${resName}\n${resContact}\n\nSUMMARY\n${resSummary}\n\nEXPERIENCE\n${resExp}\n\nEDUCATION\n${resEdu}`;
        const out = await textToPdf(plain, { title: resName, fontSize: 11 });
        saveBytes(out, `${stripExt(resName)}_resume.pdf`);
        setStatus(`Exported ATS-friendly resume PDF (${formatBytes(out.byteLength)}).`);
        return;
      }

      if (isImg) {
        if (!files.length) throw new Error('Select at least one image.');
        const out = await imagesToPdf(files, pageSize);
        saveBytes(out, `${stripExt(files[0].name)}_images.pdf`);
        setStatus(`Converted ${files.length} image(s) to PDF (${formatBytes(out.byteLength)}).`);
        return;
      }

      if (slug === 'word-to-pdf') {
        if (!files[0]) throw new Error('Upload a .docx file.');
        const out = await wordToPdf(files[0]);
        saveBytes(out, `${stripExt(files[0].name)}.pdf`);
        setStatus(`Converted Word to PDF (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'csv-to-pdf') {
        if (!files[0]) throw new Error('Upload an Excel or CSV file.');
        const wb = workbook || await parseSpreadsheet(files[0]);
        const { bytes: out, pages } = await spreadsheetToPdf(wb, {
          sheets: sheetSel.length ? sheetSel : wb.sheets.map((sh) => sh.name),
          paper: sheetPaper, orientation: sheetOrient, fit: sheetFit,
          margin: sheetMargin, sheetTitle, repeatHeader: sheetRepeat, gridlines: sheetGrid,
        });
        saveBytes(out, `${stripExt(files[0].name)}.pdf`);
        setStatus(`Converted spreadsheet to PDF — ${pages} page(s), formatting kept (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'pptx-to-pdf') {
        if (!files[0]) throw new Error('Upload a .pptx file.');
        const out = await pptxToPdf(files[0]);
        saveBytes(out, `${stripExt(files[0].name)}.pdf`);
        setStatus(`Converted PowerPoint to PDF (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'ebook-to-pdf') {
        if (!files[0]) throw new Error('Upload an .epub, .html, or .txt ebook.');
        const out = await epubToPdf(files[0]);
        saveBytes(out, `${stripExt(files[0].name)}.pdf`);
        setStatus(`Converted Ebook to PDF (${formatBytes(out.byteLength)}).`);
      } else if (slug === 'audio-to-pdf' && files[0]) {
        // Real audio handling: decode for duration/waveform, then build a PDF
        // with waveform + metadata and the original file embedded as an
        // attachment (batch 33 — the tool used to ignore the uploaded file
        // and error "Enter text or upload a file first.").
        const f = files[0];
        let durationLabel = 'unknown (could not decode)';
        let sampleRate: number | undefined;
        let channels: number | undefined;
        let waveformPng: Uint8Array | undefined;
        try {
          const ctx = new AudioContext();
          try {
            const buf = await ctx.decodeAudioData(await f.arrayBuffer());
            const mins = Math.floor(buf.duration / 60);
            const secs = Math.round(buf.duration % 60);
            durationLabel = `${mins}:${String(secs).padStart(2, '0')}`;
            sampleRate = buf.sampleRate;
            channels = buf.numberOfChannels;
            const ch = buf.getChannelData(0);
            const W = 1000, H = 160;
            const canvas = document.createElement('canvas');
            canvas.width = W; canvas.height = H;
            const g = canvas.getContext('2d');
            if (g) {
              g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
              g.fillStyle = '#2563eb';
              const step = Math.max(1, Math.floor(ch.length / W));
              for (let x = 0; x < W; x++) {
                let peak = 0;
                const stride = Math.max(1, Math.floor(step / 8));
                for (let i = x * step; i < Math.min(ch.length, (x + 1) * step); i += stride) {
                  const v = Math.abs(ch[i]);
                  if (v > peak) peak = v;
                }
                const h = Math.max(1, peak * H);
                g.fillRect(x, (H - h) / 2, 1, h);
              }
            }
            const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
            if (blob) waveformPng = new Uint8Array(await blob.arrayBuffer());
          } finally {
            await ctx.close().catch(() => undefined);
          }
        } catch {
          // Decode failed (unsupported codec) — still build a metadata PDF with the file embedded.
        }
        const out = await audioToPdf(f, { durationLabel, sampleRate, channels, waveformPng, sizeLabel: formatBytes(f.size) });
        saveBytes(out, `${stripExt(f.name)}.pdf`);
        setStatus(`Converted audio to PDF — waveform + metadata, original ${f.name} embedded as an attachment (${formatBytes(f.size)}).`);
      } else if (isTextEditor) {
        const source = files[0] && slug !== 'audio-to-pdf' ? await files[0].text() : textInput;
        if (!source.trim()) throw new Error('Enter text or upload a file first.');
        let out: Uint8Array;
        if (slug === 'html-to-pdf' && htmlMode === 'exact') {
          setStatus('Rendering HTML exactly as it looks…');
          out = await htmlToPdfExact(source, { pageSize: htmlPage, orientation: htmlOrient, margin: htmlMargin, onStatus: setStatus });
        } else if (slug === 'markdown-to-pdf' || slug === 'html-to-pdf') {
          out = await htmlOrMarkdownToPdf(source, slug === 'markdown-to-pdf', docTitle);
        } else {
          out = await textToPdf(source, { title: docTitle, lineNumbers, monospace: slug === 'txt-to-pdf' });
        }
        saveBytes(out, `${stripExt(docTitle || 'document')}.pdf`);
        setStatus(`Created PDF (${formatBytes(out.byteLength)}).`);
      }
    } catch (e) {
      setError((e as Error).message || 'Conversion failed.');
    } finally {
      endJob();
    }
  };

  const downloadTex = () => {
    const tex = `\\documentclass[11pt,a4paper]{article}\n\\usepackage[margin=0.7in]{geometry}\n\\begin{document}\n{\\Large\\bfseries ${resName}}\\\\\n${resContact}\n\\section*{Summary}\n${resSummary}\n\\section*{Experience}\n${resExp.replace(/\n/g, '\\\\\n')}\n\\section*{Education}\n${resEdu}\n\\end{document}\n`;
    saveBlob(new Blob([tex], { type: 'text/plain' }), `${stripExt(resName)}_resume.tex`);
  };

  return (
    <div className="space-y-5">
      {slug !== 'latex-resume' && slug !== 'create-pdf' && (
        <DropZone
          multiple={isImg}
          accept={String(tool.preset?.accept || (isImg ? 'image/*' : acceptMap[slug] || '*/*'))}
          files={files}
          onFiles={chooseFiles}
          label={isImg ? 'Drop image(s) here or click to browse' : `Drop file for ${tool.name}`}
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

      {isSheet && workbook && (
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-semibold">Sheets:</span>
            {workbook.sheets.map((sh) => (
              <label key={sh.name} className="flex items-center gap-1.5">
                <input type="checkbox" checked={sheetSel.includes(sh.name)}
                  onChange={(e) => {
                    const checked = e.currentTarget.checked;
                    if (!isExcel) {
                      setSheetSel(checked ? [...sheetSel, sh.name] : sheetSel.filter((n) => n !== sh.name));
                      return;
                    }
                    resetExcelResult();
                    setSheetSel((selection) => checked ? [...selection.filter((n) => n !== sh.name), sh.name] : selection.filter((n) => n !== sh.name));
                  }} />
                {sh.name} <span className="text-neutral-500">({Math.max(sh.maxRow + 1, 0)} rows)</span>
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 items-end">
            <label>Paper
              <select value={sheetPaper} onChange={(e) => updateSheetOption(() => setSheetPaper(e.currentTarget.value as typeof sheetPaper))} className="input-field mt-1">
                <option value="a4">A4</option>
                <option value="letter">US Letter</option>
                <option value="a3">A3</option>
                <option value="legal">Legal</option>
              </select>
            </label>
            <label>Orientation
              <select value={sheetOrient} onChange={(e) => updateSheetOption(() => setSheetOrient(e.currentTarget.value as typeof sheetOrient))} className="input-field mt-1">
                <option value="auto">Auto (sheet setting)</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </label>
            <label>Width
              <select value={sheetFit} onChange={(e) => updateSheetOption(() => setSheetFit(e.currentTarget.value as typeof sheetFit))} className="input-field mt-1">
                <option value="width">Fit to page width</option>
                <option value="actual">Actual size (split columns)</option>
              </select>
            </label>
            <label>Margins
              <select value={sheetMargin} onChange={(e) => updateSheetOption(() => setSheetMargin(e.currentTarget.value as typeof sheetMargin))} className="input-field mt-1">
                <option value="normal">Normal</option>
                <option value="narrow">Narrow</option>
                <option value="none">Minimal</option>
              </select>
            </label>
            <label className="flex items-center gap-1.5 pb-2"><input type="checkbox" checked={sheetTitle} onChange={(e) => updateSheetOption(() => setSheetTitle(e.currentTarget.checked))} /> Sheet name heading</label>
            <label className="flex items-center gap-1.5 pb-2"><input type="checkbox" checked={sheetRepeat} onChange={(e) => updateSheetOption(() => setSheetRepeat(e.currentTarget.checked))} /> Repeat header row</label>
            <label className="flex items-center gap-1.5 pb-2"><input type="checkbox" checked={sheetGrid} onChange={(e) => updateSheetOption(() => setSheetGrid(e.currentTarget.checked))} /> Gridlines</label>
          </div>
          <p className="text-neutral-500">Number formats, dates, merged cells, colours, borders, column widths and pictures are kept. Charts are not drawn. Old .xls files convert as formatted text (save as .xlsx in Excel to keep colours).</p>
          {(() => {
            const sh = workbook.sheets.find((x) => sheetSel.includes(x.name)) || (isExcel ? undefined : workbook.sheets[0]);
            if (!sh) return null;
            const rows = Math.min(sh.maxRow + 1, 30);
            const cols = Math.min(sh.maxCol + 1, 14);
            return (
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1">Preview — {sh.name}{sh.maxRow + 1 > rows || sh.maxCol + 1 > cols ? ` (first ${rows} rows × ${cols} columns)` : ''}</div>
                <div className="overflow-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white text-neutral-900">
                  <table className="border-collapse text-[11px]">
                    <tbody>
                      {Array.from({ length: rows }, (_, r) => (
                        <tr key={r}>
                          {Array.from({ length: cols }, (_, c) => {
                            const cell = sh.cells.get(`${r},${c}`);
                            if (cell?.covered) return null;
                            return (
                              <td key={c} colSpan={cell?.colSpan || 1} rowSpan={cell?.rowSpan || 1}
                                className="border border-neutral-200 px-1.5 py-0.5 whitespace-nowrap"
                                style={{
                                  background: cell?.style.fill || undefined,
                                  color: cell?.style.color,
                                  fontWeight: cell?.style.bold ? 700 : undefined,
                                  fontStyle: cell?.style.italic ? 'italic' : undefined,
                                  textAlign: cell?.style.align || (cell?.numeric ? 'right' : 'left'),
                                  minWidth: Math.min(160, Math.max(36, (sh.colWidthsPt[c] ?? 64) * 0.9)),
                                }}>
                                {cell?.text || ''}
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
          })()}
        </div>
      )}

      {isImg && (
        <select value={pageSize} onChange={(e) => {
          if (isJfif) resetJfifResult();
          setPageSize(e.target.value as typeof pageSize);
        }} className="input-field max-w-xs">
          <option value="a4">A4 Page (centered)</option>
          <option value="letter">US Letter (centered)</option>
          <option value="fit">Fit to Image Dimensions</option>
        </select>
      )}

      {isTextEditor && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-3 items-center">
            <input value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="Document title" className="input-field max-w-xs" />
            {slug === 'txt-to-pdf' && (
              <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={lineNumbers} onChange={(e) => setLineNumbers(e.target.checked)} /> Line numbers</label>
            )}
            {slug === 'audio-to-pdf' && (
              <button type="button" onClick={startLiveDictation} disabled={recording} className="btn-secondary">
                {recording ? 'Listening...' : 'Start Live Voice Dictation'}
              </button>
            )}
          </div>
          <textarea rows={10} value={textInput} onChange={(e) => setTextInput(e.target.value)} placeholder="Type or paste content here..." className="input-field font-mono text-xs" />
          {slug === 'html-to-pdf' && (
            <>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={htmlMode === 'exact' ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setHtmlMode('exact')}>Exact look (keeps CSS)</button>
                <button type="button" className={htmlMode === 'text' ? 'btn-primary text-xs' : 'btn-secondary text-xs'} onClick={() => setHtmlMode('text')}>Text document</button>
              </div>
              {htmlMode === 'exact' && (
                <div className="flex flex-wrap gap-3 items-center">
                  <label>Page size
                    <select value={htmlPage} onChange={(e) => setHtmlPage(e.target.value as typeof htmlPage)} className="input-field mt-1">
                      <option value="a4">A4</option>
                      <option value="letter">US Letter</option>
                    </select>
                  </label>
                  <label>Orientation
                    <select value={htmlOrient} onChange={(e) => setHtmlOrient(e.target.value as typeof htmlOrient)} className="input-field mt-1">
                      <option value="portrait">Portrait</option>
                      <option value="landscape">Landscape</option>
                    </select>
                  </label>
                  <label>Margins
                    <select value={htmlMargin} onChange={(e) => setHtmlMargin(e.target.value as typeof htmlMargin)} className="input-field mt-1">
                      <option value="none">None</option>
                      <option value="small">Small (0.5″)</option>
                      <option value="large">Large (1″)</option>
                    </select>
                  </label>
                </div>
              )}
              {htmlMode === 'exact' && textInput.trim() && (
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1">Live preview — real page width</div>
                  <iframe title="HTML preview" sandbox="allow-same-origin" srcDoc={htmlPreviewDoc} className="w-full rounded-xl border bg-white" style={{ height: 420 }} />
                  <div className="text-neutral-500 mt-1">Scripts never run in the preview; external stylesheets are not loaded — inline &lt;style&gt; blocks are.</div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {slug === 'latex-resume' && (
        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <input value={resName} onChange={(e) => setResName(e.target.value)} placeholder="Full Name" className="input-field" />
          <input value={resContact} onChange={(e) => setResContact(e.target.value)} placeholder="Email | GitHub | Location" className="input-field" />
          <textarea rows={2} value={resSummary} onChange={(e) => setResSummary(e.target.value)} placeholder="Summary" className="input-field sm:col-span-2" />
          <textarea rows={5} value={resExp} onChange={(e) => setResExp(e.target.value)} placeholder="Experience" className="input-field sm:col-span-2" />
          <textarea rows={2} value={resEdu} onChange={(e) => setResEdu(e.target.value)} placeholder="Education" className="input-field sm:col-span-2" />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-3">
        <button type="button" disabled={busy || (isExcel && (!workbook || !sheetSel.length))} onClick={run} className="btn-primary">
          {busy ? 'Converting...' : `Convert to PDF`}
        </button>
        {slug === 'latex-resume' && (
          <button type="button" onClick={downloadTex} className="btn-secondary">Download .tex Source</button>
        )}
        {status && <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{status}</span>}
        {isExcel && files[0] && !workbook && !error && <span role="status">Reading workbook…</span>}
        {isExcel && workbook && !sheetSel.length && <span role="status">Choose at least one sheet to export.</span>}
        {status && dl && (
          <button type="button" className="btn-primary" onClick={() => {
            if ((!isExcel || excel.blob === dl.blob) && (!isJfif || jfif.blob === dl.blob)) downloadBlob(dl.blob, dl.name);
          }}>
            Download {dl.name}
          </button>
        )}
        {error && <span role={isJfif ? 'alert' : undefined} className="text-xs font-medium text-red-600 dark:text-red-400">{error}</span>}
      </div>

      {busy && <LoadingState status={status || 'Converting…'} variant="document" />}

      {/* Live preview (batch 14): the PDF you just created, rendered back for a check before download. */}
      {dl && dl.blob.type === 'application/pdf' && (
        <PdfPreview file={dl.blob} title="Your PDF — live preview" />
      )}
    </div>
  );
}
