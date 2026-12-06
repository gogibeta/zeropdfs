import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import QRCode from 'qrcode';
import { ToolDef } from '../data/tools';
import { DropZone } from '../components/Layout';
import LoadingState, { useBusyJob } from '../components/LoadingState';
import QrGenerator from '../components/QrGenerator';
import { announceDownload, downloadBlob, downloadBytes, formatBytes, stripExt } from '../lib/sanitize';
import { fileToImage, processImageCanvas, removePersonBackground, removeGeneralBackground, removeFastBackground, checkModelCache, type CutoutProgress } from '../lib/imageEngine';
import { warmupBgMethod, cutoutInWorker, isBgWorkerAvailable } from '../lib/bgRemoveClient';
import ManualErase from '../components/ManualErase';

const SOCIAL_PRESETS: Record<string, [number, number]> = {
  'instagram-post-image': [1080, 1080],
  'instagram-story-image': [1080, 1920],
  'linkedin-banner-image': [1584, 396],
  'linkedin-post-image': [1200, 627],
  'x-header-image': [1500, 500],
  'x-post-image': [1200, 675],
  'youtube-banner-image': [2560, 1440],
  'youtube-thumbnail-image': [1280, 720],
  'og-image-maker': [1200, 630],
  'profile-picture-maker': [800, 800],
};

const FILTER_PRESETS: Record<string, string> = {
  'grayscale-image': 'grayscale(100%)',
  'sepia-filter': 'sepia(100%)',
  'invert-image': 'invert(100%)',
  'blur-image': 'blur(4px)',
  'sharpen-image': 'contrast(135%) saturate(110%)',
  'gamma-correction': 'brightness(115%) contrast(110%)',
  'hue-shift': 'hue-rotate(90deg)',
  'solarize-image': 'invert(80%) contrast(160%)',
  'duotone-generator': 'grayscale(100%) sepia(100%) hue-rotate(190deg) saturate(300%)',
  'posterize-image': 'contrast(220%) saturate(180%)',
  'threshold-image': 'grayscale(100%) contrast(600%)',
  'emboss-image': 'grayscale(100%) contrast(180%) brightness(110%)',
  'edge-detection': 'grayscale(100%) invert(100%) contrast(300%)',
  'photo-to-sketch': 'grayscale(100%) contrast(240%) brightness(120%)',
  'halftone-generator': 'grayscale(100%) contrast(250%)',
  'colorize-image': 'sepia(100%) hue-rotate(300deg) saturate(250%)',
  'vignette-effect': 'contrast(115%) brightness(95%)',
  'film-grain': 'contrast(115%) sepia(15%)',
  'image-color-blindness': 'sepia(35%) hue-rotate(-20deg) saturate(70%)',
};

const FORMAT_MAP: Record<string, 'image/png' | 'image/jpeg' | 'image/webp'> = {
  'jpg-to-png': 'image/png', 'webp-to-png': 'image/png', 'avif-to-png': 'image/png', 'bmp-to-png': 'image/png', 'gif-to-png': 'image/png',
  'png-to-jpg': 'image/jpeg', 'webp-to-jpg': 'image/jpeg', 'avif-to-jpg': 'image/jpeg',
  'jpg-to-webp': 'image/webp', 'png-to-webp': 'image/webp',
};

export default function JellykitImageStudio({ tool }: { tool: ToolDef }) {
  const s = tool.slug;
  const socialDim = SOCIAL_PRESETS[s];
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<'image/webp' | 'image/jpeg' | 'image/png'>(FORMAT_MAP[s] || 'image/webp');
  const [quality, setQuality] = useState(0.84);
  const [width, setWidth] = useState(socialDim ? socialDim[0] : s === 'placeholder-image' ? 800 : 0);
  const [height, setHeight] = useState(socialDim ? socialDim[1] : s === 'placeholder-image' ? 450 : 0);
  const [rotate, setRotate] = useState(0);
  const [flipH, setFlipH] = useState(s === 'image-flip');
  const [filter, setFilter] = useState(FILTER_PRESETS[s] || 'none');
  const [tolerance, setTolerance] = useState(42);
  // Remove-background: which color counts as background. "auto" samples the
  // image corners (works for any solid background, not just white).
  const [bgMode, setBgMode] = useState<'auto' | 'white' | 'green' | 'custom'>('auto');
  const [bgCustom, setBgCustom] = useState('#ffffff');
  // Remove-background method: AI person cutout (real photos, any background,
  // fastest, ~2 MB model once), AI general cutout (any object, ~30 MB once),
  // or the classic solid-color removal. AI is the default for person photos.
  const [removeMethod, setRemoveMethod] = useState<'ai' | 'general' | 'fast' | 'color'>('fast');

  const sampleCornerColor = async (file: File): Promise<[number, number, number]> => {
    const img = await fileToImage(file);
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0, 32, 32);
    const d = ctx.getImageData(0, 0, 32, 32).data;
    const pts = [[0, 0], [31, 0], [0, 31], [31, 31], [16, 0], [0, 16], [31, 16], [16, 31]];
    let r = 0, g = 0, b = 0;
    for (const [x, y] of pts) {
      const i = (y * 32 + x) * 4;
      r += d[i]; g += d[i + 1]; b += d[i + 2];
    }
    const n = pts.length;
    return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
  };
  const [textOverlay, setTextOverlay] = useState(s === 'meme-generator' ? 'TOP TEXT' : s === 'code-to-image' ? 'const fast = "ZeroPDF";' : 'ZeroPDF');
  const [bottomText, setBottomText] = useState('BOTTOM TEXT');
  const [bgColor, setBgColor] = useState('#111827');
  const [preview, setPreview] = useState('');
  const [asciiOut, setAsciiOut] = useState('');
  const [palette, setPalette] = useState<string[]>([]);
  const [metaText, setMetaText] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  // Detailed cutout progress (stage + MB + %) for the shared loading bar.
  // Null when no cutout is running, so other tools keep the indeterminate bar.
  const [cutoutProgress, setCutoutProgress] = useState<{ pct: number | null; detail: string } | null>(null);
  // Whether each AI model is already stored permanently on this device
  // (service-worker Cache Storage) — shown next to the method picker.
  const [modelCached, setModelCached] = useState<{ general: boolean; person: boolean; fast: boolean }>({ general: false, person: false, fast: false });
  useEffect(() => { checkModelCache().then(setModelCached); }, []);
  // Warm up the selected cutout model as soon as the tool opens, so the
  // (one-time) download is already done when the user picks a photo. Only
  // the selected method warms — never download 42 MB unprompted. The warmup
  // runs INSIDE the background worker: the old main-thread warmup froze
  // phones for seconds (model download + WASM compile on the UI thread).
  useEffect(() => {
    if (s !== 'remove-background') return;
    warmupBgMethod(removeMethod);
  }, [s, removeMethod]);
  // Maps the engine's stage/byte progress onto the status line + loading bar.
  const cutoutStage = (p: CutoutProgress, method: 'ai' | 'general' | 'fast') => {
    const isPerson = method === 'ai';
    const isFast = method === 'fast';
    if (p.stage === 'runtime') {
      setStatus(isPerson ? 'Loading person-segmentation engine…' : 'Loading AI engine (ONNX runtime)…');
      setCutoutProgress({ pct: null, detail: isPerson ? 'Person model ~2 MB · one-time download, stored on this device' : isFast ? 'Fast model 4.4 MB · one-time download, stored on this device' : 'Engine ~11 MB + model ~42 MB · one-time download, stored on this device' });
    } else if (p.stage === 'model') {
      setStatus(isFast ? `Downloading fast model… ${p.pct}%` : `Downloading AI model… ${p.pct}%`);
      setCutoutProgress({ pct: p.pct, detail: p.total > 0 ? `${formatBytes(p.loaded)} / ${formatBytes(p.total)} · one-time download, stored on this device` : 'Downloading AI model…' });
    } else {
      setStatus('Model ready — cutting out your photo…');
      setCutoutProgress({ pct: 100, detail: 'Running on your device — no upload' });
    }
  };
  const { busy, begin: beginJob, end: endJob } = useBusyJob();
  // Last produced file: rendered as a real Download button (a user gesture).
  // Auto-download from inside an async job is unreliable, so the button is
  // the primary path; the global DownloadBar is the fallback.
  const [dl, setDl] = useState<{ blob: Blob; name: string } | null>(null);
  const saveBlob = (blob: Blob, name: string) => { setDl({ blob, name }); downloadBlob(blob, name); };

  // Copy the current preview to the clipboard (backbencher has a Copy
  // image button next to Download; falls back to an error, never a lie).
  const copyPreview = async () => {
    if (!preview) return;
    try {
      const res = await fetch(preview);
      const blob = await res.blob();
      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob } as { [key: string]: Blob })]);
      setStatus('Image copied to the clipboard.');
    } catch {
      setError('Copying the image is not supported in this browser — download it instead.');
    }
  };
  // Manual eraser: Erase paints transparent, Restore paints the original
  // photo back. Opens after the AI cutout (touch-up) or before it
  // ("Erase manually first" — the edited image then feeds Run, or is
  // downloaded as-is). The original upload is the Restore source.
  const eraseOriginalRef = useRef<File | null>(null);
  const [eraseOpen, setEraseOpen] = useState(false);
  const [eraseBase, setEraseBase] = useState<{ image: Blob; restore: Blob | null; mode: 'post-ai' | 'manual' } | null>(null);
  const applyErase = (blob: Blob) => {
    const base = eraseBase;
    setEraseOpen(false);
    setEraseBase(null);
    if (!base) return;
    if (base.mode === 'manual') {
      const f0 = files[0];
      const edited = new File([blob], f0 ? `${stripExt(f0.name)}_edited.png` : 'edited.png', { type: 'image/png' });
      setFiles([edited]);
      setPreview(URL.createObjectURL(blob));
      setDl({ blob, name: edited.name });
      setStatus('Edited image loaded — press Run to remove the background with AI, or Download to save it as-is.');
    } else {
      setPreview(URL.createObjectURL(blob));
      setDl((d) => (d ? { blob, name: d.name } : { blob, name: `${stripExt(files[0]?.name || 'image')}_remove-background.png` }));
      setStatus('Touch-up applied — download the edited version below.');
    }
  };
  const saveBytes = (bytes: Uint8Array, name: string, mime?: string) => {
    setDl({ blob: new Blob([bytes], { type: mime || 'application/pdf' }), name });
    downloadBytes(bytes, name, mime);
  };

  const [comparePct, setComparePct] = useState(50);
  const [compareUrls, setCompareUrls] = useState<[string, string]>(['', '']);

  // QR / Barcode states
  const [qrInput, setQrInput] = useState(s === 'wifi-qr' ? 'WIFI:T:WPA;S:MyNetwork;P:SecretPass;;' : s === 'vcard-qr' ? 'BEGIN:VCARD\nVERSION:3.0\nN:Doe;Jane\nEMAIL:jane@example.com\nEND:VCARD' : 'https://zeropdf.pages.dev');
  const [barcodeVal, setBarcodeVal] = useState(s === 'ean-barcode' ? '4006381333931' : s === 'upc-barcode' ? '036000291452' : 'ZEROPDF-2026');

  useEffect(() => {
    if (s !== 'image-compare' || files.length < 2) { setCompareUrls(['', '']); return; }
    const u0 = URL.createObjectURL(files[0]);
    const u1 = URL.createObjectURL(files[1]);
    setCompareUrls([u0, u1]);
    return () => { URL.revokeObjectURL(u0); URL.revokeObjectURL(u1); };
  }, [s, files]);

  // QR generator — rebuilt top-level on qr-code-styling (TOP TO-DO #2).
  if (s === 'qr-generator') {
    return <QrGenerator />;
  }

  // WiFi QR / vCard QR — two-column shell (input left, result right).
  if (s === 'wifi-qr' || s === 'vcard-qr') {
    return (
      <div className="grid items-start gap-4 text-xs lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Input</div>
          <textarea rows={4} value={qrInput} onChange={(e) => setQrInput(e.target.value)} className="input-field font-mono" />
          <button type="button" className="btn-primary w-full" onClick={async () => setPreview(await QRCode.toDataURL(qrInput || 'ZeroPDF', { width: 512, margin: 2 }))}>Generate QR Code</button>
          {preview && <button type="button" className="btn-secondary w-full" onClick={() => { const a = document.createElement('a'); a.href = preview; a.download = `${s}.png`; a.click(); fetch(preview).then((r) => r.blob()).then((b) => announceDownload(b, `${s}.png`)).catch(() => {}); }}>Download PNG</button>}
        </div>
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Result</div>
          {preview ? (
            <img src={preview} alt="QR Code" className="h-56 w-56 rounded-xl border bg-white p-2" />
          ) : (
            <div className="flex min-h-[120px] items-center justify-center rounded-xl border-2 border-dashed border-neutral-200 dark:border-neutral-700 px-4 py-8 text-center text-neutral-500 dark:text-neutral-400">Enter the content and press Generate — the QR code appears here.</div>
          )}
        </div>
      </div>
    );
  }

  // Barcode / EAN / UPC generator (Code-39/bars canvas)
  if (s.includes('barcode')) {
    const drawBarcode = () => {
      const c = document.createElement('canvas');
      c.width = 520; c.height = 180;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#000000';
      let x = 28;
      for (const ch of barcodeVal) {
        const code = ch.charCodeAt(0);
        for (let b = 0; b < 7; b++) {
          const w = ((code >> b) & 1) ? 4 : 2;
          if (b % 2 === 0) ctx.fillRect(x, 20, w, 115);
          x += w + 1;
        }
        x += 3;
      }
      ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center';
      ctx.fillText(barcodeVal, c.width / 2, 160);
      setPreview(c.toDataURL('image/png'));
    };
    return (
      <div className="grid items-start gap-4 text-xs lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Input</div>
          <input value={barcodeVal} onChange={(e) => setBarcodeVal(e.target.value)} className="input-field font-mono" />
          <button type="button" className="btn-primary w-full" onClick={drawBarcode}>Generate Barcode</button>
          {preview && <button type="button" className="btn-secondary w-full" onClick={() => { const a = document.createElement('a'); a.href = preview; a.download = `${s}.png`; a.click(); fetch(preview).then((r) => r.blob()).then((b) => announceDownload(b, `${s}.png`)).catch(() => {}); }}>Download PNG</button>}
        </div>
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Result</div>
          {preview ? (
            <img src={preview} alt="Barcode" className="rounded-xl border bg-white p-2 max-w-md" />
          ) : (
            <div className="flex min-h-[120px] items-center justify-center rounded-xl border-2 border-dashed border-neutral-200 dark:border-neutral-700 px-4 py-8 text-center text-neutral-500 dark:text-neutral-400">Enter the value and press Generate — the barcode appears here.</div>
          )}
        </div>
      </div>
    );
  }

  // Placeholder image / Code-to-Image (no upload required)
  if (s === 'placeholder-image' || s === 'code-to-image') {
    const generate = () => {
      const c = document.createElement('canvas');
      c.width = Math.max(200, width || 800);
      c.height = Math.max(120, height || 450);
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, c.width, c.height);
      if (s === 'code-to-image') {
        ctx.fillStyle = '#1e1e1e';
        ctx.fillRect(36, 36, c.width - 72, c.height - 72);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '18px monospace';
        textOverlay.split('\n').forEach((ln, idx) => ctx.fillText(ln, 58, 86 + idx * 26));
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 36px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(`${c.width} × ${c.height}`, c.width / 2, c.height / 2 + 12);
      }
      setPreview(c.toDataURL('image/png'));
      c.toBlob((b) => b && saveBlob(b, `${s}.png`), 'image/png');
    };
    return (
      <div className="grid items-start gap-4 text-xs lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Settings</div>
          <label className="block space-y-1"><span className="font-medium">Width</span><input type="number" value={width || 800} onChange={(e) => setWidth(Number(e.target.value))} placeholder="Width" className="input-field" /></label>
          <label className="block space-y-1"><span className="font-medium">Height</span><input type="number" value={height || 450} onChange={(e) => setHeight(Number(e.target.value))} placeholder="Height" className="input-field" /></label>
          <label className="block space-y-1"><span className="font-medium">Background</span><input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-9 w-full rounded border" /></label>
          {s === 'code-to-image' && <textarea rows={5} value={textOverlay} onChange={(e) => setTextOverlay(e.target.value)} className="input-field font-mono" />}
          <button type="button" className="btn-primary w-full" onClick={generate}>Generate &amp; Download PNG</button>
        </div>
        <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Result</div>
          {preview ? (
            <img src={preview} alt="Generated" className="max-h-80 rounded-xl border" />
          ) : (
            <div className="flex min-h-[120px] items-center justify-center rounded-xl border-2 border-dashed border-neutral-200 dark:border-neutral-700 px-4 py-8 text-center text-neutral-500 dark:text-neutral-400">Set the size and press Generate — the image appears here.</div>
          )}
        </div>
      </div>
    );
  }

  const isMulti = s.startsWith('batch-') || s.includes('stitch') || s === 'image-combine' || s === 'contact-sheet' || s === 'sprite-sheet-generator' || s === 'image-compare';

  const run = async () => {
    if (!files.length) return;
    await beginJob();
    setError('');
    setStatus('');
    setCutoutProgress(null);
    try {
      const f0 = files[0];
      const base = stripExt(f0.name);

      if (s === 'color-extractor' || s === 'image-palette') {
        setPalette(await extractPalette(f0, 8));
        setStatus('Extracted dominant color palette.');
      } else if (s === 'image-to-base64') {
        const reader = new FileReader();
        reader.onload = () => { setMetaText(String(reader.result || '')); setStatus('Encoded Base64 Data URI.'); };
        reader.readAsDataURL(f0);
      } else if (s === 'image-dimensions' || s === 'image-metadata' || s === 'exif-viewer' || s === 'image-viewer') {
        const img = await fileToImage(f0);
        setPreview(URL.createObjectURL(f0));
        setMetaText(`Filename: ${f0.name}\nMIME: ${f0.type || 'unknown'}\nSize: ${formatBytes(f0.size)}\nDimensions: ${img.naturalWidth} × ${img.naturalHeight} px\nAspect Ratio: ${(img.naturalWidth / Math.max(1, img.naturalHeight)).toFixed(3)}\nLast Modified: ${new Date(f0.lastModified).toISOString()}`);
        setStatus('Inspected image locally.');
      } else if (s === 'image-to-ascii') {
        const img = await fileToImage(f0);
        const w = 80;
        const h = Math.max(20, Math.round((img.naturalHeight / img.naturalWidth) * w * 0.5));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d')!; ctx.drawImage(img, 0, 0, w, h);
        const d = ctx.getImageData(0, 0, w, h).data;
        const ramp = '@%#*+=-:. ';
        let out = '';
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const lum = (0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2]) / 255;
            out += ramp[Math.min(ramp.length - 1, Math.floor(lum * ramp.length))];
          }
          out += '\n';
        }
        setAsciiOut(out);
        setStatus('Converted image to ASCII art.');
      } else if (s === 'favicon-generator' || s === 'app-icon-generator' || s === 'image-to-ico') {
        const zip = new JSZip();
        for (const sz of [16, 32, 48, 64, 180, 192, 512]) {
          const r = await processImageCanvas(f0, { format: 'image/png', width: sz, height: sz });
          zip.file(`icon-${sz}x${sz}.png`, r.blob);
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        saveBlob(blob, `${base}_icons.zip`);
        setStatus(`Generated 7 icon sizes in ZIP (${formatBytes(blob.size)}).`);
      } else if (s.includes('stitch') || s === 'image-combine' || s === 'contact-sheet' || s === 'sprite-sheet-generator') {
        const imgs = await Promise.all(files.map(fileToImage));
        const vertical = s.includes('vertical');
        const totalW = vertical ? Math.max(...imgs.map((i) => i.naturalWidth)) : imgs.reduce((a, i) => a + i.naturalWidth, 0);
        const totalH = vertical ? imgs.reduce((a, i) => a + i.naturalHeight, 0) : Math.max(...imgs.map((i) => i.naturalHeight));
        const c = document.createElement('canvas'); c.width = totalW; c.height = totalH;
        const ctx = c.getContext('2d')!;
        let ox = 0, oy = 0;
        for (const im of imgs) {
          ctx.drawImage(im, ox, oy);
          if (vertical) oy += im.naturalHeight; else ox += im.naturalWidth;
        }
        setPreview(c.toDataURL('image/png'));
        c.toBlob((b) => b && saveBlob(b, `${base}_combined.png`), 'image/png');
        setStatus(`Combined ${imgs.length} images (${totalW}×${totalH}).`);
      } else if (s.includes('mockup') || s.includes('window-frame') || s === 'screenshot-studio') {
        const img = await fileToImage(f0);
        const pad = 56, bar = 36;
        const c = document.createElement('canvas'); c.width = img.naturalWidth + pad * 2; c.height = img.naturalHeight + pad * 2 + bar;
        const ctx = c.getContext('2d')!;
        const g = ctx.createLinearGradient(0, 0, c.width, c.height); g.addColorStop(0, '#0f172a'); g.addColorStop(1, '#312e81');
        ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = '#171717'; ctx.fillRect(pad, pad, img.naturalWidth, bar);
        ['#ef4444', '#f59e0b', '#22c55e'].forEach((col, i) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(pad + 18 + i * 18, pad + 18, 5, 0, Math.PI * 2); ctx.fill(); });
        ctx.drawImage(img, pad, pad + bar);
        setPreview(c.toDataURL('image/png'));
        c.toBlob((b) => b && saveBlob(b, `${base}_mockup.png`), 'image/png');
        setStatus('Exported framed mockup PNG.');
      } else if (s === 'circle-crop' || s === 'rounded-corners' || s === 'image-border' || s === 'meme-generator' || s === 'add-caption' || s === 'add-text-to-image') {
        const img = await fileToImage(f0);
        const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
        const ctx = c.getContext('2d')!;
        if (s === 'circle-crop') {
          const r = Math.min(c.width, c.height) / 2;
          ctx.beginPath(); ctx.arc(c.width / 2, c.height / 2, r, 0, Math.PI * 2); ctx.clip();
        }
        ctx.drawImage(img, 0, 0);
        if (s === 'image-border') {
          ctx.strokeStyle = bgColor; ctx.lineWidth = Math.max(16, Math.round(c.width * 0.04)); ctx.strokeRect(0, 0, c.width, c.height);
        }
        if (s === 'meme-generator' || s === 'add-caption' || s === 'add-text-to-image') {
          ctx.font = `900 ${Math.max(24, Math.round(c.width / 14))}px Impact, system-ui, sans-serif`;
          ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#000000'; ctx.lineWidth = 4; ctx.textAlign = 'center';
          ctx.strokeText(textOverlay, c.width / 2, 56); ctx.fillText(textOverlay, c.width / 2, 56);
          if (s === 'meme-generator') { ctx.strokeText(bottomText, c.width / 2, c.height - 24); ctx.fillText(bottomText, c.width / 2, c.height - 24); }
        }
        setPreview(c.toDataURL('image/png'));
        c.toBlob((b) => b && saveBlob(b, `${base}_${s}.png`), 'image/png');
        setStatus(`Applied ${tool.name} cleanly.`);
      } else if (s.startsWith('batch-') && files.length > 1) {
        const zip = new JSZip();
        for (const f of files) {
          const r = await processImageCanvas(f, { format, quality, width: width || undefined, height: height || undefined, rotate, flipH });
          zip.file(`${stripExt(f.name)}.${format.split('/')[1]}`, r.blob);
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        saveBlob(blob, `batch_${files.length}_images.zip`);
        setStatus(`Batch processed ${files.length} images (${formatBytes(blob.size)}).`);
      } else {
        const isRemoveBg = s.includes('remove-background') || s.includes('remove-white') || s === 'green-screen-remover' || s === 'signature-extractor';
        // AI cutout for real photos: segmentation understands the subject,
        // so a busy background is no problem. A decode error stops here —
        // the colour fallback would fail on the same file. A model-load
        // failure (e.g. a very slow connection) falls back to colour.
        const isDecodeError = (msg: string) =>
          /Failed to decode|Could not identify|JPEG XL|HEIC decoder/i.test(msg);
        if (isRemoveBg && s === 'remove-background' && (removeMethod === 'ai' || removeMethod === 'general' || removeMethod === 'fast')) {
          const runMainThread = () => removeMethod === 'ai'
            ? removePersonBackground(f0, (p) => cutoutStage(p, 'ai'))
            : removeMethod === 'fast'
            ? removeFastBackground(f0, (p) => cutoutStage(p, 'fast'))
            : removeGeneralBackground(f0, (p) => cutoutStage(p, 'general'));
          try {
            // Worker first: model download, WASM compile and inference all
            // happen off the main thread, so the page never freezes (the
            // old main-thread run froze phones for seconds on select/run).
            // Falls back to the main-thread functions when the worker is
            // unavailable or the method fails there — the main-thread path
            // also converts HEIC first, which the worker cannot decode.
            let r;
            if (isBgWorkerAvailable()) {
              try {
                r = await cutoutInWorker(f0, removeMethod, (p) => cutoutStage(p, removeMethod));
              } catch (werr) {
                setStatus(`Background worker could not run (${(werr as Error).message}) — retrying on the main thread…`);
                r = await runMainThread();
              }
            } else {
              r = await runMainThread();
            }
            setCutoutProgress(null);
            checkModelCache().then(setModelCached);
            setPreview(r.dataUrl);
            saveBlob(r.blob, `${base}_${s}.png`);
            if (!eraseOriginalRef.current) eraseOriginalRef.current = f0;
            setEraseBase({ image: r.blob, restore: eraseOriginalRef.current, mode: 'post-ai' });
            setEraseOpen(true);
            setStatus(`${removeMethod === 'ai' ? 'Person' : removeMethod === 'fast' ? 'Subject (fast)' : 'Subject'} cut out with AI (${(r.removed * 100).toFixed(1)}% of pixels transparent). ${formatBytes(f0.size)} → ${formatBytes(r.blob.size)} (${r.width}×${r.height}). Touch up the result with the eraser below.`);
            return;
          } catch (e) {
            const msg = (e as Error).message;
            if (isDecodeError(msg)) {
              setError(msg);
              return;
            }
            setStatus(msg === 'NO_PERSON'
              ? 'No person detected — using color removal instead…'
              : `AI cutout could not load (${msg}) — using color removal instead…`);
          }
        }
        let targetRGB: [number, number, number] | undefined;
        if (isRemoveBg) {
          if (s === 'green-screen-remover') targetRGB = [0, 255, 0];
          else if (bgMode === 'white') targetRGB = [255, 255, 255];
          else if (bgMode === 'custom') {
            const hex = bgCustom.replace('#', '');
            targetRGB = [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
          } else targetRGB = await sampleCornerColor(f0);
        }
        const res = await processImageCanvas(f0, {
          format: s === 'exif-remover' || s === 'remove-metadata' ? 'image/jpeg' : format,
          quality,
          width: width || undefined,
          height: height || undefined,
          rotate,
          flipH,
          filter: filter !== 'none' ? filter : undefined,
          watermark: s === 'image-watermark' ? textOverlay : undefined,
          removeBg: isRemoveBg ? { tolerance, targetRGB } : undefined,
        });
        setPreview(res.dataUrl);
        saveBlob(res.blob, `${base}_${s}.${res.blob.type.split('/')[1] || 'png'}`);
        if (isRemoveBg && res.removed !== undefined) {
          const pct = (res.removed * 100).toFixed(1);
          setStatus(res.removed < 0.01
            ? `Only ${pct}% of pixels removed — no solid background detected. Raise Tolerance or pick the background color. (${formatBytes(f0.size)} → ${formatBytes(res.blob.size)})`
            : `Background removed (${pct}% of pixels transparent). ${formatBytes(f0.size)} → ${formatBytes(res.blob.size)} (${res.width}×${res.height}).`);
        } else {
          setStatus(`Done! ${formatBytes(f0.size)} → ${formatBytes(res.blob.size)} (${res.width}×${res.height}).`);
        }
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      endJob();
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <DropZone multiple={isMulti} accept="image/*" files={files} onFiles={(fs) => { setFiles(fs); if (fs[0]) eraseOriginalRef.current = fs[0]; }} label={isMulti ? 'Drop multiple images here' : 'Drop an image here or click to browse'} />

      {s === 'image-compare' && compareUrls[0] && compareUrls[1] && (
        <div className="space-y-2">
          <input type="range" min={0} max={100} value={comparePct} onChange={(e) => setComparePct(Number(e.target.value))} className="w-full" />
          <div className="relative overflow-hidden rounded-xl border">
            <img src={compareUrls[0]} alt="Before" className="w-full max-h-96 object-contain" />
            <div style={{ width: `${comparePct}%` }} className="absolute inset-y-0 left-0 overflow-hidden border-r-2 border-black">
              <img src={compareUrls[1]} alt="After" className="h-full max-w-none object-contain" />
            </div>
          </div>
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* LEFT — settings panel (backbencher: ~320px, grouped controls). */}
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 space-y-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">Settings</div>
          <div className="space-y-3">
        <select value={format} onChange={(e) => setFormat(e.target.value as typeof format)} className="input-field">
          <option value="image/webp">WebP</option>
          <option value="image/jpeg">JPEG</option>
          <option value="image/png">PNG</option>
        </select>
        <input type="number" value={width} onChange={(e) => setWidth(Number(e.target.value))} placeholder="Width px (0=keep)" className="input-field" />
        <input type="number" value={height} onChange={(e) => setHeight(Number(e.target.value))} placeholder="Height px (0=keep)" className="input-field" />
        <label>Quality {Math.round(quality * 100)}%<input type="range" min={0.1} max={1} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full" /></label>
        <select value={rotate} onChange={(e) => setRotate(Number(e.target.value))} className="input-field">
          <option value={0}>Rotate 0°</option><option value={90}>90°</option><option value={180}>180°</option><option value={270}>270°</option>
        </select>
        <label className="flex items-center gap-2"><input type="checkbox" checked={flipH} onChange={(e) => setFlipH(e.target.checked)} /> Flip Horizontal</label>
        {(s.includes('meme') || s.includes('caption') || s.includes('text-to-image') || s.includes('watermark')) && (
          <input value={textOverlay} onChange={(e) => setTextOverlay(e.target.value)} placeholder="Text overlay" className="input-field" />
        )}
        {s === 'meme-generator' && <input value={bottomText} onChange={(e) => setBottomText(e.target.value)} placeholder="Bottom text" className="input-field" />}
        {s === 'remove-background' && (
          <label>Method
            <select value={removeMethod} onChange={(e) => setRemoveMethod(e.target.value as typeof removeMethod)} className="input-field mt-1">
              <option value="fast">AI fast cutout — most photos, ~1 second (4 MB model, once)</option>
              <option value="ai">AI person cutout — real photos, fastest (~2 MB once)</option>
              <option value="general">AI general cutout — any object, best edges (~42 MB model + ~11 MB engine, once)</option>
              <option value="color">Solid color — logos, products, green screen</option>
            </select>
            {removeMethod !== 'color' && (
              <span className="mt-1 block text-[11px] text-neutral-500">
                {(removeMethod === 'ai' ? modelCached.person : removeMethod === 'fast' ? modelCached.fast : modelCached.general)
                  ? '✓ Model stored on this device — no download, runs instantly.'
                  : 'First run downloads once, then stored permanently on this device (only cleared if you clear site data).'}
              </span>
            )}
          </label>
        )}
        {(s.includes('remove-') || s.includes('green-screen') || s.includes('signature')) && !(s === 'remove-background' && removeMethod !== 'color') && (
          <label>Tolerance ({tolerance})<input type="range" min={5} max={120} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full" /></label>
        )}
        {(s.includes('remove-background') || s.includes('remove-white') || s.includes('signature')) && !(s === 'remove-background' && removeMethod !== 'color') && (
          <label>Background
            <select value={bgMode} onChange={(e) => setBgMode(e.target.value as typeof bgMode)} className="input-field mt-1">
              <option value="auto">Auto — detect from corners</option>
              <option value="white">White</option>
              <option value="green">Green screen</option>
              <option value="custom">Pick a color…</option>
            </select>
          </label>
        )}
        {bgMode === 'custom' && (s.includes('remove-background') || s.includes('remove-white') || s.includes('signature')) && !(s === 'remove-background' && removeMethod !== 'color') && (
          <label>Background color <input type="color" value={bgCustom} onChange={(e) => setBgCustom(e.target.value)} className="h-9 w-full rounded border mt-1" /></label>
        )}
          </div>
          {s !== 'image-compare' && (
            <div className="space-y-2 border-t border-neutral-200 dark:border-neutral-800 pt-4">
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">Export</div>
              <button type="button" disabled={!files.length || busy} onClick={run} className="btn-primary w-full">{busy ? 'Working…' : `Run ${tool.name}`}</button>
              {s === 'remove-background' && files.length > 0 && !busy && (
                <button type="button" className="btn-secondary w-full" onClick={() => { eraseOriginalRef.current = files[0]; setEraseBase({ image: files[0], restore: files[0], mode: 'manual' }); setEraseOpen(true); }}>Erase manually first</button>
              )}
              {status && <p className="text-emerald-600">{status}</p>}
              {error && <p className="text-red-600">{error}</p>}
              {dl && (
                <>
                  <div className="truncate font-mono text-[11px] text-neutral-500 dark:text-neutral-400" title={dl.name}>{dl.name}</div>
                  <button type="button" className="btn-primary w-full" onClick={() => downloadBlob(dl.blob, dl.name)}>
                    Download
                  </button>
                </>
              )}
              {preview && (
                <button type="button" className="btn-secondary w-full" onClick={copyPreview}>Copy image</button>
              )}
            </div>
          )}
        </div>

        {/* RIGHT — preview card (backbencher: checkerboard, live result). */}
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-neutral-500">Preview</div>
            {preview && <span className="rounded-full border px-2 py-0.5 text-[10px] font-mono text-neutral-500">Result</span>}
          </div>
          {busy && <LoadingState status={status || 'Working…'} progress={cutoutProgress?.pct ?? null} detail={cutoutProgress?.detail} variant="image" />}
          {preview ? (
            <img src={preview} alt="Result preview" className="checkerboard max-h-[480px] w-full rounded-xl border object-contain" />
          ) : (
            <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 px-4 text-center text-neutral-400">
              Upload an image and press Run — the preview appears here.
            </div>
          )}
      {s === 'remove-background' && dl && !eraseOpen && (
        <button type="button" className="btn-secondary" onClick={() => { setEraseBase({ image: dl.blob, restore: eraseOriginalRef.current, mode: 'post-ai' }); setEraseOpen(true); }}>Touch up manually (erase / restore)</button>
      )}
      {s === 'remove-background' && eraseOpen && eraseBase && (
        <ManualErase image={eraseBase.image} restoreImage={eraseBase.restore} onApply={applyErase} onCancel={() => { setEraseOpen(false); setEraseBase(null); }} />
      )}
      {metaText && <pre className="max-h-60 overflow-auto rounded-xl border p-3 font-mono whitespace-pre-wrap break-all">{metaText}</pre>}
      {asciiOut && <pre className="max-h-80 overflow-auto rounded-xl border p-3 font-mono text-[8px] leading-none">{asciiOut}</pre>}
      {palette.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {palette.map((hex) => (
            <button key={hex} type="button" onClick={() => navigator.clipboard.writeText(hex)} className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 font-mono">
              <span className="h-4 w-4 rounded" style={{ backgroundColor: hex }} /> {hex}
            </button>
          ))}
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
