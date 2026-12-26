import React, { useState } from 'react';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import LoadingState, { useBusyJob } from '../components/LoadingState';
import { extractAllPagesText, loadPdfJs, renderPageToCanvas } from '../lib/pdfEngine';
import { epubToPdf, excelOrCsvToPdf, htmlOrMarkdownToPdf, imagesToPdf, pptxToPdf, textToPdf, wordToPdf } from '../lib/convertEngine';
import { fileToImage, processImageCanvas } from '../lib/imageEngine';
import { downloadBlob, downloadBytes, formatBytes, stripExt } from '../lib/sanitize';
import { CaptionOverlay, CaptionControls, burnCaptionIntoBlob, drawCaptionOnCanvas, defaultCaption, type CaptionState } from '../components/CaptionOverlay';

export default function SocialCreatorCalcTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
  const [files, setFiles] = useState<File[]>([]);
  const { busy, begin: beginJob, end: endJob } = useBusyJob();
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [output, setOutput] = useState('');
  const [preview, setPreview] = useState('');

  // Caption / signature overlay (user order 2026-12-05): OFF by default.
  // Burned into every image export below (resized PNG/WebP, carousel
  // slides, tweet card); when off or empty the export is byte-identical.
  const [caption, setCaption] = useState<CaptionState>(defaultCaption());

  // Discord / YouTube / Threads / X / Calculator states
  const [dTitle, setDTitle] = useState('Server Announcement');
  const [dDesc, setDDesc] = useState('ZeroPDF runs 720+ tools right inside your browser!');
  const [dColor, setDColor] = useState('#5865F2');
  const [dAuthor, setDAuthor] = useState('Admin Bot');
  const [ytText, setYtText] = useState('00:00 Intro\n01:25 Setup Guide\n04:10 Pro Tips\n08:30 Final Result');
  const [threadText, setThreadText] = useState('Paste your long article or story here and we will automatically split it into clean numbered posts ready for X (280 chars) or Threads (500 chars).');
  const [bioText, setBioText] = useState('Coffee lover | Travel photographer | Mumbai');
  const [titleText, setTitleText] = useState('');
  const [slidesCount, setSlidesCount] = useState(3);
  const [n1, setN1] = useState(100000);
  const [n2, setN2] = useState(4.5);
  const [n3, setN3] = useState(12);
  // Solar ROI (real inputs — the old version divided system cost by a
  // mislabelled number and reported 4,166-year paybacks).
  const [solarBill, setSolarBill] = useState(3000);
  const [solarSize, setSolarSize] = useState(3);
  const [solarCost, setSolarCost] = useState(180000);
  const [solarTariff, setSolarTariff] = useState(8);
  // EV vs petrol
  const [evKm, setEvKm] = useState(40);
  const [evPetrolPrice, setEvPetrolPrice] = useState(105);
  const [evMileage, setEvMileage] = useState(18);
  const [evElecPrice, setEvElecPrice] = useState(8);
  const [evEff, setEvEff] = useState(7);
  const [evPrice, setEvPrice] = useState(1200000);
  const [petrolCarPrice, setPetrolCarPrice] = useState(900000);
  // Concrete / paint / tile
  const [concMode, setConcMode] = useState<'paint' | 'tiles' | 'concrete'>('tiles');
  const [concL, setConcL] = useState(12);
  const [concW, setConcW] = useState(10);
  const [concDepth, setConcDepth] = useState(4);
  const [tileSize, setTileSize] = useState(2);
  const [coats, setCoats] = useState(2);
  // Sleep cycles
  const [wakeTime, setWakeTime] = useState('07:00');
  // X tweet card
  const [tweetName, setTweetName] = useState('ZeroPDF');
  const [tweetHandle, setTweetHandle] = useState('@zeropdf');
  const [tweetText, setTweetText] = useState('868 free tools, right in your browser. No uploads, no watermarks, no sign-up.');
  const [tweetLikes, setTweetLikes] = useState(1284);
  const [tweetReposts, setTweetReposts] = useState(342);
  // Instagram bio
  const [bioStyle, setBioStyle] = useState<'emoji' | 'fancy' | 'clean'>('emoji');

  // 1. Universal Anything-to-PDF (pdfitdown.eu style) — supports batch!
  if (s === 'anything-to-pdf') {
    const convertAny = async () => {
      if (!files.length) return;
      await beginJob(); setError(''); setStatus('');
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
          const seen = new Set<string>();
          results.forEach((r) => {
            let nm = r.name;
            let idx = 2;
            while (seen.has(nm)) nm = r.name.replace(/\.pdf$/i, `_${idx++}.pdf`);
            seen.add(nm);
            zip.file(nm, r.bytes);
          });
          const blob = await zip.generateAsync({ type: 'blob' });
          downloadBlob(blob, `converted_${results.length}_pdfs.zip`);
          setStatus(`Batch converted ${results.length} files to PDFs in ZIP (${formatBytes(blob.size)}).`);
        }
      } catch (e) { setError((e as Error).message); } finally { endJob(); }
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
      await beginJob(); setError('');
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
      } catch (e) { setError((e as Error).message); } finally { endJob(); }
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
      await beginJob(); setError('');
      try {
        const zip = new JSZip();
        const usedNames = new Set<string>();
        let singleOut: Uint8Array | null = null;
        for (const f of files) {
          const bytes = new Uint8Array(await f.arrayBuffer());
          const pdf = await loadPdfJs(bytes);
          let saved: Uint8Array;
          try {
            if (pdf.numPages === 0) throw new Error(`"${f.name}" has 0 pages and cannot be processed.`);
            const out = await PDFDocument.create();
            for (let i = 1; i <= pdf.numPages; i++) {
              const page = await pdf.getPage(i);
              const vp = page.getViewport({ scale: 1 });
              const canvas = await renderPageToCanvas(pdf, i, 3);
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
              const jpg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.95).split(',')[1]), (c) => c.charCodeAt(0));
              const emb = await out.embedJpg(jpg);
              const p = out.addPage([vp.width, vp.height]);
              p.drawImage(emb, { x: 0, y: 0, width: vp.width, height: vp.height });
            }
            saved = await out.save({ useObjectStreams: true, addDefaultPage: false });
          } finally {
            try { await pdf.loadingTask.destroy(); } catch { /* ignore */ }
          }
          if (files.length === 1) singleOut = saved;
          else {
            const stem = stripExt(f.name);
            let outName = `${stem}_zeroink.pdf`;
            let n = 2;
            while (usedNames.has(outName)) outName = `${stem}_${n++}_zeroink.pdf`;
            usedNames.add(outName);
            zip.file(outName, saved);
          }
        }
        if (singleOut) downloadBytes(singleOut, `${stripExt(files[0].name)}_zeroink.pdf`);
        else downloadBlob(await zip.generateAsync({ type: 'blob' }), `zeroink_${files.length}_pdfs.zip`);
        setStatus(`Created ink-saving white-background print PDF(s) for ${files.length} file(s)!`);
      } catch (e) { setError((e as Error).message); } finally { endJob(); }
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
    const parsedColor = parseInt(dColor.replace('#', ''), 16);
    const colorInt = Number.isInteger(parsedColor) && parsedColor >= 0 && parsedColor <= 0xffffff ? parsedColor : 5793266;
    const payload = JSON.stringify({ embeds: [{ title: dTitle, description: dDesc, color: colorInt, author: { name: dAuthor }, timestamp: new Date().toISOString() }] }, null, 2);
    return (
      <div className="grid grid-cols-1 gap-5 text-xs lg:grid-cols-2">
        <div className="space-y-3">
          <input value={dAuthor} onChange={(e) => setDAuthor(e.target.value)} placeholder="Author" className="input-field" />
          <input value={dTitle} onChange={(e) => setDTitle(e.target.value)} placeholder="Embed Title" className="input-field" />
          <textarea rows={4} value={dDesc} onChange={(e) => setDDesc(e.target.value)} placeholder="Embed Description (Markdown supported)" className="input-field" />
          <label className="flex items-center gap-2">Accent Color <input type="color" value={dColor} onChange={(e) => setDColor(e.target.value)} className="h-8 w-14" /></label>
          <button type="button" className="btn-primary" onClick={() => { Promise.resolve(navigator.clipboard?.writeText(payload)).catch(() => {}); setStatus('Copied Discord JSON!'); }}>Copy Webhook JSON</button>
          {status && <span className="ml-2 text-emerald-600">{status}</span>}
        </div>
        <div className="space-y-3">
          <div style={{ borderLeftColor: dColor }} className="rounded-lg border-l-4 bg-[#2b2d31] text-white p-4 space-y-1.5 [overflow-wrap:anywhere]">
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
            zip.file(`${base}_${sz}x${sz}.png`, await burnCaptionIntoBlob(r.blob, caption));
          }
          downloadBlob(await zip.generateAsync({ type: 'blob' }), `${base}_twitch_emotes_badges.zip`);
          setStatus('Generated all 6 Twitch Emote (28/56/112) & Badge (18/36/72) PNGs in ZIP!');
        } else if (s === 'telegram-sticker-maker') {
          const r = await processImageCanvas(f0, { format: 'image/webp', width: 512, height: 512, quality: 0.98 });
          setPreview(r.dataUrl);
          downloadBlob(await burnCaptionIntoBlob(r.blob, caption), `${base}_telegram_512.webp`);
          setStatus(`Created 512×512 Telegram Sticker WebP (${formatBytes(r.blob.size)}).`);
        } else if (s === 'discord-server-banner-resizer' || s === 'twitch-overlay-resizer') {
          const [w, h] = s === 'discord-server-banner-resizer' ? [960, 540] : [1920, 1080];
          const r = await processImageCanvas(f0, { format: 'image/png', width: w, height: h });
          setPreview(r.dataUrl);
          downloadBlob(await burnCaptionIntoBlob(r.blob, caption), `${base}_${w}x${h}.png`);
          setStatus(`Exported exact ${w}×${h}px PNG.`);
        } else {
          const img = await fileToImage(f0);
          const zip = new JSZip();
          const sw = Math.floor(img.naturalWidth / slidesCount);
          for (let i = 0; i < slidesCount; i++) {
            const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
            c.getContext('2d')!.drawImage(img, i * sw, 0, sw, img.naturalHeight, 0, 0, 1080, 1350);
            drawCaptionOnCanvas(c.getContext('2d')!, caption, 1080, 1350);
            const b = await new Promise<Blob>((res) => c.toBlob((bl) => res(bl!), 'image/png'));
            zip.file(`slide_${i + 1}.png`, b);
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
        <CaptionControls caption={caption} onChange={setCaption} />
        {preview && <CaptionOverlay src={preview} alt="Creator preview" caption={caption} onChange={setCaption} className="relative inline-block max-w-full rounded-xl border overflow-hidden" />}
      </div>
    );
  }

  // 6. YouTube Chapters / Title / Threads & X Splitter / Bio / Tweet card —
  // each tool now does its own job instead of sharing one echo textarea.
  if (['youtube-timestamp-chapters', 'youtube-title-tag-optimizer', 'threads-x-thread-maker', 'instagram-bio-formatter', 'x-tweet-card-maker'].includes(s)) {
    // --- YouTube chapters: parse + validate + format ---
    const parseChapters = () => {
      const lines = ytText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const parsed: Array<{ sec: number; label: string; raw: string }> = [];
      const errors: string[] = [];
      lines.forEach((l, i) => {
        const m = l.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})\s+(.+)$/);
        if (!m) { errors.push(`Line ${i + 1}: could not read a timestamp in "${l}" — use MM:SS or HH:MM:SS followed by the title.`); return; }
        const sec = (m[1] ? parseInt(m[1], 10) * 3600 : 0) + parseInt(m[2], 10) * 60 + parseInt(m[3], 10);
        parsed.push({ sec, label: m[4], raw: l });
      });
      if (!parsed.length) return { formatted: '', errors: ['No chapters found.'] };
      if (parsed[0].sec !== 0) errors.push('First chapter should start at 00:00 — YouTube ignores chapters that do not.');
      for (let i = 1; i < parsed.length; i++) {
        if (parsed[i].sec <= parsed[i - 1].sec) errors.push(`"${parsed[i].label}" (${parsed[i].raw}) is not after the previous chapter — timestamps must increase.`);
        if (parsed[i].sec - parsed[i - 1].sec < 10) errors.push(`"${parsed[i].label}" is less than 10 seconds after the previous chapter — YouTube requires 10s minimum.`);
      }
      const fmt = (sec: number) => {
        const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), ss = sec % 60;
        return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
      };
      return { formatted: parsed.map((c) => `${fmt(c.sec)} ${c.label}`).join('\n'), errors };
    };
    // --- YouTube title score + tags ---
    const scoreTitle = () => {
      const t = titleText.trim();
      const issues: string[] = [];
      let score = 0;
      if (t.length >= 40 && t.length <= 60) score += 25; else if (t.length > 0 && t.length < 100) score += 12; else issues.push('Title is outside the 40–60 character sweet spot.');
      if (/\d/.test(t)) score += 15; else issues.push('Add a number (e.g. "7 ways", "2026") — numbers lift click-through.');
      if (/[\[\(].+[\]\)]/.test(t)) score += 10; else issues.push('Add a bracket hook like [2026] or (Full Guide).');
      if (/\b(how|why|what|best|free|ultimate|guide|secret|mistake)\b/i.test(t)) score += 15; else issues.push('Add a curiosity/power word (how, best, free, ultimate, secret).');
      if (t === t.toUpperCase() && t.length > 3) { score -= 10; issues.push('ALL CAPS looks like spam — use normal case.'); } else score += 10;
      if (/!{2,}|\?{2,}/.test(t)) { score -= 5; issues.push('Avoid double punctuation (!! / ??).'); } else score += 5;
      if (/\b(click|subscribe|like)\b/i.test(t)) score += 5;
      score = Math.max(0, Math.min(100, score + 20));
      const words = t.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter((w) => w.length > 3);
      const tags = Array.from(new Set(words)).slice(0, 10);
      return { score, issues, tags };
    };
    // --- Threads/X splitter: word-boundary, numbered, limit-aware ---
    const splitPosts = (platform: 'x' | 'threads') => {
      const limit = platform === 'x' ? 280 : 500;
      const words = threadText.split(/\s+/).filter(Boolean);
      const chunks: string[] = [];
      let cur = '';
      for (const w of words) {
        if ((cur + ' ' + w).trim().length > limit - 8) { chunks.push(cur.trim()); cur = w; }
        else cur = (cur + ' ' + w).trim();
      }
      if (cur.trim()) chunks.push(cur.trim());
      const total = chunks.length;
      const numbered = chunks.map((c, i) => `${i + 1}/${total} ${c}`);
      setOutput(numbered.join('\n\n'));
      setStatus(`Split into ${total} post(s) for ${platform === 'x' ? 'X (280 chars)' : 'Threads (500 chars)'} — no word is cut mid-word.`);
    };
    // --- Instagram bio formatter ---
    const FANCY: Record<string, string> = {};
    const toFancy = (t: string) => {
      const map: Record<string, string> = { a: '𝐚', b: '𝐛', c: '𝐜', d: '𝐝', e: '𝐞', f: '𝐟', g: '𝐠', h: '𝐡', i: '𝐢', j: '𝐣', k: '𝐤', l: '𝐥', m: '𝐦', n: '𝐧', o: '𝐨', p: '𝐩', q: '𝐪', r: '𝐫', s: '𝐬', t: '𝐭', u: '𝐮', v: '𝐯', w: '𝐰', x: '𝐱', y: '𝐲', z: '𝐳', A: '𝐀', B: '𝐁', C: '𝐂', D: '𝐃', E: '𝐄', F: '𝐅', G: '𝐆', H: '𝐇', I: '𝐈', J: '𝐉', K: '𝐊', L: '𝐋', M: '𝐌', N: '𝐍', O: '𝐎', P: '𝐏', Q: '𝐐', R: '𝐑', S: '𝐒', T: '𝐓', U: '𝐔', V: '𝐕', W: '𝐖', X: '𝐗', Y: '𝐘', Z: '𝐙' };
      return t.split('').map((c) => map[c] || c).join('');
    };
    const formatBio = () => {
      const lines = bioText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const EMOJIS = ['✨', '📍', '💡', '🚀', '🎯', '📩'];
      if (bioStyle === 'fancy') return lines.map((l) => toFancy(l)).join('\n');
      if (bioStyle === 'clean') return lines.join('\n');
      return lines.map((l, i) => `${EMOJIS[i % EMOJIS.length]} ${l}`).join('\n');
    };
    // --- X tweet card: draw a real post card on canvas ---
    const drawTweetCard = async () => {
      const c = document.createElement('canvas');
      c.width = 1200; c.height = 560;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 1200, 560);
      ctx.fillStyle = '#2563eb';
      ctx.beginPath(); ctx.arc(90, 90, 48, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 44px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText((tweetName.trim()[0] || 'Z').toUpperCase(), 90, 92);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#0f1419'; ctx.font = 'bold 34px system-ui';
      ctx.fillText(tweetName, 160, 78);
      ctx.fillStyle = '#536471'; ctx.font = '30px system-ui';
      ctx.fillText(tweetHandle, 160, 118);
      ctx.fillStyle = '#0f1419'; ctx.font = '32px system-ui';
      const words = tweetText.split(/\s+/);
      let line = '', y = 190;
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > 1040 && line) { ctx.fillText(line, 60, y); line = w; y += 46; }
        else line = test;
      }
      if (line) ctx.fillText(line, 60, y);
      ctx.fillStyle = '#536471'; ctx.font = '28px system-ui';
      ctx.fillText(`💬 12    🔁 ${tweetReposts.toLocaleString()}    ♥ ${tweetLikes.toLocaleString()}    📊 48.2K views`, 60, 500);
      // Preview FIRST (clean card — the draggable chip overlays the caption
      // live), then burn the caption into the download only.
      const previewUrl = c.toDataURL('image/png');
      drawCaptionOnCanvas(ctx, caption, 1200, 560);
      const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
      setPreview(previewUrl);
      downloadBlob(blob, 'tweet-card.png');
      setStatus('Tweet card PNG downloaded (1200×560).');
    };
    const chapters = s === 'youtube-timestamp-chapters' ? parseChapters() : null;
    const titleScore = s === 'youtube-title-tag-optimizer' ? scoreTitle() : null;
    const bioOut = s === 'instagram-bio-formatter' ? formatBio() : '';
    return (
      <div className="space-y-4 text-xs">
        {s === 'x-tweet-card-maker' ? (
          <>
            <div className="grid gap-2 sm:grid-cols-2">
              <input value={tweetName} onChange={(e) => setTweetName(e.target.value)} placeholder="Display name" className="input-field" />
              <input value={tweetHandle} onChange={(e) => setTweetHandle(e.target.value)} placeholder="@handle" className="input-field" />
            </div>
            <textarea rows={3} value={tweetText} onChange={(e) => setTweetText(e.target.value)} className="input-field" placeholder="Tweet text…" />
            <div className="grid grid-cols-2 gap-2">
              <label>Likes<input type="number" value={tweetLikes} onChange={(e) => setTweetLikes(Number(e.target.value))} className="input-field" /></label>
              <label>Reposts<input type="number" value={tweetReposts} onChange={(e) => setTweetReposts(Number(e.target.value))} className="input-field" /></label>
            </div>
            <button type="button" className="btn-primary" onClick={drawTweetCard}>Render &amp; Download tweet card PNG</button>
            <CaptionControls caption={caption} onChange={setCaption} />
            {preview && <CaptionOverlay src={preview} alt="Tweet card preview" caption={caption} onChange={setCaption} className="relative inline-block max-w-full rounded-xl border overflow-hidden" />}
            {status && <span className="text-emerald-600">{status}</span>}
          </>
        ) : s === 'instagram-bio-formatter' ? (
          <>
            <textarea rows={6} value={bioText} onChange={(e) => setBioText(e.target.value)} className="input-field font-mono" placeholder={'One line per bio line…'} />
            <div className="flex gap-2">
              {(['emoji', 'fancy', 'clean'] as const).map((m) => (
                <button key={m} type="button" onClick={() => setBioStyle(m)} className={`rounded-lg border px-3 py-1.5 capitalize ${bioStyle === m ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>{m}</button>
              ))}
              <button type="button" className="btn-secondary" onClick={() => { navigator.clipboard.writeText(bioOut); setStatus('Bio copied!'); }}>Copy formatted bio</button>
            </div>
            <div className="rounded-xl border bg-white dark:bg-[#0c0c10] p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-2">Preview (as it looks on Instagram)</div>
              <pre className="whitespace-pre-wrap font-sans">{bioOut}</pre>
              <div className={`mt-2 font-mono ${bioOut.length > 150 ? 'text-red-600' : 'text-neutral-500'}`}>{bioOut.length} / 150 characters {bioOut.length > 150 ? '— too long, Instagram will cut it off' : ''}</div>
            </div>
            {status && <span className="text-emerald-600">{status}</span>}
          </>
        ) : s === 'threads-x-thread-maker' ? (
          <>
            <textarea rows={6} value={threadText} onChange={(e) => setThreadText(e.target.value)} className="input-field font-mono" />
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-primary" onClick={() => splitPosts('x')}>Split for X (280)</button>
              <button type="button" className="btn-primary" onClick={() => splitPosts('threads')}>Split for Threads (500)</button>
              {output && <button type="button" className="btn-secondary" onClick={() => { navigator.clipboard.writeText(output); setStatus('Thread copied!'); }}>Copy thread</button>}
            </div>
            {status && <span className="text-emerald-600">{status}</span>}
            {output && <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap">{output}</pre>}
          </>
        ) : s === 'youtube-timestamp-chapters' ? (
          <>
            <textarea rows={6} value={ytText} onChange={(e) => setYtText(e.target.value)} className="input-field font-mono" placeholder={'00:00 Intro\n01:25 Setup Guide'} />
            <div className="flex flex-wrap gap-2 items-center">
              <button type="button" className="btn-secondary" onClick={() => { if (chapters?.formatted) { navigator.clipboard.writeText(chapters.formatted); setStatus('Chapters copied — paste them into your video description.'); } }}>Copy formatted chapters</button>
              {chapters && chapters.errors.length > 0 && <span className="text-amber-600">{chapters.errors.join(' ')}</span>}
              {chapters && chapters.errors.length === 0 && <span className="text-emerald-600">✓ Valid — starts at 00:00, timestamps increase, gaps ≥ 10s.</span>}
            </div>
            {chapters?.formatted && <pre className="rounded-xl border p-4 font-mono whitespace-pre-wrap">{chapters.formatted}</pre>}
          </>
        ) : (
          <>
            <input value={titleText} onChange={(e) => setTitleText(e.target.value)} className="input-field" placeholder="Your video title…" maxLength={100} />
            {titleScore && (
              <div className="space-y-3">
                <div className="rounded-xl border bg-white dark:bg-[#0c0c10] p-4">
                  <div className="flex items-center gap-3">
                    <div className="text-3xl font-extrabold">{titleScore.score}<span className="text-sm text-neutral-500">/100</span></div>
                    <div className="font-semibold">{titleScore.score >= 70 ? 'Strong title — likely to get clicks' : titleScore.score >= 45 ? 'Decent — a few fixes would help' : 'Weak title — rewrite with the tips below'}</div>
                  </div>
                  <div className="h-2 rounded bg-neutral-200 dark:bg-neutral-800 mt-3 overflow-hidden"><div className="h-full bg-blue-600" style={{ width: `${titleScore.score}%` }} /></div>
                  <ul className="mt-2 space-y-1 text-neutral-600 dark:text-neutral-400">
                    {titleScore.issues.map((i, k) => <li key={k}>• {i}</li>)}
                    {titleScore.issues.length === 0 && <li>• No issues found — length, hooks and casing all look good.</li>}
                  </ul>
                </div>
                <div className="rounded-xl border bg-white dark:bg-[#0c0c10] p-4">
                  <div className="font-bold uppercase tracking-wide text-[11px] mb-2">Suggested tags</div>
                  <div className="flex flex-wrap gap-1.5">{titleScore.tags.map((t) => <span key={t} className="rounded-full bg-neutral-100 dark:bg-neutral-800 px-2.5 py-1 font-mono">{t}</span>)}</div>
                  <button type="button" className="btn-secondary mt-3" onClick={() => { navigator.clipboard.writeText(titleScore.tags.join(', ')); setStatus('Tags copied!'); }}>Copy tags</button>
                  {status && <span className="ml-2 text-emerald-600">{status}</span>}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // 7. Calculators — each with its own labelled inputs and real maths.
  // (The old version shared three mislabelled numbers across every tool,
  // which is why solar payback came out as 4,166 years.)
  if (s === 'solar-panel-roi-calculator') {
    const genKwh = solarSize * 1500; // ~1,500 kWh per kW per year (India avg)
    const annualBill = solarBill * 12;
    const annualSavings = Math.min(genKwh * solarTariff, annualBill);
    const payback = annualSavings > 0 ? solarCost / annualSavings : Infinity;
    const twentyFiveYear = annualSavings * 25 - solarCost;
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Monthly electricity bill (₹)<input type="number" value={solarBill} onChange={(e) => setSolarBill(Number(e.target.value))} className="input-field font-mono" /></label>
          <label>System size (kW)<input type="number" step="0.5" value={solarSize} onChange={(e) => setSolarSize(Number(e.target.value))} className="input-field font-mono" /></label>
          <label>System cost after subsidy (₹)<input type="number" value={solarCost} onChange={(e) => setSolarCost(Number(e.target.value))} className="input-field font-mono" /></label>
          <label>Electricity tariff (₹/kWh)<input type="number" step="0.5" value={solarTariff} onChange={(e) => setSolarTariff(Number(e.target.value))} className="input-field font-mono" /></label>
        </div>
        <div className="rounded-xl border bg-white dark:bg-[#0c0c10] p-4 space-y-1">
          <div>Annual generation: <strong>{genKwh.toLocaleString()} kWh</strong> ({solarSize} kW × ~1,500 kWh/kW/yr)</div>
          <div>Annual savings: <strong>₹{annualSavings.toLocaleString()}</strong> (capped at your annual bill of ₹{annualBill.toLocaleString()})</div>
          <div>Payback period: <strong>{Number.isFinite(payback) ? `${payback.toFixed(1)} years` : '—'}</strong></div>
          <div>25-year net gain: <strong className={twentyFiveYear >= 0 ? 'text-emerald-600' : 'text-red-600'}>₹{twentyFiveYear.toLocaleString()}</strong> (after system cost)</div>
          <p className="text-neutral-500 pt-1">Assumes ~1,500 kWh/kW/year (Indian average). A 3 kW system on a ₹3,000/month bill pays back in roughly 5–6 years — not thousands.</p>
        </div>
      </div>
    );
  }
  if (s === 'ev-vs-petrol-calculator') {
    const kmMonth = evKm * 30;
    const petrolMonth = (kmMonth / Math.max(1, evMileage)) * evPetrolPrice;
    const evMonth = (kmMonth / Math.max(1, evEff)) * evElecPrice;
    const saveMonth = petrolMonth - evMonth;
    const saveYear = saveMonth * 12;
    const priceGap = evPrice - petrolCarPrice;
    const breakeven = saveYear > 0 ? priceGap / saveYear : Infinity;
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Daily driving (km)<input type="number" value={evKm} onChange={(e) => setEvKm(Number(e.target.value))} className="input-field font-mono" /></label>
          <label>Petrol price (₹/litre)<input type="number" value={evPetrolPrice} onChange={(e) => setEvPetrolPrice(Number(e.target.value))} className="input-field font-mono" /></label>
          <label>Petrol car mileage (km/litre)<input type="number" value={evMileage} onChange={(e) => setEvMileage(Number(e.target.value))} className="input-field font-mono" /></label>
          <label>Electricity price (₹/kWh)<input type="number" value={evElecPrice} onChange={(e) => setEvElecPrice(Number(e.target.value))} className="input-field font-mono" /></label>
          <label>EV efficiency (km/kWh)<input type="number" value={evEff} onChange={(e) => setEvEff(Number(e.target.value))} className="input-field font-mono" /></label>
          <label>EV price (₹)<input type="number" value={evPrice} onChange={(e) => setEvPrice(Number(e.target.value))} className="input-field font-mono" /></label>
          <label>Comparable petrol car price (₹)<input type="number" value={petrolCarPrice} onChange={(e) => setPetrolCarPrice(Number(e.target.value))} className="input-field font-mono" /></label>
        </div>
        <div className="rounded-xl border bg-white dark:bg-[#0c0c10] p-4 space-y-1">
          <div className="grid sm:grid-cols-2 gap-3">
            <div><div className="font-bold">Petrol car</div><div>Monthly fuel: <strong>₹{petrolMonth.toLocaleString(undefined, { maximumFractionDigits: 0 })}</strong></div><div>5-year fuel: <strong>₹{(petrolMonth * 60).toLocaleString(undefined, { maximumFractionDigits: 0 })}</strong></div></div>
            <div><div className="font-bold">Electric car</div><div>Monthly charging: <strong>₹{evMonth.toLocaleString(undefined, { maximumFractionDigits: 0 })}</strong></div><div>5-year charging: <strong>₹{(evMonth * 60).toLocaleString(undefined, { maximumFractionDigits: 0 })}</strong></div></div>
          </div>
          <div className="pt-2">You save <strong className="text-emerald-600">₹{saveMonth.toLocaleString(undefined, { maximumFractionDigits: 0 })}/month</strong> ({`₹${saveYear.toLocaleString(undefined, { maximumFractionDigits: 0 })}/year`}) on fuel.</div>
          <div>Price gap ₹{priceGap.toLocaleString()} pays for itself in <strong>{Number.isFinite(breakeven) && breakeven > 0 ? `${breakeven.toFixed(1)} years` : breakeven <= 0 ? '0 years — the EV is already cheaper' : 'never at this usage'}</strong>.</div>
        </div>
      </div>
    );
  }
  if (s === 'concrete-paint-tile-calculator') {
    const MIN_DIM_FT = 0.01;
    const MAX_DIM_FT = 100_000;
    const MIN_TILE_FT = 0.05;
    const MAX_TILE_FT = 1_000;
    const MIN_DEPTH_IN = 0.1;
    const MAX_DEPTH_IN = 1_000;
    const MIN_COATS = 1;
    const MAX_COATS = 20;
    const MAX_COUNT = 1e9;
    const fmtMeas = (n: number): string => (n < 0.01 ? n.toPrecision(3) : n < 1 ? n.toFixed(4) : n.toFixed(2));
    const dimsOk = Number.isFinite(concL) && Number.isFinite(concW) && concL >= MIN_DIM_FT && concW >= MIN_DIM_FT && concL <= MAX_DIM_FT && concW <= MAX_DIM_FT;
    const areaSqFt = dimsOk ? concL * concW : NaN;
    const areaSqM = areaSqFt * 0.092903;
    let result = '';
    if (!dimsOk || !Number.isFinite(areaSqFt) || areaSqFt <= 0 || !Number.isFinite(areaSqM) || areaSqM <= 0) {
      result = `Enter finite Length and Width between ${MIN_DIM_FT} and ${MAX_DIM_FT.toLocaleString()} ft.`;
    } else if (concMode === 'paint') {
      if (!Number.isInteger(coats) || coats < MIN_COATS || coats > MAX_COATS) {
        result = `Enter a whole number of coats between ${MIN_COATS} and ${MAX_COATS}.`;
      } else {
        const gal = (areaSqFt * coats) / 350;
        const lit = gal * 3.785;
        result = Number.isFinite(lit) && lit > 0 && lit <= MAX_COUNT
          ? `Area: ${fmtMeas(areaSqFt)} sq.ft (${fmtMeas(areaSqM)} m²) → Paint needed (${coats} coat(s), ~350 sq.ft per gallon per coat): ${fmtMeas(gal)} gallons (${fmtMeas(lit)} litres).`
          : 'Calculated paint volume exceeds safe finite range.';
      }
    } else if (concMode === 'tiles') {
      if (!Number.isFinite(tileSize) || tileSize < MIN_TILE_FT || tileSize > MAX_TILE_FT) {
        result = `Enter a tile size between ${MIN_TILE_FT} ft and ${MAX_TILE_FT.toLocaleString()} ft.`;
      } else {
        const tileSqFt = tileSize * tileSize;
        const tiles = tileSqFt > 0 ? Math.ceil((areaSqFt / tileSqFt) * 1.1) : NaN;
        result = Number.isSafeInteger(tiles) && tiles > 0 && tiles <= MAX_COUNT
          ? `Area: ${fmtMeas(areaSqFt)} sq.ft → ${tileSize}×${tileSize} ft tiles: ${tiles} tiles (includes 10% wastage/cutting). Tile boxes (10 per box): ${Math.ceil(tiles / 10)}.`
          : 'Calculated tile count exceeds safe finite range (1,000,000,000 tiles).';
      }
    } else {
      if (!Number.isFinite(concDepth) || concDepth < MIN_DEPTH_IN || concDepth > MAX_DEPTH_IN) {
        result = `Enter a slab thickness between ${MIN_DEPTH_IN} and ${MAX_DEPTH_IN.toLocaleString()} inches.`;
      } else {
        const volM3 = areaSqM * (concDepth / 39.37);
        const volCuFt = volM3 * 35.31;
        const cementBags = Math.ceil(volM3 * 7.5);
        result = Number.isFinite(volM3) && volM3 > 0 && Number.isSafeInteger(cementBags) && cementBags > 0 && cementBags <= MAX_COUNT
          ? `Slab ${concL}×${concW} ft, ${concDepth} in thick → Concrete: ${fmtMeas(volM3)} m³ (${fmtMeas(volCuFt)} cu.ft). Cement (1:2:4 mix): ~${cementBags} bags of 50 kg. Sand: ${fmtMeas(volM3 * 0.42)} m³. Aggregate: ${fmtMeas(volM3 * 0.84)} m³.`
          : 'Calculated concrete volume exceeds safe finite range.';
      }
    }
    return (
      <div className="space-y-4 text-xs">
        <div className="flex gap-2">
          {(['paint', 'tiles', 'concrete'] as const).map((m) => (
            <button key={m} type="button" onClick={() => setConcMode(m)} className={`rounded-lg border px-3 py-1.5 capitalize ${concMode === m ? 'bg-indigo-600 text-white border-indigo-600' : ''}`}>{m}</button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Length (ft)<input type="number" min={MIN_DIM_FT} max={MAX_DIM_FT} step="any" value={concL} onChange={(e) => setConcL(Number(e.target.value))} className="input-field font-mono" /></label>
          <label>Width (ft)<input type="number" min={MIN_DIM_FT} max={MAX_DIM_FT} step="any" value={concW} onChange={(e) => setConcW(Number(e.target.value))} className="input-field font-mono" /></label>
          {concMode === 'paint' && <label>Coats<input type="number" min={MIN_COATS} max={MAX_COATS} step={1} value={coats} onChange={(e) => setCoats(Number(e.target.value))} className="input-field font-mono" /></label>}
          {concMode === 'tiles' && <label>Tile size (ft, square)<input type="number" min={MIN_TILE_FT} max={MAX_TILE_FT} step="any" value={tileSize} onChange={(e) => setTileSize(Number(e.target.value))} className="input-field font-mono" /></label>}
          {concMode === 'concrete' && <label>Slab thickness (inches)<input type="number" min={MIN_DEPTH_IN} max={MAX_DEPTH_IN} step="any" value={concDepth} onChange={(e) => setConcDepth(Number(e.target.value))} className="input-field font-mono" /></label>}
        </div>
        <div className="rounded-xl border bg-white dark:bg-[#0c0c10] p-4 font-mono text-sm font-semibold">{result}</div>
      </div>
    );
  }
  if (s === 'sleep-cycle-calculator') {
    const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    const fmt = (mins: number) => { const m = ((mins % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
    const wake = toMin(wakeTime);
    const cycles = [6, 5, 4, 3].map((c) => ({ cycles: c, hours: (c * 1.5).toFixed(1), bed: fmt(wake - c * 90 - 15) }));
    return (
      <div className="space-y-4 text-xs">
        <label className="block max-w-xs space-y-1"><span className="font-medium">I want to wake up at</span><input type="time" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} className="input-field" /></label>
        <div className="rounded-xl border bg-white dark:bg-[#0c0c10] p-4 space-y-2">
          <div className="font-bold">Fall asleep by (allows ~15 min to drift off):</div>
          {cycles.map((c) => (
            <div key={c.cycles} className="flex justify-between border-b border-neutral-100 dark:border-neutral-900 pb-1 last:border-0">
              <span><strong className="font-mono text-base">{c.bed}</strong> — {c.cycles} cycles ({c.hours}h sleep)</span>
              <span className="text-neutral-500">{c.cycles === 5 ? 'recommended' : c.cycles === 6 ? 'long night' : c.cycles === 4 ? 'short night' : 'nap-length'}</span>
            </div>
          ))}
          <p className="text-neutral-500">Sleep runs in ~90-minute cycles. Waking at the end of a cycle (not mid-cycle) is what makes you feel rested — so pick the bedtime that gives you 5 cycles (7.5h) when you can.</p>
        </div>
      </div>
    );
  }

  // 7. Remaining generic calculators (RPM / SaaS / egress / GPA)
  const calcOut = () => {
    if (s === 'youtube-rpm-earnings-calculator') return `Estimated Revenue: $${((n1 / 1000) * n2).toFixed(2)} (at $${n2} RPM for ${n1.toLocaleString()} views) • Yearly: $${(((n1 / 1000) * n2) * 12).toFixed(2)}`;
    if (s === 'saas-mrr-arr-churn-calculator') return `ARR: $${(n1 * 12).toLocaleString()} • Est. Customer Lifetime: ${(100 / Math.max(0.1, n2)).toFixed(1)} months • LTV: $${((n1 / Math.max(1, n3)) * (100 / Math.max(0.1, n2))).toFixed(2)}`;
    if (s === 'cloudflare-aws-egress-calculator') return `AWS S3/CloudFront Egress (~$0.09/GB for ${n1} GB): $${(n1 * 0.09).toFixed(2)}/mo vs Zero-Egress Static Edge: $0.00/mo (Saves $${(n1 * 0.09 * 12).toFixed(2)}/yr)`;
    if (s === 'gpa-cgpa-to-percentage') return `CGPA ${n2} / 10 ≈ ${(n2 * 9.5).toFixed(2)}% (CBSE/Indian Standard) ≈ ${((n2 / 10) * 4).toFixed(2)} / 4.0 US GPA`;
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
