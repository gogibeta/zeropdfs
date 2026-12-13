import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Seg, makeRng, labelCls, inputCls, btnCls, btnOff } from './GtaRoleplayNameTools';
import { downloadBlob } from '../lib/sanitize';

/**
 * GTA create tools, first set (batch 88): 3D text generator, stream
 * alert designer, before/after thumbnail maker, best time to post,
 * webcam frame maker and caption generator. Controls, sizes, limits
 * and options follow the gtatools.net create tools in the CLI
 * download; all drawing, wording and data are reimplemented natively.
 * Paid AI modes on the source are not reproduced — the before/after
 * maker composes your own screenshots (or built-in scenes) on canvas
 * instead of an AI render, and says so on the page. Uploads never
 * leave the browser.
 */

export const CREATE1_SLUGS = [
  'gta-3d-text-generator',
  'gta-alert-designer',
  'gta-before-after-thumbnail',
  'gta-best-time-to-post',
  'gta-cam-frame-maker',
  'gta-caption-generator',
];

const btnOn = 'border-blue-600 bg-blue-600/10 font-semibold';
const hintCls = 'text-xs text-neutral-500 mt-1';
const cardCls = 'rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4';
type Ctx = CanvasRenderingContext2D;

function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function fitFont(ctx: Ctx, text: string, maxW: number, weight: string, family: string, start: number, min = 16): number {
  let size = start;
  ctx.font = `${weight} ${size}px ${family}`;
  while (size > min && ctx.measureText(text).width > maxW) {
    size -= 4;
    ctx.font = `${weight} ${size}px ${family}`;
  }
  return size;
}

const DISPLAY = '"Arial Black", "Archivo Black", system-ui, sans-serif';
const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function exportCanvas(canvas: HTMLCanvasElement | null, name: string, type: string, setStatus: (s: string) => void) {
  if (!canvas) return;
  canvas.toBlob((blob) => {
    if (blob) { downloadBlob(blob, name); setStatus(`Downloaded ${name} (${canvas.width} × ${canvas.height}).`); }
  }, type, 0.92);
}

async function copyCanvas(canvas: HTMLCanvasElement | null, setStatus: (s: string) => void) {
  if (!canvas) return;
  try {
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
    if (!blob) throw new Error('no blob');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    setStatus('Copied the PNG to your clipboard.');
  } catch {
    setStatus('Clipboard copy was blocked by the browser — use Download instead.');
  }
}

async function copyText(text: string, setStatus: (s: string) => void, what: string) {
  try { await navigator.clipboard.writeText(text); setStatus(`Copied ${what}.`); }
  catch { setStatus('Clipboard copy was blocked by the browser.'); }
}

function loadImage(file: File, set: (img: HTMLImageElement | null) => void) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => set(img);
  img.src = url;
}

function Field({ label, value, onChange, placeholder, maxLength }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; maxLength?: number;
}) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      <input className={inputCls} value={value} placeholder={placeholder} maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Slider({ label, value, min, max, step = 1, unit = '', onChange }: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className={labelCls}>{label}: {value}{unit}</span>
      <input type="range" className="w-full min-h-[44px] accent-blue-600" value={value} min={min} max={max} step={step}
        aria-label={label} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      <span className="flex items-center gap-2">
        <input type="color" value={value} aria-label={label}
          className="h-11 w-14 cursor-pointer rounded-lg border border-neutral-300 bg-transparent dark:border-neutral-700"
          onChange={(e) => onChange(e.target.value)} />
        <span className="text-xs uppercase text-neutral-500">{value}</span>
      </span>
    </label>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" aria-pressed={value} onClick={() => onChange(!value)}
      className={`${btnCls} ${value ? btnOn : btnOff}`}>{label}: {value ? 'On' : 'Off'}</button>
  );
}

function Status({ text }: { text: string }) {
  return text ? <p className="text-sm text-neutral-600 dark:text-neutral-300" role="status">{text}</p> : null;
}

/* ================= 1. 3D text generator ================= */

interface TextStyle { name: string; face: [string, string]; shadow: string; outline: string; depth: number; slant: number; band?: boolean; }
const TEXT_STYLES: TextStyle[] = [
  { name: '3D Block', face: ['#ffd23f', '#ff8a00'], shadow: '#7a2d00', outline: '#1a1a1a', depth: 18, slant: 0 },
  { name: 'Vice Sunset', face: ['#ff7ad9', '#ff4d6d'], shadow: '#3b0f4f', outline: '#ffffff', depth: 14, slant: -4 },
  { name: 'Leonida Teal', face: ['#7bf1d3', '#0ea5a4'], shadow: '#063f3d', outline: '#062a2a', depth: 16, slant: 0 },
  { name: 'Wasted Red', face: ['#ff5a5a', '#c1121f'], shadow: '#2b0000', outline: '#000000', depth: 10, slant: 0, band: true },
  { name: 'Mission Gold', face: ['#fff3b0', '#e8b10e'], shadow: '#6b4e00', outline: '#201600', depth: 12, slant: 0 },
  { name: 'Chrome City', face: ['#ffffff', '#8ecae6'], shadow: '#123a5c', outline: '#0b2239', depth: 20, slant: -6 },
  { name: 'Neon Nights', face: ['#f0abfc', '#7c3aed'], shadow: '#1e1b4b', outline: '#fdf4ff', depth: 8, slant: 0 },
  { name: 'Palm Green', face: ['#d9f99d', '#16a34a'], shadow: '#052e16', outline: '#052e16', depth: 15, slant: -3 },
  { name: 'Bubblegum', face: ['#ffffff', '#ff8fab'], shadow: '#9d174d', outline: '#500724', depth: 22, slant: 0 },
  { name: 'Midnight', face: ['#e2e8f0', '#64748b'], shadow: '#020617', outline: '#000000', depth: 14, slant: 0 },
  { name: 'Inferno', face: ['#fef08a', '#ea580c'], shadow: '#431407', outline: '#1c0a00', depth: 18, slant: -5 },
  { name: 'Ice Blue', face: ['#ffffff', '#38bdf8'], shadow: '#075985', outline: '#082f49', depth: 16, slant: 0 },
  { name: 'Graffiti Pop', face: ['#a3e635', '#facc15'], shadow: '#365314', outline: '#111111', depth: 24, slant: -8 },
  { name: 'Royal Purple', face: ['#e9d5ff', '#9333ea'], shadow: '#3b0764', outline: '#faf5ff', depth: 13, slant: 0 },
  { name: 'Clean White', face: ['#ffffff', '#e5e7eb'], shadow: '#111827', outline: '#111827', depth: 10, slant: 0 },
  { name: 'Jason & Lucia', face: ['#fda4af', '#fb923c'], shadow: '#500724', outline: '#ffffff', depth: 17, slant: -4 },
];
const BACKDROPS: Array<[string, [string, string]]> = [
  ['vice', ['#2b1055', '#ff4d6d']],
  ['leonida', ['#042f2e', '#0ea5a4']],
  ['midnight', ['#020617', '#1e293b']],
  ['sunset', ['#431407', '#f59e0b']],
];
const CANVAS_SIZES: Record<string, [number, number]> = {
  '1920x1080': [1920, 1080], '1280x720': [1280, 720], '2560x1440': [2560, 1440],
  '1080x1080': [1080, 1080], '1080x1920': [1080, 1920],
};

function draw3dText(ctx: Ctx, W: number, H: number, o: {
  text: string; style: TextStyle; faceA: string; faceB: string; shadow: string; outline: string;
  depth: number; slant: number; spacing: number; outlineW: number; echo: boolean; sub: string;
}) {
  const lines = o.text.split('\n').slice(0, 3).map((l) => l.slice(0, 40));
  const shown = lines.some((l) => l.trim()) ? lines : ['YOUR TITLE'];
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  try { (ctx as unknown as { letterSpacing: string }).letterSpacing = `${o.spacing}px`; } catch { /* older canvas */ }
  let size = Math.min(W / 4.2, H / (shown.length * 1.25));
  for (const line of shown) size = Math.min(size, fitFont(ctx, line || ' ', W * 0.88, '900', DISPLAY, size, 20));
  ctx.font = `900 ${size}px ${DISPLAY}`;
  const lineH = size * 1.12;
  const cy = H / 2 - ((shown.length - 1) * lineH) / 2;
  ctx.translate(W / 2, 0);
  ctx.transform(1, 0, Math.tan((o.slant * Math.PI) / 180), 1, 0, 0);
  if (o.style.band) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-W / 2, cy - lineH * 0.72, W, lineH * shown.length + lineH * 0.44);
  }
  shown.forEach((line, i) => {
    const y = cy + i * lineH;
    if (o.echo) {
      ctx.fillStyle = o.shadow;
      ctx.globalAlpha = 0.35;
      ctx.fillText(line, o.depth * 2.2, y + o.depth * 2.2);
      ctx.globalAlpha = 1;
    }
    // Solid extruded shadow, bottom right.
    ctx.fillStyle = o.shadow;
    for (let d = o.depth; d >= 1; d -= 2) ctx.fillText(line, d, y + d);
    if (o.outlineW > 0) {
      ctx.lineWidth = o.outlineW;
      ctx.strokeStyle = o.outline;
      ctx.lineJoin = 'round';
      ctx.strokeText(line, 0, y);
    }
    const grad = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2);
    grad.addColorStop(0, o.faceA);
    grad.addColorStop(1, o.faceB);
    ctx.fillStyle = grad;
    ctx.fillText(line, 0, y);
  });
  if (o.sub.trim()) {
    const subSize = Math.max(20, size * 0.24);
    ctx.font = `700 ${subSize}px ${SANS}`;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = Math.max(3, subSize / 8);
    const y = cy + shown.length * lineH - lineH * 0.28;
    ctx.strokeText(o.sub.trim(), 0, y);
    ctx.fillText(o.sub.trim(), 0, y);
  }
  ctx.restore();
}

function ThreeDText() {
  const [text, setText] = useState('VICE CITY\nNIGHTS');
  const [styleIdx, setStyleIdx] = useState(0);
  const [faceA, setFaceA] = useState(TEXT_STYLES[0].face[0]);
  const [faceB, setFaceB] = useState(TEXT_STYLES[0].face[1]);
  const [shadow, setShadow] = useState(TEXT_STYLES[0].shadow);
  const [outline, setOutline] = useState(TEXT_STYLES[0].outline);
  const [depth, setDepth] = useState(TEXT_STYLES[0].depth);
  const [slant, setSlant] = useState(0);
  const [spacing, setSpacing] = useState(0);
  const [outlineW, setOutlineW] = useState(10);
  const [echo, setEcho] = useState(false);
  const [upper, setUpper] = useState(true);
  const [sub, setSub] = useState('');
  const [mode, setMode] = useState('cutout');
  const [cutWidth, setCutWidth] = useState('2000');
  const [backdrop, setBackdrop] = useState('vice');
  const [shot, setShot] = useState<HTMLImageElement | null>(null);
  const [format, setFormat] = useState('png');
  const [status, setStatus] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const applyStyle = (i: number) => {
    const s = TEXT_STYLES[i];
    setStyleIdx(i); setFaceA(s.face[0]); setFaceB(s.face[1]);
    setShadow(s.shadow); setOutline(s.outline); setDepth(s.depth); setSlant(s.slant);
  };

  const dims = mode === 'cutout'
    ? [Number(cutWidth), Math.round(Number(cutWidth) * 0.5)] as [number, number]
    : CANVAS_SIZES[mode];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const [W, H] = dims;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    if (mode !== 'cutout') {
      if (shot) {
        const scale = Math.max(W / shot.naturalWidth, H / shot.naturalHeight);
        ctx.drawImage(shot, (W - shot.naturalWidth * scale) / 2, (H - shot.naturalHeight * scale) / 2,
          shot.naturalWidth * scale, shot.naturalHeight * scale);
      } else {
        const pair = (BACKDROPS.find(([id]) => id === backdrop) || BACKDROPS[0])[1];
        const grad = ctx.createLinearGradient(0, 0, W, H);
        grad.addColorStop(0, pair[0]); grad.addColorStop(1, pair[1]);
        ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
        // Palm silhouettes.
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        for (const px of [W * 0.06, W * 0.94]) {
          ctx.fillRect(px - 6, H * 0.45, 12, H * 0.55);
          for (let a = 0; a < 6; a++) {
            const ang = Math.PI * (0.08 + a * 0.17);
            ctx.beginPath();
            ctx.ellipse(px + Math.cos(ang) * W * 0.045, H * 0.45 - Math.sin(ang) * H * 0.06,
              W * 0.05, H * 0.016, -ang, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
    draw3dText(ctx, W, H, {
      text: upper ? text.toUpperCase() : text, style: TEXT_STYLES[styleIdx],
      faceA, faceB, shadow, outline, depth: depth * (W / 1280), slant, spacing: spacing * (W / 1280),
      outlineW: outlineW * (W / 1280), echo, sub,
    });
  }, [text, styleIdx, faceA, faceB, shadow, outline, depth, slant, spacing, outlineW, echo, upper, sub, mode, cutWidth, backdrop, shot, dims]);

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (format === 'jpg') {
      const flat = document.createElement('canvas');
      flat.width = canvas.width; flat.height = canvas.height;
      const ctx = flat.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#0a1128'; ctx.fillRect(0, 0, flat.width, flat.height);
      ctx.drawImage(canvas, 0, 0);
      exportCanvas(flat, 'gta-3d-text.jpg', 'image/jpeg', setStatus);
    } else {
      exportCanvas(canvas, `gta-3d-text.${format}`, format === 'webp' ? 'image/webp' : 'image/png', setStatus);
    }
  };

  return (
    <div className="space-y-4">
      <div className={cardCls} style={{ backgroundImage: 'repeating-conic-gradient(#80808022 0% 25%, transparent 0% 50%)', backgroundSize: '24px 24px' }}>
        <canvas ref={canvasRef} className="w-full rounded-xl" aria-label="3D text preview" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={labelCls}>Your text (up to 3 lines, Enter for a new line)</span>
          <textarea className={inputCls} rows={3} value={text} maxLength={122}
            onChange={(e) => setText(e.target.value.split('\n').slice(0, 3).join('\n'))} />
        </label>
        <div className="space-y-3">
          <label className="block">
            <span className={labelCls}>Style ({TEXT_STYLES.length} lettering styles)</span>
            <select className={inputCls} value={styleIdx} onChange={(e) => applyStyle(Number(e.target.value))}>
              {TEXT_STYLES.map((s, i) => <option key={s.name} value={i}>{s.name}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={`${btnCls} ${btnOff}`}
              onClick={() => applyStyle((styleIdx + 1) % TEXT_STYLES.length)}>Try next style</button>
            <Toggle label="Uppercase" value={upper} onChange={setUpper} />
            <Toggle label="Echo" value={echo} onChange={setEcho} />
          </div>
        </div>
        <ColorField label="Face colour (top)" value={faceA} onChange={setFaceA} />
        <ColorField label="Face colour (bottom)" value={faceB} onChange={setFaceB} />
        <ColorField label="3D shadow colour" value={shadow} onChange={setShadow} />
        <ColorField label="Outline colour" value={outline} onChange={setOutline} />
        <Slider label="3D depth" value={depth} min={0} max={40} unit=" px" onChange={setDepth} />
        <Slider label="Outline width" value={outlineW} min={0} max={30} unit=" px" onChange={setOutlineW} />
        <Slider label="Slant" value={slant} min={-16} max={16} unit="°" onChange={setSlant} />
        <Slider label="Letter spacing" value={spacing} min={-4} max={30} unit=" px" onChange={setSpacing} />
        <Field label="Small line under the title (optional)" value={sub} onChange={setSub} placeholder="New episode every Friday" />
        <Seg label="Canvas" value={mode} onChange={setMode} options={[
          ['cutout', 'Transparent cut-out'], ['1920x1080', '1920 × 1080'], ['1280x720', '1280 × 720'],
          ['2560x1440', '2560 × 1440'], ['1080x1080', '1080 × 1080'], ['1080x1920', '1080 × 1920'],
        ]} />
        {mode === 'cutout' ? (
          <Seg label="Cut-out width" value={cutWidth} onChange={setCutWidth} options={[
            ['1000', '1000 px'], ['2000', '2000 px'], ['3000', '3000 px'], ['4000', '4000 px'],
          ]} />
        ) : (
          <>
            <Seg label="Backdrop" value={backdrop} onChange={setBackdrop} options={[
              ['vice', 'Vice City'], ['leonida', 'Leonida'], ['midnight', 'Midnight'], ['sunset', 'Sunset'],
            ]} />
            <label className="block">
              <span className={labelCls}>Or your own screenshot (PNG, JPG or WebP)</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" className="text-xs min-h-[44px]"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) loadImage(f, setShot); }} />
              {shot && <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => setShot(null)}>Remove screenshot</button>}
            </label>
          </>
        )}
        <Seg label="Format" value={format} onChange={setFormat} options={[
          ['png', 'PNG'], ['webp', 'WebP'], ['jpg', 'JPG (dark navy fill)'],
        ]} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${btnCls} border-blue-600 bg-blue-600 text-white font-semibold`} onClick={download}>Download {format.toUpperCase()}</button>
        <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => copyCanvas(canvasRef.current, setStatus)}>Copy image</button>
      </div>
      <Status text={status} />
      <p className={hintCls}>Drawn in your browser as a flat image with depth — not a 3D model. Short, bold words read best at thumbnail size.</p>
    </div>
  );
}

/* ================= 2. Stream alert designer ================= */

type AlertKind = 'follow' | 'sub' | 'cheer' | 'raid';
interface AlertCfg { message: string; style: string; accent: string; bg: string; seconds: number; sound: string; }
const ALERT_KINDS: Array<[AlertKind, string]> = [
  ['follow', 'Follow'], ['sub', 'Sub'], ['cheer', 'Cheer'], ['raid', 'Raid'],
];
const ALERT_STYLES: Array<[string, string]> = [
  ['mission', 'Mission passed'], ['wasted', 'Wasted'], ['neon', 'Neon card'], ['banner', 'Banner'],
];
const ALERT_DEFAULTS: Record<AlertKind, AlertCfg> = {
  follow: { message: '{name} just followed — welcome to Leonida!', style: 'mission', accent: '#f5c518', bg: '#101014', seconds: 6, sound: 'mission-passed.mp3' },
  sub: { message: '{name} subscribed for {amount} months!', style: 'neon', accent: '#ff4dd8', bg: '#160a24', seconds: 8, sound: 'sub-horn.mp3' },
  cheer: { message: '{name} cheered {amount} bits!', style: 'banner', accent: '#22d3ee', bg: '#082f3a', seconds: 6, sound: 'cash-register.mp3' },
  raid: { message: '{name} raided with {amount} viewers!', style: 'wasted', accent: '#ef4444', bg: '#1a0505', seconds: 10, sound: 'raid-siren.mp3' },
};

function alertText(cfg: AlertCfg, name: string, amount: string): string {
  return cfg.message.replace(/\{name\}/g, name || 'Viewer').replace(/\{amount\}/g, amount || '1');
}

function drawAlert(ctx: Ctx, W: number, H: number, kind: AlertKind, cfg: AlertCfg, name: string, amount: string) {
  const headline = { follow: 'NEW FOLLOWER', sub: 'NEW SUBSCRIBER', cheer: 'BITS CHEER', raid: 'RAID INCOMING' }[kind];
  const msg = alertText(cfg, name, amount);
  ctx.clearRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (cfg.style === 'wasted') {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, H * 0.34, W, H * 0.32);
    fitFont(ctx, headline, W * 0.8, '900', DISPLAY, H * 0.16);
    ctx.fillStyle = cfg.accent; ctx.fillText(headline, W / 2, H * 0.46);
    ctx.font = `600 ${H * 0.045}px ${SANS}`; ctx.fillStyle = '#ffffff';
    ctx.fillText(msg, W / 2, H * 0.58);
  } else if (cfg.style === 'mission') {
    fitFont(ctx, 'MISSION PASSED', W * 0.75, '900', DISPLAY, H * 0.13);
    ctx.lineWidth = H * 0.012; ctx.strokeStyle = '#000000'; ctx.lineJoin = 'round';
    ctx.strokeText('MISSION PASSED', W / 2, H * 0.42);
    ctx.fillStyle = cfg.accent; ctx.fillText('MISSION PASSED', W / 2, H * 0.42);
    ctx.font = `700 ${H * 0.05}px ${SANS}`;
    ctx.strokeText(msg, W / 2, H * 0.56); ctx.fillStyle = '#ffffff'; ctx.fillText(msg, W / 2, H * 0.56);
    ctx.font = `600 ${H * 0.035}px ${SANS}`; ctx.fillStyle = cfg.accent;
    ctx.fillText(headline, W / 2, H * 0.64);
  } else if (cfg.style === 'neon') {
    const bw = W * 0.62, bh = H * 0.34, bx = (W - bw) / 2, by = H * 0.33;
    ctx.save();
    ctx.shadowColor = cfg.accent; ctx.shadowBlur = 60;
    rr(ctx, bx, by, bw, bh, 36); ctx.fillStyle = cfg.bg; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = cfg.accent; ctx.stroke();
    ctx.restore();
    ctx.font = `800 ${H * 0.04}px ${SANS}`; ctx.fillStyle = cfg.accent;
    ctx.fillText(headline, W / 2, by + bh * 0.3);
    fitFont(ctx, msg, bw * 0.88, '700', SANS, H * 0.055, 20);
    ctx.fillStyle = '#ffffff'; ctx.fillText(msg, W / 2, by + bh * 0.58);
  } else {
    const bh = H * 0.2, by = H * 0.72;
    ctx.fillStyle = cfg.bg; ctx.fillRect(0, by, W, bh);
    ctx.fillStyle = cfg.accent; ctx.fillRect(0, by, W, 10); ctx.fillRect(0, by + bh - 10, W, 10);
    ctx.textAlign = 'left';
    ctx.font = `800 ${H * 0.038}px ${SANS}`; ctx.fillStyle = cfg.accent;
    ctx.fillText(headline, W * 0.06, by + bh * 0.32);
    fitFont(ctx, msg, W * 0.86, '700', SANS, H * 0.055, 20);
    ctx.fillStyle = '#ffffff'; ctx.fillText(msg, W * 0.06, by + bh * 0.66);
    ctx.textAlign = 'center';
  }
}

function alertWidget(cfgs: Record<AlertKind, AlertCfg>): string {
  const data = JSON.stringify(cfgs, null, 2);
  return `<!-- StreamElements custom widget: paste into a Custom Widget overlay.
     HTML tab: <div id="gta-alert"></div>  (this file holds HTML, CSS and JS together) -->
<div id="gta-alert"></div>
<style>
#gta-alert{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;
font-family:system-ui,sans-serif;text-align:center;pointer-events:none}
#gta-alert .card{padding:28px 44px;border-radius:24px;color:#fff;opacity:0;transform:translateY(24px);
transition:opacity .35s,transform .35s;max-width:80%}
#gta-alert .card.show{opacity:1;transform:none}
#gta-alert .head{font-weight:800;letter-spacing:.18em;font-size:20px}
#gta-alert .msg{font-weight:700;font-size:40px;margin-top:8px}
</style>
<script>
const GTA_ALERTS = ${data};
const HEADLINES = {follow:'NEW FOLLOWER',sub:'NEW SUBSCRIBER',cheer:'BITS CHEER',raid:'RAID INCOMING'};
const queue = []; let busy = false;
function showNext(){
  const item = queue.shift(); if(!item){ busy = false; return; }
  busy = true;
  const cfg = GTA_ALERTS[item.kind];
  const box = document.getElementById('gta-alert');
  const msg = cfg.message.replace(/\\{name\\}/g, item.name).replace(/\\{amount\\}/g, item.amount);
  box.innerHTML = '<div class="card" style="background:' + cfg.bg + ';border:3px solid ' + cfg.accent + '">' +
    '<div class="head" style="color:' + cfg.accent + '">' + HEADLINES[item.kind] + '</div>' +
    '<div class="msg">' + msg + '</div></div>';
  const card = box.firstChild;
  requestAnimationFrame(() => card.classList.add('show'));
  setTimeout(() => { card.classList.remove('show'); setTimeout(showNext, 400); }, cfg.seconds * 1000);
}
window.addEventListener('onEventReceived', (obj) => {
  const e = obj.detail.event; const listener = obj.detail.listener;
  const map = {'follower-latest':'follow','subscriber-latest':'sub','cheer-latest':'cheer','raid-latest':'raid'};
  const kind = map[listener]; if(!kind) return;
  queue.push({kind, name: e.name || 'Viewer', amount: String(e.amount || 1)});
  if(!busy) showNext();
});
</script>`;
}

function AlertDesigner() {
  const [kind, setKind] = useState<AlertKind>('follow');
  const [cfgs, setCfgs] = useState<Record<AlertKind, AlertCfg>>(ALERT_DEFAULTS);
  const [testName, setTestName] = useState('LuciaFan92');
  const [testAmount, setTestAmount] = useState('12');
  const [replay, setReplay] = useState(0);
  const [status, setStatus] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cfg = cfgs[kind];
  const set = (patch: Partial<AlertCfg>) => setCfgs((c) => ({ ...c, [kind]: { ...c[kind], ...patch } }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 1920; canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (ctx) drawAlert(ctx, 1920, 1080, kind, cfg, testName, testAmount);
  }, [kind, cfg, testName, testAmount]);

  return (
    <div className="space-y-4">
      <Seg label="Alert" value={kind} onChange={(v) => setKind(v as AlertKind)} options={ALERT_KINDS} />
      <div key={replay} className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800"
        style={{ background: 'linear-gradient(135deg,#1e293b,#0f172a)' }}>
        <style>{`@keyframes gtaAlertIn{0%{opacity:0;transform:scale(.92)}12%{opacity:1;transform:scale(1)}88%{opacity:1}100%{opacity:.25}}`}</style>
        <canvas ref={canvasRef} className="w-full" aria-label="Alert preview"
          style={{ animation: `gtaAlertIn ${cfg.seconds}s ease both` }} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Style" value={cfg.style} onChange={(v) => set({ style: v })} options={ALERT_STYLES} />
        <Field label="Message — {name} and {amount} are filled in" value={cfg.message}
          onChange={(v) => set({ message: v })} />
        <ColorField label="Accent colour" value={cfg.accent} onChange={(v) => set({ accent: v })} />
        <ColorField label="Card / banner colour" value={cfg.bg} onChange={(v) => set({ bg: v })} />
        <Slider label="Seconds on screen" value={cfg.seconds} min={2} max={20} unit="s" onChange={(v) => set({ seconds: v })} />
        <Field label="Sound file name (for your overlay)" value={cfg.sound} onChange={(v) => set({ sound: v })} />
        <Field label="Preview name" value={testName} onChange={setTestName} />
        <Field label="Preview amount (months / bits / viewers)" value={testAmount} onChange={setTestAmount} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => setReplay((r) => r + 1)}>Replay preview</button>
        <button type="button" className={`${btnCls} border-blue-600 bg-blue-600 text-white font-semibold`}
          onClick={() => exportCanvas(canvasRef.current, `gta-${kind}-alert.png`, 'image/png', setStatus)}>
          Download 1920 × 1080 PNG frame</button>
        <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => {
          downloadBlob(new Blob([JSON.stringify(cfgs, null, 2)], { type: 'application/json' }), 'gta-alerts-config.json');
          setStatus('Downloaded gta-alerts-config.json with all four alerts.');
        }}>Download config .json</button>
        <button type="button" className={`${btnCls} ${btnOff}`}
          onClick={() => copyText(alertWidget(cfgs), setStatus, 'the StreamElements widget HTML, CSS and JS')}>
          Copy StreamElements widget</button>
      </div>
      <Status text={status} />
      <p className={hintCls}>Each of the four alerts keeps its own style, message, colours, seconds and sound name.
        There is no hosted browser-source URL — paste the widget into a StreamElements Custom Widget overlay and it queues follows, subs, cheers and raids.</p>
    </div>
  );
}

/* ================= 3. Before / after thumbnail ================= */

const BA_PRESETS: Array<[string, string, string, string]> = [
  ['day100', 'Day 1 vs Day 100', 'DAY 1', 'DAY 100'],
  ['riches', 'Rags to riches', 'BROKE', 'RICH'],
  ['car', 'Car upgrade build', 'STOCK', 'FULLY BUILT'],
  ['glowup', 'Character glow-up', 'BEFORE', 'AFTER'],
];

function sceneGrad(ctx: Ctx, x: number, y: number, w: number, h: number, pair: [string, string], sun: string) {
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, pair[0]); grad.addColorStop(1, pair[1]);
  ctx.fillStyle = grad; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = sun;
  ctx.beginPath(); ctx.arc(x + w * 0.72, y + h * 0.3, h * 0.13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + w * 0.25, y + h * 0.68); ctx.lineTo(x + w * 0.5, y + h * 0.86);
  ctx.lineTo(x + w * 0.78, y + h * 0.62); ctx.lineTo(x + w, y + h * 0.8);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
}

function drawCover(ctx: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.drawImage(img, x + (w - img.naturalWidth * scale) / 2, y + (h - img.naturalHeight * scale) / 2,
    img.naturalWidth * scale, img.naturalHeight * scale);
  ctx.restore();
}

function BeforeAfter() {
  const [preset, setPreset] = useState('day100');
  const [title, setTitle] = useState('VICE BEACH: DAY 1 vs 100 HOURS');
  const [beforeLabel, setBeforeLabel] = useState('DAY 1');
  const [afterLabel, setAfterLabel] = useState('DAY 100');
  const [split, setSplit] = useState(50);
  const [accent, setAccent] = useState('#f5c518');
  const [beforeImg, setBeforeImg] = useState<HTMLImageElement | null>(null);
  const [afterImg, setAfterImg] = useState<HTMLImageElement | null>(null);
  const [status, setStatus] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const applyPreset = (id: string) => {
    setPreset(id);
    const p = BA_PRESETS.find(([pid]) => pid === id);
    if (p) { setBeforeLabel(p[2]); setAfterLabel(p[3]); }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = 1280, H = 720;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sx = (W * split) / 100;
    // Before: dull, desaturated side. After: vivid side.
    if (beforeImg) { drawCover(ctx, beforeImg, 0, 0, W, H); ctx.fillStyle = 'rgba(30,35,45,0.45)'; ctx.fillRect(0, 0, sx, H); }
    else sceneGrad(ctx, 0, 0, W, H, ['#334155', '#64748b'], '#cbd5e1');
    ctx.save(); ctx.beginPath(); ctx.rect(sx, 0, W - sx, H); ctx.clip();
    if (afterImg) drawCover(ctx, afterImg, 0, 0, W, H);
    else sceneGrad(ctx, 0, 0, W, H, ['#7c2d12', '#ff4d6d'], '#ffd23f');
    ctx.restore();
    // Diagonal dividing line with VS badge.
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(sx + 60, 0); ctx.lineTo(sx - 60, H); ctx.stroke();
    ctx.strokeStyle = accent; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(sx + 60, 0); ctx.lineTo(sx - 60, H); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(sx, H * 0.52, 58, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#111111'; ctx.stroke();
    ctx.fillStyle = '#111111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 52px ${DISPLAY}`; ctx.fillText('VS', sx, H * 0.52 + 2);
    // Labels.
    const label = (text: string, cx: number, fill: string) => {
      if (!text.trim()) return;
      ctx.font = `900 54px ${DISPLAY}`;
      const w = ctx.measureText(text).width + 44;
      rr(ctx, cx - w / 2, 34, w, 78, 16);
      ctx.fillStyle = fill; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = '#111111'; ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 7; ctx.lineJoin = 'round';
      ctx.strokeText(text, cx, 74); ctx.fillText(text, cx, 74);
    };
    label(beforeLabel.toUpperCase(), Math.max(150, sx / 2), 'rgba(15,23,42,0.85)');
    label(afterLabel.toUpperCase(), Math.min(W - 150, sx + (W - sx) / 2), 'rgba(190,24,60,0.9)');
    // Title band.
    if (title.trim()) {
      ctx.fillStyle = 'rgba(0,0,0,0.62)'; ctx.fillRect(0, H - 132, W, 132);
      ctx.fillStyle = accent; ctx.fillRect(0, H - 132, W, 6);
      fitFont(ctx, title.toUpperCase(), W * 0.92, '900', DISPLAY, 72, 28);
      ctx.lineWidth = 9; ctx.strokeStyle = '#000000'; ctx.lineJoin = 'round';
      ctx.strokeText(title.toUpperCase(), W / 2, H - 66);
      ctx.fillStyle = '#ffffff'; ctx.fillText(title.toUpperCase(), W / 2, H - 66);
    }
  }, [title, beforeLabel, afterLabel, split, accent, beforeImg, afterImg]);

  return (
    <div className="space-y-4">
      <div className={cardCls}>
        <canvas ref={canvasRef} className="w-full rounded-xl" aria-label="Before and after thumbnail preview" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Video type" value={preset} onChange={applyPreset}
          options={BA_PRESETS.map(([id, name]) => [id, name] as [string, string])} />
        <Field label="Thumbnail title" value={title} onChange={setTitle} maxLength={60} />
        <Field label="Before label" value={beforeLabel} onChange={setBeforeLabel} maxLength={16} />
        <Field label="After label" value={afterLabel} onChange={setAfterLabel} maxLength={16} />
        <Slider label="Split position" value={split} min={25} max={75} unit="%" onChange={setSplit} />
        <ColorField label="Accent colour" value={accent} onChange={setAccent} />
        <label className="block">
          <span className={labelCls}>Before screenshot (optional)</span>
          <input type="file" accept="image/*" className="text-xs min-h-[44px]"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) loadImage(f, setBeforeImg); }} />
          {beforeImg && <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => setBeforeImg(null)}>Remove</button>}
        </label>
        <label className="block">
          <span className={labelCls}>After screenshot (optional)</span>
          <input type="file" accept="image/*" className="text-xs min-h-[44px]"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) loadImage(f, setAfterImg); }} />
          {afterImg && <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => setAfterImg(null)}>Remove</button>}
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${btnCls} border-blue-600 bg-blue-600 text-white font-semibold`}
          onClick={() => exportCanvas(canvasRef.current, 'gta-before-after-thumbnail.png', 'image/png', setStatus)}>
          Download 1280 × 720 PNG</button>
        <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => copyCanvas(canvasRef.current, setStatus)}>Copy image</button>
      </div>
      <Status text={status} />
      <p className={hintCls}>Composed in your browser from your two screenshots — or the built-in dull/vivid scenes
        until you add them. No AI render and no credits: the before side is darkened, the after side stays vivid,
        with the diagonal split and VS badge over the join.</p>
    </div>
  );
}

/* ================= 4. Best time to post ================= */

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const PLATFORMS: Record<string, { name: string; peaks: Array<[number, number, number]>; note: string }> = {
  youtube: { name: 'YouTube', peaks: [[15, 3.2, 0.75], [19, 2.6, 1], [11, 2.4, 0.45]], note: 'Upload 1–2 hours before the evening peak so the video is indexed and suggested as viewers arrive.' },
  tiktok: { name: 'TikTok', peaks: [[12, 2.2, 0.7], [19, 3.4, 1], [22, 2.0, 0.65]], note: 'Short clips ride the lunch and late-evening scroll; post 30 minutes ahead of the peak.' },
  twitch: { name: 'Twitch', peaks: [[14, 2.8, 0.7], [20, 3.0, 1], [9, 2.0, 0.4]], note: 'Start 30–45 minutes before peak so the viewer count is built when the directory fills up.' },
};
const NICHES: Record<string, { name: string; shift: number; weekend: number }> = {
  gta6: { name: 'GTA 6', shift: 0, weekend: 1.18 },
  rp: { name: 'GTA RP', shift: 1, weekend: 1.25 },
  heists: { name: 'Heists & guides', shift: -1, weekend: 1.12 },
  racing: { name: 'Racing', shift: 0, weekend: 1.3 },
  fivem: { name: 'FiveM servers', shift: 2, weekend: 1.22 },
  variety: { name: 'Variety gaming', shift: 0, weekend: 1.1 },
};
const TIMEZONES = ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Sao_Paulo', 'Europe/London', 'Europe/Berlin', 'Asia/Kolkata', 'Asia/Singapore',
  'Asia/Tokyo', 'Australia/Sydney', 'UTC'];

function tzOffsetHours(tz: string): number {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(now);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || 0);
    const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'));
    return (asUtc - now.getTime()) / 3600000;
  } catch { return 0; }
}

function fmtHour(h: number): string {
  const hour = ((h % 24) + 24) % 24;
  const suffix = hour < 12 ? 'AM' : 'PM';
  const shown = hour % 12 === 0 ? 12 : hour % 12;
  return `${shown} ${suffix}`;
}

function BestTime() {
  const [platform, setPlatform] = useState('youtube');
  const [niche, setNiche] = useState('gta6');
  const localTz = useMemo(() => {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; }
  }, []);
  const [tz, setTz] = useState(localTz);
  const [perWeek, setPerWeek] = useState(3);
  const [seed, setSeed] = useState(1);
  const [status, setStatus] = useState('');

  const { grid, best, plan } = useMemo(() => {
    const plat = PLATFORMS[platform];
    const nic = NICHES[niche];
    const rng = makeRng(`${platform}-${niche}-${seed}`);
    const jitter: number[][] = DAYS.map(() => Array.from({ length: 24 }, () => 0.92 + rng.next() * 0.16));
    // Audience model in America/New_York hours, shown in the chosen zone.
    const shift = Math.round(tzOffsetHours(tz) - tzOffsetHours('America/New_York'));
    const scores: number[][] = DAYS.map((_, d) => Array.from({ length: 24 }, (_, shownHour) => {
      const h = (((shownHour - shift - nic.shift) % 24) + 24) % 24;
      let score = 0.08;
      for (const [peak, width, weight] of plat.peaks) {
        const dist = Math.min(Math.abs(h - peak), 24 - Math.abs(h - peak));
        score += weight * Math.exp(-(dist * dist) / (2 * width * width));
      }
      if (d >= 5) score *= nic.weekend;
      if (d === 4) score *= 1.08;
      if (h < 6) score *= 0.45;
      return Math.min(0.99, Math.min(1, score) * jitter[d][shownHour]);
    }));
    const cells = scores.flatMap((row, d) => row.map((score, h) => ({ d, h, score })))
      .sort((a, b) => b.score - a.score);
    const top = cells.slice(0, 10);
    // Weekly plan: best slots, one per day where possible, hours spread out.
    const chosen: Array<{ d: number; h: number; score: number }> = [];
    for (const cell of cells) {
      if (chosen.length >= perWeek) break;
      if (chosen.some((c) => c.d === cell.d)) continue;
      if (chosen.some((c) => Math.abs(c.h - cell.h) < 2 && Math.abs(c.d - cell.d) <= 1)) continue;
      chosen.push(cell);
    }
    for (const cell of cells) {
      if (chosen.length >= perWeek) break;
      if (!chosen.includes(cell)) chosen.push(cell);
    }
    chosen.sort((a, b) => a.d - b.d || a.h - b.h);
    return { grid: scores, best: top, plan: chosen };
  }, [platform, niche, tz, perWeek, seed]);

  const bestSet = new Set(best.map((c) => `${c.d}-${c.h}`));
  const downloadCsv = () => {
    const rows = [['Day', 'Time', 'Time zone', 'Platform', 'Niche', 'Audience score']];
    for (const c of plan) {
      rows.push([DAYS[c.d], fmtHour(c.h), tz, PLATFORMS[platform].name, NICHES[niche].name, c.score.toFixed(2)]);
    }
    downloadBlob(new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' }), 'gta-posting-plan.csv');
    setStatus('Downloaded gta-posting-plan.csv.');
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Platform" value={platform} onChange={setPlatform}
          options={Object.entries(PLATFORMS).map(([id, p]) => [id, p.name] as [string, string])} />
        <label className="block">
          <span className={labelCls}>Niche</span>
          <select className={inputCls} value={niche} onChange={(e) => setNiche(e.target.value)}>
            {Object.entries(NICHES).map(([id, n]) => <option key={id} value={id}>{n.name}</option>)}
          </select>
        </label>
        <label className="block">
          <span className={labelCls}>Your time zone</span>
          <select className={inputCls} value={tz} onChange={(e) => setTz(e.target.value)}>
            {[...new Set([localTz, ...TIMEZONES])].map((z) => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}
          </select>
        </label>
        <Slider label="Posts per week" value={perWeek} min={1} max={7} onChange={setPerWeek} />
      </div>
      <div className={`${cardCls} overflow-x-auto`}>
        <table className="w-full min-w-[640px] border-collapse text-center" aria-label="Audience activity heatmap">
          <thead>
            <tr>
              <th className="p-1 text-xs font-medium text-neutral-500">Day</th>
              {Array.from({ length: 24 }, (_, h) => (
                <th key={h} className="p-1 text-[10px] font-medium text-neutral-500">{h % 3 === 0 ? fmtHour(h).replace(' ', '') : ''}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.map((row, d) => (
              <tr key={DAYS[d]}>
                <th className="p-1 text-xs font-medium">{DAYS[d]}</th>
                {row.map((score, h) => (
                  <td key={h} title={`${DAYS[d]} ${fmtHour(h)} — ${Math.round(score * 100)}%`}
                    className="h-7 rounded-sm text-[10px]"
                    style={{ background: `rgba(37,99,235,${0.06 + score * 0.9})`, color: score > 0.55 ? '#fff' : 'transparent' }}>
                    {bestSet.has(`${d}-${h}`) ? '★' : ''}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className={hintCls}>Darker is busier; ★ marks the ten best slots. Times are {tz.replace(/_/g, ' ')}.</p>
      </div>
      <div className={cardCls}>
        <h3 className="text-sm font-semibold">Your weekly plan — {perWeek} post{perWeek > 1 ? 's' : ''} a week</h3>
        <ul className="mt-2 space-y-1 text-sm">
          {plan.map((c) => (
            <li key={`${c.d}-${c.h}`}><strong>{DAYS[c.d]}</strong> at <strong>{fmtHour(c.h)}</strong>
              <span className="text-neutral-500"> — audience score {Math.round(c.score * 100)}%</span></li>
          ))}
        </ul>
        <p className={hintCls}>{PLATFORMS[platform].note} This heatmap is a starting point for GTA audiences,
          not your own analytics — after four weeks, check when your viewers are actually online. It does not post for you.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${btnCls} border-blue-600 bg-blue-600 text-white font-semibold`} onClick={downloadCsv}>Download plan as CSV</button>
        <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => setSeed((s) => s + 1)}>Reroll best slots</button>
      </div>
      <Status text={status} />
    </div>
  );
}

/* ================= 5. Webcam frame maker ================= */

const CAM_SHAPES: Array<[string, string, number, number]> = [
  ['16:9', '16:9', 960, 540], ['rounded', 'Rounded', 880, 560], ['4:3', '4:3', 800, 600],
  ['square', 'Square', 640, 640], ['circle', 'Circle', 640, 640], ['hexagon', 'Hexagon', 720, 640],
];
const CAM_BORDERS: Array<[string, string]> = [
  ['neon', 'Neon glow'], ['sunset', 'Sunset'], ['chrome', 'Chrome'], ['solid', 'Solid'], ['hud', 'HUD corners'],
];
const CAM_THEMES: Record<string, [string, string]> = {
  vice: ['Vice City pink', '#ff4dd8'], leonida: ['Leonida teal', '#14b8a6'], gold: ['Mission gold', '#f5c518'],
  red: ['Wasted red', '#ef4444'], blue: ['LSPD blue', '#3b82f6'], purple: ['Neon purple', '#a855f7'],
  white: ['Clean white', '#f8fafc'],
};

function camPath(ctx: Ctx, shape: string, x: number, y: number, w: number, h: number) {
  ctx.beginPath();
  if (shape === 'circle') {
    ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
  } else if (shape === 'hexagon') {
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI / 3) * i + Math.PI / 6;
      const px = x + w / 2 + Math.cos(ang) * (w / 2);
      const py = y + h / 2 + Math.sin(ang) * (h / 2);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else {
    const r = shape === 'rounded' ? Math.min(w, h) * 0.16 : shape === 'square' ? 36 : 24;
    const rad = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
}

function camGeometry(W: number, H: number, shape: string, plate: boolean) {
  const spec = CAM_SHAPES.find(([id]) => id === shape) || CAM_SHAPES[0];
  let fw = Math.min(spec[2] * (W / 1920) * 1.6, W * 0.92);
  let fh = fw * (spec[3] / spec[2]);
  const maxH = H * (plate ? 0.76 : 0.92);
  if (fh > maxH) { fw *= maxH / fh; fh = maxH; }
  return { fx: (W - fw) / 2, fy: (H - fh) / 2 - (plate ? H * 0.045 : 0), fw, fh };
}

function drawCamFrame(ctx: Ctx, W: number, H: number, o: {
  shape: string; border: string; color: string; borderW: number; name: string; socials: string[];
  palms: boolean; plate: boolean;
}) {
  const { fx, fy, fw, fh } = camGeometry(W, H, o.shape, o.plate);
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (o.border === 'neon') { ctx.shadowColor = o.color; ctx.shadowBlur = 42; }
  const strokeStyle = (): string | CanvasGradient => {
    if (o.border === 'sunset') {
      const g = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
      g.addColorStop(0, '#ffd23f'); g.addColorStop(0.55, '#ff4d6d'); g.addColorStop(1, '#7c3aed');
      return g;
    }
    if (o.border === 'chrome') {
      const g = ctx.createLinearGradient(fx, fy, fx, fy + fh);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#94a3b8'); g.addColorStop(0.55, '#e2e8f0'); g.addColorStop(1, '#64748b');
      return g;
    }
    return o.color;
  };
  if (o.border === 'hud') {
    ctx.strokeStyle = o.color; ctx.lineWidth = o.borderW; ctx.lineCap = 'round';
    const c = Math.min(fw, fh) * 0.18;
    const corners: Array<[number, number, number, number]> = [
      [fx, fy, 1, 1], [fx + fw, fy, -1, 1], [fx, fy + fh, 1, -1], [fx + fw, fy + fh, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * c, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * c);
      ctx.stroke();
    }
  } else {
    camPath(ctx, o.shape, fx, fy, fw, fh);
    ctx.lineWidth = o.borderW; ctx.strokeStyle = strokeStyle(); ctx.stroke();
    if (o.border === 'neon') { ctx.stroke(); }
    camPath(ctx, o.shape, fx - o.borderW * 1.6, fy - o.borderW * 1.6, fw + o.borderW * 3.2, fh + o.borderW * 3.2);
    ctx.lineWidth = Math.max(2, o.borderW / 4);
    ctx.globalAlpha = 0.55; ctx.stroke(); ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (o.palms) {
    ctx.fillStyle = o.color;
    for (const px of [fx + 26, fx + fw - 26]) {
      ctx.fillRect(px - 4, fy + fh - 120, 8, 120);
      for (let a = 0; a < 5; a++) {
        const ang = Math.PI * (0.1 + a * 0.2);
        ctx.beginPath();
        ctx.ellipse(px + Math.cos(ang) * 52, fy + fh - 120 - Math.sin(ang) * 30, 58, 11, -ang, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (o.plate && (o.name.trim() || o.socials.some((s) => s.trim()))) {
    const pw = Math.min(fw * 0.86, 980), ph = 92;
    const px = (W - pw) / 2, py = fy + fh + 26;
    rr(ctx, px, py, pw, ph, 20);
    ctx.fillStyle = 'rgba(10,10,16,0.92)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = o.color; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const socialLine = o.socials.map((s) => s.trim()).filter(Boolean).join('   ·   ');
    if (o.name.trim()) {
      fitFont(ctx, o.name.trim().toUpperCase(), pw * 0.9, '900', DISPLAY, 44, 20);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(o.name.trim().toUpperCase(), W / 2, py + (socialLine ? 32 : ph / 2));
    }
    if (socialLine) {
      ctx.font = `600 27px ${SANS}`; ctx.fillStyle = o.color;
      ctx.fillText(socialLine, W / 2, py + (o.name.trim() ? 68 : ph / 2));
    }
  }
  return { fx, fy, fw, fh };
}

function CamFrame() {
  const [shape, setShape] = useState('16:9');
  const [border, setBorder] = useState('neon');
  const [theme, setTheme] = useState('vice');
  const [custom, setCustom] = useState('#ff4dd8');
  const [useCustom, setUseCustom] = useState(false);
  const [borderW, setBorderW] = useState(14);
  const [name, setName] = useState('LUCIA PLAYS');
  const [socials, setSocials] = useState(['twitch.tv/luciaplays', '@luciaplays', '', '']);
  const [palms, setPalms] = useState(true);
  const [plate, setPlate] = useState(true);
  const [pulse, setPulse] = useState(false);
  const [status, setStatus] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const color = useCustom ? custom : CAM_THEMES[theme][1];
  const opts = { shape, border, color, borderW, name, socials, palms, plate };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 1920; canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (ctx) drawCamFrame(ctx, 1920, 1080, opts);
  });

  const downloadTrimmed = () => {
    const spec = CAM_SHAPES.find(([id]) => id === shape) || CAM_SHAPES[0];
    const W = spec[2] + 160, H = spec[3] + (plate ? 260 : 160);
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawCamFrame(ctx, W, H, opts);
    exportCanvas(canvas, 'gta-cam-frame-trimmed.png', 'image/png', setStatus);
  };

  const downloadMask = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1920; canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, 1920, 1080);
    const g = camGeometry(1920, 1080, shape, plate);
    camPath(ctx, shape, g.fx, g.fy, g.fw, g.fh);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    exportCanvas(canvas, 'gta-cam-mask.png', 'image/png', setStatus);
  };

  const downloadHtml = () => {
    const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>GTA cam frame</title>
<style>body{margin:0;background:transparent;overflow:hidden}
.frame{position:absolute;inset:40px;border:${borderW}px solid ${color};border-radius:${shape === 'circle' ? '50%' : '36px'};
box-shadow:0 0 42px ${color},inset 0 0 42px ${color}55;${pulse ? 'animation:pulse 2.4s ease-in-out infinite;' : ''}}
.plate{position:absolute;left:50%;bottom:56px;transform:translateX(-50%);background:rgba(10,10,16,.92);
border:3px solid ${color};border-radius:20px;color:#fff;font-family:system-ui,sans-serif;
font-weight:800;letter-spacing:.08em;padding:14px 34px;font-size:34px;text-align:center}
@keyframes pulse{50%{box-shadow:0 0 74px ${color},inset 0 0 60px ${color}88}}</style></head>
<body><div class="frame"></div>${plate && name.trim() ? `<div class="plate">${name.trim().toUpperCase()}</div>` : ''}</body></html>`;
    downloadBlob(new Blob([html], { type: 'text/html' }), 'gta-cam-frame.html');
    setStatus('Downloaded gta-cam-frame.html — add it in OBS as a Browser source at 1920 × 1080.');
  };

  return (
    <div className="space-y-4">
      <div className={cardCls} style={{ backgroundImage: 'repeating-conic-gradient(#80808022 0% 25%, transparent 0% 50%)', backgroundSize: '24px 24px' }}>
        <canvas ref={canvasRef} className="w-full rounded-xl" aria-label="Webcam frame preview with transparent opening" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Shape" value={shape} onChange={setShape}
          options={CAM_SHAPES.map(([id, name]) => [id, name] as [string, string])} />
        <Seg label="Border style" value={border} onChange={setBorder} options={CAM_BORDERS} />
        <label className="block">
          <span className={labelCls}>Theme</span>
          <select className={inputCls} value={theme} onChange={(e) => { setTheme(e.target.value); setUseCustom(false); }}>
            {Object.entries(CAM_THEMES).map(([id, [name]]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <ColorField label="Custom colour (overrides theme)" value={custom}
          onChange={(v) => { setCustom(v); setUseCustom(true); }} />
        <Slider label="Border width" value={borderW} min={4} max={36} unit=" px" onChange={setBorderW} />
        <Field label="Name plate" value={name} onChange={setName} maxLength={32} />
        {socials.map((s, i) => (
          <Field key={i} label={`Social ${i + 1} (optional)`} value={s} maxLength={40}
            onChange={(v) => setSocials((arr) => arr.map((x, j) => (j === i ? v : x)))} />
        ))}
        <div className="flex flex-wrap gap-2">
          <Toggle label="Vice City palms" value={palms} onChange={setPalms} />
          <Toggle label="Name plate" value={plate} onChange={setPlate} />
          <Toggle label="Glow pulse (HTML)" value={pulse} onChange={setPulse} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${btnCls} border-blue-600 bg-blue-600 text-white font-semibold`}
          onClick={() => exportCanvas(canvasRef.current, 'gta-cam-frame-1920x1080.png', 'image/png', setStatus)}>
          Download full 1920 × 1080 PNG</button>
        <button type="button" className={`${btnCls} ${btnOff}`} onClick={downloadTrimmed}>Download trimmed frame</button>
        {shape !== '16:9' && (
          <button type="button" className={`${btnCls} ${btnOff}`} onClick={downloadMask}>Download OBS mask PNG</button>
        )}
        <button type="button" className={`${btnCls} ${btnOff}`} onClick={downloadHtml}>Download HTML browser source</button>
      </div>
      <Status text={status} />
      <p className={hintCls}>The opening is exactly transparent. In OBS: add your webcam, add the full-canvas frame
        above it so both line up, and for circle or hexagon cams add the mask PNG as an Image Mask filter on the webcam.</p>
    </div>
  );
}

/* ================= 6. Caption generator ================= */

const CAP_PLATFORMS: Record<string, { name: string; limit: number; tags: number; emojiCap: number; note: string }> = {
  tiktok: { name: 'TikTok', limit: 4000, tags: 5, emojiCap: 4, note: '4,000-character captions' },
  instagram: { name: 'Instagram', limit: 2200, tags: 8, emojiCap: 6, note: '2,200-character captions' },
  shorts: { name: 'YouTube Shorts', limit: 100, tags: 3, emojiCap: 2, note: '100-character titles' },
  x: { name: 'X', limit: 280, tags: 3, emojiCap: 3, note: '280 characters, emojis count as two' },
};
const CAP_CATEGORIES: Record<string, { name: string; lines: string[]; tags: string[] }> = {
  heist: {
    name: 'Heist',
    lines: ['the getaway driver showed up on a bicycle', 'we planned for an hour and improvised in nine seconds',
      'the vault door opened and so did every alarm in the city', 'nobody told the new guy about the laser grid',
      'clean getaway, dirty laundry', 'the cut was fair until the helicopter arrived'],
    tags: ['#GTAOnline', '#Heist', '#GTA6', '#Getaway', '#ViceCity', '#Leonida', '#GamingClips'],
  },
  vehicles: {
    name: 'Vehicles',
    lines: ['this car has more modifications than common sense', 'top speed is a suggestion on this road',
      'the paint job cost more than the apartment', 'drifted the whole corner and kept the coffee upright',
      'stock engine, unlimited confidence', 'parked it perfectly, first try, no witnesses'],
    tags: ['#GTA6', '#GTACars', '#ViceCity', '#CarMeet', '#Leonida', '#Gaming', '#CustomCars'],
  },
  rp: {
    name: 'RP',
    lines: ['my character has a job, a mortgage and a warrant', 'the interview went fine until the sirens',
      'day 40 of running the most honest business in the city', 'the mayor owes me money and an apology',
      'new identity, same terrible parking', 'the court case lasted longer than the crime'],
    tags: ['#GTARP', '#FiveM', '#Roleplay', '#GTA6', '#LeonidaRP', '#Streamer', '#GamingClips'],
  },
  online: {
    name: 'GTA 6 Online',
    lines: ['the lobby went quiet the second the bounty appeared', 'teamed up with strangers, betrayed by physics',
      'one more mission turned into sunrise', 'the grind is real and so is the rent',
      'spawned in, immediately became the main character', 'we came for money and left with a story'],
    tags: ['#GTA6Online', '#GTA6', '#Leonida', '#ViceCity', '#Gaming', '#OnlineGaming', '#Clips'],
  },
  content: {
    name: 'Content',
    lines: ['episode 12 and the city still surprises me', 'the edit took longer than the heist',
      'posting this before my co-host sees the ending', 'the thumbnail promised chaos and delivered',
      'part two exists because part one went wrong', 'new series, same bad decisions'],
    tags: ['#GTA6', '#ContentCreator', '#GamingClips', '#ViceCity', '#Leonida', '#StreamerLife'],
  },
  funny: {
    name: 'Funny',
    lines: ['the NPC saw everything and said nothing', 'gravity remains undefeated in this city',
      'my insurance company has questions', 'the plan was flawless, the execution was a documentary',
      'walked in like I owned the place, left like I rented it', 'the minimap warned me and I ignored it professionally'],
    tags: ['#GTA6', '#FunnyGaming', '#GamingFails', '#ViceCity', '#Leonida', '#Clips', '#Memes'],
  },
};
const CAP_TONES = ['mixed', 'funny', 'hype', 'spicy'] as const;
const CAP_FORMULAS: Array<(line: string, tone: string) => string> = [
  (l) => `POV: ${l}`,
  (l) => `Rate this 1-10: ${l}`,
  (l) => `Hot take — ${l}, and I would do it again`,
  (l) => `Nobody: … Me: ${l}`,
  (l) => `Tell me you play GTA without telling me: ${l}`,
  (l) => `Day one of posting until ${l} stops being funny`,
  (l) => `Wait for the end. ${cap(l)}.`,
  (l) => `This is your sign: ${l}`,
  (l) => `${cap(l)} — full clip on the channel`,
  (l) => `I was today years old when ${l}`,
  (l) => `Three words: ${l.split(' ').slice(0, 3).join(' ')}. That is the post.`,
  (l) => `Part 1 of ${l}`,
  (l) => `If ${l}, you already know`,
  (l) => `${cap(l)} and chat lost it`,
];
function cap(s: string): string { return s.charAt(0).toUpperCase() + s.slice(1); }
const TONE_ENDINGS: Record<string, string[]> = {
  mixed: ['', ' Thoughts?', ' More soon.', ''],
  funny: [' 😂', ' Send help.', ' 10/10 would fail again.', ''],
  hype: [' LET’S GO 🔥', ' This city is ours.', ' Who is next?', ' 🔥🔥'],
  spicy: [' Fight me in the comments.', ' Yeah, I said it.', ' Prove me wrong.', ''],
};
const CTAS = ['Follow for part 2', 'Drop your rating below', 'Tag the friend who would do this',
  'Full video on the channel', 'Comment your city', 'Save this for later'];

function captionLength(text: string, platform: string): number {
  if (platform !== 'x') return [...text].length;
  // On X, emojis count as two characters.
  let n = 0;
  for (const ch of text) n += /\p{Extended_Pictographic}/u.test(ch) ? 2 : 1;
  return n;
}

function CaptionGenerator() {
  const [platform, setPlatform] = useState('tiktok');
  const [category, setCategory] = useState('heist');
  const [tone, setTone] = useState<string>('mixed');
  const [clip, setClip] = useState('');
  const [emojis, setEmojis] = useState(true);
  const [cta, setCta] = useState(true);
  const [tagCount, setTagCount] = useState(CAP_PLATFORMS.tiktok.tags);
  const [alwaysTags, setAlwaysTags] = useState('');
  const [batch, setBatch] = useState(0);
  const [swaps, setSwaps] = useState<Record<number, number>>({});
  const [history, setHistory] = useState<Array<{ label: string; captions: string[] }>>([]);
  const [status, setStatus] = useState('');

  const makeCaption = (index: number, swap: number): string => {
    const plat = CAP_PLATFORMS[platform];
    const cat = CAP_CATEGORIES[category];
    const rng = makeRng(`${platform}-${category}-${tone}-${batch}-${index}-${swap}-${clip}`);
    const line = clip.trim() ? clip.trim().replace(/\.$/, '') : rng.pick(cat.lines);
    const formula = CAP_FORMULAS[(index + swap * 5 + rng.int(0, 3)) % CAP_FORMULAS.length];
    let text = formula(line, tone);
    const tonePick = tone === 'mixed' ? rng.pick(['funny', 'hype', 'spicy', 'mixed']) : tone;
    text += rng.pick(TONE_ENDINGS[tonePick]);
    if (cta && platform !== 'shorts') text += ` ${rng.pick(CTAS)}.`;
    if (!emojis) text = text.replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim();
    const always = alwaysTags.split(/[\s,]+/).filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));
    const tags = [...new Set([...always, ...rng.pickN(cat.tags, Math.max(0, tagCount - always.length))])];
    if (tags.length) text += `\n${tags.join(' ')}`;
    if (captionLength(text, platform) > plat.limit) {
      // Trim hashtags first, then the body, so the caption always fits.
      while (tags.length && captionLength(text, platform) > plat.limit) {
        tags.pop();
        text = text.split('\n')[0] + (tags.length ? `\n${tags.join(' ')}` : '');
      }
      while (captionLength(text, platform) > plat.limit && text.length > 10) text = text.slice(0, -2).trim();
    }
    return text;
  };

  const captions = useMemo(
    () => Array.from({ length: 5 }, (_, i) => makeCaption(i, swaps[i] || 0)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [platform, category, tone, clip, emojis, cta, tagCount, alwaysTags, batch, swaps],
  );

  const generate = () => {
    setHistory((h) => [{ label: `${CAP_PLATFORMS[platform].name} · ${CAP_CATEGORIES[category].name} · batch ${batch + 1}`, captions }, ...h].slice(0, 6));
    setSwaps({});
    setBatch((b) => b + 1);
    setStatus('Five new captions generated. The previous batch is in the history below.');
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Platform" value={platform}
          onChange={(v) => { setPlatform(v); setTagCount(CAP_PLATFORMS[v].tags); }}
          options={Object.entries(CAP_PLATFORMS).map(([id, p]) => [id, p.name] as [string, string])} />
        <label className="block">
          <span className={labelCls}>Category</span>
          <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
            {Object.entries(CAP_CATEGORIES).map(([id, c]) => <option key={id} value={id}>{c.name}</option>)}
          </select>
        </label>
        <Seg label="Tone" value={tone} onChange={setTone}
          options={CAP_TONES.map((t) => [t, cap(t)] as [string, string])} />
        <label className="block">
          <span className={labelCls}>Describe the clip (optional, {clip.length}/160)</span>
          <input className={inputCls} value={clip} maxLength={160}
            placeholder="my friend parachutes straight into the police station"
            onChange={(e) => setClip(e.target.value)} />
        </label>
        <Slider label="Hashtags per caption" value={tagCount} min={0} max={12} onChange={setTagCount} />
        <Field label="Tags to always add" value={alwaysTags} onChange={setAlwaysTags} placeholder="#MyChannel #Leonida" />
        <div className="flex flex-wrap gap-2">
          <Toggle label="Emojis" value={emojis} onChange={setEmojis} />
          <Toggle label="Call to action" value={cta} onChange={setCta} />
        </div>
      </div>
      <p className={hintCls}>{CAP_PLATFORMS[platform].name}: {CAP_PLATFORMS[platform].note}.
        Five captions per click from 14 hook formulas — POV, Rate 1-10, Hot take, Nobody / Me and more.
        Leave the clip description empty for ready-made lines for the category.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${btnCls} border-blue-600 bg-blue-600 text-white font-semibold`} onClick={generate}>
          Generate 5 captions</button>
        <button type="button" className={`${btnCls} ${btnOff}`}
          onClick={() => copyText(captions.join('\n\n'), setStatus, 'all five captions')}>Copy all</button>
        <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => {
          downloadBlob(new Blob([captions.join('\n\n')], { type: 'text/plain' }), 'gta-captions.txt');
          setStatus('Downloaded gta-captions.txt.');
        }}>Download .txt</button>
      </div>
      <ol className="space-y-3">
        {captions.map((text, i) => (
          <li key={i} className={cardCls}>
            <p className="whitespace-pre-wrap text-sm">{text}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-xs text-neutral-500">
                {captionLength(text, platform)} / {CAP_PLATFORMS[platform].limit} characters</span>
              <button type="button" className={`${btnCls} ${btnOff}`}
                onClick={() => copyText(text, setStatus, `caption ${i + 1}`)}>Copy</button>
              <button type="button" className={`${btnCls} ${btnOff}`}
                onClick={() => setSwaps((s) => ({ ...s, [i]: (s[i] || 0) + 1 }))}>Swap this one</button>
            </div>
          </li>
        ))}
      </ol>
      {history.length > 0 && (
        <div className={cardCls}>
          <h3 className="text-sm font-semibold">Earlier batches this visit</h3>
          {history.map((h, i) => (
            <details key={i} className="mt-2">
              <summary className="min-h-[44px] cursor-pointer text-sm">{h.label}</summary>
              <div className="space-y-2 pb-2">
                {h.captions.map((c, j) => <p key={j} className="whitespace-pre-wrap text-sm text-neutral-600 dark:text-neutral-300">{c}</p>)}
              </div>
            </details>
          ))}
        </div>
      )}
      <Status text={status} />
    </div>
  );
}

/* ================= router ================= */

export default function GtaCreate1Tools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'gta-3d-text-generator': return <ThreeDText />;
    case 'gta-alert-designer': return <AlertDesigner />;
    case 'gta-before-after-thumbnail': return <BeforeAfter />;
    case 'gta-best-time-to-post': return <BestTime />;
    case 'gta-cam-frame-maker': return <CamFrame />;
    case 'gta-caption-generator': return <CaptionGenerator />;
    default: return <ThreeDText />;
  }
}
