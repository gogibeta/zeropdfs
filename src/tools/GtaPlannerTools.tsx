import React, { useEffect, useMemo, useRef, useState } from 'react';
import { HEISTS, type Heist } from './GtaPlayTools';

/**
 * GTA Online play planners (batch 69): crew management, heist planner,
 * mission planner, outfit creator and player stat tracker. Data and
 * logic extracted from the gtatools.net download
 * (~/workspace/competitor-research/gtatools.net, static chunks 00041.js,
 * 00047.js, 00104.js, 00126.js) and reimplemented natively in ZeroPDF's
 * theme — same roles, activities, items, figures and formulas.
 * Everything is stored only in the visitor's browser.
 */

const money = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const labelCls = 'block text-xs font-medium mb-1';
const cardCls = 'rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4';
const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const localToday = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const duration = (mins: number) => {
  const t = Math.max(0, Math.round(mins));
  if (t < 60) return `${t} min`;
  const h = Math.floor(t / 60); const m = t % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
};

function downloadText(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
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

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3">
      <div className="text-xs text-neutral-500">{label}</div>
      <div className="mt-0.5 font-semibold">{value}</div>
      {sub && <div className="text-xs text-neutral-500">{sub}</div>}
    </div>
  );
}

function CopyButton({ text, label }: { text: () => string; label: string }) {
  const [msg, setMsg] = useState('');
  return (
    <span className="inline-flex items-center gap-3">
      <button type="button" className="btn-primary min-h-[44px] text-xs" onClick={async () => {
        try { await navigator.clipboard.writeText(text()); setMsg('Copied'); }
        catch { setMsg('Copy failed — clipboard unavailable'); }
        window.setTimeout(() => setMsg(''), 2500);
      }}>{label}</button>
      {msg && <span className="text-xs text-emerald-600 dark:text-emerald-400" role="status">{msg}</span>}
    </span>
  );
}

function Pills<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {options.map((o) => (
          <button key={String(o.id)} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}
            className={`min-h-[44px] rounded-full border px-4 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${value === o.id ? 'border-blue-600 bg-blue-600 text-white' : 'border-neutral-200 text-neutral-700 dark:border-neutral-800 dark:text-neutral-300'}`}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Crew management ---------------- */

const CREW_ROLES = ['Leader', 'Driver', 'Hacker', 'Gunman', 'Sniper', 'Pilot', 'Infiltrator', 'Medic', 'Recon', 'Demolitions'];
const ROLE_COLORS: Record<string, string> = {
  Leader: '#f59e0b', Driver: '#22d3ee', Hacker: '#a78bfa', Gunman: '#f43f5e', Sniper: '#10b981',
  Pilot: '#0ea5e9', Infiltrator: '#ec4899', Medic: '#ef4444', Recon: '#84cc16', Demolitions: '#f97316',
};
const CORE_ROLES = ['Leader', 'Hacker', 'Driver', 'Gunman'];
const EVENT_TYPES = ['Heist', 'Race', 'Meeting', 'Freeroam'];

interface CrewMember { id: string; name: string; role: string; specialty: string; notes: string }
interface CrewEvent { id: string; title: string; type: string; date: string; time: string; attendees: string[]; result?: 'win' | 'loss' }
const isMembers = (v: unknown): v is CrewMember[] =>
  Array.isArray(v) && v.every((m) => m && typeof m.id === 'string' && typeof m.name === 'string' && CREW_ROLES.includes(m.role));
const isEvents = (v: unknown): v is CrewEvent[] =>
  Array.isArray(v) && v.every((e) => e && typeof e.id === 'string' && typeof e.title === 'string' && typeof e.date === 'string' && Array.isArray(e.attendees));
const isMeta = (v: unknown): v is { name: string; tag: string } =>
  !!v && typeof v === 'object' && typeof (v as { name: unknown }).name === 'string' && typeof (v as { tag: unknown }).tag === 'string';
const eventWhen = (e: CrewEvent) =>
  `${new Date(`${e.date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}${e.time ? ` · ${e.time}` : ''}`;

function CrewManager() {
  const [roster, setRoster] = useStored<CrewMember[]>('zeropdf-gta-crew.roster', [], isMembers);
  const [events, setEvents] = useStored<CrewEvent[]>('zeropdf-gta-crew.events', [], isEvents);
  const [meta, setMeta] = useStored('zeropdf-gta-crew.meta', { name: '', tag: '' }, isMeta);
  const [name, setName] = useState('');
  const [role, setRole] = useState('Driver');
  const [specialty, setSpecialty] = useState('');
  const [notes, setNotes] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [evTitle, setEvTitle] = useState('');
  const [evType, setEvType] = useState('Heist');
  const [evDate, setEvDate] = useState('');
  const [evTime, setEvTime] = useState('20:00');
  const importRef = useRef<HTMLInputElement>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    roster.forEach((m) => { c[m.role] = (c[m.role] || 0) + 1; });
    return c;
  }, [roster]);
  const missing = CREW_ROLES.filter((r) => !counts[r]);
  const segments = useMemo(() => {
    if (!roster.length) return [];
    let start = 0;
    return CREW_ROLES.filter((r) => counts[r]).map((r) => {
      const frac = counts[r] / roster.length;
      const seg = { role: r, count: counts[r], start, end: start + frac, frac };
      start += frac;
      return seg;
    });
  }, [counts, roster.length]);

  const today = localToday();
  const sortedEvents = [...events].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  const past = sortedEvents.filter((e) => e.date <= today);
  const upcoming = sortedEvents.filter((e) => e.date > today);
  const memberStats = (id: string) => {
    const attended = past.filter((e) => e.attendees.includes(id));
    const decided = attended.filter((e) => e.result);
    return {
      attended: attended.length,
      rate: past.length ? Math.round((attended.length / past.length) * 100) : null,
      winRate: decided.length ? Math.round((decided.filter((e) => e.result === 'win').length / decided.length) * 100) : null,
    };
  };
  const decidedAll = past.filter((e) => e.result);
  const crewWinRate = decidedAll.length
    ? Math.round((decidedAll.filter((e) => e.result === 'win').length / decidedAll.length) * 100) : null;
  const heistTeam = CORE_ROLES.map((r) => ({
    role: r,
    member: roster.filter((m) => m.role === r)
      .sort((a, b) => (memberStats(b.id).rate ?? 0) - (memberStats(a.id).rate ?? 0))[0] ?? null,
  }));

  const resetForm = () => { setName(''); setRole('Driver'); setSpecialty(''); setNotes(''); setEditing(null); };
  const saveMember = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (editing) {
      setRoster((all) => all.map((m) => (m.id === editing ? { ...m, name: trimmed, role, specialty, notes } : m)));
    } else {
      setRoster((all) => [...all, { id: newId(), name: trimmed, role, specialty, notes }]);
    }
    resetForm();
  };
  const crewTitle = `${meta.tag ? `[${meta.tag}] ` : ''}${meta.name || 'Crew'}`;
  const rosterMarkdown = () => [
    `# ${crewTitle} roster (${roster.length} members)`, '', '## Role breakdown',
    ...Object.entries(counts).map(([r, c]) => `- ${r}: ${c} (${Math.round((c / roster.length) * 100)}%)`),
    ...(missing.length ? ['', `Missing: ${missing.join(', ')}`] : []),
    '', '## Members',
    ...roster.map((m) => {
      const st = memberStats(m.id);
      return `- **${m.name}** — ${m.role}${m.specialty ? ` (${m.specialty})` : ''}${m.notes ? ` — ${m.notes}` : ''}${st.rate !== null ? ` · attendance ${st.rate}%` : ''}`;
    }),
    ...(upcoming.length ? ['', '## Upcoming', ...upcoming.map((e) => `- ${eventWhen(e)}: **${e.title}** (${e.type})`)] : []),
  ].join('\n');

  const polar = (frac: number) => {
    const a = frac * Math.PI * 2 - Math.PI / 2;
    return [70 + 60 * Math.cos(a), 70 + 60 * Math.sin(a)];
  };

  return (
    <div className="space-y-4 text-sm">
      <p className="text-neutral-600 dark:text-neutral-400">
        Track your crew roster locally. Add members, assign roles, view the balance and export to Markdown.
        Saved in this browser only.
      </p>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px]">
        <div>
          <label htmlFor="crew-name" className={labelCls}>Crew name</label>
          <input id="crew-name" value={meta.name} maxLength={40} placeholder="e.g. Vice Beach Syndicate"
            onChange={(e) => setMeta({ ...meta, name: e.target.value })} className="input-field w-full" />
        </div>
        <div>
          <label htmlFor="crew-tag" className={labelCls}>Tag</label>
          <input id="crew-tag" value={meta.tag} maxLength={4} placeholder="VBS"
            onChange={(e) => setMeta({ ...meta, tag: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })}
            className="input-field w-full font-mono uppercase" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={`${cardCls} space-y-3`}>
          <div>
            <label htmlFor="crew-member-name" className={labelCls}>Name</label>
            <input id="crew-member-name" value={name} placeholder="Gamer tag"
              onChange={(e) => setName(e.target.value.slice(0, 30))}
              onKeyDown={(e) => { if (e.key === 'Enter') saveMember(); }} className="input-field w-full" />
          </div>
          <div>
            <span className={labelCls}>Role</span>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" role="group" aria-label="Role">
              {CREW_ROLES.map((r) => (
                <button key={r} type="button" aria-pressed={role === r} onClick={() => setRole(r)}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${role === r ? 'border-blue-600 bg-blue-600 text-white' : 'border-neutral-200 text-neutral-700 dark:border-neutral-800 dark:text-neutral-300'}`}>
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: ROLE_COLORS[r] }} />{r}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="crew-specialty" className={labelCls}>Specialty</label>
            <input id="crew-specialty" value={specialty} placeholder="e.g. Long-range precision"
              onChange={(e) => setSpecialty(e.target.value)} className="input-field w-full" />
          </div>
          <div>
            <label htmlFor="crew-notes" className={labelCls}>Notes</label>
            <input id="crew-notes" value={notes} placeholder="Strengths, schedule, preferences"
              onChange={(e) => setNotes(e.target.value)} className="input-field w-full" />
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-primary min-h-[44px] text-xs" onClick={saveMember}>
              {editing ? 'Update member' : 'Add member'}
            </button>
            {editing && (
              <button type="button" className="btn-secondary min-h-[44px] text-xs" onClick={resetForm}>Cancel</button>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
          <div className="border-b border-neutral-200 px-4 py-2 text-xs font-medium dark:border-neutral-800">
            Roster ({roster.length})
          </div>
          {roster.length === 0 && <p className="px-4 py-6 text-center text-xs text-neutral-500">No members yet. Add your first crew member.</p>}
          {roster.map((m) => {
            const st = memberStats(m.id);
            return (
              <div key={m.id} className="flex items-center gap-3 border-b border-neutral-100 px-4 py-2 text-xs last:border-b-0 dark:border-neutral-900">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: ROLE_COLORS[m.role] }} />
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{m.name}</span>{' '}
                  <span className="text-neutral-500">{m.role}</span>
                  {(m.specialty || m.notes) && (
                    <span className="block truncate text-neutral-500">{[m.specialty, m.notes].filter(Boolean).join(' · ')}</span>
                  )}
                  {st.rate !== null && (
                    <span className="block text-neutral-500">
                      attendance {st.rate}%{st.winRate !== null ? ` · win rate ${st.winRate}%` : ''}
                    </span>
                  )}
                </span>
                <button type="button" aria-label={`Edit ${m.name}`} className="btn-secondary min-h-[44px] text-xs"
                  onClick={() => { setEditing(m.id); setName(m.name); setRole(m.role); setSpecialty(m.specialty); setNotes(m.notes); }}>
                  Edit
                </button>
                <button type="button" aria-label={`Remove ${m.name}`} className="btn-secondary min-h-[44px] text-xs"
                  onClick={() => setRoster((all) => all.filter((x) => x.id !== m.id))}>
                  Remove
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <CopyButton text={rosterMarkdown} label="Copy roster as Markdown" />
        <button type="button" className="btn-secondary min-h-[44px] text-xs"
          onClick={() => downloadText(`${(meta.tag || 'crew').toLowerCase()}-roster.md`, rosterMarkdown(), 'text/markdown')}>
          Download .md
        </button>
        <button type="button" className="btn-secondary min-h-[44px] text-xs"
          onClick={() => downloadText(`${(meta.tag || 'crew').toLowerCase()}-backup.json`,
            JSON.stringify({ meta, roster, events }, null, 2), 'application/json')}>
          Download backup .json
        </button>
        <button type="button" className="btn-secondary min-h-[44px] text-xs" onClick={() => importRef.current?.click()}>
          Import
        </button>
        <input ref={importRef} type="file" accept=".json,application/json" className="hidden" aria-label="Import crew backup"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            try {
              const parsed = JSON.parse(await f.text());
              if (!parsed || !isMembers(parsed.roster)) throw new Error('bad file');
              setRoster(parsed.roster);
              if (isEvents(parsed.events)) setEvents(parsed.events);
              if (isMeta(parsed.meta)) setMeta(parsed.meta);
              setMsg(`Loaded ${parsed.roster.length} members.`);
            } catch { setMsg('That file is not a crew backup.'); }
          }} />
        {msg && <span className="text-xs text-neutral-500" role="status">{msg}</span>}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={cardCls}>
          <div className="font-medium">Role balance</div>
          {roster.length === 0
            ? <p className="py-8 text-center text-xs text-neutral-500">Your role balance shows up once you add members.</p>
            : (
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0" role="img" aria-label="Role balance chart">
                  {segments.map((seg) => {
                    if (seg.end - seg.start >= 0.999) {
                      return <path key={seg.role} d="M 70 10 A 60 60 0 1 1 69.99 10 Z" fill={ROLE_COLORS[seg.role]} opacity={0.85} />;
                    }
                    const [x1, y1] = polar(seg.start); const [x2, y2] = polar(seg.end);
                    return (
                      <path key={seg.role}
                        d={`M 70 70 L ${x1} ${y1} A 60 60 0 ${seg.end - seg.start > 0.5 ? 1 : 0} 1 ${x2} ${y2} Z`}
                        fill={ROLE_COLORS[seg.role]} opacity={0.85} stroke="rgba(0,0,0,0.35)" />
                    );
                  })}
                  <circle cx={70} cy={70} r={30} className="fill-white dark:fill-[#0c0c10]" />
                  <text x={70} y={68} textAnchor="middle" fontSize={14} fontWeight={700} fontFamily="monospace"
                    className="fill-neutral-800 dark:fill-neutral-100">{roster.length}</text>
                  <text x={70} y={82} textAnchor="middle" fontSize={8} fontFamily="monospace"
                    className="fill-neutral-500">MEMBERS</text>
                </svg>
                <div className="min-w-[180px] flex-1 space-y-1.5 text-xs">
                  {segments.map((seg) => (
                    <div key={seg.role} className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: ROLE_COLORS[seg.role] }} />
                      <span className="flex-1">{seg.role}</span>
                      <span className="font-mono text-neutral-500">{seg.count} ({Math.round(100 * seg.frac)}%)</span>
                    </div>
                  ))}
                  {missing.length > 0 && (
                    <p className="pt-2 text-xs text-amber-700 dark:text-amber-300">
                      No {missing.slice(0, 4).join(', ')}{missing.length > 4 ? ` or ${missing.length - 4} more` : ''} yet.
                    </p>
                  )}
                </div>
              </div>
            )}
          <div className="mt-4 border-t border-neutral-100 pt-3 dark:border-neutral-900">
            <div className="mb-2 text-xs font-medium">Coverage</div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {CREW_ROLES.map((r) => (
                <div key={r} className="flex items-center justify-between rounded-md bg-neutral-50 px-2.5 py-1.5 dark:bg-neutral-900/60">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: ROLE_COLORS[r] }} />{r}
                  </span>
                  <span className={`font-mono ${counts[r] ? '' : 'text-rose-500'}`}>{counts[r] || 0}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={cardCls}>
          <div className="font-medium">Heist team</div>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {heistTeam.map(({ role: r, member }) => (
              <li key={r} className="rounded-lg border border-neutral-200 px-3 py-2 dark:border-neutral-800">
                <div className="text-xs font-semibold" style={{ color: ROLE_COLORS[r] }}>{r}</div>
                <div className={member ? 'truncate' : 'truncate text-neutral-400 italic'}>{member ? member.name : 'Nobody yet'}</div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-neutral-500">One member per core heist role, the most reliable attendee first.</p>
          <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
            <Stat label="Upcoming events" value={String(upcoming.length)} />
            <Stat label="Played events" value={String(past.length)} />
            <Stat label="Crew win rate" value={crewWinRate === null ? '–' : `${crewWinRate}%`} sub="decided events" />
          </div>
        </div>
      </div>

      <div>
        <h3 className="mb-3 font-medium">Events and attendance</h3>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div className={`${cardCls} space-y-3`}>
            <div>
              <label htmlFor="crew-ev-title" className={labelCls}>Event</label>
              <input id="crew-ev-title" value={evTitle} maxLength={50} placeholder="e.g. Cayo Perico run"
                onChange={(e) => setEvTitle(e.target.value)} className="input-field w-full" />
            </div>
            <Pills label="Type" value={evType} onChange={setEvType}
              options={EVENT_TYPES.map((t) => ({ id: t, label: t }))} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="crew-ev-date" className={labelCls}>Date</label>
                <input id="crew-ev-date" type="date" value={evDate}
                  onChange={(e) => setEvDate(e.target.value)} className="input-field w-full" />
              </div>
              <div>
                <label htmlFor="crew-ev-time" className={labelCls}>Time</label>
                <input id="crew-ev-time" type="time" value={evTime}
                  onChange={(e) => setEvTime(e.target.value)} className="input-field w-full" />
              </div>
            </div>
            <button type="button" className="btn-primary min-h-[44px] text-xs" onClick={() => {
              if (!evTitle.trim() || !evDate) return;
              setEvents((all) => [...all, {
                id: newId(), title: evTitle.trim(), type: evType, date: evDate, time: evTime, attendees: [],
              }]);
              setEvTitle('');
            }}>Add event</button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
            {sortedEvents.length === 0 && (
              <p className="px-4 py-6 text-center text-xs text-neutral-500">No events yet. Schedule a heist or race night.</p>
            )}
            {[...upcoming, ...[...past].reverse()].map((ev) => {
              const played = ev.date <= today;
              return (
                <div key={ev.id} className="border-b border-neutral-100 px-4 py-3 text-xs last:border-b-0 dark:border-neutral-900">
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1">
                      <span className="font-medium">{ev.title}</span>{' '}
                      <span className="text-neutral-500">{ev.type}</span>
                      {!played && <span className="ml-2 rounded bg-blue-100 px-1.5 py-0.5 font-semibold text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">Upcoming</span>}
                      <span className="block text-neutral-500">{eventWhen(ev)} · {ev.attendees.length} attending</span>
                    </span>
                    {played && (ev.type === 'Heist' || ev.type === 'Race') && (
                      <span className="flex gap-1" role="group" aria-label={`Result for ${ev.title}`}>
                        {(['win', 'loss'] as const).map((r) => (
                          <button key={r} type="button" aria-pressed={ev.result === r}
                            className={`min-h-[44px] rounded-lg border px-3 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${ev.result === r
                              ? r === 'win' ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-rose-500 bg-rose-500 text-white'
                              : 'border-neutral-200 text-neutral-600 dark:border-neutral-800 dark:text-neutral-300'}`}
                            onClick={() => setEvents((all) => all.map((x) => (x.id === ev.id ? { ...x, result: x.result === r ? undefined : r } : x)))}>
                            {r === 'win' ? 'Win' : 'Loss'}
                          </button>
                        ))}
                      </span>
                    )}
                    <button type="button" aria-label={`Remove event ${ev.title}`} className="btn-secondary min-h-[44px] text-xs"
                      onClick={() => setEvents((all) => all.filter((x) => x.id !== ev.id))}>Remove</button>
                  </div>
                  {roster.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={`Attendees for ${ev.title}`}>
                      {roster.map((m) => {
                        const attending = ev.attendees.includes(m.id);
                        return (
                          <button key={m.id} type="button" aria-pressed={attending}
                            className={`min-h-[44px] rounded-full border px-3 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${attending ? 'border-blue-600 bg-blue-600 text-white' : 'border-neutral-200 text-neutral-600 dark:border-neutral-800 dark:text-neutral-300'}`}
                            onClick={() => setEvents((all) => all.map((x) => (x.id === ev.id
                              ? { ...x, attendees: attending ? x.attendees.filter((id) => id !== m.id) : [...x.attendees, m.id] }
                              : x)))}>
                            {m.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Heist planner ---------------- */

interface HeistPlan {
  hub: string; setups: string[]; required?: string[]; optional?: string[]; finale: string;
  roles?: string[];
  approaches?: { id: string; name: string; required: string[]; optional: string[] }[];
}
const APARTMENT_HUB = 'A high-end apartment with a heist planning room';
const FACILITY_HUB = "A Facility (from $1,250,000); the host must be a VIP, CEO or MC President";
const DOOMSDAY_PREPS = ["Freemode preps for the act's vehicles and equipment (you can also buy them)"];
const HEIST_PLANS: Record<string, HeistPlan> = {
  'cayo-perico': {
    hub: 'The Kosatka submarine ($2,200,000); the host must be a VIP, CEO or MC President',
    setups: ['Gather Intel (scope out the island)'],
    required: [
      'One approach vehicle: Kosatka, Alkonost, Velum, Stealth Annihilator, Patrol Boat or Longfin',
      'Weapon loadout', 'Fingerprint Cloner',
      'Plasma Cutter (target in a glass case) or Safe Code (target in the safe)',
      'One compound entry item, such as the Cutting Torch',
    ],
    optional: ['Disrupt Weapons', 'Disrupt Armor', 'Disrupt Air Support'],
    finale: 'The Cayo Perico Heist finale',
  },
  'diamond-casino': {
    hub: 'An Arcade ($1,235,000 to $2,530,000); the host must be a VIP, CEO or MC President',
    setups: ['Casino Scoping (first run only)', 'Vault Contents'],
    required: ['Vault Keycards', 'Unmarked Weapons', 'Getaway Vehicles', 'Hacking Device'],
    optional: ['Patrol Routes', 'Duggan Shipments', 'Security Intel', 'Power Drills', 'Masks', 'Security Pass'],
    approaches: [
      { id: 'silent', name: 'Silent & Sneaky', required: ['Nano Drones', 'Vault Lasers'], optional: ['EMP Device', 'Infiltration Suits'] },
      { id: 'big-con', name: 'The Big Con', required: ['Vault Drills', 'One entry disguise: Gruppe Sechs, Bugstars or Maintenance'], optional: ['Firefighter exit disguise', 'NOOSE exit disguise'] },
      { id: 'aggressive', name: 'Aggressive', required: ['Thermal Charges', 'Vault Explosives'], optional: ['Reinforced Armor', 'Tunnel Boring Machine'] },
    ],
    finale: 'The Diamond Casino Heist finale',
  },
  'doomsday-act-1': { hub: FACILITY_HUB, setups: ['Dead Courier', 'Signal Intercepts', 'Server Farm'], required: DOOMSDAY_PREPS, finale: 'The Data Breaches' },
  'doomsday-act-2': { hub: FACILITY_HUB, setups: ['Avenger', 'Rescue ULP', 'Salvage Hard Drives', 'Submarine Recon'], required: DOOMSDAY_PREPS, finale: 'The Bogdan Problem' },
  'doomsday-act-3': { hub: FACILITY_HUB, setups: ['Rescue Agent 14', 'Escort ULP', 'Barrage', 'Khanjali', 'Air Defenses'], required: DOOMSDAY_PREPS, finale: 'The Doomsday Scenario' },
  fleeca: { hub: APARTMENT_HUB, roles: ['Driver', 'Driller'], setups: ['Scope Out', 'Kuruma'], finale: 'The Fleeca Job' },
  prison: { hub: APARTMENT_HUB, roles: ['Prison Officer', 'Prisoner', 'Demolition', 'Pilot'], setups: ['Plane', 'Bus', 'Station', 'Wet Work'], finale: 'The Prison Break' },
  'humane-labs': { hub: APARTMENT_HUB, roles: ['Pilot', 'Gunner', 'Ground Team', 'Ground Team'], setups: ['Key Codes', 'Insurgents', 'EMP', 'Valkyrie', 'Deliver EMP'], finale: 'The Humane Labs Raid' },
  'series-a': { hub: APARTMENT_HUB, roles: ['Van Driver', 'Van Driver', 'Technical Team', 'Technical Team'], setups: ['Coke', 'Trash Truck', 'Bikers', 'Weed', 'Steal Meth'], finale: 'Series A Funding' },
  'pacific-standard': { hub: APARTMENT_HUB, roles: ['Hacker', 'Demolition', 'Crowd Control', 'Crowd Control'], setups: ['Vans', 'Signal', 'Hack', 'Convoy', 'Bikes'], finale: 'The Pacific Standard Job' },
};
interface PlannerHeist { id: string; name: string; players: number[]; plan: HeistPlan; heist?: Heist; description?: string; note?: string }
const KORTZ: PlannerHeist = {
  id: 'kortz-center', name: 'Kortz Center Heist', players: [1, 2, 3, 4],
  plan: {
    hub: 'A Prix Luxury Mansion with the Art Studio; the host must be a VIP, CEO or MC President',
    setups: ['Scope Out Kortz Center'],
    required: [
      'Infiltration Gear: Staff Key Card, Tactical Equipment, Alpha Mail Disguise or Hazmat Suit',
      'Unmarked Weapons',
      'Getaway Vehicle: Manchez, Armored Caracara or Annihilator Stealth',
      'Equipment: Access Code and Hacking Device',
    ],
    optional: ['Guard Shipments', 'Guard Routes', 'Glass Cutter', 'Power Drills', 'EMP Charges'],
    finale: 'The Kortz Center Heist finale',
  },
  description: 'The newest heist (Title Update 1.73, July 2026), for 1 to 4 players, started from a Prix Luxury Mansion with the Art Studio.',
  note: "The game sets the cuts itself and the payouts aren't confirmed yet, so this plan has no payout.",
};
const PLANNER_HEISTS: PlannerHeist[] = (() => {
  const mapped = HEISTS.filter((h) => HEIST_PLANS[h.id])
    .map((h) => ({ id: h.id, name: h.name, players: h.players, plan: HEIST_PLANS[h.id], heist: h }));
  return [...mapped.slice(0, 2), KORTZ, ...mapped.slice(2)];
})();

type Diff = 'easy' | 'normal' | 'hard';
const DIFF_LABEL: Record<Diff, string> = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
/** Even split in 5% steps, host first (35/35/30 for three players). */
const evenSplit = (n: number) => {
  const base = 5 * Math.floor(100 / n / 5);
  let rest = 100 - base * n;
  return Array.from({ length: n }, () => { const extra = rest > 0 ? 5 : 0; rest -= extra; return base + extra; });
};
/** Largest-remainder split of an amount by percentage cuts. */
const splitByCuts = (amount: number, cuts: number[]) => {
  const total = cuts.reduce((s, c) => s + c, 0);
  if (total <= 0) return cuts.map(() => 0);
  const exact = cuts.map((c) => (amount * c) / total);
  const shares = exact.map(Math.floor);
  let left = amount - shares.reduce((s, x) => s + x, 0);
  const order = exact.map((x, i) => ({ i, frac: x - Math.floor(x) })).sort((a, b) => b.frac - a.frac);
  for (const { i } of order) { if (left <= 0) break; shares[i]++; left--; }
  return shares;
};

function HeistPlanner() {
  const [heistId, setHeistId] = useState(PLANNER_HEISTS[0].id);
  const chosen = PLANNER_HEISTS.find((h) => h.id === heistId) ?? PLANNER_HEISTS[0];
  const heist = chosen.heist;
  const plan = chosen.plan;
  const [approachId, setApproachId] = useState(plan.approaches?.[0]?.id ?? '');
  const [targetIdx, setTargetIdx] = useState(0);
  const [difficulty, setDifficulty] = useState<Diff>('normal');
  const [firstFinale, setFirstFinale] = useState(false);
  const [supportPct, setSupportPct] = useState(heist?.supportCrewPct?.min ?? 0);
  const [crew, setCrew] = useState(chosen.players[chosen.players.length - 1]);
  const [cuts, setCuts] = useState<number[]>(() => evenSplit(chosen.players[chosen.players.length - 1]));
  const [roles, setRoles] = useState<string[]>(plan.roles ?? []);
  const [names, setNames] = useState<string[]>(['', '', '', '']);

  const approach = plan.approaches?.find((a) => a.id === approachId) ?? plan.approaches?.[0];
  const target = heist?.primaryTargets?.[targetIdx];
  const firstRunOnly = !!target?.firstRunOnly;
  const hardAvailable = target ? target.hard !== undefined : heist?.difficulty.hard !== undefined;
  const diff: Diff = (difficulty !== 'hard' || hardAvailable) && heist && heist.difficulty[difficulty] !== undefined
    ? difficulty : 'normal';
  const diffMult = heist?.difficulty[diff] ?? 1;
  const baseTake = heist
    ? (target ? (diff === 'hard' && target.hard !== undefined ? target.hard : target.normal) : heist.take * diffMult)
    : 0;
  const weeklyMult = firstFinale && heist?.firstWeeklyMult ? heist.firstWeeklyMult : 1;
  const secondary = useMemo(() => {
    if (!heist) return { value: 0, label: '' };
    const eligible = (heist.secondaryLoot ?? []).filter((l) => (l.minPlayers ?? 1) <= crew);
    if (!eligible.length) return { value: 0, label: '' };
    const bagValue = (l: NonNullable<Heist['secondaryLoot']>[number]) => (l.perStack[0] + l.perStack[1]) / 2 / l.bagShare;
    const best = eligible.reduce((a, b) => (bagValue(b) > bagValue(a) ? b : a));
    return { value: Math.round(bagValue(best) * crew), label: `${crew} × ${best.name}` };
  }, [heist, crew]);
  const potential = Math.round(baseTake * weeklyMult) + secondary.value;
  const feePctTotal = heist ? (firstRunOnly ? 0 : heist.feePct ?? 0) + (heist.supportCrewPct ? supportPct : 0) : 0;
  const fees = Math.round((potential * feePctTotal) / 100);
  const crewTake = potential - fees;
  const setup = heist ? (firstRunOnly ? 0 : heist.setupCost) : 0;
  const netPayout = crewTake - setup;
  const activeCuts = Array.from({ length: crew }, (_, i) => (crew === 1 ? 100 : cuts[i] ?? 15));
  const cutsTotal = activeCuts.reduce((s, c) => s + c, 0);
  const maxCut = 100 - 15 * (crew - 1);
  const shares = cutsTotal === 100
    ? splitByCuts(Math.max(0, crewTake), activeCuts)
    : activeCuts.map((c) => Math.round((crewTake * c) / 100));
  const players = Array.from({ length: crew }, (_, i) => ({
    pct: activeCuts[i], share: shares[i], net: shares[i] - (i === 0 ? setup : 0),
    role: roles[i] || (i === 0 ? 'Host' : `Player ${i + 1}`), player: names[i]?.trim() || '',
  }));
  const requiredPreps = [...plan.setups, ...(plan.required ?? []), ...(approach?.required ?? [])];
  const optionalPreps = [...(approach?.optional ?? []), ...(plan.optional ?? [])];

  const pickHeist = (id: string) => {
    const next = PLANNER_HEISTS.find((h) => h.id === id) ?? PLANNER_HEISTS[0];
    setHeistId(next.id);
    setApproachId(next.plan.approaches?.[0]?.id ?? '');
    setTargetIdx(0);
    const size = next.players[next.players.length - 1];
    setCrew(size);
    setCuts(evenSplit(size));
    setRoles(next.plan.roles ?? []);
    setSupportPct(next.heist?.supportCrewPct?.min ?? 0);
    if (next.heist && next.heist.difficulty[difficulty] === undefined) setDifficulty('normal');
  };

  const planMarkdown = () => [
    `# ${chosen.name} plan (GTA Online)`, '',
    ...(approach ? [`- Approach: ${approach.name}`] : []),
    ...(target ? [`- Target: ${target.name}`] : []),
    ...(secondary.value > 0 ? [`- Secondary loot (best case): ${secondary.label}`] : []),
    ...(heist ? [`- Difficulty: ${DIFF_LABEL[diff]}${firstFinale && heist.firstWeeklyMult ? ` (host's first finale this week, × ${heist.firstWeeklyMult})` : ''}`] : []),
    `- Crew: ${crew}`,
    ...(heist
      ? [`- Potential take: ${money(potential)}`,
        ...(fees > 0 ? [`- Fees (${feePctTotal}%): -${money(fees)}`] : []),
        `- Setup (host pays): ${money(setup)}`, '', '## Cuts',
        ...players.map((p, i) => `- ${p.role}${p.player ? ` (${p.player})` : ''}: ${p.pct}% = ${money(p.share)}${i === 0 && setup > 0 ? ` (-${money(setup)} setup)` : ''}`)]
      : ['- Payout: not confirmed yet']),
    '', '## Start', `- ${plan.hub}`,
    '', '## Setups and preps', ...requiredPreps.map((p) => `- [ ] ${p}`),
    ...(optionalPreps.length ? ['', '## Optional', ...optionalPreps.map((p) => `- [ ] ${p}`)] : []),
    '', '## Finale', `- ${plan.finale}`,
  ].join('\n');

  const breakdown: { op?: string; label: string; note?: string; value: string; strong?: boolean; muted?: boolean }[] = heist ? [
    {
      label: target ? target.name : `${chosen.name} take`,
      note: target ? DIFF_LABEL[diff] : diff === 'normal' ? 'Normal' : `${DIFF_LABEL[diff]}: ${money(heist.take)} × ${diffMult}`,
      value: money(baseTake),
    },
    ...(secondary.value > 0 ? [{
      op: '+', label: `Secondary loot, best case (${secondary.label})`,
      note: 'One full bag each; what spawns changes every run. Set the bags in the Heist Payout Calculator.',
      value: money(secondary.value),
    }] : []),
    ...(heist.firstWeeklyMult ? [{
      op: '×', label: firstFinale ? "Host's first finale this week" : 'Repeat finale',
      value: `× ${weeklyMult}`, muted: !firstFinale,
    }] : []),
    ...(heist.feePct || heist.supportCrewPct ? [{
      op: '−',
      label: firstRunOnly ? 'No fees on the first run'
        : [heist.feeLabel, heist.supportCrewPct ? `crew ${supportPct}%` : ''].filter(Boolean).join(' + '),
      value: money(-fees), muted: fees <= 0,
    }] : []),
    { op: '=', label: 'Crew take', value: money(crewTake), strong: true },
    { op: '−', label: 'Setup (paid by the host)', value: money(-setup), muted: setup <= 0 },
    { op: '=', label: 'Net payout', value: money(netPayout), strong: true },
  ] : [];

  return (
    <div className="space-y-4 text-sm">
      <p className="text-neutral-600 dark:text-neutral-400">
        Set up the plan, set each player's cut (15% minimum), then copy the output as Markdown and paste it into Discord.
      </p>
      <div>
        <h3 className="mb-2 text-center text-xs font-semibold tracking-wide text-neutral-500">Heist</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Heist">
          {PLANNER_HEISTS.map((h) => {
            const upTo = h.heist
              ? (h.heist.primaryTargets?.length
                ? Math.max(...h.heist.primaryTargets.map((t) => t.hard ?? t.normal))
                : h.heist.take * Math.max(...Object.values(h.heist.difficulty).map((v) => v ?? 1)))
              : null;
            return (
              <button key={h.id} type="button" aria-pressed={h.id === heistId} onClick={() => pickHeist(h.id)}
                className={`min-h-[44px] rounded-xl border p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${h.id === heistId ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40' : 'border-neutral-200 dark:border-neutral-800'}`}>
                <span className="block font-semibold">{h.name}</span>
                <span className="mt-0.5 block text-xs text-neutral-500">
                  {h.players.length === 1 ? `${h.players[0]} player${h.players[0] > 1 ? 's' : ''}` : `${h.players[0]}-${h.players[h.players.length - 1]} players`}
                  {' · '}{upTo !== null ? `up to ${money(upTo)}` : 'payout not confirmed'}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mx-auto mt-3 max-w-3xl text-center text-xs text-neutral-500">
          {heist?.description ?? chosen.description}
        </p>
        {chosen.note && <p className="mx-auto mt-1 max-w-3xl text-center text-xs text-neutral-500">{chosen.note}</p>}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className={`${cardCls} space-y-4`}>
            {plan.approaches && approach && (
              <Pills label="Approach" value={approach.id} onChange={setApproachId}
                options={plan.approaches.map((a) => ({ id: a.id, label: a.name }))} />
            )}
            {heist?.primaryTargets && (
              <div>
                <Pills label={heist.id === 'diamond-casino' ? 'Vault contents' : 'Primary target'}
                  value={targetIdx} onChange={setTargetIdx}
                  options={heist.primaryTargets.map((t, i) => ({ id: i, label: t.name }))} />
                {target?.note && <p className="mt-1.5 text-xs text-neutral-500">{target.note}</p>}
              </div>
            )}
            {heist && (
              <Pills label="Difficulty" value={diff} onChange={setDifficulty}
                options={(Object.keys(DIFF_LABEL) as Diff[])
                  .filter((d) => heist.difficulty[d] !== undefined)
                  .map((d) => ({ id: d, label: DIFF_LABEL[d] }))} />
            )}
            {chosen.players.length > 1
              ? (
                <Pills label="Crew size" value={crew}
                  onChange={(n) => { setCrew(n); setCuts(evenSplit(n)); }}
                  options={chosen.players.map((n) => ({ id: n, label: `${n} player${n > 1 ? 's' : ''}` }))} />
              )
              : <p className="text-xs">Exactly {chosen.players[0]} players.</p>}
            {heist?.firstWeeklyMult && (
              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-neutral-200 px-3 py-2 dark:border-neutral-800">
                <input type="checkbox" checked={firstFinale} onChange={(e) => setFirstFinale(e.target.checked)}
                  className="h-5 w-5 accent-blue-600" />
                <span>
                  <span className="block font-medium">Host's first finale this week</span>
                  <span className="block text-xs text-neutral-500">
                    Pays × {heist.firstWeeklyMult} if the host hasn't finished it since the Thursday reset
                  </span>
                </span>
              </label>
            )}
            {heist?.supportCrewPct && (
              <div>
                <label htmlFor="hp-crew-cut" className={labelCls}>Gunman + driver + hacker cut</label>
                <div className="flex items-center gap-2">
                  <input id="hp-crew-cut" type="number" min={heist.supportCrewPct.min} max={heist.supportCrewPct.max}
                    step={1} value={supportPct}
                    onChange={(e) => setSupportPct(Math.min(heist.supportCrewPct!.max,
                      Math.max(heist.supportCrewPct!.min, Number(e.target.value) || heist.supportCrewPct!.min)))}
                    className="input-field w-28" />
                  <span className="text-neutral-500">%</span>
                </div>
                <p className="mt-1 text-xs text-neutral-500">Cheapest crew 13%; Avi Schwartzman alone is 10%. Lester takes another 5%.</p>
              </div>
            )}
          </div>

          {heist ? (
            <div className={cardCls}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">Cuts</span>
                {crew > 1 && (
                  <span className="flex gap-3 text-xs font-semibold">
                    <button type="button" className="min-h-[44px] text-blue-600 dark:text-blue-400"
                      onClick={() => setCuts(evenSplit(crew))}>Even split</button>
                    <button type="button" className="min-h-[44px] text-blue-600 dark:text-blue-400"
                      onClick={() => setCuts(Array.from({ length: crew }, (_, i) => (i === 0 ? 100 - 15 * (crew - 1) : 15)))}>
                      Crew at 15%
                    </button>
                  </span>
                )}
              </div>
              <div className="space-y-3">
                {Array.from({ length: crew }, (_, i) => (
                  <div key={i} className="grid items-center gap-x-3 gap-y-1.5 sm:grid-cols-[minmax(0,9rem)_minmax(0,7rem)_minmax(0,1fr)_2.75rem]">
                    {plan.roles ? (
                      <select value={roles[i] ?? ''} aria-label={`Player ${i + 1} role`} className="input-field min-h-[44px]"
                        onChange={(e) => setRoles((all) => { const next = [...all]; next[i] = e.target.value; return next; })}>
                        {Array.from(new Set(plan.roles)).map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    ) : (
                      <div className="truncate text-xs">{i === 0 ? 'Host' : `Player ${i + 1}`}</div>
                    )}
                    <input value={names[i] ?? ''} placeholder={i === 0 ? 'Host name' : `Player ${i + 1}`}
                      aria-label={`Player ${i + 1} name`} className="input-field min-h-[44px]"
                      onChange={(e) => setNames((all) => all.map((n, j) => (j === i ? e.target.value.slice(0, 24) : n)))} />
                    {crew > 1 ? (
                      <input type="range" min={15} max={maxCut} step={5} value={activeCuts[i]}
                        aria-label={`Player ${i + 1} cut`} className="w-full min-w-0 accent-blue-600"
                        onChange={(e) => setCuts((all) => {
                          const next = Array.from({ length: crew }, (_, j) => all[j] ?? 15);
                          next[i] = Number(e.target.value);
                          return next;
                        })} />
                    ) : (
                      <div className="text-xs text-neutral-500">Solo: you keep it all</div>
                    )}
                    <div className="text-right font-mono text-xs">{activeCuts[i]}%</div>
                  </div>
                ))}
              </div>
              <p className={`mt-3 text-xs ${cutsTotal === 100 ? 'text-neutral-500' : 'font-medium text-amber-700 dark:text-amber-300'}`}>
                {cutsTotal === 100
                  ? `Cuts add up to 100%. Everyone gets at least 15%${plan.roles ? "; pick each player's role from the list" : ''}. Names are optional and go into the plan.`
                  : `Cuts add up to ${cutsTotal}%. Make them add up to 100% before you start.`}
              </p>
            </div>
          ) : (
            <div className={cardCls}>
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                The Kortz Center Heist sets everyone's cut automatically, so there's nothing to split here.
                Use the plan to share the preps with your crew.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className={cardCls}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{heist ? 'Net payout' : 'Heist plan'}</span>
              <span className="flex flex-wrap items-center gap-2">
                <CopyButton text={planMarkdown} label="Copy plan as Markdown" />
                <button type="button" className="btn-secondary min-h-[44px] text-xs"
                  onClick={() => downloadText(`${chosen.id}-plan.md`, planMarkdown(), 'text/markdown')}>
                  Download .md
                </button>
              </span>
            </div>
            {heist && (
              <>
                <div className={`mt-3 font-mono text-4xl font-bold ${netPayout < 0 ? 'text-rose-500' : ''}`}>
                  {money(netPayout)}
                </div>
                <div className="mt-3 space-y-1 text-xs">
                  {breakdown.map((row, i) => (
                    <div key={i} className={`flex items-start justify-between gap-4 py-1.5 ${row.strong ? 'border-t border-neutral-200 font-semibold dark:border-neutral-800' : ''} ${row.muted ? 'text-neutral-400' : ''}`}>
                      <span className="flex min-w-0 gap-2">
                        <span className="w-3 shrink-0 text-center font-mono text-neutral-400">{row.op ?? ''}</span>
                        <span>{row.label}{row.note && <span className="block text-neutral-500">{row.note}</span>}</span>
                      </span>
                      <span className="shrink-0 font-mono">{row.value}</span>
                    </div>
                  ))}
                </div>
                <ul className="mt-3 space-y-1 border-t border-neutral-100 pt-3 text-xs dark:border-neutral-900">
                  {players.map((p, i) => (
                    <li key={i} className="flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate">{p.role}{p.player ? ` (${p.player})` : ''} · {p.pct}%</span>
                      <span className="shrink-0 font-mono">{money(p.share)}{i === 0 && setup > 0 ? ` · net ${money(p.net)}` : ''}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <div className={cardCls}>
            <div className="font-medium">The plan</div>
            <dl className="mt-3 space-y-3 text-xs">
              <div><dt className="mb-1 font-medium text-neutral-500">Start</dt><dd>{plan.hub}</dd></div>
              <div><dt className="mb-1 font-medium text-neutral-500">Setups</dt><dd>{plan.setups.join(' · ')}</dd></div>
              {(plan.required || approach) && (
                <div>
                  <dt className="mb-1 font-medium text-neutral-500">
                    Required preps{approach ? ` (${approach.name})` : ''}
                  </dt>
                  <dd>
                    <ul className="space-y-0.5">
                      {[...(plan.required ?? []), ...(approach?.required ?? [])].map((p) => (
                        <li key={p} className="flex gap-2"><span className="text-neutral-400">•</span><span>{p}</span></li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
              {optionalPreps.length > 0 && (
                <div><dt className="mb-1 font-medium text-neutral-500">Optional</dt>
                  <dd className="text-neutral-500">{optionalPreps.join(' · ')}</dd></div>
              )}
              <div><dt className="mb-1 font-medium text-neutral-500">Finale</dt><dd>{plan.finale}</dd></div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Mission planner ---------------- */

interface Activity { id: string; name: string; pay: number; minutes: number; maxRuns: number; note: string }
const ACTIVITIES: Activity[] = [
  { id: 'nightclub', name: 'Nightclub warehouse sale', pay: 908500, minutes: 30, maxRuns: 1, note: "About 20 h of goods from 5 technicians, after Tony's cut" },
  { id: 'bunker', name: 'Bunker stock sale', pay: 1050000, minutes: 25, maxRuns: 1, note: 'Full upgraded stock sold in Los Santos' },
  { id: 'cayo', name: 'Cayo Perico Heist', pay: 669000, minutes: 75, maxRuns: 1, note: 'About: Tequila and a bag of cocaine, after the 12% fees; 2h 24m solo cooldown' },
  { id: 'coke', name: 'Cocaine Lockup sale', pay: 525000, minutes: 20, maxRuns: 1, note: 'Full upgraded stock sold in the other region' },
  { id: 'farm-raid', name: "Cluckin' Bell Farm Raid", pay: 400000, minutes: 90, maxRuns: 1, note: 'Finale pay for the host; $600,000 the first time each week' },
  { id: 'acid', name: 'Acid Lab sale', pay: 351840, minutes: 15, maxRuns: 1, note: 'Full upgraded stock, product named' },
  { id: 'security', name: 'Agency Security Contract', pay: 50000, minutes: 20, maxRuns: 4, note: 'Pays $31,000-$70,000 by difficulty' },
  { id: 'payphone', name: 'Payphone Hit', pay: 45000, minutes: 10, maxRuns: 4, note: 'With the assassination bonus; 10 min cooldown' },
];
interface SessionPlan { date: string; target: number; hours: number; runs: Record<string, number>; done: string[] }
const DEFAULT_SESSION: SessionPlan = {
  date: '', target: 3000000, hours: 3,
  runs: { nightclub: 1, bunker: 1, cayo: 1, coke: 1, payphone: 2 }, done: [],
};
const isSession = (v: unknown): v is SessionPlan =>
  !!v && typeof v === 'object' && typeof (v as SessionPlan).target === 'number'
  && typeof (v as SessionPlan).hours === 'number' && !!(v as SessionPlan).runs
  && typeof (v as SessionPlan).runs === 'object' && Array.isArray((v as SessionPlan).done);

function MissionPlanner() {
  const [session, setSession] = useStored<SessionPlan>('zeropdf-gta-mission-planner.session', DEFAULT_SESSION, isSession);
  const today = localToday();
  const done = session.date === today ? session.done : [];
  const update = (patch: Partial<SessionPlan>) =>
    setSession((s) => ({ ...s, done: s.date === today ? s.done : [], ...patch, date: today }));

  const steps = useMemo(() => {
    const list: { key: string; activity: Activity; n: number; of: number }[] = [];
    for (const activity of ACTIVITIES) {
      const runs = Math.min(activity.maxRuns, session.runs[activity.id] ?? 0);
      for (let n = 1; n <= runs; n++) list.push({ key: `${activity.id}-${n}`, activity, n, of: runs });
    }
    return list.sort((a, b) => b.activity.pay / b.activity.minutes - a.activity.pay / a.activity.minutes);
  }, [session.runs]);
  const budgetMins = 60 * session.hours;
  const ordered = steps.reduce<{ key: string; activity: Activity; n: number; of: number; cum: number; mins: number; overTime: boolean }[]>(
    (acc, step) => {
      const prev = acc[acc.length - 1];
      const cum = (prev?.cum ?? 0) + step.activity.pay;
      const mins = (prev?.mins ?? 0) + step.activity.minutes;
      acc.push({ ...step, cum, mins, overTime: mins > budgetMins });
      return acc;
    }, []);
  const targetStep = ordered.findIndex((s) => s.cum >= session.target);
  const planned = ordered.length ? ordered[ordered.length - 1].cum : 0;
  const plannedMins = ordered.length ? ordered[ordered.length - 1].mins : 0;
  const inTime = ordered.filter((s) => !s.overTime);
  const inTimePay = inTime.length ? inTime[inTime.length - 1].cum : 0;
  const earned = ordered.filter((s) => done.includes(s.key)).reduce((sum, s) => sum + s.activity.pay, 0);
  const progress = session.target > 0 ? Math.min(100, (earned / session.target) * 100) : 0;

  const sessionMarkdown = () => [
    `# Tonight: ${money(session.target)} in ${session.hours}h (GTA Online)`, '',
    ...ordered.map((s, i) => `${i + 1}. [${done.includes(s.key) ? 'x' : ' '}] ${s.activity.name}${s.of > 1 ? ` (${s.n}/${s.of})` : ''}: ${money(s.activity.pay)}, ${s.activity.minutes} min (total ${money(s.cum)})`),
    '',
    `Planned: ${money(planned)} in ${duration(plannedMins)}${targetStep >= 0 ? ` · target reached at step ${targetStep + 1}` : ' · below target'}`,
  ].join('\n');

  return (
    <div className="space-y-6 text-sm">
      <div>
        <h3 className="mb-3 text-center text-xs font-semibold tracking-wide text-neutral-500">Tonight's session</h3>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <div className={cardCls}>
              <div className="mb-3 font-medium">Set your target</div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="mp-target" className={labelCls}>GTA$ tonight</label>
                  <input id="mp-target" type="number" min={0} max={1e9} step={250000} value={session.target}
                    onChange={(e) => update({ target: Math.max(0, Number(e.target.value) || 0) })}
                    className="input-field w-full" />
                </div>
                <div>
                  <label htmlFor="mp-hours" className={labelCls}>Hours to play</label>
                  <input id="mp-hours" type="number" min={0.5} max={16} step={0.5} value={session.hours}
                    onChange={(e) => update({ hours: Math.min(16, Math.max(0.5, Number(e.target.value) || 0.5)) })}
                    className="input-field w-full" />
                </div>
              </div>
            </div>
            <div className={cardCls}>
              <div className="mb-2 flex items-center justify-between">
                <span className="font-medium">Select activities</span>
                <button type="button" className="min-h-[44px] text-xs font-semibold text-blue-600 dark:text-blue-400"
                  onClick={() => update({ runs: DEFAULT_SESSION.runs, done: [] })}>Reset</button>
              </div>
              <ul className="divide-y divide-neutral-100 dark:divide-neutral-900">
                {ACTIVITIES.map((activity) => {
                  const runs = Math.min(activity.maxRuns, session.runs[activity.id] ?? 0);
                  return (
                    <li key={activity.id} className="flex items-center gap-3 py-2">
                      <div className="min-w-0 flex-1">
                        <div className="truncate">{activity.name}</div>
                        <div className="truncate font-mono text-xs text-neutral-500">
                          {money(activity.pay)} · {activity.minutes} min · {money((activity.pay / activity.minutes) * 60)}/hr
                        </div>
                      </div>
                      <span className="flex items-center gap-1">
                        <button type="button" aria-label={`Fewer ${activity.name} runs`} disabled={runs <= 0}
                          className="btn-secondary min-h-[44px] min-w-[44px] text-xs disabled:opacity-40"
                          onClick={() => update({ runs: { ...session.runs, [activity.id]: Math.max(0, runs - 1) } })}>−</button>
                        <span className="min-w-[2.25rem] text-center font-mono font-semibold" aria-label={`${activity.name} runs`}>{runs}</span>
                        <button type="button" aria-label={`More ${activity.name} runs`} disabled={runs >= activity.maxRuns}
                          className="btn-secondary min-h-[44px] min-w-[44px] text-xs disabled:opacity-40"
                          onClick={() => update({ runs: { ...session.runs, [activity.id]: Math.min(activity.maxRuns, runs + 1) } })}>+</button>
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-xs text-neutral-500">
                GTA Online solo pay for repeat runs at current values; minutes are rough estimates.
                Business sales only count when the stock is ready.
              </p>
            </div>
          </div>

          <div className={cardCls}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">Most efficient play order</span>
              <span className="flex flex-wrap items-center gap-2">
                <CopyButton text={sessionMarkdown} label="Copy session plan" />
                <button type="button" className="btn-secondary min-h-[44px] text-xs"
                  onClick={() => downloadText('tonights-session.md', sessionMarkdown(), 'text/markdown')}>
                  Download .md
                </button>
              </span>
            </div>
            <div className="mt-4 flex items-end justify-between gap-3">
              <div>
                <div className="text-xs text-neutral-500">Earned so far</div>
                <div className="font-mono text-3xl font-bold">{money(earned)}</div>
              </div>
              <div className="text-right font-mono text-xs text-neutral-500">of {money(session.target)}</div>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-900" role="progressbar"
              aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label="Tonight's target progress">
              <div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${progress}%` }} />
            </div>
            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
              <Stat label="Planned" value={money(planned)} sub={duration(plannedMins)} />
              <Stat label={`In ${session.hours} hrs`} value={money(inTimePay)}
                sub={inTimePay >= session.target ? 'target reached' : `${money(session.target - inTimePay)} short`} />
              <Stat label="Rate" value={`${money(plannedMins ? (planned / plannedMins) * 60 : 0)}/hr`} sub="planned average" />
            </div>
            <ol className="mt-4 border-t border-neutral-100 dark:border-neutral-900">
              {ordered.length === 0 && (
                <li className="py-8 text-center text-xs text-neutral-500">Add runs on the left to build tonight's order.</li>
              )}
              {ordered.map((step, i) => {
                const ticked = done.includes(step.key);
                return (
                  <li key={step.key} className={`border-b border-neutral-100 last:border-b-0 dark:border-neutral-900 ${step.overTime ? 'opacity-50' : ''}`}>
                    <label className="flex min-h-[44px] cursor-pointer items-center gap-3 py-2.5">
                      <input type="checkbox" checked={ticked} className="h-5 w-5 shrink-0 accent-blue-600"
                        onChange={() => update({
                          done: ticked ? done.filter((k) => k !== step.key) : [...done, step.key],
                        })} />
                      <span className="w-5 shrink-0 font-mono text-xs text-neutral-400">{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate ${ticked ? 'text-neutral-400 line-through' : ''}`}>
                          {step.activity.name}{step.of > 1 ? ` (${step.n}/${step.of})` : ''}
                        </span>
                        <span className="block truncate font-mono text-xs text-neutral-500">
                          {step.activity.minutes} min · {step.activity.note}{step.overTime ? ' · past your hours' : ''}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block font-mono text-xs">{money(step.activity.pay)}</span>
                        <span className={`block font-mono text-xs ${i === targetStep ? 'font-semibold text-blue-600 dark:text-blue-400' : 'text-neutral-500'}`}>
                          {money(step.cum)}{i === targetStep ? ' · target' : ''}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ol>
            <p className="mt-3 text-xs text-neutral-500">Ticks are saved in this browser for today.</p>
          </div>
        </div>
      </div>
      <div>
        <h3 className="mb-3 text-center text-xs font-semibold tracking-wide text-neutral-500">Plan a heist</h3>
        <HeistPlanner />
      </div>
    </div>
  );
}

/* ---------------- Outfit creator ---------------- */

type Slot = 'top' | 'bottom' | 'shoes' | 'headwear' | 'glasses' | 'accessory';
const SLOT_LABEL: Record<Slot, string> = {
  top: 'Top', bottom: 'Bottom', shoes: 'Shoes', headwear: 'Headwear', glasses: 'Glasses', accessory: 'Accessory',
};
const SLOT_COLOR: Record<Slot, string> = {
  top: '#22d3ee', bottom: '#a78bfa', shoes: '#f59e0b', headwear: '#ec4899', glasses: '#10b981', accessory: '#f43f5e',
};
const SLOT_PED: Record<Slot, { kind: string; id: number; name: string }> = {
  top: { kind: 'Component', id: 11, name: 'Torso 2' },
  bottom: { kind: 'Component', id: 4, name: 'Legs' },
  shoes: { kind: 'Component', id: 6, name: 'Shoes' },
  headwear: { kind: 'Prop', id: 0, name: 'Hats' },
  glasses: { kind: 'Prop', id: 1, name: 'Glasses' },
  accessory: { kind: 'Component', id: 7, name: 'Accessories' },
};
const SLOTS = Object.keys(SLOT_LABEL) as Slot[];
interface OutfitItem { id: string; name: string; slot: Slot; color: string; brand: string }
const OUTFIT_ITEMS: OutfitItem[] = [
  { id: 't-1', name: 'Pastel Windbreaker', slot: 'top', color: '#f472b6', brand: 'Ponsonbys' },
  { id: 't-2', name: 'Vice Neon Tank', slot: 'top', color: '#22d3ee', brand: 'Sub Urban' },
  { id: 't-3', name: 'Leather Biker Jacket', slot: 'top', color: '#1f2937', brand: 'Heists' },
  { id: 't-4', name: 'Tactical Vest', slot: 'top', color: '#475569', brand: 'Discount Store' },
  { id: 't-5', name: 'Flannel Shirt', slot: 'top', color: '#b91c1c', brand: 'Binco' },
  { id: 't-6', name: 'Silk Blouse', slot: 'top', color: '#f5d0fe', brand: 'Ponsonbys' },
  { id: 't-7', name: 'Linen Henley', slot: 'top', color: '#e7e5e4', brand: 'Didier Sachs' },
  { id: 't-8', name: 'Graphic Tee', slot: 'top', color: '#0ea5e9', brand: 'Sub Urban' },
  { id: 't-9', name: 'Ballistic Hoodie', slot: 'top', color: '#111827', brand: 'Heists' },
  { id: 't-10', name: 'Track Top', slot: 'top', color: '#f59e0b', brand: 'Sprunk Athletics' },
  { id: 'b-1', name: 'Cargo Shorts', slot: 'bottom', color: '#6b7280', brand: 'Binco' },
  { id: 'b-2', name: 'Neon Joggers', slot: 'bottom', color: '#10b981', brand: 'Sub Urban' },
  { id: 'b-3', name: 'Tactical Pants', slot: 'bottom', color: '#1f2937', brand: 'Heists' },
  { id: 'b-4', name: 'Linen Slacks', slot: 'bottom', color: '#e7e5e4', brand: 'Didier Sachs' },
  { id: 'b-5', name: 'Pleated Skirt', slot: 'bottom', color: '#f9a8d4', brand: 'Ponsonbys' },
  { id: 'b-6', name: 'Torn Jeans', slot: 'bottom', color: '#2563eb', brand: 'Binco' },
  { id: 'b-7', name: 'Leather Pants', slot: 'bottom', color: '#0f172a', brand: 'Heists' },
  { id: 'b-8', name: 'Board Shorts', slot: 'bottom', color: '#f97316', brand: 'Sub Urban' },
  { id: 'b-9', name: 'Silk Trousers', slot: 'bottom', color: '#fde68a', brand: 'Ponsonbys' },
  { id: 'b-10', name: 'Track Pants', slot: 'bottom', color: '#dc2626', brand: 'Sprunk Athletics' },
  { id: 's-1', name: 'Chrome Sneakers', slot: 'shoes', color: '#e5e7eb', brand: 'Sprunk Athletics' },
  { id: 's-2', name: 'Combat Boots', slot: 'shoes', color: '#111827', brand: 'Heists' },
  { id: 's-3', name: 'Designer Loafers', slot: 'shoes', color: '#78350f', brand: 'Didier Sachs' },
  { id: 's-4', name: 'Neon Runners', slot: 'shoes', color: '#22d3ee', brand: 'Sub Urban' },
  { id: 's-5', name: 'Cowboy Boots', slot: 'shoes', color: '#a16207', brand: 'Binco' },
  { id: 's-6', name: 'Stiletto Heels', slot: 'shoes', color: '#be185d', brand: 'Ponsonbys' },
  { id: 's-7', name: 'Hiking Boots', slot: 'shoes', color: '#1f2937', brand: 'Binco' },
  { id: 's-8', name: 'Skate Shoes', slot: 'shoes', color: '#f59e0b', brand: 'Sub Urban' },
  { id: 's-9', name: 'Patent Oxfords', slot: 'shoes', color: '#0f172a', brand: 'Didier Sachs' },
  { id: 's-10', name: 'Flip-flops', slot: 'shoes', color: '#a7f3d0', brand: 'Binco' },
  { id: 'h-1', name: 'Bucket Hat', slot: 'headwear', color: '#a3e635', brand: 'Sub Urban' },
  { id: 'h-2', name: 'Tactical Helmet', slot: 'headwear', color: '#1f2937', brand: 'Heists' },
  { id: 'h-3', name: 'Snapback', slot: 'headwear', color: '#ef4444', brand: 'Sprunk Athletics' },
  { id: 'h-4', name: 'Fedora', slot: 'headwear', color: '#78350f', brand: 'Ponsonbys' },
  { id: 'h-5', name: 'Beanie', slot: 'headwear', color: '#374151', brand: 'Binco' },
  { id: 'h-6', name: 'Wide-brim Hat', slot: 'headwear', color: '#e7e5e4', brand: 'Didier Sachs' },
  { id: 'h-7', name: 'Motorcycle Helmet', slot: 'headwear', color: '#0ea5e9', brand: 'Heists' },
  { id: 'h-8', name: 'Beret', slot: 'headwear', color: '#7c2d12', brand: 'Ponsonbys' },
  { id: 'h-9', name: 'Durag', slot: 'headwear', color: '#7c3aed', brand: 'Sub Urban' },
  { id: 'h-10', name: 'Headband', slot: 'headwear', color: '#f472b6', brand: 'Sprunk Athletics' },
  { id: 'g-1', name: 'Aviators', slot: 'glasses', color: '#fbbf24', brand: 'Didier Sachs' },
  { id: 'g-2', name: 'Chrome Visor', slot: 'glasses', color: '#22d3ee', brand: 'Sub Urban' },
  { id: 'g-3', name: 'Neon Shades', slot: 'glasses', color: '#ec4899', brand: 'Sub Urban' },
  { id: 'g-4', name: 'Wayfarers', slot: 'glasses', color: '#111827', brand: 'Binco' },
  { id: 'g-5', name: 'Tactical Goggles', slot: 'glasses', color: '#1f2937', brand: 'Heists' },
  { id: 'g-6', name: 'Reading Glasses', slot: 'glasses', color: '#78350f', brand: 'Ponsonbys' },
  { id: 'g-7', name: 'Sport Wraps', slot: 'glasses', color: '#0ea5e9', brand: 'Sprunk Athletics' },
  { id: 'g-8', name: 'Cat-eye', slot: 'glasses', color: '#be185d', brand: 'Didier Sachs' },
  { id: 'g-9', name: 'VR Headset', slot: 'glasses', color: '#475569', brand: 'Heists' },
  { id: 'g-10', name: 'Monocle', slot: 'glasses', color: '#eab308', brand: 'Ponsonbys' },
  { id: 'a-1', name: 'Gold Chain', slot: 'accessory', color: '#fbbf24', brand: 'Ponsonbys' },
  { id: 'a-2', name: 'Leather Strap Watch', slot: 'accessory', color: '#78350f', brand: 'Didier Sachs' },
  { id: 'a-3', name: 'Chrome Bracelet', slot: 'accessory', color: '#e5e7eb', brand: 'Sub Urban' },
  { id: 'a-4', name: 'Tactical Gloves', slot: 'accessory', color: '#1f2937', brand: 'Heists' },
  { id: 'a-5', name: 'Diamond Earrings', slot: 'accessory', color: '#f9fafb', brand: 'Ponsonbys' },
  { id: 'a-6', name: 'Backpack', slot: 'accessory', color: '#065f46', brand: 'Binco' },
  { id: 'a-7', name: 'Utility Belt', slot: 'accessory', color: '#111827', brand: 'Heists' },
  { id: 'a-8', name: 'Pearl Necklace', slot: 'accessory', color: '#f5f5f4', brand: 'Didier Sachs' },
  { id: 'a-9', name: 'Neon Wristband', slot: 'accessory', color: '#22d3ee', brand: 'Sprunk Athletics' },
  { id: 'a-10', name: 'Face Mask', slot: 'accessory', color: '#0f172a', brand: 'Heists' },
];
const OUTFIT_COLORS = ['#f9fafb', '#111827', '#6b7280', '#b91c1c', '#f97316', '#facc15', '#16a34a', '#06b6d4', '#2563eb', '#7c3aed', '#ec4899', '#78350f'];
const OUTFIT_LOOKS: { label: string; items: Record<Slot, string> }[] = [
  { label: 'Vice Beach day', items: { top: 't-2', bottom: 'b-8', shoes: 's-10', headwear: 'h-1', glasses: 'g-3', accessory: 'a-9' } },
  { label: 'Heist crew', items: { top: 't-9', bottom: 'b-3', shoes: 's-2', headwear: 'h-5', glasses: 'g-5', accessory: 'a-4' } },
  { label: 'Vinewood night', items: { top: 't-6', bottom: 'b-9', shoes: 's-3', headwear: 'h-4', glasses: 'g-1', accessory: 'a-1' } },
  { label: 'Street', items: { top: 't-8', bottom: 'b-6', shoes: 's-8', headwear: 'h-3', glasses: 'g-4', accessory: 'a-6' } },
  { label: 'Biker', items: { top: 't-3', bottom: 'b-7', shoes: 's-2', headwear: 'h-7', glasses: 'g-4', accessory: 'a-4' } },
];
type Selection = Record<Slot, string | null>;
const EMPTY_SELECTION: Selection = { top: null, bottom: null, shoes: null, headwear: null, glasses: null, accessory: null };
interface SavedOutfit { id: string; name: string; items: Selection; colors?: Partial<Record<Slot, string>>; base?: string }
const isSavedOutfits = (v: unknown): v is SavedOutfit[] =>
  Array.isArray(v) && v.every((o) => o && typeof o.id === 'string' && typeof o.name === 'string' && o.items && typeof o.items === 'object');
const itemById = (id: string | null | undefined) => (id ? OUTFIT_ITEMS.find((i) => i.id === id) ?? null : null);

function OutfitPreview({ base, selected, colorOf }: {
  base: string; selected: Selection; colorOf: (slot: Slot) => string | null;
}) {
  const skin = 'rgba(148,163,184,0.35)';
  const outline = 'rgba(100,116,139,0.55)';
  const topColor = colorOf('top') ?? 'rgba(148,163,184,0.18)';
  const bottomColor = colorOf('bottom') ?? 'rgba(148,163,184,0.18)';
  const shoeColor = colorOf('shoes') ?? 'rgba(148,163,184,0.22)';
  const bottom = itemById(selected.bottom);
  const isShorts = !!bottom && /shorts/i.test(bottom.name);
  const isSkirt = !!bottom && /skirt/i.test(bottom.name);
  const headwear = itemById(selected.headwear);
  const accessory = itemById(selected.accessory);
  const isHelmet = !!headwear && /helmet/i.test(headwear.name);
  const legBottom = isShorts ? 152 : 214;
  const female = base === 'female';
  return (
    <svg viewBox="0 0 120 240" className="h-auto w-36" role="img" aria-label="Outfit preview">
      {accessory && /backpack/i.test(accessory.name) && (
        <rect x={40} y={60} width={40} height={44} rx={8} fill={colorOf('accessory') ?? accessory.color} opacity={0.7} />
      )}
      <rect x={44} y={116} width={14} height={98} rx={6} fill={skin} stroke={outline} />
      <rect x={62} y={116} width={14} height={98} rx={6} fill={skin} stroke={outline} />
      {!isSkirt && (
        <>
          <rect x={43} y={114} width={16} height={legBottom - 114} rx={6} fill={bottomColor} stroke={outline} />
          <rect x={61} y={114} width={16} height={legBottom - 114} rx={6} fill={bottomColor} stroke={outline} />
        </>
      )}
      {isSkirt && <path d="M42 112 L78 112 L86 160 L34 160 Z" fill={bottomColor} stroke={outline} />}
      <ellipse cx={50} cy={217} rx={10} ry={5} fill={shoeColor} stroke={outline} />
      <ellipse cx={70} cy={217} rx={10} ry={5} fill={shoeColor} stroke={outline} />
      <path d={female ? 'M41 62 L31 118' : 'M37 62 L27 120'} stroke={topColor} strokeWidth={10} strokeLinecap="round" />
      <path d={female ? 'M79 62 L89 118' : 'M83 62 L93 120'} stroke={topColor} strokeWidth={10} strokeLinecap="round" />
      <circle cx={female ? 31 : 27} cy={female ? 122 : 124} r={5}
        fill={accessory && /glove/i.test(accessory.name) ? colorOf('accessory') ?? accessory.color : skin} />
      <circle cx={female ? 89 : 93} cy={female ? 122 : 124} r={5}
        fill={accessory && /glove/i.test(accessory.name) ? colorOf('accessory') ?? accessory.color : skin} />
      <path d={female ? 'M42 58 Q60 52 78 58 L82 86 Q76 100 78 118 L42 118 Q44 100 38 86 Z' : 'M36 58 Q60 50 84 58 L80 118 L40 118 Z'}
        fill={topColor} stroke={outline} />
      <rect x={55} y={44} width={10} height={12} rx={3} fill={skin} />
      <circle cx={60} cy={30} r={15} fill={skin} stroke={outline} />
      {accessory && /chain|necklace/i.test(accessory.name) && (
        <path d="M50 58 Q60 74 70 58" fill="none" stroke={colorOf('accessory') ?? accessory.color} strokeWidth={2.5} />
      )}
      {accessory && /belt/i.test(accessory.name) && (
        <rect x={40} y={110} width={40} height={6} rx={2} fill={colorOf('accessory') ?? accessory.color} />
      )}
      {accessory && /watch|bracelet|wristband/i.test(accessory.name) && (
        <rect x={female ? 85 : 89} y={108} width={9} height={5} rx={2} fill={colorOf('accessory') ?? accessory.color} />
      )}
      {accessory && /earring/i.test(accessory.name) && (
        <>
          <circle cx={45} cy={33} r={2} fill={colorOf('accessory') ?? accessory.color} />
          <circle cx={75} cy={33} r={2} fill={colorOf('accessory') ?? accessory.color} />
        </>
      )}
      {accessory && /mask/i.test(accessory.name) && (
        <rect x={48} y={32} width={24} height={10} rx={4} fill={colorOf('accessory') ?? accessory.color} />
      )}
      {selected.glasses && <rect x={47} y={25} width={26} height={6} rx={2.5} fill={colorOf('glasses') ?? '#888'} />}
      {headwear && (isHelmet ? (
        <path d="M44 32 Q44 12 60 12 Q76 12 76 32 L76 36 L44 36 Z" fill={colorOf('headwear') ?? headwear.color} stroke={outline} />
      ) : /brim|fedora/i.test(headwear.name) ? (
        <>
          <ellipse cx={60} cy={19} rx={24} ry={4} fill={colorOf('headwear') ?? headwear.color} />
          <path d="M48 19 Q49 6 60 6 Q71 6 72 19 Z" fill={colorOf('headwear') ?? headwear.color} />
        </>
      ) : /band|durag/i.test(headwear.name) ? (
        <rect x={45} y={18} width={30} height={6} rx={3} fill={colorOf('headwear') ?? headwear.color} />
      ) : (
        <path d="M45 24 Q45 10 60 10 Q75 10 75 24 Z" fill={colorOf('headwear') ?? headwear.color} />
      ))}
    </svg>
  );
}

function OutfitCreator() {
  const [selected, setSelected] = useState<Selection>({ ...EMPTY_SELECTION });
  const [colors, setColors] = useState<Partial<Record<Slot, string>>>({});
  const [base, setBase] = useState('male');
  const [saved, setSaved] = useStored<SavedOutfit[]>('zeropdf-gta-outfit.saved', [], isSavedOutfits);
  const [outfitName, setOutfitName] = useState('Vice Pointe Fit');
  const [savedMsg, setSavedMsg] = useState('');

  const colorOf = (slot: Slot) => colors[slot] ?? itemById(selected[slot])?.color ?? null;
  const chosenItems = SLOTS.map((slot) => itemById(selected[slot])).filter((i): i is OutfitItem => !!i);
  const pick = (slot: Slot, id: string) => {
    setSelected((s) => ({ ...s, [slot]: s[slot] === id ? null : id }));
    setColors((c) => { const next = { ...c }; delete next[slot]; return next; });
  };
  const applyLook = (items: Record<Slot, string>, label?: string) => {
    setSelected({ ...items });
    setColors({});
    if (label) setOutfitName(label);
  };
  const outfitMarkdown = () => [
    `# ${outfitName}`, '',
    ...chosenItems.map((item) => {
      const ped = SLOT_PED[item.slot];
      return `- **${SLOT_LABEL[item.slot]}**: ${item.name} (${item.brand}) · ${colorOf(item.slot)} · ${ped.kind} ${ped.id}`;
    }),
  ].join('\n');

  return (
    <div className="space-y-4 text-sm">
      <p className="text-neutral-600 dark:text-neutral-400">
        {OUTFIT_ITEMS.length} items in 6 slots. Save to your browser and access anytime. Paste into Discord.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Pills label="Base model" value={base} onChange={setBase}
          options={[{ id: 'male', label: 'Male' }, { id: 'female', label: 'Female' }]} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-medium text-neutral-500">Start from</span>
        {OUTFIT_LOOKS.map((look) => (
          <button key={look.label} type="button" onClick={() => applyLook(look.items, look.label)}
            className="min-h-[44px] rounded-full border border-neutral-200 px-4 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-neutral-800">
            {look.label}
          </button>
        ))}
        <button type="button"
          onClick={() => applyLook(Object.fromEntries(SLOTS.map((slot) => {
            const pool = OUTFIT_ITEMS.filter((i) => i.slot === slot);
            return [slot, pool[Math.floor(Math.random() * pool.length)].id];
          })) as Record<Slot, string>)}
          className="min-h-[44px] rounded-full border border-neutral-200 px-4 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-neutral-800">
          Shuffle
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          {SLOTS.map((slot) => {
            const items = OUTFIT_ITEMS.filter((i) => i.slot === slot);
            const current = itemById(selected[slot]);
            return (
              <section key={slot} className={cardCls}>
                <div className="mb-2.5 flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: SLOT_COLOR[slot] }} />
                  <h3 className="text-xs font-semibold">{SLOT_LABEL[slot]}</h3>
                  <span className="font-mono text-xs text-neutral-400">{SLOT_PED[slot].kind} {SLOT_PED[slot].id}</span>
                  {current && (
                    <button type="button" onClick={() => pick(slot, current.id)}
                      className="ml-auto min-h-[44px] text-xs text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-100">
                      Clear {current.name}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {items.map((item) => {
                    const active = selected[slot] === item.id;
                    return (
                      <button key={item.id} type="button" aria-pressed={active} onClick={() => pick(slot, item.id)}
                        className={`min-h-[44px] rounded-lg border p-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${active ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40' : 'border-neutral-200 dark:border-neutral-800'}`}>
                        <span className="mb-1 block h-5 rounded border border-neutral-200 dark:border-neutral-700"
                          style={{ background: active ? colorOf(slot) ?? item.color : item.color }} />
                        <span className="block truncate text-xs font-medium">{item.name}</span>
                        <span className="block truncate text-xs text-neutral-500">{item.brand}</span>
                      </button>
                    );
                  })}
                </div>
                {current && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5" role="group" aria-label={`${SLOT_LABEL[slot]} colour`}>
                    <span className="mr-1 text-xs text-neutral-500">Colour</span>
                    {[current.color, ...OUTFIT_COLORS.filter((c) => c !== current.color)].map((color, i) => {
                      const active = (colors[slot] ?? current.color) === color;
                      return (
                        <button key={color} type="button" aria-pressed={active}
                          aria-label={i === 0 ? 'Original colour' : `Colour ${color}`} title={i === 0 ? 'Original' : color}
                          onClick={() => setColors((c) => {
                            const next = { ...c };
                            if (i === 0) delete next[slot]; else next[slot] = color;
                            return next;
                          })}
                          className={`h-11 w-11 rounded-full border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${active ? 'ring-2 ring-blue-500' : ''}`}
                          style={{ background: color }} />
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        <div className="space-y-4">
          <div className={cardCls}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{outfitName || 'Outfit'}</span>
              <span className="flex flex-wrap items-center gap-2">
                <CopyButton text={outfitMarkdown} label="Copy as Markdown" />
                <button type="button" className="btn-secondary min-h-[44px] text-xs"
                  onClick={() => downloadText(
                    `${(outfitName || 'outfit').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`,
                    JSON.stringify({
                      name: outfitName, base,
                      slots: chosenItems.map((item) => ({
                        slot: SLOT_LABEL[item.slot], type: SLOT_PED[item.slot].kind.toLowerCase(),
                        id: SLOT_PED[item.slot].id, item: item.name, brand: item.brand, color: colorOf(item.slot),
                      })),
                    }, null, 2), 'application/json')}>
                  Download .json
                </button>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input value={outfitName} aria-label="Outfit name" className="input-field min-h-[44px] flex-1"
                onChange={(e) => setOutfitName(e.target.value.slice(0, 40))} />
              <button type="button" className="btn-primary min-h-[44px] text-xs" onClick={() => {
                const name = outfitName.trim() || `Outfit ${saved.length + 1}`;
                setSaved((all) => [...all, { id: newId(), name, items: { ...selected }, colors: { ...colors }, base }]);
                setSavedMsg(`Saved ${name}.`);
                window.setTimeout(() => setSavedMsg(''), 2500);
              }}>Save</button>
            </div>
            {savedMsg && <p className="mt-2 text-xs text-emerald-600 dark:text-emerald-400" role="status">{savedMsg}</p>}
            <div className="mt-4 grid grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] items-center gap-4">
              <div className="flex justify-center rounded-xl bg-neutral-50 p-2 dark:bg-neutral-900/60">
                <OutfitPreview base={base} selected={selected} colorOf={colorOf} />
              </div>
              <div className="min-w-0 space-y-1.5">
                {SLOTS.map((slot) => {
                  const item = itemById(selected[slot]);
                  return (
                    <div key={slot} className="flex items-center justify-between gap-2 border-b border-neutral-100 py-1.5 text-xs last:border-b-0 dark:border-neutral-900">
                      <span className="shrink-0 font-semibold" style={{ color: SLOT_COLOR[slot] }}>{SLOT_LABEL[slot]}</span>
                      <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-right">
                        {item && (
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-neutral-300"
                            style={{ background: colorOf(slot) ?? item.color }} />
                        )}
                        <span className="truncate">{item ? `${item.name} · ${item.brand}` : '—'}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="mt-3 text-xs text-neutral-500">
              Component and prop numbers are the GTA clothing slots (Component 11 is the top, Prop 0 the hat).
              The .json export lists them with each item and colour.
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
            <div className="border-b border-neutral-200 px-4 py-2 text-xs font-medium dark:border-neutral-800">
              Saved outfits ({saved.length})
            </div>
            <div className="max-h-64 overflow-y-auto">
              {saved.length === 0 && (
                <p className="px-4 py-6 text-center text-xs text-neutral-500">Nothing here yet - save your current build above.</p>
              )}
              {saved.map((outfit) => (
                <div key={outfit.id} className="flex items-center gap-2 border-b border-neutral-100 px-4 py-2 last:border-b-0 dark:border-neutral-900">
                  <span className="flex shrink-0 -space-x-1">
                    {SLOTS.slice(0, 3).map((slot) => {
                      const item = itemById(outfit.items[slot]);
                      return item ? (
                        <span key={slot} className="h-3 w-3 rounded-full border border-black/40"
                          style={{ background: outfit.colors?.[slot] ?? item.color }} />
                      ) : null;
                    })}
                  </span>
                  <button type="button" className="min-h-[44px] flex-1 truncate text-left"
                    onClick={() => {
                      setSelected({ ...EMPTY_SELECTION, ...outfit.items });
                      setColors(outfit.colors ?? {});
                      if (outfit.base) setBase(outfit.base);
                      setOutfitName(outfit.name);
                    }}>
                    {outfit.name}
                  </button>
                  <button type="button" aria-label={`Delete ${outfit.name}`} className="btn-secondary min-h-[44px] text-xs"
                    onClick={() => setSaved((all) => all.filter((o) => o.id !== outfit.id))}>
                    Delete
                  </button>
                </div>
              ))}
            </div>
            <p className="border-t border-neutral-100 px-4 py-2 text-xs text-neutral-500 dark:border-neutral-900">
              Saved in this browser only.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Player stat tracker ---------------- */

const SESSION_TYPES: Record<string, string> = {
  freeroam: 'Freeroam', heist: 'Heist', adversary: 'Adversary Mode', survival: 'Survival',
  business: 'Business Grind', cayo: 'Cayo Perico', stunt: 'Stunt Race', other: 'Other',
};
const SESSION_TYPE_IDS = Object.keys(SESSION_TYPES);
interface StatSession {
  id: string; startedAt: string; label: string; type: string;
  minutes: number; kills: number; deaths: number;
  moneyEarned: number; moneySpent: number; xpGained: number;
}
const isStatSession = (v: unknown): v is StatSession =>
  !!v && typeof v === 'object' && typeof (v as StatSession).id === 'string'
  && typeof (v as StatSession).startedAt === 'string' && typeof (v as StatSession).label === 'string'
  && SESSION_TYPE_IDS.includes((v as StatSession).type)
  && (['minutes', 'kills', 'deaths', 'moneyEarned', 'moneySpent', 'xpGained'] as const)
    .every((k) => typeof (v as StatSession)[k] === 'number');
const isStatSessions = (v: unknown): v is StatSession[] => Array.isArray(v) && v.every(isStatSession);
const sessionNet = (s: StatSession) => s.moneyEarned - s.moneySpent;
const kdRatio = (kills: number, deaths: number) => (deaths > 0 ? kills / deaths : kills);
const playtime = (mins: number) => {
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60); const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

function StatTracker() {
  const [sessions, setSessions] = useStored<StatSession[]>('zeropdf-gta-stat-sessions', [], isStatSessions);
  const [form, setForm] = useState({
    label: 'Evening grind', minutes: '90', kills: '12', deaths: '3',
    moneyEarned: '850000', moneySpent: '120000', xpGained: '18500', type: 'cayo',
  });
  const [date, setDate] = useState('');
  const [msg, setMsg] = useState('');
  const [logged, setLogged] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  const numField = (raw: string) => parseAmount(raw) ?? 0;
  const totals = useMemo(() => {
    const sum = (pick: (s: StatSession) => number) => sessions.reduce((acc, s) => acc + pick(s), 0);
    const totalMinutes = sum((s) => s.minutes);
    const totalKills = sum((s) => s.kills);
    const totalDeaths = sum((s) => s.deaths);
    const netProfit = sum(sessionNet);
    const totalXp = sum((s) => s.xpGained);
    return {
      totalMinutes, totalKills, totalDeaths, netProfit, totalXp,
      kd: kdRatio(totalKills, totalDeaths),
      perHour: totalMinutes > 0 ? (netProfit / totalMinutes) * 60 : 0,
      xpPerHour: totalMinutes > 0 ? (totalXp / totalMinutes) * 60 : 0,
      best: sessions.length ? sessions.reduce((a, b) => (sessionNet(b) > sessionNet(a) ? b : a)) : null,
      bestKd: sessions.length
        ? sessions.reduce((a, b) => (kdRatio(b.kills, b.deaths) > kdRatio(a.kills, a.deaths) ? b : a)) : null,
    };
  }, [sessions]);

  const byType = useMemo(() => {
    const map = new Map<string, { count: number; minutes: number; net: number; kills: number; deaths: number }>();
    for (const s of sessions) {
      const entry = map.get(s.type) ?? { count: 0, minutes: 0, net: 0, kills: 0, deaths: 0 };
      entry.count++; entry.minutes += s.minutes; entry.net += sessionNet(s);
      entry.kills += s.kills; entry.deaths += s.deaths;
      map.set(s.type, entry);
    }
    return [...map.entries()]
      .map(([type, e]) => ({ type, ...e, perHour: e.minutes > 0 ? (e.net / e.minutes) * 60 : 0 }))
      .sort((a, b) => b.perHour - a.perHour);
  }, [sessions]);

  const last14 = useMemo(() => {
    const days: { date: string; label: string; net: number; count: number }[] = [];
    for (let back = 13; back >= 0; back--) {
      const d = new Date();
      d.setDate(d.getDate() - back);
      const key = localToday(d);
      const daySessions = sessions.filter((s) => localToday(new Date(s.startedAt)) === key);
      days.push({
        date: key,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        net: daySessions.reduce((sum, s) => sum + sessionNet(s), 0),
        count: daySessions.length,
      });
    }
    return days;
  }, [sessions]);
  const maxAbsNet = Math.max(1, ...last14.map((d) => Math.abs(d.net)));
  const hasNegative = last14.some((d) => d.net < 0);

  const formNet = numField(form.moneyEarned) - numField(form.moneySpent);
  const formMinutes = numField(form.minutes);

  const logSession = () => {
    const today = localToday();
    const startedAt = date && date !== today
      ? new Date(`${date}T12:00:00`).toISOString() : new Date().toISOString();
    const session: StatSession = {
      id: newId(), startedAt, label: form.label.trim() || 'Session', type: form.type,
      minutes: formMinutes, kills: numField(form.kills), deaths: numField(form.deaths),
      moneyEarned: numField(form.moneyEarned), moneySpent: numField(form.moneySpent),
      xpGained: numField(form.xpGained),
    };
    setSessions((all) => [session, ...all].sort((a, b) => b.startedAt.localeCompare(a.startedAt)));
    setLogged(true);
    window.setTimeout(() => setLogged(false), 1500);
  };

  const importFile = async (file: File) => {
    const text = await file.text();
    let imported: StatSession[] = [];
    try {
      if (/\.json$/i.test(file.name) || text.trim().startsWith('[')) {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) imported = parsed.filter(isStatSession);
      } else {
        const [header, ...rows] = parseCsv(text);
        const col = (name: string) => header.findIndex((h) => h.trim().toLowerCase() === name);
        const idx = {
          started: col('started'), label: col('label'), type: col('type'), minutes: col('minutes'),
          kills: col('kills'), deaths: col('deaths'), earned: col('earned'), spent: col('spent'), xp: col('xp'),
        };
        imported = rows.map((r) => {
          const at = (i: number) => (i >= 0 ? Math.max(0, Number(r[i]) || 0) : 0);
          const type = idx.type >= 0 ? r[idx.type] : 'other';
          const when = new Date(idx.started >= 0 ? r[idx.started] : NaN);
          return {
            id: newId(),
            startedAt: Number.isNaN(when.getTime()) ? new Date().toISOString() : when.toISOString(),
            label: (idx.label >= 0 ? r[idx.label] : '') || 'Imported session',
            type: SESSION_TYPE_IDS.includes(type) ? type : 'other',
            minutes: at(idx.minutes), kills: at(idx.kills), deaths: at(idx.deaths),
            moneyEarned: at(idx.earned), moneySpent: at(idx.spent), xpGained: at(idx.xp),
          };
        }).filter((s) => s.minutes > 0 || s.moneyEarned > 0 || s.kills > 0);
      }
    } catch { imported = []; }
    if (!imported.length) {
      setMsg('Nothing to import in that file. Use a CSV or JSON exported from this tracker.');
      return;
    }
    const keyOf = (s: StatSession) => `${s.startedAt}|${s.label}|${s.minutes}|${s.moneyEarned}`;
    const seen = new Set(sessions.map(keyOf));
    const fresh = imported.filter((s) => !seen.has(keyOf(s)));
    setSessions([...fresh, ...sessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt)));
    setMsg(fresh.length ? `Imported ${fresh.length} session${fresh.length === 1 ? '' : 's'}.` : 'Those sessions are already in your log.');
  };

  const numberFields: { key: keyof typeof form; label: string; id: string }[] = [
    { key: 'minutes', label: 'Minutes', id: 'stat-minutes' },
    { key: 'kills', label: 'Kills', id: 'stat-kills' },
    { key: 'deaths', label: 'Deaths', id: 'stat-deaths' },
    { key: 'moneyEarned', label: '$ Earned', id: 'stat-earned' },
    { key: 'moneySpent', label: '$ Spent', id: 'stat-spent' },
    { key: 'xpGained', label: 'XP gained', id: 'stat-xp' },
  ];

  return (
    <div className="space-y-4 text-sm">
      <p className="text-neutral-600 dark:text-neutral-400">
        Records each session. Lifetime K/D, money/hr, XP/hr, best-session trophy, 14-day money graph.
        All stored locally in this browser.
      </p>
      <div className={cardCls}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium">Log a session</span>
          <span className="text-xs text-neutral-500">Saved in this browser only</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.9fr)]">
          <div>
            <label htmlFor="stat-label" className={labelCls}>Session label</label>
            <input id="stat-label" value={form.label} maxLength={60} placeholder="Evening grind"
              onChange={(e) => setForm({ ...form, label: e.target.value })} className="input-field w-full" />
          </div>
          <div>
            <label htmlFor="stat-type" className={labelCls}>Type</label>
            <select id="stat-type" value={form.type} className="input-field min-h-[44px] w-full"
              onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {SESSION_TYPE_IDS.map((id) => <option key={id} value={id}>{SESSION_TYPES[id]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="stat-date" className={labelCls}>Date</label>
            <input id="stat-date" type="date" value={date} max={localToday()}
              onChange={(e) => setDate(e.target.value)} className="input-field w-full" />
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {numberFields.map(({ key, label, id }) => (
            <div key={key}>
              <label htmlFor={id} className={labelCls}>{label}</label>
              <input id={id} type="text" inputMode="decimal" value={form[key]} className="input-field w-full font-mono"
                onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button type="button" className="btn-primary min-h-[44px] text-xs sm:min-w-[180px]" onClick={logSession}>
            {logged ? 'Logged' : 'Log session'}
          </button>
          <p className="font-mono text-xs text-neutral-500">
            This session:{' '}
            <span className={formNet >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}>
              {formNet > 0 ? '+' : ''}{money(formNet)}
            </span>
            {formMinutes > 0 && <> · {money((formNet / formMinutes) * 60)}/hr</>}
            {' · K/D '}{kdRatio(numField(form.kills), numField(form.deaths)).toFixed(2)}
          </p>
        </div>
        <p className="mt-3 text-xs text-neutral-500">Money fields take 850k or 1.2m. Leave the date empty to log it as now.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium">All-time</span>
            <span className="flex flex-wrap gap-2">
              <button type="button" className="btn-secondary min-h-[44px] text-xs" disabled={sessions.length === 0}
                onClick={() => {
                  const rows = sessions.map((s) => [
                    s.startedAt, s.label, s.type, s.minutes, s.kills, s.deaths,
                    kdRatio(s.kills, s.deaths).toFixed(2), s.moneyEarned, s.moneySpent,
                    sessionNet(s), s.xpGained,
                    s.minutes > 0 ? Math.round((sessionNet(s) / s.minutes) * 60) : '',
                  ].map(csvCell).join(','));
                  downloadText(`gta-sessions-${localToday()}.csv`,
                    ['started,label,type,minutes,kills,deaths,kd,earned,spent,net,xp,per_hour', ...rows].join('\n'),
                    'text/csv');
                }}>Export CSV</button>
              <button type="button" className="btn-secondary min-h-[44px] text-xs" disabled={sessions.length === 0}
                onClick={() => downloadText(`gta-sessions-${localToday()}.json`,
                  JSON.stringify(sessions, null, 2), 'application/json')}>
                Backup .json
              </button>
              <button type="button" className="btn-secondary min-h-[44px] text-xs"
                onClick={() => importRef.current?.click()}>Import</button>
              <input ref={importRef} type="file" accept=".csv,.json,text/csv,application/json" className="hidden"
                aria-label="Import sessions file"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) await importFile(f);
                }} />
              <button type="button" className="btn-secondary min-h-[44px] text-xs" disabled={sessions.length === 0}
                onClick={() => {
                  if (window.confirm('Delete all tracked sessions? This cannot be undone.')) setSessions([]);
                }}>Clear</button>
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs lg:grid-cols-4">
            <Stat label="Playtime" value={playtime(totals.totalMinutes)} sub={`${sessions.length} sessions`} />
            <Stat label="K/D" value={totals.kd.toFixed(2)} sub={`${totals.totalKills}K / ${totals.totalDeaths}D`} />
            <Stat label="Net profit" value={money(totals.netProfit)} sub={`${money(totals.perHour)}/hr`} />
            <Stat label="XP gained" value={totals.totalXp.toLocaleString('en-US')}
              sub={`${Math.round(totals.xpPerHour).toLocaleString('en-US')}/hr`} />
          </div>
          {totals.best && totals.bestKd && (
            <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
              <Stat label="Best session" value={totals.best.label}
                sub={`${money(sessionNet(totals.best))} in ${totals.best.minutes}m`} />
              <Stat label="Best K/D" value={kdRatio(totals.bestKd.kills, totals.bestKd.deaths).toFixed(2)}
                sub={`${totals.bestKd.label} · ${totals.bestKd.kills}K / ${totals.bestKd.deaths}D`} />
            </div>
          )}
          <p className="mt-3 text-xs text-neutral-500">
            Stored on this device. Export a backup before clearing your browser.
            {msg && <span className="ml-2" role="status">{msg}</span>}
          </p>
        </div>

        <div className={cardCls}>
          <div className="font-medium">Last 14 days (net $)</div>
          {sessions.length === 0
            ? <p className="py-10 text-center text-xs text-neutral-500">Your daily totals show up here once you log sessions.</p>
            : (
              <div className={`mt-3 flex gap-1 ${hasNegative ? 'h-40' : 'h-32'}`} role="img"
                aria-label={`Net money per day for the last 14 days: ${last14.map((d) => `${d.label} ${money(d.net)}`).join(', ')}`}>
                {last14.map((day) => {
                  const pct = (Math.abs(day.net) / maxAbsNet) * 100;
                  return (
                    <div key={day.date} className="group relative flex min-w-0 flex-1 flex-col items-center gap-1"
                      title={`${day.label}: ${money(day.net)}`}>
                      <div className={`flex w-full flex-col ${hasNegative ? 'h-[calc(100%-14px)]' : 'h-[calc(100%-14px)] justify-end'}`}>
                        <div className={`flex w-full items-end ${hasNegative ? 'h-1/2' : 'h-full'}`}>
                          {day.net > 0 && (
                            <div className="w-full rounded-t-sm bg-blue-500" style={{ height: `${Math.max(3, pct)}%` }} />
                          )}
                          {day.net === 0 && <div className="h-[2px] w-full bg-neutral-200 dark:bg-neutral-800" />}
                        </div>
                        {hasNegative && (
                          <div className="h-1/2 w-full border-t border-neutral-200 dark:border-neutral-800">
                            {day.net < 0 && (
                              <div className="w-full rounded-b-sm bg-rose-400/70" style={{ height: `${Math.max(3, pct)}%` }} />
                            )}
                          </div>
                        )}
                      </div>
                      <span className="font-mono text-xs text-neutral-400">{day.label.split(' ')[1]}</span>
                    </div>
                  );
                })}
              </div>
            )}
        </div>
      </div>

      {byType.length > 0 && (
        <div>
          <h3 className="mb-3 text-center text-xs font-semibold tracking-wide text-neutral-500">Money per hour by activity</h3>
          <div className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
            {byType.map((entry, i) => (
              <div key={entry.type}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-neutral-100 px-4 py-3 last:border-b-0 dark:border-neutral-900 sm:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
                <div className="min-w-0">
                  <div className="truncate font-medium">{SESSION_TYPES[entry.type]}</div>
                  <div className="font-mono text-xs text-neutral-500">
                    {entry.count} session{entry.count === 1 ? '' : 's'} · {playtime(entry.minutes)}
                  </div>
                </div>
                <div className={`text-right font-mono ${i === 0 ? 'font-semibold text-blue-600 dark:text-blue-400' : ''}`}>
                  {money(entry.perHour)}/hr
                </div>
                <div className="hidden text-right font-mono text-xs text-neutral-500 sm:block">{money(entry.net)} net</div>
                <div className="hidden text-right font-mono text-xs text-neutral-500 sm:block">
                  K/D {kdRatio(entry.kills, entry.deaths).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
        <div className="border-b border-neutral-200 px-4 py-2 text-xs font-medium dark:border-neutral-800">
          Sessions ({sessions.length})
        </div>
        {sessions.length === 0 && <p className="px-4 py-6 text-center text-xs text-neutral-500">No sessions yet.</p>}
        {sessions.map((s) => (
          <div key={s.id} className="flex items-center gap-3 border-b border-neutral-100 px-4 py-2 text-xs last:border-b-0 dark:border-neutral-900">
            <span className="w-24 shrink-0 font-mono text-neutral-500">{localToday(new Date(s.startedAt))}</span>
            <span className="min-w-0 flex-1">
              <span className="font-medium">{s.label}</span>{' '}
              <span className="text-neutral-500">{SESSION_TYPES[s.type]}</span>
              <span className="block font-mono text-neutral-500">
                {playtime(s.minutes)} · {s.kills}K / {s.deaths}D · K/D {kdRatio(s.kills, s.deaths).toFixed(2)}
                {' · '}{money(sessionNet(s))} net
                {s.minutes > 0 ? ` · ${money((sessionNet(s) / s.minutes) * 60)}/hr` : ''}
              </span>
            </span>
            <button type="button" aria-label={`Remove session ${s.label}`} className="btn-secondary min-h-[44px] text-xs"
              onClick={() => setSessions((all) => all.filter((x) => x.id !== s.id))}>Remove</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function GtaPlannerTools({ tool }: { tool: { slug: string } }) {
  if (tool.slug === 'gta-crew-management-tool') return <CrewManager />;
  if (tool.slug === 'gta-mission-planner') return <MissionPlanner />;
  if (tool.slug === 'gta-outfit-creator') return <OutfitCreator />;
  if (tool.slug === 'gta-stat-tracker') return <StatTracker />;
  return <HeistPlanner />;
}
