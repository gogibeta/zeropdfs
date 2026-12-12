import React, { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { downloadBlob } from '../lib/sanitize';
import { ANIM_DATA, VEHICLE_DATA, PED_DATA, PROP_DATA, WEAPON_DATA, NATIVE_DATA } from './fivemDevData';

/**
 * FiveM dev reference tools (batch 79): animation dict browser, custom
 * sound builder, MLO install helper, model dictionary browser and
 * NativeDB search. Datasets, defaults and output logic extracted from
 * the gtatools.net download (static chunks 00076 animations, 00083
 * audio, 00092 MLO, 00045 models, 00018 natives) and reimplemented
 * natively in ZeroPDF's theme. Everything runs in the browser.
 */

export const FIVEM_DEV_SLUGS = [
  'fivem-animation-dict-browser',
  'fivem-audio-editor',
  'fivem-mlo-previewer',
  'fivem-model-dictionary-browser',
  'fivem-native-db-search',
];

const labelCls = 'block text-xs font-medium mb-1';
const cardCls = 'rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0c0c10] p-4';
const hintCls = 'text-xs text-neutral-500 mt-1';
const btnCls = 'min-h-[44px] rounded-lg border px-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
const btnOn = 'border-blue-600 bg-blue-600/10 font-semibold';
const btnOff = 'border-neutral-200 dark:border-neutral-800';
const inputCls = 'input-field text-xs';

const luaStr = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n')}'`;
const flt = (n: number) => {
  const s = (Math.round(100 * (Number.isFinite(n) ? n : 0)) / 100).toString();
  return s.includes('.') ? s : `${s}.0`;
};
let uidSeq = 0;
const uid = () => `u${++uidSeq}`;

/** joaat hash, as GTA/FiveM compute it (lowercase input). */
export function joaat(input: string): number {
  let h = 0;
  const s = input.toLowerCase();
  for (let i = 0; i < s.length; i++) {
    h = (h + s.charCodeAt(i)) >>> 0;
    h = (h + (h << 10)) >>> 0;
    h ^= h >>> 6;
  }
  h = (h + (h << 3)) >>> 0;
  h ^= h >>> 11;
  h = (h + (h << 15)) >>> 0;
  return h >>> 0;
}
export const hashForms = (name: string) => {
  const unsigned = joaat(name);
  return {
    unsigned,
    signed: unsigned > 0x7fffffff ? unsigned - 0x100000000 : unsigned,
    hex: `0x${unsigned.toString(16).toUpperCase().padStart(8, '0')}`,
  };
};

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

function useStarred(key: string): [Set<string>, (id: string) => void] {
  const [starred, setStarred] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem(`zeropdf-starred-${key}`) || '[]')); }
    catch { return new Set(); }
  });
  const toggle = (id: string) => setStarred((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    try { localStorage.setItem(`zeropdf-starred-${key}`, JSON.stringify([...next])); } catch { /* private mode */ }
    return next;
  });
  return [starred, toggle];
}

function StarBtn({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} aria-label={`${on ? 'Unstar' : 'Star'} ${label}`} onClick={(e) => { e.stopPropagation(); onClick(); }}
      className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
      <svg width="16" height="16" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" aria-hidden="true" className={on ? 'text-amber-500' : 'text-neutral-400'}>
        <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.63a2.123 2.123 0 0 0-.611 1.878l1.28 5.385a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l1.28-5.386a2.123 2.123 0 0 0-.611-1.877l-3.736-3.63a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" />
      </svg>
    </button>
  );
}

/* ================= animation dict browser ================= */

interface AnimProp { model: string; bone: number; place: number[] }
interface Anim {
  id: string; label: string; cat: string; kind: string; main: string; clip: string;
  loop?: boolean; move?: boolean; flag?: number; props?: AnimProp[];
  note?: string; usedBy?: string; offset?: number; aLabel?: string;
  b?: { dict: string; clip: string; label: string; flag: number };
}
const ANIMS: Anim[] = (ANIM_DATA as unknown as Array<[string, string, string, string, string, string, Record<string, unknown>]>)
  .map(([id, label, cat, kind, main, clip, extra]) => ({ id, label, cat, kind, main, clip, ...(extra as object) } as Anim));

const ANIM_CATS: Array<[string, string, string]> = [
  ['all', 'All', 'Every animation, walk style and scenario in the list.'],
  ['gestures', 'Gestures', 'Waves, salutes, reactions and celebrations.'],
  ['dances', 'Dances', 'Club and silly dances (all loop).'],
  ['sitting', 'Sit & lie', 'Sitting, lying, sleeping and kneeling. Most need you to line the player up with a seat.'],
  ['idle', 'Idles', 'Standing poses: arms crossed, leaning, waiting.'],
  ['props', 'With props', 'Animations that hold a prop: the prop model, bone and placement are included.'],
  ['police', 'Police & crime', 'Cuffing, hands up, robberies and lockpicking, with the flags the qb-core scripts use.'],
  ['work', 'Jobs & medical', 'Mechanic, EMS, eating and drinking, typing and other job animations.'],
  ['paired', 'Two players', 'Animations with a matching clip for a second player.'],
  ['walks', 'Walk styles', 'Movement clipsets for SET_PED_MOVEMENT_CLIPSET.'],
  ['scenarios', 'Scenarios', 'Built-in scenarios for TASK_START_SCENARIO_IN_PLACE. They bring their own props.'],
];

const FLAG_BITS: Array<[number, string, string]> = [
  [1, 'Loop', 'AF_LOOPING: repeat until stopped.'],
  [2, 'Hold last frame', 'AF_HOLD_LAST_FRAME: freeze on the last frame instead of ending.'],
  [16, 'Upper body only', 'AF_UPPERBODY: the legs keep walking normally.'],
  [32, 'Keep control', 'AF_SECONDARY: the player can still move and act.'],
  [128, 'Stop when moving', 'AF_ABORT_ON_PED_MOVEMENT: ends as soon as the player moves.'],
  [1048576, 'Hide weapon', 'AF_HIDE_WEAPON: holsters the weapon while playing.'],
];

export function defaultAnimFlag(a: Anim): number {
  if (typeof a.flag === 'number') return a.flag;
  return (a.loop ? 1 : 0) + (a.move ? 48 : 0);
}

function animCode(a: Anim, lang: string, flag: number, duration: number, command: string | null): string {
  const flagNames = FLAG_BITS.filter(([bit]) => flag & bit).map(([, label]) => label.toLowerCase());
  const flagNote = flagNames.length ? ` -- ${flag} = ${flagNames.join(' + ')}` : '';
  if (a.kind === 'walk') {
    if (lang === 'lua') return [
      `local clipset = ${luaStr(a.main)}`,
      'RequestAnimSet(clipset)',
      'while not HasAnimSetLoaded(clipset) do Wait(0) end',
      'SetPedMovementClipset(PlayerPedId(), clipset, 0.5)',
      'RemoveAnimSet(clipset)',
      '',
      '-- Back to normal: ResetPedMovementClipset(PlayerPedId(), 0.0)',
      '',
    ].join('\n');
    if (lang === 'js') return [
      'const Delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));',
      '',
      'async function setWalk() {',
      `  const clipset = '${a.main}';`,
      '  RequestAnimSet(clipset);',
      '  while (!HasAnimSetLoaded(clipset)) await Delay(0);',
      '  SetPedMovementClipset(PlayerPedId(), clipset, 0.5);',
      '  RemoveAnimSet(clipset);',
      '}',
      '',
      'setWalk();',
      '',
    ].join('\n');
    return [
      '// Inside your BaseScript class, with: using static CitizenFX.Core.Native.API;',
      'private async Task SetWalk()',
      '{',
      `    string clipset = "${a.main}";`,
      '    RequestAnimSet(clipset);',
      '    while (!HasAnimSetLoaded(clipset)) await Delay(0);',
      '    SetPedMovementClipset(PlayerPedId(), clipset, 0.5f);',
      '    RemoveAnimSet(clipset);',
      '}',
      '',
    ].join('\n');
  }
  if (a.kind === 'scenario') {
    const note = a.note ? `\n${lang === 'lua' ? '--' : '//'} ${a.note}` : '';
    if (lang === 'lua') return `-- ${a.label}${note}\nTaskStartScenarioInPlace(PlayerPedId(), ${luaStr(a.main)}, 0, true)\n\n-- To stop: ClearPedTasks(PlayerPedId())\n`;
    if (lang === 'js') return `// ${a.label}${note}\nTaskStartScenarioInPlace(PlayerPedId(), '${a.main}', 0, true);\n\n// To stop: ClearPedTasks(PlayerPedId());\n`;
    return `// Inside your BaseScript class, with: using static CitizenFX.Core.Native.API;\n// ${a.label}${note}\nTaskStartScenarioInPlace(PlayerPedId(), "${a.main}", 0, true);\n`;
  }
  if (a.kind === 'pair' && a.b) {
    const aFlag = a.flag ?? 0;
    if (lang === 'lua') return [
      '-- Each player runs their own side on their own client.',
      'local function playSide(dict, clip, flag)',
      '    local ped = PlayerPedId()',
      '    RequestAnimDict(dict)',
      '    while not HasAnimDictLoaded(dict) do Wait(0) end',
      '    TaskPlayAnim(ped, dict, clip, 8.0, -8.0, -1, flag, 0.0, false, false, false)',
      '    RemoveAnimDict(dict)',
      'end',
      '',
      `-- ${a.aLabel ?? 'First player'}`,
      `playSide(${luaStr(a.main)}, ${luaStr(a.clip)}, ${aFlag})`,
      '',
      `-- ${a.b.label}`,
      `-- playSide(${luaStr(a.b.dict)}, ${luaStr(a.b.clip)}, ${a.b.flag})`,
      ...(a.offset ? ['', `-- Stand about ${a.offset} m apart, facing each other.`] : []),
      '',
    ].join('\n');
    if (lang === 'js') return [
      '// Each player runs their own side on their own client.',
      'const Delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));',
      '',
      'async function playSide(dict, clip, flag) {',
      '  RequestAnimDict(dict);',
      '  while (!HasAnimDictLoaded(dict)) await Delay(0);',
      '  TaskPlayAnim(PlayerPedId(), dict, clip, 8.0, -8.0, -1, flag, 0.0, false, false, false);',
      '  RemoveAnimDict(dict);',
      '}',
      '',
      `// ${a.aLabel ?? 'First player'}`,
      `playSide('${a.main}', '${a.clip}', ${aFlag});`,
      '',
      `// ${a.b.label}`,
      `// playSide('${a.b.dict}', '${a.b.clip}', ${a.b.flag});`,
      '',
    ].join('\n');
    return [
      '// Each player runs their own side. Inside your BaseScript class, with: using static CitizenFX.Core.Native.API;',
      'private async Task PlaySide(string dict, string clip, int flag)',
      '{',
      '    RequestAnimDict(dict);',
      '    while (!HasAnimDictLoaded(dict)) await Delay(0);',
      '    TaskPlayAnim(PlayerPedId(), dict, clip, 8f, -8f, -1, flag, 0f, false, false, false);',
      '    RemoveAnimDict(dict);',
      '}',
      '',
      `// ${a.aLabel ?? 'First player'}: await PlaySide("${a.main}", "${a.clip}", ${aFlag});`,
      `// ${a.b.label}: await PlaySide("${a.b.dict}", "${a.b.clip}", ${a.b.flag});`,
      '',
    ].join('\n');
  }
  const props = a.props ?? [];
  const propNames = props.map((_, i) => `prop${props.length > 1 ? i + 1 : ''}`);
  const luaProps = (indent: string) => {
    const lines = [`${indent}local c = GetEntityCoords(ped)`];
    props.forEach((p, i) => {
      const [x, y, z, rx, ry, rz] = p.place.map(flt);
      lines.push(
        `${indent}local model${i + 1} = \`${p.model}\``,
        `${indent}RequestModel(model${i + 1})`,
        `${indent}while not HasModelLoaded(model${i + 1}) do Wait(0) end`,
        `${indent}${propNames[i]} = CreateObject(model${i + 1}, c.x, c.y, c.z + 0.2, true, true, true)`,
        `${indent}AttachEntityToEntity(${propNames[i]}, ped, GetPedBoneIndex(ped, ${p.bone}), ${x}, ${y}, ${z}, ${rx}, ${ry}, ${rz}, true, true, false, true, 1, true)`,
        `${indent}SetModelAsNoLongerNeeded(model${i + 1})`,
      );
    });
    return lines;
  };
  if (lang === 'lua') {
    if (command) {
      const lines = [
        `local dict, clip = ${luaStr(a.main)}, ${luaStr(a.clip)}`,
        'local playing = false',
        ...(propNames.length ? [`local ${propNames.join(', ')}`] : []),
        '',
        `RegisterCommand(${luaStr(command)}, function()`,
        '    local ped = PlayerPedId()',
        '    if playing then',
        '        StopAnimTask(ped, dict, clip, 1.0)',
        ...propNames.map((n) => `        if ${n} and DoesEntityExist(${n}) then DeleteEntity(${n}) end`),
        '        playing = false',
        '        return',
        '    end',
        '    RequestAnimDict(dict)',
        '    while not HasAnimDictLoaded(dict) do Wait(0) end',
        ...(props.length ? luaProps('    ') : []),
        `    TaskPlayAnim(ped, dict, clip, 8.0, -8.0, ${duration}, ${flag}, 0.0, false, false, false)${flagNote}`,
        '    RemoveAnimDict(dict)',
        '    playing = true',
        'end, false)',
        '',
      ];
      return lines.join('\n');
    }
    return [
      'local ped = PlayerPedId()',
      `local dict, clip = ${luaStr(a.main)}, ${luaStr(a.clip)}`,
      'RequestAnimDict(dict)',
      'while not HasAnimDictLoaded(dict) do Wait(0) end',
      ...(propNames.length ? [`local ${propNames.join(', ')}`] : []),
      ...(props.length ? luaProps('') : []),
      `TaskPlayAnim(ped, dict, clip, 8.0, -8.0, ${duration}, ${flag}, 0.0, false, false, false)${flagNote}`,
      'RemoveAnimDict(dict)',
      '',
      `-- To stop: StopAnimTask(ped, dict, clip, 1.0)${propNames.length ? ` and DeleteEntity(${propNames[0]})` : ''}`,
      '',
    ].join('\n');
  }
  if (lang === 'js') {
    const lines = [
      'const Delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));',
      '',
      'async function playAnim() {',
      '  const ped = PlayerPedId();',
      `  const dict = '${a.main}';`,
      '  RequestAnimDict(dict);',
      '  while (!HasAnimDictLoaded(dict)) await Delay(0);',
    ];
    props.forEach((p, i) => {
      const [x, y, z, rx, ry, rz] = p.place.map(flt);
      lines.push(
        `  const model${i + 1} = GetHashKey('${p.model}');`,
        `  RequestModel(model${i + 1});`,
        `  while (!HasModelLoaded(model${i + 1})) await Delay(0);`,
        '  const [cx, cy, cz] = GetEntityCoords(ped);',
        `  const ${propNames[i]} = CreateObject(model${i + 1}, cx, cy, cz + 0.2, true, true, true);`,
        `  AttachEntityToEntity(${propNames[i]}, ped, GetPedBoneIndex(ped, ${p.bone}), ${x}, ${y}, ${z}, ${rx}, ${ry}, ${rz}, true, true, false, true, 1, true);`,
        `  SetModelAsNoLongerNeeded(model${i + 1});`,
      );
    });
    lines.push(
      `  TaskPlayAnim(ped, dict, '${a.clip}', 8.0, -8.0, ${duration}, ${flag}, 0.0, false, false, false);${flagNames.length ? ` // ${flagNames.join(' + ')}` : ''}`,
      '  RemoveAnimDict(dict);',
      '}',
      '',
      'playAnim();',
      '',
    );
    return lines.join('\n');
  }
  const lines = [
    '// Inside your BaseScript class, with: using static CitizenFX.Core.Native.API;',
    'private async Task PlayAnim()',
    '{',
    '    int ped = PlayerPedId();',
    `    string dict = "${a.main}";`,
    '    RequestAnimDict(dict);',
    '    while (!HasAnimDictLoaded(dict)) await Delay(0);',
  ];
  props.forEach((p, i) => {
    const [x, y, z, rx, ry, rz] = p.place.map((n) => `${flt(n)}f`);
    lines.push(
      `    uint model${i + 1} = (uint)GetHashKey("${p.model}");`,
      `    RequestModel(model${i + 1});`,
      `    while (!HasModelLoaded(model${i + 1})) await Delay(0);`,
      '    Vector3 c = GetEntityCoords(ped);',
      `    int ${propNames[i]} = CreateObject((int)model${i + 1}, c.X, c.Y, c.Z + 0.2f, true, true, true);`,
      `    AttachEntityToEntity(${propNames[i]}, ped, GetPedBoneIndex(ped, ${p.bone}), ${x}, ${y}, ${z}, ${rx}, ${ry}, ${rz}, true, true, false, true, 1, true);`,
      `    SetModelAsNoLongerNeeded(model${i + 1});`,
    );
  });
  lines.push(
    `    TaskPlayAnim(ped, dict, "${a.clip}", 8f, -8f, ${duration}, ${flag}, 0f, false, false, false);${flagNames.length ? ` // ${flagNames.join(' + ')}` : ''}`,
    '    RemoveAnimDict(dict);',
    '}',
    '',
  );
  return lines.join('\n');
}

function AnimTool() {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('all');
  const [starredOnly, setStarredOnly] = useState(false);
  const [selectedId, setSelectedId] = useState('hands-up');
  const [lang, setLang] = useState('lua');
  const [flagOverride, setFlagOverride] = useState<Record<string, number>>({});
  const [duration, setDuration] = useState('loop');
  const [toggleCmd, setToggleCmd] = useState(false);
  const [cmdName, setCmdName] = useState('');
  const [starred, toggleStar] = useStarred('anims');

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of ANIMS) m.set(a.cat, (m.get(a.cat) ?? 0) + 1);
    return m;
  }, []);
  const filtered = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    return ANIMS.filter((a) => {
      if (cat !== 'all' && a.cat !== cat) return false;
      if (starredOnly && !starred.has(a.id)) return false;
      const text = [a.label, a.main, a.clip, a.b?.dict, a.b?.clip, a.usedBy, ...(a.props ?? []).map((p) => p.model)]
        .filter(Boolean).join(' ').toLowerCase();
      return terms.every((t) => text.includes(t));
    });
  }, [query, cat, starredOnly, starred]);
  const selected = filtered.find((a) => a.id === selectedId) ?? filtered[0] ?? ANIMS.find((a) => a.id === selectedId) ?? ANIMS[0];
  const flag = flagOverride[selected.id] ?? defaultAnimFlag(selected);
  const durationMs = duration === 'loop' ? -1 : Number(duration) * 1000;
  const command = toggleCmd && lang === 'lua' && selected.kind === 'anim' ? (cmdName.trim() || selected.id) : null;
  const code = animCode(selected, lang, flag, durationMs, command);
  const fileName = `${selected.kind === 'walk' ? 'walk' : selected.kind === 'scenario' ? 'scenario' : 'anim'}.${lang === 'cs' ? 'cs' : lang}`;
  const catHint = ANIM_CATS.find(([id]) => id === cat)?.[2];

  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">Search by what you want the player to do. Pick one to get its dictionary, clip and ready-to-paste code.</p>
      <Field label="Search animations" hint={`${filtered.length} of ${ANIMS.length} animations`}>
        <input className={inputCls} value={query} maxLength={80} placeholder="Search: hands up, dance, phone…"
          onChange={(e) => setQuery(e.currentTarget.value)} />
      </Field>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
        {ANIM_CATS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={cat === id} onClick={() => setCat(id)}
            className={`${btnCls} ${cat === id ? btnOn : btnOff}`}>
            {label} <span className="text-neutral-500">{id === 'all' ? ANIMS.length : counts.get(id) ?? 0}</span>
          </button>
        ))}
        <button type="button" aria-pressed={starredOnly} onClick={() => setStarredOnly(!starredOnly)}
          className={`${btnCls} ${starredOnly ? btnOn : btnOff}`}>Starred <span className="text-neutral-500">{starred.size}</span></button>
      </div>
      {catHint && <p className="text-xs text-neutral-500">{catHint}</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={cardCls} aria-label="Animations">
          <div className="max-h-[560px] space-y-1 overflow-auto pr-1">
            {filtered.map((a) => (
              <div key={a.id} className={`flex items-center gap-1 rounded-lg border ${selected.id === a.id ? 'border-blue-600 bg-blue-600/10' : 'border-transparent'}`}>
                <button type="button" onClick={() => setSelectedId(a.id)} aria-pressed={selected.id === a.id}
                  className="min-h-[44px] min-w-0 flex-1 px-3 py-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg">
                  <span className="block truncate text-xs font-semibold">{a.label}</span>
                  <span className="block truncate font-mono text-xs text-neutral-500">{a.main}{a.clip ? ` · ${a.clip}` : ''}</span>
                </button>
                <StarBtn on={starred.has(a.id)} label={a.label} onClick={() => toggleStar(a.id)} />
              </div>
            ))}
            {!filtered.length && <p className="px-3 py-4 text-xs text-neutral-500">No animations match. Try a shorter search or another category.</p>}
          </div>
        </section>
        <div className="space-y-4">
          <section className={cardCls} aria-label="Selected animation">
            <h3 className="text-sm font-semibold">{selected.label}</h3>
            <dl className="mt-2 space-y-1 text-xs">
              {selected.kind === 'walk' && <div><dt className="inline font-medium">Clipset: </dt><dd className="inline font-mono">{selected.main}</dd></div>}
              {selected.kind === 'scenario' && <div><dt className="inline font-medium">Scenario: </dt><dd className="inline font-mono">{selected.main}</dd></div>}
              {(selected.kind === 'anim' || selected.kind === 'pair') && <>
                <div><dt className="inline font-medium">Dictionary: </dt><dd className="inline font-mono break-all">{selected.main}</dd></div>
                <div><dt className="inline font-medium">Clip: </dt><dd className="inline font-mono break-all">{selected.clip}</dd></div>
              </>}
              {selected.b && <div><dt className="inline font-medium">{selected.b.label}: </dt><dd className="inline font-mono break-all">{selected.b.dict} · {selected.b.clip}</dd></div>}
              {(selected.props ?? []).map((p) => (
                <div key={p.model}><dt className="inline font-medium">Prop: </dt><dd className="inline font-mono">{p.model}</dd><dd className="inline text-neutral-500"> on bone {p.bone}</dd></div>
              ))}
              {selected.usedBy && <div><dt className="inline font-medium">Used by: </dt><dd className="inline">{selected.usedBy}</dd></div>}
              {selected.note && <p className="text-neutral-500">{selected.note}</p>}
            </dl>
            {selected.kind === 'anim' && (
              <div className="mt-4 space-y-3">
                <div>
                  <span className={labelCls}>Flags (total {flag})</span>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {FLAG_BITS.map(([bit, label, hint]) => (
                      <Toggle key={bit} label={`${label} (${bit})`} hint={hint} on={Boolean(flag & bit)}
                        onChange={(on) => setFlagOverride((prev) => ({ ...prev, [selected.id]: on ? flag | bit : flag & ~bit }))} />
                    ))}
                  </div>
                </div>
                <Seg label="How long it plays" value={duration} onChange={setDuration}
                  options={[['loop', 'Until stopped'], ['5', '5 s'], ['10', '10 s']]} />
              </div>
            )}
            <div className="mt-4 space-y-3">
              <Seg label="Language" value={lang} onChange={setLang}
                options={[['lua', 'Lua'], ['js', 'JavaScript'], ['cs', 'C#']]} />
              {selected.kind === 'anim' && lang === 'lua' && (
                <div className="grid gap-2 sm:grid-cols-2">
                  <Toggle label="Wrap in a toggle command" hint="Type it once to play, again to stop." on={toggleCmd} onChange={setToggleCmd} />
                  {toggleCmd && (
                    <Field label="Command name">
                      <input className={`${inputCls} font-mono`} value={cmdName} maxLength={32} placeholder={selected.id}
                        onChange={(e) => setCmdName(e.currentTarget.value)} />
                    </Field>
                  )}
                </div>
              )}
              {command && <p className="text-xs text-neutral-500">In game: /{command}</p>}
            </div>
          </section>
          <FilesPanel files={[{ name: fileName, code }]} issues={[]} zipName="animation.zip"
            okText="Ready to paste into a client script." />
        </div>
      </div>
    </div>
  );
}

/* ================= custom sound builder ================= */

interface SoundRow { key: string; name: string; file: string; volume: number }
interface EngineRow { key: string; name: string; amp: boolean; npc: boolean; models: string }

const engineFiles = (e: EngineRow) => [
  `audioconfig/${e.name}_game.dat151.rel`,
  `audioconfig/${e.name}_sounds.dat54.rel`,
  ...(e.amp ? [`audioconfig/${e.name}_amp.dat10.rel`] : []),
  `sfx/dlc_${e.name}/${e.name}.awc`,
  ...(e.npc ? [`sfx/dlc_${e.name}/${e.name}_npc.awc`] : []),
];
const engineModels = (e: EngineRow) => e.models.split(/[\s,]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);

function AudioTool() {
  const [mode, setMode] = useState('sfx');
  const [resource, setResource] = useState('vc_sounds');
  const [sounds, setSounds] = useState<SoundRow[]>([
    { key: 's1', name: 'door_knock', file: 'door_knock.ogg', volume: 0.8 },
    { key: 's2', name: 'cuffs', file: 'cuffs.ogg', volume: 0.6 },
    { key: 's3', name: 'phone_ring', file: 'phone_ring.ogg', volume: 0.5 },
  ]);
  const [distance, setDistance] = useState('15');
  const [engines, setEngines] = useState<EngineRow[]>([
    { key: 'e1', name: 'my_v8', amp: true, npc: true, models: 'dominator, gauntlet' },
  ]);
  const maxDistance = Math.max(1, Number(distance) || 15);

  const sfxFiles: OutFile[] = [
    {
      name: 'fxmanifest.lua', note: 'Loads the hidden NUI page and your sound files.',
      code: [
        "fx_version 'cerulean'", "game 'gta5'", '',
        "description 'Custom sound effects'", '',
        "ui_page 'html/index.html'", '',
        'files {',
        "    'html/index.html',",
        ...[...new Set(sounds.map((s) => s.file.split('.').pop()?.toLowerCase()).filter(Boolean))]
          .map((ext) => `    'html/sounds/*.${ext}',`),
        '}', '',
        "client_script 'client.lua'",
        "server_script 'server.lua'",
        '',
      ].join('\n'),
    },
    {
      name: 'client.lua', note: 'The Play export and the events the server uses.',
      code: [
        '-- client.lua',
        'local Sounds = {',
        ...sounds.map((s) => `    [${luaStr(s.name)}] = { file = ${luaStr(s.file)}, volume = ${flt(s.volume)} },`),
        '}',
        '',
        "-- volume: 0.0 to 1.0, multiplied by the sound's own volume",
        'local function play(name, volume)',
        '    local s = Sounds[name]',
        `    if not s then return print(('[${resource}] unknown sound: %s'):format(tostring(name))) end`,
        "    SendNUIMessage({ action = 'play', file = s.file, volume = (volume or 1.0) * s.volume })",
        'end',
        '',
        "exports('Play', play)",
        `RegisterNetEvent('${resource}:play', play)`,
        '',
        '-- Sent by the server to everyone: plays quieter the further you are from the point.',
        `RegisterNetEvent('${resource}:playNear', function(name, coords, maxDistance)`,
        '    local distance = #(GetEntityCoords(PlayerPedId()) - coords)',
        '    if distance > maxDistance then return end',
        '    play(name, 1.0 - distance / maxDistance)',
        'end)',
        '',
      ].join('\n'),
    },
    {
      name: 'server.lua', note: 'PlayNear for everyone around a player, with a whitelist and a rate limit.',
      code: [
        '-- server.lua (needs OneSync for player positions)',
        'local Allowed = {',
        ...sounds.map((s) => `    [${luaStr(s.name)}] = true,`),
        '}',
        `local MaxDistance = ${flt(maxDistance)}`,
        'local lastPlay = {}',
        '',
        '-- Play a sound for everyone within maxDistance metres of a player.',
        'local function playNear(source, name, maxDistance)',
        '    if not Allowed[name] then return end',
        '    local coords = GetEntityCoords(GetPlayerPed(source))',
        `    TriggerClientEvent('${resource}:playNear', -1, name, coords, maxDistance or MaxDistance)`,
        'end',
        '',
        "exports('PlayNear', playNear)",
        '',
        '-- Clients can ask for a nearby sound: only listed sounds, at most one per second per player.',
        `RegisterNetEvent('${resource}:requestNear', function(name)`,
        '    local src = source',
        '    local now = GetGameTimer()',
        '    if lastPlay[src] and now - lastPlay[src] < 1000 then return end',
        '    lastPlay[src] = now',
        '    playNear(src, name)',
        'end)',
        '',
        "AddEventHandler('playerDropped', function()",
        '    lastPlay[source] = nil',
        'end)',
        '',
      ].join('\n'),
    },
    {
      name: 'html/index.html', note: 'Plays the files in html/sounds/. Nothing is shown on screen.',
      code: [
        '<!DOCTYPE html>',
        '<html>',
        '<head><meta charset="utf-8" /></head>',
        '<body>',
        '<script>',
        "  // Plays the files in html/sounds when client.lua sends { action: 'play', file, volume }.",
        "  window.addEventListener('message', (event) => {",
        '    const data = event.data;',
        "    if (!data || data.action !== 'play') return;",
        "    const audio = new Audio('sounds/' + data.file);",
        '    audio.volume = Math.max(0, Math.min(1, data.volume));',
        '    audio.play().catch(() => {});',
        '  });',
        '</script>',
        '</body>',
        '</html>',
        '',
      ].join('\n'),
    },
    {
      name: 'README.md', note: 'Where the files go and how to play a sound.',
      code: [
        `# ${resource}`, '',
        'Put your audio files in html/sounds/:',
        ...sounds.map((s) => `- html/sounds/${s.file}`),
        '',
        `Then add \`ensure ${resource}\` to server.cfg.`,
        '',
        '## Play a sound', '',
        'Client, for this player only:',
        `    exports['${resource}']:Play('${sounds[0]?.name ?? 'sound_name'}')`,
        '',
        'Server, for one player:',
        `    TriggerClientEvent('${resource}:play', playerId, '${sounds[0]?.name ?? 'sound_name'}')`,
        '',
        'Server, for everyone near a player:',
        `    exports['${resource}']:PlayNear(playerId, '${sounds[0]?.name ?? 'sound_name'}', 10.0)`,
        '',
        'Client, for everyone near you (checked and rate-limited by the server):',
        `    TriggerServerEvent('${resource}:requestNear', '${sounds[0]?.name ?? 'sound_name'}')`,
        '',
      ].join('\n'),
    },
  ];

  const engineManifest = () => {
    const lines = ["fx_version 'cerulean'", "game 'gta5'", '', "description 'Engine sounds'", '', 'files {'];
    for (const e of engines) for (const f of engineFiles(e)) lines.push(`    '${f}',`);
    lines.push('}', '');
    for (const e of engines) {
      lines.push(
        `-- ${e.name}: data_file paths drop the 151.rel / 54.rel / 10.rel part of the file names`,
        `data_file 'AUDIO_GAMEDATA' 'audioconfig/${e.name}_game.dat'`,
        `data_file 'AUDIO_SOUNDDATA' 'audioconfig/${e.name}_sounds.dat'`,
      );
      if (e.amp) lines.push(`data_file 'AUDIO_SYNTHDATA' 'audioconfig/${e.name}_amp.dat'`);
      lines.push(`data_file 'AUDIO_WAVEPACK' 'sfx/dlc_${e.name}'`, '');
    }
    lines.push("client_script 'client.lua'", '');
    return lines.join('\n');
  };
  const engineFilesOut: OutFile[] = [
    { name: 'fxmanifest.lua', note: 'The audio data_file lines per sound pack, in working order.', code: engineManifest() },
    {
      name: 'client.lua', note: 'Applies each sound to its vehicles for every player, plus /enginesound to try one.',
      code: [
        '-- client.lua',
        '-- Vehicles that use a custom engine sound (spawn name -> audio name).',
        'local EngineSounds = {',
        ...engines.flatMap((e) => engineModels(e).map((m) => `    [\`${m}\`] = ${luaStr(e.name)},`)),
        '}',
        '',
        '-- Every client applies the sound to every matching vehicle it can see,',
        '-- so everyone hears it, not only the driver.',
        'local applied = {}',
        'CreateThread(function()',
        '    while true do',
        '        local seen = {}',
        "        for _, veh in ipairs(GetGamePool('CVehicle')) do",
        '            seen[veh] = true',
        '            if not applied[veh] then',
        '                local sound = EngineSounds[GetEntityModel(veh)]',
        '                if sound then ForceUseAudioGameObject(veh, sound) end',
        '            end',
        '        end',
        '        applied = seen',
        '        Wait(2000)',
        '    end',
        'end)',
        '',
        '-- /enginesound <name>: try any installed sound on the car you are in.',
        "RegisterCommand('enginesound', function(_, args)",
        '    local veh = GetVehiclePedIsIn(PlayerPedId(), false)',
        "    if veh == 0 or not args[1] then return print('usage: /enginesound <audio name> while in a car') end",
        '    ForceUseAudioGameObject(veh, args[1])',
        'end, false)',
        '',
      ].join('\n'),
    },
    {
      name: 'vehicles.meta.txt', note: 'For add-on cars: the audioNameHash line in vehicles.meta does the same without a script.',
      code: [
        '<!-- vehicles.meta: for add-on cars, set the sound in the car\'s own entry. -->',
        '<!-- Find the <Item> with the car\'s <modelName> and set <audioNameHash>. -->',
        ...engines.flatMap((e) => (engineModels(e).length ? engineModels(e) : ['your_car']).flatMap((m) => [
          '', '<Item>', `  <modelName>${m}</modelName>`, '  ...', `  <audioNameHash>${e.name}</audioNameHash>`, '  ...', '</Item>',
        ])),
        '',
      ].join('\n'),
    },
    {
      name: 'README.txt', note: 'Where each file from the pack goes.',
      code: [
        'Folder layout for this resource:', '',
        ...engines.flatMap((e) => [`  ${e.name}:`, ...engineFiles(e).map((f) => `    ${f}`), '']),
        'The .awc and .rel files come with the sound pack. Rename them to match these paths,',
        'or change the paths here to match the pack. Then add ensure <resource> to server.cfg.',
        '',
      ].join('\n'),
    },
  ];

  const issues: Issue[] = [];
  if (mode === 'sfx') {
    if (!/^[A-Za-z0-9_-]+$/.test(resource)) issues.push({ level: 'error', text: 'The resource name can only use letters, numbers, _ and -.' });
    if (!sounds.length) issues.push({ level: 'error', text: 'Add at least one sound.' });
    for (const s of sounds) {
      if (!/^[a-z0-9_]+$/.test(s.name)) issues.push({ level: 'error', text: `${s.name || 'A sound'}: use lower-case letters, numbers and _ for the sound name.` });
      if (!/^[a-z0-9_\-.]+\.(ogg|mp3|wav)$/i.test(s.file)) issues.push({ level: 'error', text: `${s.name || 'A sound'}: the file must be an .ogg, .mp3 or .wav name, without folders.` });
    }
    if (new Set(sounds.map((s) => s.name)).size !== sounds.length) issues.push({ level: 'error', text: 'Two sounds share a name.' });
    if (sounds.some((s) => /\.wav$/i.test(s.file))) issues.push({ level: 'info', text: '.wav works but is large: .ogg keeps the download players get small.' });
  } else {
    if (!engines.length) issues.push({ level: 'error', text: 'Add at least one engine sound.' });
    for (const e of engines) {
      if (!/^[a-z0-9_]+$/.test(e.name)) issues.push({ level: 'error', text: `"${e.name || '?'}": use the pack's audio name in lower-case letters, numbers and _.` });
      const bad = engineModels(e).filter((m) => !/^[a-z0-9_]+$/.test(m));
      if (bad.length) issues.push({ level: 'error', text: `${e.name}: ${bad.join(', ')} is not a valid spawn name.` });
      if (!engineModels(e).length) issues.push({ level: 'info', text: `${e.name}: no vehicles listed. Use /enginesound ${e.name} in a car to try it, or set it in vehicles.meta.` });
    }
    if (new Set(engines.map((e) => e.name)).size !== engines.length) issues.push({ level: 'error', text: 'The same sound pack is listed twice.' });
  }

  const patchSound = (key: string, patch: Partial<SoundRow>) =>
    setSounds((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const patchEngine = (key: string, patch: Partial<EngineRow>) =>
    setEngines((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">
        {mode === 'sfx'
          ? 'List your sound files, and download a resource that plays them for one player or everyone nearby.'
          : "Enter the sound pack's name and the cars that should use it, and download the resource files."}
      </p>
      <Seg label="What to set up" value={mode} onChange={setMode}
        options={[['sfx', 'Sound effects'], ['engine', 'Engine sound pack']]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={cardCls} aria-label="Settings">
          {mode === 'sfx' ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Resource name">
                  <input className={`${inputCls} font-mono`} value={resource} maxLength={48}
                    onChange={(e) => setResource(e.currentTarget.value)} />
                </Field>
                <Field label="Hear within (m)" hint="Nearby sounds fade out to this distance.">
                  <input className={inputCls} type="number" min={1} max={200} value={distance}
                    onChange={(e) => setDistance(e.currentTarget.value)} />
                </Field>
              </div>
              <div>
                <span className={labelCls}>Sounds ({sounds.length})</span>
                <div className="space-y-3">
                  {sounds.map((s) => (
                    <div key={s.key} className="grid gap-2 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3 sm:grid-cols-[1fr_1fr_auto]">
                      <Field label="Name in code">
                        <input className={`${inputCls} font-mono`} value={s.name} maxLength={48}
                          onChange={(e) => patchSound(s.key, { name: e.currentTarget.value })} />
                      </Field>
                      <Field label="File">
                        <input className={`${inputCls} font-mono`} value={s.file} maxLength={64}
                          onChange={(e) => patchSound(s.key, { file: e.currentTarget.value })} />
                      </Field>
                      <button type="button" className={`${btnCls} ${btnOff} self-end`} aria-label={`Remove ${s.name || 'sound'}`}
                        onClick={() => setSounds((rows) => rows.filter((r) => r.key !== s.key))}>Remove</button>
                      <div className="sm:col-span-3">
                        <Field label={`Volume ${Math.round(s.volume * 100)}%`}>
                          <input type="range" min={0} max={100} value={Math.round(s.volume * 100)} className="w-full min-h-[44px]"
                            aria-label={`Volume for ${s.name || 'sound'}`}
                            onChange={(e) => patchSound(s.key, { volume: Number(e.currentTarget.value) / 100 })} />
                        </Field>
                      </div>
                    </div>
                  ))}
                </div>
                <button type="button" className="btn-secondary mt-3 min-h-[44px] text-xs"
                  onClick={() => setSounds((rows) => [...rows, { key: uid(), name: `sound_${rows.length + 1}`, file: `sound_${rows.length + 1}.ogg`, volume: 0.8 }])}>
                  Add sound
                </button>
              </div>
              <p className="text-xs text-neutral-500">
                Short .ogg files played through a hidden NUI page: the simplest way to add your own sounds.
                Players download the files with the resource, so keep them small.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <Field label="Resource name">
                <input className={`${inputCls} font-mono`} value={resource} maxLength={48}
                  onChange={(e) => setResource(e.currentTarget.value)} />
              </Field>
              <div>
                <span className={labelCls}>Engine sound packs ({engines.length})</span>
                <div className="space-y-3">
                  {engines.map((e) => (
                    <div key={e.key} className="space-y-3 rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                        <Field label="Audio name">
                          <input className={`${inputCls} font-mono`} value={e.name} maxLength={48}
                            onChange={(ev) => patchEngine(e.key, { name: ev.currentTarget.value })} />
                        </Field>
                        <button type="button" className={`${btnCls} ${btnOff} self-end`} aria-label={`Remove ${e.name || 'pack'}`}
                          onClick={() => setEngines((rows) => rows.filter((r) => r.key !== e.key))}>Remove</button>
                      </div>
                      <Field label="Vehicles that use it" hint="Spawn names, separated by commas.">
                        <input className={`${inputCls} font-mono`} value={e.models} maxLength={200}
                          onChange={(ev) => patchEngine(e.key, { models: ev.currentTarget.value })} />
                      </Field>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <Toggle label="Has _amp.dat10.rel" hint="Adds the AUDIO_SYNTHDATA line." on={e.amp}
                          onChange={(v) => patchEngine(e.key, { amp: v })} />
                        <Toggle label="Has _npc.awc" hint="The NPC version of the wave pack." on={e.npc}
                          onChange={(v) => patchEngine(e.key, { npc: v })} />
                      </div>
                    </div>
                  ))}
                </div>
                <button type="button" className="btn-secondary mt-3 min-h-[44px] text-xs"
                  onClick={() => setEngines((rows) => [...rows, { key: uid(), name: `pack_${rows.length + 1}`, amp: true, npc: true, models: '' }])}>
                  Add engine sound
                </button>
              </div>
              <p className="text-xs text-neutral-500">
                Engine packs come as .awc and .rel files made with audio tools. This does not edit those files:
                it writes the manifest that loads them and the code or vehicles.meta line that puts the sound on a car.
              </p>
            </div>
          )}
        </section>
        <FilesPanel
          files={mode === 'sfx' ? sfxFiles : engineFilesOut}
          issues={issues}
          zipName={`${resource || 'sounds'}.zip`}
          zipPrefix={resource || 'sounds'}
          okText={mode === 'sfx' ? `${sounds.length} sounds ready.` : `${engines.length} engine sound pack${engines.length === 1 ? '' : 's'} ready.`}
        />
      </div>
    </div>
  );
}

/* ================= MLO install helper ================= */

type MloKind = 'ytyp' | 'stream' | 'proxies' | 'timecycle' | 'audiogame' | 'audiosound' | 'other';
interface MloFile { path: string; name: string; kind: MloKind }
const MLO_KIND_LABEL: Record<MloKind, string> = {
  ytyp: 'Archetypes (.ytyp)', stream: 'Streamed models and maps', proxies: 'Interior proxies',
  timecycle: 'Timecycle', audiogame: 'Audio game data', audiosound: 'Audio sound data', other: 'Not recognised',
};

export function parseMloFiles(text: string): MloFile[] {
  const out: MloFile[] = [];
  const seen = new Set<string>();
  for (const rawLine of text.split(/[\r\n,]+/)) {
    let p = rawLine.trim().replace(/^["']|["']$/g, '').replace(/\\/g, '/');
    if (!p || !/\.[a-z0-9]+$/i.test(p)) continue;
    if (/\.(txt|md|pdf|png|jpe?g|webp|gif|url)$/i.test(p)) continue;
    const streamAt = p.toLowerCase().lastIndexOf('/stream/');
    if (streamAt >= 0) p = p.slice(streamAt + 1);
    const name = p.split('/').pop() ?? p;
    const lower = name.toLowerCase();
    let kind: MloKind = 'other';
    if (lower.endsWith('.ytyp')) kind = 'ytyp';
    else if (/\.(ymap|ydr|ytd|ybn|yft|ydd|ycd|ynv)$/i.test(lower)) kind = 'stream';
    else if (lower === 'interiorproxies.meta') kind = 'proxies';
    else if (lower.endsWith('.xml') && lower.includes('timecycle')) kind = 'timecycle';
    else if (lower.endsWith('.dat151.rel')) kind = 'audiogame';
    else if (lower.endsWith('.dat54.rel')) kind = 'audiosound';
    if (!p.includes('/')) p = kind === 'ytyp' || kind === 'stream' ? `stream/${name}` : name;
    if (seen.has(p.toLowerCase())) continue;
    seen.add(p.toLowerCase());
    out.push({ path: p, name, kind });
  }
  return out;
}

function MloTool() {
  const [resource, setResource] = useState('vc_diner');
  const [fileList, setFileList] = useState([
    'stream/vc_diner.ytyp',
    'stream/vc_diner_milo_.ymap',
    'stream/vc_diner_shell.ydr',
    'stream/vc_diner_props.ydr',
    'stream/vc_diner_txd.ytd',
    'stream/vc_diner_col.ybn',
    'interiorproxies.meta',
    'vc_diner_timecycle.xml',
  ].join('\n'));
  const [position, setPosition] = useState('vector3(0.0, 0.0, 0.0)');
  const [entitySets, setEntitySets] = useState('');

  const files = useMemo(() => parseMloFiles(fileList), [fileList]);
  const coords = useMemo(() => {
    const inside = position.match(/\(([^)]*)\)/)?.[1] ?? position;
    const nums = (inside.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
    return nums.length >= 3 ? { x: nums[0], y: nums[1], z: nums[2] } : null;
  }, [position]);
  const sets = entitySets.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
  const counts = (Object.keys(MLO_KIND_LABEL) as MloKind[])
    .map((k) => ({ k, n: files.filter((f) => f.kind === k).length }))
    .filter((c) => c.n > 0);

  const issues: Issue[] = [];
  if (!files.length) {
    issues.push({ level: 'error', text: "Paste the MLO's file list (one file per line)." });
  } else {
    const ytyps = files.filter((f) => f.kind === 'ytyp');
    if (!ytyps.length) issues.push({ level: 'error', text: "No .ytyp found. An MLO's interior is defined in a .ytyp, and without it nothing shows." });
    if (!files.some((f) => f.name.toLowerCase().endsWith('.ymap'))) {
      issues.push({ level: 'warn', text: 'No .ymap found. Something has to place the MLO in the world, usually a .ymap that comes with it.' });
    }
    for (const f of ytyps) {
      if (!f.path.toLowerCase().startsWith('stream/')) {
        issues.push({ level: 'warn', text: `${f.name} is outside stream/. Move it into stream/ or the game will not find it.` });
      }
    }
    const nameCounts = new Map<string, number>();
    for (const f of files.filter((x) => x.kind === 'stream' || x.kind === 'ytyp')) {
      nameCounts.set(f.name.toLowerCase(), (nameCounts.get(f.name.toLowerCase()) ?? 0) + 1);
    }
    const dupes = [...nameCounts.entries()].filter(([, n]) => n > 1).map(([name]) => name);
    if (dupes.length) issues.push({ level: 'warn', text: `Streamed twice: ${dupes.slice(0, 4).join(', ')}. Two files with one name replace each other.` });
    if (files.some((f) => /\s/.test(f.name))) issues.push({ level: 'warn', text: 'Some file names contain spaces. Rename them: the game looks files up by name.' });
    const other = files.filter((f) => f.kind === 'other');
    if (other.length) issues.push({ level: 'info', text: `Not handled automatically: ${other.slice(0, 4).map((f) => f.name).join(', ')}. Check the MLO's readme for these.` });
  }
  if (coords) {
    if (coords.x === 0 && coords.y === 0) {
      issues.push({ level: 'info', text: "Set the MLO's position (stand inside it in game and copy your coords) so /mlo_tp takes you there." });
    }
  } else {
    issues.push({ level: 'error', text: "Paste the MLO's position as vector3(x, y, z) for the preview commands." });
  }

  const manifest = () => {
    const lines = [
      "fx_version 'cerulean'", "game 'gta5'", '',
      `description '${resource.replace(/'/g, '')} MLO'`, '',
      "this_is_a_map 'yes'", '',
    ];
    const listed = files.filter((f) => ['proxies', 'timecycle', 'audiogame', 'audiosound'].includes(f.kind));
    if (listed.length) {
      lines.push('files {');
      for (const f of listed) lines.push(`    '${f.path}',`);
      lines.push('}', '');
    }
    for (const f of files.filter((x) => x.kind === 'ytyp')) lines.push(`data_file 'DLC_ITYP_REQUEST' '${f.path}'`);
    for (const f of files.filter((x) => x.kind === 'proxies')) lines.push(`data_file 'INTERIOR_PROXY_ORDER_FILE' '${f.path}'`);
    for (const f of files.filter((x) => x.kind === 'timecycle')) lines.push(`data_file 'TIMECYCLEMOD_FILE' '${f.path}'`);
    for (const f of files.filter((x) => x.kind === 'audiogame')) lines.push(`data_file 'AUDIO_GAMEDATA' '${f.path.replace(/\.dat\d+\.rel$/i, '.dat')}'`);
    for (const f of files.filter((x) => x.kind === 'audiosound')) lines.push(`data_file 'AUDIO_SOUNDDATA' '${f.path.replace(/\.dat\d+\.rel$/i, '.dat')}'`);
    lines.push('', '-- Preview commands while you test (remove when done):', "-- client_script 'preview.lua'", '');
    return lines.join('\n');
  };
  const preview = [
    `-- preview.lua: commands to check the ${resource} MLO in game.`,
    `local MloCoords = vector3(${flt(coords?.x ?? 0)}, ${flt(coords?.y ?? 0)}, ${flt(coords?.z ?? 0)})`,
    `local EntitySets = { ${sets.map(luaStr).join(', ')} }`,
    'local active = {}',
    '',
    '-- /mlo_tp: fade out, load the area and teleport inside.',
    "RegisterCommand('mlo_tp', function()",
    '    local ped = PlayerPedId()',
    '    DoScreenFadeOut(400)',
    '    while not IsScreenFadedOut() do Wait(0) end',
    '    RequestCollisionAtCoord(MloCoords.x, MloCoords.y, MloCoords.z)',
    '    SetEntityCoords(ped, MloCoords.x, MloCoords.y, MloCoords.z, false, false, false, false)',
    '    local interior = GetInteriorAtCoords(MloCoords.x, MloCoords.y, MloCoords.z)',
    '    if IsValidInterior(interior) then PinInteriorInMemory(interior) end',
    '    Wait(500)',
    '    DoScreenFadeIn(400)',
    'end, false)',
    '',
    '-- /mlo_info: the interior ID where you stand (0 means no interior: the MLO is not loading).',
    "RegisterCommand('mlo_info', function()",
    '    local c = GetEntityCoords(PlayerPedId())',
    '    local interior = GetInteriorAtCoords(c.x, c.y, c.z)',
    "    print(('interior %d, valid: %s, at %.2f, %.2f, %.2f'):format(interior, tostring(IsValidInterior(interior)), c.x, c.y, c.z))",
    'end, false)',
    '',
    '-- /mlo_set <name>: switch an entity set on or off (no name lists them).',
    "RegisterCommand('mlo_set', function(_, args)",
    '    local name = args[1]',
    "    if not name then return print('entity sets: ' .. table.concat(EntitySets, ', ')) end",
    '    local interior = GetInteriorAtCoords(MloCoords.x, MloCoords.y, MloCoords.z)',
    "    if not IsValidInterior(interior) then return print('MLO not loaded here: use /mlo_tp first') end",
    '    if active[name] then',
    '        DeactivateInteriorEntitySet(interior, name)',
    '        active[name] = nil',
    '    else',
    '        ActivateInteriorEntitySet(interior, name)',
    '        active[name] = true',
    '    end',
    '    RefreshInterior(interior)',
    "    print(('%s is now %s'):format(name, active[name] and 'on' or 'off'))",
    'end, false)',
    '',
  ].join('\n');

  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">Paste the list of files in the MLO folder and its position, then download the manifest and preview commands.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={cardCls} aria-label="MLO resource">
          <div className="space-y-4">
            <Field label="Resource name">
              <input className={`${inputCls} font-mono`} value={resource} maxLength={64}
                onChange={(e) => setResource(e.currentTarget.value)} />
            </Field>
            <Field label="Files in the MLO folder"
              hint="One per line. Names, paths from the resource folder or full Windows paths (dir /s /b) all work.">
              <textarea className={`${inputCls} font-mono`} rows={9} value={fileList}
                onChange={(e) => setFileList(e.currentTarget.value)} />
            </Field>
            <Field label="Position inside the MLO"
              hint={coords ? `Teleport point: ${flt(coords.x)}, ${flt(coords.y)}, ${flt(coords.z)}` : 'Paste vector3(x, y, z) from in game.'}>
              <input className={`${inputCls} font-mono`} value={position} maxLength={80}
                onChange={(e) => setPosition(e.currentTarget.value)} />
            </Field>
            <Field label="Entity sets (optional)" hint="Names from the creator's readme, separated by commas. /mlo_set switches them.">
              <input className={`${inputCls} font-mono`} value={entitySets} maxLength={300}
                placeholder="e.g. upgrade_1, decor, damage" onChange={(e) => setEntitySets(e.currentTarget.value)} />
            </Field>
            <div>
              <span className={labelCls}>Files found: {files.length} files</span>
              <ul className="space-y-1 text-xs">
                {counts.map(({ k, n }) => (
                  <li key={k} className="flex justify-between rounded-lg border border-neutral-200 dark:border-neutral-800 px-3 py-2">
                    <span>{MLO_KIND_LABEL[k]}</span><span className="font-semibold">{n}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-xs text-neutral-500">
              Why an MLO stays empty: usually a missing DLC_ITYP_REQUEST line, a .ytyp outside the stream folder,
              or two resources streaming files with the same names. /mlo_info prints interior 0 when the MLO is not loading at that spot.
            </p>
          </div>
        </section>
        <FilesPanel
          files={[
            { name: 'fxmanifest.lua', code: manifest(), note: "The data_file lines the MLO's files need. this_is_a_map reloads the map when the resource starts." },
            { name: 'preview.lua', code: preview, note: 'In game: /mlo_tp to go in, /mlo_info to check the interior loads, /mlo_set to switch entity sets.' },
          ]}
          issues={issues}
          zipName={`${resource || 'mlo'}.zip`}
          zipPrefix={resource || 'mlo'}
          okText="Manifest and preview commands ready."
        />
      </div>
    </div>
  );
}

/* ================= model dictionary browser ================= */

interface ModelEntry {
  type: 'vehicle' | 'ped' | 'prop' | 'weapon';
  name: string; label: string; group: string; groupLabel: string;
  extra?: string; spawn?: string; gender?: string;
}
const VEHICLE_CLASS_LABEL: Record<string, string> = {
  compacts: 'Compacts', sedans: 'Sedans', suvs: 'SUVs', coupes: 'Coupes', muscle: 'Muscle',
  sportsclassics: 'Sports Classics', sports: 'Sports', super: 'Super', motorcycles: 'Motorcycles',
  offroad: 'Off-road', industrial: 'Industrial', utility: 'Utility', vans: 'Vans', cycles: 'Cycles',
  boats: 'Boats', helicopters: 'Helicopters', planes: 'Planes', service: 'Service',
  emergency: 'Emergency', military: 'Military', commercial: 'Commercial',
};
const PED_CAT_LABEL: Record<string, string> = {
  police: 'Police & emergency', medical: 'Medical', security: 'Security', gangs: 'Gangs',
  service: 'Service & jobs', civilians: 'Civilians', freemode: 'Freemode', animals: 'Animals',
};
const PROP_GROUP_LABEL: Record<string, string> = {
  street: 'Street & job', fuel: 'Fuel pumps', atm: 'ATMs', seating: 'Sofas & chairs', beds: 'Beds',
  tables: 'Tables', storage: 'Storage', electronics: 'Electronics & lights',
  kitchen: 'Kitchen & bathroom', decor: 'Plants & decor', handheld: 'Hand-held',
};
const WEAPON_GROUP_LABEL: Record<string, string> = {
  pistol: 'Pistols', smg: 'SMGs', mg: 'Machine guns', rifle: 'Rifles', shotgun: 'Shotguns',
  sniper: 'Snipers', heavy: 'Heavy', melee: 'Melee', throwable: 'Throwables',
};
const spawnTypeFor = (cls: string) => cls === 'boats' ? 'boat' : cls === 'helicopters' ? 'heli'
  : cls === 'planes' ? 'plane' : cls === 'motorcycles' || cls === 'cycles' ? 'bike' : 'automobile';

const MODELS: ModelEntry[] = (() => {
  const seen = new Set<string>();
  const all: ModelEntry[] = [
    ...(VEHICLE_DATA as unknown as Array<[string, string, string, string, string]>).map(([model, name, brand, cls, type]) => ({
      type: 'vehicle' as const, name: model, label: name, group: cls,
      groupLabel: VEHICLE_CLASS_LABEL[cls] ?? cls, extra: brand || undefined, spawn: type || spawnTypeFor(cls),
    })),
    ...(PED_DATA as unknown as Array<[string, string, string]>).map(([model, label, cat]) => {
      const part = model.split('_')[1];
      return {
        type: 'ped' as const, name: model, label, group: cat,
        groupLabel: PED_CAT_LABEL[cat] ?? cat,
        gender: part === 'c' ? 'animal' : part === 'f' ? 'female' : part === 'm' ? 'male' : undefined,
      };
    }),
    ...(PROP_DATA as unknown as Array<[string, string, string, string]>).map(([model, label, group, source]) => ({
      type: 'prop' as const, name: model, label, group, groupLabel: PROP_GROUP_LABEL[group] ?? group, extra: source,
    })),
    ...(WEAPON_DATA as unknown as Array<[string, string, string]>).map(([name, label, group]) => ({
      type: 'weapon' as const, name, label, group, groupLabel: WEAPON_GROUP_LABEL[group] ?? group,
    })),
  ];
  return all.filter((m) => {
    const key = `${m.type}:${m.name}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
})();

const MODEL_TYPES: Array<[string, string, string]> = [
  ['vehicle', 'Vehicles', 'Spawn names with class and brand. Spawn on the client or from the server.'],
  ['ped', 'Peds', 'Ped models for NPCs and player skins.'],
  ['prop', 'Props', 'Props taken from real FiveM resources: street and job props, pumps, ATMs, furniture, hand-held items.'],
  ['weapon', 'Weapons', 'Weapon names for GIVE_WEAPON_TO_PED and inventories.'],
];

export function modelSpawnCode(m: ModelEntry, lang: string, where: string): string {
  const name = m.name;
  if (m.type === 'weapon') {
    const ammo = m.group === 'melee' ? 1 : 120;
    if (lang === 'lua') return `GiveWeaponToPed(PlayerPedId(), \`${name}\`, ${ammo}, false, true)\n`;
    if (lang === 'js') return `GiveWeaponToPed(PlayerPedId(), GetHashKey('${name}'), ${ammo}, false, true);\n`;
    return `// using static CitizenFX.Core.Native.API;\nGiveWeaponToPed(PlayerPedId(), (uint)GetHashKey("${name}"), ${ammo}, false, true);\n`;
  }
  if (m.type === 'vehicle' && where === 'server') {
    if (lang === 'lua') return [
      `-- server.lua (OneSync): spawn next to the player who runs /${name}`,
      `RegisterCommand('${name}', function(source)`,
      '    local ped = GetPlayerPed(source)',
      '    local c = GetEntityCoords(ped)',
      `    local veh = CreateVehicleServerSetter(\`${name}\`, '${m.spawn}', c.x + 3.0, c.y, c.z, GetEntityHeading(ped))`,
      '    while not DoesEntityExist(veh) do Wait(0) end',
      '    SetPedIntoVehicle(ped, veh, -1)',
      `end, true) -- restricted: needs the ace command.${name}`,
      '',
    ].join('\n');
    if (lang === 'js') return [
      '// server.js (OneSync)',
      `RegisterCommand('${name}', (source) => {`,
      '  const ped = GetPlayerPed(source);',
      '  const [x, y, z] = GetEntityCoords(ped);',
      `  CreateVehicleServerSetter(GetHashKey('${name}'), '${m.spawn}', x + 3.0, y, z, GetEntityHeading(ped));`,
      '}, true);',
      '',
    ].join('\n');
    return [
      '// Server script (OneSync), with: using static CitizenFX.Core.Native.API;',
      'Vector3 c = GetEntityCoords(GetPlayerPed(source));',
      `int veh = CreateVehicleServerSetter((uint)GetHashKey("${name}"), "${m.spawn}", c.X + 3f, c.Y, c.Z, 0f);`,
      '',
    ].join('\n');
  }
  const luaHead = [
    `local model = \`${name}\``,
    `if not IsModelInCdimage(model) then return print('model not found: ${name}') end`,
    'RequestModel(model)',
    'while not HasModelLoaded(model) do Wait(0) end',
  ];
  const jsHead = [
    'const Delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));',
    '',
    'async function spawn() {',
    `  const model = GetHashKey('${name}');`,
    `  if (!IsModelInCdimage(model)) return console.log('model not found: ${name}');`,
    '  RequestModel(model);',
    '  while (!HasModelLoaded(model)) await Delay(0);',
  ];
  const csHead = [
    '// Inside your BaseScript class, with: using static CitizenFX.Core.Native.API;',
    'private async Task Spawn()',
    '{',
    `    uint model = (uint)GetHashKey("${name}");`,
    '    if (!IsModelInCdimage(model)) return;',
    '    RequestModel(model);',
    '    while (!HasModelLoaded(model)) await Delay(0);',
  ];
  if (m.type === 'ped' && where === 'player') {
    if (lang === 'lua') return [...luaHead,
      'SetPlayerModel(PlayerId(), model)',
      'SetPedDefaultComponentVariation(PlayerPedId()) -- the ped was replaced, get it again',
      'SetModelAsNoLongerNeeded(model)', '',
    ].join('\n');
    if (lang === 'js') return [...jsHead,
      '  SetPlayerModel(PlayerId(), model);',
      '  SetPedDefaultComponentVariation(PlayerPedId());',
      '  SetModelAsNoLongerNeeded(model);',
      '}', '', 'spawn();', '',
    ].join('\n');
    return [...csHead,
      '    SetPlayerModel(PlayerId(), model);',
      '    SetPedDefaultComponentVariation(PlayerPedId());',
      '    SetModelAsNoLongerNeeded(model);',
      '}', '',
    ].join('\n');
  }
  if (lang === 'lua') {
    const lines = [...luaHead];
    if (m.type === 'vehicle') lines.push(
      'local ped = PlayerPedId()',
      'local pos = GetOffsetFromEntityInWorldCoords(ped, 0.0, 5.0, 0.0)',
      'local vehicle = CreateVehicle(model, pos.x, pos.y, pos.z, GetEntityHeading(ped), true, false)',
      'SetVehicleOnGroundProperly(vehicle)',
      'SetPedIntoVehicle(ped, vehicle, -1)',
    );
    else if (m.type === 'ped') lines.push(
      'local me = PlayerPedId()',
      'local pos = GetOffsetFromEntityInWorldCoords(me, 0.0, 2.0, -1.0)',
      'local ped = CreatePed(4, model, pos.x, pos.y, pos.z, GetEntityHeading(me) + 180.0, true, true)',
      'SetPedDefaultComponentVariation(ped)',
      'SetBlockingOfNonTemporaryEvents(ped, true)',
    );
    else lines.push(
      'local pos = GetOffsetFromEntityInWorldCoords(PlayerPedId(), 0.0, 1.5, 0.0)',
      'local obj = CreateObject(model, pos.x, pos.y, pos.z, true, true, false)',
      'PlaceObjectOnGroundProperly(obj)',
      'FreezeEntityPosition(obj, true)',
    );
    lines.push('SetModelAsNoLongerNeeded(model)', '');
    return lines.join('\n');
  }
  if (lang === 'js') {
    const lines = [...jsHead, '  const me = PlayerPedId();'];
    if (m.type === 'vehicle') lines.push(
      '  const [x, y, z] = GetOffsetFromEntityInWorldCoords(me, 0.0, 5.0, 0.0);',
      '  const vehicle = CreateVehicle(model, x, y, z, GetEntityHeading(me), true, false);',
      '  SetVehicleOnGroundProperly(vehicle);',
      '  SetPedIntoVehicle(me, vehicle, -1);',
    );
    else if (m.type === 'ped') lines.push(
      '  const [x, y, z] = GetOffsetFromEntityInWorldCoords(me, 0.0, 2.0, -1.0);',
      '  const ped = CreatePed(4, model, x, y, z, GetEntityHeading(me) + 180.0, true, true);',
      '  SetPedDefaultComponentVariation(ped);',
      '  SetBlockingOfNonTemporaryEvents(ped, true);',
    );
    else lines.push(
      '  const [x, y, z] = GetOffsetFromEntityInWorldCoords(me, 0.0, 1.5, 0.0);',
      '  const obj = CreateObject(model, x, y, z, true, true, false);',
      '  PlaceObjectOnGroundProperly(obj);',
      '  FreezeEntityPosition(obj, true);',
    );
    lines.push('  SetModelAsNoLongerNeeded(model);', '}', '', 'spawn();', '');
    return lines.join('\n');
  }
  const lines = [...csHead, '    int me = PlayerPedId();'];
  if (m.type === 'vehicle') lines.push(
    '    Vector3 pos = GetOffsetFromEntityInWorldCoords(me, 0f, 5f, 0f);',
    '    int vehicle = CreateVehicle(model, pos.X, pos.Y, pos.Z, GetEntityHeading(me), true, false);',
    '    SetVehicleOnGroundProperly(vehicle);',
    '    SetPedIntoVehicle(me, vehicle, -1);',
  );
  else if (m.type === 'ped') lines.push(
    '    Vector3 pos = GetOffsetFromEntityInWorldCoords(me, 0f, 2f, -1f);',
    '    int ped = CreatePed(4, model, pos.X, pos.Y, pos.Z, GetEntityHeading(me) + 180f, true, true);',
    '    SetPedDefaultComponentVariation(ped);',
    '    SetBlockingOfNonTemporaryEvents(ped, true);',
  );
  else lines.push(
    '    Vector3 pos = GetOffsetFromEntityInWorldCoords(me, 0f, 1.5f, 0f);',
    '    int obj = CreateObject((int)model, pos.X, pos.Y, pos.Z, true, true, false);',
    '    PlaceObjectOnGroundProperly(obj);',
    '    FreezeEntityPosition(obj, true);',
  );
  lines.push('    SetModelAsNoLongerNeeded(model);', '}', '');
  return lines.join('\n');
}

function ModelTool() {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('vehicle');
  const [group, setGroup] = useState('all');
  const [starredOnly, setStarredOnly] = useState(false);
  const [selectedKey, setSelectedKey] = useState('vehicle:police');
  const [lang, setLang] = useState('lua');
  const [where, setWhere] = useState('client');
  const [starred, toggleStar] = useStarred('models');

  const typeCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of MODELS) m.set(e.type, (m.get(e.type) ?? 0) + 1);
    return m;
  }, []);
  const groups = useMemo(() => {
    const m = new Map<string, { id: string; label: string; count: number }>();
    for (const e of MODELS) {
      if (e.type !== type) continue;
      const g = m.get(e.group) ?? { id: e.group, label: e.groupLabel, count: 0 };
      g.count++;
      m.set(e.group, g);
    }
    return [...m.values()];
  }, [type]);
  const filtered = useMemo(() => {
    const terms = query.toLowerCase().replace(/^0x/, '').split(/\s+/).filter(Boolean);
    return MODELS.filter((e) => {
      if (e.type !== type) return false;
      if (group !== 'all' && e.group !== group) return false;
      if (starredOnly && !starred.has(`${e.type}:${e.name}`)) return false;
      if (!terms.length) return true;
      const h = hashForms(e.name);
      const text = [e.name, e.label, e.groupLabel, e.extra ?? '', h.hex, h.hex.slice(2), String(h.signed), String(h.unsigned)]
        .join(' ').toLowerCase();
      return terms.every((t) => text.includes(t));
    });
  }, [query, type, group, starredOnly, starred]);
  const selected = filtered.find((e) => `${e.type}:${e.name}` === selectedKey)
    ?? filtered[0]
    ?? MODELS.find((e) => `${e.type}:${e.name}` === selectedKey)
    ?? MODELS[0];
  const hashes = hashForms(selected.name);
  const typeHint = MODEL_TYPES.find(([id]) => id === type)?.[2];
  const weapon = selected.type === 'weapon'
    ? (WEAPON_DATA as unknown as Array<[string, string, string, string, string, number]>).find((w) => w[0] === selected.name)
    : undefined;

  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">Search by name, model or hash. Pick one for its hash in every form and the code to spawn it.</p>
      <Field label="Search models" hint={`${filtered.length} of ${MODELS.length} models`}>
        <input className={inputCls} value={query} maxLength={80} placeholder="Search: police, adder, 0x9C9EFFD8…"
          onChange={(e) => setQuery(e.currentTarget.value)} />
      </Field>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Model type">
        {MODEL_TYPES.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={type === id}
            onClick={() => { setType(id); setGroup('all'); setWhere('client'); }}
            className={`${btnCls} ${type === id ? btnOn : btnOff}`}>
            {label} <span className="text-neutral-500">{typeCounts.get(id) ?? 0}</span>
          </button>
        ))}
        <button type="button" aria-pressed={starredOnly} onClick={() => setStarredOnly(!starredOnly)}
          className={`${btnCls} ${starredOnly ? btnOn : btnOff}`}>Starred <span className="text-neutral-500">{starred.size}</span></button>
      </div>
      {typeHint && <p className="text-xs text-neutral-500">{typeHint}</p>}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Group">
        <button type="button" aria-pressed={group === 'all'} onClick={() => setGroup('all')}
          className={`${btnCls} ${group === 'all' ? btnOn : btnOff}`}>All</button>
        {groups.map((g) => (
          <button key={g.id} type="button" aria-pressed={group === g.id} onClick={() => setGroup(g.id)}
            className={`${btnCls} ${group === g.id ? btnOn : btnOff}`}>
            {g.label} <span className="text-neutral-500">{g.count}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={cardCls} aria-label="Models">
          <div className="max-h-[560px] space-y-1 overflow-auto pr-1">
            {filtered.map((e) => {
              const key = `${e.type}:${e.name}`;
              return (
                <div key={key} className={`flex items-center gap-1 rounded-lg border ${selected === e ? 'border-blue-600 bg-blue-600/10' : 'border-transparent'}`}>
                  <button type="button" onClick={() => setSelectedKey(key)} aria-pressed={selected === e}
                    className="min-h-[44px] min-w-0 flex-1 rounded-lg px-3 py-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                    <span className="block truncate font-mono text-xs font-semibold">{e.name}</span>
                    <span className="block truncate text-xs text-neutral-500">{e.label} · {e.groupLabel}{e.extra ? ` · ${e.extra}` : ''}</span>
                  </button>
                  <StarBtn on={starred.has(key)} label={e.name} onClick={() => toggleStar(key)} />
                </div>
              );
            })}
            {!filtered.length && <p className="px-3 py-4 text-xs text-neutral-500">No models match. Try a shorter search or another group.</p>}
          </div>
        </section>
        <div className="space-y-4">
          <section className={cardCls} aria-label="Selected model">
            <h3 className="font-mono text-sm font-semibold">{selected.name}</h3>
            <p className="mt-1 text-xs text-neutral-500">
              {selected.label} · {selected.groupLabel}
              {selected.extra ? ` · ${selected.extra}` : ''}
              {selected.gender ? ` · ${selected.gender}` : ''}
              {selected.spawn ? ` · spawns as ${selected.spawn}` : ''}
            </p>
            <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
              {([
                ['Hex hash', hashes.hex],
                ['Signed hash', String(hashes.signed)],
                ['Unsigned hash', String(hashes.unsigned)],
                ['Backtick (Lua)', `\`${selected.name}\``],
              ] as Array<[string, string]>).map(([label, value]) => (
                <div key={label} className="rounded-xl border border-neutral-200 dark:border-neutral-800 px-3 py-2">
                  <dt className="text-neutral-500">{label}</dt>
                  <dd className="mt-0.5 flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold break-all">{value}</span>
                    <CopyBtn text={() => value} label="Copy" />
                  </dd>
                </div>
              ))}
            </dl>
            {weapon && (
              <p className="mt-3 text-xs text-neutral-500">
                Ammo {weapon[3] || 'none'}{weapon[4] ? ` · ox_inventory ${weapon[4]}` : ''}{weapon[5] ? ` · damage ${weapon[5]}` : ''}
              </p>
            )}
            <div className="mt-4 space-y-3">
              <Seg label="Language" value={lang} onChange={setLang}
                options={[['lua', 'Lua'], ['js', 'JavaScript'], ['cs', 'C#']]} />
              {selected.type === 'vehicle' && (
                <Seg label="Spawn from" value={where} onChange={setWhere}
                  options={[['client', 'Client script'], ['server', 'Server (OneSync)']]} />
              )}
              {selected.type === 'ped' && (
                <Seg label="Use as" value={where} onChange={setWhere}
                  options={[['client', 'NPC ped'], ['player', 'Player model']]} />
              )}
            </div>
          </section>
          <FilesPanel
            files={[{ name: `spawn.${lang === 'cs' ? 'cs' : lang}`, code: modelSpawnCode(selected, lang, where) }]}
            issues={[]} zipName="model-spawn.zip" okText="Ready to paste into your script."
          />
        </div>
      </div>
    </div>
  );
}

/* ================= NativeDB search ================= */

interface NativeEntry {
  ns: string; name: string; hash: string; ret: string;
  params: Array<[string, string, number]>; side: string; desc: string;
  tags: string; example: string; notes: string;
}
const NATIVES: NativeEntry[] = (NATIVE_DATA as unknown as Array<
  [string, string, string, string, Array<[string, string, number]>, string, string, string, string, string]
>).map(([ns, name, hash, ret, params, side, desc, tags, example, notes]) =>
  ({ ns, name, hash, ret, params, side, desc, tags, example, notes }));

export const pascalNative = (name: string) => name.split('_').filter(Boolean)
  .map((part) => (/^\d/.test(part) ? `_${part.toLowerCase()}` : part[0] + part.slice(1).toLowerCase()))
  .join('');

function nativeResultName(n: NativeEntry): string {
  const byType: Record<string, string> = {
    Ped: 'ped', Vehicle: 'vehicle', Object: 'object', Entity: 'entity',
    Blip: 'blip', Cam: 'cam', Player: 'player', Vector3: 'coords',
  };
  const camel = (s: string) => {
    const p = pascalNative(s).replace(/_/g, '');
    return p ? p[0].toLowerCase() + p.slice(1) : 'result';
  };
  if (n.ret === 'BOOL') {
    if (/^(IS|HAS|DOES|ARE)_/.test(n.name)) return camel(n.name);
    return n.name.startsWith('GET_') ? 'found' : 'ok';
  }
  if (n.name.startsWith('GET_')) return camel(n.name.slice(4));
  if (n.name.startsWith('CREATE_')) return byType[n.ret] ?? 'handle';
  return byType[n.ret] ?? 'result';
}

export function nativeCallCode(n: NativeEntry, lang: string): string {
  const fn = pascalNative(n.name);
  const inputs = n.params.filter((p) => !p[2]);
  const outs = n.params.filter((p) => p[2]);
  const hasResult = n.ret !== 'void';
  const where = n.ns === 'CFX' ? `${n.name} (${n.side})` : `${n.ns}.${n.name}`;
  if (lang === 'lua') {
    const targets = [...(hasResult ? [nativeResultName(n)] : []), ...outs.map((p) => p[1])];
    const call = `${fn}(${inputs.map((p) => p[1]).join(', ')})`;
    return `-- ${where}\n${targets.length ? `local ${targets.join(', ')} = ` : ''}${call}\n`;
  }
  if (lang === 'js') {
    const targets = [...(hasResult ? [nativeResultName(n)] : []), ...outs.map((p) => p[1])];
    const call = `${fn}(${inputs.map((p) => p[1]).join(', ')})`;
    if (!targets.length) return `// ${where}\n${call};\n`;
    if (targets.length === 1 && n.ret === 'Vector3') return `// ${where}\nconst [x, y, z] = ${call};\n`;
    return `// ${where}\n${targets.length > 1 ? `const [${targets.join(', ')}]` : `const ${targets[0]}`} = ${call};\n`;
  }
  const csType: Record<string, string> = { float: 'float', int: 'int', BOOL: 'bool', Hash: 'uint' };
  const lines = [`// ${where}`];
  for (const p of outs) lines.push(`${csType[p[0].replace('*', '').trim()] ?? 'int'} ${p[1]} = default;`);
  const args = n.params.map((p) => (p[0].includes('*') && p[0] !== 'char*' ? `ref ${p[1]}` : p[1])).join(', ');
  lines.push(`${hasResult ? `var ${nativeResultName(n)} = ` : ''}API.${fn}(${args});`);
  return `${lines.join('\n')}\n`;
}

function NativeTool() {
  const [query, setQuery] = useState('');
  const [ns, setNs] = useState('All');
  const [side, setSide] = useState('all');
  const [starredOnly, setStarredOnly] = useState(false);
  const [selectedName, setSelectedName] = useState(NATIVES[0].name);
  const [lang, setLang] = useState('lua');
  const [starred, toggleStar] = useStarred('natives');

  const namespaces = useMemo(() => [...new Set(NATIVES.map((n) => n.ns))], []);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const n of NATIVES) m.set(n.ns, (m.get(n.ns) ?? 0) + 1);
    return m;
  }, []);
  const filtered = useMemo(() => {
    const terms = query.toLowerCase().replace(/^0x/, '').split(/\s+/).filter(Boolean);
    const matches = NATIVES.filter((n) => {
      if (ns !== 'All' && n.ns !== ns) return false;
      if (side !== 'all' && n.side !== side && n.side !== 'shared') return false;
      if (side === 'shared' && n.side !== 'shared') return false;
      if (starredOnly && !starred.has(n.name)) return false;
      const text = [n.name, n.name.replace(/_/g, ' '), pascalNative(n.name), n.hash, n.hash.slice(2), n.ns, n.desc, n.tags]
        .join(' ').toLowerCase();
      return terms.every((t) => text.includes(t));
    });
    if (!terms.length) return matches;
    const first = terms[0];
    const rank = (n: NativeEntry) => {
      const raw = n.name.toLowerCase();
      const pascal = pascalNative(n.name).toLowerCase();
      if (raw === first || pascal === first) return 0;
      if (raw.startsWith(first) || pascal.startsWith(first)) return 1;
      if (raw.includes(first) || pascal.includes(first)) return 2;
      return 3;
    };
    return [...matches].sort((a, b) => rank(a) - rank(b));
  }, [query, ns, side, starredOnly, starred]);
  const selected = filtered.find((n) => n.name === selectedName)
    ?? filtered[0]
    ?? NATIVES.find((n) => n.name === selectedName)
    ?? NATIVES[0];
  const signature = `${selected.ret} ${selected.name}(${selected.params.map((p) => `${p[0]} ${p[1]}${p[2] ? ' /* out */' : ''}`).join(', ')})`;
  const sideLabel = selected.side === 'client' ? 'Client' : selected.side === 'server' ? 'Server' : 'Client + server';
  const files: OutFile[] = [{ name: `call.${lang === 'cs' ? 'cs' : lang}`, code: nativeCallCode(selected, lang) }];
  if (lang === 'lua' && selected.example) files.push({ name: 'example.lua', code: `${selected.example}\n` });

  return (
    <div className="space-y-4">
      <p className="text-xs text-neutral-500">Type a name, a hash or what you want to do. Pick a native to get its signature, hash and a call you can paste.</p>
      <Field label="Search natives" hint={`${filtered.length} of ${NATIVES.length} natives`}>
        <input className={inputCls} value={query} maxLength={80} placeholder="Search: blip, teleport, GetEntityCoords, 0x3FEF770D…"
          onChange={(e) => setQuery(e.currentTarget.value)} />
      </Field>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Namespace">
        <button type="button" aria-pressed={ns === 'All'} onClick={() => setNs('All')}
          className={`${btnCls} ${ns === 'All' ? btnOn : btnOff}`}>All <span className="text-neutral-500">{NATIVES.length}</span></button>
        {namespaces.map((name) => (
          <button key={name} type="button" aria-pressed={ns === name} onClick={() => setNs(name)}
            className={`${btnCls} ${ns === name ? btnOn : btnOff}`}>{name} <span className="text-neutral-500">{counts.get(name) ?? 0}</span></button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Where it runs">
        {([['all', 'Any side'], ['client', 'Client scripts'], ['server', 'Server scripts']] as Array<[string, string]>).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={side === id} onClick={() => setSide(id)}
            className={`${btnCls} ${side === id ? btnOn : btnOff}`}>{label}</button>
        ))}
        <button type="button" aria-pressed={starredOnly} onClick={() => setStarredOnly(!starredOnly)}
          className={`${btnCls} ${starredOnly ? btnOn : btnOff}`}>Starred <span className="text-neutral-500">{starred.size}</span></button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={cardCls} aria-label="Natives">
          <div className="max-h-[560px] space-y-1 overflow-auto pr-1">
            {filtered.map((n) => (
              <div key={n.name} className={`flex items-center gap-1 rounded-lg border ${selected === n ? 'border-blue-600 bg-blue-600/10' : 'border-transparent'}`}>
                <button type="button" onClick={() => setSelectedName(n.name)} aria-pressed={selected === n}
                  className="min-h-[44px] min-w-0 flex-1 rounded-lg px-3 py-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <span className="block truncate text-xs">
                    <span className="font-mono text-neutral-500">{n.ns}</span>{' '}
                    <span className="font-semibold">{pascalNative(n.name)}</span>
                  </span>
                  <span className="block truncate text-xs text-neutral-500">{n.desc}</span>
                </button>
                <StarBtn on={starred.has(n.name)} label={pascalNative(n.name)} onClick={() => toggleStar(n.name)} />
              </div>
            ))}
            {!filtered.length && <p className="px-3 py-4 text-xs text-neutral-500">No natives match. The full list has thousands more on docs.fivem.net.</p>}
          </div>
        </section>
        <div className="space-y-4">
          <section className={cardCls} aria-label="Selected native">
            <h3 className="text-sm font-semibold">{pascalNative(selected.name)}</h3>
            <p className="mt-1 text-xs text-neutral-500">{selected.ns} · {sideLabel}{selected.ns === 'CFX' ? ' · FiveM native' : ''}</p>
            <p className="mt-2 text-xs">{selected.desc}</p>
            {selected.notes && <p className="mt-2 text-xs text-neutral-500">{selected.notes}</p>}
            <dl className="mt-3 space-y-2 text-xs">
              <div>
                <dt className="font-medium">Signature</dt>
                <dd className="mt-0.5 break-all rounded-lg bg-neutral-50 dark:bg-neutral-900/60 px-3 py-2 font-mono">{signature}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span><dt className="inline font-medium">Hash: </dt><dd className="inline font-mono">{selected.hash}</dd></span>
                <CopyBtn text={() => selected.hash} label="Copy hash" />
              </div>
              {selected.params.some((p) => p[2]) && (
                <p className="text-neutral-500">
                  Parameters marked out are pointers the native fills in: Lua and JS return them as extra values, C# passes them with ref.
                </p>
              )}
            </dl>
            <div className="mt-4">
              <Seg label="Language" value={lang} onChange={setLang}
                options={[['lua', 'Lua'], ['js', 'JavaScript'], ['cs', 'C#']]} />
            </div>
          </section>
          <FilesPanel files={files} issues={[]} zipName="native-call.zip" okText="Ready to paste into your script." />
          <p className="text-xs text-neutral-500">
            Names, hashes and parameters match the official declarations behind docs.fivem.net.
            GTA natives run in client scripts; CFX natives show where they work.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function FivemDevTools({ tool }: { tool: { slug: string } }) {
  switch (tool.slug) {
    case 'fivem-animation-dict-browser': return <AnimTool />;
    case 'fivem-audio-editor': return <AudioTool />;
    case 'fivem-mlo-previewer': return <MloTool />;
    case 'fivem-model-dictionary-browser': return <ModelTool />;
    case 'fivem-native-db-search': return <NativeTool />;
    default: return <p className="text-xs text-neutral-500">Unknown FiveM dev tool.</p>;
  }
}
