import React, { useEffect, useMemo, useRef, useState } from 'react';

/**
 * GTA Online play trackers (batch 68): achievement checklist, daily
 * objectives, weekly content, level tracker and money tracker. Data and
 * logic extracted from the gtatools.net download
 * (~/workspace/competitor-research/gtatools.net, static chunk 00114.js)
 * and reimplemented natively in ZeroPDF's theme — same 53 achievements,
 * same objective pools, same seeded rotation (LCG 9301/49297/233280
 * seeded by day-of-year / ISO week), same streak and goal-pace maths.
 * Everything is stored only in the visitor's browser.
 */

const money = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const intFmt = (n: number) => Math.round(n).toLocaleString('en-US');

const labelCls = 'block text-xs font-medium mb-1';
const cardCls = 'rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4';

function localToday(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const dayDiff = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00:00`) - Date.parse(`${from}T12:00:00`)) / 864e5);
const shortDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function downloadText(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = []; let cell = ''; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}
function parseAmount(raw: string): number | null {
  const m = raw.trim().toLowerCase().replace(/[$,\s]/g, '').match(/^(\d+(?:\.\d+)?)([kmb])?$/);
  if (!m) return null;
  const mult = m[2] === 'k' ? 1e3 : m[2] === 'm' ? 1e6 : m[2] === 'b' ? 1e9 : 1;
  return Number(m[1]) * mult;
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3">
      <div className="text-xs text-neutral-500">{label}</div>
      <div className="mt-0.5 font-semibold">{value}</div>
      {sub && <div className="text-xs text-neutral-500">{sub}</div>}
    </div>
  );
}

function ExportBar({ onCsv, json, fileBase, onImport }: {
  onCsv?: () => void; json: unknown; fileBase: string;
  onImport?: (text: string, name: string) => void;
}) {
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {onCsv && <button type="button" className="btn-secondary min-h-[44px] text-xs" onClick={onCsv}>Export CSV</button>}
        <button type="button" className="btn-secondary min-h-[44px] text-xs" onClick={async () => {
          try { await navigator.clipboard.writeText(JSON.stringify(json, null, 2)); setMsg('Copied'); }
          catch { setMsg('Copy failed — clipboard unavailable'); }
          window.setTimeout(() => setMsg(''), 2500);
        }}>Copy JSON</button>
        <button type="button" className="btn-secondary min-h-[44px] text-xs"
          onClick={() => downloadText(`${fileBase}-${localToday()}.json`, JSON.stringify(json, null, 2), 'application/json')}>
          Download .json
        </button>
        {onImport && (
          <>
            <button type="button" className="btn-secondary min-h-[44px] text-xs" onClick={() => fileRef.current?.click()}>Import</button>
            <input ref={fileRef} type="file" accept=".csv,.json,text/csv,application/json" className="hidden"
              aria-label="Import tracker file"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) onImport(await f.text(), f.name);
                e.target.value = '';
              }} />
          </>
        )}
        {msg && <span className="text-xs text-emerald-600 dark:text-emerald-400" role="status">{msg}</span>}
      </div>
      <p className="text-xs text-neutral-500">Saved in this browser only. Export a copy to move it to another device.</p>
    </div>
  );
}

function useStored<T>(key: string, initial: T, valid: (v: unknown) => v is T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : null;
      return valid(parsed) ? parsed : initial;
    } catch { return initial; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
  }, [key, value]);
  return [value, setValue] as const;
}
const isBoolRecord = (v: unknown): v is Record<string, boolean> =>
  !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every((x) => typeof x === 'boolean');

/* ---------------- Level / money value tracker ---------------- */

interface ValueEntry { id: string; date: string; value: number; note?: string }
const isEntries = (v: unknown): v is ValueEntry[] =>
  Array.isArray(v) && v.every((e) => e && typeof e.id === 'string' && typeof e.date === 'string' && typeof e.value === 'number');
const isGoal = (v: unknown): v is number | null => v === null || typeof v === 'number';

function TrendChart({ points, goal, format }: {
  points: { date: string; y: number }[]; goal: number | null; format: (n: number) => string;
}) {
  if (points.length < 1) {
    return <p className="py-10 text-center text-xs italic text-neutral-500">Your chart shows up once you add entries.</p>;
  }
  const first = points[0].date;
  const span = Math.max(1, dayDiff(first, points[points.length - 1].date));
  const ys = points.map((p) => p.y).concat(goal !== null ? [goal] : []);
  let lo = Math.min(...ys); let hi = Math.max(...ys);
  if (lo === hi) { lo -= 1; hi += 1; }
  const cx = (date: string) => (points.length === 1 ? 300 : 28 + (dayDiff(first, date) / span) * 544);
  const cy = (y: number) => 196 - ((y - lo) / (hi - lo)) * 172;
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${cx(p.date).toFixed(1)} ${cy(p.y).toFixed(1)}`).join(' ');
  const last = points[points.length - 1];
  return (
    <div>
      <svg viewBox="0 0 600 220" className="h-auto w-full" role="img" aria-label="Trend chart">
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1={28} x2={572} y1={24 + 172 * f} y2={24 + 172 * f} className="stroke-neutral-200 dark:stroke-neutral-800" />
        ))}
        {goal !== null && (
          <line x1={28} x2={572} y1={cy(goal)} y2={cy(goal)} strokeDasharray="5 5" className="stroke-neutral-400 dark:stroke-neutral-500" />
        )}
        {points.length > 1 && <path d={`${line} L${cx(last.date)} 196 L${cx(first)} 196 Z`} className="fill-blue-500/10" />}
        <path d={line} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
        {points.map((p, i) => (
          <circle key={`${p.date}-${i}`} cx={cx(p.date)} cy={cy(p.y)} r={i === points.length - 1 ? 5 : 3.5} className="fill-blue-500" />
        ))}
      </svg>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 font-mono text-xs text-neutral-500">
        <span>{shortDate(first)} · min {format(Math.min(...points.map((p) => p.y)))}</span>
        {goal !== null && <span>goal {format(goal)}</span>}
        <span>max {format(Math.max(...points.map((p) => p.y)))} · {shortDate(last.date)}</span>
      </div>
    </div>
  );
}

function ValueTracker({ kind }: { kind: 'level' | 'money' | 'kd' }) {
  const storageKey = `zeropdf-gta-${kind}-tracker`;
  const [entries, setEntries] = useStored<ValueEntry[]>(storageKey, [], isEntries);
  const [goal, setGoal] = useStored<number | null>(`${storageKey}.goal`, null, isGoal);
  const [date, setDate] = useState('');
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const format = (n: number) => (kind === 'money' ? money(n) : kind === 'kd' ? n.toFixed(2) : intFmt(n));
  const unit = kind === 'level' ? 'lvl' : kind === 'kd' ? 'ratio' : '$';
  const sorted = useMemo(() => [...entries].sort((a, b) => a.date.localeCompare(b.date)), [entries]);
  const latest = sorted[sorted.length - 1];
  const firstEntry = sorted[0];
  const best = sorted.reduce<ValueEntry | null>((acc, e) => (!acc || e.value > acc.value ? e : acc), null);

  // Least-squares pace per day, exactly as the source computes it.
  const slope = useMemo(() => {
    if (sorted.length < 2) return 0;
    const xs = sorted.map((e) => dayDiff(sorted[0].date, e.date));
    if (xs[xs.length - 1] === 0) return 0;
    const meanX = xs.reduce((s, x) => s + x, 0) / xs.length;
    const meanY = sorted.reduce((s, e) => s + e.value, 0) / sorted.length;
    let numSum = 0; let denSum = 0;
    xs.forEach((x, i) => { numSum += (x - meanX) * (sorted[i].value - meanY); denSum += (x - meanX) ** 2; });
    return denSum === 0 ? 0 : numSum / denSum;
  }, [sorted]);

  const weekAgo = latest ? sorted.filter((e) => dayDiff(e.date, latest.date) >= 7).pop() : undefined;
  const last7 = latest && weekAgo ? latest.value - weekAgo.value : null;
  const daysToGoal = goal !== null && latest && slope > 0 && goal > latest.value ? (goal - latest.value) / slope : null;
  const goalDate = daysToGoal !== null && latest
    ? new Date(Date.parse(`${latest.date}T12:00:00`) + 864e5 * daysToGoal) : null;

  const addEntry = () => {
    const parsed = kind === 'money' ? parseAmount(value) : parseFloat(value);
    if (parsed === null || !Number.isFinite(parsed) || parsed < 0) {
      setError(kind === 'money' ? 'Enter an amount, like 2500000 or 2.5m.' : 'Enter a number of 0 or more.');
      return;
    }
    setEntries((all) => [...all, {
      id: newId(), date: date || localToday(), value: kind === 'kd' ? Math.round(parsed * 100) / 100 : Math.round(parsed),
      note: note.trim() || undefined,
    }]);
    setValue(''); setNote(''); setError('');
  };

  const importFile = (text: string, name: string) => {
    let imported: ValueEntry[] = [];
    try {
      if (/\.json$/i.test(name) || text.trim().startsWith('[')) {
        const parsed = JSON.parse(text);
        if (isEntries(parsed)) imported = parsed;
      } else {
        const [header, ...rows] = parseCsv(text);
        const di = header.findIndex((h) => h.trim().toLowerCase() === 'date');
        const vi = header.findIndex((h) => h.trim().toLowerCase() === 'value');
        const ni = header.findIndex((h) => h.trim().toLowerCase() === 'note');
        imported = rows
          .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r[di] ?? '') && Number.isFinite(Number(r[vi])))
          .map((r) => ({ id: newId(), date: r[di], value: Number(r[vi]), note: ni >= 0 && r[ni] ? r[ni] : undefined }));
      }
    } catch { imported = []; }
    if (!imported.length) { setError('Nothing to import in that file. Use a CSV or JSON exported from this tracker.'); return; }
    const keyOf = (e: ValueEntry) => `${e.date}|${e.value}|${e.note ?? ''}`;
    const seen = new Set(entries.map(keyOf));
    setEntries([...entries, ...imported.filter((e) => !seen.has(keyOf(e)))]);
    setError('');
  };

  const goalNote = goal === null
    ? 'Set a target to see when you get there at your current pace.'
    : !latest ? 'Add a couple of entries to work out your pace.'
    : latest.value >= goal ? 'Goal reached. Set the next one.'
    : daysToGoal !== null && goalDate
      ? `At ${format(7 * slope)} a week you reach ${format(goal)} around ${goalDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}, ${Math.ceil(daysToGoal)} days after your latest entry.`
      : 'Not moving toward the goal yet. Log entries on different days to see a pace.';

  return (
    <div className="space-y-4 text-sm">
      <p className="text-neutral-600 dark:text-neutral-400">
        {kind === 'level' ? 'Log your current level each session.' : kind === 'kd' ? 'Log your K/D ratio over time.' : 'Log net worth or liquid balance.'}
        {' '}Data never leaves your browser — export CSV or JSON any time.
      </p>
      <div className={cardCls}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`${kind}-date`} className={labelCls}>Date</label>
            <input id={`${kind}-date`} type="date" value={date} max={localToday()}
              onChange={(e) => setDate(e.target.value)} className="input-field w-full" />
          </div>
          <div>
            <label htmlFor={`${kind}-value`} className={labelCls}>Value ({unit})</label>
            <input id={`${kind}-value`} type="text" inputMode="decimal" value={value} placeholder="123"
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') addEntry(); }}
              className="input-field w-full font-mono" />
          </div>
        </div>
        <div className="mt-3">
          <label htmlFor={`${kind}-note`} className={labelCls}>Note (optional)</label>
          <input id={`${kind}-note`} type="text" value={note} maxLength={80} placeholder="e.g. After Cayo run"
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addEntry(); }}
            className="input-field w-full" />
        </div>
        {error && <p className="mt-2 text-xs text-rose-600 dark:text-rose-400" role="alert">{error}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className="btn-primary min-h-[44px] text-xs" onClick={addEntry}>Add entry</button>
          <span className="text-xs text-neutral-500">Leave the date empty for today.</span>
        </div>
      </div>

      <div className={cardCls}>
        <div className="font-medium">Goal</div>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <div className="min-w-[180px] flex-1">
            <label htmlFor={`${kind}-goal`} className={labelCls}>{kind === 'money' ? 'Target balance' : kind === 'kd' ? 'Target K/D' : 'Target level'}</label>
            <input id={`${kind}-goal`} type="number" min={0} max={kind === 'money' ? 1e12 : kind === 'kd' ? 100 : 8000}
              step={kind === 'money' ? 100000 : kind === 'kd' ? 0.1 : 1} value={goal ?? 0}
              onChange={(e) => { const n = Number(e.target.value); setGoal(n > 0 ? n : null); }}
              className="input-field w-full" />
          </div>
          {goal !== null && (
            <button type="button" className="btn-secondary min-h-[44px] text-xs" onClick={() => setGoal(null)}>Clear</button>
          )}
        </div>
        <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">{goalNote}</p>
      </div>

      <ExportBar
        onCsv={() => downloadText(`${kind}-export.csv`,
          ['date,value,note', ...sorted.map((e) => [e.date, e.value, e.note ?? ''].map(csvCell).join(','))].join('\n'), 'text/csv')}
        json={entries} fileBase={kind} onImport={importFile} />

      <div className={cardCls}>
        <div className="font-medium">Trend</div>
        {latest && firstEntry && best && (
          <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Latest" value={`${format(latest.value)}${kind === 'level' ? ' lvl' : ''}`} sub={shortDate(latest.date)} />
            <Stat label="Since first"
              value={`${latest.value - firstEntry.value >= 0 ? '+' : '-'}${format(Math.abs(latest.value - firstEntry.value))}`}
              sub={`${dayDiff(firstEntry.date, latest.date)} days`} />
            <Stat label="Last 7 days"
              value={last7 === null ? '–' : `${last7 >= 0 ? '+' : '-'}${format(Math.abs(last7))}`}
              sub={last7 === null ? 'needs a week of entries' : 'change'} />
            <Stat label="Best" value={format(best.value)} sub={shortDate(best.date)} />
          </div>
        )}
        <div className="mt-4">
          <TrendChart points={sorted.map((e) => ({ date: e.date, y: e.value }))} goal={goal} format={format} />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
        <div className="border-b border-neutral-200 px-4 py-2 text-xs font-medium dark:border-neutral-800">
          Entries ({entries.length})
        </div>
        {entries.length === 0 && <p className="px-4 py-6 text-center text-xs text-neutral-500">No entries yet.</p>}
        {[...sorted].reverse().map((entry, i, arr) => {
          const prev = arr[i + 1];
          const delta = prev ? entry.value - prev.value : null;
          return (
            <div key={entry.id} className="flex items-center gap-3 border-b border-neutral-100 px-4 py-2 text-xs last:border-b-0 dark:border-neutral-900">
              <span className="w-24 shrink-0 font-mono text-neutral-500">{entry.date}</span>
              <span className="min-w-0 flex-1">
                <span className="font-mono font-semibold">
                  {kind === 'money' ? format(entry.value) : `${format(entry.value)} ${unit}`}
                  {delta !== null && delta !== 0 && (
                    <span className={`ml-2 font-normal ${delta > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {delta > 0 ? '+' : '-'}{format(Math.abs(delta))}
                    </span>
                  )}
                </span>
                {entry.note && <span className="block truncate text-neutral-500">{entry.note}</span>}
              </span>
              <button type="button" aria-label={`Remove entry on ${entry.date}`}
                className="btn-secondary min-h-[44px] text-xs"
                onClick={() => setEntries((all) => all.filter((x) => x.id !== entry.id))}>Remove</button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------- Achievement tracker ---------------- */

interface Achievement { id: string; name: string; desc: string; category: string }
const ACHIEVEMENTS: Achievement[] = [
  { id: 'ach-001', name: 'Welcome to Leonida', desc: 'Complete the prologue', category: 'Story' },
  { id: 'ach-002', name: 'Vice City Veteran', desc: 'Reach level 10', category: 'Progress' },
  { id: 'ach-003', name: 'Double Century', desc: 'Reach level 200', category: 'Progress' },
  { id: 'ach-004', name: 'Millionaire', desc: 'Earn $1M total', category: 'Money' },
  { id: 'ach-005', name: 'Decamillionaire', desc: 'Earn $10M total', category: 'Money' },
  { id: 'ach-006', name: 'Centimillionaire', desc: 'Earn $100M total', category: 'Money' },
  { id: 'ach-007', name: 'Cayo Connoisseur', desc: 'Complete Cayo Perico 25 times', category: 'Heist' },
  { id: 'ach-008', name: 'Casino Whale', desc: 'Complete the Casino Heist elite', category: 'Heist' },
  { id: 'ach-009', name: 'Pacific Standard', desc: 'Finish Pacific Standard without dying', category: 'Heist' },
  { id: 'ach-010', name: 'Vault Hunter', desc: 'Complete every heist once', category: 'Heist' },
  { id: 'ach-011', name: 'Road Warrior', desc: 'Win 50 races', category: 'Racing' },
  { id: 'ach-012', name: 'Open-wheel Ace', desc: 'Win 10 open-wheel races', category: 'Racing' },
  { id: 'ach-013', name: 'Cruise Control', desc: 'Drive 2026 miles total', category: 'Racing' },
  { id: 'ach-014', name: 'Nitrous Addict', desc: 'Use boost 500 times', category: 'Racing' },
  { id: 'ach-015', name: 'Nightclub Tycoon', desc: 'Fill a Premium nightclub safe', category: 'Business' },
  { id: 'ach-016', name: 'Bunker Baron', desc: 'Reach full research', category: 'Business' },
  { id: 'ach-017', name: 'Acid King', desc: 'Produce 10 full acid batches', category: 'Business' },
  { id: 'ach-018', name: 'Arcade Architect', desc: 'Install 36 arcade machines', category: 'Business' },
  { id: 'ach-019', name: 'CEO Empire', desc: 'Own 5 warehouses', category: 'Business' },
  { id: 'ach-020', name: 'MC President', desc: 'Run all 5 MC businesses', category: 'Business' },
  { id: 'ach-021', name: 'Sharp Shooter', desc: 'Reach 80% accuracy', category: 'Combat' },
  { id: 'ach-022', name: 'Head Games', desc: '100 headshots in freemode', category: 'Combat' },
  { id: 'ach-023', name: 'Tank Buster', desc: 'Destroy 25 tanks', category: 'Combat' },
  { id: 'ach-024', name: 'Dogfighter', desc: 'Shoot down 50 jets', category: 'Combat' },
  { id: 'ach-025', name: 'Explosive Finish', desc: '50 RPG kills', category: 'Combat' },
  { id: 'ach-026', name: 'Collector', desc: 'Own 50 vehicles', category: 'Collection' },
  { id: 'ach-027', name: 'Super Garage', desc: 'Own 10 super cars', category: 'Collection' },
  { id: 'ach-028', name: 'Sky King', desc: 'Own 3 aircraft', category: 'Collection' },
  { id: 'ach-029', name: 'Boat Life', desc: 'Own the Kosatka-II', category: 'Collection' },
  { id: 'ach-030', name: 'Fashionista', desc: 'Save 20 outfits', category: 'Style' },
  { id: 'ach-031', name: 'Tagger', desc: 'Find 50 wall tags', category: 'Exploration' },
  { id: 'ach-032', name: 'Vice Tourist', desc: 'Visit every district', category: 'Exploration' },
  { id: 'ach-033', name: 'Underwater Archaeologist', desc: 'Find 30 seabed crates', category: 'Exploration' },
  { id: 'ach-034', name: 'Keymaster', desc: 'Collect all 100 keycards', category: 'Exploration' },
  { id: 'ach-035', name: 'Social Butterfly', desc: 'Complete 100 club events', category: 'Social' },
  { id: 'ach-036', name: 'Crew Runner', desc: 'Join a crew', category: 'Social' },
  { id: 'ach-037', name: 'Crew Captain', desc: 'Lead a 20-member crew', category: 'Social' },
  { id: 'ach-038', name: 'Photographer', desc: 'Take 200 Snapmatic photos', category: 'Style' },
  { id: 'ach-039', name: 'Drift King', desc: 'Score 100,000 drift points', category: 'Racing' },
  { id: 'ach-040', name: 'Stunt Jumper', desc: 'Complete 50 stunt jumps', category: 'Exploration' },
  { id: 'ach-041', name: 'Bar Brawler', desc: 'Win 20 bar fights', category: 'Combat' },
  { id: 'ach-042', name: 'Undefeated', desc: '10-match win streak in DM', category: 'Combat' },
  { id: 'ach-043', name: 'Survivor', desc: 'Complete Survival on any map', category: 'Combat' },
  { id: 'ach-044', name: 'Parasport', desc: 'Complete 15 parachute jumps', category: 'Exploration' },
  { id: 'ach-045', name: 'Mountain Climber', desc: 'Summit Mount Kalaga', category: 'Exploration' },
  { id: 'ach-046', name: 'Full Throttle', desc: 'Reach 135 mph in a super', category: 'Racing' },
  { id: 'ach-047', name: 'Precision Drop', desc: 'Land on a moving target', category: 'Exploration' },
  { id: 'ach-048', name: 'Kosatka Captain', desc: 'Complete Cayo setup solo', category: 'Heist' },
  { id: 'ach-049', name: 'No Flex Zone', desc: 'Finish elite Casino solo', category: 'Heist' },
  { id: 'ach-050', name: 'Speedrunner', desc: 'Cayo in under 14 minutes', category: 'Heist' },
  { id: 'ach-051', name: 'Rich & Famous', desc: 'Maintain $50M liquid', category: 'Money' },
  { id: 'ach-052', name: 'Stock Genius', desc: 'Complete all Lester stock missions', category: 'Money' },
  { id: 'ach-053', name: 'Anti-Social', desc: 'Win 10 ghost-lobby events', category: 'Social' },
];
const ACH_CATEGORIES = Array.from(new Set(ACHIEVEMENTS.map((a) => a.category)));

function AchievementTracker() {
  const [done, setDone] = useStored<Record<string, boolean>>('zeropdf-gta-achievement-tracker', {}, isBoolRecord);
  const [category, setCategory] = useState('All');
  const [show, setShow] = useState<'all' | 'todo' | 'done'>('all');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const doneCount = ACHIEVEMENTS.filter((a) => done[a.id]).length;
  const pct = Math.round((doneCount / ACHIEVEMENTS.length) * 100);
  const query = search.trim().toLowerCase();
  const visible = ACHIEVEMENTS.filter((a) =>
    (category === 'All' || a.category === category)
    && (show === 'all' || (show === 'done' ? done[a.id] : !done[a.id]))
    && (!query || a.name.toLowerCase().includes(query) || a.desc.toLowerCase().includes(query)));
  const byCategory = ACH_CATEGORIES.map((c) => {
    const items = ACHIEVEMENTS.filter((a) => a.category === c);
    return { category: c, total: items.length, done: items.filter((a) => done[a.id]).length };
  });

  const importFile = (text: string, name: string) => {
    let imported: Record<string, boolean> = {};
    try {
      if (/\.json$/i.test(name) || text.trim().startsWith('{')) {
        const parsed = JSON.parse(text);
        if (isBoolRecord(parsed)) imported = parsed;
      } else {
        const [header, ...rows] = parseCsv(text);
        const ii = header.findIndex((h) => h.trim().toLowerCase() === 'id');
        const di = header.findIndex((h) => h.trim().toLowerCase() === 'done');
        rows.forEach((r) => { if (r[ii]) imported[r[ii]] = /^(yes|true|1|x)$/i.test(r[di] ?? ''); });
      }
    } catch { imported = {}; }
    const known = Object.keys(imported).filter((id) => ACHIEVEMENTS.some((a) => a.id === id));
    if (!known.length) { setError('Nothing to import in that file. Use a CSV or JSON exported from this tracker.'); return; }
    setDone({ ...done, ...Object.fromEntries(known.map((id) => [id, imported[id]])) });
    setError('');
  };

  return (
    <div className="space-y-4 text-sm">
      <p className="text-neutral-600 dark:text-neutral-400">
        Check off achievements you complete. Data never leaves your browser — export CSV or JSON any time.
      </p>
      <div className={cardCls}>
        <div className="text-xs text-neutral-500">Completion</div>
        <div className="mt-1 font-mono text-4xl font-bold">{pct}%</div>
        <div className="mt-1 text-xs text-neutral-500">
          {doneCount} of {ACHIEVEMENTS.length} done · {ACHIEVEMENTS.length - doneCount} to go
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-900" role="progressbar"
          aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Achievement completion">
          <div className="h-full rounded-full bg-blue-500" style={{ width: `${pct}%` }} />
        </div>
        <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {byCategory.map(({ category: c, total, done: d }) => (
            <li key={c}>
              <button type="button" onClick={() => setCategory(c)}
                className="min-h-[44px] w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <span className="flex items-center justify-between text-xs">
                  <span className="font-medium">{c}</span>
                  <span className="font-mono text-neutral-500">{d}/{total}</span>
                </span>
                <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-900">
                  <span className={`block h-full rounded-full ${d === total ? 'bg-emerald-500' : 'bg-blue-500/70'}`}
                    style={{ width: `${(d / total) * 100}%` }} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="flex-1">
          <span className="sr-only">Search achievements</span>
          <input type="search" value={search} placeholder="Search achievements"
            onChange={(e) => setSearch(e.target.value)} className="input-field min-h-[44px] w-full" />
        </label>
        <div className="flex gap-2" role="group" aria-label="Show">
          {([['all', 'All'], ['todo', 'To do'], ['done', 'Done']] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={show === id} onClick={() => setShow(id)}
              className={`min-h-[44px] rounded-full px-4 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${show === id ? 'bg-blue-600 text-white' : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-900 dark:text-neutral-300'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
        {['All', ...ACH_CATEGORIES].map((c) => (
          <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}
            className={`min-h-[44px] rounded-full border px-4 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${category === c ? 'border-blue-600 bg-blue-600 text-white' : 'border-neutral-200 text-neutral-700 dark:border-neutral-800 dark:text-neutral-300'}`}>
            {c}
          </button>
        ))}
      </div>

      <div>
        <div className="mb-2 text-xs font-medium">Achievements ({doneCount} / {ACHIEVEMENTS.length})</div>
        <div className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
          {visible.length === 0 && <p className="px-4 py-8 text-center text-xs text-neutral-500">Nothing matches that filter.</p>}
          <ul className="grid sm:grid-cols-2">
            {visible.map((a) => {
              const isDone = !!done[a.id];
              return (
                <li key={a.id} className="border-b border-neutral-100 dark:border-neutral-900 sm:odd:border-r">
                  <label className="flex min-h-[44px] cursor-pointer items-start gap-3 px-4 py-3 hover:bg-neutral-50 dark:hover:bg-neutral-900/60">
                    <input type="checkbox" checked={isDone}
                      onChange={(e) => setDone((all) => ({ ...all, [a.id]: e.target.checked }))}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-blue-600" />
                    <span className="min-w-0">
                      <span className={`block font-medium ${isDone ? 'text-neutral-500 line-through' : ''}`}>{a.name}</span>
                      <span className="block text-xs text-neutral-500">{a.desc}</span>
                      <span className="block text-xs text-neutral-400">{a.category}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      {error && <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">{error}</p>}
      <ExportBar
        onCsv={() => downloadText('achievements-export.csv',
          ['id,name,category,description,done',
            ...ACHIEVEMENTS.map((a) => [a.id, a.name, a.category, a.desc, done[a.id] ? 'yes' : 'no'].map(csvCell).join(','))].join('\n'),
          'text/csv')}
        json={done} fileBase="achievements" onImport={importFile} />
    </div>
  );
}

/* ---------------- Daily / weekly objectives ---------------- */

const DAILY_POOL = [
  'Win a street race', 'Complete 1 bunker supply run', 'Sell 1 cargo crate',
  'Get 10 headshots in freemode', 'Win a deathmatch', 'Place first in a time trial',
  'Participate in a club event', 'Deliver 1 special cargo', 'Complete a contract mission',
  'Run a nightclub promotion', 'Win a LTS round', 'Steal a car from a mission',
  'Complete an arcade management task', 'Find 1 treasure map cache', 'Donate to a club DJ',
  'Win a drift challenge', 'Hit 1 pay phone hit', 'Take down a rival MC',
  'Collect 1 hidden collectible', 'Complete 3 client jobs',
];
const WEEKLY_POOL = [
  "Complete the week's featured heist", "Finish 3 Cluckin' Bell deliveries",
  'Sell a full bunker stock', 'Play 5 adversary modes', 'Win 5 races',
  'Spend $250k in total', 'Buy a new property', 'Customize a vehicle',
  'Collect all weekly collectibles', 'Complete the weekly challenge',
  'Finish a payphone hit with 3 bonus objectives', 'Win 2 open-wheel races',
  'Survive 10 waves in Survival', 'Win a Salvage Yard theft',
  'Play 3 rounds of Hasta La Vista',
];

/** Seeded pick, same LCG as the source: seed is day-of-year or ISO week. */
function seededPick(seed: number, pool: string[], count: number): string[] {
  const out: string[] = []; const seen = new Set<number>(); let state = seed;
  while (out.length < count && seen.size < pool.length) {
    state = (9301 * state + 49297) % 233280;
    const idx = Math.floor((state / 233280) * pool.length);
    if (!seen.has(idx)) { seen.add(idx); out.push(pool[idx]); }
  }
  return out;
}
const dayOfYear = (d: Date) => Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 864e5);
function isoWeek(d: Date): number {
  const t = new Date(d.valueOf());
  const day = (d.getDay() + 6) % 7;
  t.setDate(t.getDate() - day + 3);
  const thursday = t.valueOf();
  t.setMonth(0, 1);
  if (t.getDay() !== 4) t.setMonth(0, 1 + ((4 - t.getDay() + 7) % 7));
  return 1 + Math.ceil((thursday - t.valueOf()) / 6048e5);
}

function ObjectivesTracker({ kind }: { kind: 'daily' | 'weekly' }) {
  const [ticked, setTicked] = useStored<Record<string, boolean>>(
    `zeropdf-gta-${kind}-objectives`, {}, isBoolRecord);
  const now = new Date();
  const period = kind === 'daily' ? dayOfYear(now) : isoWeek(now);
  const pool = kind === 'daily' ? DAILY_POOL : WEEKLY_POOL;
  const periodKey = `${now.getFullYear()}-${kind === 'daily' ? 'd' : 'w'}${period}`;
  const objectives = seededPick(period, pool, 5);
  const keyFor = (objective: string, pk = periodKey) => `${kind}-${pk}-${objective}`;
  const doneCount = objectives.filter((o) => ticked[keyFor(o)]).length;

  let streak = 0;
  for (let back = 1; back <= 366; back++) {
    const d = new Date(now);
    if (kind === 'daily') d.setDate(d.getDate() - back);
    else d.setDate(d.getDate() - 7 * back);
    const p = kind === 'daily' ? dayOfYear(d) : isoWeek(d);
    const pk = `${d.getFullYear()}-${kind === 'daily' ? 'd' : 'w'}${p}`;
    if (seededPick(p, pool, 5).every((o) => ticked[keyFor(o, pk)])) streak++;
    else break;
  }
  streak += doneCount === objectives.length ? 1 : 0;

  const reset = new Date(now);
  if (kind === 'daily') reset.setHours(24, 0, 0, 0);
  else {
    const add = (8 - reset.getDay()) % 7 || 7;
    reset.setDate(reset.getDate() + add);
    reset.setHours(0, 0, 0, 0);
  }
  const msLeft = reset.getTime() - now.getTime();
  const hoursLeft = Math.floor(msLeft / 36e5);
  const resetText = kind === 'daily'
    ? `New objectives in ${hoursLeft}h ${Math.floor((msLeft % 36e5) / 6e4)}m (midnight, your time)`
    : `New challenges in ${Math.floor(hoursLeft / 24)}d ${hoursLeft % 24}h (Monday, your time)`;
  const tickedTotal = Object.entries(ticked).filter(([k, v]) => v && k.startsWith(`${kind}-`)).length;

  return (
    <div className="space-y-4 text-sm">
      <p className="text-neutral-600 dark:text-neutral-400">
        {kind === 'daily' ? "Today's rotating objectives." : "This week's rotating challenges."}
        {' '}Data never leaves your browser — export CSV or JSON any time.
      </p>
      <div>
        <div className="mb-2 text-xs font-medium">
          {kind === 'daily' ? 'Today' : 'This week'} · {kind === 'daily' ? `Day ${period}` : `Week ${period}`}
        </div>
        <div className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
          {objectives.map((objective) => {
            const isDone = !!ticked[keyFor(objective)];
            return (
              <label key={objective}
                className="flex min-h-[44px] cursor-pointer items-center gap-3 border-b border-neutral-100 px-4 py-3 last:border-b-0 hover:bg-neutral-50 dark:border-neutral-900 dark:hover:bg-neutral-900/60">
                <input type="checkbox" checked={isDone}
                  onChange={(e) => setTicked((all) => ({ ...all, [keyFor(objective)]: e.target.checked }))}
                  className="h-5 w-5 shrink-0 accent-blue-600" />
                <span className={isDone ? 'text-neutral-500 line-through' : ''}>{objective}</span>
              </label>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-neutral-500">{resetText}</p>
      </div>

      <div className={cardCls}>
        <div className="text-xs text-neutral-500">Progress</div>
        <div className="mt-1 font-mono text-4xl font-bold">{doneCount} / {objectives.length}</div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-900" role="progressbar"
          aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={objectives.length}
          aria-label={`${kind === 'daily' ? 'Daily' : 'Weekly'} objectives progress`}>
          <div className="h-full rounded-full bg-blue-500 transition-all"
            style={{ width: `${(doneCount / objectives.length) * 100}%` }} />
        </div>
        <div className="mt-2 text-xs text-neutral-500">
          {doneCount === objectives.length
            ? `All done ${kind === 'daily' ? 'today' : 'this week'}.`
            : `${objectives.length - doneCount} left ${kind === 'daily' ? 'today' : 'this week'}.`}
        </div>
        <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
          <Stat label="Streak"
            value={`${streak} ${kind === 'daily' ? (streak === 1 ? 'day' : 'days') : (streak === 1 ? 'week' : 'weeks')}`}
            sub="all objectives done" />
          <Stat label="Ticked so far" value={intFmt(tickedTotal)} sub="saved on this device" />
        </div>
      </div>

      <ExportBar
        onCsv={() => {
          const rows = Object.entries(ticked)
            .filter(([k, v]) => v && k.startsWith(`${kind}-`))
            .map(([k]) => {
              const rest = k.slice(kind.length + 1);
              const periodPart = rest.slice(0, rest.indexOf('-', 5));
              return [periodPart, rest.slice(periodPart.length + 1)].map(csvCell).join(',');
            });
          downloadText(`${kind}-objectives.csv`, ['period,objective', ...rows].join('\n'), 'text/csv');
        }}
        json={ticked} fileBase={`${kind}-objectives`} />
    </div>
  );
}

export default function GtaTrackerTools({ tool }: { tool: { slug: string } }) {
  if (tool.slug === 'gta-achievement-tracker') return <AchievementTracker />;
  if (tool.slug === 'gta-daily-objectives-tracker') return <ObjectivesTracker kind="daily" />;
  if (tool.slug === 'gta-weekly-content-tracker') return <ObjectivesTracker kind="weekly" />;
  if (tool.slug === 'gta-money-tracker') return <ValueTracker kind="money" />;
  if (tool.slug === 'gta-kd-tracker') return <ValueTracker kind="kd" />;
  return <ValueTracker kind="level" />;
}
