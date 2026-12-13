import React, { useEffect, useMemo, useState } from 'react';
import { downloadBlob } from '../lib/sanitize';
import {
  ORIGIN_LABELS, NAME_POOLS, ASIAN_POOLS, ALIASES, WORLDS, NICKNAMES,
  CREW_STYLES, CREW_NAMES, CREW_NOTES, BIZ_TYPES, PLACE_WORDS,
  BIZ_ARCHETYPES, STREET_STYLES, STREET_BANKS, STREET_PLACE_TYPES,
  GANG_STYLES, GANG_TERRITORIES, GANG_PLACES, GANG_LEXICON,
  GANG_MOTTOS, GANG_VIBES, GANG_LOOKS, GANG_RANKS,
} from './rpNameData';

/**
 * GTA roleplay name generators (batch 81): character name, nickname,
 * gang name, crew name, business name and street name. Data banks,
 * defaults and generation logic extracted from the gtatools.net
 * download (static chunks 00077, 00087, 00107) and reimplemented
 * natively in ZeroPDF's theme. Seeded RNG (FNV-1a + mulberry) matches
 * the source, so the same seed and options give the same result.
 * The AI Pro mode on the source gang tool is a paid server feature and
 * is not reproduced; the free generator is complete.
 */

export const RP_NAME_SLUGS = [
  'gta-character-name-generator',
  'gta-nickname-generator',
  'gta-gang-name-generator',
  'gta-crew-name-generator',
  'gta-business-name-generator',
  'gta-street-name-generator',
];

export const labelCls = 'block text-xs font-medium mb-1';
const cardCls = 'rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4';
const hintCls = 'block text-xs text-neutral-500 mt-1';
export const btnCls = 'min-h-[44px] rounded-lg border px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
const btnOn = 'border-blue-600 bg-blue-600/10 font-semibold';
export const btnOff = 'border-neutral-200 dark:border-neutral-800';
export const inputCls = 'input-field text-xs';

/* ---------------- seeded RNG (same algorithm as the source) ---------------- */

export interface Rng {
  next: () => number;
  int: (lo: number, hi: number) => number;
  pick: <T>(arr: readonly T[]) => T;
  pickN: <T>(arr: readonly T[], n: number) => T[];
  chance: (p: number) => boolean;
}

function rngFromState(state: number): Rng {
  let t = state >>> 0;
  const next = () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let e = Math.imul(t ^ (t >>> 15), 1 | t);
    e ^= e + Math.imul(e ^ (e >>> 7), 61 | e);
    return ((e ^ (e >>> 14)) >>> 0) / 0x100000000;
  };
  const shuffle = <T,>(arr: readonly T[]): T[] => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  return {
    next,
    int: (lo, hi) => Math.floor(next() * (hi - lo + 1)) + lo,
    pick: (arr) => arr[Math.floor(next() * arr.length) % arr.length],
    pickN: (arr, n) => shuffle(arr).slice(0, Math.max(0, Math.min(n, arr.length))),
    chance: (p) => next() < p,
  };
}

export function makeRng(seed: string): Rng {
  let h = 0x811c9dc5;
  const s = seed || 'leonida';
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = (0x1000193 * h) >>> 0;
  }
  return rngFromState(h >>> 0);
}

const randomSeed = () => Math.random().toString(36).slice(2, 10);
export const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
export const clean = (s: string) => s.trim().replace(/\s+/g, ' ');
const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const possessive = (s: string) => (/s$/i.test(s) ? `${s}'` : `${s}'s`);
const ordinal = (n: number) => {
  const t = ['th', 'st', 'nd', 'rd'];
  const a = n % 100;
  return `${n}${t[(a - 20) % 10] ?? t[a] ?? t[0]}`;
};

export type Setting = 'leonida' | 'los-santos';
export const SETTINGS: Array<[Setting, string]> = [
  ['leonida', 'Leonida (GTA 6)'],
  ['los-santos', 'Los Santos (FiveM)'],
];

/* ---------------- people ---------------- */

const ORIGINS = Object.keys(ORIGIN_LABELS) as Array<keyof typeof ORIGIN_LABELS>;
type Origin = (typeof ORIGINS)[number];

interface Person { first: string; last: string; full: string; gender: 'male' | 'female'; origin: Origin }

export function makePerson(rng: Rng, opts: { gender?: string; origin?: string; origins?: readonly string[] } = {}): Person {
  const gender = opts.gender && opts.gender !== 'any' ? (opts.gender as 'male' | 'female') : rng.chance(0.5) ? 'male' : 'female';
  const origin = (opts.origin && opts.origin !== 'any'
    ? opts.origin
    : rng.pick(opts.origins?.length ? opts.origins : ORIGINS)) as Origin;
  const pool = origin === 'asian'
    ? ASIAN_POOLS[rng.pick(Object.keys(ASIAN_POOLS) as Array<keyof typeof ASIAN_POOLS>)]
    : NAME_POOLS[origin as keyof typeof NAME_POOLS];
  const first = rng.pick(gender === 'male' ? pool.male : pool.female);
  let last: string = rng.pick(pool.last);
  if (origin === 'eastern-european' && gender === 'female' && /(ov|ev|in)$/.test(last)) last = `${last}a`;
  return { first, last, full: `${first} ${last}`, gender, origin };
}

const aliasesFor = (setting: Setting) =>
  ALIASES.filter((a) => !('only' in a && a.only) || (a as { only?: string }).only === setting);

/* ---------------- sheet model + exports ---------------- */

export type Block =
  | { type: 'text'; title: string; text: string }
  | { type: 'fields'; title: string; rows: Array<{ label: string; value: string }> }
  | { type: 'options'; title: string; items: Array<{ name: string; note?: string; tag?: string }> }
  | { type: 'bullets'; title: string; items: string[] };

export interface Sheet {
  title?: string;
  kicker?: string;
  lead?: string;
  tags?: string[];
  blocks: Block[];
  short: string;
  data: unknown;
}

function sheetText(sheet: Sheet, md: boolean): string {
  const out: string[] = [];
  if (sheet.title) out.push(md ? `# ${sheet.title}` : sheet.title, '');
  if (sheet.kicker) out.push(md ? `*${sheet.kicker}*` : sheet.kicker, '');
  if (sheet.lead) out.push(sheet.lead, '');
  if (sheet.tags?.length) out.push(sheet.tags.join(' · '), '');
  for (const b of sheet.blocks) {
    out.push(md ? `## ${b.title}` : b.title, '');
    if (b.type === 'text') out.push(b.text);
    if (b.type === 'fields') for (const r of b.rows) out.push(`${r.label}: ${r.value}`);
    if (b.type === 'options') for (const i of b.items) out.push(`- ${i.name}${i.tag ? ` [${i.tag}]` : ''}${i.note ? ` — ${i.note}` : ''}`);
    if (b.type === 'bullets') for (const i of b.items) out.push(`- ${i}`);
    out.push('');
  }
  return out.join('\n').trimEnd() + '\n';
}

/* ---------------- shared controls ---------------- */

export function Seg({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void; options: Array<[string, string]>;
}) {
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

export function SeedRow({ seed, setSeed }: { seed: string; setSeed: (s: string) => void }) {
  const [draft, setDraft] = useState(seed);
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="block">
        <span className={labelCls}>Seed</span>
        <input className={`${inputCls} font-mono`} value={draft} aria-label="Seed"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => draft.trim() && setSeed(draft.trim())}
          onKeyDown={(e) => { if (e.key === 'Enter' && draft.trim()) setSeed(draft.trim()); }} />
        <span className={hintCls}>Same seed and options give the same result.</span>
      </label>
      <button type="button" className="btn-primary min-h-[44px] text-xs"
        onClick={() => { const s = randomSeed(); setDraft(s); setSeed(s); }}>Reroll</button>
    </div>
  );
}

export function ExportRow({ sheet, fileBase }: { sheet: Sheet; fileBase: string }) {
  const [msg, setMsg] = useState('');
  const copy = async (text: string, label: string) => {
    try { await navigator.clipboard.writeText(text); setMsg(label); }
    catch { setMsg('Copy failed — clipboard unavailable'); }
    window.setTimeout(() => setMsg(''), 2200);
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="btn-primary min-h-[44px] text-xs" onClick={() => copy(sheetText(sheet, false), 'Copied')}>Copy</button>
      <button type="button" className={`${btnCls} ${btnOff}`}
        onClick={() => downloadBlob(new Blob([sheetText(sheet, false)], { type: 'text/plain' }), `${fileBase}.txt`)}>.txt</button>
      <button type="button" className={`${btnCls} ${btnOff}`}
        onClick={() => downloadBlob(new Blob([sheetText(sheet, true)], { type: 'text/markdown' }), `${fileBase}.md`)}>.md</button>
      <button type="button" className={`${btnCls} ${btnOff}`}
        onClick={() => copy(JSON.stringify(sheet.data, null, 2), 'JSON copied')}>Copy JSON</button>
      {msg && <span className="text-xs text-emerald-600 dark:text-emerald-400" role="status">{msg}</span>}
    </div>
  );
}

export function SheetView({ sheet }: { sheet: Sheet }) {
  return (
    <div className={cardCls}>
      {sheet.kicker && <p className="text-xs font-medium text-neutral-500">{sheet.kicker}</p>}
      {sheet.title && <h3 className="text-xl font-bold leading-snug">{sheet.title}</h3>}
      {sheet.lead && <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">{sheet.lead}</p>}
      {sheet.tags && sheet.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {sheet.tags.map((t) => (
            <span key={t} className="rounded-full border border-neutral-200 dark:border-neutral-800 px-2.5 py-1 text-xs">{t}</span>
          ))}
        </div>
      )}
      {sheet.blocks.map((b) => (
        <div key={b.title} className="mt-4">
          <h4 className="text-xs font-semibold">{b.title}</h4>
          {b.type === 'text' && <p className="mt-1 text-sm">{b.text}</p>}
          {b.type === 'fields' && (
            <dl className="mt-1 grid gap-2 sm:grid-cols-2">
              {b.rows.map((r) => (
                <div key={r.label} className="rounded-xl bg-neutral-50 dark:bg-neutral-900/60 p-3">
                  <dt className="text-xs text-neutral-500">{r.label}</dt>
                  <dd className="mt-0.5 text-sm font-medium">{r.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {b.type === 'options' && (
            <ul className="mt-1 divide-y divide-neutral-100 dark:divide-neutral-800">
              {b.items.map((i, k) => (
                <li key={`${i.name}-${k}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2">
                  <span className="text-sm font-semibold">{i.name}</span>
                  {i.tag && <span className="rounded bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 font-mono text-xs">{i.tag}</span>}
                  {i.note && <span className="text-xs text-neutral-500">{i.note}</span>}
                </li>
              ))}
            </ul>
          )}
          {b.type === 'bullets' && (
            <ul className="mt-1 space-y-1">
              {b.items.map((i) => <li key={i} className="font-mono text-sm">{i}</li>)}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

export function Recent({ items, onPick }: { items: Array<{ seed: string; short: string }>; onPick: (seed: string) => void }) {
  if (!items.length) return null;
  return (
    <div>
      <span className={labelCls}>Recent</span>
      <div className="flex flex-wrap gap-2">
        {items.map((r, i) => (
          <button key={`${r.seed}-${i}`} type="button" onClick={() => onPick(r.seed)}
            className={`${btnCls} ${btnOff}`}>{r.short}</button>
        ))}
      </div>
    </div>
  );
}

/** Tracks the last eight distinct seeds shown, newest first. */
export function useRecent(seed: string, short: string) {
  const [items, setItems] = useState<Array<{ seed: string; short: string }>>([]);
  useEffect(() => {
    setItems((prev) => [{ seed, short }, ...prev.filter((p) => p.seed !== seed)].slice(0, 8));
  }, [seed, short]);
  return items;
}

/* ---------------- character name ---------------- */

function genCharacterName(seed: string, gender: string, origin: string, variant: string): Sheet {
  const rng = makeRng(`${seed}:name`);
  const person = makePerson(rng, { gender, origin });
  const aliases = aliasesFor('leonida');
  const withAlias = variant !== 'plain';
  const alias = withAlias ? rng.pick(aliases) : null;
  const title = alias ? `${person.first} "${alias.name}" ${person.last}` : person.full;
  const seen = new Set([person.full]);
  const more: Array<{ name: string; note: string }> = [];
  for (let i = 0; more.length < 6 && i < 20; i++) {
    const r = makeRng(`${seed}:more:${i}`);
    const p = makePerson(r, { gender, origin });
    if (seen.has(p.full)) continue;
    seen.add(p.full);
    const a = withAlias ? r.pick(aliases).name : null;
    more.push({ name: a ? `${p.first} "${a}" ${p.last}` : p.full, note: ORIGIN_LABELS[p.origin] });
  }
  const first = squash(person.first);
  const last = squash(person.last);
  const handles = [
    alias ? `@${squash(alias.name)}.${last}` : `@${first}.${last}`,
    `@${first}${last.slice(0, 1)}${rng.int(2, 99)}`,
    `@real${first}${last}`,
  ];
  return {
    title,
    lead: alias ? `aka “${alias.name}”` : undefined,
    tags: [ORIGIN_LABELS[person.origin], person.gender === 'male' ? 'Male' : 'Female'],
    blocks: [
      { type: 'fields', title: 'Name', rows: [{ label: 'First', value: person.first }, { label: 'Last', value: person.last }] },
      ...(alias ? [{ type: 'text' as const, title: 'Street name', text: `“${alias.name}”: ${person.first} ${alias.why}.` }] : []),
      { type: 'options', title: 'More names', items: more },
      { type: 'bullets', title: 'Phone and social handles', items: handles },
    ],
    short: title,
    data: {
      first: person.first, last: person.last, full: title, alias: alias?.name ?? null,
      origin: ORIGIN_LABELS[person.origin], gender: person.gender,
      more: more.map((m) => m.name), handles,
    },
  };
}

function CharacterNameTool() {
  const [seed, setSeed] = useState('vn13dzwi');
  const [gender, setGender] = useState('any');
  const [origin, setOrigin] = useState('any');
  const [variant, setVariant] = useState('alias');
  const sheet = useMemo(() => genCharacterName(seed, gender, origin, variant), [seed, gender, origin, variant]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Gender" value={gender} onChange={setGender}
          options={[['any', 'Any'], ['male', 'Male'], ['female', 'Female']]} />
        <Seg label="Street name" value={variant} onChange={setVariant}
          options={[['alias', 'With street name'], ['plain', 'No street name']]} />
      </div>
      <Seg label="Background" value={origin} onChange={setOrigin}
        options={[['any', 'Any'], ...ORIGINS.map((o) => [o, ORIGIN_LABELS[o]] as [string, string])]} />
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="character-name" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- nickname ---------------- */

const VIBES: Array<[string, string]> = [
  ['criminal', 'Criminal'], ['official', 'Official'], ['street', 'Street'], ['luxury', 'Luxury'],
];

function shortForm(name: string): string {
  const m = name.match(/^[^aeiouy]*[aeiouy]+[^aeiouy]?/i);
  return cap((m ? m[0] : name.slice(0, 3)).toLowerCase());
}

function genNickname(seed: string, vibe: string, focus: string): Sheet {
  const rng = makeRng(`${seed}:nick:${vibe}`);
  let fromName: Array<{ name: string; why: string }> = [];
  if (focus.trim()) {
    const parts = clean(focus).split(' ').filter(Boolean);
    if (parts.length) {
      const first = cap(parts[0].toLowerCase());
      const last = parts.length > 1 ? cap(parts[parts.length - 1].toLowerCase()) : '';
      const initials = parts.map((p) => p[0].toUpperCase()).join('.') + '.';
      const shortFirst = shortForm(first);
      const shortLast = last ? shortForm(last) : shortFirst;
      if (vibe === 'criminal') fromName = [
        { name: initials, why: 'Initials only. Nothing to put in a report' },
        { name: shortLast, why: 'What the crew shouts across a parking lot' },
      ];
      else if (vibe === 'official') fromName = [
        { name: last ? `Iron ${last}` : `Iron ${first}`, why: 'The name on the badge, with a reputation attached' },
        { name: initials.replace(/\./g, ''), why: 'Radio shorthand that stuck' },
      ];
      else if (vibe === 'street') fromName = [
        { name: `${rng.chance(0.5) ? 'Big' : 'Lil'} ${shortFirst}`, why: 'Every block has one' },
        { name: `${shortFirst}-${shortFirst}`, why: 'What family has called them since they were a kid' },
      ];
      else fromName = [
        { name: `Don ${last || first}`, why: 'Said with respect, or with a smirk' },
        { name: `Mr. ${last || first}`, why: 'Only the valet and the bank call them that' },
      ];
    }
  }
  const bank = NICKNAMES[vibe as keyof typeof NICKNAMES];
  const items = [...fromName, ...rng.pickN(bank, 8 - fromName.length)]
    .map((n) => ({ name: n.name, note: n.why }));
  return {
    blocks: [{ type: 'options', title: 'Nickname Options', items }],
    short: items.slice(0, 3).map((i) => i.name).join(', '),
    data: { vibe, nicknames: items.map((i) => ({ nickname: i.name, why: i.note })) },
  };
}

function NicknameTool() {
  const [seed, setSeed] = useState('eayj6tkk');
  const [vibe, setVibe] = useState('criminal');
  const [focus, setFocus] = useState('');
  const sheet = useMemo(() => genNickname(seed, vibe, focus), [seed, vibe, focus]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <Seg label="Vibe" value={vibe} onChange={setVibe} options={VIBES} />
      <label className="block max-w-sm">
        <span className={labelCls}>Character name (optional)</span>
        <input className={inputCls} value={focus} placeholder="e.g. Marcus Delgado"
          onChange={(e) => setFocus(e.target.value)} />
        <span className={hintCls}>Adds nicknames made from the name.</span>
      </label>
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="nicknames" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- crew name ---------------- */

function crewTag(name: string): string {
  const words = name.replace(/^the /i, '').split(/[\s-]+/).filter((w) => /[a-z0-9]/i.test(w));
  if (words.length >= 2) return words.map((w) => w[0].toUpperCase()).join('').slice(0, 4);
  return (words[0] ?? 'CREW').replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase();
}

function genCrewName(seed: string, setting: Setting, style: string, focus: string): Sheet {
  const rng = makeRng(`${seed}:crewname`);
  const keyword = clean(focus);
  const styleIds = CREW_STYLES.map((s) => s.id);
  const chosen = styleIds.includes(style as never) ? style : null;
  const pool = (chosen ? [chosen] : styleIds).flatMap((id) =>
    CREW_NAMES[id as keyof typeof CREW_NAMES][setting].map((name) => ({ name, style: id })));
  const picked = rng.pickN(pool, keyword ? 5 : 8);
  if (keyword) {
    const k = cap(keyword);
    const st = chosen ?? 'street';
    picked.unshift(
      { name: `${k} Crew`, style: st },
      { name: `The ${k} Click`, style: st },
      { name: `${k} Syndicate`, style: st },
    );
  }
  const items = picked.map((p) => ({
    name: p.name,
    tag: crewTag(p.name),
    note: `${CREW_STYLES.find((s) => s.id === p.style)?.label}. ${rng.pick(CREW_NOTES[p.style as keyof typeof CREW_NOTES])}`,
  }));
  return {
    blocks: [{ type: 'options', title: 'Options', items }],
    short: items.slice(0, 2).map((i) => i.name).join(', '),
    data: items.map((i) => ({ name: i.name, tag: i.tag, note: i.note })),
  };
}

function CrewNameTool() {
  const [seed, setSeed] = useState('dffmkoy5');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [style, setStyle] = useState('any');
  const [focus, setFocus] = useState('');
  const sheet = useMemo(() => genCrewName(seed, setting, style, focus), [seed, setting, style, focus]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <label className="block">
          <span className={labelCls}>Keyword (optional)</span>
          <input className={inputCls} value={focus} placeholder="e.g. Ghost, Tide, Neon"
            onChange={(e) => setFocus(e.target.value)} />
          <span className={hintCls}>Adds names built around your word.</span>
        </label>
      </div>
      <Seg label="Style" value={style} onChange={setStyle}
        options={[['any', 'Any'], ...CREW_STYLES.map((s) => [s.id, s.label] as [string, string])]} />
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="crew-names" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- business name ---------------- */

function fillTemplate(tpl: string, rng: Rng, place: string, owner: Person): string {
  return tpl.replace(/\{pick:([^}]*)\}|\{(place|first|last|ownerFirst|ownerLast)\}/g, (_m, picks, slot) => {
    if (picks) return rng.pick(picks.split('|'));
    if (slot === 'place') return place;
    if (slot === 'first') return owner.first;
    if (slot === 'last') return owner.last;
    if (slot === 'ownerFirst') return possessive(owner.first);
    return possessive(owner.last);
  });
}

function genBusinessName(seed: string, setting: Setting, type: string, focus: string): Sheet {
  const world = WORLDS[setting];
  const rng = makeRng(`${seed}:bizname`);
  const keyword = clean(focus);
  const pickArchetype = () => {
    const wanted = BIZ_TYPES.some((t) => t.id === type) ? type : null;
    const pool = BIZ_ARCHETYPES.filter((a) =>
      (!('only' in a && a.only) || (a as { only?: string }).only === setting)
      && (!wanted || a.cat === wanted));
    const filtered = setting === 'los-santos'
      ? pool.filter((a) => a.cat !== 'marine' || rng.chance(0.3))
      : pool;
    return rng.pick(filtered.length ? filtered : pool);
  };
  const placeWord = (placeName: string) => (rng.chance(0.6)
    ? placeName.replace(/^the /i, '').replace(/^(Mount|Port|Downtown) /, '').replace(/ (Island|Hills|Hill|Bay|Flats)$/, '')
    : rng.pick(PLACE_WORDS[setting]));
  const placeFor = (arch: (typeof BIZ_ARCHETYPES)[number]) => {
    const places = world.places.filter((p) => (arch.where as readonly string[]).includes(p.type));
    const city = world.places.filter((p) => ['beach', 'downtown', 'neighborhood', 'port', 'island', 'hills', 'industrial'].includes(p.type));
    return rng.pick(places.length ? places : city);
  };
  const ownerFor = (arch: (typeof BIZ_ARCHETYPES)[number]) =>
    makePerson(rng, { origins: 'owners' in arch ? (arch.owners as readonly string[]) : undefined });

  const seen = new Set<string>();
  const items: Array<{ name: string; note: string; tag: string }> = [];
  if (keyword) {
    const k = cap(keyword);
    const arch = pickArchetype();
    for (const name of [`The ${k} Room`, `${k} & Co.`, `${placeWord(placeFor(arch).name)} ${k}`]) {
      seen.add(name);
      items.push({ name, note: rng.pick(arch.taglines), tag: cap(arch.label) });
    }
  }
  for (let i = 0; items.length < 8 && i < 60; i++) {
    const arch = pickArchetype();
    const name = fillTemplate(rng.pick(arch.names), rng, placeWord(placeFor(arch).name), ownerFor(arch));
    if (seen.has(name)) continue;
    seen.add(name);
    items.push({ name, note: rng.pick(arch.taglines), tag: cap(arch.label) });
  }
  return {
    blocks: [{ type: 'options', title: 'Options', items }],
    short: items.slice(0, 2).map((i) => i.name).join(', '),
    data: items.map((i) => ({ name: i.name, tagline: i.note, type: i.tag })),
  };
}

function BusinessNameTool() {
  const [seed, setSeed] = useState('5wgdihk8');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [type, setType] = useState('any');
  const [focus, setFocus] = useState('');
  const sheet = useMemo(() => genBusinessName(seed, setting, type, focus), [seed, setting, type, focus]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
        <label className="block">
          <span className={labelCls}>Keyword (optional)</span>
          <input className={inputCls} value={focus} placeholder="e.g. Marlin, Velvet, Taco"
            onChange={(e) => setFocus(e.target.value)} />
          <span className={hintCls}>Adds names built around your word.</span>
        </label>
      </div>
      <Seg label="Type" value={type} onChange={setType}
        options={[['any', 'Any'], ...BIZ_TYPES.map((t) => [t.id, t.label] as [string, string])]} />
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="business-names" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- street name ---------------- */

function streetName(rng: Rng, setting: Setting, style: string): string {
  if (style === 'numbered') {
    return setting === 'los-santos'
      ? `Route ${rng.pick([13, 15, 22, 41, 54, 67, 71, 88])}`
      : `${rng.pick(['Northwest', 'Northeast', 'Southwest', 'Southeast'])} ${ordinal(rng.int(2, 199))} ${rng.pick(['Street', 'Avenue', 'Court', 'Terrace'])}`;
  }
  const bank = STREET_BANKS[setting][style as keyof (typeof STREET_BANKS)['leonida']]
    ?? STREET_BANKS[setting].residential;
  return `${rng.pick(bank.first)} ${rng.pick(bank.suffix)}`;
}

function genStreetName(seed: string, setting: Setting, style: string): Sheet {
  const world = WORLDS[setting];
  const rng = makeRng(`${seed}:street`);
  const styleIds = STREET_STYLES.map((s) => s.id);
  const chosen = styleIds.includes(style as never) ? style : rng.pick(styleIds);
  const street = streetName(rng, setting, chosen);
  let cross = streetName(rng, setting, chosen === 'numbered' ? 'residential' : chosen);
  if (cross === street) cross = streetName(rng, setting, 'downtown');
  const placeTypes = STREET_PLACE_TYPES[chosen as keyof typeof STREET_PLACE_TYPES];
  const places = world.places.filter((p) => (placeTypes as readonly string[]).includes(p.type));
  const place = rng.pick(places.length ? places : world.places);
  const [spotA, spotB, spotC] = rng.pickN(place.spots, 3);
  const number = rng.int(100, 9800);
  const directions = [
    `Take ${rng.pick(world.highways)} to the ${place.name.replace(/^the /, '')} exit, pass ${spotA}, and it's the first right after ${spotB}.`,
    `It runs behind ${spotA}. Look for ${spotB} on the corner; the street sign's been stolen twice.`,
  ];
  if (chosen !== 'rural') {
    directions.push(`From ${spotA}, head two blocks toward ${world.water}, then take a left after ${spotB}. If you hit ${spotC}, you've gone too far.`);
  }
  const where = place.area === world.city ? `${place.name}, ${world.city}` : `${cap(place.name)}, ${world.state}`;
  const more: Array<{ name: string }> = [];
  const seen = new Set([street]);
  for (let i = 0; more.length < 8 && i < 40; i++) {
    const name = streetName(rng, setting, styleIds.includes(style as never) ? chosen : rng.pick(styleIds));
    if (seen.has(name)) continue;
    seen.add(name);
    more.push({ name });
  }
  const unit = rng.pick(['1-ADAM-12', '2-LINCOLN-18', '4-KING-7', '3-DAVID-20']);
  return {
    kicker: 'Street',
    title: street,
    lead: `${number} ${street}, ${where}`,
    tags: [STREET_STYLES.find((s) => s.id === chosen)?.label ?? '', place.name],
    blocks: [
      { type: 'text', title: 'Directions', text: cap(rng.pick(directions)) },
      {
        type: 'fields', title: 'Use it', rows: [
          { label: 'Cross street', value: cross },
          { label: 'Address', value: `${number} ${street}, Apt ${rng.int(1, 4)}${rng.pick(['A', 'B', 'C'])}` },
          { label: 'Dispatch', value: `“${unit}, respond to ${street} and ${cross}, report of shots fired.”` },
        ],
      },
      { type: 'options', title: 'More street names', items: more },
    ],
    short: street,
    data: { street, cross, address: `${number} ${street}`, area: place.name, more: more.map((m) => m.name) },
  };
}

function StreetNameTool() {
  const [seed, setSeed] = useState('6drvqmnq');
  const [setting, setSetting] = useState<Setting>('leonida');
  const [style, setStyle] = useState('any');
  const sheet = useMemo(() => genStreetName(seed, setting, style), [seed, setting, style]);
  const recent = useRecent(seed, sheet.short);
  return (
    <div className="space-y-4">
      <Seg label="Setting" value={setting} onChange={(v) => setSetting(v as Setting)} options={SETTINGS} />
      <Seg label="Style" value={style} onChange={setStyle}
        options={[['any', 'Any'], ...STREET_STYLES.map((s) => [s.id, s.label] as [string, string])]} />
      <SeedRow seed={seed} setSeed={setSeed} />
      <SheetView sheet={sheet} />
      <ExportRow sheet={sheet} fileBase="street-name" />
      <Recent items={recent} onPick={setSeed} />
    </div>
  );
}

/* ---------------- gang name ---------------- */

type GangStyle = keyof typeof GANG_STYLES;
type GangMap = 'ls' | 'vc';

interface Gang {
  id: string;
  style: GangStyle;
  name: string;
  tag: string;
  territory: string;
  motto: string;
  vibe: string;
  look: string;
  ranks: readonly string[];
}

const GANG_STYLE_ORDER: GangStyle[] = ['street', 'mafia', 'motor', 'cartel', 'asian', 'custom'];

function gangTag(name: string, cartel: boolean): string {
  const skip = new Set(['the', 'of', 'de', 'del', 'and', '&']);
  const words = name.split(/\s+/).filter((w) => w && !skip.has(w.toLowerCase())
    && !(cartel && ['la', 'los', 'las'].includes(w.toLowerCase())));
  let tag = words.map((w) => (w === 'MC' ? 'MC' : w.replace(/[^\p{L}\p{N}]/gu, '').charAt(0))).join('').toUpperCase();
  if (tag.length < 2) tag = (words[0] ?? name).replace(/[^\p{L}\p{N}]/gu, '').slice(0, 3).toUpperCase();
  return tag.slice(0, 4);
}

function makeGang(style: GangStyle, map: GangMap, keyword: string, rand: () => number, id: string): Gang & { root: string } {
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
  const word = keyword.replace(/[^\p{L}\p{N}' -]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24)
    .split(' ').map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
  const lex = GANG_LEXICON;
  let root = '';
  let name = '';
  let territory = '';
  let area = '';
  if (style === 'street') {
    const t = pick(GANG_TERRITORIES[map]);
    root = t.name;
    name = `${word || t.name} ${pick(lex.streetSuffix)}`;
    territory = t.area.startsWith(t.name) ? t.area : `${t.name}, ${t.area}`;
    area = t.area;
  } else if (style === 'mafia') {
    root = pick(lex.mafiaNames);
    name = `The ${word || root} ${pick(lex.mafiaSuffix)}`;
  } else if (style === 'motor') {
    root = pick(lex.motorAdj);
    name = `${word || root} ${pick(lex.motorSuffix)}`;
  } else if (style === 'cartel') {
    const r = rand();
    if (word) {
      root = r < 0.5 ? 'cartel' : 'familia';
      name = r < 0.5 ? `Cartel ${word}` : `La Familia ${word}`;
    } else if (r < 0.35) {
      root = pick(lex.cartelRegion);
      name = `Cartel ${root}`;
    } else if (r < 0.6) {
      root = pick(lex.cartelAnimals);
      name = `Los ${root}`;
    } else {
      root = pick(lex.cartelFamilies);
      name = r < 0.8 ? `La Familia ${root}` : `${root} Cartel`;
    }
  } else if (style === 'asian') {
    root = pick(lex.asianNoun);
    name = `${word || pick(lex.asianAdj)} ${root} ${pick(lex.asianSuffix)}`;
  } else {
    root = pick(word ? lex.customSuffix : lex.customAdj);
    name = word ? `The ${word} ${root}` : `The ${root} ${pick(lex.customSuffix)}`;
  }
  if (!territory) {
    territory = pick(GANG_PLACES[style as keyof typeof GANG_PLACES][map]);
    area = territory;
  }
  return {
    id, style, name, root,
    tag: gangTag(name, style === 'cartel'),
    territory,
    motto: pick(GANG_MOTTOS[style]),
    vibe: pick(GANG_VIBES[style]).replace('{territory}', area),
    look: pick(GANG_LOOKS[style]),
    ranks: GANG_RANKS[style],
  };
}

function rollGangs(style: GangStyle, map: GangMap, keyword: string, pinned: Gang[], rand: () => number): Gang[] {
  const names = new Set(pinned.map((g) => g.name));
  const roots = new Set<string>();
  const out: Gang[] = [];
  for (let i = 0; out.length < 6 - pinned.length && i < 120; i++) {
    const { root, ...gang } = makeGang(style, map, keyword, rand, `g-${Date.now()}-${i}-${Math.floor(rand() * 1e6)}`);
    if (names.has(gang.name)) continue;
    if (roots.has(root) && i < 60) continue;
    names.add(gang.name);
    roots.add(root);
    out.push(gang);
  }
  return [...pinned, ...out];
}

const gangKey = (name: string) =>
  (name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/^the\s+/, '').replace(/[^a-z0-9]/g, '') || 'gang').slice(0, 40);
const luaQuote = (s: string) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
const sqlQuote = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;

function qbcoreGangs(gangs: Gang[]): string {
  const body = gangs.map((g) => {
    const grades = g.ranks.map((r, i) =>
      `            ['${i}'] = { name = ${luaQuote(r)}${i === g.ranks.length - 1 ? ', isboss = true' : ''} },`).join('\n');
    return `    ['${gangKey(g.name)}'] = {\n        label = ${luaQuote(g.name)},\n        grades = {\n${grades}\n        },\n    },`;
  }).join('\n');
  return `-- qb-core/shared/gangs.lua: paste inside QBShared.Gangs = { ... }\n${body}\n`;
}

function esxGangs(gangs: Gang[]): string {
  const jobs = gangs.map((g) => `  (${sqlQuote(gangKey(g.name))}, ${sqlQuote(g.name)}, 1)`).join(',\n');
  const grades = gangs.flatMap((g) => g.ranks.map((r, i) =>
    `  (${sqlQuote(gangKey(g.name))}, ${i}, ${sqlQuote(r.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'member')}, ${sqlQuote(r)}, 0, '{}', '{}')`)).join(',\n');
  return `-- ESX: gangs as whitelisted jobs (use them as job or job2)\nINSERT INTO \`jobs\` (\`name\`, \`label\`, \`whitelisted\`) VALUES\n${jobs};\n\nINSERT INTO \`job_grades\` (\`job_name\`, \`grade\`, \`name\`, \`label\`, \`salary\`, \`skin_male\`, \`skin_female\`) VALUES\n${grades};\n`;
}

function GangNameTool() {
  const [style, setStyle] = useState<GangStyle>('street');
  const [map, setMap] = useState<GangMap>('ls');
  const [keyword, setKeyword] = useState('');
  const [gangs, setGangs] = useState<Gang[]>(() =>
    rollGangs('street', 'ls', '', [], rngFromState(1117).next));
  const [pinned, setPinned] = useState<Set<string>>(new Set());
  const [framework, setFramework] = useState<'qb' | 'esx'>('qb');
  const [msg, setMsg] = useState('');

  const reroll = (nextStyle = style, nextMap = map, nextKeyword = keyword, keepPinned = true) => {
    const keep = keepPinned ? gangs.filter((g) => pinned.has(g.id)) : [];
    setGangs(rollGangs(nextStyle, nextMap, nextKeyword, keep, makeRng(randomSeed()).next));
    if (!keepPinned) setPinned(new Set());
  };
  const copy = async (text: string, label: string) => {
    try { await navigator.clipboard.writeText(text); setMsg(label); }
    catch { setMsg('Copy failed — clipboard unavailable'); }
    window.setTimeout(() => setMsg(''), 2200);
  };
  const listText = gangs.map((g) =>
    `${g.name} [${g.tag}]\nTerritory: ${g.territory}\nMotto: ${g.motto}\n${g.vibe}\nLook: ${g.look}\nRanks: ${g.ranks.join(' › ')}`).join('\n\n');
  const exportCode = framework === 'qb' ? qbcoreGangs(gangs) : esxGangs(gangs);

  return (
    <div className="space-y-4">
      <Seg label="Style" value={style}
        onChange={(v) => { setStyle(v as GangStyle); reroll(v as GangStyle, map, keyword, false); }}
        options={GANG_STYLE_ORDER.map((s) => [s, GANG_STYLES[s].label] as [string, string])} />
      <p className="text-xs text-neutral-500">{GANG_STYLES[style].description}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Seg label="Map" value={map}
          onChange={(v) => { setMap(v as GangMap); reroll(style, v as GangMap, keyword, false); }}
          options={[['ls', 'Los Santos'], ['vc', 'Vice City']]} />
        <label className="block">
          <span className={labelCls}>Word to build around (optional)</span>
          <input className={inputCls} value={keyword} placeholder="e.g. Neon, Forum Drive, Moretti"
            onChange={(e) => setKeyword(e.target.value)} />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-primary min-h-[44px] text-xs" onClick={() => reroll()}>
          Reroll {pinned.size ? `${6 - pinned.size} unpinned` : '6'} gangs
        </button>
        <button type="button" className={`${btnCls} ${btnOff}`} onClick={() => copy(listText, 'Copied all')}>Copy all</button>
        <button type="button" className={`${btnCls} ${btnOff}`}
          onClick={() => downloadBlob(new Blob([listText + '\n'], { type: 'text/plain' }), 'gangs.txt')}>.txt</button>
        {msg && <span className="text-xs text-emerald-600 dark:text-emerald-400" role="status">{msg}</span>}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {gangs.map((g) => {
          const isPinned = pinned.has(g.id);
          return (
            <article key={g.id} className={cardCls}>
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-bold leading-snug">{g.name}</h3>
                <span className="rounded bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 font-mono text-xs">{g.tag}</span>
              </div>
              <dl className="mt-2 space-y-1 text-xs">
                <div><dt className="inline font-semibold">Territory: </dt><dd className="inline">{g.territory}</dd></div>
                <div><dt className="inline font-semibold">Motto: </dt><dd className="inline">“{g.motto}”</dd></div>
                <div><dt className="inline font-semibold">Runs: </dt><dd className="inline">{g.vibe}</dd></div>
                <div><dt className="inline font-semibold">Look: </dt><dd className="inline">{g.look}</dd></div>
                <div><dt className="inline font-semibold">Ranks: </dt><dd className="inline">{g.ranks.join(' › ')}</dd></div>
              </dl>
              <button type="button" aria-pressed={isPinned}
                className={`${btnCls} mt-3 ${isPinned ? btnOn : btnOff}`}
                onClick={() => setPinned((prev) => {
                  const next = new Set(prev);
                  if (next.has(g.id)) next.delete(g.id); else next.add(g.id);
                  return next;
                })}>
                {isPinned ? 'Pinned' : 'Pin'}
              </button>
            </article>
          );
        })}
      </div>
      <details className={cardCls}>
        <summary className="min-h-[44px] cursor-pointer text-sm font-semibold">Add these gangs to your server</summary>
        <div className="mt-3 space-y-3">
          <Seg label="Framework" value={framework} onChange={(v) => setFramework(v as 'qb' | 'esx')}
            options={[['qb', 'QBCore gangs.lua'], ['esx', 'ESX SQL']]} />
          <pre className="max-h-[420px] overflow-auto rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#111116] p-3 font-mono text-xs whitespace-pre">{exportCode}</pre>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary min-h-[44px] text-xs"
              onClick={() => copy(exportCode, 'Config copied')}>Copy config</button>
            <button type="button" className={`${btnCls} ${btnOff}`}
              onClick={() => downloadBlob(new Blob([exportCode], { type: 'text/plain' }),
                framework === 'qb' ? 'gangs.lua' : 'gangs.sql')}>
              Save {framework === 'qb' ? 'gangs.lua' : 'gangs.sql'}
            </button>
          </div>
        </div>
      </details>
    </div>
  );
}

/* ---------------- router ---------------- */

export default function GtaRoleplayNameTools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'gta-character-name-generator': return <CharacterNameTool />;
    case 'gta-nickname-generator': return <NicknameTool />;
    case 'gta-gang-name-generator': return <GangNameTool />;
    case 'gta-crew-name-generator': return <CrewNameTool />;
    case 'gta-business-name-generator': return <BusinessNameTool />;
    case 'gta-street-name-generator': return <StreetNameTool />;
    default: return null;
  }
}
