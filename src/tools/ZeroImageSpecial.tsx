// Special image tools that don't fit the generic converter shell:
// video-to-gif (real video -> animated GIF), background-generator (14 real
// generator types), webcam-photo (getUserMedia capture), text-favicon
// (letter/emoji favicon pack). Each is self-contained with its own UI.
import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { ToolDef } from '../data/tools';
import { downloadBlob, downloadBytes, formatBytes } from '../lib/sanitize';
import { encodeGif, encodeIco } from '../lib/imageEngine';
import { CaptionOverlay, CaptionControls, CaptionDragChip, burnCaptionIntoBlob, drawCaptionOnCanvas, preloadCaptionDrawing, captionHasContent, defaultCaption, type CaptionState } from '../components/CaptionOverlay';

// ---------- video-to-gif ----------
export function VideoToGif({ tool }: { tool: ToolDef }) {
  const [file, setFile] = useState<File | null>(null);
  const [start, setStart] = useState(0);
  const [length, setLength] = useState(4);
  const [fps, setFps] = useState(12);
  const [width, setWidth] = useState(480);
  const [colors, setColors] = useState(256);
  const [loop, setLoop] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const make = async () => {
    if (!file) return;
    setBusy(true); setError(''); setStatus('Reading video…');
    try {
      const url = URL.createObjectURL(file);
      const v = document.createElement('video');
      v.src = url; v.muted = true; v.playsInline = true;
      await new Promise<void>((res, rej) => { v.onloadedmetadata = () => res(); v.onerror = () => rej(new Error('Could not read this video file.')); });
      const dur = v.duration || 0;
      const s0 = Math.max(0, Math.min(start, Math.max(0, dur - 0.1)));
      const len = Math.max(0.5, Math.min(length, dur - s0 || length));
      const frames: { data: Uint8ClampedArray; width: number; height: number; delay: number }[] = [];
      const w = Math.max(64, Math.min(800, width));
      const h = Math.max(1, Math.round((v.videoHeight / Math.max(1, v.videoWidth)) * w));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d')!;
      const count = Math.max(1, Math.round(len * fps));
      const delay = Math.round(1000 / fps);
      for (let i = 0; i < count; i++) {
        const t = s0 + (i / count) * len;
        v.currentTime = Math.min(t, dur - 0.05);
        await new Promise<void>((res) => { v.onseeked = () => res(); });
        ctx.drawImage(v, 0, 0, w, h);
        frames.push({ data: ctx.getImageData(0, 0, w, h).data, width: w, height: h, delay });
        setStatus(`Capturing frame ${i + 1} / ${count}…`);
      }
      URL.revokeObjectURL(url);
      const bytes = encodeGif(frames, { loop, colors: colors as 64 | 128 | 256 });
      const blob = new Blob([bytes], { type: 'image/gif' });
      setPreview(URL.createObjectURL(blob));
      downloadBytes(bytes, `${file.name.replace(/\.[^.]+$/, '')}_clip.gif`, 'image/gif');
      setStatus(`GIF made: ${frames.length} frames, ${w}×${h}, ${formatBytes(blob.size)}.`);
    } catch (e) {
      setError((e as Error).message);
    } finally { setBusy(false); }
  };

  return (
    <div className="grid items-start gap-4 text-xs lg:grid-cols-[320px_minmax(0,1fr)]">
      <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Settings</div>
        <input type="file" accept="video/*" onChange={(e) => { setFile(e.target.files?.[0] || null); setPreview(''); setStatus(''); }} className="input-field" />
        {file && <p className="font-mono text-neutral-500">{file.name} · {formatBytes(file.size)}</p>}
        <label>Start (s)<input type="number" min={0} step={0.5} value={start} onChange={(e) => setStart(Number(e.target.value))} className="input-field" /></label>
        <label>Length (s)<input type="number" min={0.5} max={30} step={0.5} value={length} onChange={(e) => setLength(Number(e.target.value))} className="input-field" /></label>
        <label>Frame rate — {fps} fps<input type="range" min={5} max={24} value={fps} onChange={(e) => setFps(Number(e.target.value))} className="w-full" /></label>
        <label>Width — {width}px<input type="range" min={160} max={800} step={20} value={width} onChange={(e) => setWidth(Number(e.target.value))} className="w-full" /></label>
        <label>Colours
          <select value={colors} onChange={(e) => setColors(Number(e.target.value))} className="input-field">
            <option value={256}>256 (best)</option><option value={128}>128</option><option value={64}>64 (smallest)</option>
          </select>
        </label>
        <label>Loop
          <select value={loop} onChange={(e) => setLoop(Number(e.target.value))} className="input-field">
            <option value={0}>Loop forever</option><option value={1}>Play once</option><option value={3}>Repeat 3×</option>
          </select>
        </label>
        <button type="button" disabled={!file || busy} onClick={make} className="btn-primary w-full">{busy ? 'Working…' : 'Make GIF'}</button>
        {status && <p className="text-emerald-600">{status}</p>}
        {error && <p className="text-red-600">{error}</p>}
      </div>
      <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Result</div>
        {preview ? <img src={preview} alt="GIF preview" className="checkerboard max-h-[480px] rounded-xl border object-contain" /> : (
          <div className="flex min-h-[120px] items-center justify-center rounded-xl border-2 border-dashed border-neutral-200 px-4 py-8 text-center text-neutral-500">Pick a video and press Make GIF — the animated GIF appears here.</div>
        )}
        <video ref={videoRef} className="hidden" />
      </div>
    </div>
  );
}

// ---------- background-generator ----------
const BG_TYPES = ['Solid', 'Linear gradient', 'Radial gradient', 'Mesh gradient', 'Noise / grain', 'Dots', 'Grid', 'Stripes', 'Diagonal lines', 'Checkerboard', 'Waves', 'Zigzag', 'Triangles', 'Circles'] as const;
const BG_SIZES: Record<string, [number, number]> = {
  'Desktop 1920×1080': [1920, 1080], '4K 3840×2160': [3840, 2160], 'Phone 1080×1920': [1080, 1920],
  'Square 1080×1080': [1080, 1080], 'Tile 512×512': [512, 512], 'Banner 1500×500': [1500, 500],
};

export function BackgroundGenerator() {
  const [type, setType] = useState<(typeof BG_TYPES)[number]>('Mesh gradient');
  const [colors, setColors] = useState(['#2563eb', '#7c3aed', '#ec4899', '#f59e0b']);
  const [size, setSize] = useState('Desktop 1920×1080');
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  // Caption / signature overlay (user order 2026-12-05): OFF by default.
  // Drawn onto the generated canvas before preview + download, so the two
  // always match; render() builds a fresh canvas each time, so toggling the
  // overlay and pressing Generate again re-renders cleanly.
  const [caption, setCaption] = useState<CaptionState>(defaultCaption());

  const render = (w: number, h: number): HTMLCanvasElement => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    const [c1, c2, c3, c4] = colors;
    const rnd = (seed: number) => { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
    if (type === 'Solid') { ctx.fillStyle = c1; ctx.fillRect(0, 0, w, h); }
    else if (type === 'Linear gradient') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, c1); g.addColorStop(0.5, c2); g.addColorStop(1, c3);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    } else if (type === 'Radial gradient') {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) / 1.4);
      g.addColorStop(0, c1); g.addColorStop(0.6, c2); g.addColorStop(1, c3);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    } else if (type === 'Mesh gradient') {
      ctx.fillStyle = c1; ctx.fillRect(0, 0, w, h);
      const blobs: [string, number, number, number][] = [[c2, 0.2, 0.25, 0.45], [c3, 0.8, 0.2, 0.4], [c4, 0.7, 0.8, 0.5], [c2, 0.15, 0.85, 0.42]];
      for (const [col, fx, fy, fr] of blobs) {
        const g = ctx.createRadialGradient(w * fx, h * fy, 0, w * fx, h * fy, Math.max(w, h) * fr);
        g.addColorStop(0, col); g.addColorStop(1, col + '00');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      }
    } else if (type === 'Noise / grain') {
      ctx.fillStyle = c1; ctx.fillRect(0, 0, w, h);
      const r = rnd(7);
      const img = ctx.getImageData(0, 0, w, h);
      for (let i = 0; i < img.data.length; i += 4) { const n = (r() - 0.5) * 70; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
      ctx.putImageData(img, 0, 0);
    } else if (type === 'Dots' || type === 'Grid' || type === 'Stripes' || type === 'Diagonal lines' || type === 'Checkerboard') {
      ctx.fillStyle = c1; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = c2; ctx.strokeStyle = c2;
      const step = 48;
      if (type === 'Dots') {
        for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) { ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill(); }
      } else if (type === 'Grid') {
        ctx.lineWidth = 2;
        for (let x = 0; x <= w; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
        for (let y = 0; y <= h; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      } else if (type === 'Stripes') {
        for (let x = 0; x < w; x += step * 2) ctx.fillRect(x, 0, step, h);
      } else if (type === 'Diagonal lines') {
        ctx.lineWidth = 6;
        for (let d = -h; d < w; d += step) { ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d + h, h); ctx.stroke(); }
      } else {
        const s2 = 64;
        for (let y = 0; y < h; y += s2) for (let x = 0; x < w; x += s2) if (((x / s2) + (y / s2)) % 2 === 0) ctx.fillRect(x, y, s2, s2);
      }
    } else if (type === 'Waves' || type === 'Zigzag') {
      ctx.fillStyle = c1; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = c2; ctx.lineWidth = 10;
      for (let row = 0; row < 8; row++) {
        const y0 = (h / 8) * row + h / 16;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const y = type === 'Waves' ? y0 + Math.sin((x / w) * Math.PI * 4) * 22 : y0 + ((Math.floor(x / 60) % 2 === 0) ? -18 : 18);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else if (type === 'Triangles' || type === 'Circles') {
      ctx.fillStyle = c1; ctx.fillRect(0, 0, w, h);
      const r = rnd(42);
      const cols = [c2, c3, c4];
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = cols[i % 3];
        const x = r() * w, y = r() * h, s2 = 20 + r() * 90;
        if (type === 'Triangles') {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s2, y); ctx.lineTo(x + s2 / 2, y - s2 * 0.9); ctx.closePath(); ctx.fill();
        } else {
          ctx.beginPath(); ctx.arc(x, y, s2 / 2, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    return c;
  };

  const generate = async (download: boolean) => {
    setBusy(true);
    const [w, h] = BG_SIZES[size];
    const c = render(w, h);
    await preloadCaptionDrawing(caption);
    drawCaptionOnCanvas(c.getContext('2d')!, caption, w, h);
    setPreview(c.toDataURL('image/png'));
    if (download) c.toBlob((b) => b && downloadBlob(b, `background-${w}x${h}.png`), 'image/png');
    setBusy(false);
  };

  return (
    <div className="grid items-start gap-4 text-xs lg:grid-cols-[320px_minmax(0,1fr)]">
      <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Settings</div>
        <label>Type
          <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="input-field">
            {BG_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label>Size
          <select value={size} onChange={(e) => setSize(e.target.value)} className="input-field">
            {Object.keys(BG_SIZES).map((k) => <option key={k}>{k}</option>)}
          </select>
        </label>
        <div className="space-y-2">
          {colors.map((col, i) => (
            <label key={i} className="flex items-center gap-2">Colour {i + 1}
              <input type="color" value={col} onChange={(e) => setColors(colors.map((c, j) => (j === i ? e.target.value : c)))} className="h-9 flex-1 rounded border" />
              <span className="font-mono">{col}</span>
            </label>
          ))}
        </div>
        <button type="button" onClick={() => generate(false)} className="btn-primary w-full">Generate preview</button>
        <button type="button" disabled={busy} onClick={() => generate(true)} className="btn-secondary w-full">Download PNG</button>
        {preview && <CaptionControls caption={caption} onChange={setCaption} />}
      </div>
      <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Result</div>
        {preview ? <CaptionOverlay src={preview} alt="Background" caption={caption} onChange={setCaption} className="relative block w-full max-w-full rounded-xl border overflow-hidden" /> : (
          <div className="flex min-h-[120px] items-center justify-center rounded-xl border-2 border-dashed border-neutral-200 px-4 py-8 text-center text-neutral-500">Pick a type and press Generate — the background appears here.</div>
        )}
      </div>
    </div>
  );
}

// ---------- webcam-photo ----------
export function WebcamPhoto() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoWrapRef = useRef<HTMLDivElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [shot, setShot] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // Caption / signature overlay (user order 2026-12-05): OFF by default.
  // Burned into the capture at Capture time; the shot can be re-downloaded
  // with the current caption position via the Download button below.
  const [caption, setCaption] = useState<CaptionState>(defaultCaption());

  const cameraOwnerRef = useRef<MediaStream | null>(null);
  const cameraRequestRef = useRef<{ cancelled: boolean } | null>(null);
  const cameraMountedRef = useRef(false);
  const [cancellingCamera, setCancellingCamera] = useState(false);

  const stopCameraTracks = (owned: MediaStream) => {
    // One failed track stop must not prevent stopping the other tracks.
    try { for (const track of owned.getTracks()) { try { track.stop(); } catch { /* continue */ } } } catch { /* no available tracks */ }
  };
  const releaseCameraOwner = () => {
    const owned = cameraOwnerRef.current;
    cameraOwnerRef.current = null;
    if (!owned) return;
    const video = videoRef.current;
    try { if (video?.srcObject === owned) video.srcObject = null; } catch { /* still stop tracks */ }
    stopCameraTracks(owned);
  };
  useEffect(() => {
    cameraMountedRef.current = true;
    return () => {
      cameraMountedRef.current = false;
      const request = cameraRequestRef.current;
      if (request) request.cancelled = true;
      cameraRequestRef.current = null;
      releaseCameraOwner();
    };
  }, []);

  const attachCameraOwner = (owned: MediaStream | null) => {
    if (!owned || !cameraMountedRef.current || cameraOwnerRef.current !== owned) return;
    const video = videoRef.current;
    try {
      if (!video) throw new Error('Camera preview unavailable.');
      video.srcObject = owned;
    } catch {
      releaseCameraOwner();
      if (cameraMountedRef.current) {
        setStream(null);
        setError('Could not attach the camera preview. Camera stopped.');
      }
      return;
    }
    // Detach only that stream, not a newer stream that might own this video.
    return () => {
      try { if (video.srcObject === owned) video.srcObject = null; } catch { /* owner cleanup stops tracks */ }
    };
  };
  // The video element is mounted only after stream state is published.
  useEffect(() => attachCameraOwner(stream), [stream]);

  const start = async () => {
    if (!cameraMountedRef.current || cameraRequestRef.current || cameraOwnerRef.current) return;
    const request = { cancelled: false };
    cameraRequestRef.current = request;
    setBusy(true); setCancellingCamera(false); setError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser does not support camera capture.');
      const acquired = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (request.cancelled || !cameraMountedRef.current || cameraRequestRef.current !== request) {
        stopCameraTracks(acquired);
        return;
      }
      cameraOwnerRef.current = acquired;
      try { setStream(acquired); } catch (e) { releaseCameraOwner(); throw e; }
    } catch (e) {
      if (!request.cancelled && cameraMountedRef.current && cameraRequestRef.current === request) {
        setError(`No camera available: ${(e as Error).message}`);
      }
    } finally {
      if (cameraRequestRef.current === request) {
        cameraRequestRef.current = null;
        if (cameraMountedRef.current) { setBusy(false); setCancellingCamera(false); }
      }
    }
  };
  const stop = () => {
    if (!cameraMountedRef.current) return;
    const request = cameraRequestRef.current;
    if (request) {
      // A browser permission prompt cannot be cancelled by script. Retire
      // its ownership and stop any late stream immediately when it resolves.
      request.cancelled = true;
      setCancellingCamera(true);
    } else {
      setBusy(false);
      setCancellingCamera(false);
    }
    releaseCameraOwner();
    setStream(null);
  };
  // Webcam exports must fail visibly if a requested drawing cannot be
  // decoded or painted. Use the same decoded Image instance for drawing.
  const drawWebcamCaption = async (ctx: CanvasRenderingContext2D, value: CaptionState, w: number, h: number) => {
    if (!value.enabled || !value.drawDataUrl) {
      await preloadCaptionDrawing(value);
      drawCaptionOnCanvas(ctx, value, w, h);
      return;
    }
    const url = value.drawDataUrl;
    if (!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(url)) {
      throw new Error('Could not load the drawn signature.');
    }
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const loaded = new Image();
      const clear = () => { loaded.onload = null; loaded.onerror = null; };
      loaded.onload = () => {
        clear();
        if (!Number.isFinite(loaded.naturalWidth) || !Number.isFinite(loaded.naturalHeight) || loaded.naturalWidth <= 0 || loaded.naturalHeight <= 0) reject(new Error('Could not load the drawn signature.'));
        else resolve(loaded);
      };
      loaded.onerror = () => { clear(); reject(new Error('Could not load the drawn signature.')); };
      loaded.src = url;
    });
    const dw = value.sizeFrac * w * 4;
    const dh = (dw * img.naturalHeight) / Math.max(1, img.naturalWidth);
    const cxC = Math.max(dw / 2 + 2, Math.min(w - dw / 2 - 2, value.x * w));
    const cyC = Math.max(dh / 2 + 2, Math.min(h - dh / 2 - 2, value.y * h));
    const alpha = Math.max(0, Math.min(1, value.opacity));
    if (![dw, dh, cxC, cyC, alpha].every(Number.isFinite) || dw <= 0 || dh <= 0) {
      throw new Error('Could not position the drawn signature.');
    }
    ctx.save();
    try {
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, cxC - dw / 2, cyC - dh / 2, dw, dh);
    } finally {
      ctx.restore();
    }
  };

  const encodeWebcamSignature = async (blob: Blob, value: CaptionState) => {
    const bmp = await createImageBitmap(blob);
    try {
      if (!bmp.width || !bmp.height) throw new Error('Could not prepare the captured photo.');
      const c = document.createElement('canvas');
      c.width = bmp.width; c.height = bmp.height;
      const ctx = c.getContext('2d');
      if (!ctx) throw new Error('Could not prepare the captured photo.');
      ctx.drawImage(bmp, 0, 0);
      await drawWebcamCaption(ctx, value, c.width, c.height);
      return await new Promise<Blob>((resolve, reject) => c.toBlob((b) => {
        if (!b || !b.size || b.type !== 'image/png') reject(new Error('Could not encode the captured photo.'));
        else resolve(b);
      }, 'image/png'));
    } finally {
      bmp.close();
    }
  };

  const capture = async () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    setError('');
    try {
      const c = document.createElement('canvas');
      c.width = v.videoWidth; c.height = v.videoHeight;
      const ctx = c.getContext('2d');
      if (!ctx) throw new Error('Could not prepare the captured photo.');
      ctx.drawImage(v, 0, 0);
      const encodeShot = () => new Promise<Blob>((resolve, reject) => c.toBlob((b) => {
        if (!b || !b.size || b.type !== 'image/png') reject(new Error('Could not encode the captured photo.'));
        else resolve(b);
      }, 'image/png'));
      const clean = await encodeShot();
      setShot(URL.createObjectURL(clean));
      if (!captionHasContent(caption)) {
        downloadBlob(clean, 'webcam-photo.png');
        return;
      }
      await drawWebcamCaption(ctx, caption, c.width, c.height);
      downloadBlob(await encodeShot(), 'webcam-photo.png');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not capture the photo.');
    }
  };
  // Apply the current caption once to the original clean shot, even if the
  // caption has moved or changed since the initial capture.
  const downloadShot = async () => {
    if (!shot) return;
    setError('');
    try {
      const blob = await (await fetch(shot)).blob();
      const out = caption.enabled && caption.drawDataUrl
        ? await encodeWebcamSignature(blob, caption)
        : await burnCaptionIntoBlob(blob, caption);
      if (captionHasContent(caption) && (out === blob || !out.size || out.type !== 'image/png')) {
        throw new Error('Could not apply the caption. No photo was downloaded.');
      }
      downloadBlob(out, 'webcam-photo.png');
    } catch {
      if (captionHasContent(caption)) {
        setError('Could not apply the caption. No photo was downloaded.');
        return;
      }
      const a = document.createElement('a');
      a.href = shot;
      a.download = 'webcam-photo.png';
      a.click();
    }
  };

  return (
    <div className="grid items-start gap-4 text-xs lg:grid-cols-[320px_minmax(0,1fr)]">
      <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Camera</div>
        {!stream
          ? <div className="space-y-2">
              <button type="button" disabled={busy} onClick={start} className="btn-primary w-full">{cancellingCamera ? 'Waiting for request to finish…' : busy ? 'Starting…' : 'Start camera'}</button>
              {busy && !cancellingCamera && <button type="button" className="btn-secondary w-full" onClick={stop}>Cancel camera request</button>}
            </div>
          : <div className="space-y-2">
            <button type="button" onClick={capture} className="btn-primary w-full">Capture photo</button>
            <button type="button" onClick={stop} className="btn-secondary w-full">Stop camera</button>
          </div>}
        {error && <p className="text-red-600">{error}</p>}
        {shot && <button type="button" onClick={downloadShot} className="btn-secondary w-full">Download captured photo</button>}
        {/* Controls render ALWAYS — before any capture, and even with no
            camera, so the caption can be set first. They used to render only
            after a shot existed, which meant no-camera browsers never saw
            them at all. */}
        <CaptionControls caption={caption} onChange={setCaption} />
        <p className="text-neutral-500">Photos are captured on your device and never uploaded. If this device has no camera, the tool says so instead of pretending.</p>
      </div>
      <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Preview</div>
        {stream
          ? <div ref={videoWrapRef} className="relative">
              <video ref={videoRef} autoPlay playsInline muted className="max-h-[480px] w-full rounded-xl border bg-black object-contain" />
              <CaptionDragChip caption={caption} onChange={setCaption} containerRef={videoWrapRef} />
            </div>
          : shot
            ? <CaptionOverlay src={shot} alt="Captured" caption={caption} onChange={setCaption} className="relative block w-full max-w-full rounded-xl border overflow-hidden" />
            : <div className="flex min-h-[120px] items-center justify-center rounded-xl border-2 border-dashed border-neutral-200 px-4 py-8 text-center text-neutral-500">Press Start camera — the live preview appears here.</div>}
      </div>
    </div>
  );
}

// ---------- text-favicon ----------
export function TextFavicon() {
  const [text, setText] = useState('ZP');
  const [bg, setBg] = useState('#2563eb');
  const [fg, setFg] = useState('#ffffff');
  const [shape, setShape] = useState<'square' | 'rounded' | 'circle'>('rounded');
  const [preview, setPreview] = useState('');
  const [status, setStatus] = useState('');

  const drawIcon = (size: number): HTMLCanvasElement => {
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bg;
    if (shape === 'circle') { ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); ctx.fill(); }
    else if (shape === 'rounded') {
      const r = size * 0.22;
      ctx.beginPath(); ctx.moveTo(r, 0); ctx.arcTo(size, 0, size, size, r); ctx.arcTo(size, size, 0, size, r); ctx.arcTo(0, size, 0, 0, r); ctx.arcTo(0, 0, size, 0, r); ctx.closePath(); ctx.fill();
    } else ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = fg;
    ctx.font = `bold ${Math.round(size * 0.52)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 2) || 'Z', size / 2, size / 2 + size * 0.02);
    return c;
  };

  const generate = async () => {
    const sizes = [16, 32, 48, 96, 180, 192, 512];
    const zip = new JSZip();
    const pngs: { size: number; png: Uint8Array }[] = [];
    for (const sz of sizes) {
      const c = drawIcon(sz);
      const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
      const buf = new Uint8Array(await blob.arrayBuffer());
      zip.file(`favicon-${sz}x${sz}.png`, blob);
      pngs.push({ size: sz, png: buf });
    }
    const ico = encodeIco(pngs.filter((p) => [16, 32, 48].includes(p.size)));
    zip.file('favicon.ico', new Blob([ico], { type: 'image/x-icon' }));
    const manifest = { name: 'ZeroPDF', short_name: 'ZeroPDF', icons: [{ src: '/favicon-192x192.png', sizes: '192x192', type: 'image/png' }, { src: '/favicon-512x512.png', sizes: '512x512', type: 'image/png' }] };
    zip.file('site.webmanifest', JSON.stringify(manifest, null, 2));
    zip.file('head-snippet.html', `<link rel="icon" type="image/x-icon" href="/favicon.ico">\n<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">\n<link rel="apple-touch-icon" sizes="180x180" href="/favicon-180x180.png">\n<link rel="manifest" href="/site.webmanifest">`);
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, 'favicon-pack.zip');
    setPreview(drawIcon(180).toDataURL('image/png'));
    setStatus(`Favicon pack downloaded: ${sizes.length} PNGs + favicon.ico + manifest + head snippet (${formatBytes(blob.size)}).`);
  };

  return (
    <div className="grid items-start gap-4 text-xs lg:grid-cols-[320px_minmax(0,1fr)]">
      <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Settings</div>
        <label>Letter / emoji (1–2 chars)<input value={text} onChange={(e) => setText(e.target.value)} maxLength={2} className="input-field text-center text-2xl font-bold" /></label>
        <label>Background<input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-9 w-full rounded border" /></label>
        <label>Text colour<input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="h-9 w-full rounded border" /></label>
        <label>Shape
          <select value={shape} onChange={(e) => setShape(e.target.value as typeof shape)} className="input-field">
            <option value="rounded">Rounded square</option><option value="square">Square</option><option value="circle">Circle</option>
          </select>
        </label>
        <button type="button" onClick={generate} className="btn-primary w-full">Generate favicon pack</button>
        {status && <p className="text-emerald-600">{status}</p>}
      </div>
      <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Preview</div>
        {preview ? (
          <div className="space-y-3">
            <div className="flex items-end gap-4">
              {[16, 32, 48, 96, 180].map((sz) => (
                <span key={sz} className="text-center">
                  <img src={preview} alt={`${sz}px`} style={{ width: sz > 96 ? 96 : sz, height: sz > 96 ? 96 : sz }} className="rounded border bg-white" />
                  <span className="block font-mono text-[10px] text-neutral-500">{sz}px</span>
                </span>
              ))}
            </div>
            <div className="rounded-xl border bg-neutral-50 p-3 font-mono text-[11px] dark:bg-[#111116]">
              <span className="mr-2 inline-block h-4 w-4 rounded-sm align-middle" style={{ background: bg }} /> ZeroPDF — browser tab mock
            </div>
          </div>
        ) : (
          <div className="flex min-h-[120px] items-center justify-center rounded-xl border-2 border-dashed border-neutral-200 px-4 py-8 text-center text-neutral-500">Type 1–2 letters and press Generate — previews at 16/32/48/96/180 px appear here.</div>
        )}
      </div>
    </div>
  );
}
