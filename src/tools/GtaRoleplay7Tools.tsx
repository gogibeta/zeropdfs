import React, { useEffect, useRef, useState } from 'react';
import {
  Seg, makeRng, makePerson, clean, labelCls, inputCls, btnCls, btnOff,
  type Rng,
} from './GtaRoleplayNameTools';
import { downloadBlob } from '../lib/sanitize';

/**
 * GTA roleplay canvas makers (batch 87, last 4 of roleplay): ID card
 * maker, business card maker, mugshot generator and newspaper maker.
 * States/card types, looks, layouts/departments, papers, export sizes
 * and fields follow the gtatools.net roleplay tools in the CLI
 * download; all drawing, wording and data banks are reimplemented
 * natively on canvas. Photos stay in the browser. Paid AI modes on
 * the source are not reproduced. The ID card is a fictional prop:
 * GTA states only, no barcode/stripe/hologram/seal, and the
 * roleplay notice is printed on every export.
 */

export const RP7_SLUGS = [
  'gta-id-card-maker',
  'gta-business-card-maker',
  'gta-mugshot-generator',
  'gta-newspaper-maker',
];

const btnOn = 'border-blue-600 bg-blue-600/10 font-semibold';
const hintCls = 'text-xs text-neutral-500 mt-1';

/* ---------------- canvas helpers ---------------- */

type Ctx = CanvasRenderingContext2D;

function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapLines(ctx: Ctx, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const para of String(text || '').split('\n')) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) { out.push(''); continue; }
    let line = words[0];
    for (const word of words.slice(1)) {
      if (ctx.measureText(`${line} ${word}`).width <= maxW) line += ` ${word}`;
      else { out.push(line); line = word; }
    }
    out.push(line);
  }
  return out;
}

function drawWrapped(ctx: Ctx, text: string, x: number, y: number, maxW: number, lineH: number, maxLines = 99): number {
  const lines = wrapLines(ctx, text, maxW).slice(0, maxLines);
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineH));
  return y + lines.length * lineH;
}

/** Set ctx.font at the largest size <= start that fits text in maxW. */
function fitFont(ctx: Ctx, text: string, maxW: number, weight: string, family: string, start: number, min = 18): number {
  let size = start;
  ctx.font = `${weight} ${size}px ${family}`;
  while (size > min && ctx.measureText(text).width > maxW) {
    size -= 4;
    ctx.font = `${weight} ${size}px ${family}`;
  }
  return size;
}

function photoBox(ctx: Ctx, img: HTMLImageElement | null, x: number, y: number, w: number, h: number,
  zoom: number, ox: number, oy: number, bg: string, fg: string, label: string) {
  ctx.save();
  rr(ctx, x, y, w, h, 18);
  ctx.clip();
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  if (img) {
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * (zoom / 100);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = x + (w - dw) / 2 + (ox / 100) * w * 0.5;
    const dy = y + (h - dh) / 2 + (oy / 100) * h * 0.5;
    ctx.drawImage(img, dx, dy, dw, dh);
  } else {
    // Sample character silhouette until a screenshot is added.
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h * 0.38, w * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h * 1.02, w * 0.36, h * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = `600 ${Math.max(22, w * 0.055)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h - 24);
    ctx.textAlign = 'left';
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 18);
  ctx.stroke();
}

function exportPng(canvas: HTMLCanvasElement | null, name: string, setStatus: (s: string) => void) {
  if (!canvas) return;
  canvas.toBlob((blob) => {
    if (blob) { downloadBlob(blob, name); setStatus(`Downloaded ${name} (${canvas.width} × ${canvas.height}).`); }
  }, 'image/png');
}

async function copyPng(canvas: HTMLCanvasElement | null, setStatus: (s: string) => void) {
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

/* ---------------- form helpers ---------------- */

function TextField({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      <input className={inputCls} value={value} placeholder={placeholder || ''}
        aria-label={label} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function AreaField({ label, value, onChange, rows = 3 }: {
  label: string; value: string; onChange: (v: string) => void; rows?: number;
}) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      <textarea className={inputCls} value={value} rows={rows}
        aria-label={label} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function usePhoto() {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [name, setName] = useState('');
  const [zoom, setZoom] = useState(100);
  const [ox, setOx] = useState(0);
  const [oy, setOy] = useState(0);
  const onFile = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => { setImg(image); setName(file.name); };
    image.src = url;
  };
  const clear = () => { setImg(null); setName(''); setZoom(100); setOx(0); setOy(0); };
  return { img, name, zoom, setZoom, ox, setOx, oy, setOy, onFile, clear };
}
type Photo = ReturnType<typeof usePhoto>;

function PhotoField({ photo, label }: { photo: Photo; label: string }) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="flex flex-wrap items-center gap-2">
        <label className={`${btnCls} ${btnOff} inline-flex cursor-pointer items-center`}>
          {photo.img ? 'Replace photo' : 'Upload photo'}
          <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only"
            aria-label={label} onChange={(e) => photo.onFile(e.target.files?.[0])} />
        </label>
        {photo.img && (
          <button type="button" className={`${btnCls} ${btnOff}`} onClick={photo.clear}>Remove</button>
        )}
        <span className="text-xs text-neutral-500">{photo.name || 'A sample character stands in until you add yours. It never leaves your browser.'}</span>
      </div>
      {photo.img && (
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {([['Zoom', photo.zoom, photo.setZoom, 50, 300], ['Move left / right', photo.ox, photo.setOx, -100, 100], ['Move up / down', photo.oy, photo.setOy, -100, 100]] as const).map(([l, v, set, lo, hi]) => (
            <label key={l} className="block">
              <span className={labelCls}>{l}: {v}{l === 'Zoom' ? '%' : ''}</span>
              <input type="range" min={lo} max={hi} value={v} aria-label={l}
                className="w-full accent-blue-600" onChange={(e) => set(Number(e.target.value))} />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function Preview({ canvasRef, w, h, label }: {
  canvasRef: React.RefObject<HTMLCanvasElement | null>; w: number; h: number; label: string;
}) {
  return (
    <canvas ref={canvasRef} width={w} height={h} role="img" aria-label={label}
      className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800" />
  );
}

const dateStr = (rng: Rng, y0: number, y1: number) => {
  const y = rng.int(y0, y1);
  const m = String(rng.int(1, 12)).padStart(2, '0');
  const d = String(rng.int(1, 28)).padStart(2, '0');
  return `${m}/${d}/${y}`;
};
const digits = (rng: Rng, n: number) => Array.from({ length: n }, () => rng.int(0, 9)).join('');

/* ---------------- ID card maker ---------------- */

const ID_STATES: Record<string, { label: string; header: string; prefix: string; cities: string[]; streets: string[]; c1: string; c2: string; accent: string; ink: string }> = {
  leonida: { label: 'State of Leonida', header: 'STATE OF LEONIDA', prefix: 'LE',
    cities: ['Vice City, LE 33101', 'Port Gellhorn, LE 33711', 'Leonida Keys, LE 33037', 'Ambrosia, LE 33825'],
    streets: ['Ocean Drive', 'Palm Terrace', 'Flamingo Way', 'Causeway Blvd', 'Sundown Ave'],
    c1: '#f97316', c2: '#0d9488', accent: '#c2410c', ink: '#1c1917' },
  'san-andreas': { label: 'San Andreas', header: 'SAN ANDREAS', prefix: 'SA',
    cities: ['Los Santos, SA 90012', 'Sandy Shores, SA 92286', 'Paleto Bay, SA 92004', 'Vinewood, SA 90028'],
    streets: ['Vespucci Blvd', 'Grove Street', 'Del Perro Fwy', 'Bay City Ave', 'Eclipse Blvd'],
    c1: '#1d4ed8', c2: '#b45309', accent: '#1e40af', ink: '#111827' },
  'vice-city': { label: 'Vice City', header: 'VICE CITY', prefix: 'VC',
    cities: ['Vice City, VC 33139', 'Little Havana, VC 33135', 'Viceport, VC 33142', 'Starfish Island, VC 33109'],
    streets: ['Ocean Drive', 'Washington Ave', 'Collins Ave', 'Prawn Island Causeway', 'Malibu Way'],
    c1: '#db2777', c2: '#0891b2', accent: '#be185d', ink: '#18122b' },
};
const ID_TYPES: Record<string, { label: string; title: string; cls: string }> = {
  driver: { label: 'Driver license', title: 'DRIVER LICENSE', cls: 'C' },
  state: { label: 'State ID card', title: 'IDENTIFICATION CARD', cls: '—' },
  commercial: { label: 'Commercial license', title: 'COMMERCIAL DRIVER LICENSE', cls: 'A · T N' },
  motorcycle: { label: 'Motorcycle license', title: 'MOTORCYCLE LICENSE', cls: 'M' },
  firearms: { label: 'Firearms license', title: 'FIREARMS LICENSE', cls: 'CCW' },
};

interface IdFields {
  name: string; dob: string; number: string; address: string; sex: string;
  height: string; weight: string; eyes: string; hair: string;
  issued: string; expires: string; donor: boolean;
}
function sampleId(rng: Rng, stateId: string): IdFields {
  const st = ID_STATES[stateId];
  const person = makePerson(rng);
  const issuedY = rng.int(2023, 2026);
  return {
    name: person.full.toUpperCase(),
    dob: dateStr(rng, 1978, 2004),
    number: `${st.prefix}${digits(rng, 3)}-${digits(rng, 4)}-${digits(rng, 4)}`,
    address: `${rng.int(12, 9899)} ${rng.pick(st.streets)}\n${rng.pick(st.cities)}`,
    sex: person.gender === 'male' ? 'M' : 'F',
    height: `${rng.int(5, 6)}'-${String(rng.int(0, 11)).padStart(2, '0')}"`,
    weight: `${rng.int(115, 240)} lb`,
    eyes: rng.pick(['BRN', 'BLU', 'GRN', 'HAZ', 'GRY']),
    hair: rng.pick(['BLK', 'BRN', 'BLN', 'RED', 'GRY', 'BAL']),
    issued: dateStr(rng, issuedY, issuedY),
    expires: dateStr(rng, issuedY + 6, issuedY + 8),
    donor: rng.chance(0.5),
  };
}

function drawIdCard(ctx: Ctx, stateId: string, typeId: string, f: IdFields, photo: Photo) {
  const W = 2024; const H = 1276;
  const st = ID_STATES[stateId]; const type = ID_TYPES[typeId];
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  rr(ctx, 0, 0, W, H, 72);
  ctx.clip();
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, '#f8fafc');
  grad.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Sunset / state band across the top.
  const band = ctx.createLinearGradient(0, 0, W, 0);
  band.addColorStop(0, st.c1); band.addColorStop(1, st.c2);
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, W, 240);
  // Palm silhouettes on the band (Leonida / Vice City flavour).
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 10;
  for (const px of [150, W - 170]) {
    ctx.beginPath(); ctx.moveTo(px, 240); ctx.quadraticCurveTo(px + 30, 130, px + 70, 60); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.05 + i * 0.22);
      ctx.beginPath();
      ctx.moveTo(px + 70, 60);
      ctx.quadraticCurveTo(px + 70 + Math.cos(a) * 90, 60 - Math.sin(a) * 70, px + 70 + Math.cos(a) * 150, 60 - Math.sin(a) * 20 + 40);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  fitFont(ctx, st.header, 1300, '800', 'system-ui, sans-serif', 104);
  ctx.fillText(st.header, W / 2, 118);
  ctx.font = '600 52px system-ui, sans-serif';
  ctx.fillText(type.title, W / 2, 196);
  ctx.textAlign = 'left';
  // Photo.
  photoBox(ctx, photo.img, 72, 300, 540, 680, photo.zoom, photo.ox, photo.oy, '#cbd5e1', '#64748b', 'SAMPLE CHARACTER');
  // Fields.
  const rows: Array<[string, string]> = [
    ['NAME', f.name], ['DATE OF BIRTH', f.dob],
    [typeId === 'firearms' ? 'PERMIT NO.' : 'LICENSE NO.', f.number],
    ['CLASS', type.cls], ['SEX', f.sex], ['HEIGHT', f.height], ['WEIGHT', f.weight],
    ['EYES', f.eyes], ['HAIR', f.hair], ['ISSUED', f.issued], ['EXPIRES', f.expires],
  ];
  let y = 340;
  const colX = [680, 1330];
  rows.forEach(([label, value], i) => {
    const x = colX[i % 2];
    if (i % 2 === 0 && i > 0) y += 112;
    ctx.fillStyle = st.accent;
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.fillText(label, x, y);
    ctx.fillStyle = st.ink;
    fitFont(ctx, value || '—', 600, '700', 'system-ui, sans-serif', 58);
    ctx.fillText(value || '—', x, y + 62);
  });
  // Address + signature + donor.
  const ay = y + 128;
  ctx.fillStyle = st.accent;
  ctx.font = '700 34px system-ui, sans-serif';
  ctx.fillText('ADDRESS', 680, ay);
  ctx.fillStyle = st.ink;
  ctx.font = '600 50px system-ui, sans-serif';
  drawWrapped(ctx, f.address, 680, ay + 56, 620, 54, 2);
  ctx.font = 'italic 600 64px "Segoe Script", "Brush Script MT", cursive';
  ctx.fillStyle = '#334155';
  const sig = f.name.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  fitFont(ctx, sig, 560, 'italic 600', '"Segoe Script", "Brush Script MT", cursive', 64);
  ctx.fillText(sig, 1360, ay + 70);
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(1360, ay + 92); ctx.lineTo(1940, ay + 92); ctx.stroke();
  if (f.donor) {
    ctx.fillStyle = '#dc2626';
    ctx.font = '700 44px system-ui, sans-serif';
    ctx.fillText('♥ ORGAN DONOR', 1360, ay + 148);
  }
  // Roleplay notice strip — on every export, by design.
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, H - 96, W, 96);
  ctx.fillStyle = '#fbbf24';
  ctx.textAlign = 'center';
  fitFont(ctx, 'ROLEPLAY ID · NOT A GOVERNMENT DOCUMENT', W - 160, '800', 'system-ui, sans-serif', 54);
  ctx.fillText('ROLEPLAY ID · NOT A GOVERNMENT DOCUMENT', W / 2, H - 34);
  ctx.textAlign = 'left';
  ctx.restore();
}

function IdCardTool() {
  const [stateId, setStateId] = useState('leonida');
  const [typeId, setTypeId] = useState('driver');
  const [fields, setFields] = useState<IdFields>(() => sampleId(makeRng('id-card1'), 'leonida'));
  const [status, setStatus] = useState('');
  const photo = usePhoto();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const set = (k: keyof IdFields) => (v: string) => setFields((p) => ({ ...p, [k]: v }));

  const switchState = (id: string) => {
    setStateId(id);
    setFields((p) => ({ ...p, number: p.number.replace(/^(LE|SA|VC)/, ID_STATES[id].prefix) }));
  };
  const reroll = () => setFields(sampleId(makeRng(`id-${Date.now()}-${Math.random()}`), stateId));

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) drawIdCard(ctx, stateId, typeId, fields, photo);
  }, [stateId, typeId, fields, photo.img, photo.zoom, photo.ox, photo.oy]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="State" value={stateId} onChange={switchState}
          options={Object.entries(ID_STATES).map(([id, s]) => [id, s.label] as [string, string])} />
        <Seg label="Card type" value={typeId} onChange={setTypeId}
          options={Object.entries(ID_TYPES).map(([id, t]) => [id, t.label] as [string, string])} />
      </div>
      <PhotoField photo={photo} label="Character photo (head-and-shoulders screenshot)" />
      <div className="grid gap-3 sm:grid-cols-3">
        <TextField label="Name" value={fields.name} onChange={set('name')} />
        <TextField label="Date of birth" value={fields.dob} onChange={set('dob')} placeholder="MM/DD/YYYY" />
        <TextField label="License / permit number" value={fields.number} onChange={set('number')} />
        <TextField label="Sex" value={fields.sex} onChange={set('sex')} />
        <TextField label="Height" value={fields.height} onChange={set('height')} />
        <TextField label="Weight" value={fields.weight} onChange={set('weight')} />
        <TextField label="Eyes" value={fields.eyes} onChange={set('eyes')} />
        <TextField label="Hair" value={fields.hair} onChange={set('hair')} />
        <TextField label="Issued" value={fields.issued} onChange={set('issued')} />
        <TextField label="Expires" value={fields.expires} onChange={set('expires')} />
        <label className="flex min-h-[44px] items-center gap-2 text-xs font-medium">
          <input type="checkbox" checked={fields.donor} className="h-4 w-4 accent-red-600"
            onChange={(e) => setFields((p) => ({ ...p, donor: e.target.checked }))} />
          Organ donor mark
        </label>
      </div>
      <AreaField label="Address" value={fields.address} onChange={set('address')} rows={2} />
      <Preview canvasRef={canvasRef} w={2024} h={1276} label="Roleplay ID card preview" />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${btnCls} ${btnOff}`} onClick={reroll}>Reroll sample</button>
        <button type="button" className={`${btnCls} ${btnOn}`}
          onClick={() => exportPng(canvasRef.current, 'rp-id-card.png', setStatus)}>Download PNG (2024 × 1276)</button>
        <button type="button" className={`${btnCls} ${btnOff}`}
          onClick={() => copyPng(canvasRef.current, setStatus)}>Copy PNG</button>
      </div>
      {status && <p className="text-xs" role="status">{status}</p>}
      <p className={hintCls}>A roleplay prop for GTA's fictional states — no barcode, stripe, hologram or seal, and the roleplay notice is printed on every export. Only use screenshots of your own character, never photos of real people or real IDs.</p>
    </div>
  );
}

/* ---------------- business card maker ---------------- */

const CARD_LOOKS: Record<string, { label: string; bg: string; ink: string; accent: string; sub: string }> = {
  minimalist: { label: 'Minimalist', bg: '#111827', ink: '#f9fafb', accent: '#38bdf8', sub: '#9ca3af' },
  luxury: { label: 'Luxury', bg: '#0a0a0a', ink: '#f5e7c1', accent: '#c9a227', sub: '#a89a72' },
  criminal: { label: 'Criminal', bg: '#18181b', ink: '#fafafa', accent: '#dc2626', sub: '#a1a1aa' },
  corporate: { label: 'Corporate', bg: '#ffffff', ink: '#0f2a52', accent: '#2563eb', sub: '#64748b' },
  department: { label: 'Department', bg: '#12263f', ink: '#ffffff', accent: '#f5c542', sub: '#b8c7da' },
  'vice-city': { label: 'Vice City', bg: '#1b1035', ink: '#ffffff', accent: '#ff2e88', sub: '#c4b5fd' },
  custom: { label: 'Custom', bg: '#14532d', ink: '#ffffff', accent: '#facc15', sub: '#bbf7d0' },
};
interface BizFields { name: string; org: string; title: string; phone: string; email: string; web: string; tagline: string; address: string }
const BIZ_SAMPLES: Record<string, BizFields[]> = {
  minimalist: [
    { name: 'Maya Chen', org: 'PixelForge Studio', title: 'Creative Director', phone: '(305) 555-0142', email: 'maya@pixelforge.gg', web: 'pixelforge.gg', tagline: 'Brands built overnight.', address: '400 Ocean Drive, Vice City' },
    { name: 'Devon Park', org: 'Northloop Labs', title: 'Founder', phone: '(213) 555-0198', email: 'devon@northloop.io', web: 'northloop.io', tagline: 'Software for server owners.', address: '1200 Vespucci Blvd, Los Santos' },
  ],
  luxury: [
    { name: 'Adrian Vale', org: 'Vale & Crown', title: 'Private Broker', phone: '(305) 555-0117', email: 'adrian@valecrown.com', web: 'valecrown.com', tagline: 'Discretion is the product.', address: '1 Starfish Island, Vice City' },
    { name: 'Celeste Moreau', org: 'Maison Moreau', title: 'Owner', phone: '(310) 555-0163', email: 'celeste@maisonmoreau.com', web: 'maisonmoreau.com', tagline: 'By appointment only.', address: 'Portola Drive, Rockford Hills' },
  ],
  criminal: [
    { name: 'Rico Alvarez', org: 'Alvarez Imports', title: 'Logistics', phone: '(305) 555-0171', email: 'rico@alvarezimports.com', web: '@rico.imports', tagline: 'No questions. Fast delivery.', address: 'Warehouse 9, Viceport' },
    { name: 'Viktor Petrov', org: 'Petrov Auto Export', title: 'Director', phone: '(213) 555-0129', email: 'v@petrovexport.com', web: 'petrovexport.com', tagline: 'Cars in. Cars out. Cash.', address: 'Elysian Island, Los Santos' },
  ],
  corporate: [
    { name: 'Sarah Mitchell', org: 'Maze Bank Tower', title: 'Account Manager', phone: '(213) 555-0104', email: 's.mitchell@mazebank.com', web: 'mazebank.com', tagline: 'Your money, working harder.', address: 'Maze Bank Tower, Pillbox Hill' },
    { name: 'James Okafor', org: 'Ocean Drive Realty', title: 'Senior Agent', phone: '(305) 555-0155', email: 'james@oceandriverealty.com', web: 'oceandriverealty.com', tagline: 'Keys to the coast.', address: '880 Ocean Drive, Vice City' },
  ],
  department: [
    { name: 'Ofc. Dana Reyes', org: 'Los Santos Police Dept.', title: 'Patrol Officer · Badge 4471', phone: '(213) 555-0147', email: 'd.reyes@lspd.sa.gov', web: 'lspd.sa.gov', tagline: 'To protect and serve.', address: 'Mission Row Station, Los Santos' },
    { name: 'Dr. Priya Nair', org: 'Pillbox Hill Medical', title: 'EMS Supervisor', phone: '(213) 555-0182', email: 'p.nair@pillboxmed.com', web: 'pillboxmed.com', tagline: 'We answer when it matters.', address: 'Pillbox Hill, Los Santos' },
    { name: 'Sgt. Cole Brandt', org: 'Blaine County Sheriff', title: 'Sergeant · Badge 112', phone: '(760) 555-0136', email: 'c.brandt@bcso.sa.gov', web: 'bcso.sa.gov', tagline: 'County line, our line.', address: 'Sandy Shores Station, Blaine County' },
  ],
  'vice-city': [
    { name: 'Tony Marchetti', org: 'Malibu Club', title: 'Owner / Host', phone: '(305) 555-0190', email: 'tony@malibuclub.vc', web: '@malibuclubvc', tagline: 'Neon nights, every night.', address: 'Malibu Club, Vice City Beach' },
    { name: 'Lola Fontaine', org: 'Neon Palms Rentals', title: 'Manager', phone: '(305) 555-0121', email: 'lola@neonpalms.com', web: 'neonpalms.com', tagline: 'Convertibles by the hour.', address: 'Washington Ave, Vice City' },
  ],
  custom: [
    { name: 'Alex Morgan', org: "Benny's Original Motor Works", title: 'Master Mechanic', phone: '(213) 555-0177', email: 'alex@bennysomw.com', web: 'bennysomw.com', tagline: 'Lowriders done right.', address: 'Strawberry Ave, Los Santos' },
  ],
};
const initials = (org: string) => org.replace(/[^A-Za-z ]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'RP';

function drawBizSide(ctx: Ctx, side: 'front' | 'back', look: { bg: string; ink: string; accent: string; sub: string },
  f: BizFields, logo: HTMLImageElement | null, oy: number) {
  const W = 2100; const H = 1200;
  ctx.save();
  ctx.translate(0, oy);
  ctx.fillStyle = look.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = look.accent;
  ctx.fillRect(0, 0, W, 26);
  ctx.fillRect(0, H - 26, W, 26);
  const logoBox = (x: number, y: number, s: number) => {
    if (logo) {
      ctx.save(); rr(ctx, x, y, s, s, 36); ctx.clip();
      const scale = Math.max(s / logo.naturalWidth, s / logo.naturalHeight);
      ctx.drawImage(logo, x + (s - logo.naturalWidth * scale) / 2, y + (s - logo.naturalHeight * scale) / 2,
        logo.naturalWidth * scale, logo.naturalHeight * scale);
      ctx.restore();
    } else {
      ctx.strokeStyle = look.accent; ctx.lineWidth = 8;
      rr(ctx, x, y, s, s, 36); ctx.stroke();
      ctx.fillStyle = look.accent;
      ctx.textAlign = 'center';
      ctx.font = `800 ${s * 0.42}px system-ui, sans-serif`;
      ctx.fillText(initials(f.org), x + s / 2, y + s * 0.66);
      ctx.textAlign = 'left';
    }
  };
  if (side === 'front') {
    logoBox(140, 150, 300);
    ctx.fillStyle = look.ink;
    fitFont(ctx, f.org || 'Your Business', 1450, '800', 'system-ui, sans-serif', 118);
    ctx.fillText(f.org || 'Your Business', 140, 620);
    ctx.fillStyle = look.accent;
    ctx.fillRect(144, 660, 320, 10);
    ctx.fillStyle = look.ink;
    fitFont(ctx, f.name || 'Your Name', 1200, '700', 'system-ui, sans-serif', 84);
    ctx.fillText(f.name || 'Your Name', 140, 790);
    ctx.fillStyle = look.sub;
    fitFont(ctx, f.title || '', 1200, '500', 'system-ui, sans-serif', 58);
    ctx.fillText(f.title || '', 140, 872);
    ctx.font = '500 54px system-ui, sans-serif';
    const contact = [f.phone, f.email, f.web].filter((v) => clean(v)).join('   ·   ');
    fitFont(ctx, contact, W - 280, '500', 'system-ui, sans-serif', 54);
    ctx.fillText(contact, 140, 1040);
  } else {
    logoBox(W / 2 - 130, 130, 260);
    ctx.textAlign = 'center';
    ctx.fillStyle = look.ink;
    fitFont(ctx, f.tagline || f.org, W - 320, 'italic 700', 'Georgia, serif', 96);
    drawWrapped(ctx, f.tagline || f.org, W / 2, 600, W - 320, 112, 2);
    ctx.fillStyle = look.sub;
    ctx.font = '500 56px system-ui, sans-serif';
    if (clean(f.address)) ctx.fillText(f.address, W / 2, 920);
    if (clean(f.web)) { ctx.fillStyle = look.accent; ctx.fillText(f.web, W / 2, 1010); }
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function BusinessCardTool() {
  const [lookId, setLookId] = useState('minimalist');
  const [fields, setFields] = useState<BizFields>(BIZ_SAMPLES.minimalist[0]);
  const [custom, setCustom] = useState({ bg: '#14532d', ink: '#ffffff', accent: '#facc15' });
  const [status, setStatus] = useState('');
  const logo = usePhoto();
  const frontRef = useRef<HTMLCanvasElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const set = (k: keyof BizFields) => (v: string) => setFields((p) => ({ ...p, [k]: v }));
  const look = lookId === 'custom'
    ? { ...CARD_LOOKS.custom, bg: custom.bg, ink: custom.ink, accent: custom.accent, sub: custom.ink }
    : CARD_LOOKS[lookId];

  const switchLook = (id: string) => {
    setLookId(id);
    setFields(BIZ_SAMPLES[id][0]);
  };
  const reroll = () => {
    const pool = BIZ_SAMPLES[lookId];
    setFields(pool[Math.floor(Math.random() * pool.length)]);
  };
  const vcard = [
    'BEGIN:VCARD', 'VERSION:3.0', `FN:${fields.name}`, `ORG:${fields.org}`, `TITLE:${fields.title}`,
    `TEL;TYPE=CELL:${fields.phone}`, `EMAIL:${fields.email}`, `URL:${fields.web}`,
    `ADR:;;${fields.address};;;;`, `NOTE:${fields.tagline}`, 'END:VCARD',
  ].join('\n');

  useEffect(() => {
    const fc = frontRef.current?.getContext('2d');
    const bc = backRef.current?.getContext('2d');
    if (fc) drawBizSide(fc, 'front', look, fields, logo.img, 0);
    if (bc) drawBizSide(bc, 'back', look, fields, logo.img, 0);
  }, [lookId, custom, fields, logo.img]); // eslint-disable-line react-hooks/exhaustive-deps

  const downloadBoth = () => {
    const c = document.createElement('canvas');
    c.width = 2100; c.height = 2480;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawBizSide(ctx, 'front', look, fields, logo.img, 0);
    drawBizSide(ctx, 'back', look, fields, logo.img, 1280);
    exportPng(c, 'rp-business-card-both.png', setStatus);
  };

  return (
    <div className="space-y-4">
      <Seg label="Look" value={lookId} onChange={switchLook}
        options={Object.entries(CARD_LOOKS).map(([id, l]) => [id, l.label] as [string, string])} />
      {lookId === 'custom' && (
        <div className="grid gap-3 sm:grid-cols-3">
          {([['bg', 'Background'], ['ink', 'Text'], ['accent', 'Accent']] as const).map(([k, l]) => (
            <label key={k} className="block">
              <span className={labelCls}>{l} colour</span>
              <input type="color" value={custom[k]} aria-label={`${l} colour`}
                className="h-11 w-full cursor-pointer rounded-lg border border-neutral-200 dark:border-neutral-800 bg-transparent"
                onChange={(e) => setCustom((p) => ({ ...p, [k]: e.target.value }))} />
            </label>
          ))}
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Name" value={fields.name} onChange={set('name')} />
        <TextField label="Organisation" value={fields.org} onChange={set('org')} />
        <TextField label="Title" value={fields.title} onChange={set('title')} />
        <TextField label="Phone (555 keeps it fictional)" value={fields.phone} onChange={set('phone')} />
        <TextField label="Email" value={fields.email} onChange={set('email')} />
        <TextField label="Website / social handle" value={fields.web} onChange={set('web')} />
        <TextField label="Tagline (back)" value={fields.tagline} onChange={set('tagline')} />
        <TextField label="Address (back)" value={fields.address} onChange={set('address')} />
      </div>
      <PhotoField photo={logo} label="Logo (a monogram stands in until you add one)" />
      <div className="grid gap-3 md:grid-cols-2">
        <div><span className={labelCls}>Front</span>
          <Preview canvasRef={frontRef} w={2100} h={1200} label="Business card front preview" /></div>
        <div><span className={labelCls}>Back</span>
          <Preview canvasRef={backRef} w={2100} h={1200} label="Business card back preview" /></div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${btnCls} ${btnOff}`} onClick={reroll}>Reroll business</button>
        <button type="button" className={`${btnCls} ${btnOn}`}
          onClick={() => exportPng(frontRef.current, 'rp-business-card-front.png', setStatus)}>Front PNG</button>
        <button type="button" className={`${btnCls} ${btnOff}`}
          onClick={() => exportPng(backRef.current, 'rp-business-card-back.png', setStatus)}>Back PNG</button>
        <button type="button" className={`${btnCls} ${btnOff}`} onClick={downloadBoth}>Both sides PNG</button>
        <button type="button" className={`${btnCls} ${btnOff}`}
          onClick={() => { downloadBlob(new Blob([vcard], { type: 'text/vcard' }), 'rp-contact.vcf'); setStatus('Downloaded rp-contact.vcf.'); }}>Download .vcf</button>
        <button type="button" className={`${btnCls} ${btnOff}`}
          onClick={() => copyText(vcard, setStatus, 'the vCard')}>Copy vCard</button>
      </div>
      {status && <p className="text-xs" role="status">{status}</p>}
      <p className={hintCls}>Each side exports at 2100 × 1200 (3.5 × 2 in at 600 dpi) with no watermark — front for a FiveM inventory item, both sides for Discord. Reroll numbers use 555, set aside for fiction.</p>
    </div>
  );
}

/* ---------------- mugshot generator ---------------- */

const DEPTS: Record<string, { label: string; full: string; badge: 'shield' | 'star'; officers: string[] }> = {
  LSPD: { label: 'LSPD', full: 'LOS SANTOS POLICE DEPARTMENT', badge: 'shield', officers: ['Ofc. Reyes', 'Ofc. Park', 'Sgt. Malone', 'Ofc. Brooks'] },
  BCSO: { label: 'BCSO', full: "BLAINE COUNTY SHERIFF'S OFFICE", badge: 'star', officers: ['Dep. Cole', 'Dep. Ruiz', 'Sgt. Brandt', 'Dep. Foster'] },
  SASP: { label: 'SASP', full: 'SAN ANDREAS STATE POLICE', badge: 'shield', officers: ['Tpr. Hale', 'Tpr. Nguyen', 'Sgt. Voss', 'Tpr. Ellis'] },
  VCPD: { label: 'VCPD', full: 'VICE CITY POLICE DEPARTMENT', badge: 'shield', officers: ['Det. Crockett', 'Ofc. Vega', 'Sgt. Marino', 'Ofc. Fontaine'] },
  LCPD: { label: 'LCPD', full: 'LEONIDA CITY POLICE DEPARTMENT', badge: 'star', officers: ['Ofc. Delaney', 'Dep. Osei', 'Sgt. Whitfield', 'Ofc. Tran'] },
};
const CHARGE_BANK: Array<{ name: string; level: 'Felony' | 'Misdemeanour' }> = [
  { name: 'Grand theft auto', level: 'Felony' }, { name: 'Armed robbery', level: 'Felony' },
  { name: 'Felony evading', level: 'Felony' }, { name: 'Possession with intent', level: 'Felony' },
  { name: 'Assault on an officer', level: 'Felony' }, { name: 'Illegal firearm possession', level: 'Felony' },
  { name: 'Burglary', level: 'Felony' }, { name: 'Kidnapping', level: 'Felony' },
  { name: 'Reckless driving', level: 'Misdemeanour' }, { name: 'Trespassing', level: 'Misdemeanour' },
  { name: 'Disorderly conduct', level: 'Misdemeanour' }, { name: 'Resisting arrest', level: 'Misdemeanour' },
  { name: 'Speeding (40+ over)', level: 'Misdemeanour' }, { name: 'Public intoxication', level: 'Misdemeanour' },
  { name: 'Shoplifting', level: 'Misdemeanour' }, { name: 'Driving without a license', level: 'Misdemeanour' },
];
interface MugFields {
  name: string; number: string; date: string; time: string; dob: string; sex: string;
  height: string; weight: string; officer: string; bail: string; property: string; remarks: string;
}
function sampleMug(rng: Rng, deptId: string): { fields: MugFields; charges: string[] } {
  const person = makePerson(rng);
  const charges = rng.pickN(CHARGE_BANK, rng.int(2, 4)).map((c) => c.name);
  const felonies = charges.filter((n) => CHARGE_BANK.find((c) => c.name === n)?.level === 'Felony').length;
  return {
    charges,
    fields: {
      name: person.full.toUpperCase(),
      number: `${deptId}-2026-${digits(rng, 6)}`,
      date: dateStr(rng, 2026, 2026),
      time: `${String(rng.int(0, 23)).padStart(2, '0')}:${String(rng.int(0, 59)).padStart(2, '0')}`,
      dob: dateStr(rng, 1980, 2005),
      sex: person.gender === 'male' ? 'M' : 'F',
      height: `${rng.int(5, 6)}'-${String(rng.int(0, 11)).padStart(2, '0')}"`,
      weight: `${rng.int(120, 250)} lb`,
      officer: rng.pick(DEPTS[deptId].officers),
      bail: `$${(felonies * rng.int(15, 40) + rng.int(2, 9)) * 1000}`,
      property: rng.pick(['Phone, wallet, keys', 'Phone, $240 cash, watch', 'Backpack, phone, lockpicks (seized)', 'Wallet, lighter, car keys']),
      remarks: rng.pick(['Cooperative during booking.', 'Requested a lawyer; interview ended.', 'Medical cleared at Pillbox Hill.', 'Known associate of a flagged crew.']),
    },
  };
}

function drawBadge(ctx: Ctx, kind: 'shield' | 'star', cx: number, cy: number, s: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  if (kind === 'shield') {
    ctx.moveTo(cx, cy - s);
    ctx.lineTo(cx + s * 0.8, cy - s * 0.6);
    ctx.lineTo(cx + s * 0.8, cy + s * 0.2);
    ctx.quadraticCurveTo(cx + s * 0.8, cy + s * 0.8, cx, cy + s);
    ctx.quadraticCurveTo(cx - s * 0.8, cy + s * 0.8, cx - s * 0.8, cy + s * 0.2);
    ctx.lineTo(cx - s * 0.8, cy - s * 0.6);
  } else {
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? s : s * 0.45;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = cx + Math.cos(a) * r; const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fill();
}

function drawMugshot(ctx: Ctx, layout: string, deptId: string, f: MugFields, charges: string[], photo: Photo) {
  const W = 1800; const H = 2400;
  const dept = DEPTS[deptId];
  ctx.clearRect(0, 0, W, H);
  if (layout === 'board') {
    ctx.fillStyle = '#2b2f36'; ctx.fillRect(0, 0, W, H);
    // Height chart.
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.fillStyle = '#e5e7eb';
    ctx.font = '600 44px system-ui, sans-serif';
    for (let ft = 4; ft <= 6; ft++) {
      for (let inch = 0; inch < 12; inch += 2) {
        if (ft === 6 && inch > 6) break;
        const total = ft * 12 + inch;
        const y = 1900 - (total - 48) * 52;
        ctx.lineWidth = inch === 0 ? 6 : 3;
        ctx.beginPath(); ctx.moveTo(90, y); ctx.lineTo(inch === 0 ? 1710 : 420, y); ctx.stroke();
        if (inch === 0 || inch === 6) ctx.fillText(`${ft}'${inch}"`, 110, y - 14);
      }
    }
    photoBox(ctx, photo.img, 430, 180, 940, 1420, photo.zoom, photo.ox, photo.oy, '#4b5563', '#9ca3af', 'SAMPLE CHARACTER');
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 40px ui-monospace, monospace';
    ctx.fillText(`${f.date}  ${f.time}:00`, 90, 100);
    ctx.textAlign = 'right';
    ctx.fillText('CAM 04 · BOOKING', W - 90, 100);
    ctx.textAlign = 'left';
    // Letter-board placard.
    ctx.fillStyle = '#111827'; rr(ctx, 240, 1780, 1320, 470, 24); ctx.fill();
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 6; rr(ctx, 240, 1780, 1320, 470, 24); ctx.stroke();
    ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center';
    fitFont(ctx, dept.full, 1240, '800', 'system-ui, sans-serif', 64);
    ctx.fillText(dept.full, W / 2, 1880);
    ctx.font = '700 76px ui-monospace, monospace';
    fitFont(ctx, f.number, 1240, '700', 'ui-monospace, monospace', 76);
    ctx.fillText(f.number, W / 2, 1990);
    fitFont(ctx, f.name, 1240, '700', 'ui-monospace, monospace', 72);
    ctx.fillText(f.name, W / 2, 2096);
    ctx.font = '600 56px ui-monospace, monospace';
    ctx.fillText(f.date, W / 2, 2188);
    ctx.textAlign = 'left';
  } else if (layout === 'sheet') {
    ctx.fillStyle = '#f8f7f2'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#12263f'; ctx.fillRect(0, 0, W, 300);
    drawBadge(ctx, dept.badge, 180, 150, 95, '#f5c542');
    ctx.fillStyle = '#ffffff';
    fitFont(ctx, dept.full, 1380, '800', 'system-ui, sans-serif', 72);
    ctx.fillText(dept.full, 330, 140);
    ctx.font = '600 52px system-ui, sans-serif';
    ctx.fillText('BOOKING / INTAKE SHEET', 330, 222);
    photoBox(ctx, photo.img, 80, 380, 620, 720, photo.zoom, photo.ox, photo.oy, '#d6d3cd', '#78716c', 'SAMPLE CHARACTER');
    const rows: Array<[string, string]> = [
      ['Name', f.name], ['Booking no.', f.number], ['Date / time', `${f.date} · ${f.time}`],
      ['Date of birth', f.dob], ['Sex', f.sex], ['Height', f.height], ['Weight', f.weight],
      ['Arresting officer', f.officer], ['Bail', f.bail],
    ];
    let y = 420;
    for (const [label, value] of rows) {
      ctx.fillStyle = '#57534e'; ctx.font = '700 38px system-ui, sans-serif';
      ctx.fillText(label.toUpperCase(), 770, y);
      ctx.fillStyle = '#1c1917';
      fitFont(ctx, value || '—', 620, '700', 'system-ui, sans-serif', 54);
      ctx.fillText(value || '—', 770, y + 60);
      y += 100;
    }
    // Fingerprint strip.
    ctx.fillStyle = '#e7e5e0'; rr(ctx, 1460, 380, 260, 1180, 16); ctx.fill();
    ctx.fillStyle = '#44403c'; ctx.font = '700 32px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('PRINTS', 1590, 440);
    const fingers = ['R THUMB', 'R INDEX', 'R MIDDLE', 'R RING', 'L THUMB', 'L INDEX'];
    fingers.forEach((label, i) => {
      const cy = 560 + i * 168;
      ctx.strokeStyle = '#292524'; ctx.lineWidth = 4;
      for (let r = 12; r <= 52; r += 10) {
        ctx.beginPath(); ctx.ellipse(1590, cy, r * 0.78, r, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#44403c'; ctx.font = '600 28px system-ui, sans-serif';
      ctx.fillText(label, 1590, cy + 84);
    });
    ctx.textAlign = 'left';
    // Charges.
    let cy2 = 1400;
    ctx.fillStyle = '#12263f'; ctx.font = '800 56px system-ui, sans-serif';
    ctx.fillText('CHARGES', 80, cy2);
    cy2 += 30;
    for (const name of charges.slice(0, 5)) {
      const level = CHARGE_BANK.find((c) => c.name === name)?.level;
      cy2 += 74;
      ctx.fillStyle = '#1c1917';
      fitFont(ctx, `• ${name}`, 940, '600', 'system-ui, sans-serif', 54);
      ctx.fillText(`• ${name}`, 80, cy2);
      if (level) {
        ctx.fillStyle = level === 'Felony' ? '#b91c1c' : '#b45309';
        ctx.font = '800 36px system-ui, sans-serif';
        ctx.fillText(level.toUpperCase(), 1070, cy2);
      }
    }
    cy2 += 92;
    ctx.fillStyle = '#57534e'; ctx.font = '700 38px system-ui, sans-serif';
    ctx.fillText('PROPERTY', 80, cy2);
    ctx.fillStyle = '#1c1917'; ctx.font = '500 50px system-ui, sans-serif';
    cy2 = drawWrapped(ctx, f.property, 80, cy2 + 62, 1300, 60, 1) + 40;
    ctx.fillStyle = '#57534e'; ctx.font = '700 38px system-ui, sans-serif';
    ctx.fillText('REMARKS', 80, cy2);
    ctx.fillStyle = '#1c1917'; ctx.font = '500 50px system-ui, sans-serif';
    drawWrapped(ctx, f.remarks, 80, cy2 + 62, 1300, 60, 2);
    ctx.fillStyle = '#78716c'; ctx.font = '500 36px system-ui, sans-serif';
    ctx.fillText('Roleplay booking record — fictional department, fictional suspect.', 80, H - 60);
  } else {
    // Busted screen.
    const grad = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 1500);
    grad.addColorStop(0, '#3f3f46'); grad.addColorStop(1, '#09090b');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    photoBox(ctx, photo.img, 330, 240, 1140, 1180, photo.zoom, photo.ox, photo.oy, '#52525b', '#a1a1aa', 'SAMPLE CHARACTER');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dc2626';
    ctx.font = '900 300px system-ui, sans-serif';
    ctx.fillText('BUSTED', W / 2, 1760);
    ctx.fillStyle = '#ffffff';
    fitFont(ctx, dept.full, 1560, '800', 'system-ui, sans-serif', 66);
    ctx.fillText(dept.full, W / 2, 1880);
    fitFont(ctx, f.name, 1560, '700', 'system-ui, sans-serif', 72);
    ctx.fillText(f.name, W / 2, 1980);
    ctx.fillStyle = '#d4d4d8'; ctx.font = '600 54px ui-monospace, monospace';
    ctx.fillText(`${f.number} · ${f.date} ${f.time}`, W / 2, 2070);
    ctx.font = '500 48px system-ui, sans-serif';
    drawWrapped(ctx, charges.join(' · '), W / 2, 2160, 1500, 60, 3);
    ctx.textAlign = 'left';
  }
}

function MugshotTool() {
  const [layout, setLayout] = useState('board');
  const [deptId, setDeptId] = useState('LSPD');
  const [fields, setFields] = useState<MugFields>(() => sampleMug(makeRng('mugshot1'), 'LSPD').fields);
  const [charges, setCharges] = useState<string[]>(() => sampleMug(makeRng('mugshot1'), 'LSPD').charges);
  const [custom, setCustom] = useState('');
  const [prev, setPrev] = useState<{ fields: MugFields; charges: string[] } | null>(null);
  const [status, setStatus] = useState('');
  const photo = usePhoto();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const set = (k: keyof MugFields) => (v: string) => setFields((p) => ({ ...p, [k]: v }));
  const allCharges = [...charges, ...custom.split(',').map((s) => clean(s)).filter(Boolean)];

  const switchDept = (id: string) => {
    setDeptId(id);
    setFields((p) => ({ ...p, number: p.number.replace(/^(LSPD|BCSO|SASP|VCPD|LCPD)/, id) }));
  };
  const reroll = () => {
    setPrev({ fields, charges });
    const next = sampleMug(makeRng(`mug-${Date.now()}-${Math.random()}`), deptId);
    setFields(next.fields); setCharges(next.charges); setCustom('');
  };
  const undo = () => {
    if (!prev) return;
    setFields(prev.fields); setCharges(prev.charges); setPrev(null);
  };
  const toggleCharge = (name: string) =>
    setCharges((p) => (p.includes(name) ? p.filter((c) => c !== name) : [...p, name]));

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) drawMugshot(ctx, layout, deptId, fields, allCharges, photo);
  }, [layout, deptId, fields, charges, custom, photo.img, photo.zoom, photo.ox, photo.oy]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Layout" value={layout} onChange={setLayout}
          options={[['board', 'Height board'], ['sheet', 'Booking sheet'], ['busted', 'Busted screen']]} />
        <Seg label="Department" value={deptId} onChange={switchDept}
          options={Object.entries(DEPTS).map(([id, d]) => [id, d.label] as [string, string])} />
      </div>
      <PhotoField photo={photo} label="Character photo (facing the camera; a cut-out PNG lines up with the height chart)" />
      <div className="grid gap-3 sm:grid-cols-3">
        <TextField label="Name" value={fields.name} onChange={set('name')} />
        <TextField label="Booking number" value={fields.number} onChange={set('number')} />
        <TextField label="Date" value={fields.date} onChange={set('date')} />
        <TextField label="Booking time" value={fields.time} onChange={set('time')} />
        <TextField label="Date of birth" value={fields.dob} onChange={set('dob')} />
        <TextField label="Sex" value={fields.sex} onChange={set('sex')} />
        <TextField label="Height" value={fields.height} onChange={set('height')} />
        <TextField label="Weight" value={fields.weight} onChange={set('weight')} />
        <TextField label="Arresting officer" value={fields.officer} onChange={set('officer')} />
        <TextField label="Bail" value={fields.bail} onChange={set('bail')} />
        <TextField label="Property" value={fields.property} onChange={set('property')} />
        <TextField label="Remarks" value={fields.remarks} onChange={set('remarks')} />
      </div>
      <div>
        <span className={labelCls}>Charges (tap to toggle)</span>
        <div className="flex flex-wrap gap-2">
          {CHARGE_BANK.map((c) => (
            <button key={c.name} type="button" aria-pressed={charges.includes(c.name)}
              className={`${btnCls} ${charges.includes(c.name) ? btnOn : btnOff}`}
              onClick={() => toggleCharge(c.name)}>{c.name}</button>
          ))}
        </div>
        <div className="mt-3">
          <TextField label="Your own charges (comma-separated)" value={custom} onChange={setCustom} placeholder="e.g. Street racing, Evading on foot" />
        </div>
      </div>
      <div className="mx-auto max-w-xl">
        <Preview canvasRef={canvasRef} w={1800} h={2400} label="Mugshot preview" />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${btnCls} ${btnOff}`} onClick={reroll}>Reroll booking</button>
        <button type="button" className={`${btnCls} ${btnOff}`} onClick={undo} disabled={!prev}>Undo reroll</button>
        <button type="button" className={`${btnCls} ${btnOn}`}
          onClick={() => exportPng(canvasRef.current, 'rp-mugshot.png', setStatus)}>Download PNG (1800 × 2400)</button>
        <button type="button" className={`${btnCls} ${btnOff}`}
          onClick={() => copyPng(canvasRef.current, setStatus)}>Copy PNG</button>
      </div>
      {status && <p className="text-xs" role="status">{status}</p>}
      <p className={hintCls}>Ready for an MDT record, a Discord arrest log or a court case. Only use screenshots of your own character, never photos of real people.</p>
    </div>
  );
}

/* ---------------- newspaper maker ---------------- */

const PAPERS: Record<string, { label: string; masthead: string; tagline: string; edition: string; price: string; city: string; weather: string; accent: string; condensed: boolean }> = {
  weazel: { label: 'The Weazel News', masthead: 'The Weazel News', tagline: 'Fair, Balanced, Unafraid', edition: 'Morning Edition', price: '$2.00', city: 'LOS SANTOS', weather: 'Sunny, 84°F · Light coastal breeze', accent: '#b91c1c', condensed: false },
  meteor: { label: 'The LS Meteor', masthead: 'The LS Meteor', tagline: 'Truth. Speed. Scandal.', edition: 'Early Edition', price: '$1.50', city: 'LOS SANTOS', weather: 'Clear, 79°F · Smog by noon', accent: '#1d4ed8', condensed: false },
  gazette: { label: 'Vice City Gazette', masthead: 'Vice City Gazette', tagline: 'The Sunshine & Shadow', edition: 'Sunday Edition', price: '$2.50', city: 'VICE CITY', weather: 'Humid, 89°F · Afternoon storms', accent: '#0f766e', condensed: false },
  confidential: { label: 'LS Confidential', masthead: 'LS CONFIDENTIAL', tagline: 'You Heard It Here First', edition: 'Late City Final', price: '$1.00', city: 'LOS SANTOS', weather: 'Hot, 91°F · No relief in sight', accent: '#111827', condensed: true },
};
interface NewsFields {
  kicker: string; headline: string; byline: string; lede: string; body: string;
  quote: string; quoteBy: string; side: string; dateline: string; weather: string; ad: string;
}
const NEWS_STORIES: Array<Omit<NewsFields, 'dateline' | 'weather'>> = [
  { kicker: 'CITY HALL', headline: 'Mayor Promises Pothole-Free Streets by Friday, Again',
    byline: 'By Dana Whitfield, Staff Writer',
    lede: 'For the third time this year, City Hall has pledged that every pothole in the downtown grid will be filled by the end of the week — a promise residents greeted with the enthusiasm usually reserved for weather forecasts.',
    body: 'Crews were seen on Vespucci Boulevard at dawn, cones out and coffee in hand, though by mid-morning the only thing filled was the break schedule. The public works director blamed "unprecedented road wear" and a fleet of sports cars that treat speed bumps as suggestions.\n\nTaxi drivers, who know every crater by name, remain unconvinced. One veteran cabbie has started charging a "suspension surcharge" on the airport run and says business has never been better.',
    quote: 'I have driven this route for twenty years. The potholes have names now. We say hello.',
    quoteBy: '— Marisol Vega, Downtown Cab Co.',
    side: 'Diamond Casino announces record jackpot night\nBeach cleanup draws hundreds to Del Perro\nLocal man teaches parrot to do his taxes',
    ad: 'BENNY\'S ORIGINAL MOTOR WORKS — Lowriders, hydraulics, respect. Strawberry Ave. Open late.' },
  { kicker: 'CRIME', headline: 'Daring Daylight Heist Ends in Traffic Jam on the Freeway',
    byline: 'By Marcus Cole, Crime Desk',
    lede: 'A meticulously planned armored truck robbery unraveled on Tuesday when the getaway car joined the same rush-hour traffic as everyone else, giving police a full forty minutes to simply walk up and knock on the window.',
    body: 'Witnesses described the crew as "professional, polite, and completely stuck." The driver reportedly signaled every lane change and let a school bus merge, which investigators say may count in his favor at sentencing.\n\nThe department confirmed all suspects are in custody and the money — every last marked bill — has been recovered. The freeway, meanwhile, remains undefeated.',
    quote: 'They planned for helicopters. They planned for roadblocks. Nobody plans for the 5 PM merge.',
    quoteBy: '— Sgt. R. Malone, LSPD',
    side: 'Jewelry store robbed by man in flip-flops\nPolice dog promoted after record seizure\nCourt date set in marina smuggling case',
    ad: 'AMMU-NATION — Protect what matters. Ranges open 7 days. Licenses checked, no exceptions.' },
  { kicker: 'VICE CITY', headline: 'Neon District Votes to Keep the Lights On All Night',
    byline: 'By Lola Fontaine, Gazette Correspondent',
    lede: 'After a heated council session that ran past midnight — fittingly — the Neon District has voted to keep its famous signs lit around the clock, ending months of debate about sleep, tourists and electricity bills.',
    body: 'Hotel owners argued the glow is the brand; residents countered that their bedrooms have not been dark since 1986. A compromise involving blackout curtains for every apartment on the strip passed with surprising speed.\n\nThe Malibu Club celebrated the vote by staying open an extra hour, which regulars described as "a Tuesday."',
    quote: 'This city does not sleep. It just changes outfits.',
    quoteBy: '— Tony Marchetti, Malibu Club',
    side: 'Speedboat race closes the bay Saturday\nFlamingo population hits record high\nOcean Drive rents climb for ninth year',
    ad: 'NEON PALMS RENTALS — Convertibles by the hour. Washington Ave. Look for the pink sign.' },
  { kicker: 'EXCLUSIVE', headline: 'You Won\'t Believe What Was Found in the Mayor\'s Garage',
    byline: 'By "Scoop" Delgado, LS Confidential',
    lede: 'Sources close to the investigation — and one very talkative valet — tell LS Confidential that the mayor\'s private garage holds not one, not two, but SEVEN identical sports cars, each in a different shade of "midnight."',
    body: 'City Hall calls the collection "a modest hobby." Our photographers call it a showroom. Neighbors report the engines are warmed up every Sunday at dawn, in sequence, like a very expensive orchestra.\n\nThe mayor\'s office declined to comment, then commented at length, then declined again. We will keep asking. That is the job.',
    quote: 'Seven cars. Same car. I have seen things, but I have not seen that.',
    quoteBy: '— Anonymous valet, probably',
    side: 'Celebrity chef\'s secret ingredient revealed\nHaunted pier: locals refuse to fish after dark\nBillionaire buys third yacht, "for guests"',
    ad: '24/7 SUPERMARKET — Open all night, every night. Coffee strong enough to confess to.' },
  { kicker: 'BUSINESS', headline: 'Small Garages, Big Dreams: The Mod Shop Boom',
    byline: 'By Priya Nair, Business Editor',
    lede: 'Independent mod shops are opening faster than the city can issue permits, as a new generation of mechanics bets that drivers would rather trust a neighborhood lift than a dealership waiting room.',
    body: 'Owners cite the same recipe: fair quotes, photos of every part replaced, and coffee that does not taste like solvent. The busiest shops now book two weeks out, and the best painters have waiting lists like surgeons.\n\nEconomists call it a boom. Mechanics call it Tuesday with better tips.',
    quote: 'People bring us their cars and their stories. We fix both, but only charge for the car.',
    quoteBy: '— Alex Morgan, master mechanic',
    side: 'Maze Bank posts record quarterly profit\nFood trucks win late-night permit fight\nNew ferry route to the Keys announced',
    ad: 'LOS SANTOS CUSTOMS — Repairs, resprays, respect. Four locations. No appointment needed.' },
  { kicker: 'WEATHER DESK', headline: 'Heatwave Enters Second Week; Beaches at Capacity',
    byline: 'By Tom Ellery, Weather Desk',
    lede: 'The heatwave gripping the coast entered its second week on Monday, with lifeguards reporting record crowds, record sunscreen sales and at least one man attempting to fry an egg on a supercar hood.',
    body: 'The egg, witnesses confirm, cooked. The car\'s owner was less impressed. Health officials urge residents to hydrate, check on elderly neighbors, and resist the urge to test the pavement with bare feet.\n\nRelief may arrive Thursday in the form of coastal storms, which the surf community has already circled on the calendar in red.',
    quote: 'It is not the heat. It is the humidity, the traffic, and my cousin visiting.',
    quoteBy: '— Beachgoer, Del Perro Pier',
    side: 'Pier ferris wheel gets new lights\nLifeguards rescue inflatable flamingo fleet\nIce cream truck turf war cools down',
    ad: 'BEAN MACHINE COFFEE — Iced drinks all summer. Now with extra ice. You are welcome.' },
];

function newsText(paperId: string, f: NewsFields): string {
  const p = PAPERS[paperId];
  return [
    p.masthead, p.tagline, `${f.dateline} · ${p.edition} · ${p.price}`, '',
    f.kicker, f.headline, f.byline, '', f.lede, '', f.body, '',
    `"${f.quote}" ${f.quoteBy}`, '', 'ALSO INSIDE', f.side, '',
    `Weather: ${f.weather}`, '', f.ad,
  ].join('\n');
}

function drawNewspaper(ctx: Ctx, paperId: string, f: NewsFields) {
  const W = 1240; const H = 1750;
  const p = PAPERS[paperId];
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#fdfcf8'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#111827'; ctx.textAlign = 'center';
  const mastFont = p.condensed ? '"Arial Narrow", Arial, sans-serif' : 'Georgia, "Times New Roman", serif';
  fitFont(ctx, p.masthead, W - 120, '900', mastFont, p.condensed ? 118 : 104);
  ctx.fillText(p.masthead, W / 2, 128);
  ctx.fillStyle = p.accent;
  ctx.font = 'italic 600 40px Georgia, serif';
  ctx.fillText(p.tagline, W / 2, 188);
  ctx.fillStyle = '#111827';
  ctx.fillRect(60, 220, W - 120, 6);
  ctx.fillRect(60, 236, W - 120, 2);
  ctx.textAlign = 'left';
  fitFont(ctx, f.dateline, 440, '600', 'system-ui, sans-serif', 32, 20);
  ctx.fillText(f.dateline, 60, 288);
  ctx.font = '600 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(p.edition, W / 2, 288);
  ctx.textAlign = 'right';
  ctx.fillText(p.price, W - 60, 288);
  ctx.textAlign = 'left';
  ctx.fillRect(60, 308, W - 120, 2);
  // Kicker + headline.
  ctx.fillStyle = p.accent;
  ctx.font = '800 36px system-ui, sans-serif';
  ctx.fillText(f.kicker.toUpperCase(), 60, 372);
  ctx.fillStyle = '#111827';
  const headSize = fitFont(ctx, f.headline, W - 120, '900', mastFont, 84, 40);
  ctx.textAlign = 'center';
  let y = drawWrapped(ctx, f.headline, W / 2, 372 + headSize + 16, W - 120, headSize * 1.12, 3);
  ctx.font = 'italic 600 36px Georgia, serif';
  ctx.fillStyle = '#374151';
  ctx.fillText(f.byline, W / 2, y + 18);
  ctx.textAlign = 'left';
  y += 70;
  // Main column + sidebar.
  const mainX = 60; const mainW = 760;
  const sideX = 870; const sideW = 310;
  ctx.strokeStyle = '#d1d5db'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(845, y); ctx.lineTo(845, 1480); ctx.stroke();
  ctx.fillStyle = '#1f2937';
  ctx.font = '600 40px Georgia, serif';
  let my = drawWrapped(ctx, f.lede, mainX, y + 44, mainW, 52, 6) + 24;
  ctx.font = '400 36px Georgia, serif';
  const bodyCap = Math.max(2, Math.floor((1480 - (clean(f.quote) ? 310 : 0) - my) / 48));
  my = drawWrapped(ctx, f.body, mainX, my, mainW, 48, bodyCap) + 28;
  // Pull quote.
  if (clean(f.quote)) {
    ctx.font = 'italic 700 42px Georgia, serif';
    const qLines = Math.min(3, wrapLines(ctx, `"${f.quote}"`, mainW - 88).length);
    const qH = 64 + qLines * 54 + 56;
    ctx.fillStyle = '#f3f4f6'; rr(ctx, mainX, my, mainW, qH, 12); ctx.fill();
    ctx.fillStyle = p.accent; ctx.fillRect(mainX, my, 10, qH);
    ctx.fillStyle = '#111827';
    ctx.font = 'italic 700 42px Georgia, serif';
    const qy = drawWrapped(ctx, `"${f.quote}"`, mainX + 44, my + 64, mainW - 88, 54, 3);
    ctx.font = '600 34px system-ui, sans-serif';
    ctx.fillStyle = '#4b5563';
    ctx.fillText(f.quoteBy, mainX + 44, qy + 20);
  }
  // Sidebar.
  let sy = y + 44;
  ctx.fillStyle = p.accent;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText('ALSO INSIDE', sideX, sy);
  sy += 24;
  ctx.fillStyle = '#1f2937';
  ctx.font = '600 34px Georgia, serif';
  for (const item of f.side.split('\n').map((s) => clean(s)).filter(Boolean).slice(0, 4)) {
    sy = drawWrapped(ctx, item, sideX, sy + 48, sideW, 44, 3) + 18;
    ctx.fillStyle = '#d1d5db'; ctx.fillRect(sideX, sy - 6, sideW, 2);
    ctx.fillStyle = '#1f2937';
  }
  sy += 30;
  ctx.fillStyle = p.accent;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText('WEATHER', sideX, sy);
  ctx.fillStyle = '#1f2937';
  ctx.font = '500 34px Georgia, serif';
  drawWrapped(ctx, f.weather, sideX, sy + 52, sideW, 44, 4);
  // Ad slot.
  ctx.strokeStyle = '#111827'; ctx.lineWidth = 3;
  rr(ctx, 60, 1520, W - 120, 160, 8); ctx.stroke();
  ctx.fillStyle = '#6b7280';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ADVERTISEMENT', W / 2, 1562);
  ctx.fillStyle = '#111827';
  ctx.font = '700 38px Georgia, serif';
  drawWrapped(ctx, f.ad, W / 2, 1622, W - 220, 48, 2);
  ctx.textAlign = 'left';
}

function NewspaperTool() {
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const [paperId, setPaperId] = useState('weazel');
  const [fields, setFields] = useState<NewsFields>(() => ({
    ...NEWS_STORIES[0],
    dateline: `LOS SANTOS — ${today}`,
    weather: PAPERS.weazel.weather,
  }));
  const [status, setStatus] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const set = (k: keyof NewsFields) => (v: string) => setFields((p) => ({ ...p, [k]: v }));

  const switchPaper = (id: string) => {
    setPaperId(id);
    setFields((p) => ({
      ...p,
      weather: PAPERS[id].weather,
      dateline: `${PAPERS[id].city} — ${today}`,
    }));
  };
  const randomArticle = () => {
    const story = NEWS_STORIES[Math.floor(Math.random() * NEWS_STORIES.length)];
    setFields((p) => ({ ...p, ...story }));
  };

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) drawNewspaper(ctx, paperId, fields);
  }, [paperId, fields]);

  return (
    <div className="space-y-4">
      <Seg label="Paper" value={paperId} onChange={switchPaper}
        options={Object.entries(PAPERS).map(([id, p]) => [id, p.label] as [string, string])} />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Kicker" value={fields.kicker} onChange={set('kicker')} />
        <TextField label="Byline" value={fields.byline} onChange={set('byline')} />
      </div>
      <TextField label="Headline" value={fields.headline} onChange={set('headline')} />
      <AreaField label="Lede" value={fields.lede} onChange={set('lede')} rows={3} />
      <AreaField label="Body (blank line between paragraphs)" value={fields.body} onChange={set('body')} rows={6} />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Pull quote" value={fields.quote} onChange={set('quote')} />
        <TextField label="Quote attribution" value={fields.quoteBy} onChange={set('quoteBy')} />
        <TextField label="Date line" value={fields.dateline} onChange={set('dateline')} />
        <TextField label="Weather" value={fields.weather} onChange={set('weather')} />
      </div>
      <AreaField label="Also inside (one headline per line)" value={fields.side} onChange={set('side')} rows={3} />
      <TextField label="Advertisement" value={fields.ad} onChange={set('ad')} />
      <div className="mx-auto max-w-2xl">
        <Preview canvasRef={canvasRef} w={1240} h={1750} label="Newspaper front page preview" />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${btnCls} ${btnOff}`} onClick={randomArticle}>New random article</button>
        <button type="button" className={`${btnCls} ${btnOn}`}
          onClick={() => exportPng(canvasRef.current, 'rp-newspaper.png', setStatus)}>Download PNG (1240 px wide)</button>
        <button type="button" className={`${btnCls} ${btnOff}`}
          onClick={() => copyText(newsText(paperId, fields), setStatus, 'the article text')}>Copy article text</button>
        <button type="button" className={`${btnCls} ${btnOff}`}
          onClick={() => { downloadBlob(new Blob([newsText(paperId, fields)], { type: 'text/plain' }), 'rp-newspaper.txt'); setStatus('Downloaded rp-newspaper.txt.'); }}>Download .txt</button>
      </div>
      {status && <p className="text-xs" role="status">{status}</p>}
      <p className={hintCls}>Every line stays editable after a roll — keep the layout, swap in what happened on your server last night. The PNG reads well in Discord and works as a phone prop.</p>
    </div>
  );
}

/* ---------------- router ---------------- */

export default function GtaRoleplay7Tools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'gta-id-card-maker': return <IdCardTool />;
    case 'gta-business-card-maker': return <BusinessCardTool />;
    case 'gta-mugshot-generator': return <MugshotTool />;
    case 'gta-newspaper-maker': return <NewspaperTool />;
    default: return null;
  }
}
