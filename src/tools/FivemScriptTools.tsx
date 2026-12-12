import React, { useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { downloadBlob } from '../lib/sanitize';

/**
 * FiveM build tools (batch 78): map blip editor, coord & heading finder,
 * vector3 finder, Lua script builder, JS script builder and script
 * template generator. Presets, defaults, datasets and output logic
 * extracted from the gtatools.net download (~/workspace/competitor-
 * research/gtatools.net, static chunks 00035 blips, 00133 coords,
 * 00084/00108 script builders, 00024 templates) and reimplemented
 * natively in ZeroPDF's theme. Everything runs in the browser.
 */

const labelCls = 'block text-xs font-medium mb-1';
const cardCls = 'rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4';
const hintCls = 'text-xs text-neutral-500 mt-1';
const btnCls = 'min-h-[44px] rounded-lg border px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
const btnOn = 'border-blue-600 bg-blue-600/10 font-semibold';
const btnOff = 'border-neutral-200 dark:border-neutral-800';
const inputCls = 'input-field text-xs';

const luaStr = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n')}'`;
const jsStr = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n')}'`;
const num = (v: string, fallback = 0) => { const n = Number(v); return Number.isFinite(n) ? n : fallback; };
const flt = (n: number) => {
  const s = (Math.round(100 * (Number.isFinite(n) ? n : 0)) / 100).toString();
  return s.includes('.') ? s : `${s}.0`;
};
const toIdent = (s: string) => {
  const clean = (s || '').replace(/[^A-Za-z0-9_]/g, '_').replace(/^([0-9])/, '_$1');
  return clean || 'value';
};
const toPascal = (s: string) => toIdent(s).split('_').filter(Boolean)
  .map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('') || 'Event';
let uidSeq = 0;
const uid = () => `u${++uidSeq}`;

interface OutFile { name: string; code: string; note?: string }
interface Issue { level: 'error' | 'warn' | 'info'; text: string }

function CopyBtn({ text, label = 'Copy' }: { text: () => string; label?: string }) {
  const [msg, setMsg] = useState('');
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" className="btn-primary min-h-[44px] text-xs" onClick={async () => {
        try { await navigator.clipboard.writeText(text()); setMsg('Copied'); }
        catch { setMsg('Copy failed — clipboard unavailable'); }
        window.setTimeout(() => setMsg(''), 2500);
      }}>{label}</button>
      {msg && <span className="text-xs text-emerald-600 dark:text-emerald-400" role="status">{msg}</span>}
    </span>
  );
}

function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={() => onChange(!on)}
      className="flex min-h-[44px] w-full items-center gap-3 rounded-xl border border-neutral-200 dark:border-neutral-800 px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
      <span aria-hidden="true" className={`relative h-5 w-9 shrink-0 rounded-full ${on ? 'bg-blue-600' : 'bg-neutral-300 dark:bg-neutral-700'}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${on ? 'left-[18px]' : 'left-0.5'}`} />
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold">{label}</span>
        {hint && <span className="block text-xs text-neutral-500">{hint}</span>}
      </span>
    </button>
  );
}

function Seg({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: Array<[string, string]> }) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {options.map(([id, text]) => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}
            className={`${btnCls} ${value === id ? btnOn : btnOff}`}>{text}</button>
        ))}
      </div>
    </div>
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      {children}
      {hint && <span className={hintCls}>{hint}</span>}
    </label>
  );
}

function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 px-3 py-2">
      <span className="block text-xs text-neutral-500">{label}</span>
      <span className="block text-base font-semibold">{value}</span>
      {hint && <span className="block text-xs text-neutral-500">{hint}</span>}
    </div>
  );
}

function FilesPanel({ files, issues, zipName, okText, zipPrefix }: { files: OutFile[]; issues: Issue[]; zipName: string; okText: string; zipPrefix?: string }) {
  const [tab, setTab] = useState(0);
  const active = files[Math.min(tab, Math.max(0, files.length - 1))];
  const downloadZip = async () => {
    const zip = new JSZip();
    for (const f of files) zip.file(zipPrefix ? `${zipPrefix}/${f.name}` : f.name, f.code);
    downloadBlob(await zip.generateAsync({ type: 'blob' }), zipName);
  };
  return (
    <section className={cardCls} aria-label="Generated files">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Generated files</h3>
        <div className="flex flex-wrap gap-2">
          {active && <CopyBtn text={() => active.code} label={`Copy ${active.name.split('/').pop()}`} />}
          <button type="button" className="btn-secondary min-h-[44px] text-xs" disabled={!files.length} onClick={downloadZip}>Download {zipName}</button>
        </div>
      </div>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="File">
        {files.map((f, i) => (
          <button key={f.name} type="button" aria-pressed={active?.name === f.name} onClick={() => setTab(i)}
            className={`${btnCls} font-mono ${active?.name === f.name ? btnOn : btnOff}`}>{f.name}</button>
        ))}
      </div>
      {active?.note && <p className="mb-2 text-xs text-neutral-500">{active.note}</p>}
      {active
        ? <pre className="max-h-[520px] overflow-auto rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3 font-mono text-xs leading-relaxed whitespace-pre">{active.code}</pre>
        : <p className="text-xs text-neutral-500">Nothing to generate yet.</p>}
      {issues.length > 0 ? (
        <ul className="mt-3 space-y-1" aria-label="Problems to check">
          {issues.map((issue, i) => (
            <li key={i} className={`rounded-lg px-3 py-2 text-xs ${issue.level === 'error' ? 'bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200' : issue.level === 'warn' ? 'bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200' : 'bg-blue-50 text-blue-900 dark:bg-blue-950/40 dark:text-blue-200'}`}>{issue.text}</li>
          ))}
        </ul>
      ) : <p className="mt-3 text-xs text-emerald-600 dark:text-emerald-400" role="status">{okText}</p>}
    </section>
  );
}

/* ================= coordinates (coord finder + vector3 finder) ================= */

interface Coord { x: number; y: number; z: number; h?: number }

const NUM_RE = /-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi;
function numbersIn(s: string): number[] {
  return (s.replace(/[A-Za-z_][A-Za-z0-9_]*\s*\(/g, '(').match(NUM_RE) ?? [])
    .map(Number).filter((n) => Number.isFinite(n));
}
function namedCoord(s: string): Coord | null {
  const get = (keys: string[]) => {
    for (const k of keys) {
      const m = new RegExp(`(?:^|[^A-Za-z0-9_])["']?${k}["']?\\s*[:=]\\s*(-?\\d+(?:\\.\\d+)?)`, 'i').exec(s);
      if (m) return Number(m[1]);
    }
    return undefined;
  };
  const x = get(['x']); const y = get(['y']); const z = get(['z']);
  if (x === undefined || y === undefined) return null;
  const h = get(['heading', 'h', 'w', 'rot', 'rotation']);
  return { x, y, z: z ?? 0, ...(h !== undefined ? { h } : {}) };
}
function fromNums(ns: number[]): Coord | null {
  if (ns.length < 3) return null;
  return { x: ns[0], y: ns[1], z: ns[2], ...(ns.length >= 4 ? { h: ns[3] } : {}) };
}
const VEC_RE = /(?:new\s+)?(?:vector[234]|vec[234]|Vector[234])\s*\(([^)]*)\)/g;

export function parseCoords(text: string): Coord[] {
  const out: Coord[] = [];
  // Join lines that are inside brackets so a multi-line table stays one point.
  let depth = 0; let joined = '';
  for (const ch of text) {
    if (ch === '{' || ch === '(') depth++;
    else if ((ch === '}' || ch === ')') && depth > 0) depth--;
    joined += ch === '\n' && depth > 0 ? ' ' : ch;
  }
  for (const line of joined.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const vecs = [...line.matchAll(VEC_RE)];
    if (vecs.length) {
      for (const m of vecs) {
        const ns = numbersIn(m[1]);
        const c = fromNums(ns.length === 2 ? [...ns, 0] : ns);
        if (c) out.push(c);
      }
      continue;
    }
    const tables = [...line.matchAll(/\{[^{}]*\}/g)];
    let used = false;
    for (const m of tables) {
      const c = namedCoord(m[0]) ?? fromNums(numbersIn(m[0]));
      if (c) { out.push(c); used = true; }
    }
    if (used) continue;
    const c = namedCoord(line) ?? fromNums(numbersIn(line));
    if (c) out.push(c);
  }
  return out;
}

const normHeading = (h: number) => ((h % 360) + 360) % 360;
const bearingOf = (h: number) => normHeading(360 - normHeading(h));
function facingOf(h: number): [string, string] {
  const dirs: Array<[string, string]> = [['N', 'north'], ['NW', 'north-west'], ['W', 'west'], ['SW', 'south-west'], ['S', 'south'], ['SE', 'south-east'], ['E', 'east'], ['NE', 'north-east']];
  return dirs[Math.round(normHeading(h) / 45) % 8];
}
const headingTo = (a: Coord, b: Coord) => normHeading(180 * Math.atan2(-(b.x - a.x), b.y - a.y) / Math.PI);

const COORD_FORMATS: Array<{ id: string; label: string; hint: string }> = [
  { id: 'vector4', label: 'vector4()', hint: 'x, y, z and heading: spawn points, peds, garages' },
  { id: 'vector3', label: 'vector3()', hint: 'x, y, z: markers, blips, zones' },
  { id: 'vec4', label: 'vec4()', hint: 'Short form used by ox_lib / Qbox configs' },
  { id: 'vec3', label: 'vec3()', hint: 'Short form used by ox_lib / Qbox configs' },
  { id: 'table', label: 'Lua table', hint: '{ x = …, y = …, z = …, heading = … } for configs that use named keys' },
  { id: 'json', label: 'JSON', hint: 'For NUI, databases and JS resources' },
  { id: 'array', label: 'Array', hint: '[x, y, z, heading]' },
  { id: 'csharp', label: 'C#', hint: 'new Vector4(...) for C# resources' },
  { id: 'plain', label: 'Plain', hint: 'x, y, z, heading' },
];
const SPOTS: Array<{ label: string; c: Coord; source: string }> = [
  { label: 'LSIA arrivals', c: { x: -1035.71, y: -2731.87, z: 12.86, h: 0 }, source: 'QBCore default spawn' },
  { label: 'Legion Square', c: { x: 195.17, y: -933.77, z: 29.7, h: 144.5 }, source: 'qb-spawn' },
  { label: 'Mission Row PD', c: { x: 428.23, y: -984.28, z: 29.76, h: 3.5 }, source: 'qb-spawn' },
  { label: 'Pink Cage Motel', c: { x: 327.56, y: -205.08, z: 53.08, h: 163.5 }, source: 'qb-spawn' },
  { label: 'Paleto Bay', c: { x: 80.35, y: 6424.12, z: 31.67, h: 45.5 }, source: 'qb-spawn' },
  { label: '24/7 Strawberry clerk', c: { x: 24.47, y: -1346.62, z: 29.5, h: 271.66 }, source: 'qb-shops' },
  { label: 'Pillbox check-in', c: { x: 308.19, y: -595.35, z: 43.29 }, source: 'qb-ambulancejob' },
  { label: 'ESX default spawn', c: { x: -269.4, y: -955.3, z: 31.2, h: 205.8 }, source: 'es_extended' },
];

function fixed(n: number, dec: number): string {
  const s = n.toFixed(dec);
  return s === `-${(0).toFixed(dec)}` ? (0).toFixed(dec) : s;
}
function formatCoord(c: Coord, format: string, dec: number, fallbackHeading: number): string {
  const x = fixed(c.x, dec); const y = fixed(c.y, dec); const z = fixed(c.z, dec);
  const h = fixed(c.h ?? fallbackHeading, dec);
  switch (format) {
    case 'vector3': return `vector3(${x}, ${y}, ${z})`;
    case 'vector4': return `vector4(${x}, ${y}, ${z}, ${h})`;
    case 'vec3': return `vec3(${x}, ${y}, ${z})`;
    case 'vec4': return `vec4(${x}, ${y}, ${z}, ${h})`;
    case 'table': return `{ x = ${x}, y = ${y}, z = ${z}, heading = ${h} }`;
    case 'json': return `{ "x": ${x}, "y": ${y}, "z": ${z}, "heading": ${h} }`;
    case 'array': return `[${x}, ${y}, ${z}, ${h}]`;
    case 'csharp': return `new Vector4(${x}f, ${y}f, ${z}f, ${h}f)`;
    default: return `${x}, ${y}, ${z}, ${h}`;
  }
}
function formatAll(points: Coord[], format: string, dec: number, fallbackHeading: number, asList: boolean): string {
  const rows = points.map((c) => formatCoord(c, format, dec, fallbackHeading));
  if (!asList) return `${rows.join('\n')}\n`;
  if (format === 'json' || format === 'array') return `[\n${rows.map((r) => `  ${r}`).join(',\n')}\n]\n`;
  if (format === 'csharp') return `var points = new[]\n{\n${rows.map((r) => `    ${r},`).join('\n')}\n};\n`;
  if (format === 'plain') return `${rows.join('\n')}\n`;
  return `Config.Locations = {\n${rows.map((r) => `    ${r},`).join('\n')}\n}\n`;
}
const fileForFormat = (format: string) => (format === 'json' || format === 'array' ? 'coords.json' : format === 'csharp' ? 'Coords.cs' : format === 'plain' ? 'coords.txt' : 'coords.lua');

function Compass({ heading, onChange }: { heading: number; onChange: (h: number) => void }) {
  const ref = useRef<SVGSVGElement | null>(null);
  const [drag, setDrag] = useState(false);
  const rad = heading * Math.PI / 180;
  const tipX = Math.round(1000 * (100 - 66 * Math.sin(rad))) / 1000;
  const tipY = Math.round(1000 * (100 - 66 * Math.cos(rad))) / 1000;
  const pick = (e: React.PointerEvent) => {
    const svg = ref.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width * 200 - 100;
    const py = -((e.clientY - rect.top) / rect.height * 200 - 100);
    if (Math.hypot(px, py) < 6) return;
    onChange(Math.round(10 * normHeading(180 * Math.atan2(-px, py) / Math.PI)) / 10);
  };
  const ticks = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <svg ref={ref} viewBox="0 0 200 200" className="h-[180px] w-[180px] shrink-0 cursor-crosshair select-none" style={{ touchAction: 'none' }}
      role="slider" aria-label="Heading" aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round(heading)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); onChange(normHeading(heading + 1)); }
        if (e.key === 'ArrowRight') { e.preventDefault(); onChange(normHeading(heading - 1)); }
      }}
      onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); setDrag(true); pick(e); }}
      onPointerMove={(e) => { if (drag) pick(e); }}
      onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)}>
      <circle cx="100" cy="100" r="88" className="fill-neutral-100 dark:fill-neutral-900 stroke-neutral-300 dark:stroke-neutral-700" />
      {ticks.map((deg) => {
        const a = deg * Math.PI / 180;
        const inner = deg % 45 === 0 ? 76 : 81;
        return <line key={deg} x1={100 - inner * Math.sin(a)} y1={100 - inner * Math.cos(a)} x2={100 - 87 * Math.sin(a)} y2={100 - 87 * Math.cos(a)}
          className={deg % 45 === 0 ? 'stroke-neutral-500' : 'stroke-neutral-300 dark:stroke-neutral-700'} strokeWidth={deg % 45 === 0 ? 1.5 : 1} />;
      })}
      <text x="100" y="36" textAnchor="middle" fontSize="13" fontWeight="700" className="fill-neutral-900 dark:fill-white">N</text>
      <text x="100" y="50" textAnchor="middle" fontSize="8.5" className="fill-neutral-500">0°</text>
      <text x="34" y="104" textAnchor="middle" fontSize="13" fontWeight="700" className="fill-neutral-600 dark:fill-neutral-300">W</text>
      <text x="34" y="117" textAnchor="middle" fontSize="8.5" className="fill-neutral-500">90°</text>
      <text x="100" y="172" textAnchor="middle" fontSize="13" fontWeight="700" className="fill-neutral-600 dark:fill-neutral-300">S</text>
      <text x="100" y="158" textAnchor="middle" fontSize="8.5" className="fill-neutral-500">180°</text>
      <text x="166" y="104" textAnchor="middle" fontSize="13" fontWeight="700" className="fill-neutral-600 dark:fill-neutral-300">E</text>
      <text x="166" y="117" textAnchor="middle" fontSize="8.5" className="fill-neutral-500">270°</text>
      <line x1="100" y1="100" x2={tipX} y2={tipY} className="stroke-blue-600" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx={tipX} cy={tipY} r="7" className="fill-blue-600 stroke-white dark:stroke-neutral-900" strokeWidth="2" />
      <circle cx="100" cy="100" r="4" className="fill-neutral-900 dark:fill-white" />
    </svg>
  );
}

function CoordTool({ vector3First }: { vector3First: boolean }) {
  const [text, setText] = useState('-151.89, -1592.97, 35.06, 42.0');
  const [heading, setHeading] = useState(42);
  const [headingForAll, setHeadingForAll] = useState(false);
  const [format, setFormat] = useState(vector3First ? 'vector3' : 'vector4');
  const [decimals, setDecimals] = useState(2);
  const [asList, setAsList] = useState(false);
  const points = useMemo(() => parseCoords(text), [text]);
  const effective = useMemo(() => points.map((c) => (headingForAll ? { ...c, h: heading } : c)), [points, headingForAll, heading]);
  const output = effective.length ? formatAll(effective, format, decimals, heading, asList && effective.length > 1) : '';
  const fmt = COORD_FORMATS.find((f) => f.id === format) ?? COORD_FORMATS[0];
  const hasHeading = format !== 'vector3' && format !== 'vec3';
  const [faceShort, faceLong] = facingOf(heading);

  const setHeadingAndApply = (h: number) => {
    setHeading(h);
    if (points.some((c) => c.h !== undefined)) setHeadingForAll(true);
  };
  const setTextAndHeading = (value: string) => {
    setText(value);
    const first = parseCoords(value)[0];
    if (first?.h !== undefined) setHeading(Math.round(100 * normHeading(first.h)) / 100);
  };

  const legs = useMemo(() => {
    if (points.length < 2) return null;
    const rows = points.slice(1).map((c, i) => ({
      from: i + 1, to: i + 2,
      d2: Math.hypot(c.x - points[i].x, c.y - points[i].y),
      d3: Math.hypot(c.x - points[i].x, c.y - points[i].y, c.z - points[i].z),
      heading: headingTo(points[i], c),
    }));
    const mid = points.reduce((acc, c) => ({ x: acc.x + c.x / points.length, y: acc.y + c.y / points.length, z: acc.z + c.z / points.length }), { x: 0, y: 0, z: 0 });
    return { rows, total: rows.reduce((sum, r) => sum + r.d3, 0), mid };
  }, [points]);

  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">
        Paste coordinates in almost any form — vector3, vector4, vec3, vec4, a Lua table, JSON, C#, “X: Y: Z:” or plain numbers, one per line —
        and copy them back in nine formats. Headings run counter-clockwise from north: 0° north, 90° west, 180° south, 270° east.
        There is no map and no ground lookup; the numbers come from what you paste.
      </p>
      <section className={cardCls} aria-label="Coordinates">
        <Field label="Coordinates (paste any format, one per line)"
          hint={`Parsed: ${points.length} point(s) · vector3 / vec4, Lua tables, JSON, C#, "X: Y: Z:" or plain numbers`}>
          <textarea value={text} maxLength={20000} rows={4} onChange={(e) => setTextAndHeading(e.currentTarget.value)}
            placeholder={'vector4(-1035.71, -2731.87, 12.86, 0.0)\n{ x = 195.17, y = -933.77, z = 29.7 }'}
            className={`${inputCls} font-mono`} />
        </Field>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Real spots">
          {SPOTS.map((spot) => (
            <button key={spot.label} type="button" title={`From ${spot.source}`} className={`${btnCls} ${btnOff}`}
              onClick={() => { setTextAndHeading(formatCoord(spot.c, spot.c.h !== undefined ? 'vector4' : 'vector3', 2, 0)); setHeadingForAll(false); }}>
              {spot.label}
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={cardCls} aria-label="Heading">
          <h3 className="mb-3 text-sm font-semibold">Heading</h3>
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <Compass heading={heading} onChange={setHeadingAndApply} />
            <div className="w-full min-w-0 space-y-3">
              <div>
                <p className="font-mono text-2xl font-semibold leading-none">{heading.toFixed(1)}°</p>
                <p className="mt-1 text-xs text-neutral-500">Facing {faceLong} ({faceShort}) · map bearing {bearingOf(heading).toFixed(1)}°</p>
              </div>
              <Field label="Set heading">
                <input type="number" min={0} max={360} step={0.1} value={Number(heading.toFixed(2))}
                  onChange={(e) => setHeadingAndApply(normHeading(num(e.currentTarget.value)))}
                  className={`${inputCls} max-w-[140px] font-mono`} />
              </Field>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Compass points">
                {([['N', 0], ['NW', 45], ['W', 90], ['SW', 135], ['S', 180], ['SE', 225], ['E', 270], ['NE', 315]] as Array<[string, number]>).map(([label, h]) => (
                  <button key={label} type="button" aria-pressed={Math.abs(heading - h) < 0.05}
                    className={`${btnCls} ${Math.abs(heading - h) < 0.05 ? btnOn : btnOff}`}
                    onClick={() => setHeadingAndApply(h)}>{label}</button>
                ))}
                <button type="button" className={`${btnCls} ${btnOff}`}
                  onClick={() => setHeadingAndApply(normHeading(heading + 180))}>Turn around</button>
              </div>
            </div>
          </div>
          {points.some((c) => c.h !== undefined) && (
            <div className="mt-4">
              <Toggle label="Use this heading for every point" on={headingForAll} onChange={setHeadingForAll}
                hint={headingForAll ? 'Pasted headings are replaced' : 'Points keep the heading they were pasted with'} />
            </div>
          )}
        </section>

        <section className={cardCls} aria-label="Format">
          <Seg label="Format" value={format} onChange={setFormat}
            options={COORD_FORMATS.map((f) => [f.id, f.label] as [string, string])} />
          <p className={hintCls}>{fmt.hint}{hasHeading ? '' : ' (no heading)'}</p>
          <div className="mt-3">
            <Seg label="Decimals" value={String(decimals)} onChange={(v) => setDecimals(Number(v))}
              options={[['2', '2'], ['3', '3'], ['4', '4']]} />
          </div>
          {points.length > 1 && (
            <div className="mt-3">
              <Toggle label="As one list" on={asList} onChange={setAsList}
                hint={format === 'json' || format === 'array' ? 'A JSON array' : format === 'csharp' ? 'A C# array' : format === 'plain' ? 'One point per line' : 'Config.Locations = { ... }'} />
            </div>
          )}
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Stat label="Points" value={points.length} />
            <Stat label="Format" value={fmt.label} />
            <Stat label="Heading" value={`${heading.toFixed(1)}°`} hint={`facing ${faceLong}`} />
          </div>
        </section>
      </div>

      {legs && (
        <section className={cardCls} aria-label="Between points">
          <h3 className="mb-3 text-sm font-semibold">Between points</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-neutral-500">
                  <th className="pb-2 pr-3 font-semibold">From → to</th>
                  <th className="pb-2 pr-3 font-semibold">Distance</th>
                  <th className="pb-2 pr-3 font-semibold">Flat</th>
                  <th className="pb-2 font-semibold">Heading to face it</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {legs.rows.slice(0, 12).map((r) => (
                  <tr key={`${r.from}-${r.to}`} className="border-t border-neutral-200 dark:border-neutral-800">
                    <td className="py-1.5 pr-3">{r.from} → {r.to}</td>
                    <td className="py-1.5 pr-3">{r.d3.toFixed(2)} m</td>
                    <td className="py-1.5 pr-3">{r.d2.toFixed(2)} m</td>
                    <td className="py-1.5">{r.heading.toFixed(1)}° ({facingOf(r.heading)[0]})</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-neutral-500">
            Total line length: <span className="font-mono font-semibold text-neutral-900 dark:text-white">{legs.total.toFixed(2)} m</span>
            {' · '}centre point: <span className="font-mono">{formatCoord(legs.mid, 'vector3', decimals, heading)}</span>
          </p>
        </section>
      )}

      <FilesPanel
        files={output ? [{ name: fileForFormat(format), code: output, note: `${points.length} point(s) as ${fmt.label}, ${decimals} decimals.` }] : []}
        issues={points.length ? [] : [{ level: 'error', text: 'No coordinates parsed yet. Paste vector3, vector4, a Lua table, JSON, C# or plain x, y, z numbers.' }]}
        zipName="coords.zip"
        okText="Coordinates converted: no problems found." />
      <p className="text-xs text-neutral-500">
        CreatePed places a ped’s centre at z, so subtract about 1.0 from a standing player’s z or the ped floats.
        Most servers print your position with a /coords or copy-vector command (QBCore admin menu, vMenu, txAdmin) — paste whatever it prints.
      </p>
    </div>
  );
}

/* ================= map blip editor ================= */

const SPRITES: Array<[number,string,string,string]> = [
  [60, "radar_police_station", "Police station", "services"],
  [137, "radar_police_station_blue", "Police station (blue)", "services"],
  [61, "radar_hospital", "Hospital", "services"],
  [942, "radar_fire_station", "Fire station", "services"],
  [943, "radar_fire_truck", "Fire truck", "services"],
  [321, "radar_firetruck", "Fire truck (classic)", "services"],
  [446, "radar_bennys", "Benny's / mechanic", "services"],
  [402, "radar_repair", "Repair / hardware", "services"],
  [72, "radar_car_mod_shop", "Mod shop", "services"],
  [100, "radar_car_wash", "Car wash", "services"],
  [361, "radar_jerry_can", "Gas station", "services"],
  [357, "radar_garage", "Garage", "services"],
  [369, "radar_garage_for_sale", "Garage for sale", "services"],
  [856, "radar_multistorey_garage", "Multi-storey garage", "services"],
  [68, "radar_tow_truck", "Tow truck", "services"],
  [527, "radar_junkyard", "Junkyard", "services"],
  [198, "radar_taxi", "Taxi", "services"],
  [513, "radar_bus", "Bus", "services"],
  [477, "radar_truck", "Trucking", "services"],
  [318, "radar_garbage", "Garbage", "services"],
  [67, "radar_security_van", "Security van", "services"],
  [138, "radar_airport", "Airport", "services"],
  [359, "radar_hangar", "Hangar", "services"],
  [360, "radar_helipad", "Helipad", "services"],
  [64, "radar_helicopter", "Helicopter", "services"],
  [356, "radar_dock", "Dock", "services"],
  [410, "radar_boat", "Boat", "services"],
  [795, "radar_train", "Train", "services"],
  [951, "radar_train_subway", "Subway", "services"],
  [63, "radar_elevator", "Elevator", "services"],
  [893, "radar_bail_bonds_office", "Bail bonds office", "services"],
  [817, "radar_payphone", "Payphone", "services"],
  [52, "radar_crim_holdups", "Store (24/7)", "shops"],
  [110, "radar_gun_shop", "Ammu-Nation", "shops"],
  [73, "radar_clothes_store", "Clothing store", "shops"],
  [71, "radar_barber", "Barber", "shops"],
  [75, "radar_tattoo", "Tattoo parlour", "shops"],
  [108, "radar_financier_strand", "Bank / ATM", "shops"],
  [93, "radar_bar", "Bar", "shops"],
  [121, "radar_strip_club", "Strip club", "shops"],
  [135, "radar_cinema", "Cinema", "shops"],
  [136, "radar_music_venue", "Music venue", "shops"],
  [102, "radar_comedy_club", "Comedy club", "shops"],
  [679, "radar_casino", "Casino", "shops"],
  [740, "radar_arcade", "Arcade", "shops"],
  [671, "radar_comic_store", "Comic store", "shops"],
  [925, "radar_smoke_shop", "Smoke shop", "shops"],
  [831, "radar_car_showroom", "Car showroom", "shops"],
  [830, "radar_luxury_car_showroom", "Luxury car showroom", "shops"],
  [810, "radar_vehicle_for_sale", "Vehicle for sale", "shops"],
  [834, "radar_weapon_ammo", "Ammo", "shops"],
  [777, "radar_car_meet", "Car meet", "shops"],
  [266, "radar_fairground", "Fairground", "shops"],
  [109, "radar_golf", "Golf", "shops"],
  [122, "radar_tennis", "Tennis", "shops"],
  [95, "radar_basketball", "Basketball", "shops"],
  [103, "radar_darts", "Darts", "shops"],
  [142, "radar_pool", "Pool hall", "shops"],
  [197, "radar_yoga", "Yoga", "shops"],
  [119, "radar_shooting_range", "Shooting range", "shops"],
  [141, "radar_hunting", "Hunting", "shops"],
  [90, "radar_flight_school", "Flight school", "shops"],
  [94, "radar_base_jump", "Base jump", "shops"],
  [377, "radar_parachute", "Parachute", "shops"],
  [40, "radar_safehouse", "Safehouse / home", "property"],
  [267, "radar_property", "Property", "property"],
  [350, "radar_property_for_sale", "Property for sale", "property"],
  [939, "radar_real_estate", "Real estate", "property"],
  [374, "radar_business", "Business", "property"],
  [475, "radar_office", "Office", "property"],
  [473, "radar_warehouse", "Warehouse", "property"],
  [492, "radar_biker_clubhouse", "Biker clubhouse", "property"],
  [827, "radar_biker_bar", "Biker bar", "property"],
  [557, "radar_property_bunker", "Bunker", "property"],
  [455, "radar_yacht", "Yacht", "property"],
  [779, "radar_auto_shop_property", "Auto shop", "property"],
  [826, "radar_agency", "Agency", "property"],
  [819, "radar_music_studio", "Music studio", "property"],
  [50, "radar_crim_carsteal", "Car theft", "crime"],
  [51, "radar_crim_drugs", "Drugs", "crime"],
  [140, "radar_weed_stash", "Weed", "crime"],
  [496, "radar_production_weed", "Weed farm", "crime"],
  [499, "radar_production_meth", "Meth lab", "crime"],
  [500, "radar_production_money", "Counterfeit cash", "crime"],
  [514, "radar_drugs_package", "Drug package", "crime"],
  [478, "radar_contraband", "Contraband", "crime"],
  [501, "radar_package", "Package", "crime"],
  [845, "radar_stash_house", "Stash house", "crime"],
  [814, "radar_safe", "Safe", "crime"],
  [521, "radar_laptop", "Laptop", "crime"],
  [80, "radar_jewelry_heist", "Jewellery store", "crime"],
  [59, "radar_heist", "Heist", "crime"],
  [147, "radar_arms_dealing", "Arms dealing", "crime"],
  [326, "radar_getaway_car", "Getaway car", "crime"],
  [225, "radar_gang_vehicle", "Gang vehicle", "crime"],
  [629, "radar_cctv", "CCTV", "crime"],
  [672, "radar_cop_car", "Cop car", "crime"],
  [84, "radar_rampage", "Rampage", "crime"],
  [310, "radar_deathmatch", "Deathmatch", "crime"],
  [309, "radar_race", "Race", "crime"],
  [38, "radar_raceflag", "Race flag", "crime"],
  [306, "radar_cratedrop", "Crate drop", "crime"],
  [1, "radar_level", "Standard blip", "markers"],
  [8, "radar_waypoint", "Waypoint", "markers"],
  [162, "radar_poi", "Point of interest", "markers"],
  [280, "radar_friend", "Friend", "markers"],
  [480, "radar_vip", "VIP", "markers"],
  [184, "radar_camera", "Camera", "markers"],
  [899, "radar_mobile_phone", "Mobile phone", "markers"],
];
const COLOURS: Array<[number,string,string]> = [
  [0, "White", "#f0f0f0"],
  [1, "Red", "#e03c3c"],
  [2, "Green", "#72cc72"],
  [3, "Blue", "#5db6e5"],
  [4, "White", "#f0f0f0"],
  [5, "Yellow", "#f0c850"],
  [6, "Light Red", "#e8706a"],
  [7, "Violet", "#9b6bc2"],
  [8, "Pink", "#f27ac0"],
  [9, "Light Orange", "#f5a06e"],
  [10, "Light Brown", "#b8967c"],
  [11, "Light Green", "#9ad99a"],
  [12, "Light Blue", "#8ec5f0"],
  [13, "Light Purple", "#c7b5f5"],
  [14, "Dark Purple", "#6c3fa1"],
  [15, "Cyan", "#5fd0d6"],
  [16, "Light Yellow", "#f5e08c"],
  [17, "Orange", "#f08a3c"],
  [18, "Light Blue", "#8ec5f0"],
  [19, "Dark Pink", "#bf4f88"],
  [20, "Dark Yellow", "#b8952e"],
  [21, "Dark Orange", "#c9581f"],
  [22, "Light Gray", "#c8c8c8"],
  [23, "Light Pink", "#f7aed4"],
  [24, "Lemon Green", "#c4e05a"],
  [25, "Forest Green", "#3f8040"],
  [26, "Electric Blue", "#3b7ff0"],
  [27, "Bright Purple", "#b46be0"],
  [28, "Dark Yellow", "#b8952e"],
  [29, "Dark Blue", "#3a5fae"],
  [30, "Dark Cyan", "#1f8a8a"],
  [31, "Light Brown", "#b8967c"],
  [32, "Light Blue", "#8ec5f0"],
  [33, "Light Yellow", "#f5e08c"],
  [34, "Light Pink", "#f7aed4"],
  [35, "Light Red", "#e8706a"],
  [36, "Beige", "#d9c9a8"],
  [37, "White", "#f0f0f0"],
  [38, "Blue", "#5db6e5"],
  [39, "Light Gray", "#c8c8c8"],
  [40, "Dark Gray", "#6a6a6a"],
  [41, "Pink Red", "#e0557a"],
  [42, "Blue", "#5db6e5"],
  [43, "Light Green", "#9ad99a"],
  [44, "Light Orange", "#f5a06e"],
  [45, "White", "#f0f0f0"],
  [46, "Gold", "#d6a93b"],
  [47, "Orange", "#f08a3c"],
  [48, "Brilliant Rose", "#f0549b"],
  [49, "Red", "#e03c3c"],
  [50, "Medium Purple", "#9370db"],
  [51, "Salmon", "#f28a80"],
  [52, "Dark Green", "#2f6b30"],
  [53, "Blizzard Blue", "#a8e2f0"],
  [54, "Oracle Blue", "#3a6f8a"],
  [55, "Silver", "#b9b9c2"],
  [56, "Brown", "#8b5a2b"],
  [57, "Blue", "#5db6e5"],
  [58, "East Bay", "#4b5f8f"],
  [59, "Red", "#e03c3c"],
  [60, "Yellow Orange", "#f5b041"],
  [61, "Mulberry Pink", "#c54b8c"],
  [62, "Alto Gray", "#d6d6d6"],
  [63, "Jelly Bean Blue", "#44798e"],
  [64, "Dark Orange", "#c9581f"],
  [65, "Mamba", "#8e8295"],
  [66, "Yellow Orange", "#f5b041"],
  [67, "Blue", "#5db6e5"],
  [68, "Blue", "#5db6e5"],
  [69, "Green", "#72cc72"],
  [70, "Yellow Orange", "#f5b041"],
  [71, "Yellow Orange", "#f5b041"],
  [72, "Transparent Black", "#1a1a1a"],
  [73, "Yellow Orange", "#f5b041"],
  [74, "Blue", "#5db6e5"],
  [75, "Red", "#e03c3c"],
  [76, "Deep Red", "#a01818"],
  [77, "Blue", "#5db6e5"],
  [78, "Oracle Blue", "#3a6f8a"],
  [79, "Transparent Red", "#e03c3c"],
  [80, "Transparent Blue", "#5db6e5"],
  [81, "Orange", "#f08a3c"],
  [82, "Light Green", "#9ad99a"],
  [83, "Purple", "#8a4fc0"],
  [84, "Blue", "#5db6e5"],
  [85, "Transparent Black", "#1a1a1a"],
];

const SPRITE_CATS: Array<[string, string]> = [['all', 'All'], ['services', 'Services'], ['shops', 'Shops'], ['property', 'Property'], ['crime', 'Crime'], ['markers', 'Markers']];
const DISPLAYS: Array<[number, string]> = [[2, 'Map and minimap'], [3, 'Pause map only'], [5, 'Minimap only'], [8, 'Both, not selectable']];
const CATEGORIES: Array<[number, string]> = [[0, 'Default'], [2, 'Show distance in legend'], [10, 'Property'], [11, 'Owned property']];

interface Blip {
  key: string; label: string; x: number; y: number; z: number;
  sprite: number; colour: number; scale: number; shortRange: boolean;
  display: number; category: number; route: boolean; radius: number;
  coordText: string; coordOk: boolean;
}
function makeBlip(partial: Partial<Blip> & { label: string; x: number; y: number; z: number }): Blip {
  return {
    key: uid(), sprite: 1, colour: 0, scale: 0.8, shortRange: true,
    display: 2, category: 0, route: false, radius: 0,
    coordText: `vector3(${partial.x}, ${partial.y}, ${partial.z})`, coordOk: true,
    ...partial,
  };
}
const START_BLIPS: Blip[] = [
  makeBlip({ key: 'start-pd', label: 'Mission Row Police', x: 428.23, y: -984.28, z: 29.76, sprite: 60, colour: 29, scale: 0.85 }),
  makeBlip({ key: 'start-hospital', label: 'Pillbox Hill Medical', x: 308.19, y: -595.35, z: 43.29, sprite: 61, colour: 2, scale: 0.85 }),
  makeBlip({ key: 'start-shop', label: '24/7 Supermarket', x: 24.47, y: -1346.62, z: 29.5, sprite: 52, colour: 0, scale: 0.7 }),
];

function blipsLua(blips: Blip[]): string {
  const lines = ['-- blips.lua (client) — generated with ZeroPDF', 'local Blips = {'];
  for (const b of blips) {
    const extra = [
      b.category ? `category = ${b.category}` : null,
      b.route ? 'route = true' : null,
      b.radius > 0 ? `radius = ${flt(b.radius)}` : null,
    ].filter(Boolean);
    lines.push(`    { label = ${luaStr(b.label)}, coords = vector3(${flt(b.x)}, ${flt(b.y)}, ${flt(b.z)}), sprite = ${b.sprite}, colour = ${b.colour}, scale = ${flt(b.scale)}, display = ${b.display}, shortRange = ${b.shortRange}${extra.length ? `, ${extra.join(', ')}` : ''} },`);
  }
  lines.push(
    '}', '',
    'CreateThread(function()',
    '    for _, b in ipairs(Blips) do',
    '        if b.radius then',
    '            local area = AddBlipForRadius(b.coords.x, b.coords.y, b.coords.z, b.radius)',
    '            SetBlipColour(area, b.colour)',
    '            SetBlipAlpha(area, 90)',
    '        end',
    '        local blip = AddBlipForCoord(b.coords.x, b.coords.y, b.coords.z)',
    '        SetBlipSprite(blip, b.sprite)',
    '        SetBlipDisplay(blip, b.display)',
    '        SetBlipScale(blip, b.scale)',
    '        SetBlipColour(blip, b.colour)',
    '        SetBlipAsShortRange(blip, b.shortRange)',
    '        if b.category then SetBlipCategory(blip, b.category) end',
    '        if b.route then SetBlipRoute(blip, true) end',
    "        BeginTextCommandSetBlipName('STRING')",
    '        AddTextComponentSubstringPlayerName(b.label)',
    '        EndTextCommandSetBlipName(blip)',
    '    end',
    'end)', '',
  );
  return lines.join('\n');
}
function blipsJs(blips: Blip[]): string {
  const lines = ['// blips.js (client) — generated with ZeroPDF', 'const blips = ['];
  for (const b of blips) {
    const extra = [
      b.category ? `category: ${b.category}` : null,
      b.route ? 'route: true' : null,
      b.radius > 0 ? `radius: ${flt(b.radius)}` : null,
    ].filter(Boolean);
    lines.push(`  { label: ${jsStr(b.label)}, coords: [${flt(b.x)}, ${flt(b.y)}, ${flt(b.z)}], sprite: ${b.sprite}, colour: ${b.colour}, scale: ${flt(b.scale)}, display: ${b.display}, shortRange: ${b.shortRange}${extra.length ? `, ${extra.join(', ')}` : ''} },`);
  }
  lines.push(
    '];', '',
    'for (const b of blips) {',
    '  const [x, y, z] = b.coords;',
    '  if (b.radius) {',
    '    const area = AddBlipForRadius(x, y, z, b.radius);',
    '    SetBlipColour(area, b.colour);',
    '    SetBlipAlpha(area, 90);',
    '  }',
    '  const blip = AddBlipForCoord(x, y, z);',
    '  SetBlipSprite(blip, b.sprite);',
    '  SetBlipDisplay(blip, b.display);',
    '  SetBlipScale(blip, b.scale);',
    '  SetBlipColour(blip, b.colour);',
    '  SetBlipAsShortRange(blip, b.shortRange);',
    '  if (b.category) SetBlipCategory(blip, b.category);',
    '  if (b.route) SetBlipRoute(blip, true);',
    "  BeginTextCommandSetBlipName('STRING');",
    '  AddTextComponentSubstringPlayerName(b.label);',
    '  EndTextCommandSetBlipName(blip);',
    '}', '',
  );
  return lines.join('\n');
}

function BlipTool() {
  const [blips, setBlips] = useState<Blip[]>(START_BLIPS);
  const [selectedKey, setSelectedKey] = useState(START_BLIPS[0].key);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('all');
  const [lang, setLang] = useState<'lua' | 'js'>('lua');
  const selected = blips.find((b) => b.key === selectedKey) ?? blips[0];
  const update = (patch: Partial<Blip>) => setBlips((arr) => arr.map((b) => (b.key === selected.key ? { ...b, ...patch } : b)));

  const sprites = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SPRITES.filter(([id, name, label, c]) =>
      (cat === 'all' || c === cat) && (!q || label.toLowerCase().includes(q) || name.includes(q) || String(id) === q));
  }, [search, cat]);

  const placed = blips.filter((b) => b.coordOk);
  const files: OutFile[] = [
    {
      name: lang === 'lua' ? 'blips.lua' : 'blips.js',
      code: lang === 'lua' ? blipsLua(placed) : blipsJs(placed),
      note: 'Client script: creates every blip when the resource starts.',
    },
    {
      name: 'fxmanifest.lua',
      code: `fx_version 'cerulean'\ngame 'gta5'\n\ndescription 'Map blips'\n\nclient_script '${lang === 'lua' ? 'blips.lua' : 'blips.js'}'\n`,
      note: 'Put both files in resources/[local]/blips and add ensure blips to server.cfg.',
    },
  ];
  const issues: Issue[] = [];
  for (const b of blips) {
    const label = b.label.trim() || 'A blip';
    if (!b.label.trim()) issues.push({ level: 'warn', text: 'A blip has no label, so it shows as an empty name in the map legend.' });
    if (!b.coordOk) issues.push({ level: 'error', text: `${label}: paste its coordinates (vector3, vector4 or x, y, z). It is left out until then.` });
    if (b.sprite >= 670 && b.radius === 0) issues.push({ level: 'info', text: `${label} uses sprite ${b.sprite}, which arrived in a later GTA update. It only shows if your server enforces a game build that includes it (sv_enforceGameBuild).` });
  }
  const labels = blips.map((b) => b.label.trim().toLowerCase()).filter(Boolean);
  if (new Set(labels).size !== labels.length) issues.push({ level: 'info', text: 'Two blips share a label. That is fine, but the legend will list the name twice.' });

  const view = useMemo(() => {
    const ok = blips.filter((b) => b.coordOk);
    const xs = ok.map((b) => b.x); const ys = ok.map((b) => b.y);
    const minX = Math.min(...xs, selected.x); const maxX = Math.max(...xs, selected.x);
    const minY = Math.min(...ys, selected.y); const maxY = Math.max(...ys, selected.y);
    const spanX = 1.3 * Math.max(maxX - minX, (maxY - minY) * 1.6, 300);
    return { cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, spanX, spanY: spanX / 1.6 };
  }, [blips, selected.x, selected.y]);
  const pos = (b: Blip) => ({
    left: `${50 + (b.x - view.cx) / view.spanX * 100}%`,
    top: `${50 - (b.y - view.cy) / view.spanY * 100}%`,
  });
  const colourOf = (id: number) => COLOURS.find(([c]) => c === id) ?? COLOURS[0];
  const spriteOf = (id: number) => SPRITES.find(([s]) => s === id);

  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">
        Set up a server’s map blips with real sprite and colour IDs, radius circles and legend groups.
        Short-range blips only appear on the minimap when nearby but always show on the pause map — use it for shops and services,
        and leave it off for the few places people navigate to. A radius above 0 draws a see-through circle in the blip colour, such as a gang territory.
        Blips are placed by pasting coordinates, not by clicking a map.
      </p>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <section className={cardCls} aria-label="Blips">
            <h3 className="mb-3 text-sm font-semibold">Blips ({blips.length})</h3>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Select blip">
              {blips.map((b) => (
                <button key={b.key} type="button" aria-pressed={b.key === selected.key}
                  className={`${btnCls} ${b.key === selected.key ? btnOn : btnOff}`}
                  onClick={() => setSelectedKey(b.key)}>
                  <span aria-hidden="true" className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: colourOf(b.colour)[2] }} />
                  {b.label || 'Untitled'}
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => {
                const b = makeBlip({ label: 'New blip', x: selected.x, y: selected.y, z: selected.z, sprite: 162, colour: 5 });
                b.coordText = ''; b.coordOk = false;
                setBlips((arr) => [...arr, b]); setSelectedKey(b.key);
              }}>Add blip</button>
              <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => {
                const b = { ...selected, key: uid(), label: `${selected.label} 2` };
                setBlips((arr) => [...arr, b]); setSelectedKey(b.key);
              }}>Duplicate</button>
              <button type="button" className={`${btnCls} ${btnOff}`} disabled={blips.length <= 1} onClick={() => {
                const idx = blips.findIndex((b) => b.key === selected.key);
                const rest = blips.filter((b) => b.key !== selected.key);
                setBlips(rest); setSelectedKey(rest[Math.max(0, idx - 1)].key);
              }}>Remove</button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Label">
                <input value={selected.label} maxLength={60} onChange={(e) => update({ label: e.currentTarget.value })} className={inputCls} />
              </Field>
              <Field label="Coordinates" hint={selected.coordOk ? 'vector3, vector4 or x, y, z' : 'Not parsed yet — this blip is left out of the output'}>
                <input value={selected.coordText} placeholder="vector3(428.23, -984.28, 29.76)" className={`${inputCls} font-mono`}
                  onChange={(e) => {
                    const value = e.currentTarget.value;
                    const c = parseCoords(value)[0];
                    if (c) update({ coordText: value, coordOk: true, x: c.x, y: c.y, z: c.z });
                    else update({ coordText: value, coordOk: false });
                  }} />
              </Field>
              <Field label={`Scale (${selected.scale.toFixed(2)})`}>
                <input type="range" min={0.3} max={1.5} step={0.05} value={selected.scale}
                  onChange={(e) => update({ scale: Number(e.currentTarget.value) })} className="w-full" aria-label="Scale" />
              </Field>
              <Field label="Radius (0 = no circle)">
                <input type="number" min={0} step={10} value={selected.radius}
                  onChange={(e) => update({ radius: Math.max(0, num(e.currentTarget.value)) })} className={`${inputCls} font-mono`} />
              </Field>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Seg label="Display" value={String(selected.display)} onChange={(v) => update({ display: Number(v) })}
                options={DISPLAYS.map(([id, label]) => [String(id), label] as [string, string])} />
              <Seg label="Legend group" value={String(selected.category)} onChange={(v) => update({ category: Number(v) })}
                options={CATEGORIES.map(([id, label]) => [String(id), label] as [string, string])} />
              <Toggle label="Short range" hint="Minimap only when nearby; always on the pause map" on={selected.shortRange} onChange={(v) => update({ shortRange: v })} />
              <Toggle label="GPS route on start" hint="Draws a route to this blip when the resource starts" on={selected.route} onChange={(v) => update({ route: v })} />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <Stat label="Sprite" value={selected.sprite} hint={spriteOf(selected.sprite)?.[2] ?? 'custom ID'} />
              <Stat label="Colour" value={selected.colour} hint={colourOf(selected.colour)[1]} />
              <Stat label="Placed" value={`${placed.length} / ${blips.length}`} hint="with coordinates" />
            </div>
          </section>

          <section className={cardCls} aria-label="Sprite">
            <h3 className="mb-3 text-sm font-semibold">Sprite ({sprites.length} of {SPRITES.length})</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Search sprite by name or ID">
                <input value={search} onChange={(e) => setSearch(e.currentTarget.value)} placeholder="police, 60, radar_hospital" className={inputCls} />
              </Field>
              <Seg label="Category" value={cat} onChange={setCat} options={SPRITE_CATS} />
            </div>
            <div className="mt-3 grid max-h-64 grid-cols-2 gap-2 overflow-auto sm:grid-cols-3" role="group" aria-label="Sprites">
              {sprites.map(([id, name, label]) => (
                <button key={`${id}-${name}`} type="button" aria-pressed={selected.sprite === id} title={name}
                  className={`${btnCls} text-left ${selected.sprite === id ? btnOn : btnOff}`}
                  onClick={() => update({ sprite: id })}>
                  <span className="block font-semibold">{label}</span>
                  <span className="block font-mono text-neutral-500">{id} · {name}</span>
                </button>
              ))}
              {!sprites.length && <p className="text-xs text-neutral-500">No sprite matches that search.</p>}
            </div>
            <Field label="Sprite ID (any ID, even if not listed)">
              <input type="number" min={0} value={selected.sprite}
                onChange={(e) => update({ sprite: Math.max(0, Math.round(num(e.currentTarget.value))) })}
                className={`${inputCls} max-w-[140px] font-mono`} />
            </Field>
          </section>

          <section className={cardCls} aria-label="Colour">
            <h3 className="mb-3 text-sm font-semibold">Colour ({COLOURS.length})</h3>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Colours">
              {COLOURS.map(([id, name, hex]) => (
                <button key={id} type="button" aria-pressed={selected.colour === id} title={`${id} ${name}`}
                  aria-label={`Colour ${id} ${name}`}
                  className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${selected.colour === id ? btnOn : btnOff}`}
                  onClick={() => update({ colour: id })}>
                  <span aria-hidden="true" className="h-4 w-4 rounded-full border border-neutral-300 dark:border-neutral-700" style={{ background: hex }} />
                  {id}
                </button>
              ))}
            </div>
            <p className={hintCls}>Selected: {selected.colour} {colourOf(selected.colour)[1]}. Swatches are close stand-ins; the ID is what the game uses.</p>
          </section>
        </div>

        <div className="space-y-4">
          <section className={cardCls} aria-label="Map preview">
            <h3 className="mb-3 text-sm font-semibold">Map preview</h3>
            <div className="relative aspect-[8/5] overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900">
              {placed.map((b) => (
                <span key={b.key} className="absolute -translate-x-1/2 -translate-y-1/2" style={pos(b)} title={`${b.label} (${flt(b.x)}, ${flt(b.y)})`}>
                  {b.radius > 0 && (
                    <span aria-hidden="true" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-30"
                      style={{ background: colourOf(b.colour)[2], width: `${Math.max(12, b.radius / view.spanX * 400)}px`, height: `${Math.max(12, b.radius / view.spanX * 400)}px` }} />
                  )}
                  <span aria-hidden="true" className={`relative block rounded-full border-2 border-white dark:border-neutral-900 ${b.key === selected.key ? 'h-4 w-4' : 'h-3 w-3'}`}
                    style={{ background: colourOf(b.colour)[2] }} />
                </span>
              ))}
              <span className="absolute left-2 top-2 rounded bg-white/80 px-1.5 py-0.5 text-xs dark:bg-neutral-900/80">N ↑</span>
            </div>
            <ul className="mt-3 space-y-1" aria-label="Legend">
              {blips.map((b) => (
                <li key={b.key} className="flex items-center gap-2 text-xs">
                  <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: colourOf(b.colour)[2] }} />
                  <span className="font-medium">{b.label || 'Untitled'}</span>
                  <span className="font-mono text-neutral-500">sprite {b.sprite} · colour {b.colour}{b.radius > 0 ? ` · radius ${flt(b.radius)}` : ''}{b.route ? ' · route' : ''}</span>
                </li>
              ))}
            </ul>
            <p className={hintCls}>Relative positions only, scaled to fit — north is up. Stand at the spot in game and copy your position with your server’s coords command, vMenu or txAdmin.</p>
          </section>
          <section className={cardCls} aria-label="Output language">
            <Seg label="Output language" value={lang} onChange={(v) => setLang(v as 'lua' | 'js')}
              options={[['lua', 'Lua'], ['js', 'JavaScript']]} />
          </section>
          <FilesPanel files={files} issues={issues} zipName="blips.zip" zipPrefix="blips"
            okText="Blips ready: no problems found." />
        </div>
      </div>
    </div>
  );
}

/* ================= Lua / JS script builder ================= */

type BlockType = 'command' | 'event_cs' | 'event_sc' | 'thread' | 'keybind' | 'export' | 'blip' | 'marker' | 'menu' | 'database' | 'convar' | 'nui' | 'target';
interface Block {
  key: string; type: BlockType; name: string; side: 'client' | 'server';
  restricted: boolean; interval: number; bind: string; label: string;
  x: number; y: number; z: number; sprite: number; colour: number; value: string;
}
interface BlockDef {
  type: BlockType; label: string; hint: string; fields: string[];
  langs: Array<'lua' | 'js'>; defaults: Partial<Block>;
}
const BLOCK_DEFS: BlockDef[] = [
  { type: 'command', label: 'Commands', hint: 'A chat / console command', fields: ['name', 'side', 'restricted'], langs: ['lua', 'js'], defaults: { name: 'hello', side: 'client' } },
  { type: 'event_cs', label: 'Net events', hint: 'Client sends, server handles', fields: ['name'], langs: ['lua', 'js'], defaults: { name: 'ping' } },
  { type: 'event_sc', label: 'Server → client event', hint: 'Server sends, client handles', fields: ['name'], langs: ['lua', 'js'], defaults: { name: 'notify' } },
  { type: 'thread', label: 'Threads', hint: 'A loop on a timer', fields: ['side', 'interval'], langs: ['lua', 'js'], defaults: { side: 'client', interval: 1000 } },
  { type: 'keybind', label: 'Keybind', hint: 'A key players can rebind in Settings', fields: ['name', 'label', 'bind'], langs: ['lua', 'js'], defaults: { name: 'action', label: 'Use the action', bind: 'E' } },
  { type: 'export', label: 'Exports', hint: 'A function other resources can call', fields: ['name', 'side'], langs: ['lua', 'js'], defaults: { name: 'getState', side: 'client' } },
  { type: 'blip', label: 'Blips', hint: 'A map blip', fields: ['label', 'coords', 'sprite', 'colour'], langs: ['lua', 'js'], defaults: { label: 'Legion Square', x: 195.17, y: -933.77, z: 29.7, sprite: 280, colour: 2 } },
  { type: 'marker', label: 'Marker + [E]', hint: 'A floor marker with a key prompt', fields: ['name', 'label', 'coords'], langs: ['lua', 'js'], defaults: { name: 'use_point', label: 'interact', x: 24.47, y: -1346.62, z: 29.5 } },
  { type: 'menu', label: 'Menus (ox_lib)', hint: 'An ox_lib context menu', fields: ['name', 'label'], langs: ['lua'], defaults: { name: 'main_menu', label: 'Main menu' } },
  { type: 'database', label: 'Database (oxmysql)', hint: 'A query with oxmysql', fields: ['name', 'value'], langs: ['lua', 'js'], defaults: { name: 'getRows', value: 'SELECT * FROM players LIMIT ?' } },
  { type: 'convar', label: 'Convars', hint: 'A server.cfg setting', fields: ['name', 'value', 'side'], langs: ['lua', 'js'], defaults: { name: 'debug', value: 'false', side: 'server' } },
  { type: 'nui', label: 'NUI callbacks', hint: 'Your HTML page calls back into the script', fields: ['name'], langs: ['lua', 'js'], defaults: { name: 'close' } },
  { type: 'target', label: 'ox_target zones', hint: 'Aim at a spot to get an option', fields: ['name', 'label', 'coords'], langs: ['lua', 'js'], defaults: { name: 'counter', label: 'Use the counter', x: 24.47, y: -1346.62, z: 29.5 } },
];
const BLOCK_SETS: Array<{ id: string; label: string; hint: string; blocks: Array<[BlockType, Partial<Block>]> }> = [
  { id: 'admin', label: 'Admin command', hint: 'An ACE-restricted server command, plus an event the server can send to one player’s client', blocks: [['command', { name: 'fix', side: 'server', restricted: true }], ['event_sc', { name: 'fixVehicle' }]] },
  { id: 'point', label: 'Interaction point', hint: 'A blip, a marker with [E], and a server event to validate the action', blocks: [['blip', {}], ['marker', {}], ['event_cs', { name: 'use' }]] },
  { id: 'keybind', label: 'Key action', hint: 'A rebindable key that asks the server to do something', blocks: [['keybind', {}], ['event_cs', { name: 'action' }]] },
  { id: 'data', label: 'Data + export', hint: 'A database query behind an export other resources can call', blocks: [['database', {}], ['export', { name: 'getRows', side: 'server' }], ['convar', {}]] },
];

function makeBlock(type: BlockType, overrides: Partial<Block> = {}): Block {
  const def = BLOCK_DEFS.find((d) => d.type === type) as BlockDef;
  return {
    key: uid(), type, name: '', side: 'client', restricted: false, interval: 1000,
    bind: 'E', label: '', x: 0, y: 0, z: 0, sprite: 1, colour: 0, value: '',
    ...def.defaults, ...overrides,
  };
}
const commandName = (b: Block) => (b.name || 'command').replace(/[^A-Za-z0-9_-]/g, '');
const eventName = (res: string, side: string, name: string) => `${res}:${side}:${toIdent(name || 'event')}`;

function luaBlock(b: Block, res: string): { client: string[]; server: string[] } {
  const client: string[] = []; const server: string[] = [];
  const ident = toIdent(b.name || 'value');
  switch (b.type) {
    case 'command': {
      const name = commandName(b);
      if (b.side === 'server') {
        server.push(
          `-- /${name}${b.restricted ? `: needs "add_ace group.admin command.${name} allow" in server.cfg` : ''}`,
          `RegisterCommand(${luaStr(name)}, function(source, args)`,
          '    if source == 0 then',
          `        print(${luaStr(`/${name} only works in game`)})`,
          '        return',
          '    end',
          `    TriggerClientEvent('chat:addMessage', source, { args = { ${luaStr(name)}, ('You ran /%s with %d argument(s)'):format(${luaStr(name)}, #args) } })`,
          `end, ${b.restricted})`,
        );
      } else {
        client.push(
          `-- /${name}`,
          `RegisterCommand(${luaStr(name)}, function(source, args)`,
          `    TriggerEvent('chat:addMessage', { args = { ${luaStr(name)}, ('You ran /%s with %d argument(s)'):format(${luaStr(name)}, #args) } })`,
          'end, false)',
        );
      }
      break;
    }
    case 'event_cs': {
      const ev = eventName(res, 'server', b.name);
      const fn = `send${toPascal(b.name || 'event')}`;
      client.push(`-- Call ${fn}({ ... }) to send ${ev} to the server.`, `local function ${fn}(data)`, `    TriggerServerEvent(${luaStr(ev)}, data)`, 'end');
      server.push(
        `RegisterNetEvent(${luaStr(ev)}, function(data)`,
        '    local src = source',
        '    -- Anything from a client can be faked: check it before using it.',
        "    if type(data) ~= 'table' then return end",
        `    print(('%s sent ${ev}'):format(GetPlayerName(src)))`,
        'end)',
      );
      break;
    }
    case 'event_sc': {
      const ev = eventName(res, 'client', b.name);
      const fn = `send${toPascal(b.name || 'event')}`;
      server.push(`-- Call ${fn}(playerId, { ... }) to send ${ev} to one player (-1 = everyone).`, `local function ${fn}(target, data)`, `    TriggerClientEvent(${luaStr(ev)}, target, data)`, 'end');
      client.push(`RegisterNetEvent(${luaStr(ev)}, function(data)`, "    print(('received %s'):format(json.encode(data)))", 'end)');
      break;
    }
    case 'thread': {
      const ms = Math.max(0, Math.round(b.interval));
      const body = b.side === 'server'
        ? ['        local online = #GetPlayers()', '        -- server work here, e.g. save, clean up, pay salaries']
        : ['        local ped = PlayerPedId()', '        local inVehicle = IsPedInAnyVehicle(ped, false)', '        -- client work here'];
      (b.side === 'server' ? server : client).push(
        `-- Runs every ${ms === 0 ? 'frame (keep it light)' : `${ms} ms`}.`,
        'CreateThread(function()', '    while true do', ...body, `        Wait(${ms})`, '    end', 'end)',
      );
      break;
    }
    case 'keybind': {
      const id = `${res}_${toIdent(b.name || 'action')}`.toLowerCase();
      client.push(
        '-- Players can change the key in Settings > Key Bindings > FiveM.',
        `RegisterCommand(${luaStr(`+${id}`)}, function()`,
        '    -- key pressed',
        `    TriggerEvent('chat:addMessage', { args = { ${luaStr(b.label || id)}, 'pressed' } })`,
        'end, false)',
        `RegisterCommand(${luaStr(`-${id}`)}, function() end, false) -- key released`,
        `RegisterKeyMapping(${luaStr(`+${id}`)}, ${luaStr(b.label || 'Action')}, 'keyboard', ${luaStr(b.bind || 'E')})`,
      );
      break;
    }
    case 'export': {
      const name = toIdent(b.name || 'getState');
      (b.side === 'server' ? server : client).push(
        `-- Other resources: exports['${res}']:${name}()`,
        `exports(${luaStr(name)}, function()`,
        '    return { resource = GetCurrentResourceName() }',
        'end)',
      );
      break;
    }
    case 'blip':
      client.push(
        'CreateThread(function()',
        `    local blip = AddBlipForCoord(${flt(b.x)}, ${flt(b.y)}, ${flt(b.z)})`,
        `    SetBlipSprite(blip, ${Math.round(b.sprite)})`,
        `    SetBlipColour(blip, ${Math.round(b.colour)})`,
        '    SetBlipScale(blip, 0.8)',
        '    SetBlipAsShortRange(blip, true)',
        "    BeginTextCommandSetBlipName('STRING')",
        `    AddTextComponentSubstringPlayerName(${luaStr(b.label || 'Blip')})`,
        '    EndTextCommandSetBlipName(blip)',
        'end)',
      );
      break;
    case 'marker': {
      const ev = `${res}:client:${toIdent(b.name || 'use_point')}`;
      client.push(
        `local ${ident} = vec3(${flt(b.x)}, ${flt(b.y)}, ${flt(b.z)})`, '',
        '-- Sleeps 1 s while far away, draws every frame when close.',
        'CreateThread(function()',
        '    while true do',
        '        local sleep = 1000',
        `        local dist = #(GetEntityCoords(PlayerPedId()) - ${ident})`,
        '        if dist < 20.0 then',
        '            sleep = 0',
        `            DrawMarker(2, ${ident}.x, ${ident}.y, ${ident}.z, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.3, 0.3, 0.3, 255, 255, 255, 180, false, true, 2, false, nil, nil, false)`,
        '            if dist < 1.5 then',
        "                BeginTextCommandDisplayHelp('STRING')",
        `                AddTextComponentSubstringPlayerName(${luaStr(`Press ~INPUT_CONTEXT~ to ${b.label || 'interact'}`)})`,
        '                EndTextCommandDisplayHelp(0, false, false, -1)',
        '                if IsControlJustReleased(0, 38) then -- E',
        `                    TriggerEvent(${luaStr(ev)})`,
        '                end',
        '            end',
        '        end',
        '        Wait(sleep)',
        '    end',
        'end)', '',
        `AddEventHandler(${luaStr(ev)}, function()`,
        `    print(${luaStr(`${b.name || 'point'} used`)})`,
        'end)',
      );
      break;
    }
    case 'menu': {
      const id = `${res}:${toIdent(b.name || 'menu')}`;
      client.push(
        'lib.registerContext({',
        `    id = ${luaStr(id)},`,
        `    title = ${luaStr(b.label || 'Menu')},`,
        '    options = {',
        '        {',
        "            title = 'Check my position',",
        "            icon = 'location-dot',",
        '            onSelect = function()',
        '                local c = GetEntityCoords(PlayerPedId())',
        "                lib.notify({ description = ('%.2f, %.2f, %.2f'):format(c.x, c.y, c.z) })",
        '            end,',
        '        },',
        '        {',
        "            title = 'Close',",
        "            icon = 'xmark',",
        '        },',
        '    },',
        '})', '',
        `RegisterCommand(${luaStr(toIdent(b.name || 'menu'))}, function()`,
        `    lib.showContext(${luaStr(id)})`,
        'end, false)',
      );
      break;
    }
    case 'database': {
      const fn = toIdent(b.name || 'getRows');
      const params = (b.value.match(/\?/g) ?? []).map((_, i) => (i === 0 ? '10' : 'nil'));
      server.push(
        "-- oxmysql: '@oxmysql/lib/MySQL.lua' is loaded in fxmanifest.lua.",
        `local function ${fn}()`,
        `    return MySQL.query.await(${luaStr(b.value || 'SELECT 1')}, { ${params.join(', ')} })`,
        'end',
      );
      break;
    }
    case 'convar': {
      const key = `${res}_${toIdent(b.name || 'setting')}`;
      const isBool = /^(true|false)$/i.test(b.value);
      (b.side === 'server' ? server : client).push(
        `-- server.cfg: ${b.side === 'client' ? 'setr' : 'set'} ${key} ${b.value || 'value'}${b.side === 'client' ? ' (setr so clients can read it)' : ''}`,
        isBool
          ? `local ${toIdent(b.name || 'setting')} = GetConvar(${luaStr(key)}, ${luaStr(b.value.toLowerCase())}) == 'true'`
          : `local ${toIdent(b.name || 'setting')} = GetConvar(${luaStr(key)}, ${luaStr(b.value)})`,
      );
      break;
    }
    case 'nui': {
      const name = toIdent(b.name || 'close');
      client.push(
        `-- Your page calls: fetch(\`https://\${GetParentResourceName()}/${name}\`, { method: 'POST', body: JSON.stringify({}) })`,
        `RegisterNUICallback(${luaStr(name)}, function(data, cb)`,
        name === 'close' ? '    SetNuiFocus(false, false)' : '    -- data is the JSON body the page sent',
        '    cb({ ok = true })',
        'end)',
      );
      break;
    }
    case 'target': {
      const ev = `${res}:client:${toIdent(b.name || 'target')}`;
      client.push(
        'exports.ox_target:addBoxZone({',
        `    name = ${luaStr(`${res}:${toIdent(b.name || 'target')}`)},`,
        `    coords = vec3(${flt(b.x)}, ${flt(b.y)}, ${flt(b.z)}),`,
        '    size = vec3(1.5, 1.5, 2.0),',
        '    rotation = 0.0,',
        '    options = {',
        '        {',
        `            name = ${luaStr(ev)},`,
        `            label = ${luaStr(b.label || 'Interact')},`,
        "            icon = 'fa-solid fa-hand',",
        '            distance = 2.0,',
        '            onSelect = function()',
        `                TriggerEvent(${luaStr(ev)})`,
        '            end,',
        '        },',
        '    },',
        '})', '',
        `AddEventHandler(${luaStr(ev)}, function()`,
        `    print(${luaStr(`${b.label || 'target'} selected`)})`,
        'end)',
      );
      break;
    }
  }
  return { client, server };
}

function jsBlock(b: Block, res: string): { client: string[]; server: string[] } {
  const client: string[] = []; const server: string[] = [];
  const ident = toIdent(b.name || 'value');
  switch (b.type) {
    case 'command': {
      const name = commandName(b);
      if (b.side === 'server') {
        server.push(
          `// /${name}${b.restricted ? `: needs "add_ace group.admin command.${name} allow" in server.cfg` : ''}`,
          `RegisterCommand(${jsStr(name)}, (source, args) => {`,
          '  if (source === 0) {',
          `    console.log(${jsStr(`/${name} only works in game`)});`,
          '    return;',
          '  }',
          `  emitNet('chat:addMessage', source, { args: [${jsStr(name)}, \`You ran /${name} with \${args.length} argument(s)\`] });`,
          `}, ${b.restricted});`,
        );
      } else {
        client.push(
          `// /${name}`,
          `RegisterCommand(${jsStr(name)}, (source, args) => {`,
          `  emit('chat:addMessage', { args: [${jsStr(name)}, \`You ran /${name} with \${args.length} argument(s)\`] });`,
          '}, false);',
        );
      }
      break;
    }
    case 'event_cs': {
      const ev = eventName(res, 'server', b.name);
      const fn = `send${toPascal(b.name || 'event')}`;
      client.push(`// Call ${fn}({ ... }) to send ${ev} to the server.`, `function ${fn}(data) {`, `  emitNet(${jsStr(ev)}, data);`, '}');
      server.push(
        `onNet(${jsStr(ev)}, (data) => {`,
        '  const src = global.source;',
        '  // Anything from a client can be faked: check it before using it.',
        "  if (typeof data !== 'object' || data === null) return;",
        `  console.log(\`\${GetPlayerName(src)} sent ${ev}\`);`,
        '});',
      );
      break;
    }
    case 'event_sc': {
      const ev = eventName(res, 'client', b.name);
      const fn = `send${toPascal(b.name || 'event')}`;
      server.push(`// Call ${fn}(playerId, { ... }) to send ${ev} to one player (-1 = everyone).`, `function ${fn}(target, data) {`, `  emitNet(${jsStr(ev)}, target, data);`, '}');
      client.push(`onNet(${jsStr(ev)}, (data) => {`, "  console.log('received', JSON.stringify(data));", '});');
      break;
    }
    case 'thread': {
      const ms = Math.max(0, Math.round(b.interval));
      const body = b.side === 'server'
        ? ['  const online = getPlayers().length;', '  // server work here']
        : ['  const ped = PlayerPedId();', '  const inVehicle = IsPedInAnyVehicle(ped, false);', '  // client work here'];
      (b.side === 'server' ? server : client).push(
        ms === 0 ? '// Runs every frame: keep it light.' : `// Runs every ${ms} ms.`,
        ms === 0 ? 'setTick(() => {' : 'setInterval(() => {',
        ...body,
        ms === 0 ? '});' : `}, ${ms});`,
      );
      break;
    }
    case 'keybind': {
      const id = `${res}_${toIdent(b.name || 'action')}`.toLowerCase();
      client.push(
        '// Players can change the key in Settings > Key Bindings > FiveM.',
        `RegisterCommand(${jsStr(`+${id}`)}, () => {`,
        `  emit('chat:addMessage', { args: [${jsStr(b.label || id)}, 'pressed'] });`,
        '}, false);',
        `RegisterCommand(${jsStr(`-${id}`)}, () => {}, false); // key released`,
        `RegisterKeyMapping(${jsStr(`+${id}`)}, ${jsStr(b.label || 'Action')}, 'keyboard', ${jsStr(b.bind || 'E')});`,
      );
      break;
    }
    case 'export': {
      const name = toIdent(b.name || 'getState');
      (b.side === 'server' ? server : client).push(
        `// Other resources: exports['${res}'].${name}()`,
        `exports(${jsStr(name)}, () => ({ resource: GetCurrentResourceName() }));`,
      );
      break;
    }
    case 'blip':
      client.push(
        '{',
        `  const blip = AddBlipForCoord(${flt(b.x)}, ${flt(b.y)}, ${flt(b.z)});`,
        `  SetBlipSprite(blip, ${Math.round(b.sprite)});`,
        `  SetBlipColour(blip, ${Math.round(b.colour)});`,
        '  SetBlipScale(blip, 0.8);',
        '  SetBlipAsShortRange(blip, true);',
        "  BeginTextCommandSetBlipName('STRING');",
        `  AddTextComponentSubstringPlayerName(${jsStr(b.label || 'Blip')});`,
        '  EndTextCommandSetBlipName(blip);',
        '}',
      );
      break;
    case 'marker': {
      const ev = `${res}:client:${toIdent(b.name || 'use_point')}`;
      client.push(
        `const ${ident} = [${flt(b.x)}, ${flt(b.y)}, ${flt(b.z)}];`, '',
        '// Checks once a second while far away, draws every frame when close.',
        `let ${ident}_near = false;`,
        'setInterval(() => {',
        '  const [x, y, z] = GetEntityCoords(PlayerPedId(), true);',
        `  ${ident}_near = GetDistanceBetweenCoords(x, y, z, ...${ident}, true) < 20.0;`,
        '}, 1000);', '',
        'setTick(() => {',
        `  if (!${ident}_near) return;`,
        '  const [x, y, z] = GetEntityCoords(PlayerPedId(), true);',
        `  DrawMarker(2, ...${ident}, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.3, 0.3, 0.3, 255, 255, 255, 180, false, true, 2, false, null, null, false);`,
        `  if (GetDistanceBetweenCoords(x, y, z, ...${ident}, true) < 1.5) {`,
        "    BeginTextCommandDisplayHelp('STRING');",
        `    AddTextComponentSubstringPlayerName(${jsStr(`Press ~INPUT_CONTEXT~ to ${b.label || 'interact'}`)});`,
        '    EndTextCommandDisplayHelp(0, false, false, -1);',
        `    if (IsControlJustReleased(0, 38)) emit(${jsStr(ev)}); // E`,
        '  }',
        '});', '',
        `on(${jsStr(ev)}, () => {`,
        `  console.log(${jsStr(`${b.name || 'point'} used`)});`,
        '});',
      );
      break;
    }
    case 'database': {
      const fn = toIdent(b.name || 'getRows');
      const params = (b.value.match(/\?/g) ?? []).map((_, i) => (i === 0 ? '10' : 'null'));
      server.push(`async function ${fn}() {`, `  return await query(${jsStr(b.value || 'SELECT 1')}, [${params.join(', ')}]);`, '}');
      break;
    }
    case 'convar': {
      const key = `${res}_${toIdent(b.name || 'setting')}`;
      const isBool = /^(true|false)$/i.test(b.value);
      (b.side === 'server' ? server : client).push(
        `// server.cfg: ${b.side === 'client' ? 'setr' : 'set'} ${key} ${b.value || 'value'}${b.side === 'client' ? ' (setr so clients can read it)' : ''}`,
        isBool
          ? `const ${toIdent(b.name || 'setting')} = GetConvar(${jsStr(key)}, ${jsStr(b.value.toLowerCase())}) === 'true';`
          : `const ${toIdent(b.name || 'setting')} = GetConvar(${jsStr(key)}, ${jsStr(b.value)});`,
      );
      break;
    }
    case 'nui': {
      const name = toIdent(b.name || 'close');
      client.push(
        `// Your page calls: fetch(\`https://\${GetParentResourceName()}/${name}\`, { method: 'POST', body: '{}' })`,
        `RegisterNuiCallbackType(${jsStr(name)});`,
        `on(${jsStr(`__cfx_nui:${name}`)}, (data, cb) => {`,
        name === 'close' ? '  SetNuiFocus(false, false);' : '  // data is the JSON body the page sent',
        '  cb({ ok: true });',
        '});',
      );
      break;
    }
    case 'target': {
      const ev = `${res}:client:${toIdent(b.name || 'target')}`;
      client.push(
        'exports.ox_target.addBoxZone({',
        `  name: ${jsStr(`${res}:${toIdent(b.name || 'target')}`)},`,
        `  coords: [${flt(b.x)}, ${flt(b.y)}, ${flt(b.z)}],`,
        '  size: [1.5, 1.5, 2.0],',
        '  rotation: 0.0,',
        '  options: [',
        '    {',
        `      name: ${jsStr(ev)},`,
        `      label: ${jsStr(b.label || 'Interact')},`,
        "      icon: 'fa-solid fa-hand',",
        '      distance: 2.0,',
        `      onSelect: () => emit(${jsStr(ev)}),`,
        '    },',
        '  ],',
        '});', '',
        `on(${jsStr(ev)}, () => console.log(${jsStr(`${b.label || 'target'} selected`)}));`,
      );
      break;
    }
    default:
      break;
  }
  return { client, server };
}

function buildScriptFiles(blocks: Block[], resName: string, lang: 'lua' | 'js'): OutFile[] {
  const res = resName.replace(/[^A-Za-z0-9_-]/g, '') || 'my_module';
  const client: string[] = []; const server: string[] = [];
  const counts = new Map<string, number>();
  const usable = blocks
    .filter((b) => (BLOCK_DEFS.find((d) => d.type === b.type) as BlockDef).langs.includes(lang))
    .map((b) => {
      if (!b.name) return b;
      const key = `${b.type}:${b.name}`;
      const n = (counts.get(key) ?? 0) + 1;
      counts.set(key, n);
      return n > 1 ? { ...b, name: `${b.name}_${n}` } : b;
    });
  if (lang === 'js' && usable.some((b) => b.type === 'database')) {
    server.push(
      '// oxmysql (must be started before this resource).',
      'function query(sql, params = []) {',
      '  return new Promise((resolve) => exports.oxmysql.query(sql, params, resolve));',
      '}',
    );
  }
  for (const b of usable) {
    const parts = lang === 'lua' ? luaBlock(b, res) : jsBlock(b, res);
    if (parts.client.length) client.push(...(client.length ? [''] : []), ...parts.client);
    if (parts.server.length) server.push(...(server.length ? [''] : []), ...parts.server);
  }
  const ext = lang === 'lua' ? 'lua' : 'js';
  const header = (side: string) => (lang === 'lua' ? `-- ${res}: ${side} side` : `// ${res}: ${side} side`);
  const has = (type: BlockType) => usable.some((b) => b.type === type);
  const manifest = ["fx_version 'cerulean'", "game 'gta5'"];
  if (lang === 'lua') manifest.push("lua54 'yes'");
  manifest.push('', `name ${luaStr(res)}`, "version '1.0.0'", '');
  if (lang === 'lua' && has('menu')) manifest.push("shared_script '@ox_lib/init.lua'");
  if (client.length) manifest.push(`client_script 'client.${ext}'`);
  if (server.length) {
    if (lang === 'lua' && has('database')) manifest.push('server_scripts {', "    '@oxmysql/lib/MySQL.lua',", "    'server.lua',", '}');
    else manifest.push(`server_script 'server.${ext}'`);
  }
  const deps = [
    ...(lang === 'lua' && has('menu') ? ['ox_lib'] : []),
    ...(has('database') ? ['oxmysql'] : []),
    ...(has('target') ? ['ox_target'] : []),
  ];
  if (deps.length) manifest.push('', 'dependencies {', ...deps.map((d) => `    '${d}',`), '}');
  const files: OutFile[] = [];
  if (client.length) files.push({ name: `client.${ext}`, code: `${[header('client'), '', ...client, ''].join('\n')}`, note: 'Runs on each player’s game.' });
  if (server.length) files.push({ name: `server.${ext}`, code: `${[header('server'), '', ...server, ''].join('\n')}`, note: 'Runs on the server.' });
  if (files.length) files.push({ name: 'fxmanifest.lua', code: `${manifest.join('\n')}\n`, note: 'Loads the files above. The .zip is a complete resource.' });
  return files;
}

function BlockFields({ block, onChange }: { block: Block; onChange: (patch: Partial<Block>) => void }) {
  const def = BLOCK_DEFS.find((d) => d.type === block.type) as BlockDef;
  const fields = def.fields;
  return (
    <div className="space-y-3 border-t border-neutral-200 px-3 pb-3 pt-3 dark:border-neutral-800">
      <div className="grid grid-cols-2 gap-3">
        {fields.includes('name') && (
          <Field label={block.type === 'command' ? 'Command' : block.type === 'database' ? 'Function' : block.type === 'convar' ? 'Setting' : 'Name'}>
            <input value={block.name} className={`${inputCls} font-mono`}
              onChange={(e) => onChange({ name: e.currentTarget.value.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) })} />
          </Field>
        )}
        {fields.includes('label') && (
          <Field label={block.type === 'marker' ? 'Prompt verb' : 'Label'}>
            <input value={block.label} className={inputCls}
              onChange={(e) => onChange({ label: e.currentTarget.value.slice(0, 60) })} />
          </Field>
        )}
        {fields.includes('bind') && (
          <Field label="Default key">
            <input value={block.bind} className={`${inputCls} font-mono`}
              onChange={(e) => onChange({ bind: e.currentTarget.value.toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 12) })} />
          </Field>
        )}
        {fields.includes('interval') && (
          <Field label="Every (ms)" hint={block.interval === 0 ? '0 = every frame' : undefined}>
            <input type="number" min={0} step={100} value={block.interval} className={`${inputCls} font-mono`}
              onChange={(e) => onChange({ interval: Math.max(0, Math.round(num(e.currentTarget.value))) })} />
          </Field>
        )}
        {fields.includes('sprite') && (
          <Field label="Sprite">
            <input type="number" min={0} value={block.sprite} className={`${inputCls} font-mono`}
              onChange={(e) => onChange({ sprite: Math.max(0, Math.round(num(e.currentTarget.value))) })} />
          </Field>
        )}
        {fields.includes('colour') && (
          <Field label="Colour">
            <input type="number" min={0} value={block.colour} className={`${inputCls} font-mono`}
              onChange={(e) => onChange({ colour: Math.max(0, Math.round(num(e.currentTarget.value))) })} />
          </Field>
        )}
      </div>
      {fields.includes('value') && (
        <Field label={block.type === 'database' ? 'SQL' : 'Default value'}>
          <input value={block.value} className={`${inputCls} font-mono`}
            onChange={(e) => onChange({ value: e.currentTarget.value.slice(0, 200) })} />
        </Field>
      )}
      {fields.includes('coords') && (
        <div className="grid grid-cols-3 gap-2">
          {(['x', 'y', 'z'] as const).map((axis) => (
            <Field key={axis} label={axis.toUpperCase()}>
              <input type="number" step="0.01" value={block[axis]} className={`${inputCls} font-mono`}
                onChange={(e) => onChange({ [axis]: num(e.currentTarget.value) } as Partial<Block>)} />
            </Field>
          ))}
        </div>
      )}
      {(fields.includes('side') || fields.includes('restricted')) && (
        <div className="space-y-2">
          {fields.includes('side') && (
            <Seg label="Side" value={block.side} onChange={(v) => onChange({ side: v as 'client' | 'server' })}
              options={[['client', 'Client'], ['server', 'Server']]} />
          )}
          {fields.includes('restricted') && block.side === 'server' && (
            <Toggle label="Admins only (ACE)" hint={`add_ace group.admin command.${block.name || 'name'} allow`}
              on={block.restricted} onChange={(v) => onChange({ restricted: v })} />
          )}
        </div>
      )}
    </div>
  );
}

function ScriptBuilderTool({ lang }: { lang: 'lua' | 'js' }) {
  const [moduleName, setModuleName] = useState('my_module');
  const [blocks, setBlocks] = useState<Block[]>(() => [makeBlock('command'), makeBlock('event_cs')]);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const res = moduleName.replace(/[^A-Za-z0-9_-]/g, '') || 'my_module';
  const files = useMemo(() => buildScriptFiles(blocks, res, lang), [blocks, res, lang]);
  const available = BLOCK_DEFS.filter((d) => d.langs.includes(lang));

  const move = (key: string, delta: number) => setBlocks((arr) => {
    const i = arr.findIndex((b) => b.key === key);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= arr.length) return arr;
    const next = [...arr];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });

  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">
        {lang === 'lua'
          ? 'Stack blocks — commands, net events, threads, keybinds, exports, blips, a marker with an [E] prompt, ox_lib menus, oxmysql queries, convars, NUI callbacks and ox_target zones — into a working client.lua, server.lua and fxmanifest.lua. Each block lands in the right file; anything that touches money, items or jobs belongs on the server.'
          : 'Stack blocks into a working client.js, server.js and fxmanifest.lua for FiveM’s JavaScript runtime — plain JS with no build step. Threads become intervals or per-frame ticks, and net events work the same as in Lua. For TypeScript, rename the files to .ts, add the @citizenfx/client and @citizenfx/server types and bundle to JS yourself.'}
        {' '}Event names follow resource:side:event, so two scripts never answer each other’s events by accident.
      </p>
      <section className={cardCls} aria-label="Module name">
        <Field label="Module name" hint="The resource folder name. Events are prefixed with it (name:server:event).">
          <input value={moduleName} maxLength={40} placeholder="my_module" className={`${inputCls} font-mono`}
            onChange={(e) => setModuleName(e.currentTarget.value.replace(/[^A-Za-z0-9_-]/g, '_'))} />
        </Field>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <section className={cardCls} aria-label="Add blocks">
            <h3 className="mb-3 text-sm font-semibold">Add blocks</h3>
            <div className="flex flex-wrap gap-2">
              {available.map((def) => (
                <button key={def.type} type="button" title={def.hint}
                  aria-pressed={blocks.some((b) => b.type === def.type)}
                  className={`${btnCls} ${blocks.some((b) => b.type === def.type) ? btnOn : btnOff}`}
                  onClick={() => { const b = makeBlock(def.type); setBlocks((arr) => [...arr, b]); setOpenKey(b.key); }}>
                  + {def.label}
                </button>
              ))}
            </div>
            <p className={hintCls}>Click to add a block (several of the same kind are fine; repeats get _2, _3 names). Highlighted ones are in your script.</p>
          </section>

          <section className={cardCls} aria-label="Your script">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Your script ({blocks.length})</h3>
              {blocks.length > 0 && (
                <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => setBlocks([])}>Clear</button>
              )}
            </div>
            {!blocks.length && <p className="py-3 text-center text-xs text-neutral-500">No blocks yet. Add one above or start from a set below.</p>}
            <ol className="space-y-2">
              {blocks.map((block, i) => {
                const def = BLOCK_DEFS.find((d) => d.type === block.type) as BlockDef;
                const open = openKey === block.key;
                return (
                  <li key={block.key} className={`rounded-xl border ${open ? 'border-blue-600/60 bg-blue-600/5' : 'border-neutral-200 dark:border-neutral-800'}`}>
                    <div className="flex items-center gap-2 px-3 py-2">
                      <span className="w-4 shrink-0 text-right font-mono text-xs text-neutral-500">{i + 1}</span>
                      <button type="button" aria-expanded={open} className="min-h-[44px] min-w-0 flex-1 text-left"
                        onClick={() => setOpenKey(open ? null : block.key)}>
                        <span className="block truncate text-xs font-semibold">
                          {def.label}
                          {block.name && <span className="ml-1.5 font-mono font-normal text-neutral-500">{block.name}</span>}
                        </span>
                        <span className="block truncate text-xs text-neutral-500">{def.hint}</span>
                      </button>
                      <button type="button" aria-label={`Move ${def.label} up`} disabled={i === 0}
                        className={`${btnCls} ${btnOff}`} onClick={() => move(block.key, -1)}>↑</button>
                      <button type="button" aria-label={`Move ${def.label} down`} disabled={i === blocks.length - 1}
                        className={`${btnCls} ${btnOff}`} onClick={() => move(block.key, 1)}>↓</button>
                      <button type="button" aria-label={`Remove ${def.label}`}
                        className={`${btnCls} ${btnOff}`}
                        onClick={() => setBlocks((arr) => arr.filter((b) => b.key !== block.key))}>Remove</button>
                    </div>
                    {open && (
                      <BlockFields block={block}
                        onChange={(patch) => setBlocks((arr) => arr.map((b) => (b.key === block.key ? { ...b, ...patch } : b)))} />
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          <section className={cardCls} aria-label="Start from a set">
            <h3 className="mb-3 text-sm font-semibold">Start from a set</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {BLOCK_SETS.map((set) => (
                <button key={set.id} type="button" className={`${btnCls} ${btnOff} text-left`}
                  onClick={() => { setBlocks(set.blocks.map(([type, over]) => makeBlock(type, over))); setOpenKey(null); }}>
                  <span className="block text-xs font-semibold">{set.label}</span>
                  <span className="block text-xs text-neutral-500">{set.hint}</span>
                </button>
              ))}
            </div>
            <p className={hintCls}>Replaces the blocks above.</p>
          </section>
        </div>

        <div className="space-y-4">
          <FilesPanel files={files} issues={blocks.length ? [] : [{ level: 'info', text: 'Add a block to see the code.' }]}
            zipName={`${res}.zip`} zipPrefix={res}
            okText={`${lang === 'lua' ? 'Lua' : 'JavaScript'} resource ready: unzip into resources, add ensure ${res} to server.cfg and restart.`} />
          <p className="text-xs text-neutral-500">
            Dependencies such as ox_lib, oxmysql or ox_target are listed in fxmanifest.lua and must start before this resource.
            Try generated files on a local or test server first: start it, read the console, and fix any missing dependency or name mismatch before copying to a live server.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ================= script template generator ================= */

type Framework = 'qbcore' | 'qbox' | 'esx' | 'standalone';
const FRAMEWORKS: Array<[Framework, string]> = [['qbcore', 'QBCore'], ['qbox', 'Qbox'], ['esx', 'ESX'], ['standalone', 'Standalone']];
const FW_RESOURCE: Record<Framework, string | null> = { qbcore: 'qb-core', qbox: 'qbx_core', esx: 'es_extended', standalone: null };
const fwDeps = (fw: Framework, ...extra: string[]) => [...(FW_RESOURCE[fw] ? [FW_RESOURCE[fw] as string] : []), ...extra];
const indent = (lines: string[], level = 1) => lines.map((l) => (l ? '    '.repeat(level) + l : l));
function playerLines(fw: Framework, src = 'source'): string[] {
  if (fw === 'qbcore') return [`local Player = QBCore.Functions.GetPlayer(${src})`, 'if not Player then return end'];
  if (fw === 'qbox') return [`local player = exports.qbx_core:GetPlayer(${src})`, 'if not player then return end'];
  if (fw === 'esx') return [`local xPlayer = ESX.GetPlayerFromId(${src})`, 'if not xPlayer then return end'];
  return [];
}
const clientHeader = (fw: Framework) => (fw === 'qbcore'
  ? "local QBCore = exports['qb-core']:GetCoreObject()\n\n"
  : fw === 'esx' ? '--1 ESX comes from @es_extended/imports.lua (fxmanifest.lua).\n\n' : '');
const serverHeader = clientHeader;
function notifyExpr(fw: Framework, expr: string, kind = 'inform', forceOx = false): string {
  if (forceOx || fw === 'qbox') return `lib.notify({ description = ${expr}, type = '${kind}' })`;
  if (fw === 'qbcore') return `QBCore.Functions.Notify(${expr}, '${kind === 'inform' ? 'primary' : kind}')`;
  if (fw === 'esx') return `ESX.ShowNotification(${expr})`;
  return `TriggerEvent('chat:addMessage', { args = { GetCurrentResourceName(), ${expr} } })`;
}

interface TemplateOut {
  deps: string[]; oxlib?: boolean; client?: string; server?: string; config?: string;
  extra?: Array<{ path: string; code: string }>;
}
interface TemplateDef {
  id: string; label: string; group: string; hint: string;
  only?: Framework[]; build: (fw: Framework, name: string) => TemplateOut;
}

const TEMPLATES: TemplateDef[] = [
  {
    id: 'teleport-cmd', label: 'Teleport command', group: 'Admin',
    hint: '/tp x y z, or /tp alone to jump to your waypoint. Admins only, finds the ground for you.',
    build: (fw, t) => ({
      deps: fwDeps(fw),
      server: `--1 /${t} x y z teleports you; /${t} alone sends you to your map waypoint.
-- Admins only: add_ace group.admin command.${t} allow
RegisterCommand('${t}', function(source, args)
    if source == 0 then return print('Use this in game.') end
    local x, y, z = tonumber(args[1]), tonumber(args[2]), tonumber(args[3])
    TriggerClientEvent('${t}:client:teleport', source, x, y, z)
end, true)
`,
      client: `${clientHeader(fw)}--1 Asked by the server (the command is admin-only there).
RegisterNetEvent('${t}:client:teleport', function(x, y, z)
    if GetInvokingResource() then return end -- only from the server, not other scripts
    local ped = PlayerPedId()

    if not x or not y then
        local blip = GetFirstBlipInfoId(8) -- 8 = waypoint
        if not DoesBlipExist(blip) then
            return ${notifyExpr(fw, "'Set a waypoint first.'", 'error')}
        end
        local c = GetBlipInfoIdCoord(blip)
        x, y = c.x, c.y
    end

    if not z then
        --2 The ground height is only known once the area has loaded, so try from the sky down.
        for height = 1000.0, 0.0, -25.0 do
            SetEntityCoordsNoOffset(ped, x, y, height, false, false, false)
            Wait(50)
            local found, groundZ = GetGroundZFor_3dCoord(x, y, height, false)
            if found then
                z = groundZ
                break
            end
        end
        z = z or 100.0
    end

    SetEntityCoords(ped, x, y, z, false, false, false, false)
end)
`,
    }),
  },
  {
    id: 'vehicle-spawner', label: 'Vehicle spawner', group: 'Admin',
    hint: '/car model spawns a vehicle and puts you in the driver seat. Admins only, checks the model exists.',
    build: (fw, t) => ({
      deps: fwDeps(fw),
      server: `-- Admins only: add_ace group.admin command.${t} allow
RegisterCommand('${t}', function(source, args)
    if source == 0 then return print('Use this in game.') end
    TriggerClientEvent('${t}:client:spawn', source, args[1] or 'adder')
end, true)
`,
      client: `${clientHeader(fw)}RegisterNetEvent('${t}:client:spawn', function(model)
    if GetInvokingResource() then return end
    local hash = GetHashKey(model)
    if not IsModelInCdimage(hash) or not IsModelAVehicle(hash) then
        return ${notifyExpr(fw, "('%s is not a vehicle model.'):format(model)", 'error')}
    end

    RequestModel(hash)
    local timeout = GetGameTimer() + 5000
    while not HasModelLoaded(hash) do
        if GetGameTimer() > timeout then return end
        Wait(10)
    end

    local ped = PlayerPedId()
    local coords = GetEntityCoords(ped)
    local vehicle = CreateVehicle(hash, coords.x, coords.y, coords.z, GetEntityHeading(ped), true, false)
    SetModelAsNoLongerNeeded(hash)
    SetVehicleOnGroundProperly(vehicle)
    SetPedIntoVehicle(ped, vehicle, -1)
${fw === 'qbcore' ? "    --1 qb-vehiclekeys: give the keys for the new plate.\n    TriggerEvent('vehiclekeys:client:SetOwner', QBCore.Functions.GetPlate(vehicle))\n" : fw === 'qbox' ? '    --1 Qbox: keys are handled by qbx_vehiclekeys (give them from the server if you need to).\n' : ''}end)
`,
    }),
  },
  {
    id: 'give-weapon', label: 'Give weapon', group: 'Admin',
    hint: '/giveweapon id weapon ammo. Uses the framework inventory, so the weapon is a real item.',
    build: (fw, t) => {
      const give = fw === 'qbcore'
        ? ['local Player = QBCore.Functions.GetPlayer(target)', 'if not Player then return end', 'Player.Functions.AddItem(weapon:lower(), 1)']
        : fw === 'qbox'
          ? ['if not exports.ox_inventory:CanCarryItem(target, weapon:upper(), 1) then return end', 'exports.ox_inventory:AddItem(target, weapon:upper(), 1)']
          : fw === 'esx'
            ? ['local xPlayer = ESX.GetPlayerFromId(target)', 'if not xPlayer then return end', 'xPlayer.addWeapon(weapon:upper(), ammo)']
            : ['GiveWeaponToPed(GetPlayerPed(target), GetHashKey(weapon:upper()), ammo, false, true)'];
      return {
        deps: fwDeps(fw, ...(fw === 'qbox' ? ['ox_inventory'] : [])),
        server: `${serverHeader(fw)}--1 /${t} [player id] [weapon] [ammo], e.g. /${t} 1 weapon_pistol 60
-- Admins only: add_ace group.admin command.${t} allow
RegisterCommand('${t}', function(source, args)
    local target = tonumber(args[1]) or source
    local weapon = args[2] or 'weapon_pistol'
    local ammo = tonumber(args[3]) or 60
    if not GetPlayerName(target) then return print('No player with that id.') end
${indent(give).join('\n')}
end, true)
`,
      };
    },
  },
  {
    id: 'menu-skeleton', label: 'Menu skeleton (ox_lib)', group: 'UI',
    hint: 'An ox_lib context menu with a submenu, an input dialog and a server callback.',
    build: (fw, t) => ({
      deps: fwDeps(fw, 'ox_lib'), oxlib: true,
      server: `${serverHeader(fw)}lib.callback.register('${t}:server:getPing', function(source)
    return GetPlayerPing(source)
end)

RegisterNetEvent('${t}:server:setNote', function(note)
    if type(note) ~= 'string' or #note > 100 then return end
    print(('%s set a note: %s'):format(GetPlayerName(source), note))
end)
`,
      client: `lib.registerContext({
    id = '${t}:settings',
    title = 'Settings',
    menu = '${t}:main', --1 the back arrow returns here
    options = {
        { title = 'Show my ping', icon = 'wifi', onSelect = function()
            local ping = lib.callback.await('${t}:server:getPing', false)
            lib.notify({ description = ('Ping: %d ms'):format(ping) })
        end },
    },
})

lib.registerContext({
    id = '${t}:main',
    title = '${t}',
    options = {
        { title = 'Settings', icon = 'gear', menu = '${t}:settings', arrow = true },
        { title = 'Leave a note', icon = 'pen', onSelect = function()
            local input = lib.inputDialog('Leave a note', { { type = 'input', label = 'Note', max = 100, required = true } })
            if input then TriggerServerEvent('${t}:server:setNote', input[1]) end
        end },
    },
})

RegisterCommand('${t}', function()
    lib.showContext('${t}:main')
end, false)
`,
    }),
  },
  {
    id: 'ped-interaction', label: 'Ped interaction', group: 'World',
    hint: 'A ped at a spot that players can target to talk to. Frozen, invincible, cleaned up on restart.',
    build: (fw, t) => {
      const qbTarget = fw === 'qbcore';
      return {
        deps: fwDeps(fw, qbTarget ? 'qb-target' : 'ox_target'),
        config: `Config = {}

Config.Ped = {
    model = 'a_m_m_business_01',
    coords = vec4(-269.4, -955.3, 31.2, 205.8), --1 x, y, z, heading
    label = 'Talk',
}
`,
        client: `${clientHeader(fw)}local ped

CreateThread(function()
    local c = Config.Ped.coords
    local model = GetHashKey(Config.Ped.model)
    RequestModel(model)
    while not HasModelLoaded(model) do Wait(10) end

    ped = CreatePed(4, model, c.x, c.y, c.z - 1.0, c.w, false, true)
    SetModelAsNoLongerNeeded(model)
    FreezeEntityPosition(ped, true)
    SetEntityInvincible(ped, true)
    SetBlockingOfNonTemporaryEvents(ped, true)

${qbTarget ? `    exports['qb-target']:AddTargetEntity(ped, {
        options = {
            { icon = 'fas fa-comment', label = Config.Ped.label, action = function()
                TriggerServerEvent('${t}:server:talk')
            end },
        },
        distance = 2.0,
    })` : `    exports.ox_target:addLocalEntity(ped, {
        {
            name = '${t}:talk',
            icon = 'fa-solid fa-comment',
            label = Config.Ped.label,
            distance = 2.0,
            onSelect = function()
                TriggerServerEvent('${t}:server:talk')
            end,
        },
    })`}
end)

RegisterNetEvent('${t}:client:say', function(text)
    ${notifyExpr(fw, 'text')}
end)

AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() and ped and DoesEntityExist(ped) then
        DeleteEntity(ped)
    end
end)
`,
        server: `${serverHeader(fw)}RegisterNetEvent('${t}:server:talk', function()
    local src = source
    --1 Players can trigger this from anywhere: check they are next to the ped.
    if #(GetEntityCoords(GetPlayerPed(src)) - Config.Ped.coords.xyz) > 4.0 then return end
    TriggerClientEvent('${t}:client:say', src, ('Hello %s.'):format(GetPlayerName(src)))
end)
`,
      };
    },
  },
  {
    id: 'job-clockin', label: 'Job clock-in menu', group: 'Jobs',
    hint: "Go on and off duty at a desk. QBCore and Qbox use the job's onduty; ESX and standalone use a state bag.",
    build: (fw, t) => {
      const toggle = fw === 'qbcore'
        ? ['if Player.PlayerData.job.name ~= Config.Job then return end', 'local onDuty = not Player.PlayerData.job.onduty', 'Player.Functions.SetJobDuty(onDuty)', "TriggerClientEvent('QBCore:Client:SetDuty', src, onDuty)"]
        : fw === 'qbox'
          ? ['if player.PlayerData.job.name ~= Config.Job then return end', 'local onDuty = not player.PlayerData.job.onduty', 'player.Functions.SetJobDuty(onDuty)']
          : fw === 'esx'
            ? ['if xPlayer.getJob().name ~= Config.Job then return end', 'local onDuty = not Player(src).state.onDuty', '--1 Other scripts read it with Player(id).state.onDuty', "Player(src).state:set('onDuty', onDuty, true)"]
            : ['local onDuty = not Player(src).state.onDuty', "Player(src).state:set('onDuty', onDuty, true)"];
      return {
        deps: fwDeps(fw, 'ox_lib', 'ox_target'), oxlib: true,
        config: `Config = {}

Config.Job = 'police'
--1 Mission Row PD front desk (from qb-policejob).
Config.Desk = vec3(440.09, -974.92, 30.69)
`,
        client: `exports.ox_target:addSphereZone({
    name = '${t}:duty',
    coords = Config.Desk,
    radius = 1.0,
    options = {
        {
            name = '${t}:toggle',
            icon = 'fa-solid fa-clipboard-user',
            label = 'Clock in / out',
            onSelect = function()
                local onDuty = lib.callback.await('${t}:server:toggleDuty', false)
                if onDuty == nil then
                    return lib.notify({ description = 'This desk is not for your job.', type = 'error' })
                end
                lib.notify({ description = onDuty and 'You are on duty.' or 'You are off duty.', type = 'success' })
            end,
        },
    },
})
`,
        server: `${serverHeader(fw)}lib.callback.register('${t}:server:toggleDuty', function(source)
    local src = source
    if #(GetEntityCoords(GetPlayerPed(src)) - Config.Desk) > 4.0 then return end
${indent(playerLines(fw, 'src')).join('\n')}
${indent(toggle).join('\n')}
    return onDuty
end)
`,
      };
    },
  },
  {
    id: 'nui-hud', label: 'NUI HUD', group: 'UI',
    hint: 'A health and armour HUD in HTML. Sends values only when they change, hides in the pause menu.',
    build: (fw) => ({
      deps: fwDeps(fw),
      client: `local last = {}

--1 Checks 5 times a second, sends to the page only when something changed.
CreateThread(function()
    while true do
        local ped = PlayerPedId()
        local data = {
            health = math.max(0, GetEntityHealth(ped) - 100), --2 GTA health starts at 100 for a living ped
            armour = GetPedArmour(ped),
            show = not IsPauseMenuActive(),
        }
        if data.health ~= last.health or data.armour ~= last.armour or data.show ~= last.show then
            SendNUIMessage({ action = 'hud', data = data })
            last = data
        end
        Wait(200)
    end
end)
`,
      extra: [
        {
          path: 'html/index.html',
          code: `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="style.css" />
</head>
<body>
    <div id="hud">
        <div class="bar"><span id="health"></span></div>
        <div class="bar armour"><span id="armour"></span></div>
    </div>
    <script src="script.js"></script>
</body>
</html>
`,
        },
        {
          path: 'html/style.css',
          code: `html, body { margin: 0; background: transparent; }

#hud {
    position: absolute;
    left: 1.6vw;
    bottom: 3.2vh;
    width: 15vw;
    display: grid;
    gap: 4px;
}

#hud.hidden { display: none; }

.bar {
    height: 7px;
    background: rgba(0, 0, 0, 0.5);
    border-radius: 4px;
    overflow: hidden;
}

.bar span {
    display: block;
    height: 100%;
    width: 100%;
    background: #4ade80;
    transition: width 0.3s;
}

.bar.armour span { background: #60a5fa; }
`,
        },
        {
          path: 'html/script.js',
          code: `const hud = document.getElementById('hud');
const health = document.getElementById('health');
const armour = document.getElementById('armour');

window.addEventListener('message', (event) => {
    const { action, data } = event.data;
    if (action !== 'hud') return;
    hud.classList.toggle('hidden', !data.show);
    health.style.width = \`\${Math.min(100, data.health)}%\`;
    armour.style.width = \`\${Math.min(100, data.armour)}%\`;
});
`,
        },
      ],
    }),
  },
  {
    id: 'qb-notify', label: 'Notify wrapper', group: 'Utility',
    hint: "One notify(message, type) for client and server code, using the framework's own notifications.",
    build: (fw, t) => {
      const body = fw === 'qbcore'
        ? "QBCore.Functions.Notify(message, kind == 'inform' and 'primary' or kind, 5000)"
        : fw === 'esx' ? 'ESX.ShowNotification(message)' : 'lib.notify({ description = message, type = kind })';
      const ox = fw === 'qbox' || fw === 'standalone';
      return {
        deps: fwDeps(fw, ...(ox ? ['ox_lib'] : [])), oxlib: ox,
        client: `${clientHeader(fw)}--1 kind: 'inform', 'success' or 'error'
local function notify(message, kind)
    kind = kind or 'inform'
    ${body}
end

RegisterNetEvent('${t}:client:notify', notify)

--1 Other resources: exports['${t}']:notify('Saved', 'success')
exports('notify', notify)
`,
        server: `--1 Server code: exports['${t}']:notifyPlayer(source, 'Saved', 'success')
exports('notifyPlayer', function(target, message, kind)
    TriggerClientEvent('${t}:client:notify', target, message, kind)
end)
`,
      };
    },
  },
  {
    id: 'esx-money', label: 'Money check', group: 'Economy',
    hint: '/money shows your cash and bank balance, read on the server.',
    only: ['qbcore', 'qbox', 'esx'],
    build: (fw, t) => {
      const read = fw === 'esx'
        ? ['local cash = xPlayer.getMoney()', "local bank = xPlayer.getAccount('bank').money"]
        : [`local money = ${fw === 'qbcore' ? 'Player' : 'player'}.PlayerData.money`, 'local cash, bank = money.cash, money.bank'];
      const show = fw === 'esx'
        ? 'xPlayer.showNotification(text)'
        : fw === 'qbcore'
          ? "TriggerClientEvent('QBCore:Notify', source, text, 'primary')"
          : "TriggerClientEvent('ox_lib:notify', source, { description = text })";
      return {
        deps: fwDeps(fw),
        server: `${serverHeader(fw)}RegisterCommand('${t}', function(source)
    if source == 0 then return end
${indent(playerLines(fw)).join('\n')}
${indent(read).join('\n')}
    local text = ('Cash: $%s | Bank: $%s'):format(cash, bank)
    ${show}
end, false)
`,
      };
    },
  },
  {
    id: 'target-action', label: 'Target action (ox_target)', group: 'World',
    hint: 'An ox_target box zone with an option the server double-checks (distance, cooldown).',
    build: (fw, t) => ({
      deps: fwDeps(fw, 'ox_target'),
      config: `Config = {}

--1 The counter of the 24/7 on Innocence Blvd.
Config.Spot = vec3(24.47, -1346.62, 29.5)
Config.Cooldown = 60 --1 seconds between uses per player
`,
      client: `${clientHeader(fw)}exports.ox_target:addBoxZone({
    name = '${t}:spot',
    coords = Config.Spot,
    size = vec3(1.5, 1.5, 2.0),
    rotation = 0.0,
    options = {
        {
            name = '${t}:use',
            icon = 'fa-solid fa-hand',
            label = 'Search the counter',
            distance = 2.0,
            serverEvent = '${t}:server:use',
        },
    },
})
`,
      server: `${serverHeader(fw)}local lastUse = {}

RegisterNetEvent('${t}:server:use', function()
    local src = source
    if #(GetEntityCoords(GetPlayerPed(src)) - Config.Spot) > 4.0 then return end
    local now = os.time()
    if lastUse[src] and now - lastUse[src] < Config.Cooldown then return end
    lastUse[src] = now
    print(('%s searched the counter'):format(GetPlayerName(src)))
end)

AddEventHandler('playerDropped', function()
    lastUse[source] = nil
end)
`,
    }),
  },
  {
    id: 'blip-spawn', label: 'Blip spawner', group: 'World',
    hint: 'Map blips from a config list, with sprite, colour and scale.',
    build: (fw) => ({
      deps: fwDeps(fw),
      config: `Config = {}

--1 sprite and colour ids: docs.fivem.net/docs/game-references/blips
Config.Blips = {
    { label = 'Pillbox Hill Medical', coords = vec3(308.19, -595.35, 43.29), sprite = 61, colour = 2 },
    { label = 'Mission Row PD', coords = vec3(428.23, -984.28, 29.76), sprite = 60, colour = 29 },
    { label = '24/7 Supermarket', coords = vec3(24.47, -1346.62, 29.5), sprite = 52, colour = 2 },
}
`,
      client: `CreateThread(function()
    for _, b in ipairs(Config.Blips) do
        local blip = AddBlipForCoord(b.coords.x, b.coords.y, b.coords.z)
        SetBlipSprite(blip, b.sprite)
        SetBlipColour(blip, b.colour)
        SetBlipScale(blip, b.scale or 0.8)
        SetBlipAsShortRange(blip, true)
        BeginTextCommandSetBlipName('STRING')
        AddTextComponentSubstringPlayerName(b.label)
        EndTextCommandSetBlipName(blip)
    end
end)
`,
    }),
  },
  {
    id: 'proximity-key', label: 'Proximity key press', group: 'World',
    hint: "A marker with 'Press E' that only runs every frame when you are close.",
    build: (fw, t) => ({
      deps: fwDeps(fw),
      config: `Config = {}

Config.Point = vec3(-269.4, -955.3, 31.2)
`,
      client: `${clientHeader(fw)}--1 Sleeps 1 s while far away, so it costs nothing until you are close.
CreateThread(function()
    while true do
        local sleep = 1000
        local dist = #(GetEntityCoords(PlayerPedId()) - Config.Point)
        if dist < 15.0 then
            sleep = 0
            DrawMarker(2, Config.Point.x, Config.Point.y, Config.Point.z, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.3, 0.3, 0.3, 255, 255, 255, 180, false, true, 2, false, nil, nil, false)
            if dist < 1.5 then
                BeginTextCommandDisplayHelp('STRING')
                AddTextComponentSubstringPlayerName('Press ~INPUT_CONTEXT~ to interact')
                EndTextCommandDisplayHelp(0, false, false, -1)
                if IsControlJustReleased(0, 38) then --2 38 = E (INPUT_CONTEXT)
                    TriggerServerEvent('${t}:server:interact')
                end
            end
        end
        Wait(sleep)
    end
end)
`,
      server: `RegisterNetEvent('${t}:server:interact', function()
    local src = source
    if #(GetEntityCoords(GetPlayerPed(src)) - Config.Point) > 3.0 then return end
    print(('%s pressed E at the point'):format(GetPlayerName(src)))
end)
`,
    }),
  },
  {
    id: 'death-handler', label: 'Death handler', group: 'Utility',
    hint: 'Tells the server once per death, with the killer and the weapon.',
    build: (fw, t) => ({
      deps: fwDeps(fw),
      client: `local wasDead = false

CreateThread(function()
    while true do
        local ped = PlayerPedId()
        local dead = IsEntityDead(ped)
        if dead and not wasDead then
            local killerPed = GetPedSourceOfDeath(ped)
            local killer = NetworkGetPlayerIndexFromPed(killerPed)
            local killerId = killer ~= -1 and GetPlayerServerId(killer) or nil
            TriggerServerEvent('${t}:server:died', killerId, GetPedCauseOfDeath(ped))
        end
        wasDead = dead
        Wait(500)
    end
end)
`,
      server: `RegisterNetEvent('${t}:server:died', function(killerId, weaponHash)
    local src = source
    local victim = GetPlayerName(src)
    local killer = killerId and GetPlayerName(killerId)
    if killer and killerId ~= src then
        print(('%s was killed by %s (weapon %s)'):format(victim, killer, weaponHash))
    else
        print(('%s died'):format(victim))
    end
end)
`,
    }),
  },
  {
    id: 'inventory-use', label: 'Inventory use item', group: 'Economy',
    hint: "Makes an item usable and removes one on use, the framework's own way.",
    only: ['qbcore', 'qbox', 'esx'],
    build: (fw, t) => (fw === 'qbox' ? {
      deps: fwDeps(fw, 'ox_inventory'),
      server: `--1 ox_inventory calls this export when the item is used. In data/items.lua:
--1   ['${t}'] = { label = '...', weight = 100, server = { export = '${t}.use' } },
exports('use', function(event, item, inventory, slot, data)
    if event == 'usingItem' then
        --2 Return false here to cancel the use (and keep the item).
        return
    end
    if event == 'usedItem' then
        TriggerClientEvent('ox_lib:notify', inventory.id, { description = 'Used ' .. item.label })
    end
end)
`,
    } : {
      deps: fwDeps(fw),
      server: fw === 'qbcore' ? `local QBCore = exports['qb-core']:GetCoreObject()

QBCore.Functions.CreateUseableItem('${t}', function(source, item)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player or not Player.Functions.RemoveItem(item.name, 1, item.slot) then return end
    TriggerClientEvent('QBCore:Notify', source, 'Used ' .. QBCore.Shared.Items[item.name].label, 'success')
end)
` : `--1 ESX comes from @es_extended/imports.lua (fxmanifest.lua).

ESX.RegisterUsableItem('${t}', function(source)
    local xPlayer = ESX.GetPlayerFromId(source)
    if not xPlayer then return end
    xPlayer.removeInventoryItem('${t}', 1)
    xPlayer.showNotification('Used ${t}')
end)
`,
    }),
  },
  {
    id: 'server-callback', label: 'Server callback', group: 'Utility',
    hint: "Ask the server for data and wait for the answer, with the framework's callbacks or ox_lib.",
    build: (fw, t) => {
      if (fw === 'qbcore') {
        return {
          deps: fwDeps(fw),
          server: `local QBCore = exports['qb-core']:GetCoreObject()

QBCore.Functions.CreateCallback('${t}:server:getJob', function(source, cb)
    local Player = QBCore.Functions.GetPlayer(source)
    cb(Player and Player.PlayerData.job.label or nil)
end)
`,
          client: `local QBCore = exports['qb-core']:GetCoreObject()

RegisterCommand('${t}', function()
    QBCore.Functions.TriggerCallback('${t}:server:getJob', function(job)
        QBCore.Functions.Notify(('Your job: %s'):format(job or 'none'), 'primary')
    end)
end, false)
`,
        };
      }
      if (fw === 'esx') {
        return {
          deps: fwDeps(fw),
          server: `--1 ESX comes from @es_extended/imports.lua (fxmanifest.lua).

ESX.RegisterServerCallback('${t}:server:getJob', function(source, cb)
    local xPlayer = ESX.GetPlayerFromId(source)
    cb(xPlayer and xPlayer.getJob().label or nil)
end)
`,
          client: `ESX.TriggerServerCallback('${t}:server:getJob', function(job)
    ESX.ShowNotification(('Your job: %s'):format(job or 'none'))
end)
`,
        };
      }
      return {
        deps: fwDeps(fw, 'ox_lib'), oxlib: true,
        server: `lib.callback.register('${t}:server:getInfo', function(source)
${fw === 'qbox' ? '    local player = exports.qbx_core:GetPlayer(source)\n    return player and player.PlayerData.job.label or nil' : '    return GetPlayerName(source)'}
end)
`,
        client: `RegisterCommand('${t}', function()
    local info = lib.callback.await('${t}:server:getInfo', false)
    lib.notify({ description = ('Server says: %s'):format(info or 'nothing') })
end, false)
`,
      };
    },
  },
  {
    id: 'npc-shop', label: 'NPC shop', group: 'Economy',
    hint: 'A complete shop: clerk, blip, target, ox_lib menu and a server that checks cash and space.',
    only: ['qbcore', 'qbox', 'esx'],
    build: (fw, t) => {
      const qbTarget = fw === 'qbcore';
      const buyCheck = fw === 'qbcore'
        ? [
          'local Player = QBCore.Functions.GetPlayer(src)',
          'if not Player then return false end',
          "if Player.PlayerData.money.cash < item.price then return false, 'Not enough cash.' end",
          'if not Player.Functions.AddItem(item.name, 1) then return false, \'No room for that.\' end',
          "Player.Functions.RemoveMoney('cash', item.price, 'npc-shop')",
          "TriggerClientEvent('qb-inventory:client:ItemBox', src, QBCore.Shared.Items[item.name], 'add', 1)",
        ]
        : fw === 'qbox'
          ? [
            'local player = exports.qbx_core:GetPlayer(src)',
            'if not player then return false end',
            "if player.PlayerData.money.cash < item.price then return false, 'Not enough cash.' end",
            "if not exports.ox_inventory:CanCarryItem(src, item.name, 1) then return false, 'No room for that.' end",
            "player.Functions.RemoveMoney('cash', item.price, 'npc-shop')",
            'exports.ox_inventory:AddItem(src, item.name, 1)',
          ]
          : [
            'local xPlayer = ESX.GetPlayerFromId(src)',
            'if not xPlayer then return false end',
            "if xPlayer.getMoney() < item.price then return false, 'Not enough cash.' end",
            "if not xPlayer.canCarryItem(item.name, 1) then return false, 'No room for that.' end",
            'xPlayer.removeMoney(item.price)',
            'xPlayer.addInventoryItem(item.name, 1)',
          ];
      return {
        deps: fwDeps(fw, 'ox_lib', qbTarget ? 'qb-target' : 'ox_target', ...(fw === 'qbox' ? ['ox_inventory'] : [])),
        oxlib: true,
        config: `Config = {}

Config.Shop = {
    label = '24/7 Supermarket',
    ped = 'mp_m_shopkeep_01',
    coords = vec4(24.47, -1346.62, 29.5, 271.66), --1 clerk spot + heading
    blip = { sprite = 52, colour = 2, scale = 0.7 },
    items = {
        { name = 'water', label = 'Water', price = 5 },
        { name = 'burger', label = 'Burger', price = 12 },
        { name = 'coffee', label = 'Coffee', price = 6 },
    },
}
`,
        client: `${clientHeader(fw)}local clerk

local function openShop()
    local options = {}
    for index, item in ipairs(Config.Shop.items) do
        options[#options + 1] = {
            title = item.label,
            description = ('$%s'):format(item.price),
            icon = 'basket-shopping',
            onSelect = function()
                local ok, message = lib.callback.await('${t}:server:buy', false, index)
                lib.notify({ description = message or (ok and 'Bought.' or 'Could not buy that.'), type = ok and 'success' or 'error' })
            end,
        }
    end
    lib.registerContext({ id = '${t}:shop', title = Config.Shop.label, options = options })
    lib.showContext('${t}:shop')
end

CreateThread(function()
    local coords = Config.Shop.coords
    local model = GetHashKey(Config.Shop.ped)
    RequestModel(model)
    while not HasModelLoaded(model) do Wait(10) end

    clerk = CreatePed(4, model, coords.x, coords.y, coords.z - 1.0, coords.w, false, true)
    SetModelAsNoLongerNeeded(model)
    FreezeEntityPosition(clerk, true)
    SetEntityInvincible(clerk, true)
    SetBlockingOfNonTemporaryEvents(clerk, true)

    local blip = AddBlipForCoord(coords.x, coords.y, coords.z)
    SetBlipSprite(blip, Config.Shop.blip.sprite)
    SetBlipColour(blip, Config.Shop.blip.colour)
    SetBlipScale(blip, Config.Shop.blip.scale)
    SetBlipAsShortRange(blip, true)
    BeginTextCommandSetBlipName('STRING')
    AddTextComponentSubstringPlayerName(Config.Shop.label)
    EndTextCommandSetBlipName(blip)

${qbTarget ? `    exports['qb-target']:AddTargetEntity(clerk, {
        options = {
            { icon = 'fas fa-basket-shopping', label = 'Open shop', action = openShop },
        },
        distance = 2.0,
    })` : `    exports.ox_target:addLocalEntity(clerk, {
        {
            name = '${t}:open',
            icon = 'fa-solid fa-basket-shopping',
            label = 'Open shop',
            distance = 2.0,
            onSelect = openShop,
        },
    })`}
end)

AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() and clerk and DoesEntityExist(clerk) then
        DeleteEntity(clerk)
    end
end)
`,
        server: `${serverHeader(fw)}--1 The client only sends an item index: price, cash and space are checked here.
lib.callback.register('${t}:server:buy', function(source, index)
    local src = source
    local item = Config.Shop.items[index]
    if not item then return false end
    if #(GetEntityCoords(GetPlayerPed(src)) - Config.Shop.coords.xyz) > 5.0 then return false end
${indent(buyCheck).join('\n')}
    return true
end)
`,
      };
    },
  },
];

function applyCommentDensity(code: string, density: 'minimal' | 'normal' | 'verbose'): string {
  const level = density === 'minimal' ? 0 : density === 'normal' ? 1 : 2;
  const out: string[] = [];
  for (const line of code.split('\n')) {
    const whole = /^(\s*)--([12]) (.*)$/.exec(line);
    if (whole) {
      if (Number(whole[2]) <= level) out.push(`${whole[1]}-- ${whole[3]}`);
      continue;
    }
    const trailing = /^(.*?)\s+--([12]) (.*)$/.exec(line);
    if (trailing && !/['"]/.test(trailing[3])) {
      out.push(Number(trailing[2]) <= level ? `${trailing[1]} -- ${trailing[3]}` : trailing[1]);
      continue;
    }
    out.push(line);
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+/, '');
}

function buildTemplateFiles(templateId: string, fw: Framework, density: 'minimal' | 'normal' | 'verbose', rawName: string): OutFile[] {
  const template = TEMPLATES.find((x) => x.id === templateId) ?? TEMPLATES[0];
  const name = rawName.replace(/[^A-Za-z0-9_-]/g, '') || 'example';
  const built = template.build(fw, name);
  const manifest = [
    "fx_version 'cerulean'", "game 'gta5'", "lua54 'yes'", '',
    `name '${name}'`, `description '${template.label}'`, "version '1.0.0'", '',
  ];
  const shared = [
    ...(built.oxlib ? ['@ox_lib/init.lua'] : []),
    ...(fw === 'esx' ? ['@es_extended/imports.lua'] : []),
    ...(built.config ? ['config.lua'] : []),
  ];
  if (shared.length) manifest.push('shared_scripts {', ...shared.map((s) => `    '${s}',`), '}', '');
  if (built.client) manifest.push("client_script 'client.lua'");
  if (built.server) manifest.push("server_script 'server.lua'");
  const html = (built.extra ?? []).filter((f) => f.path.startsWith('html/'));
  if (html.length) manifest.push('', "ui_page 'html/index.html'", '', 'files {', ...html.map((f) => `    '${f.path}',`), '}');
  const deps = [...new Set([...built.deps, ...(built.oxlib ? ['ox_lib'] : [])])];
  if (deps.length) manifest.push('', 'dependencies {', ...deps.map((d) => `    '${d}',`), '}');

  const files: OutFile[] = [];
  if (built.client) files.push({ name: 'client.lua', code: applyCommentDensity(built.client, density), note: 'Runs on each player’s game.' });
  if (built.server) files.push({ name: 'server.lua', code: applyCommentDensity(built.server, density), note: 'Runs on the server.' });
  if (built.config) files.push({ name: 'config.lua', code: applyCommentDensity(built.config, density), note: 'Settings, loaded on both sides.' });
  for (const f of built.extra ?? []) files.push({ name: f.path, code: f.code, note: 'The NUI page.' });
  files.push({
    name: 'fxmanifest.lua',
    code: `${manifest.join('\n').replace(/\n{3,}/g, '\n\n')}\n`,
    note: 'The manifest: the .zip is a complete resource.',
  });
  return files;
}

function TemplateTool() {
  const [templateId, setTemplateId] = useState('teleport-cmd');
  const [fw, setFw] = useState<Framework>('qbcore');
  const [density, setDensity] = useState<'minimal' | 'normal' | 'verbose'>('normal');
  const [name, setName] = useState('example');
  const template = TEMPLATES.find((x) => x.id === templateId) ?? TEMPLATES[0];
  const supported = !template.only || template.only.includes(fw);
  const cleanName = name.replace(/[^A-Za-z0-9_-]/g, '') || 'example';
  const files = useMemo(
    () => (supported ? buildTemplateFiles(templateId, fw, density, cleanName) : []),
    [supported, templateId, fw, density, cleanName],
  );
  const groups = [...new Set(TEMPLATES.map((x) => x.group))];
  const densityHints = { minimal: 'Code only', normal: 'The comments worth keeping', verbose: 'Explains each step, for learning' };

  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">
        Sixteen common FiveM features as complete little resources that adapt to your framework, with adjustable comment density.
        Each template is split into client, server and config files with a manifest, so the .zip runs as it is.
        Admin commands are ACE-restricted, and the server re-checks distance and input before acting on a client event.
        The identifier becomes the resource folder, the command and the event prefix, so templates never clash with each other.
      </p>
      <section className={cardCls} aria-label="Template settings">
        <div className="grid gap-3 sm:grid-cols-2">
          <Seg label="Framework" value={fw} onChange={(v) => setFw(v as Framework)} options={FRAMEWORKS} />
          <Field label="Identifier / command name" hint="Lowercase, no spaces. Used for the folder, the command and the events.">
            <input value={name} maxLength={32} placeholder="example" className={`${inputCls} font-mono`}
              onChange={(e) => setName(e.currentTarget.value.replace(/[^A-Za-z0-9_-]/g, ''))} />
          </Field>
        </div>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <section className={cardCls} aria-label="Templates">
            <h3 className="mb-3 text-sm font-semibold">Template ({TEMPLATES.length})</h3>
            <div className="space-y-4">
              {groups.map((group) => (
                <div key={group}>
                  <p className="mb-1.5 text-xs font-semibold text-neutral-500">{group}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {TEMPLATES.filter((x) => x.group === group).map((x) => {
                      const ok = !x.only || x.only.includes(fw);
                      return (
                        <button key={x.id} type="button" aria-pressed={x.id === templateId}
                          className={`${btnCls} text-left ${x.id === templateId ? btnOn : btnOff} ${ok ? '' : 'opacity-50'}`}
                          onClick={() => setTemplateId(x.id)}>
                          <span className="block text-xs font-semibold">{x.label}</span>
                          <span className="block text-xs text-neutral-500">{x.hint}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
          <section className={cardCls} aria-label="Comment density">
            <Seg label="Comment density" value={density} onChange={(v) => setDensity(v as 'minimal' | 'normal' | 'verbose')}
              options={[['minimal', 'Minimal'], ['normal', 'Normal'], ['verbose', 'Verbose']]} />
            <p className={hintCls}>{densityHints[density]}. The code is the same in all three; only the comments change.</p>
          </section>
        </div>
        <div className="space-y-4">
          {!supported && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" role="status">
              {template.label} needs a framework with money or an inventory: pick {(template.only ?? []).map((id) => FRAMEWORKS.find(([f]) => f === id)?.[1]).join(', ')}.
            </p>
          )}
          <FilesPanel files={files}
            issues={supported ? [] : [{ level: 'warn', text: 'Pick a supported framework for this template.' }]}
            zipName={`${cleanName}.zip`} zipPrefix={cleanName}
            okText={`${template.label} ready for ${FRAMEWORKS.find(([f]) => f === fw)?.[1]}: unzip into resources, add ensure ${cleanName} to server.cfg and restart.`} />
        </div>
      </div>
    </div>
  );
}

export const FIVEM_SCRIPT_SLUGS = [
  'fivem-blip-editor', 'fivem-coord-finder', 'fivem-vector3-finder',
  'fivem-lua-script-builder', 'fivem-js-script-builder', 'fivem-script-template-generator',
];

export default function FivemScriptTools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'fivem-blip-editor': return <BlipTool />;
    case 'fivem-coord-finder': return <CoordTool vector3First={false} />;
    case 'fivem-vector3-finder': return <CoordTool vector3First />;
    case 'fivem-lua-script-builder': return <ScriptBuilderTool lang="lua" />;
    case 'fivem-js-script-builder': return <ScriptBuilderTool lang="js" />;
    default: return <TemplateTool />;
  }
}
