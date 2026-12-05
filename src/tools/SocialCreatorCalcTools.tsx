import React, { useState } from 'react';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import LoadingState, { yieldToPaint } from '../components/LoadingState';
import { extractAllPagesText, loadPdfJs, renderPageToCanvas } from '../lib/pdfEngine';
import { epubToPdf, excelOrCsvToPdf, htmlOrMarkdownToPdf, imagesToPdf, pptxToPdf, textToPdf, wordToPdf } from '../lib/convertEngine';
import { fileToImage, processImageCanvas } from '../lib/imageEngine';
import { downloadBlob, downloadBytes, formatBytes, stripExt } from '../lib/sanitize';

export default function SocialCreatorCalcTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [output, setOutput] = useState('');
  const [preview, setPreview] = useState('');

  // Discord / YouTube / Threads / X / Calculator states
  const [dTitle, setDTitle] = useState('Server Announcement');
  const [dDesc, setDDesc] = useState('ZeroPDF runs 720+ tools right inside your browser!');
  const [dColor, setDColor] = useState('#5865F2');
  const [dAuthor, setDAuthor] = useState('Admin Bot');
  const [ytText, setYtText] = useState('00:00 Intro\n01:25 Setup Guide\n04:10 Pro Tips\n08:30 Final Result');
  const [threadText, setThreadText] = useState('Paste your long article or story here and we will automatically split it into clean numbered posts ready for X (280 chars) or Threads (500 chars).');
  const [slidesCount, setSlidesCount] = useState(3);
  const [n1, setN1] = useState(100000);
  const [n2, setN2] = useState(4.5);
  const [n3, setN3] = useState(12);

  // 1. Universal Anything-to-PDF (pdfitdown.eu style) — supports batch!
  if (s === 'anything-to-pdf') {
    const convertAny = async () => {
      if (!files.length) return;
      setBusy(true); setError(''); setStatus('');
      await yieldToPaint();
      try {
        const results: Array<{ name: string; bytes: Uint8Array }> = [];
        for (const f of files) {
          const fn = f.name.toLowerCase();
          let bytes: Uint8Array;
          if (fn.endsWith('.docx') || fn.endsWith('.doc')) bytes = await wordToPdf(f);
          else if (fn.endsWith('.xlsx') || fn.endsWith('.xls') || fn.endsWith('.csv')) bytes = await excelOrCsvToPdf(f, true);
          else if (fn.endsWith('.pptx')) bytes = await pptxToPdf(f);
          else if (fn.endsWith('.epub')) bytes = await epubToPdf(f);
          else if (fn.endsWith('.md') || fn.endsWith('.html') || fn.endsWith('.htm')) bytes = await htmlOrMarkdownToPdf(await f.text(), fn.endsWith('.md'), stripExt(f.name));
          else if (f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg|jfif)$/.test(fn)) bytes = await imagesToPdf([f], 'a4');
          else bytes = await textToPdf(await f.text(), { title: stripExt(f.name) });
          results.push({ name: `${stripExt(f.name)}.pdf`, bytes });
        }
        if (results.length === 1) {
          downloadBytes(results[0].bytes, results[0].name);
          setStatus(`Converted ${files[0].name} → ${results[0].name} (${formatBytes(results[0].bytes.byteLength)}).`);
        } else {
          const zip = new JSZip();
          results.forEach((r) => zip.file(r.name, r.bytes));
          const blob = await zip.generateAsync({ type: 'blob' });
          downloadBlob(blob, `converted_${results.length}_pdfs.zip`);
          setStatus(`Batch converted ${results.length} files to PDFs in ZIP (${formatBytes(blob.size)}).`);
        }
      } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
    };
    return (
      <div className="space-y-4 text-xs">
        <DropZone multiple accept="*/*" files={files} onFiles={setFiles} label="Drop ANY file(s): DOCX, XLSX, PPTX, MD, HTML, CSV, TXT, EPUB, JPG, PNG, WebP, SVG" />
        <div className="flex gap-3 items-center">
          <button type="button" disabled={!files.length || busy} onClick={convertAny} className="btn-primary">{busy ? 'Converting...' : `Convert ${files.length || ''} File(s) to PDF`}</button>
          {status && <span className="text-emerald-600">{status}</span>}
          {error && <span className="text-red-600">{error}</span>}
        </div>
        {busy && <LoadingState status={status || 'Converting…'} variant="document" />}
      </div>
    );
  }

  // 2. Smart PDF Parser & Inspector (liteparse + firecrawl/pdf-inspector style, batch-ready)
  if (s === 'smart-pdf-parser') {
    const parseAll = async () => {
      if (!files.length) return;
      setBusy(true); setError('');
      await yieldToPaint();
      try {
        const blocks: string[] = [];
        for (const f of files) {
          const bytes = new Uint8Array(await f.arrayBuffer());
          const pages = await extractAllPagesText(bytes);
          const chars = pages.join('').length;
          const kind = chars < 40 * pages.length ? 'Scanned / Image-Heavy (Recommend OCR PDF)' : 'Digital-Born Text PDF (High Fidelity)';
          blocks.push(`# ${f.name}\n> Pages: ${pages.length} | Size: ${formatBytes(bytes.byteLength)} | Classification: ${kind}\n\n` + pages.map((p, i) => `## Page ${i + 1}\n\n${p}`).join('\n\n'));
        }
        const combined = blocks.join('\n\n---\n\n');
        setOutput(combined);
        setStatus(`Parsed ${files.length} PDF(s) into structured Markdown.`);
      } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
    };
    return (
      <div className="space-y-4 text-xs">
        <DropZone multiple files={files} onFiles={setFiles} label="Drop 1 or more PDFs for layout-aware parsing & complexity audit" />
        <div className="flex flex-wrap gap-2 items-center">
          <button type="button" disabled={!files.length || busy} onClick={parseAll} className="btn-primary">{busy ? 'Parsing...' : 'Parse PDF(s) to Markdown'}</button>
          {output && <button type="button" className="btn-secondary" onClick={() => downloadBlob(new Blob([output], { type: 'text/markdown' }), 'parsed_docs.md')}>Download .md</button>}
          {status && <span className="text-emerald-600">{status}</span>}
        </div>
        {busy && <LoadingState status={status || 'Parsing…'} variant="lines" />}
        {output && <pre className="max-h-96 overflow-auto rounded-xl border p-4 font-mono whitespace-pre-wrap">{output}</pre>}
      </div>
    );
  }

  // 3. Zero-Ink Print Saver PDF (zeroink.tidyuse.com style — converts dark/colored backgrounds to crisp white for printing!)
  if (s === 'zero-ink-pdf') {
    const cleanInk = async () => {
      if (!files.length) return;
      setBusy(true); setError('');
      await yieldToPaint();
      try {
        const zip = new JSZip();
        let singleOut: Uint8Array | null = null;
        for (const f of files) {
          const bytes = new Uint8Array(await f.arrayBuffer());
          const pdf = await loadPdfJs(bytes);
          const out = await PDFDocument.create();
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const vp = page.getViewport({ scale: 1 });
            const canvas = await renderPageToCanvas(pdf, i, 1.8);
            const ctx = canvas.getContext('2d')!;
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const d = img.data;
            // Detect dark background average luminance
            let lumSum = 0;
            for (let k = 0; k < d.length; k += 16) lumSum += 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
            const isDarkBg = lumSum / (d.length / 16) < 120;
            for (let k = 0; k < d.length; k += 4) {
              let y = 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
              if (isDarkBg) y = 255 - y;
              // Snap light grays & tinted backgrounds to pure white to save toner/ink
              const v = y > 185 ? 255 : Math.max(20, Math.round(y * 0.85));
              d[k] = d[k + 1] = d[k + 2] = v;
            }
            ctx.putImageData(img, 0, 0);
            const jpg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.88).split(',')[1]), (c) => c.charCodeAt(0));
            const emb = await out.embedJpg(jpg);
            const p = out.addPage([vp.width, vp.height]);
            p.drawImage(emb, { x: 0, y: 0, width: vp.width, height: vp.height });
          }
          const saved = await out.save({ useObjectStreams: true });
          if (files.length === 1) singleOut = saved;
          else zip.file(`${stripExt(f.name)}_zeroink.pdf`, saved);
        }
        if (singleOut) downloadBytes(singleOut, `${stripExt(files[0].name)}_zeroink.pdf`);
        else downloadBlob(await zip.generateAsync({ type: 'blob' }), `zeroink_${files.length}_pdfs.zip`);
        setStatus(`Created ink-saving white-background print PDF(s) for ${files.length} file(s)!`);
      } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
    };
    return (
      <div className="space-y-4 text-xs">
        <DropZone multiple files={files} onFiles={setFiles} label="Drop dark-mode slides or heavy-background PDF(s) to make printer-friendly" />
        <div className="flex gap-3 items-center">
          <button type="button" disabled={!files.length || busy} onClick={cleanInk} className="btn-primary">{busy ? 'Cleaning Ink...' : 'Create Ink-Saver Print PDF'}</button>
          {status && <span className="text-emerald-600">{status}</span>}
          {error && <span className="text-red-600">{error}</span>}
        </div>
        {busy && <LoadingState status={status || 'Cleaning ink…'} variant="document" />}
      </div>
    );
  }

  // 4. Discord Embed Builder
  if (s === 'discord-embed-builder') {
    const colorInt = parseInt(dColor.replace('#', ''), 16) || 5793266;
    const payload = JSON.stringify({ embeds: [{ title: dTitle, description: dDesc, color: colorInt, author: { name: dAuthor }, timestamp: new Date().toISOString() }] }, null, 2);
    return (
      <div className="grid gap-5 lg:grid-cols-2 text-xs">
        <div className="space-y-3">
          <input value={dAuthor} onChange={(e) => setDAuthor(e.target.value)} placeholder="Author" className="input-field" />
          <input value={dTitle} onChange={(e) => setDTitle(e.target.value)} placeholder="Embed Title" className="input-field" />
          <textarea rows={4} value={dDesc} onChange={(e) => setDDesc(e.target.value)} placeholder="Embed Description (Markdown supported)" className="input-field" />
          <label className="flex items-center gap-2">Accent Color <input type="color" value={dColor} onChange={(e) => setDColor(e.target.value)} className="h-8 w-14" /></label>
          <button type="button" className="btn-primary" onClick={() => { Promise.resolve(navigator.clipboard?.writeText(payload)).catch(() => {}); setStatus('Copied Discord JSON!'); }}>Copy Webhook JSON</button>
          {status && <span className="ml-2 text-emerald-600">{status}</span>}
        </div>
        <div className="space-y-3">
          <div style={{ borderLeftColor: dColor }} className="rounded-lg border-l-4 bg-[#2b2d31] text-white p-4 space-y-1.5">
            <div className="text-[11px] text-neutral-300 font-semibold">{dAuthor}</div>
            <div className="text-sm font-bold">{dTitle}</div>
            <div className="text-xs text-neutral-300 whitespace-pre-wrap">{dDesc}</div>
          </div>
          <pre className="rounded-xl border p-3 font-mono text-[11px] overflow-auto max-h-56">{payload}</pre>
        </div>
      </div>
    );
  }

  // 5. Creator Image Resizers (Twitch Emotes, Twitch Overlay, Discord Banner, Telegram Sticker, Instagram Carousel)
  if (['twitch-emote-resizer', 'twitch-overlay-resizer', 'discord-server-banner-resizer', 'telegram-sticker-maker', 'instagram-carousel-splitter'].includes(s)) {
    const runCreatorImg = async () => {
      if (!files[0]) return;
      setError(''); setStatus('');
      try {
        const f0 = files[0];
        const base = stripExt(f0.name);
        if (s === 'twitch-emote-resizer') {
          const zip = new JSZip();
          for (const sz of [28, 56, 112, 18, 36, 72]) {
            const r = await processImageCanvas(f0, { format: 'image/png', width: sz, height: sz });
            zip.file(`${base}_${sz}x${sz}.png`, r.blob);
          }
          downloadBlob(await zip.generateAsync({ type: 'blob' }), `${base}_twitch_emotes_badges.zip`);
          setStatus('Generated all 6 Twitch Emote (28/56/112) & Badge (18/36/72) PNGs in ZIP!');
        } else if (s === 'telegram-sticker-maker') {
          const r = await processImageCanvas(f0, { format: 'image/webp', width: 512, height: 512, quality: 0.92 });
          setPreview(r.dataUrl);
          downloadBlob(r.blob, `${base}_telegram_512.webp`);
          setStatus(`Created 512×512 Telegram Sticker WebP (${formatBytes(r.blob.size)}).`);
        } else if (s === 'discord-server-banner-resizer' || s === 'twitch-overlay-resizer') {
          const [w, h] = s === 'discord-server-banner-resizer' ? [960, 540] : [1920, 1080];
          const r = await processImageCanvas(f0, { format: 'image/png', width: w, height: h });
          setPreview(r.dataUrl);
          downloadBlob(r.blob, `${base}_${w}x${h}.png`);
          setStatus(`Exported exact ${w}×${h}px PNG.`);
        } else {
          const img = await fileToImage(f0);
          const zip = new JSZip();
          const sw = Math.floor(img.naturalWidth / slidesCount);
          for (let i = 0; i < slidesCount; i++) {
            const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
            c.getContext('2d')!.drawImage(img, i * sw, 0, sw, img.naturalHeight, 0, 0, 1080, 1350);
            const b = await new Promise<Blob>((res) => c.toBlob((bl) => res(bl!), 'image/jpeg', 0.92));
            zip.file(`slide_${i + 1}.jpg`, b);
          }
          downloadBlob(await zip.generateAsync({ type: 'blob' }), `${base}_ig_carousel_${slidesCount}.zip`);
          setStatus(`Exported ${slidesCount} seamless 1080×1350 carousel slides in ZIP!`);
        }
      } catch (e) { setError((e as Error).message); }
    };
    return (
      <div className="space-y-4 text-xs">
        <DropZone accept="image/*" files={files} onFiles={setFiles} />
        {s === 'instagram-carousel-splitter' && (
          <label className="block max-w-xs">Number of Slides ({slidesCount})<input type="range" min={2} max={10} value={slidesCount} onChange={(e) => setSlidesCount(Number(e.target.value))} className="w-full" /></label>
        )}
        <div className="flex gap-3 items-center">
          <button type="button" disabled={!files[0]} onClick={runCreatorImg} className="btn-primary">Run {tool.name}</button>
          {status && <span className="text-emerald-600">{status}</span>}
          {error && <span className="text-red-600">{error}</span>}
        </div>
        {preview && <img src={preview} alt="Creator preview" className="max-h-64 rounded-xl border object-contain" />}
      </div>
    );
  }

  // 6. YouTube Chapters / Title / Threads & X Splitter / Bio / Quote Card
  if (['youtube-timestamp-chapters', 'youtube-title-tag-optimizer', 'threads-x-thread-maker', 'instagram-bio-formatter', 'x-tweet-card-maker'].includes(s)) {
    const limit = s === 'youtube-title-tag-optimizer' ? 70 : s === 'instagram-bio-formatter' ? 150 : 280;
    const splitPosts = () => {
      const posts: string[] = [];
      for (let i = 0; i < threadText.length; i += 265) posts.push(`${posts.length + 1}/ ${threadText.slice(i, i + 265).trim()}`);
      setOutput(posts.join('\n\n'));
    };
    return (
      <div className="space-y-4 text-xs">
        <textarea rows={6} value={s === 'youtube-timestamp-chapters' ? ytText : threadText} onChange={(e) => s === 'youtube-timestamp-chapters' ? setYtText(e.target.value) : setThreadText(e.target.value)} className="input-field font-mono" />
        <div className="flex flex-wrap gap-2 items-center">
          <span className="font-mono text-neutral-500">Length: {(s === 'youtube-timestamp-chapters' ? ytText : threadText).length} chars (target ≤ {limit})</span>
          <button type="button" className="btn-primary" onClick={s === 'threads-x-thread-maker' ? splitPosts : () => { Promise.resolve(navigator.clipboard?.writeText(s === 'youtube-timestamp-chapters' ? ytText : threadText)).catch(() => {}); setStatus('Copied!'); }}>
            {s === 'threads-x-thread-maker' ? 'Split Into Numbered Thread' : 'Copy Formatted Text'}
          </button>
          {status && <span className="text-emerald-600">{status}</span>}
        </div>
        {output && <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap">{output}</pre>}
      </div>
    );
  }

  // 7. Low-Competition High-Intent Calculators
  const calcOut = () => {
    if (s === 'youtube-rpm-earnings-calculator') return `Estimated Revenue: $${((n1 / 1000) * n2).toFixed(2)} (at $${n2} RPM for ${n1.toLocaleString()} views) • Yearly: $${(((n1 / 1000) * n2) * 12).toFixed(2)}`;
    if (s === 'saas-mrr-arr-churn-calculator') return `ARR: $${(n1 * 12).toLocaleString()} • Est. Customer Lifetime: ${(100 / Math.max(0.1, n2)).toFixed(1)} months • LTV: $${((n1 / Math.max(1, n3)) * (100 / Math.max(0.1, n2))).toFixed(2)}`;
    if (s === 'cloudflare-aws-egress-calculator') return `AWS S3/CloudFront Egress (~$0.09/GB for ${n1} GB): $${(n1 * 0.09).toFixed(2)}/mo vs Zero-Egress Static Edge: $0.00/mo (Saves $${(n1 * 0.09 * 12).toFixed(2)}/yr)`;
    if (s === 'solar-panel-roi-calculator') return `Annual Savings: ${(n1 * 12).toLocaleString()} • Estimated Payback: ${(n3 / Math.max(1, n1 * 12)).toFixed(1)} years`;
    if (s === 'ev-vs-petrol-calculator') return `Monthly Fuel/Power Cost: ${(n1 * n2).toFixed(2)} • 5-Year Total: ${(n1 * n2 * 60).toFixed(2)}`;
    if (s === 'gpa-cgpa-to-percentage') return `CGPA ${n2} / 10 ≈ ${(n2 * 9.5).toFixed(2)}% (CBSE/Indian Standard) ≈ ${((n2 / 10) * 4).toFixed(2)} / 4.0 US GPA`;
    if (s === 'concrete-paint-tile-calculator') return `Area: ${n1} sq.ft → Paint Needed (2 coats, ~350 sq.ft/gal): ${((n1 * 2) / 350).toFixed(2)} gallons`;
    if (s === 'sleep-cycle-calculator') return `Ideal 90-min Sleep Durations: 6.0h (4 cycles), 7.5h (5 cycles — optimal), or 9.0h (6 cycles)`;
    return `Result: ${(n1 * n2).toFixed(2)}`;
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="grid gap-3 sm:grid-cols-3">
        <label>Input 1 (Views / MRR / GB / Area)<input type="number" value={n1} onChange={(e) => setN1(Number(e.target.value))} className="input-field font-mono" /></label>
        <label>Input 2 (RPM / Churn % / CGPA / Rate)<input type="number" step="0.1" value={n2} onChange={(e) => setN2(Number(e.target.value))} className="input-field font-mono" /></label>
        <label>Input 3 (Customers / System Cost / Months)<input type="number" value={n3} onChange={(e) => setN3(Number(e.target.value))} className="input-field font-mono" /></label>
      </div>
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#111116] p-5 font-mono text-sm font-semibold">
        {calcOut()}
      </div>
    </div>
  );
}
