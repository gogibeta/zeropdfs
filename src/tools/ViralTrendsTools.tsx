import React, { useCallback, useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import QRCode from 'qrcode';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import { fileToImage, processImageCanvas } from '../lib/imageEngine';
import { isPassportWorkerAvailable, warmupPassportBg, cutoutInWorker, detectFaceMainThread, warmupFaceDetector, type FaceDetection } from '../lib/bgRemoveClient';
import ManualErase from '../components/ManualErase';
import { CaptionOverlay, CaptionControls, CaptionDragChip, burnCaptionIntoBlob, drawCaptionOnCanvas, preloadCaptionDrawing, defaultCaption, type CaptionState } from '../components/CaptionOverlay';
import { PASSPORT_OUTFITS, drawOutfit, type OutfitTab } from '../lib/passportOutfits';
import { downloadBlob, formatBytes, stripExt } from '../lib/sanitize';
import SchemaGenerator from './SchemaGenerator';
import ProseForgeTools from './ProseForgeTools';
import DiscordTimestamp from './DiscordTimestamp';
import StudentPdfBatchTools, { STUDENT_PDF_BATCH_SLUGS } from './StudentPdfBatchTools';

// Official passport sizes @300 DPI (research 2026-12-06: idphotokit specs).
const PASSPORT_SIZES: Record<string, { label: string; w: number; h: number }> = {
  us: { label: 'USA Print Template (2×2 in • 600×600 @ 300 DPI)', w: 600, h: 600 },
  india: { label: 'India Print Template (35×45 mm • 413×531 @ 300 DPI)', w: 413, h: 531 },
  pan: { label: 'India PAN / Exam Print Template (25×35 mm • 295×413)', w: 295, h: 413 },
  uk: { label: 'UK Print Template (35×45 mm • 413×531 @ 300 DPI)', w: 413, h: 531 },
  eu: { label: 'EU Schengen Print Template (35×45 mm • 413×531)', w: 413, h: 531 },
  ca: { label: 'Canada Print Template (50×70 mm • 590×826 @ 300 DPI)', w: 590, h: 826 },
  au: { label: 'Australia Print Template (35×45 mm • 413×531)', w: 413, h: 531 },
  cn: { label: 'China Print Template (33×48 mm • 390×567)', w: 390, h: 567 },
  jp: { label: 'Japan Print Template (35×45 mm • 413×531)', w: 413, h: 531 },
  br: { label: 'Brazil Print Template (50×70 mm • 590×826)', w: 590, h: 826 },
  ru: { label: 'Russia Print Template (35×45 mm • 413×531)', w: 413, h: 531 },
};

/** Normalize face bounding box whether detector returns {x,y,width,height} or {x0,y0,x1,y1}. */
function normFaceBox(box: any): { x0: number; y0: number; x1: number; y1: number } | null {
  if (!box || typeof box !== 'object') return null;
  if (Number.isFinite(box.x) && Number.isFinite(box.y) && Number.isFinite(box.width) && Number.isFinite(box.height) && box.width > 0 && box.height > 0) {
    return { x0: box.x, y0: box.y, x1: box.x + box.width, y1: box.y + box.height };
  }
  if (Number.isFinite(box.x0) && Number.isFinite(box.y0) && Number.isFinite(box.x1) && Number.isFinite(box.y1) && box.x1 > box.x0 && box.y1 > box.y0) {
    return { x0: box.x0, y0: box.y0, x1: box.x1, y1: box.y1 };
  }
  return null;
}

/** Write true 300 DPI (dots-per-inch) JFIF APP0 density metadata into a JPEG byte stream. */
function injectJpegDpi300(bytes: Uint8Array, dpi = 300): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return bytes;
  const hi = (dpi >> 8) & 0xff;
  const lo = dpi & 0xff;
  let pos = 2;
  while (pos + 4 < bytes.length && bytes[pos] === 0xff) {
    const marker = bytes[pos + 1];
    if (marker === 0xda || marker === 0xd9) break;
    const segLen = (bytes[pos + 2] << 8) | bytes[pos + 3];
    if (segLen < 2 || pos + 2 + segLen > bytes.length) break;
    if (
      marker === 0xe0 && segLen >= 16 &&
      bytes[pos + 4] === 0x4a && bytes[pos + 5] === 0x46 && bytes[pos + 6] === 0x49 &&
      bytes[pos + 7] === 0x46 && bytes[pos + 8] === 0x00
    ) {
      const out = new Uint8Array(bytes);
      out[pos + 11] = 1;
      out[pos + 12] = hi; out[pos + 13] = lo;
      out[pos + 14] = hi; out[pos + 15] = lo;
      return out;
    }
    pos += 2 + segLen;
  }
  const app0 = new Uint8Array([
    0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00,
    0x01, 0x01, 0x01, hi, lo, hi, lo, 0x00, 0x00,
  ]);
  const out = new Uint8Array(bytes.length + app0.length);
  out.set(bytes.subarray(0, 2), 0);
  out.set(app0, 2);
  out.set(bytes.subarray(2), 2 + app0.length);
  return out;
}

async function canvasToJpegBlob300Dpi(canvas: HTMLCanvasElement, quality = 0.96): Promise<Blob> {
  const raw = await new Promise<Blob | null>((res) => canvas.toBlob((b) => res(b), 'image/jpeg', quality));
  if (!raw) throw new Error('Could not encode JPEG in this browser.');
  const patched = injectJpegDpi300(new Uint8Array(await raw.arrayBuffer()), 300);
  return new Blob([patched], { type: 'image/jpeg' });
}



export default function ViralTrendsTools({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
  if (STUDENT_PDF_BATCH_SLUGS.has(s)) {
    return <StudentPdfBatchTools tool={tool} />;
  }
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState('');
  const [copied, setCopied] = useState('');

  const copyText = (txt: string, label = 'Copied!') => {
    navigator.clipboard.writeText(txt);
    setCopied(label);
    setTimeout(() => setCopied(''), 1400);
  };


  if (s === 'schema-jsonld-generator') {
    return <SchemaGenerator />;
  }

  // ==================== 2. ADVANCED ROBOTS.TXT GENERATOR ====================
  const [rbSitemap, setRbSitemap] = useState('https://zeropdf.cv/sitemap.xml');
  const [rbCrawlDelay, setRbCrawlDelay] = useState('0');
  const [rbAiPolicy, setRbAiPolicy] = useState<'allow' | 'disallow'>('allow');
  const [rbRules, setRbRules] = useState<Array<{ agent: string; type: 'Allow' | 'Disallow'; path: string }>>([
    { agent: '*', type: 'Allow', path: '/' },
    { agent: '*', type: 'Disallow', path: '/admin/' },
    { agent: '*', type: 'Disallow', path: '/*?utm_' },
  ]);

  if (s === 'robots-txt-generator') {
    const aiBots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'PerplexityBot', 'Google-Extended'];
    const txt = [
      '# Generated by ZeroPDF Advanced robots.txt Builder',
      ...rbRules.map((r) => `User-agent: ${r.agent}\n${r.type}: ${r.path}`),
      Number(rbCrawlDelay) > 0 ? `Crawl-delay: ${rbCrawlDelay}` : '',
      '',
      `# AI Search Crawlers (${rbAiPolicy.toUpperCase()})`,
      ...aiBots.map((b) => `User-agent: ${b}`),
      rbAiPolicy === 'allow' ? 'Allow: /' : 'Disallow: /',
      '',
      rbSitemap.trim() ? `Sitemap: ${rbSitemap.trim()}` : '',
    ].filter((x) => x !== '').join('\n');

    return (
      <div className="grid gap-5 lg:grid-cols-2 text-xs">
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="space-y-1"><span className="font-semibold">Sitemap URL</span><input value={rbSitemap} onChange={(e) => setRbSitemap(e.currentTarget.value)} className="input-field font-mono" /></label>
            <label className="space-y-1"><span className="font-semibold">Crawl-delay (sec, 0 = none)</span><input type="number" min={0} value={rbCrawlDelay} onChange={(e) => setRbCrawlDelay(e.currentTarget.value)} className="input-field" /></label>
          </div>
          <label className="block space-y-1">
            <span className="font-semibold">AI Search Crawlers (GPTBot, ClaudeBot, PerplexityBot)</span>
            <select value={rbAiPolicy} onChange={(e) => setRbAiPolicy(e.currentTarget.value as 'allow' | 'disallow')} className="input-field">
              <option value="allow">Allow AI Search Indexing (Recommended for GEO)</option>
              <option value="disallow">Block All AI Crawlers</option>
            </select>
          </label>
          <div className="space-y-2">
            {rbRules.map((r, i) => (
              <div key={i} className="grid grid-cols-3 gap-2">
                <input value={r.agent} onChange={(e) => setRbRules((arr) => arr.map((x, idx) => idx === i ? { ...x, agent: e.currentTarget.value } : x))} placeholder="User-agent" className="input-field font-mono" />
                <select value={r.type} onChange={(e) => setRbRules((arr) => arr.map((x, idx) => idx === i ? { ...x, type: e.currentTarget.value as 'Allow' | 'Disallow' } : x))} className="input-field">
                  <option value="Allow">Allow</option><option value="Disallow">Disallow</option>
                </select>
                <input value={r.path} onChange={(e) => setRbRules((arr) => arr.map((x, idx) => idx === i ? { ...x, path: e.currentTarget.value } : x))} placeholder="/path/" className="input-field font-mono" />
              </div>
            ))}
            <button type="button" className="btn-secondary" onClick={() => setRbRules([...rbRules, { agent: 'Googlebot', type: 'Allow', path: '/' }])}>+ Add Rule</button>
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="font-semibold">robots.txt Preview</span>
            <div className="flex gap-2">
              <button type="button" className="btn-primary !py-1.5 !text-xs" onClick={() => copyText(txt)}>{copied || 'Copy'}</button>
              <button type="button" className="btn-secondary !py-1.5" onClick={() => downloadBlob(new Blob([txt], { type: 'text/plain' }), 'robots.txt')}>Download</button>
            </div>
          </div>
          <pre className="rounded-xl border bg-neutral-50 dark:bg-[#111116] p-4 font-mono whitespace-pre-wrap">{txt}</pre>
        </div>
      </div>
    );
  }

  // ==================== 3. DISCORD TIMESTAMP GENERATOR ====================
  // Rebuilt in src/tools/DiscordTimestamp.tsx (batch 26): all 9 formats,
  // IANA zones, live R, combo copy, chat preview, composer, reverse decode,
  // presets, share URL, history, natural language, DST warning, FAQ, bulk,
  // schedule builder, webhook embed JSON.
  if (s === 'discord-timestamp-generator') {
    return <DiscordTimestamp />;
  }

  // ==================== 4. WHATSAPP DIRECT LINK & QR GENERATOR ====================
  const [waPhone, setWaPhone] = useState('919876543210');
  const [waMsg, setWaMsg] = useState('Hello! I have a quick question.');
  if (s === 'whatsapp-link-generator') {
    const clean = waPhone.replace(/\D/g, '');
    const waUrl = `https://wa.me/${clean}${waMsg.trim() ? `?text=${encodeURIComponent(waMsg.trim())}` : ''}`;
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <input value={waPhone} onChange={(e) => setWaPhone(e.currentTarget.value)} placeholder="Phone with country code (no +)" className="input-field font-mono" />
          <input value={waMsg} onChange={(e) => setWaMsg(e.currentTarget.value)} placeholder="Pre-filled message" className="input-field" />
        </div>
        <div className="rounded-xl border p-3 font-mono break-all">{waUrl}</div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => copyText(waUrl)}>{copied || 'Copy WhatsApp Link'}</button>
          <button type="button" className="btn-secondary" onClick={async () => setPreview(await QRCode.toDataURL(waUrl, { width: 380 }))}>Generate QR</button>
        </div>
        {preview && <img src={preview} alt="WhatsApp QR" className="h-48 w-48 rounded-xl border bg-white p-2" />}
      </div>
    );
  }

  // ProseForge tools (batch 71, user's proseforge.pages.dev engine).
  if (['ai-humanizer', 'ai-pattern-checker', 'document-similarity', 'code-comment-humanizer', 'citation-inserter'].includes(s)) {
    return <ProseForgeTools tool={tool} />;
  }

  // ==================== 6. VIRAL UTILITIES (Typing Test, CPS, Teleprompter, Dead Pixel, ATS Resume) ====================
  const samplePara = 'The quick brown fox jumps over the lazy dog while ZeroPDF processes your documents privately right inside your browser with zero server upload.';
  const [typed, setTyped] = useState('');
  const [startT, setStartT] = useState<number | null>(null);
  const [clicks, setClicks] = useState(0);
  const [cpsDuration, setCpsDuration] = useState(5);
  const [cpsStartT, setCpsStartT] = useState<number | null>(null);
  const [cpsDone, setCpsDone] = useState(false);
  const cpsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [cpsBest, setCpsBest] = useState<number>(() => { try { return Number(localStorage.getItem('zeropdf-cps-best') || 0); } catch { return 0; } });
  const [deadColor, setDeadColor] = useState('#000000');
  const [resumeTxt, setResumeTxt] = useState('');
  const [jdTxt, setJdTxt] = useState('');
  const [teleText, setTeleText] = useState('Paste your video script here and click Scroll to read smoothly on camera...');
  const [teleSpeed, setTeleSpeed] = useState(32);
  const [telePlaying, setTelePlaying] = useState(false);
  const [teleScrollSpeed, setTeleScrollSpeed] = useState(30); // px per second
  const [teleMirror, setTeleMirror] = useState(false);
  const teleAreaRef = useRef<HTMLTextAreaElement | null>(null);
  const teleRafRef = useRef<number | null>(null);

  const toggleTeleScroll = () => {
    if (telePlaying) {
      if (teleRafRef.current) cancelAnimationFrame(teleRafRef.current);
      teleRafRef.current = null;
      setTelePlaying(false);
      return;
    }
    const el = teleAreaRef.current;
    if (!el) return;
    setTelePlaying(true);
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      el.scrollTop += teleScrollSpeed * dt;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
        setTelePlaying(false);
        teleRafRef.current = null;
        return;
      }
      teleRafRef.current = requestAnimationFrame(step);
    };
    teleRafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => () => { if (teleRafRef.current) cancelAnimationFrame(teleRafRef.current); }, []);

  if (s === 'typing-speed-test') {
    const mins = startT ? Math.max(0.02, (Date.now() - startT) / 60000) : 0;
    const wpm = mins ? Math.round((typed.trim().split(/\s+/).filter(Boolean).length) / mins) : 0;
    return (
      <div className="space-y-4 text-xs">
        <div className="rounded-xl border bg-neutral-50 dark:bg-neutral-900 p-4 font-mono leading-relaxed">{samplePara}</div>
        <textarea rows={4} value={typed} onChange={(e) => { if (!startT) setStartT(Date.now()); setTyped(e.currentTarget.value); }} placeholder="Start typing the sentence above..." className="input-field font-mono" />
        <div className="flex items-center justify-between font-mono">
          <span className="text-base font-bold">Live Speed: {wpm} WPM</span>
          <button type="button" className="btn-secondary" onClick={() => { setTyped(''); setStartT(null); }}>Reset</button>
        </div>
      </div>
    );
  }

  if (s === 'cps-click-speed-test') {
    const elapsed = cpsStartT && !cpsDone ? (Date.now() - cpsStartT) / 1000 : cpsDone ? cpsDuration : 0;
    const liveCps = elapsed > 0 ? clicks / Math.min(elapsed, cpsDuration) : 0;
    const finalCps = cpsDone ? clicks / cpsDuration : 0;
    const rating = finalCps >= 10 ? 'Elite — faster than 95% of people' : finalCps >= 8 ? 'Very fast' : finalCps >= 6 ? 'Fast' : finalCps >= 4 ? 'Average' : finalCps > 0 ? 'Slow — keep practising' : '';
    const startTest = () => {
      if (cpsTimerRef.current) clearTimeout(cpsTimerRef.current);
      setClicks(1);
      setCpsDone(false);
      const t0 = Date.now();
      setCpsStartT(t0);
      cpsTimerRef.current = setTimeout(() => {
        setCpsDone(true);
        setClicks((c) => {
          const cps = c / cpsDuration;
          if (cps > cpsBest) { setCpsBest(cps); try { localStorage.setItem('zeropdf-cps-best', String(cps)); } catch { /* ignore */ } }
          return c;
        });
      }, cpsDuration * 1000);
    };
    const resetCps = () => {
      if (cpsTimerRef.current) clearTimeout(cpsTimerRef.current);
      setClicks(0); setCpsStartT(null); setCpsDone(false);
    };
    return (
      <div className="space-y-4 text-center text-xs">
        <div className="flex items-center justify-center gap-2">
          <span>Test length:</span>
          {[5, 10].map((d) => (
            <button key={d} type="button" disabled={cpsStartT !== null && !cpsDone} onClick={() => setCpsDuration(d)} className={cpsDuration === d ? 'btn-primary text-xs' : 'btn-secondary text-xs'}>{d}s</button>
          ))}
          {cpsBest > 0 && <span className="ml-2 font-mono">Best: {cpsBest.toFixed(1)} CPS</span>}
        </div>
        <button type="button" onClick={() => { if (cpsDone) return; if (cpsStartT === null) startTest(); else setClicks((c) => c + 1); }} className="w-full rounded-2xl border-2 border-indigo-500 bg-indigo-500/10 py-14 text-2xl font-extrabold hover:bg-indigo-500/20 active:scale-[0.99] transition">
          {cpsDone ? `TIME UP!` : cpsStartT === null ? 'CLICK TO START' : `CLICK FAST! (${clicks})`}
        </button>
        {cpsStartT !== null && !cpsDone && <div className="font-mono text-sm">Time left: {Math.max(0, cpsDuration - elapsed).toFixed(1)}s · Live: {liveCps.toFixed(1)} clicks/sec</div>}
        {cpsDone && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-1">
            <div className="text-lg font-bold">{clicks} clicks in {cpsDuration}s = {finalCps.toFixed(2)} clicks per second</div>
            <div>{rating}</div>
            <div className="text-neutral-500">Best on this device: {Math.max(cpsBest, finalCps).toFixed(1)} CPS</div>
          </div>
        )}
        <button type="button" className="btn-secondary" onClick={resetCps}>Reset Test</button>
      </div>
    );
  }

  if (s === 'screen-dead-pixel-test') {
    return (
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap gap-2">
          {[['Black', '#000000'], ['White', '#ffffff'], ['Red', '#ff0000'], ['Green', '#00ff00'], ['Blue', '#0000ff']].map(([n, c]) => (
            <button key={n} type="button" className="btn-secondary" onClick={() => setDeadColor(c)}>{n}</button>
          ))}
        </div>
        <div style={{ backgroundColor: deadColor }} className="h-72 w-full rounded-2xl border" />
      </div>
    );
  }

  if (s === 'teleprompter-online') {
    return (
      <div className="space-y-3 text-xs">
        <div className="flex flex-wrap gap-2 items-center">
          <button type="button" className="btn-primary" onClick={toggleTeleScroll}>{telePlaying ? '⏸ Pause' : '▶ Scroll'}</button>
          <button type="button" className="btn-secondary" onClick={() => { if (teleAreaRef.current) teleAreaRef.current.scrollTop = 0; }}>↺ Restart</button>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={teleMirror} onChange={(e) => setTeleMirror(e.target.checked)} /> Mirror (for teleprompter glass)</label>
        </div>
        <label className="block">Scroll Speed ({teleScrollSpeed} px/s)<input type="range" min={5} max={120} value={teleScrollSpeed} onChange={(e) => setTeleScrollSpeed(Number(e.currentTarget.value))} className="w-full" /></label>
        <label className="block">Font Size ({teleSpeed}px)<input type="range" min={18} max={64} value={teleSpeed} onChange={(e) => setTeleSpeed(Number(e.currentTarget.value))} className="w-full" /></label>
        <textarea ref={teleAreaRef} rows={8} value={teleText} onChange={(e) => setTeleText(e.currentTarget.value)} style={{ fontSize: `${teleSpeed}px`, lineHeight: 1.4, transform: teleMirror ? 'scaleX(-1)' : undefined }} className="input-field bg-black text-white" />
        <p className="opacity-70">Paste your script, set the scroll speed, press Scroll and read along. Mirror mode flips the text for use with a teleprompter glass.</p>
      </div>
    );
  }

  if (s === 'resume-ats-checker') {
    const jdWords = Array.from(new Set((jdTxt.toLowerCase().match(/[a-z]{4,}/g) || [])));
    const resLower = resumeTxt.toLowerCase();
    const matched = jdWords.filter((w) => resLower.includes(w));
    const missing = jdWords.filter((w) => !resLower.includes(w)).slice(0, 20);
    const score = jdWords.length ? Math.round((matched.length / jdWords.length) * 100) : 0;
    return (
      <div className="space-y-4 text-xs">
        <div className="grid gap-3 sm:grid-cols-2">
          <textarea rows={7} value={resumeTxt} onChange={(e) => setResumeTxt(e.currentTarget.value)} placeholder="Paste your Resume text..." className="input-field" />
          <textarea rows={7} value={jdTxt} onChange={(e) => setJdTxt(e.currentTarget.value)} placeholder="Paste target Job Description..." className="input-field" />
        </div>
        <div className="rounded-xl border p-4 space-y-2">
          <div className="text-base font-bold">ATS Keyword Match Score: <span className="text-indigo-500">{score}%</span> ({matched.length}/{jdWords.length} terms)</div>
          {missing.length > 0 && <div className="text-neutral-500"><strong>Missing keywords to consider:</strong> {missing.join(', ')}</div>}
        </div>
      </div>
    );
  }

  // ==================== 7. NEXT-GEN IMAGE CONVERTERS (HEIC, AVIF, WebP, Target-KB, Passport Photo, IG Grid) ====================
  const [passportPreset, setPassportPreset] = useState('us');
  const [passportBg, setPassportBg] = useState('#ffffff');
  const [passportBgHexInput, setPassportBgHexInput] = useState('#ffffff');
  const [passportRgbDraft, setPassportRgbDraft] = useState<[string, string, string]>(['255', '255', '255']);
  const [passportBgHexError, setPassportBgHexError] = useState('');
  const [passportHue, setPassportHue] = useState(0);
  const passportSvRef = useRef<HTMLDivElement | null>(null);
  const passportHueRef = useRef<HTMLDivElement | null>(null);
  const passportSvPointerIdRef = useRef<number | null>(null);
  const passportHuePointerIdRef = useRef<number | null>(null);
  // Background: 'ai' = real AI removal in a background worker (default),
  // 'color' = old chroma-key clean (white-ish backgrounds only),
  // 'none' = keep the original background.
  const [passportBgMode, setPassportBgMode] = useState<'ai' | 'color' | 'none'>('ai');
  useEffect(() => {
    if (passportBgMode === 'none') {
      passportSvPointerIdRef.current = null;
      passportHuePointerIdRef.current = null;
    }
  }, [passportBgMode]);
  const [passportTol, setPassportTol] = useState(48);
  const [passportBright, setPassportBright] = useState(105);
  const [passportSheetUrl, setPassportSheetUrl] = useState('');
  const [passportOutfitTab, setPassportOutfitTab] = useState<OutfitTab>('men');
  const [passportOutfit, setPassportOutfit] = useState('none');
  const [passportZoom, setPassportZoom] = useState(1);
  const [passportOffset, setPassportOffset] = useState({ x: 0, y: 0 });
  const [passportOutfitY, setPassportOutfitY] = useState(0);
  const [passportCompliance, setPassportCompliance] = useState('');
  const [passportGuides, setPassportGuides] = useState(true);
  const [passportReady, setPassportReady] = useState(false);
  const [passportPreviewPainted, setPassportPreviewPainted] = useState(false);
  const [passportRunning, setPassportRunning] = useState(false);
  const [passportBusyText, setPassportBusyText] = useState('');
  const passportRunningRef = useRef(false);
  const passportTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearPassportTimeout = () => {
    if (passportTimeoutRef.current !== null) {
      clearTimeout(passportTimeoutRef.current);
      passportTimeoutRef.current = null;
    }
  };
  const passportFaceNoteRef = useRef('');
  const passportPathNoteRef = useRef('');
  const [passportCanvasMountSeq, setPassportCanvasMountSeq] = useState(0);
  const passportPendingStatusRef = useRef('');
  // FIX (2026-12-06): this declaration was MISSING — the no-face fix
  // (1a416ed7) added setPassportHasFace() in the Run tail and
  // passportHasFace in the JSX, but never declared the state. The build
  // has no type-check, so it shipped; the first render after
  // setPassportReady(true) then threw ReferenceError inside Preact's
  // debounced render (surfaced as an unhandled rejection), freezing
  // every status update and the preview. That was the passport hang.
  const [passportHasFace, setPassportHasFace] = useState(false);
  // No face in the current photo — guides, head-height claim and download
  // are all withheld (never fake framing from the mask).
  // The AI cutout (transparent PNG) + its alpha bounding box + measured
  // head + optional face detection, cached so changing size/bg/outfit/zoom
  // never re-runs the AI.
  type PassportCutout = {
    blob: Blob;
    box: { x0: number; y0: number; x1: number; y1: number };
    w: number; h: number;
    head: { top: number; bottom: number; cx: number; height: number };
    face?: FaceDetection | null;
  };
  const passportCutoutRef = useRef<PassportCutout | null>(null);
  // Original upload — Restore in the manual eraser paints its pixels back.
  const passportOriginalRef = useRef<File | null>(null);
  const passportRunRevRef = useRef(0);
  const passportRenderRevRef = useRef(0);
  const passportExportRevRef = useRef(0);
  const [passportCutoutKey, setPassportCutoutKey] = useState(0);
  const passportSheetUrlRef = useRef('');
  const [passportErasing, setPassportErasing] = useState(false);
  const [passportBgRecovery, setPassportBgRecovery] = useState('');
  const [passportLowResWarn, setPassportLowResWarn] = useState('');
  const [passportExecPath, setPassportExecPath] = useState<'none' | 'worker' | 'main-thread'>('none');
  const [passportFaceDetector, setPassportFaceDetector] = useState<'none' | 'native' | 'ultraface'>('none');
  const passportAbortRef = useRef<AbortController | null>(null);
  const passportRenderAbortRef = useRef<AbortController | null>(null);
  const passportExportAbortRef = useRef<AbortController | null>(null);
  const passportCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const passportLastCanvasNodeRef = useRef<HTMLCanvasElement | null>(null);
  const setPassportCanvasNode = useCallback((node: HTMLCanvasElement | null) => {
    passportCanvasRef.current = node;
    if (node && passportLastCanvasNodeRef.current !== node) {
      const hadPrev = passportLastCanvasNodeRef.current !== null;
      passportLastCanvasNodeRef.current = node;
      if (hadPrev) setPassportPreviewPainted(false);
      setPassportCanvasMountSeq((n) => n + 1);
    }
  }, []);
  const passportDragRef = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);

  const clearPassportSheet = () => {
    if (passportSheetUrlRef.current && passportSheetUrlRef.current.startsWith('blob:')) {
      try { URL.revokeObjectURL(passportSheetUrlRef.current); } catch { /* ignore */ }
    }
    passportSheetUrlRef.current = '';
    setPassportSheetUrl('');
  };

  useEffect(() => () => {
    clearPassportTimeout();
    passportAbortRef.current?.abort();
    passportRenderAbortRef.current?.abort();
    passportExportAbortRef.current?.abort();
    passportRunRevRef.current += 1;
    passportRunningRef.current = false;
    passportRenderRevRef.current += 1;
    passportExportRevRef.current += 1;
    clearPassportSheet();
  }, []);

  // New photo uploaded: retire any in-flight run and clear stale preview/sheet/cutout.
  useEffect(() => {
    if (s !== 'passport-photo-maker') return;
    clearPassportTimeout();
    passportAbortRef.current?.abort();
    passportAbortRef.current = null;
    passportRenderAbortRef.current?.abort();
    passportRenderAbortRef.current = null;
    passportExportAbortRef.current?.abort();
    passportExportAbortRef.current = null;
    passportRunRevRef.current += 1;
    passportRunningRef.current = false;
    setPassportRunning(false);
    setPassportBusyText('');
    passportFaceNoteRef.current = '';
    passportPathNoteRef.current = '';
    setPassportExecPath('none');
    setPassportFaceDetector('none');
    passportRenderRevRef.current += 1;
    passportExportRevRef.current += 1;
    passportPendingStatusRef.current = '';
    setPassportPreviewPainted(false);
    setPassportReady(false);
    setPassportHasFace(false);
    setPassportCompliance('');
    setPassportErasing(false);
    setPassportBgRecovery('');
    setPassportLowResWarn('');
    clearPassportSheet();
    setStatus('');
    setError('');
    passportCutoutRef.current = null;
    passportOriginalRef.current = null;
    setPassportCutoutKey((k) => k + 1);
    const canvas = passportCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) { ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    }
  }, [files]);
  const [targetKB, setTargetKB] = useState(s === 'compress-image-to-50kb' ? 50 : s === 'compress-image-to-200kb' ? 200 : 100);

  // Caption / signature overlay (user order 2026-12-05): OFF by default.
  // Passport + compress-image only (this file's visual-output tools).
  const [caption, setCaption] = useState<CaptionState>(defaultCaption());
  const passportWrapRef = useRef<HTMLDivElement | null>(null);

  // Warm the pinned local passport models in the background worker when the
  // passport tool opens (does not preload legacy CDN background models).
  useEffect(() => {
    if (s === 'passport-photo-maker') { warmupPassportBg(); warmupFaceDetector(); }
  }, [s]);

  /** Measure the person in a cutout PNG: bounding box + the HEAD, found
   *  from the alpha mask's row-width profile. The head is the region from
   *  the top of the person down to the NECK — the first real narrowing
   *  (width < 80% of the widest head row) between 30% and 65% down the box.
   *  The old "head = top 45% of the box" guess was wrong for close-cropped
   *  photos (a hat makes the box huge, so the head blew up to fill the
   *  frame and the outfit landed on the mouth). Falls back to the 45%
   *  estimate when no neck is visible (tight headshot, no shoulders). */
  const alphaBox = async (blob: Blob, signal?: AbortSignal): Promise<{
    box: { x0: number; y0: number; x1: number; y1: number };
    w: number; h: number;
    head: { top: number; bottom: number; cx: number; height: number };
  }> => {
    const img = await fileToImage(new File([blob], 'cutout.png', { type: 'image/png' }), signal);
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    // Yield between the native calls so each status paints before the
    // next step.
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    await Promise.resolve();
    ctx.drawImage(img, 0, 0);
    await Promise.resolve();
    const d = ctx.getImageData(0, 0, w, h).data;
    let x0 = w; let y0 = h; let x1 = -1; let y1 = -1;
    // Row profile: min/max opaque x per sampled row.
    const rows: { y: number; min: number; max: number; w: number; cx: number }[] = [];
    for (let y = 0; y < h; y += 4) {
      let min = w; let max = -1;
      for (let x = 0; x < w; x += 2) {
        if (d[(y * w + x) * 4 + 3] > 20) {
          if (x < min) min = x;
          if (x > max) max = x;
        }
      }
      if (max >= 0) {
        rows.push({ y, min, max, w: max - min, cx: (min + max) / 2 });
        if (min < x0) x0 = min;
        if (max > x1) x1 = max;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    const fallback = { box: { x0: 0, y0: 0, x1: w, y1: h }, w, h, head: { top: 0, bottom: h * 0.45, cx: w / 2, height: h * 0.45 } };
    if (x1 < 0 || rows.length < 8) return fallback;
    const boxH = y1 - y0;
    const box = { x0, y0, x1, y1 };
    // Widest head row (above 30% down the box) — the neck must be clearly
    // narrower than this.
    const headRows = rows.filter((r) => r.y <= y0 + boxH * 0.30);
    const maxHeadW = headRows.reduce((m, r) => Math.max(m, r.w), 0);
    const neckRows = rows.filter((r) => r.y > y0 + boxH * 0.30 && r.y <= y0 + boxH * 0.65);
    let neckY = -1;
    let neckW = Infinity;
    for (const r of neckRows) {
      if (r.w < neckW) { neckW = r.w; neckY = r.y; }
    }
    const hasNeck = neckY > 0 && maxHeadW > 0 && neckW < maxHeadW * 0.8;
    const headBottom = hasNeck ? neckY : y0 + boxH * 0.45;
    const headTop = y0;
    const inHead = rows.filter((r) => r.y >= headTop && r.y <= headBottom);
    const cx = inHead.length > 0 ? inHead.reduce((s, r) => s + r.cx, 0) / inHead.length : (x0 + x1) / 2;
    return { box, w, h, head: { top: headTop, bottom: headBottom, cx, height: Math.max(1, headBottom - headTop) } };
  };

  /** Head measurement in source pixels: uses normalized detected face box
   *  ({x,y,width,height} or {x0,y0,x1,y1}) when available, otherwise falls
   *  back to the measured subject/head region so manual framing always works. */
  const passportHead = (cut: PassportCutout): {
    headTop: number; headH: number; headCx: number; eyeSrcY: number;
    faceBox: { x0: number; y0: number; x1: number; y1: number } | null;
  } => {
    const face = cut.face;
    const fb = face ? normFaceBox(face.box) : null;
    if (face && fb) {
      const faceH = Math.max(1, fb.y1 - fb.y0);
      const estTop = Math.max(0, fb.y0 - faceH * 0.25);
      const headTop = cut.box.y0 >= 0 && cut.box.y0 < fb.y0 && (fb.y0 - cut.box.y0) <= faceH * 0.65
        ? cut.box.y0
        : estTop;
      const headH = Math.max(1, fb.y1 - headTop);
      const rawEyeY = Number.isFinite(face.leftEye?.y) && Number.isFinite(face.rightEye?.y)
        ? (face.leftEye.y + face.rightEye.y) / 2
        : headTop + headH * 0.47;
      return {
        headTop,
        headH,
        headCx: (fb.x0 + fb.x1) / 2,
        eyeSrcY: rawEyeY,
        faceBox: fb,
      };
    }
    const headTop = Number.isFinite(cut.box.y0) ? cut.box.y0 : 0;
    const headBottom = Number.isFinite(cut.head.bottom) && cut.head.bottom > headTop
      ? cut.head.bottom
      : Math.max(headTop + 1, cut.h * 0.65);
    const headH = Math.max(1, headBottom - headTop);
    return {
      headTop,
      headH,
      headCx: Number.isFinite(cut.head.cx) ? cut.head.cx : cut.w / 2,
      eyeSrcY: headTop + headH * 0.47,
      faceBox: null,
    };
  };

  /** Draw the framed passport photo onto a canvas (display preview or the
   *  full-res download — same framing, guides only on the preview). */
  const renderPassportTo = async (
    canvas: HTMLCanvasElement,
    pw: number,
    ph: number,
    withGuides: boolean,
    renderToken?: number,
    requireConnectedPreview = false,
    signal?: AbortSignal,
  ): Promise<boolean> => {
    const cut = passportCutoutRef.current;
    if (!cut || signal?.aborted) return false;
    const isStillOwned = () =>
      !signal?.aborted &&
      passportCutoutRef.current === cut &&
      (renderToken === undefined || passportRenderRevRef.current === renderToken) &&
      (!requireConnectedPreview || (passportCanvasRef.current === canvas && canvas.isConnected));
    const img = await fileToImage(new File([cut.blob], 'cutout.png', { type: 'image/png' }), signal);
    if (!isStillOwned()) return false;
    // Render onto a detached offscreen canvas so async drawOutfit never mutates the live canvas if ownership changes mid-draw.
    const scratch = document.createElement('canvas');
    scratch.width = pw;
    scratch.height = ph;
    const ctx = scratch.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.setLineDash([]);
    ctx.fillStyle = passportBg;
    ctx.fillRect(0, 0, pw, ph);
    const { headTop, headH, headCx, eyeSrcY, faceBox } = passportHead(cut);
    const baseScale = faceBox
      ? (0.68 * ph) / Math.max(1, headH)
      : Math.max(pw / Math.max(1, cut.w), ph / Math.max(1, cut.h));
    const scale = Math.max(0.05, baseScale * passportZoom);
    const dw = cut.w * scale;
    const dh = cut.h * scale;
    const headTopY = ph * 0.10;
    const chinY = faceBox ? headTopY + headH * scale : ph * 0.72;
    const dx = faceBox
      ? pw / 2 - headCx * scale + passportOffset.x
      : (pw - dw) / 2 + passportOffset.x;
    const dy = faceBox
      ? headTopY - headTop * scale + passportOffset.y
      : (ph - dh) * 0.35 + passportOffset.y;
    if (passportBright !== 100) ctx.filter = `brightness(${passportBright}%)`;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.filter = 'none';
    if (passportOutfit !== 'none' && chinY + passportOutfitY < ph - 8) {
      const oy = Math.max(ph * 0.55, chinY + passportOutfitY);
      await drawOutfit(ctx, passportOutfit, 0, oy, pw, ph - oy);
      if (!isStillOwned()) return false;
    }
    if (withGuides && passportGuides) {
      ctx.strokeStyle = faceBox ? 'rgba(79, 70, 229, 0.85)' : 'rgba(14, 116, 144, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      if (faceBox) {
        const faceW = Math.max(1, faceBox.x1 - faceBox.x0);
        const pad = faceW * 0.15 * scale;
        const boxX0 = dx + faceBox.x0 * scale - pad;
        const boxX1 = dx + faceBox.x1 * scale + pad;
        ctx.strokeRect(boxX0, headTopY, boxX1 - boxX0, chinY - headTopY);
        let eyeY = headTopY + (eyeSrcY - headTop) * scale;
        if (!Number.isFinite(eyeY) || eyeY < headTopY || eyeY > chinY) eyeY = ph * 0.42;
        ctx.beginPath();
        ctx.moveTo(0, eyeY); ctx.lineTo(pw, eyeY);
        ctx.stroke();
        if (cut.face?.eyeSource === 'detected') {
          ctx.fillStyle = 'rgba(79, 70, 229, 0.95)';
          for (const e of [cut.face.leftEye, cut.face.rightEye]) {
            const ex = dx + e.x * scale;
            const ey = dy + e.y * scale;
            if (!Number.isFinite(ex) || !Number.isFinite(ey) || ey < 0 || ey > ph) continue;
            ctx.beginPath();
            ctx.arc(ex, ey, Math.max(3, pw * 0.008), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(79, 70, 229, 0.92)';
        ctx.font = `600 ${Math.max(11, Math.round(pw * 0.028))}px system-ui, sans-serif`;
        ctx.fillText(
          cut.face?.eyeSource === 'detected'
            ? 'FACE BOX + EYE LANDMARKS · VERIFY OFFICIAL SPEC'
            : 'FACE BOX + ESTIMATED EYE ZONE · VERIFY OFFICIAL SPEC',
          8,
          headTopY + 16,
        );
      } else {
        const crownY = ph * 0.10;
        const eyeGuideY = ph * 0.42;
        const chinGuideY = ph * 0.76;
        const boxW = pw * 0.56;
        const boxX = (pw - boxW) / 2;
        ctx.strokeRect(boxX, crownY, boxW, chinGuideY - crownY);
        ctx.beginPath();
        ctx.moveTo(0, eyeGuideY); ctx.lineTo(pw, eyeGuideY);
        ctx.moveTo(pw / 2, crownY); ctx.lineTo(pw / 2, chinGuideY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(14, 116, 144, 0.92)';
        ctx.font = `600 ${Math.max(11, Math.round(pw * 0.028))}px system-ui, sans-serif`;
        ctx.fillText('MANUAL GUIDE · DRAG & ZOOM TO ALIGN HEAD/EYES', 8, crownY + 16);
      }
    }
    if (!isStillOwned()) return false;
    if (canvas.width !== pw) canvas.width = pw;
    if (canvas.height !== ph) canvas.height = ph;
    const dst = canvas.getContext('2d')!;
    dst.setTransform(1, 0, 0, 1, 0, 0);
    dst.globalAlpha = 1;
    dst.filter = 'none';
    dst.clearRect(0, 0, pw, ph);
    dst.drawImage(scratch, 0, 0);
    return true;
  };

  /** Re-render the display preview + framing readout from the cached cutout. */
  const renderPassportPreview = async (): Promise<void> => {
    const cut = passportCutoutRef.current;
    const canvas = passportCanvasRef.current;
    if (!cut || !canvas || !canvas.isConnected) return;
    passportRenderAbortRef.current?.abort();
    const renderCtrl = new AbortController();
    passportRenderAbortRef.current = renderCtrl;
    const renderToken = ++passportRenderRevRef.current;
    const runToken = passportRunRevRef.current;
    const { w: pw, h: ph } = PASSPORT_SIZES[passportPreset] || PASSPORT_SIZES.us;
    let painted = false;
    try {
      painted = await renderPassportTo(canvas, pw, ph, true, renderToken, true, renderCtrl.signal);
    } catch (err) {
      if (passportRenderAbortRef.current === renderCtrl) passportRenderAbortRef.current = null;
      if (renderCtrl.signal.aborted || passportRenderRevRef.current !== renderToken || passportRunRevRef.current !== runToken) return;
      clearPassportTimeout();
      passportRunningRef.current = false;
      setPassportRunning(false);
      setPassportBusyText('');
      setPassportPreviewPainted(false);
      setStatus('');
      setError(`Preview render failed: ${(err as Error)?.message || String(err)}`);
      return;
    }
    if (!painted || passportRenderRevRef.current !== renderToken || passportRunRevRef.current !== runToken || passportCutoutRef.current !== cut || passportCanvasRef.current !== canvas || !canvas.isConnected) return;
    clearPassportTimeout();
    passportRunningRef.current = false;
    setPassportRunning(false);
    setPassportBusyText('');
    setPassportPreviewPainted(true);
    if (passportPendingStatusRef.current) {
      const msg = passportPendingStatusRef.current;
      passportPendingStatusRef.current = '';
      setStatus(msg);
    }
    if (Math.min(cut.w, cut.h) < 400 || cut.w < pw || cut.h < ph) {
      setPassportLowResWarn(
        `Low-resolution source (${cut.w}×${cut.h}px vs ${pw}×${ph}px target) — upscaling may appear soft. For official printing, use a higher-resolution original photo.`,
      );
    } else {
      setPassportLowResWarn('');
    }
    const { headH, faceBox } = passportHead(cut);
    if (faceBox) {
      const baseScale = (0.68 * ph) / Math.max(1, headH);
      const headPct = Math.round(((headH * baseScale * passportZoom) / ph) * 100);
      const centred = Math.abs(passportOffset.x) <= Math.max(6, pw * 0.02);
      const inRange = headPct >= 55 && headPct <= 80 && centred;
      setPassportCompliance(
        `${inRange ? '✓' : '⚠️'} Framing helper (not official approval): estimated head height ${headPct}% · ${centred ? 'centred' : 'drag to centre'} · Digital ${pw}×${ph}px (300 DPI print metadata)`,
      );
    } else {
      setPassportCompliance(
        `Manual framing active (auto face detection unavailable or no front-facing face detected) · Drag & zoom to align head inside the guide · Digital ${pw}×${ph}px (300 DPI print metadata)`,
      );
    }
  };

  const [passportRenderTick, setPassportRenderTick] = useState(0);
  useEffect(() => {
    if (s !== 'passport-photo-maker') return;
    passportExportRevRef.current += 1;
    clearPassportSheet();
    if (passportReady) {
      void renderPassportPreview();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passportPreset, passportBg, passportBright, passportOutfit, passportZoom, passportOffset, passportOutfitY, passportGuides, caption, passportReady, passportRenderTick, passportCanvasMountSeq]);

  useEffect(() => {
    if (s !== 'passport-photo-maker' || !passportReady || !passportPreviewPainted || passportRunning) return;
    const spec = PASSPORT_SIZES[passportPreset] || PASSPORT_SIZES.us;
    setStatus(`Preview ready (${spec.w}×${spec.h}px ${passportPreset.toUpperCase()} @ 300 DPI) — drag to position, adjust zoom, then download.${passportFaceNoteRef.current}${passportPathNoteRef.current}`);
  }, [s, passportPreset, passportReady, passportPreviewPainted, passportRunning]);

  /** Manual-eraser Apply: the edited cutout replaces the automatic one only if ownership is unchanged. */
  const applyPassportErase = async (
    blob: Blob,
    expectedRunRev = passportRunRevRef.current,
    expectedCutout = passportCutoutRef.current,
  ): Promise<void> => {
    if (!expectedCutout || passportRunRevRef.current !== expectedRunRev || passportCutoutRef.current !== expectedCutout) return;
    try {
      const measured = await alphaBox(blob);
      if (passportRunRevRef.current !== expectedRunRev || passportCutoutRef.current !== expectedCutout) return;
      passportCutoutRef.current = { blob, ...measured, face: expectedCutout.face ?? null };
      passportExportRevRef.current += 1;
      setPassportCutoutKey((k) => k + 1);
      setPassportErasing(false);
      clearPassportSheet();
      setPassportRenderTick((t) => t + 1);
      setStatus('Touch-up applied — drag or zoom to adjust framing, then download.');
    } catch (e) {
      if (passportRunRevRef.current === expectedRunRev && passportCutoutRef.current === expectedCutout) {
        setError((e as Error)?.message || 'Could not apply touch-up.');
      }
    }
  };

  const downloadPassport = async (): Promise<void> => {
    const cut = passportCutoutRef.current;
    if (!cut) return;
    passportExportAbortRef.current?.abort();
    const exportCtrl = new AbortController();
    passportExportAbortRef.current = exportCtrl;
    const runToken = passportRunRevRef.current;
    const exportToken = ++passportExportRevRef.current;
    const isExportCurrent = () =>
      !exportCtrl.signal.aborted &&
      passportRunRevRef.current === runToken &&
      passportExportRevRef.current === exportToken &&
      passportCutoutRef.current === cut;
    const presetKey = passportPreset;
    const { w: pw, h: ph } = PASSPORT_SIZES[presetKey] || PASSPORT_SIZES.us;
    const base = stripExt(files[0]?.name || 'photo');
    const capSnapshot: CaptionState = { ...caption };
    try {
      const sc = document.createElement('canvas');
      const ok1 = await renderPassportTo(sc, pw, ph, false, undefined, false, exportCtrl.signal);
      if (!ok1 || !isExportCurrent()) return;
      const clean = document.createElement('canvas');
      const ok2 = await renderPassportTo(clean, pw, ph, false, undefined, false, exportCtrl.signal);
      if (!ok2 || !isExportCurrent()) return;
      if (capSnapshot.enabled) {
        await preloadCaptionDrawing(capSnapshot);
        if (!isExportCurrent()) return;
        drawCaptionOnCanvas(sc.getContext('2d')!, capSnapshot, pw, ph);
      }
      const singleBlob = await canvasToJpegBlob300Dpi(sc, 0.97);
      if (!isExportCurrent()) return;
      // Printable 4×6 inch (1800×1200 @ 300 DPI) multi-photo sheet with corner cut marks.
      const sh = document.createElement('canvas'); sh.width = 1800; sh.height = 1200;
      const shctx = sh.getContext('2d')!;
      shctx.fillStyle = '#ffffff'; shctx.fillRect(0, 0, 1800, 1200);
      const gap = 24;
      const cols = Math.max(1, Math.floor((1800 - 48 + gap) / (pw + gap)));
      const rows = Math.max(1, Math.floor((1200 - 48 + gap) / (ph + gap)));
      const ox = Math.floor((1800 - (cols * pw + (cols - 1) * gap)) / 2);
      const oy = Math.floor((1200 - (rows * ph + (rows - 1) * gap)) / 2);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = ox + c * (pw + gap); const y = oy + r * (ph + gap);
          shctx.drawImage(clean, x, y, pw, ph);
          shctx.strokeStyle = '#d4d4d8'; shctx.lineWidth = 1.5; shctx.strokeRect(x, y, pw, ph);
          shctx.strokeStyle = '#71717a'; shctx.lineWidth = 1.5;
          const m = 10;
          const corners: [number, number, number, number][] = [
            [x - m, y, x - 2, y], [x, y - m, x, y - 2],
            [x + pw + 2, y, x + pw + m, y], [x + pw, y - m, x + pw, y - 2],
            [x - m, y + ph, x - 2, y + ph], [x, y + ph + 2, x, y + ph + m],
            [x + pw + 2, y + ph, x + pw + m, y + ph], [x + pw, y + ph + 2, x + pw, y + ph + m],
          ];
          shctx.beginPath();
          for (const [x1, y1, x2, y2] of corners) { shctx.moveTo(x1, y1); shctx.lineTo(x2, y2); }
          shctx.stroke();
        }
      }
      const sheetBlob = await canvasToJpegBlob300Dpi(sh, 0.95);
      if (!isExportCurrent()) return;
      downloadBlob(singleBlob, `${base}_passport_${presetKey}.jpg`);
      clearPassportSheet();
      const sheetUrl = URL.createObjectURL(sheetBlob);
      if (!isExportCurrent()) {
        try { URL.revokeObjectURL(sheetUrl); } catch { /* ignore */ }
        return;
      }
      passportSheetUrlRef.current = sheetUrl;
      setPassportSheetUrl(sheetUrl);
      setStatus(`Exported ${pw}×${ph}px ${presetKey.toUpperCase()} JPEG (300 DPI metadata) + 1800×1200 printable 4×6 sheet (${cols * rows} copies, ${cols}×${rows} grid).`);
    } catch (e) {
      if (isExportCurrent()) setError((e as Error)?.message || 'Could not export passport photo.');
    } finally {
      if (passportExportAbortRef.current === exportCtrl) passportExportAbortRef.current = null;
    }
  };

  const runImageAction = async () => {
    if (!files[0]) return;
    if (s === 'passport-photo-maker' && passportRunningRef.current) return;
    setError(''); setStatus('');
    let passportToken: number | null = null;
    let passportCtrl: AbortController | null = null;
    if (s === 'passport-photo-maker') {
      passportAbortRef.current?.abort();
      passportRenderAbortRef.current?.abort();
      passportRenderAbortRef.current = null;
      passportExportAbortRef.current?.abort();
      passportExportAbortRef.current = null;
      passportCtrl = new AbortController();
      passportAbortRef.current = passportCtrl;
      passportToken = ++passportRunRevRef.current;
      passportRenderRevRef.current += 1;
      passportExportRevRef.current += 1;
      passportCutoutRef.current = null;
      setPassportCutoutKey((k) => k + 1);
      passportPendingStatusRef.current = '';
      setPassportPreviewPainted(false);
      clearPassportTimeout();
      passportRunningRef.current = true;
      setPassportRunning(true);
      setPassportBusyText('Processing photo locally in your browser…');
      // Owned deadline stays active until actual canvas paint completes (synchronous main-thread WASM cannot be pre-empted by JS timers)
      passportTimeoutRef.current = setTimeout(() => {
        passportTimeoutRef.current = null;
        if (passportToken !== null && passportRunRevRef.current === passportToken) {
          passportCtrl?.abort();
          passportAbortRef.current = null;
          passportRenderAbortRef.current?.abort();
          passportRenderAbortRef.current = null;
          passportExportAbortRef.current?.abort();
          passportExportAbortRef.current = null;
          passportRunRevRef.current += 1;
          passportRenderRevRef.current += 1;
          passportExportRevRef.current += 1;
          passportRunningRef.current = false;
          passportPendingStatusRef.current = '';
          passportFaceNoteRef.current = '';
          passportPathNoteRef.current = '';
          passportCutoutRef.current = null;
          passportOriginalRef.current = null;
          setPassportCutoutKey((k) => k + 1);
          clearPassportSheet();
          setPassportRunning(false);
          setPassportBusyText('');
          setPassportPreviewPainted(false);
          setPassportReady(false);
          setPassportHasFace(false);
          setPassportCompliance('');
          setPassportLowResWarn('');
          setStatus('');
          setError('Processing timed out after 45s. Try Colour Clean, Keep Original, or a smaller photo.');
        }
      }, 45_000);
      setPassportReady(false);
      setPassportHasFace(false);
      setPassportCompliance('');
      setPassportErasing(false);
      setPassportBgRecovery('');
      setPassportLowResWarn('');
      setPassportExecPath('none');
      setPassportFaceDetector('none');
      clearPassportSheet();
    }
    try {
      let srcFile = files[0];
      const base = stripExt(srcFile.name);

      // On-demand HEIC decoding for iPhone photos
      if (s.startsWith('heic-') || srcFile.name.toLowerCase().endsWith('.heic') || srcFile.name.toLowerCase().endsWith('.heif')) {
        const w = window as unknown as { heic2any?: (opts: { blob: Blob; toType: string; quality: number }) => Promise<Blob> };
        if (!w.heic2any) {
          setStatus('Loading iPhone HEIC decoder...');
          await new Promise<void>((res, rej) => {
            const sc = document.createElement('script');
            sc.src = 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js';
            sc.onload = () => res();
            sc.onerror = () => rej(new Error('Could not load HEIC decoder.'));
            document.head.appendChild(sc);
          });
        }
        const toMime = s === 'heic-to-png' ? 'image/png' : 'image/jpeg';
        const converted = await w.heic2any!({ blob: srcFile, toType: toMime, quality: 0.98 });
        srcFile = new File([converted], `${base}.${toMime === 'image/png' ? 'png' : 'jpg'}`, { type: toMime });
      }

      if (s === 'passport-photo-maker') {
        const runCtrl = passportCtrl!;
        const runToken = passportToken!;
        const isCurrent = () => passportRunRevRef.current === runToken && !runCtrl.signal.aborted;
        if (!isCurrent()) return;
        const { w: pw, h: ph } = PASSPORT_SIZES[passportPreset] || PASSPORT_SIZES.us;
        const hasWorker = isPassportWorkerAvailable();
        if (passportBgMode === 'ai') {
          setStatus(hasWorker
            ? 'Removing background locally in a background worker…'
            : 'Removing background locally in your browser (main thread)…');
        } else {
          setStatus('Preparing local passport preview…');
        }
        let cutout: Blob | null = null;
        let cutoutFailed = '';
        let cutoutFace: FaceDetection | null = null;
        let faceNote = '';
        let pathNote = '';
        const faceNoteFor = (faceRes: { face: FaceDetection | null; faceError: string | null }): string => {
          if (faceRes.faceError) return ` (Local face detection unavailable: ${faceRes.faceError} — manual framing ready.)`;
          if (!faceRes.face) return ' (Auto face detection unavailable or no face found — manual framing ready.)';
          return faceRes.face.eyeSource === 'detected'
            ? ' (Local face box & eye landmarks detected.)'
            : ' (Local face box detected; eye line is an estimated guide.)';
        };
        if (passportBgMode === 'ai') {
          let faceP: Promise<{ face: FaceDetection | null; faceError: string | null }> | null = null;
          try {
            faceP = detectFaceMainThread(srcFile, { signal: runCtrl.signal }).catch((err) => ({ face: null, faceError: (err as Error)?.message || 'failed' }));
            const r = await cutoutInWorker(srcFile, 'fast', (p) => {
              if (!isCurrent()) return;
              if (p.stage === 'model') setStatus(`Downloading verified local AI model… ${p.pct}%`);
              else if (p.stage === 'segmenting') setStatus('Segmenting subject locally…');
            }, { signal: runCtrl.signal, verifiedLocal: true });
            if (!isCurrent()) return;
            cutout = r.blob;
            const ep = r.executionPath === 'worker' ? 'worker' : 'main-thread';
            setPassportExecPath(ep);
            if (ep === 'main-thread' && hasWorker) pathNote = ' (Ran verified model on main thread.)';
            const faceRes = await faceP;
            if (!isCurrent()) return;
            cutoutFace = faceRes.face ?? null;
            setPassportFaceDetector(cutoutFace?.detector ?? 'none');
            faceNote = faceNoteFor(faceRes);
          } catch (e) {
            if (!isCurrent()) return;
            cutoutFailed = (e as Error)?.message || 'model unavailable';
            if (faceP) {
              try {
                const faceRes = await faceP;
                if (!isCurrent()) return;
                cutoutFace = faceRes.face ?? null;
                setPassportFaceDetector(cutoutFace?.detector ?? 'none');
                faceNote = faceNoteFor(faceRes);
              } catch { /* manual framing fallback */ }
            }
          }
        }
        if (!cutout && passportBgMode === 'color') {
          if (!isCurrent()) return;
          const clean = await processImageCanvas(srcFile, {
            format: 'image/png',
            removeBg: { tolerance: passportTol, targetRGB: [255, 255, 255] },
          }, runCtrl.signal);
          if (clean.dataUrl && clean.dataUrl.startsWith('blob:')) {
            try { URL.revokeObjectURL(clean.dataUrl); } catch { /* ignore */ }
          }
          if (!isCurrent()) return;
          cutout = clean.blob;
        }
        if (!cutout) {
          const img = await fileToImage(srcFile, runCtrl.signal);
          if (!isCurrent()) return;
          const c = document.createElement('canvas');
          c.width = img.naturalWidth; c.height = img.naturalHeight;
          c.getContext('2d')!.drawImage(img, 0, 0);
          cutout = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not decode photo.'))), 'image/png'));
          if (!isCurrent()) return;
          if (passportBgMode === 'ai' && cutoutFailed) {
            setPassportBgRecovery(`Local AI model could not run (${cutoutFailed}). Showing your original photo for manual framing — you can also switch to Colour Clean or use Touch Up Manually.`);
          }
        }
        if (passportBgMode !== 'ai') {
          try {
            const faceRes = await detectFaceMainThread(srcFile, { signal: runCtrl.signal });
            if (!isCurrent()) return;
            cutoutFace = faceRes.face ?? null;
            setPassportFaceDetector(cutoutFace?.detector ?? 'none');
            faceNote = faceNoteFor(faceRes);
          } catch { /* manual framing ready */ }
        }
        passportOriginalRef.current = srcFile;
        const measured = await alphaBox(cutout, runCtrl.signal);
        if (!isCurrent()) return;
        passportCutoutRef.current = { blob: cutout, ...measured, face: cutoutFace };
        setPassportCutoutKey((k) => k + 1);
        setPassportOffset({ x: 0, y: 0 });
        setPassportZoom(1);
        passportFaceNoteRef.current = faceNote;
        passportPathNoteRef.current = pathNote;
        passportPendingStatusRef.current = `Preview ready (${pw}×${ph}px ${passportPreset.toUpperCase()} @ 300 DPI) — drag to position, adjust zoom, then download.${faceNote}${pathNote}`;
        setPassportBusyText('Rendering framed preview…');
        setStatus('Rendering framed preview…');
        setPassportReady(true);
        setPassportHasFace(!!cutoutFace);
        setPassportRenderTick((t) => t + 1);
        return;
      } else if (s === 'instagram-grid-splitter') {
        const img = await fileToImage(srcFile);
        const zip = new JSZip();
        const cw = Math.floor(img.naturalWidth / 3), ch = Math.floor(img.naturalHeight / 3);
        let n = 1;
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
            cv.getContext('2d')!.drawImage(img, c * cw, r * ch, cw, ch, 0, 0, cw, ch);
            const blob = await new Promise<Blob>((res) => cv.toBlob((b) => res(b!), 'image/png'));
            zip.file(`grid_${n++}.png`, blob);
          }
        }
        downloadBlob(await zip.generateAsync({ type: 'blob' }), `${base}_ig_3x3_grid.zip`);
        setStatus('Exported 9-tile 3×3 Instagram grid ZIP!');
      } else if (s.startsWith('compress-image-to-')) {
        const capBytes = targetKB * 1024;
        let best = await processImageCanvas(srcFile, { format: 'image/jpeg', quality: 0.8 });
        for (const q of [0.75, 0.6, 0.45, 0.32, 0.22, 0.15]) {
          const cur = await processImageCanvas(srcFile, { format: 'image/jpeg', quality: q });
          best = cur;
          if (cur.blob.size <= capBytes) break;
        }
        setPreview(best.dataUrl);
        // Burn the caption/signature into the download (preview shows it live via the overlay chip).
        const outBlob = await burnCaptionIntoBlob(best.blob, caption);
        downloadBlob(outBlob, `${base}_under_${targetKB}kb.jpg`);
        setStatus(`Compressed ${formatBytes(srcFile.size)} → ${formatBytes(outBlob.size)}.`);
      } else {
        // Batch 31: the -avif slugs used to fall through to image/webp, so
        // "JPG to AVIF" downloaded a WebP. AVIF is encoded natively by
        // canvas.toBlob in Chrome/Edge (Firefox 93+, Safari 16+); an
        // unsupported browser throws a clear error from processImageCanvas.
        const outFmt = s.endsWith('-avif') ? 'image/avif' : s.endsWith('-png') ? 'image/png' : s.endsWith('-jpg') ? 'image/jpeg' : 'image/webp';
        const r = await processImageCanvas(srcFile, { format: outFmt, quality: 0.98 });
        setPreview(r.dataUrl);
        downloadBlob(r.blob, `${base}.${outFmt.split('/')[1]}`);
        setStatus(`Converted ${formatBytes(srcFile.size)} → ${formatBytes(r.blob.size)} (${outFmt}).`);
      }
    } catch (e) {
      if (s === 'passport-photo-maker' && passportToken !== null && passportRunRevRef.current !== passportToken) return;
      if (s === 'passport-photo-maker') {
        clearPassportTimeout();
        passportRunningRef.current = false;
        setPassportBusyText('');
        setPassportRunning(false);
        setStatus('');
      }
      setError((e as Error).message);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <DropZone accept="image/*,.heic,.heif,.jfif,.ico,.tif,.tiff,.svg" files={files} onFiles={setFiles} label={`Drop image(s) for ${tool.name}`} />
      {s === 'passport-photo-maker' && (
        <div className="space-y-3 rounded-xl border border-neutral-200 dark:border-neutral-800 p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select value={passportPreset} onChange={(e) => setPassportPreset(e.currentTarget.value)} className="input-field sm:col-span-2">
              {Object.entries(PASSPORT_SIZES).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
            <label className="space-y-1">Background
              <select value={passportBgMode} onChange={(e) => setPassportBgMode(e.currentTarget.value as 'ai' | 'color' | 'none')} className="input-field">
                <option value="ai">AI remove (recommended)</option>
                <option value="color">Colour clean (plain light BG)</option>
                <option value="none">Keep original background</option>
              </select>
            </label>
            {(() => {
              const groups: { title: string; items: [string, string][] }[] = [
                {
                  title: 'Passport & Visa Neutrals',
                  items: [
                    ['#ffffff', 'White'], ['#fefdf8', 'Pure Ivory'], ['#f8fafc', 'Off-White'], ['#f3f4f6', 'Light Gray'],
                    ['#e5e7eb', 'Neutral Gray'], ['#d1d5db', 'Cool Gray'], ['#cbd5e1', 'Studio Gray'], ['#e7e5e4', 'Warm Gray'],
                  ],
                },
                {
                  title: 'Blues & Teals',
                  items: [
                    ['#dbeafe', 'Light Blue'], ['#e0f2fe', 'Ice Blue'], ['#bae6fd', 'Sky Blue'], ['#93c5fd', 'Powder Blue'],
                    ['#38bdf8', 'Cerulean'], ['#2563eb', 'Classic Blue'], ['#1d4ed8', 'Royal Blue'], ['#1e3a8a', 'Navy'],
                  ],
                },
                {
                  title: 'Reds & Warm Tones',
                  items: [
                    ['#dc2626', 'Red'], ['#b91c1c', 'Crimson'], ['#991b1b', 'Dark Red'], ['#f87171', 'Coral'],
                    ['#fef3c7', 'Cream'], ['#fde68a', 'Soft Sand'], ['#ffedd5', 'Peach'], ['#ffe4e6', 'Soft Rose'],
                  ],
                },
                {
                  title: 'Studio Greens, Purples & Dark',
                  items: [
                    ['#d1fae5', 'Soft Mint'], ['#a7f3d0', 'Sage'], ['#10b981', 'Emerald'], ['#14b8a6', 'Teal'],
                    ['#0f766e', 'Deep Teal'], ['#ede9fe', 'Lavender'], ['#ddd6fe', 'Soft Violet'], ['#7c3aed', 'Purple'],
                    ['#fce7f3', 'Soft Pink'], ['#64748b', 'Slate'], ['#334155', 'Charcoal'], ['#0f172a', 'Black'],
                  ],
                },
              ];
              const allSwatches = groups.flatMap((g) => g.items);
              const matched = allSwatches.find(([c]) => c === passportBg.toLowerCase());
              const hexToRgb = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
              const rgbToHex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
              const [cr, cg, cb] = hexToRgb(passportBg);
              const rgbToHsv = (r: number, g: number, b: number): [number, number, number] => {
                const rn = r / 255, gn = g / 255, bn = b / 255;
                const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn), d = max - min;
                let h = passportHue;
                if (d > 0) {
                  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
                  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
                  else h = ((rn - gn) / d + 4) * 60;
                }
                const s = max === 0 ? 0 : d / max;
                return [Math.round(h) % 360, Math.round(s * 100), Math.round(max * 100)];
              };
              const hsvToRgb = (h: number, sPct: number, vPct: number): [number, number, number] => {
                const hh = ((h % 360) + 360) % 360;
                const s = Math.max(0, Math.min(100, sPct)) / 100;
                const v = Math.max(0, Math.min(100, vPct)) / 100;
                const c = v * s;
                const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
                const m = v - c;
                let r = 0, g = 0, b = 0;
                if (hh < 60) { r = c; g = x; }
                else if (hh < 120) { r = x; g = c; }
                else if (hh < 180) { g = c; b = x; }
                else if (hh < 240) { g = x; b = c; }
                else if (hh < 300) { r = x; b = c; }
                else { r = c; b = x; }
                return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
              };
              const [, cs, cv] = rgbToHsv(cr, cg, cb);
              const ch = Math.min(360, Math.max(0, passportHue));
              const disabled = passportBgMode === 'none';
              const applyValidHex = (hex: string) => {
                const norm = hex.toLowerCase();
                const [nr, ng, nb] = hexToRgb(norm);
                const [nh] = rgbToHsv(nr, ng, nb);
                if (nr !== ng || ng !== nb) setPassportHue(nh);
                setPassportBg(norm);
                setPassportBgHexInput(norm);
                setPassportRgbDraft([String(nr), String(ng), String(nb)]);
                setPassportBgHexError('');
              };
              const applyHsv = (nh: number, ns: number, nv: number) => {
                const safeH = Math.max(0, Math.min(360, Math.round(nh)));
                setPassportHue(safeH);
                const [nr, ng, nb] = hsvToRgb(safeH, ns, nv);
                const hex = rgbToHex(nr, ng, nb);
                setPassportBg(hex);
                setPassportBgHexInput(hex);
                setPassportRgbDraft([String(nr), String(ng), String(nb)]);
                setPassportBgHexError('');
              };
              const updateSvFromPointer = (clientX: number, clientY: number) => {
                const el = passportSvRef.current;
                if (!el) return;
                const rect = el.getBoundingClientRect();
                if (rect.width <= 0 || rect.height <= 0) return;
                const ns = Math.max(0, Math.min(100, Math.round(((clientX - rect.left) / rect.width) * 100)));
                const nv = Math.max(0, Math.min(100, Math.round((1 - (clientY - rect.top) / rect.height) * 100)));
                applyHsv(passportHue, ns, nv);
              };
              const updateHueFromPointer = (clientX: number) => {
                const el = passportHueRef.current;
                if (!el) return;
                const rect = el.getBoundingClientRect();
                if (rect.width <= 0) return;
                const nh = Math.max(0, Math.min(360, Math.round(((clientX - rect.left) / rect.width) * 360)));
                applyHsv(nh, cs, cv);
              };
              const isStrictByte = (s: string): number | null => {
                if (!/^(?:0|[1-9]\d{0,2})$/.test(s)) return null;
                const n = Number(s);
                return n >= 0 && n <= 255 ? n : null;
              };
              return (
                <div className={`space-y-3 sm:col-span-2 lg:col-span-4 rounded-lg border border-neutral-200 dark:border-neutral-800 p-3 max-w-full overflow-hidden ${disabled ? 'opacity-60' : ''}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold">
                      Background colour: <span className="font-mono">{matched ? `${matched[1]} (${passportBg.toUpperCase()})` : `Custom (${passportBg.toUpperCase()})`}</span> · RGB({cr}, {cg}, {cb})
                    </span>
                    <span className="text-[10px] text-neutral-500">Requirements vary. Follow the issuing authority; decorative colours may not be accepted.</span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {groups.map((grp) => (
                      <div key={grp.title} className="space-y-1">
                        <div className="text-[10px] font-medium text-neutral-500">{grp.title}</div>
                        <div className="flex flex-wrap gap-1.5">
                          {grp.items.map(([col, lbl]) => (
                            <button
                              key={col}
                              type="button"
                              disabled={disabled}
                              aria-label={`${lbl} (${col})`}
                              aria-pressed={passportBg.toLowerCase() === col}
                              title={`${lbl} (${col.toUpperCase()})`}
                              onClick={() => applyValidHex(col)}
                              style={{ backgroundColor: col }}
                              className={`min-h-[44px] min-w-[44px] rounded-lg border-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition ${passportBg.toLowerCase() === col ? 'border-indigo-600 ring-2 ring-indigo-300 scale-105' : 'border-neutral-300 dark:border-neutral-600'} disabled:cursor-not-allowed`}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] font-medium">On-page touch colour picker · HSV({ch}°, {cs}%, {cv}%)</div>
                    <div
                      ref={passportSvRef}
                      role="slider"
                      tabIndex={disabled ? -1 : 0}
                      aria-label="Saturation and brightness picker"
                      aria-valuetext={`Saturation ${cs} percent, brightness ${cv} percent`}
                      aria-valuenow={cs}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-disabled={disabled}
                      onPointerDown={(e) => { if (disabled || !e.isPrimary || passportSvPointerIdRef.current !== null) return; passportSvPointerIdRef.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); updateSvFromPointer(e.clientX, e.clientY); }}
                      onPointerMove={(e) => { if (!disabled && passportSvPointerIdRef.current === e.pointerId) updateSvFromPointer(e.clientX, e.clientY); }}
                      onPointerUp={(e) => { if (passportSvPointerIdRef.current === e.pointerId) passportSvPointerIdRef.current = null; }}
                      onPointerCancel={(e) => { if (passportSvPointerIdRef.current === e.pointerId) passportSvPointerIdRef.current = null; }}
                      onLostPointerCapture={(e) => { if (passportSvPointerIdRef.current === e.pointerId) passportSvPointerIdRef.current = null; }}
                      onKeyDown={(e) => {
                        if (disabled) return;
                        const step = e.shiftKey ? 10 : 1;
                        if (e.key === 'ArrowRight') { e.preventDefault(); applyHsv(passportHue, cs + step, cv); }
                        else if (e.key === 'ArrowLeft') { e.preventDefault(); applyHsv(passportHue, cs - step, cv); }
                        else if (e.key === 'ArrowUp') { e.preventDefault(); applyHsv(passportHue, cs, cv + step); }
                        else if (e.key === 'ArrowDown') { e.preventDefault(); applyHsv(passportHue, cs, cv - step); }
                      }}
                      style={{ backgroundColor: `hsl(${passportHue}, 100%, 50%)`, backgroundImage: 'linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)' }}
                      className={`relative h-40 w-full max-w-md rounded-lg border border-neutral-300 dark:border-neutral-600 touch-none select-none focus:outline-none focus:ring-2 focus:ring-indigo-500 ${disabled ? 'cursor-not-allowed' : 'cursor-crosshair'}`}
                    >
                      <span
                        aria-hidden="true"
                        style={{ left: `${cs}%`, top: `${100 - cv}%` }}
                        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-5 w-5 rounded-full border-2 border-white shadow-[0_0_0_1.5px_#000]"
                      />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3 max-w-md pt-1">
                      <label className="text-[10px] space-y-0.5"><span className="font-medium">Hue ({Math.min(360, Math.max(0, passportHue))}°)</span><input type="range" disabled={disabled} aria-label="Hue degrees (0-360)" min={0} max={360} step={1} value={Math.min(360, Math.max(0, passportHue))} onChange={(e) => applyHsv(Number(e.currentTarget.value), cs, cv)} className="w-full min-h-[44px]" /></label>
                      <label className="text-[10px] space-y-0.5"><span className="font-medium">Saturation ({cs}%)</span><input type="range" disabled={disabled} aria-label="Saturation percent (0-100)" min={0} max={100} step={1} value={cs} onChange={(e) => applyHsv(passportHue, Number(e.currentTarget.value), cv)} className="w-full min-h-[44px]" /></label>
                      <label className="text-[10px] space-y-0.5"><span className="font-medium">Brightness ({cv}%)</span><input type="range" disabled={disabled} aria-label="Brightness value percent (0-100)" min={0} max={100} step={1} value={cv} onChange={(e) => applyHsv(passportHue, cs, Number(e.currentTarget.value))} className="w-full min-h-[44px]" /></label>
                    </div>
                    <div
                      ref={passportHueRef}
                      role="slider"
                      tabIndex={disabled ? -1 : 0}
                      aria-label="Hue slider"
                      aria-valuemin={0}
                      aria-valuemax={360}
                      aria-valuenow={ch}
                      aria-disabled={disabled}
                      onPointerDown={(e) => { if (disabled || !e.isPrimary || passportHuePointerIdRef.current !== null) return; passportHuePointerIdRef.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); updateHueFromPointer(e.clientX); }}
                      onPointerMove={(e) => { if (!disabled && passportHuePointerIdRef.current === e.pointerId) updateHueFromPointer(e.clientX); }}
                      onPointerUp={(e) => { if (passportHuePointerIdRef.current === e.pointerId) passportHuePointerIdRef.current = null; }}
                      onPointerCancel={(e) => { if (passportHuePointerIdRef.current === e.pointerId) passportHuePointerIdRef.current = null; }}
                      onLostPointerCapture={(e) => { if (passportHuePointerIdRef.current === e.pointerId) passportHuePointerIdRef.current = null; }}
                      onKeyDown={(e) => {
                        if (disabled) return;
                        const step = e.shiftKey ? 15 : 2;
                        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); applyHsv(passportHue + step, cs, cv); }
                        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); applyHsv(passportHue - step, cs, cv); }
                      }}
                      style={{ background: 'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)' }}
                      className={`relative h-11 w-full max-w-md rounded-lg border border-neutral-300 dark:border-neutral-600 touch-none select-none focus:outline-none focus:ring-2 focus:ring-indigo-500 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      <span
                        aria-hidden="true"
                        style={{ left: `${(Math.min(360, Math.max(0, passportHue)) / 360) * 100}%` }}
                        className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-11 w-3 rounded border-2 border-white shadow-[0_0_0_1.5px_#000]"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-end gap-2 pt-1">
                    <label className="space-y-1 text-[11px]">
                      <span className="block font-medium">Custom colour</span>
                      <input type="color" disabled={disabled} aria-label="Custom colour spectrum picker" value={passportBg} onChange={(e) => applyValidHex(e.currentTarget.value)} className="min-h-[44px] w-14 rounded border border-neutral-300 cursor-pointer disabled:cursor-not-allowed" />
                    </label>
                    <label className="space-y-1 text-[11px]">
                      <span className="block font-medium">HEX</span>
                      <input
                        type="text"
                        disabled={disabled}
                        aria-label="Background HEX colour"
                        placeholder="#ffffff"
                        value={passportBgHexInput}
                        onChange={(e) => {
                          const raw = e.currentTarget.value.trim();
                          setPassportBgHexInput(raw);
                          if (/^#[0-9a-fA-F]{6}$/.test(raw)) applyValidHex(raw);
                          else setPassportBgHexError('Enter a valid #RRGGBB hex value (keeping previous valid colour).');
                        }}
                        className="input-field w-28 min-h-[44px] font-mono text-xs disabled:cursor-not-allowed"
                      />
                    </label>
                    {(['R', 'G', 'B'] as const).map((ch, idx) => (
                      <label key={ch} className="space-y-1 text-[11px]">
                        <span className="block font-medium">{ch}</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          disabled={disabled}
                          aria-label={`Background ${ch} channel (0-255)`}
                          value={passportRgbDraft[idx]}
                          onChange={(e) => {
                            const raw = e.currentTarget.value.trim();
                            const nextDraft: [string, string, string] = [...passportRgbDraft] as [string, string, string];
                            nextDraft[idx] = raw;
                            setPassportRgbDraft(nextDraft);
                            const parsed = nextDraft.map(isStrictByte);
                            if (parsed.every((v) => v !== null)) {
                              const [nr, ng, nb] = parsed as [number, number, number];
                              const hex = rgbToHex(nr, ng, nb);
                              setPassportBg(hex);
                              setPassportBgHexInput(hex);
                              setPassportBgHexError('');
                            } else {
                              setPassportBgHexError('RGB values must be whole numbers from 0 to 255 (keeping previous valid colour).');
                            }
                          }}
                          className="input-field w-16 min-h-[44px] font-mono text-xs disabled:cursor-not-allowed"
                        />
                      </label>
                    ))}
                  </div>
                  {disabled && <p className="text-[11px] text-neutral-500">Keep original background is active — your selected colour is preserved and applies when you switch back to AI remove or Colour clean.</p>}
                  {passportBgHexError && !disabled && <p role="alert" className="text-[11px] text-red-600 dark:text-red-400">{passportBgHexError}</p>}
                </div>
              );
            })()}
            <label className="space-y-1">Brightness ({passportBright}%)<input type="range" min={80} max={135} value={passportBright} onChange={(e) => setPassportBright(Number(e.currentTarget.value))} className="w-full min-h-[36px]" /></label>
            {passportBgMode === 'color' && (
              <label className="space-y-1">BG Tolerance ({passportTol})<input type="range" min={10} max={110} value={passportTol} onChange={(e) => setPassportTol(Number(e.currentTarget.value))} className="w-full min-h-[36px]" /></label>
            )}
          </div>
          <div className="space-y-2 rounded-lg border border-amber-200/70 bg-amber-50/40 dark:border-amber-900/50 dark:bg-amber-950/20 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold">Optional non-official outfit overlay:</span>
              {(['men', 'women', 'children'] as OutfitTab[]).map((t) => (
                <button key={t} type="button" onClick={() => setPassportOutfitTab(t)} className={`min-h-[44px] sm:min-h-[32px] rounded-full border px-3 py-1 text-[11px] ${passportOutfitTab === t ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950' : 'border-neutral-300'}`}>
                  {t === 'men' ? "Men's" : t === 'women' ? "Women's" : "Children's"}
                </button>
              ))}
              <button type="button" onClick={() => setPassportOutfit('none')} className={`min-h-[44px] sm:min-h-[32px] rounded-full border px-3 py-1 text-[11px] ${passportOutfit === 'none' ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950' : 'border-neutral-300'}`}>No outfit</button>
            </div>
            <p className="text-[11px] text-amber-800 dark:text-amber-300">Note: Virtual outfits and captions are optional non-official edits. Many passport/visa agencies reject digitally added clothing or text — leave both off for official submissions, and never alter facial features.</p>
            <div className="flex flex-wrap gap-2">
              {PASSPORT_OUTFITS.filter((o) => o.tab === passportOutfitTab).map((o) => (
                <button key={o.id} type="button" onClick={() => setPassportOutfit(o.id)} className={`w-[72px] min-h-[44px] rounded-lg border p-1 text-center ${passportOutfit === o.id ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-neutral-300'}`}>
                  <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(o.svg)}`} alt={o.label} className="h-12 w-full rounded bg-neutral-100 object-contain dark:bg-neutral-800" />
                  <span className="block text-[10px] leading-tight">{o.label}</span>
                </button>
              ))}
            </div>
            {passportOutfit !== 'none' && (
              <label className="block max-w-xs space-y-1">Outfit position ({passportOutfitY > 0 ? `+${passportOutfitY}` : passportOutfitY}px)<input type="range" min={-60} max={60} value={passportOutfitY} onChange={(e) => setPassportOutfitY(Number(e.currentTarget.value))} className="w-full min-h-[36px]" /></label>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-3 items-center">
            <label className="space-y-1">Zoom ({Math.round(passportZoom * 100)}%)<input type="range" min={0.5} max={2.5} step={0.05} value={passportZoom} onChange={(e) => setPassportZoom(Number(e.currentTarget.value))} className="w-full min-h-[36px]" /></label>
            <label className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={passportGuides} onChange={(e) => setPassportGuides(e.currentTarget.checked)} /> Show framing guides (head zone + eye line)</label>
            <button type="button" onClick={() => { setPassportOffset({ x: 0, y: 0 }); setPassportZoom(1); }} className="btn-secondary min-h-[44px] self-start">Reset framing</button>
          </div>
          <div className="space-y-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40 p-2.5 text-[11px] text-neutral-600 dark:text-neutral-300">
            <p><strong>Print template &amp; creative portrait helper (non-official):</strong> On-device photo handling in your browser — your photo is never uploaded (first-time page load may download verified local AI model files into browser cache). All presets are physical print sizing templates at 300 DPI, not guaranteed for official applications. Cropping and re-encoding alter the original image even in Keep original background mode; background edits, colours, outfits, and captions are optional creative tools.</p>
            <p>
              Official issuer rules:{' '}
              <a href="https://travel.state.gov/en/passports/apply/help/photos.html" target="_blank" rel="noopener noreferrer" className="underline text-indigo-600 dark:text-indigo-400">US (unaltered original, no software background edits)</a> ·{' '}
              <a href="https://www.gov.uk/photos-for-passports" target="_blank" rel="noopener noreferrer" className="underline text-indigo-600 dark:text-indigo-400">UK Digital (min 600×750, uncropped/unaltered)</a> /{' '}
              <a href="https://www.gov.uk/photos-for-passports/photo-requirements" target="_blank" rel="noopener noreferrer" className="underline text-indigo-600 dark:text-indigo-400">UK Print (35×45 mm)</a> ·{' '}
              <a href="https://mportal.passportindia.gov.in/pdf/Guidelines_for_ICAO_Compliant_Photographs_for_Passport_Applications.pdf" target="_blank" rel="noopener noreferrer" className="underline text-indigo-600 dark:text-indigo-400">India Passport ICAO (630×810 white, unaltered; separate from OCI/visa)</a> ·{' '}
              <a href="https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-passports/photos.html" target="_blank" rel="noopener noreferrer" className="underline text-indigo-600 dark:text-indigo-400">Canada (commercial photographer &amp; pro print required — home-printed or self-edited photos are not accepted)</a>.
            </p>
          </div>
          <div key="passport-notices" className="space-y-2">
            {passportBgRecovery && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-3 space-y-2 text-amber-900 dark:text-amber-200">
                <div>{passportBgRecovery}</div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setPassportBgMode('color')}>Switch to Colour Clean</button>
                  <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setPassportBgMode('none')}>Keep Original Background</button>
                </div>
              </div>
            )}
            {passportCompliance && <div className={passportCompliance.startsWith('✓') ? 'text-emerald-600' : 'text-amber-700 dark:text-amber-400'}>{passportCompliance}</div>}
            {passportLowResWarn && (
              <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-[11px] text-amber-900 dark:text-amber-200">
                ⚠️ {passportLowResWarn}
              </div>
            )}
          </div>
          <div key="passport-preview-wrap" ref={passportWrapRef} data-passport-exec-path={passportExecPath} data-passport-detector={passportFaceDetector} data-passport-painted={passportPreviewPainted ? 'true' : 'false'} className="relative inline-block max-w-full">
            <p key="passport-busy" role="status" aria-live="polite" className={passportRunning && !passportPreviewPainted ? 'mb-2 rounded-lg border border-indigo-200 bg-indigo-50/80 dark:border-indigo-900/60 dark:bg-indigo-950/30 px-3 py-2 text-[11px] font-medium text-indigo-800 dark:text-indigo-200' : 'hidden'}>{passportBusyText || 'Processing photo locally…'}</p>
            <p key="passport-placeholder" className={passportReady || passportRunning ? 'hidden' : 'text-[11px] text-neutral-500'}>Upload a photo and press Run — the framed preview appears here.</p>
            <canvas
              key="passport-preview-canvas"
              ref={setPassportCanvasNode}
              className="max-h-[480px] touch-none cursor-grab rounded-xl border object-contain active:cursor-grabbing"
              style={{ width: 'auto', maxWidth: '100%', aspectRatio: `${(PASSPORT_SIZES[passportPreset] || PASSPORT_SIZES.us).w} / ${(PASSPORT_SIZES[passportPreset] || PASSPORT_SIZES.us).h}` }}
              onPointerDown={(e) => {
                passportDragRef.current = { px: e.clientX, py: e.clientY, ox: passportOffset.x, oy: passportOffset.y };
                (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const d = passportDragRef.current;
                if (!d) return;
                const rect = (e.currentTarget as HTMLCanvasElement).getBoundingClientRect();
                const spec = PASSPORT_SIZES[passportPreset] || PASSPORT_SIZES.us;
                const scaleX = spec.w / Math.max(1, rect.width);
                const scaleY = spec.h / Math.max(1, rect.height);
                setPassportOffset({ x: d.ox + (e.clientX - d.px) * scaleX, y: d.oy + (e.clientY - d.py) * scaleY });
              }}
              onPointerUp={() => { passportDragRef.current = null; }}
              onPointerCancel={() => { passportDragRef.current = null; }}
            />
            <div key="passport-caption-slot">
              {passportReady && passportPreviewPainted ? <CaptionDragChip caption={caption} onChange={setCaption} containerRef={passportWrapRef} /> : null}
            </div>
          </div>
          {passportReady && passportPreviewPainted && (
            <div key="passport-actions" className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => { void downloadPassport(); }} className="btn-primary min-h-[44px]">Download print-sized photo (JPG, 300 DPI template)</button>
              <button type="button" onClick={() => setPassportErasing((v) => !v)} className="btn-secondary min-h-[44px]">Touch up manually (erase / restore)</button>
              {passportSheetUrl && (
                <a href={passportSheetUrl} download="passport_4x6_printable_sheet.jpg" className="btn-secondary min-h-[44px] inline-flex items-center">Download 4×6 Printable Sheet (1800×1200, 300 DPI)</a>
              )}
              <span className="w-full text-[11px] text-neutral-500">Non-official 300 DPI print template — verify official digital/print rules with your issuing agency before submitting.</span>
            </div>
          )}
          {passportReady && <CaptionControls caption={caption} onChange={setCaption} />}
          {passportReady && passportErasing && passportCutoutRef.current && (() => {
            const boundRunRev = passportRunRevRef.current;
            const boundCutout = passportCutoutRef.current;
            return (
              <ManualErase
                key={passportCutoutKey}
                image={boundCutout.blob}
                restoreImage={passportOriginalRef.current}
                onApply={(blob) => { void applyPassportErase(blob, boundRunRev, boundCutout); }}
                onCancel={() => setPassportErasing(false)}
                trackCanvasContentPointer={true}
                showPreviewBrushPresets={true}
              />
            );
          })()}
        </div>
      )}
      {s.startsWith('compress-image-to-') && (
        <label className="block max-w-xs space-y-1"><span>Target Max Size (KB)</span><input type="number" min={10} value={targetKB} onChange={(e) => setTargetKB(Number(e.currentTarget.value))} className="input-field" /></label>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={!files.length || (s === 'passport-photo-maker' && passportRunning)} onClick={() => { void runImageAction(); }} className="btn-primary min-h-[44px] disabled:opacity-60">{s === 'passport-photo-maker' && passportRunning ? 'Processing…' : `Run ${tool.name}`}</button>
        {s === 'passport-photo-maker' && passportRunning && (
          <button
            type="button"
            onClick={() => {
              clearPassportTimeout();
              passportAbortRef.current?.abort();
              passportAbortRef.current = null;
              passportRenderAbortRef.current?.abort();
              passportRenderAbortRef.current = null;
              passportExportAbortRef.current?.abort();
              passportExportAbortRef.current = null;
              passportRunRevRef.current += 1;
              passportRenderRevRef.current += 1;
              passportExportRevRef.current += 1;
              passportRunningRef.current = false;
              passportPendingStatusRef.current = '';
              passportFaceNoteRef.current = '';
              passportPathNoteRef.current = '';
              passportCutoutRef.current = null;
              passportOriginalRef.current = null;
              setPassportCutoutKey((k) => k + 1);
              clearPassportSheet();
              setPassportRunning(false);
              setPassportBusyText('');
              setPassportPreviewPainted(false);
              setPassportReady(false);
              setPassportHasFace(false);
              setPassportCompliance('');
              setPassportLowResWarn('');
              setStatus('Cancelled — press Run to try again or pick another photo.');
            }}
            className="btn-secondary min-h-[44px]"
          >
            Cancel
          </button>
        )}
        {status && <span id="react-status-line" className="text-emerald-600">{status}</span>}
        {error && <span className="text-red-600">{error}</span>}
      </div>
      {s.startsWith('compress-image-to-') && files.length > 0 && <CaptionControls caption={caption} onChange={setCaption} />}
      {preview && (s.startsWith('compress-image-to-')
        ? <CaptionOverlay src={preview} alt="Output preview" caption={caption} onChange={setCaption} className="relative inline-block max-w-full rounded-xl border overflow-hidden" />
        : <img src={preview} alt="Output preview" className="max-h-72 rounded-xl border object-contain" />)}
    </div>
  );
}
