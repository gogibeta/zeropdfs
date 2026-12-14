import React, { useEffect, useMemo, useState } from 'react';
import { downloadBlob } from '../lib/sanitize';

/**
 * Discord Timestamp Generator — rebuilt from competitor research
 * (~/workspace/research_notes/gta-discord-20261206/discord-timestamp.md).
 * Old tool: 7 formats, local tz only, hardcoded fake R preview.
 * New: all 9 formats in Discord doc order, IANA timezone select,
 * live ticking R, combo copy, chat-bubble preview, composer, reverse
 * decode (Unix / <t:…> / Snowflake), presets, share URL, history,
 * 12h/24h + MM/DD toggles, natural-language input, DST warning, FAQ,
 * bulk generator, event schedule builder, webhook embed JSON.
 */

// ---------- time helpers ----------
const FORMATS: Array<{ code: string; label: string }> = [
  { code: 't', label: 'Short Time' },
  { code: 'T', label: 'Long Time' },
  { code: 'd', label: 'Short Date' },
  { code: 'D', label: 'Long Date' },
  { code: 'f', label: 'Short Date & Time' },
  { code: 'F', label: 'Long Date & Time' },
  { code: 's', label: 'Short Date & Time (seconds)' },
  { code: 'S', label: 'Long Date & Time (seconds)' },
  { code: 'R', label: 'Relative Time' },
];
const ZONES = [
  'Local time',
  'UTC', 'Pacific/Auckland', 'Australia/Sydney', 'Asia/Tokyo', 'Asia/Shanghai',
  'Asia/Singapore', 'Asia/Kolkata', 'Asia/Dubai', 'Europe/London', 'Europe/Paris',
  'Europe/Berlin', 'Europe/Moscow', 'America/New_York', 'America/Chicago',
  'America/Denver', 'America/Los_Angeles', 'Pacific/Honolulu',
];
const CITIES = [
  { name: 'New York', tz: 'America/New_York' },
  { name: 'Los Angeles', tz: 'America/Los_Angeles' },
  { name: 'London', tz: 'Europe/London' },
  { name: 'Berlin', tz: 'Europe/Berlin' },
  { name: 'Tokyo', tz: 'Asia/Tokyo' },
  { name: 'Sydney', tz: 'Australia/Sydney' },
];
const LOCAL_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
const TZ_ALIASES: Record<string, string> = {
  'Asia/Calcutta': 'Asia/Kolkata', 'US/Eastern': 'America/New_York',
  'US/Central': 'America/Chicago', 'US/Mountain': 'America/Denver',
  'US/Pacific': 'America/Los_Angeles', 'Europe/Kiev': 'Europe/Kyiv',
};
function normTz(tz: string | null): string {
  if (!tz) return 'Local time';
  const aliased = TZ_ALIASES[tz] || tz;
  return ZONES.includes(aliased) ? aliased : 'Local time';
}

function tzOffsetMs(tz: string, at: Date): number {
  if (tz === 'Local time' || tz === LOCAL_TZ) return -at.getTimezoneOffset() * 60000;
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || 0);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'));
  return asUtc - at.getTime();
}
// Wall-clock "YYYY-MM-DDTHH:mm" in zone tz -> epoch ms (2-pass offset fix).
function zonedToUtc(dateTime: string, tz: string): number {
  const m = dateTime.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m) return NaN;
  const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  if (tz === 'Local time') return new Date(dateTime).getTime();
  let guess = wall - tzOffsetMs(tz, new Date(wall));
  guess = wall - tzOffsetMs(tz, new Date(guess));
  return guess;
}
function utcToZonedParts(ms: number, tz: string) {
  const zone = tz === 'Local time' ? LOCAL_TZ : tz;
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(ms));
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '';
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour'), minute: get('minute'), second: get('second') };
}
function toDateTimeLocal(ms: number, tz: string): string {
  const p = utcToZonedParts(ms, tz);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
function relText(targetMs: number, nowMs: number): string {
  const diff = Math.round((targetMs - nowMs) / 1000);
  const abs = Math.abs(diff);
  const unit: [number, string][] = [[60, 'second'], [3600, 'minute'], [86400, 'hour'], [2592000, 'day'], [31536000, 'week']];
  let v = abs; let name = 'second';
  if (abs >= 60) { v = Math.round(abs / 60); name = 'minute'; }
  if (abs >= 3600) { v = Math.round(abs / 3600); name = 'hour'; }
  if (abs >= 86400) { v = Math.round(abs / 86400); name = 'day'; }
  if (abs >= 604800) { v = Math.round(abs / 604800); name = 'week'; }
  if (abs >= 2592000) { v = Math.round(abs / 2592000); name = 'month'; }
  if (abs >= 31536000) { v = Math.round(abs / 31536000); name = 'year'; }
  void unit;
  const s = v === 1 ? '' : 's';
  return diff >= 0 ? `in ${v} ${name}${s}` : `${v} ${name}${s} ago`;
}
function fmtPreview(ms: number, code: string, tz: string, hour12: boolean, dateOrder: string): string {
  const zone = tz === 'Local time' ? LOCAL_TZ : tz;
  const d = new Date(ms);
  const dateOpts = (style: 'short' | 'long'): Intl.DateTimeFormatOptions => {
    const base: Intl.DateTimeFormatOptions = { timeZone: zone, hour12 };
    if (style === 'short') return { ...base, year: 'numeric', month: dateOrder === 'MD' ? 'numeric' : '2-digit', day: '2-digit' };
    return { ...base, year: 'numeric', month: 'long', day: 'numeric' };
  };
  const timeShort: Intl.DateTimeFormatOptions = { timeZone: zone, hour: 'numeric', minute: '2-digit', hour12 };
  const timeLong: Intl.DateTimeFormatOptions = { timeZone: zone, hour: 'numeric', minute: '2-digit', second: '2-digit', hour12 };
  switch (code) {
    case 't': return new Intl.DateTimeFormat('en-US', timeShort).format(d);
    case 'T': return new Intl.DateTimeFormat('en-US', timeLong).format(d);
    case 'd': return new Intl.DateTimeFormat('en-US', dateOpts('short')).format(d);
    case 'D': return new Intl.DateTimeFormat('en-US', dateOpts('long')).format(d);
    case 'f': return `${new Intl.DateTimeFormat('en-US', dateOpts('short')).format(d)} ${new Intl.DateTimeFormat('en-US', timeShort).format(d)}`;
    case 'F': return `${new Intl.DateTimeFormat('en-US', dateOpts('long')).format(d)} ${new Intl.DateTimeFormat('en-US', timeShort).format(d)}`;
    case 's': return `${new Intl.DateTimeFormat('en-US', dateOpts('short')).format(d)} ${new Intl.DateTimeFormat('en-US', timeLong).format(d)}`;
    case 'S': return `${new Intl.DateTimeFormat('en-US', dateOpts('long')).format(d)} ${new Intl.DateTimeFormat('en-US', timeLong).format(d)}`;
    case 'R': return relText(ms, Date.now());
    default: return '';
  }
}
// Natural language: "tomorrow 8pm", "in 3 hours", "next fri 19:00", "25/11 20:00", "dec 25 6pm"
function parseNatural(input: string, tz: string): number | null {
  const s = input.trim().toLowerCase();
  if (!s) return null;
  const now = new Date();
  const wall = (d: Date) => toDateTimeLocal(d.getTime(), tz);
  const atTime = (base: Date, hh: number, mm: number) => {
    const d = new Date(base); d.setHours(hh, mm, 0, 0); return zonedToUtc(wall(d), tz);
  };
  const timeRe = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/;
  let m = s.match(/^in (\d+)\s*(second|minute|hour|day|week)s?$/);
  if (m) {
    const mult: Record<string, number> = { second: 1000, minute: 60000, hour: 3600000, day: 86400000, week: 604800000 };
    return Date.now() + Number(m[1]) * mult[m[2]];
  }
  m = s.match(/^(today|tomorrow|yesterday)\b(.*)$/);
  if (m) {
    const base = new Date(now);
    if (m[1] === 'tomorrow') base.setDate(base.getDate() + 1);
    if (m[1] === 'yesterday') base.setDate(base.getDate() - 1);
    const t = m[2].match(timeRe);
    if (t) {
      let hh = Number(t[1]); if (t[3] === 'pm' && hh < 12) hh += 12; if (t[3] === 'am' && hh === 12) hh = 0;
      return atTime(base, hh, Number(t[2] || 0));
    }
    return atTime(base, 9, 0);
  }
  m = s.match(/^(next\s+)?(mon|tue|wed|thu|fri|sat|sun)(day)?\b(.*)$/);
  if (m) {
    const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const want = days.indexOf(m[2]);
    const base = new Date(now);
    let add = (want - base.getDay() + 7) % 7;
    if (add === 0) add = 7;
    base.setDate(base.getDate() + add);
    const t = m[4].match(timeRe);
    if (t) {
      let hh = Number(t[1]); if (t[3] === 'pm' && hh < 12) hh += 12; if (t[3] === 'am' && hh === 12) hh = 0;
      return atTime(base, hh, Number(t[2] || 0));
    }
    return atTime(base, 19, 0);
  }
  m = s.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\s*(.*)$/);
  if (m) {
    const base = new Date(now);
    base.setMonth(Number(m[2]) - 1, Number(m[1]));
    if (m[3]) base.setFullYear(m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]));
    const t = m[4].match(timeRe);
    if (t) {
      let hh = Number(t[1]); if (t[3] === 'pm' && hh < 12) hh += 12; if (t[3] === 'am' && hh === 12) hh = 0;
      return atTime(base, hh, Number(t[2] || 0));
    }
    return atTime(base, 20, 0);
  }
  m = s.match(/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:\s+(\d{4}))?\s*(.*)$/);
  if (m) {
    const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    const base = new Date(now);
    base.setMonth(months.indexOf(m[1]), Number(m[2]));
    if (m[3]) base.setFullYear(Number(m[3]));
    const t = m[4].match(timeRe);
    if (t) {
      let hh = Number(t[1]); if (t[3] === 'pm' && hh < 12) hh += 12; if (t[3] === 'am' && hh === 12) hh = 0;
      return atTime(base, hh, Number(t[2] || 0));
    }
    return atTime(base, 20, 0);
  }
  return null;
}
const DISCORD_EPOCH = 1420070400000n;
function snowflakeToMs(id: string): number | null {
  try {
    const n = BigInt(id.replace(/\D/g, ''));
    if (n < 100000000000000000n || n > 9999999999999999999n) return null;
    return Number(n >> 22n) + DISCORD_EPOCH;
  } catch { return null; }
}

export default function DiscordTimestamp() {
  const [dtLocal, setDtLocal] = useState(() => {
    const q = new URLSearchParams(window.location.search);
    const t = q.get('t');
    if (t && /^\d{10,13}$/.test(t)) {
      const ms = t.length === 13 ? Number(t) : Number(t) * 1000;
      return toDateTimeLocal(ms, normTz(q.get('tz')));
    }
    return toDateTimeLocal(Date.now() + 3600000, 'Local time');
  });
  const [tz, setTz] = useState(() => normTz(new URLSearchParams(window.location.search).get('tz')));
  const [secs, setSecs] = useState(() => {
    const q = new URLSearchParams(window.location.search);
    const t = q.get('t');
    if (t && /^\d{10,13}$/.test(t)) {
      const ms = t.length === 13 ? Number(t) : Number(t) * 1000;
      return Math.floor((ms % 60000) / 1000);
    }
    return 0;
  });
  const [unixIn, setUnixIn] = useState('');
  const [nlIn, setNlIn] = useState('');
  const [nlMsg, setNlMsg] = useState('');
  const [viewTz, setViewTz] = useState('Local time');
  const [hour12, setHour12] = useState(true);
  const [dateOrder, setDateOrder] = useState<'MD' | 'DM'>('MD');
  const [copied, setCopied] = useState('');
  const [nowMs, setNowMs] = useState(Date.now());
  const [history, setHistory] = useState<number[]>(() => { try { return JSON.parse(localStorage.getItem('zeropdf-discord-ts-history') || '[]'); } catch { return []; } });
  const [composer, setComposer] = useState('🎮 Game night starts at {F} — that’s {R}! React ✅ if you’re in.');
  const [reverseIn, setReverseIn] = useState('');
  const [reverseOut, setReverseOut] = useState('');
  const [tab, setTab] = useState<'gen' | 'bulk' | 'schedule' | 'webhook'>('gen');
  useEffect(() => { const id = setInterval(() => setNowMs(Date.now()), 1000); return () => clearInterval(id); }, []);
  const epochMs = useMemo(() => zonedToUtc(dtLocal, tz) + secs * 1000, [dtLocal, tz, secs]);
  const unix = Number.isFinite(epochMs) ? Math.floor(epochMs / 1000) : Math.floor(Date.now() / 1000);
  const dstWarn = useMemo(() => {
    if (!Number.isFinite(epochMs)) return false;
    return toDateTimeLocal(epochMs, tz) !== dtLocal;
  }, [epochMs, dtLocal, tz]);
  const pushHistory = (u: number) => {
    const next = [u, ...history.filter((h) => h !== u)].slice(0, 5);
    setHistory(next);
    try { localStorage.setItem('zeropdf-discord-ts-history', JSON.stringify(next)); } catch { /* ignore */ }
  };
  const copy = (text: string, msg?: string) => {
    navigator.clipboard.writeText(text);
    pushHistory(unix);
    setCopied(msg || 'Copied!');
    setTimeout(() => setCopied(''), 1400);
  };
  const setFromMs = (ms: number) => { setDtLocal(toDateTimeLocal(ms, tz)); setSecs(Math.floor((ms % 60000) / 1000)); };
  const changeTz = (nz: string) => {
    // Preserve the instant: re-render the same epoch in the new zone's
    // wall clock instead of re-interpreting the old wall clock there.
    if (Number.isFinite(epochMs)) setDtLocal(toDateTimeLocal(epochMs, nz));
    setTz(nz);
  };
  const presets: Array<[string, number]> = [
    ['Now', Date.now()],
    ['+15 min', Date.now() + 900000],
    ['+1 hour', Date.now() + 3600000],
    ['+3 hours', Date.now() + 10800000],
    ['Tonight 8pm', (() => { const d = new Date(); d.setHours(20, 0, 0, 0); return d.getTime(); })()],
    ['Tomorrow 9am', (() => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d.getTime(); })()],
    ['Next Friday 7pm', (() => { const d = new Date(); const add = ((5 - d.getDay()) + 7) % 7 || 7; d.setDate(d.getDate() + add); d.setHours(19, 0, 0, 0); return d.getTime(); })()],
  ];
  const tag = (code: string) => `<t:${unix}:${code}>`;
  const composed = composer.replace(/\{([tTdDfFsSR])\}/g, (_, c) => tag(c));
  const composedPreview = composer.replace(/\{([tTdDfFsSR])\}/g, (_, c) => fmtPreview(epochMs, c, viewTz, hour12, dateOrder));
  const shareUrl = `${window.location.origin}${window.location.pathname}?t=${unix}&tz=${encodeURIComponent(tz)}`;
  const applyUnixInput = () => {
    const raw = unixIn.replace(/\D/g, '');
    if (raw.length === 13) setFromMs(Number(raw));
    else if (raw.length === 10) setFromMs(Number(raw) * 1000);
    else if (raw.length > 0) setNlMsg('Enter 10 digits (seconds) or 13 digits (milliseconds).');
  };
  const applyNatural = () => {
    const ms = parseNatural(nlIn, tz);
    if (ms == null || !Number.isFinite(ms)) { setNlMsg(`Couldn’t parse “${nlIn}”. Try “tomorrow 8pm”, “in 3 hours”, “next fri 19:00”, “25/11 20:00”.`); return; }
    setFromMs(ms); setNlMsg(`Parsed as ${new Date(ms).toLocaleString()}.`);
  };
  const applyReverse = () => {
    const s = reverseIn.trim();
    const tagM = s.match(/<t:(\d+)(?::[tTdDfFsSR])?>/);
    const snow = snowflakeToMs(s);
    let ms: number | null = null;
    if (tagM) ms = Number(tagM[1]) * 1000;
    else if (/^\d{13}$/.test(s)) ms = Number(s);
    else if (/^\d{10}$/.test(s)) ms = Number(s) * 1000;
    else if (snow != null) ms = snow;
    if (ms == null || !Number.isFinite(ms)) { setReverseOut('Couldn’t decode that. Paste a Unix timestamp (10 or 13 digits), a <t:…> tag, or an 18–19 digit Discord Snowflake ID.'); return; }
    const d = new Date(ms);
    setReverseOut(`Local: ${d.toLocaleString()} · UTC: ${d.toUTCString()} · Relative: ${relText(ms, Date.now())}${snow != null ? ' · (Snowflake → account creation time)' : ''}`);
    setFromMs(ms);
  };
  return (
    <div className="space-y-4 text-xs">
      <div className="flex flex-wrap gap-1.5">
        {[['gen', 'Generator'], ['bulk', 'Bulk'], ['schedule', 'Event schedule'], ['webhook', 'Webhook embed']].map(([k, label]) => (
          <button key={k} type="button" onClick={() => setTab(k as any)} className={`rounded-full border px-3 py-1 font-medium ${tab === k ? 'bg-blue-600 text-white border-blue-600' : 'border-neutral-300 dark:border-neutral-700'}`}>{label}</button>
        ))}
      </div>
      {tab === 'gen' && (
        <>
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
            <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">When</div>
              <label className="block space-y-1"><span className="font-medium">Date &amp; time</span>
                <span className="flex gap-2">
                  <input type="datetime-local" value={dtLocal} onChange={(e) => setDtLocal(e.currentTarget.value)} className="input-field min-w-0 font-mono flex-1" />
                  <input type="number" min={0} max={59} value={secs} onChange={(e) => setSecs(Math.max(0, Math.min(59, Number(e.currentTarget.value) || 0)))} title="Seconds" aria-label="Seconds" className="input-field font-mono !w-16 text-center" />
                </span>
              </label>
              <label className="block space-y-1"><span className="font-medium">Timezone</span>
                <select value={tz} onChange={(e) => changeTz(e.currentTarget.value)} className="input-field">
                  {ZONES.map((z) => <option key={z} value={z}>{z === 'Local time' ? `Local time (${LOCAL_TZ})` : z}</option>)}
                </select>
              </label>
              <p className="text-neutral-500 dark:text-neutral-400">Changing the zone keeps the same instant — the wall-clock time shifts. DST-safe via real zone rules.</p>
              {dstWarn && <p className="rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-2.5 font-semibold text-amber-700 dark:text-amber-300">⚠ DST gap: this wall-clock time doesn’t exist in {tz} (clocks jump over it). The timestamp uses the nearest valid instant.</p>}
              <div className="rounded-xl border px-3.5 py-2.5 font-mono">Unix: <strong>{unix}</strong> · {new Date(epochMs).toUTCString()}</div>
              <div className="space-y-2 border-t border-neutral-200 dark:border-neutral-800 pt-3">
                <span className="font-medium">Quick presets</span>
                <div className="flex flex-wrap gap-1.5">
                  {presets.map(([label, ms]) => (
                    <button key={label} type="button" className="btn-secondary !py-1 !text-xs" onClick={() => setFromMs(ms)}>{label}</button>
                  ))}
                </div>
              </div>
              <div className="space-y-2 border-t border-neutral-200 dark:border-neutral-800 pt-3">
                <span className="font-medium">Or type it</span>
                <div className="flex gap-2">
                  <input value={nlIn} onChange={(e) => setNlIn(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter') applyNatural(); }} placeholder="tomorrow 8pm · in 3 hours · next fri 19:00" className="input-field" />
                  <button type="button" className="btn-primary shrink-0" onClick={applyNatural}>Parse</button>
                </div>
                <div className="flex gap-2">
                  <input value={unixIn} onChange={(e) => setUnixIn(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter') applyUnixInput(); }} placeholder="Unix seconds (10 digits) or ms (13)" className="input-field font-mono" />
                  <button type="button" className="btn-secondary shrink-0" onClick={applyUnixInput}>Load</button>
                </div>
                {nlMsg && <p className="text-neutral-500 dark:text-neutral-400">{nlMsg}</p>}
              </div>
              <div className="space-y-2 border-t border-neutral-200 dark:border-neutral-800 pt-3">
                <span className="font-medium">Reverse decode</span>
                <div className="flex gap-2">
                  <input value={reverseIn} onChange={(e) => setReverseIn(e.currentTarget.value)} placeholder="Unix, <t:…> tag, or Snowflake ID" className="input-field font-mono" />
                  <button type="button" className="btn-secondary shrink-0" onClick={applyReverse}>Decode</button>
                </div>
                {reverseOut && <p>{reverseOut}</p>}
              </div>
              {history.length > 0 && (
                <div className="space-y-1.5 border-t border-neutral-200 dark:border-neutral-800 pt-3">
                  <span className="font-medium">Recent (last {history.length})</span>
                  {history.map((u) => (
                    <button key={u} type="button" className="block w-full rounded-lg border px-2.5 py-1.5 text-left font-mono hover:border-blue-500" onClick={() => setFromMs(u * 1000)}>
                      {u} · {new Date(u * 1000).toLocaleString()}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-3">
              <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">All 9 formats — live preview</span>
                  <span className="flex flex-wrap items-center gap-2">
                    <button type="button" className={`rounded-full border px-2.5 py-0.5 font-semibold ${hour12 ? 'bg-blue-600 text-white border-blue-600' : ''}`} onClick={() => setHour12(true)}>12h</button>
                    <button type="button" className={`rounded-full border px-2.5 py-0.5 font-semibold ${!hour12 ? 'bg-blue-600 text-white border-blue-600' : ''}`} onClick={() => setHour12(false)}>24h</button>
                    <button type="button" className={`rounded-full border px-2.5 py-0.5 font-semibold ${dateOrder === 'MD' ? 'bg-blue-600 text-white border-blue-600' : ''}`} onClick={() => setDateOrder('MD')}>MM/DD</button>
                    <button type="button" className={`rounded-full border px-2.5 py-0.5 font-semibold ${dateOrder === 'DM' ? 'bg-blue-600 text-white border-blue-600' : ''}`} onClick={() => setDateOrder('DM')}>DD/MM</button>
                  </span>
                </div>
                <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                  {FORMATS.map(({ code, label }) => (
                    <div key={code} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <div><div className="font-semibold">{label} <span className="font-mono text-neutral-400">:{code}</span></div><div className="text-neutral-500">{fmtPreview(epochMs, code, viewTz, hour12, dateOrder)}{code === 'R' ? ' (live, ticks every second)' : ''}</div></div>
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="rounded bg-neutral-100 dark:bg-neutral-900 px-2.5 py-1 font-mono">{tag(code)}</code>
                        <button type="button" className="btn-secondary !py-1" onClick={() => copy(tag(code), `Copied ${tag(code)}`)}>Copy</button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 border-t border-neutral-200 dark:border-neutral-800 pt-3">
                  <button type="button" className="btn-primary" onClick={() => copy(`${tag('F')} (${tag('R')})`, 'Combo copied!')}>Copy combo &lt;t:F&gt; (&lt;t:R&gt;)</button>
                  <button type="button" className="btn-secondary" onClick={() => copy(FORMATS.map((f) => tag(f.code)).join('\n'), 'All 9 copied!')}>Copy all 9</button>
                  <button type="button" className="btn-secondary" onClick={() => copy(shareUrl, 'Share link copied!')}>Copy share link</button>
                  {copied && <span className="self-center font-semibold text-emerald-600">{copied}</span>}
                </div>
              </div>
              <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">How Discord will show it</span>
                  <label className="flex items-center gap-1.5"><span className="font-medium">Viewing from</span>
                    <select value={viewTz} onChange={(e) => setViewTz(e.currentTarget.value)} className="input-field !w-40 !py-1">
                      <option value="Local time">My time</option>
                      {CITIES.map((c) => <option key={c.tz} value={c.tz}>{c.name}</option>)}
                    </select>
                  </label>
                </div>
                <div className="rounded-xl bg-[#313338] p-3 text-[#dbdee1]">
                  <div className="flex gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#5865f2] font-bold text-white">Z</span>
                    <div className="min-w-0">
                      <span className="font-semibold text-white">ZeroPDF</span>
                      <span className="ml-2 text-[#949ba4]">{new Intl.DateTimeFormat('en-US', { timeZone: viewTz === 'Local time' ? LOCAL_TZ : viewTz, month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12 }).format(new Date(nowMs))}</span>
                      <div className="mt-0.5 break-words">{composedPreview}</div>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CITIES.map((c) => (
                    <button key={c.tz} type="button" onClick={() => setViewTz(c.tz)} className={`rounded-full border px-2.5 py-1 font-medium ${viewTz === c.tz ? 'bg-blue-600 text-white border-blue-600' : 'border-neutral-300 dark:border-neutral-700'}`}>{c.name} · {fmtPreview(epochMs, 't', c.tz, hour12, dateOrder)}</button>
                  ))}
                </div>
              </div>
              <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">Message composer — use {'{F}'}, {'{R}'}, {'{t}'}… in your text</div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ['Event', '🎮 Game night starts at {F} — that’s {R}! React ✅ if you’re in.'],
                    ['Deadline', '⏰ Submissions close {F} ({R}). Don’t be late!'],
                    ['Raid', '⚔️ Raid forms up at {t} sharp. Be in voice by {R}.'],
                    ['Giveaway', '🎁 Giveaway ends {F} — winners drawn {R}!'],
                  ].map(([label, text]) => (
                    <button key={label} type="button" className="btn-secondary !py-1 !text-xs" onClick={() => setComposer(text)}>{label}</button>
                  ))}
                </div>
                <textarea rows={3} value={composer} onChange={(e) => setComposer(e.currentTarget.value)} className="input-field" />
                <div className="rounded-xl bg-[#313338] p-3 text-[#dbdee1]">{composedPreview}</div>
                <div className="flex gap-2">
                  <button type="button" className="btn-primary" onClick={() => copy(composed, 'Message copied — paste it in Discord!')}>Copy message with codes</button>
                </div>
              </div>
            </div>
          </div>
          <details className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
            <summary className="cursor-pointer font-semibold">FAQ &amp; troubleshooting</summary>
            <div className="mt-2 space-y-2 text-neutral-500 dark:text-neutral-400">
              <p><strong className="text-neutral-700 dark:text-neutral-200">Why does my friend see a different time?</strong> Discord renders &lt;t:…&gt; in each reader’s own timezone — that’s the point. The code stores one instant; everyone sees it in their local time.</p>
              <p><strong className="text-neutral-700 dark:text-neutral-200">13-digit Unix shows year 58970?</strong> You pasted milliseconds where seconds were expected — the tool auto-detects 13 digits and divides by 1000.</p>
              <p><strong className="text-neutral-700 dark:text-neutral-200">Codes don’t render somewhere?</strong> They work in messages, but not in embed titles or field names, and not in channel topics. Use plain text there.</p>
              <p><strong className="text-neutral-700 dark:text-neutral-200">Negative / pre-1970 dates?</strong> Discord accepts negative Unix values, but rendering is inconsistent — prefer dates after 1970.</p>
              <p><strong className="text-neutral-700 dark:text-neutral-200">Lowercase :r?</strong> Discord only accepts the exact codes — :R is relative, :r is invalid.</p>
            </div>
          </details>
        </>
      )}

      {tab === 'bulk' && <BulkTab tz={tz} hour12={hour12} dateOrder={dateOrder} />}
      {tab === 'schedule' && <ScheduleTab tz={tz} hour12={hour12} dateOrder={dateOrder} />}
      {tab === 'webhook' && <WebhookTab unix={unix} />}
    </div>
  );
}

// ---------- Bulk generator ----------
function BulkTab({ tz, hour12, dateOrder }: { tz: string; hour12: boolean; dateOrder: string }) {
  const [lines, setLines] = useState('Game night — tomorrow 8pm\nRaid — in 3 hours\nDeadline — 25/12 18:00');
  const [copied, setCopied] = useState('');
  const rows = useMemo(() => {
    return lines.split('\n').slice(0, 500).map((line) => {
      const raw = line.trim();
      if (!raw) return null;
      const parts = raw.split(/\s+—\s+|\s+-\s+/);
      const label = parts.length > 1 ? parts[0] : '';
      const when = parts.length > 1 ? parts.slice(1).join(' — ') : raw;
      const ms = parseNatural(when, tz) ?? (() => { const d = new Date(when); return Number.isNaN(d.getTime()) ? null : d.getTime(); })();
      return { label, when, ms };
    });
  }, [lines, tz]);
  const out = rows.filter(Boolean).map((r: any) => r.ms == null ? `# ${r.label || r.when} — could not parse` : `${r.label ? r.label + ': ' : ''}<t:${Math.floor(r.ms / 1000)}:F> (<t:${Math.floor(r.ms / 1000)}:R>)`).join('\n');
  return (
    <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
      <p className="text-neutral-500 dark:text-neutral-400">One per line: <code className="font-mono">Label — tomorrow 8pm</code> or just a date/time. Up to 500 lines. Natural language and plain dates both work; unparsable lines are flagged, not dropped.</p>
      <textarea rows={8} value={lines} onChange={(e) => setLines(e.currentTarget.value)} className="input-field font-mono" />
      <div className="space-y-1.5">
        {rows.filter(Boolean).map((r: any, i: number) => (
          <div key={i} className="flex justify-between gap-2 rounded-lg border px-2.5 py-1.5">
            <span className="truncate">{r.label || r.when}</span>
            <span className="shrink-0 font-mono">{r.ms == null ? '⚠ unparsable' : fmtPreview(r.ms, 'f', tz, hour12, dateOrder)}</span>
          </div>
        ))}
      </div>
      <pre className="max-h-64 overflow-auto rounded-xl border bg-neutral-50 dark:bg-[#111116] p-3 font-mono whitespace-pre-wrap">{out || 'Nothing to generate yet.'}</pre>
      <div className="flex gap-2">
        <button type="button" className="btn-primary" onClick={() => { navigator.clipboard.writeText(out); setCopied('Copied all!'); setTimeout(() => setCopied(''), 1400); }}>Copy all</button>
        <button type="button" className="btn-secondary" onClick={() => downloadBlob(new Blob([out], { type: 'text/plain' }), 'discord-timestamps.txt')}>Download .txt</button>
        {copied && <span className="self-center font-semibold text-emerald-600">{copied}</span>}
      </div>
    </div>
  );
}

// ---------- Event schedule builder ----------
function ScheduleTab({ tz, hour12, dateOrder }: { tz: string; hour12: boolean; dateOrder: string }) {
  const [events, setEvents] = useState<Array<{ name: string; dt: string }>>([
    { name: 'Doors open', dt: toDateTimeLocal(Date.now() + 3600000, tz) },
    { name: 'Game night starts', dt: toDateTimeLocal(Date.now() + 7200000, tz) },
    { name: 'Afterparty', dt: toDateTimeLocal(Date.now() + 14400000, tz) },
  ]);
  const [copied, setCopied] = useState('');
  const msg = events.map((e) => {
    const ms = zonedToUtc(e.dt, tz);
    if (!Number.isFinite(ms)) return `• ${e.name} — (invalid time)`;
    const u = Math.floor(ms / 1000);
    return `• ${e.name}: <t:${u}:F> (<t:${u}:R>)`;
  }).join('\n');
  const preview = events.map((e) => {
    const ms = zonedToUtc(e.dt, tz);
    if (!Number.isFinite(ms)) return `• ${e.name} — (invalid time)`;
    return `• ${e.name}: ${fmtPreview(ms, 'F', tz, hour12, dateOrder)} (${fmtPreview(ms, 'R', tz, hour12, dateOrder)})`;
  }).join('\n');
  return (
    <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
      <p className="text-neutral-500 dark:text-neutral-400">Up to 10 events in one Discord message — each with its own timestamp.</p>
      {events.map((e, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2">
          <input value={e.name} onChange={(ev) => setEvents(events.map((x, j) => j === i ? { ...x, name: ev.currentTarget.value } : x))} placeholder="Event name" className="input-field !w-48" />
          <input type="datetime-local" value={e.dt} onChange={(ev) => setEvents(events.map((x, j) => j === i ? { ...x, dt: ev.currentTarget.value } : x))} className="input-field font-mono !w-56" />
          <button type="button" className="rounded-full border px-2 text-red-600" onClick={() => setEvents(events.filter((_, j) => j !== i))} aria-label="Remove event">×</button>
        </div>
      ))}
      {events.length < 10 && <button type="button" className="btn-secondary !py-1 !text-xs" onClick={() => setEvents([...events, { name: '', dt: toDateTimeLocal(Date.now() + 3600000, tz) }])}>+ Add event</button>}
      <div className="rounded-xl bg-[#313338] p-3 text-[#dbdee1] whitespace-pre-wrap">📅 Schedule{'\n'}{preview}</div>
      <pre className="rounded-xl border bg-neutral-50 dark:bg-[#111116] p-3 font-mono whitespace-pre-wrap">📅 Schedule{'\n'}{msg}</pre>
      <button type="button" className="btn-primary" onClick={() => { navigator.clipboard.writeText(`📅 Schedule\n${msg}`); setCopied('Schedule copied!'); setTimeout(() => setCopied(''), 1400); }}>{copied || 'Copy schedule message'}</button>
    </div>
  );
}

// ---------- Webhook embed JSON builder ----------
function WebhookTab({ unix }: { unix: number }) {
  const [title, setTitle] = useState('Game night');
  const [desc, setDesc] = useState('Join us — it starts soon!');
  const [color, setColor] = useState('#5865f2');
  const [url, setUrl] = useState('');
  const [copied, setCopied] = useState('');
  const embed = {
    embeds: [{
      title: title || undefined,
      description: desc || undefined,
      color: parseInt(color.replace('#', ''), 16) || 0,
      url: url || undefined,
      timestamp: new Date(unix * 1000).toISOString(),
      footer: { text: 'Made with ZeroPDF' },
    }],
  };
  const json = JSON.stringify(embed, null, 2);
  return (
    <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4">
      <p className="text-neutral-500 dark:text-neutral-400">Build a webhook embed with the timestamp from the generator. Note: &lt;t:…&gt; codes do <strong>not</strong> render in embed titles or field names — use them in the description instead.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block space-y-1"><span className="font-medium">Title</span><input value={title} onChange={(e) => setTitle(e.currentTarget.value)} className="input-field" /></label>
        <label className="block space-y-1"><span className="font-medium">Color</span><input type="color" value={color} onChange={(e) => setColor(e.currentTarget.value)} className="input-field !p-1 h-10" /></label>
        <label className="block space-y-1"><span className="font-medium">URL (optional)</span><input value={url} onChange={(e) => setUrl(e.currentTarget.value)} placeholder="https://…" className="input-field" /></label>
      </div>
      <label className="block space-y-1"><span className="font-medium">Description (timestamps work here — e.g. &lt;t:{unix}:F&gt;)</span>
        <textarea rows={3} value={desc} onChange={(e) => setDesc(e.currentTarget.value)} className="input-field" />
      </label>
      <div className="rounded-xl border-l-4 p-3" style={{ borderColor: color, background: '#2b2d31', color: '#dbdee1' }}>
        <div className="font-bold text-white">{title}</div>
        <div className="mt-1">{desc}</div>
        <div className="mt-2 text-[#949ba4]">{new Date(unix * 1000).toLocaleString()}</div>
      </div>
      <pre className="max-h-64 overflow-auto rounded-xl border bg-neutral-50 dark:bg-[#111116] p-3 font-mono whitespace-pre-wrap">{json}</pre>
      <button type="button" className="btn-primary" onClick={() => { navigator.clipboard.writeText(json); setCopied('Embed JSON copied!'); setTimeout(() => setCopied(''), 1400); }}>{copied || 'Copy embed JSON'}</button>
    </div>
  );
}
