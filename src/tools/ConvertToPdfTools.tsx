import { PDF_TO_ALIAS } from '../lib/slugAliases';
import React, { useState } from 'react';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import LoadingState, { yieldToPaint } from '../components/LoadingState';
import {
  imagesToPdf,
  wordToPdf,
  excelOrCsvToPdf,
  pptxToPdf,
  htmlOrMarkdownToPdf,
  textToPdf,
  epubToPdf,
} from '../lib/convertEngine';
import { downloadBlob, downloadBytes, formatBytes, stripExt } from '../lib/sanitize';

const IMAGE_SLUGS = new Set(['images-to-pdf', 'png-to-pdf', 'tiff-to-pdf', 'webp-to-pdf', 'jfif-to-pdf', 'svg-to-pdf', 'bmp-to-pdf', 'gif-to-pdf']);

export default function ConvertToPdfTools({ tool }: { tool: ToolDef }) {
  const slug = PDF_TO_ALIAS[tool.slug] || tool.slug;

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
  const [busy, setBusy] = useState(false);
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
    setBusy(true);
    await yieldToPaint();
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
      } else if (slug === 'excel-to-pdf' || slug === 'csv-to-pdf') {
        if (!files[0]) throw new Error('Upload an Excel or CSV file.');
        const out = await excelOrCsvToPdf(files[0], true);
        saveBytes(out, `${stripExt(files[0].name)}.pdf`);
        setStatus(`Converted spreadsheet to PDF (${formatBytes(out.byteLength)}).`);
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
      } else if (isTextEditor) {
        const source = files[0] && slug !== 'audio-to-pdf' ? await files[0].text() : textInput;
        if (!source.trim()) throw new Error('Enter text or upload a file first.');
        const out =
          slug === 'markdown-to-pdf' || slug === 'html-to-pdf'
            ? await htmlOrMarkdownToPdf(source, slug === 'markdown-to-pdf', docTitle)
            : await textToPdf(source, { title: docTitle, lineNumbers, monospace: slug === 'txt-to-pdf' });
        saveBytes(out, `${stripExt(docTitle || 'document')}.pdf`);
        setStatus(`Created PDF (${formatBytes(out.byteLength)}).`);
      }
    } catch (e) {
      setError((e as Error).message || 'Conversion failed.');
    } finally {
      setBusy(false);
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
          onFiles={setFiles}
          label={isImg ? 'Drop image(s) here or click to browse' : `Drop file for ${tool.name}`}
        />
      )}

      {isImg && (
        <select value={pageSize} onChange={(e) => setPageSize(e.target.value as typeof pageSize)} className="input-field max-w-xs">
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

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={run} className="btn-primary">
          {busy ? 'Converting...' : `Convert to PDF`}
        </button>
        {slug === 'latex-resume' && (
          <button type="button" onClick={downloadTex} className="btn-secondary">Download .tex Source</button>
        )}
        {status && <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{status}</span>}
        {status && dl && (
          <button type="button" className="btn-primary" onClick={() => downloadBlob(dl.blob, dl.name)}>
            Download {dl.name}
          </button>
        )}
        {error && <span className="text-xs font-medium text-red-600 dark:text-red-400">{error}</span>}
      </div>

      {busy && <LoadingState status={status || 'Converting…'} variant="document" />}
    </div>
  );
}
